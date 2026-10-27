# UID Studio

Portfolio site for UID Studio — interior architecture, retail and showroom design,
and architectural CGI by Umut İdil. Static HTML, one stylesheet, one script; no
build step, no dependencies.

## Pages

| File | What it is |
| --- | --- |
| `index.html` | Overview: rotating hero and the eight selected projects |
| `work.html` | Project index with type filters (`?type=`) and sorting (`?order=`) |
| `studio.html` | About, portrait and capabilities |
| `process.html` | The five-step working process |
| `contact.html` | Contact details, social links and the inquiry form |
| `project-*.html` | One page per project (IIFF, POW, Mobiliyum, Datça, Manisa, Wave, Masaa) |
| `selected-renders.html` | The 2026 CGI selection |

Shared assets live in `assets/`: `styles.css`, `site.js`, `favicon.svg` and the
WebP images in `assets/images/`.

## Local preview

The repository ships a small PowerShell static server, so nothing needs to be
installed:

```powershell
powershell -ExecutionPolicy Bypass -File .\serve.ps1
```

Then open <http://localhost:5500>. `serve.ps1` serves the current folder with
`no-store`, so edits show up on reload.

## Editing notes

- A project's cover is the image used in the hero slide, the homepage teaser, the
  work row and the project page hero. Keep those four in step.
- Gallery rows are justified rows: each `.gallery-item` carries `--r` (width ÷
  height) and the row divides its height by the sum of those ratios, so images are
  never cropped. Adding or removing a figure means rebalancing the row it lives in.
- `data-year` is written by `site.js` with the current year; use `data-release` for
  a fixed project year on work rows.
- Source photographs and the raw export folders are git-ignored. Only the WebP
  copies in `assets/images/` are published.

## Publishing

Any static host works — upload the HTML files and `assets/`. The site needs no
server-side code; the inquiry form hands the visitor's message to their own mail
app (`mailto:`) and copies it to the clipboard as a fallback.
