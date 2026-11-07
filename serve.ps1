<#
  UID Studio Site — local static server
  Kullanim / Usage:  powershell -ExecutionPolicy Bypass -File .\serve.ps1 [-Port 5500] [-Root .]
  Durdurmak icin / To stop: Ctrl + C
#>
[CmdletBinding()]
param(
  [int]$Port = 5500,
  [string]$Root = ''
)

$ErrorActionPreference = 'Stop'

if ([string]::IsNullOrWhiteSpace($Root)) {
  if ($PSScriptRoot) { $Root = $PSScriptRoot } else { $Root = (Get-Location).Path }
}

$Root = (Resolve-Path -LiteralPath $Root).Path.TrimEnd('\', '/')

$mime = @{
  '.html' = 'text/html; charset=utf-8'
  '.htm'  = 'text/html; charset=utf-8'
  '.css'  = 'text/css; charset=utf-8'
  '.js'   = 'application/javascript; charset=utf-8'
  '.mjs'  = 'application/javascript; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
  '.map'  = 'application/json; charset=utf-8'
  '.svg'  = 'image/svg+xml'
  '.webp' = 'image/webp'
  '.png'  = 'image/png'
  '.jpg'  = 'image/jpeg'
  '.jpeg' = 'image/jpeg'
  '.gif'  = 'image/gif'
  '.ico'  = 'image/x-icon'
  '.avif' = 'image/avif'
  '.woff' = 'font/woff'
  '.woff2'= 'font/woff2'
  '.ttf'  = 'font/ttf'
  '.otf'  = 'font/otf'
  '.txt'  = 'text/plain; charset=utf-8'
  '.xml'  = 'application/xml; charset=utf-8'
  '.pdf'  = 'application/pdf'
  '.mp4'  = 'video/mp4'
  '.webm' = 'video/webm'
}

function Write-Log {
  param([string]$Status, [string]$Path)
  $color = switch -Wildcard ($Status) {
    '2*' { 'Green' }
    '3*' { 'Cyan' }
    '4*' { 'Yellow' }
    '5*' { 'Red' }
    default { 'Gray' }
  }
  Write-Host ("  {0}  {1}" -f $Status, $Path) -ForegroundColor $color
}

$listener = $null
$boundPort = $Port
while ($boundPort -lt ($Port + 25)) {
  $attempt = $null
  try {
    # Try every loopback spelling so the user can reach it via
    # localhost, 127.0.0.1 or [::1] without a 400 Bad Request.
    $attempt = New-Object System.Net.HttpListener
    foreach ($bindHost in @('localhost', '127.0.0.1', '[::1]')) {
      try { $attempt.Prefixes.Add("http://${bindHost}:$boundPort/") } catch { }
    }
    $attempt.Start()
    $listener = $attempt
    break
  } catch {
    if ($attempt) { try { $attempt.Close() } catch { } }
    # Fall back to the plain localhost prefix (works without extra URL ACLs).
    try {
      $attempt = New-Object System.Net.HttpListener
      $attempt.Prefixes.Add("http://localhost:$boundPort/")
      $attempt.Start()
      $listener = $attempt
      break
    } catch {
      if ($attempt) { try { $attempt.Close() } catch { } }
      $listener = $null
      Write-Host ("  Port {0} mesgul, {1} deneniyor..." -f $boundPort, ($boundPort + 1)) -ForegroundColor Yellow
      $boundPort++
    }
  }
}
if (-not $listener) { throw "Uygun bir port bulunamadi ($Port-$($Port + 24))." }

$url = "http://localhost:$boundPort/"
Write-Host ""
Write-Host "  UID Studio Site" -ForegroundColor White
Write-Host ("  Serving : {0}" -f $Root) -ForegroundColor DarkGray
Write-Host ("  Local   : {0}" -f $url) -ForegroundColor Cyan
Write-Host "  Stop    : Ctrl + C" -ForegroundColor DarkGray
Write-Host ""

try {
  while ($listener.IsListening) {
    $context = $listener.GetContext()
    $request = $context.Request
    $response = $context.Response

    try {
      $urlPath = [System.Uri]::UnescapeDataString($request.Url.AbsolutePath)

      if ($urlPath -eq '/' -or $urlPath.EndsWith('/')) { $urlPath += 'index.html' }

      # Pretty URLs, matching Netlify's extensionless mapping (/work -> work.html,
      # /tr/project-manisa -> tr/project-manisa.html). Never a catch-all: only a
      # real sibling .html file is served.
      if (-not $urlPath.EndsWith('/') -and -not $urlPath.EndsWith('.html')) {
        $probe = Join-Path $Root ($urlPath.TrimStart('/').Replace('/', '\'))
        if (-not (Test-Path -LiteralPath $probe -PathType Leaf) -and -not (Test-Path -LiteralPath $probe -PathType Container)) {
          if (Test-Path -LiteralPath ($probe + '.html') -PathType Leaf) { $urlPath += '.html' }
        }
      }

      # Normalize and confine to $Root (block path traversal)
      $rel = $urlPath.TrimStart('/').Replace('/', '\')
      $full = Join-Path $Root $rel
      $resolved = $null
      try { $resolved = [System.IO.Path]::GetFullPath($full) } catch { }

      if (-not $resolved -or -not $resolved.StartsWith($Root, [System.StringComparison]::OrdinalIgnoreCase)) {
        $response.StatusCode = 403
        $body = [System.Text.Encoding]::UTF8.GetBytes("403 Forbidden")
        $response.ContentType = 'text/plain; charset=utf-8'
        $response.ContentLength64 = $body.Length
        if ($request.HttpMethod -ne 'HEAD') { $response.OutputStream.Write($body, 0, $body.Length) }
        Write-Log '403' $urlPath
      }
      elseif (Test-Path -LiteralPath $resolved -PathType Container) {
        $response.StatusCode = 302
        $response.RedirectLocation = $urlPath.TrimEnd('/') + '/'
        Write-Log '302' $urlPath
      }
      elseif (-not (Test-Path -LiteralPath $resolved -PathType Leaf)) {
        $response.StatusCode = 404
        $body = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found: $urlPath")
        $response.ContentType = 'text/plain; charset=utf-8'
        $response.ContentLength64 = $body.Length
        if ($request.HttpMethod -ne 'HEAD') { $response.OutputStream.Write($body, 0, $body.Length) }
        Write-Log '404' $urlPath
      }
      else {
        $ext = [System.IO.Path]::GetExtension($resolved).ToLowerInvariant()
        $contentType = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { 'application/octet-stream' }

        $response.StatusCode = 200
        $response.ContentType = $contentType
        $response.Headers['Cache-Control'] = 'no-store'
        $response.Headers['Accept-Ranges'] = 'bytes'
        $response.SendChunked = $true

        if ($request.HttpMethod -ne 'HEAD') {
          $stream = [System.IO.File]::Open($resolved, [System.IO.FileMode]::Open, [System.IO.FileAccess]::Read, [System.IO.FileShare]::ReadWrite)
          try { $stream.CopyTo($response.OutputStream) } finally { $stream.Dispose() }
        } else {
          $response.ContentLength64 = (Get-Item -LiteralPath $resolved).Length
        }
        Write-Log '200' $urlPath
      }
    }
    catch {
      try {
        $response.StatusCode = 500
        $body = [System.Text.Encoding]::UTF8.GetBytes("500 Server Error")
        $response.ContentType = 'text/plain; charset=utf-8'
        $response.ContentLength64 = $body.Length
        if ($request.HttpMethod -ne 'HEAD') { $response.OutputStream.Write($body, 0, $body.Length) }
      } catch { }
      Write-Log '500' $request.Url.AbsolutePath
    }
    finally {
      try { $response.OutputStream.Close() } catch { }
      try { $response.Close() } catch { }
    }
  }
}
finally {
  try { $listener.Stop() } catch { }
  try { $listener.Close() } catch { }
  Write-Host ""
  Write-Host "  Server durduruldu." -ForegroundColor DarkGray
}
