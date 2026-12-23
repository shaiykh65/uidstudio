// Static, host-independent production build. Material swatches are versioned in Git.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
await fs.rm(dist, { recursive: true, force: true });
await fs.mkdir(dist, { recursive: true });

const staticFiles = new Set(['sitemap.xml', 'robots.txt', '_redirects', '_headers', '404.html']);
const entries = await fs.readdir(root, { withFileTypes: true });
for (const entry of entries) {
  if ((entry.isDirectory() && ['assets', 'tr'].includes(entry.name)) ||
      (entry.isFile() && (entry.name.endsWith('.html') || staticFiles.has(entry.name)))) {
    await fs.cp(path.join(root, entry.name), path.join(dist, entry.name), { recursive: true });
  }
}

// Keep the published Netlify rug sample unchanged until the studio approves
// a replacement. The Vercel preview can still show the reference-inspired PNG.
if (process.env.UID_MANISA_RUG === 'legacy') {
  const temporary = 'src="/assets/images/materials/photo/manisa-rug-reference.png" width="1049" height="1499"';
  const approved = 'src="/assets/images/materials/photo/manisa-rug.webp" width="840" height="1200"';
  for (const page of ['project-manisa.html', 'tr/project-manisa.html']) {
    const file = path.join(dist, page);
    const source = await fs.readFile(file, 'utf8');
    if (source.includes(temporary)) await fs.writeFile(file, source.replace(temporary, approved));
  }
}

const origin = 'https://uid.invalid';
const publicOrigin = 'https://uidstudio.pages.dev';
const referenced = new Set();
const routes = new Set();
const canonicalUrls = new Set();
function register(value, page) {
  const candidate = value.trim();
  if (!candidate) return;
  let url;
  try { url = new URL(candidate, origin + '/' + page); } catch { return; }
  if (url.origin !== origin && url.origin !== publicOrigin) return;
  const asset = decodeURIComponent(url.pathname.slice(1));
  if (url.pathname.startsWith('/assets/')) referenced.add(asset);
  else {
    const route = asset.endsWith('/') || !asset ? asset + 'index.html'
      : path.extname(asset) ? asset : asset + '.html';
    routes.add(route);
  }
}
async function walk(dir) {
  const result = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) result.push(...await walk(file));
    else if (entry.isFile() && /\.(html|css)$/i.test(entry.name)) result.push(file);
  }
  return result;
}
const pages = await walk(dist);
for (const file of pages) {
  const page = path.relative(dist, file).split(path.sep).join('/');
  const source = await fs.readFile(file, 'utf8');
  if (file.endsWith('.html')) {
    for (const match of source.matchAll(/\s(src|srcset|poster|data-src|data-srcset|data-zoom-src|href)\s*=\s*["']([^"']+)["']/gi)) {
      const [, attr, value] = match;
      if (attr.toLowerCase().includes('srcset')) {
        for (const item of value.split(',')) register(item.trim().split(/\s+/)[0], page);
      } else register(value, page);
    }
    if (!/name="robots"\s+content="[^"]*noindex/i.test(source)) {
      const canonical = source.match(/rel="canonical"\s+href="([^"]+)"/i)?.[1];
      if (!canonical || new URL(canonical).origin !== publicOrigin) {
        throw new Error('Missing or incorrect canonical URL: ' + page);
      }
      canonicalUrls.add(canonical);
      const image = source.match(/property="og:image"\s+content="([^"]+)"/i)?.[1];
      if (image) register(image, page);
    }
  } else {
    for (const match of source.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) register(match[1], page);
  }
}

const sitemap = await fs.readFile(path.join(dist, 'sitemap.xml'), 'utf8');
const sitemapUrls = new Set(Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), m => m[1]));
const errors = [...canonicalUrls].filter(url => !sitemapUrls.has(url))
  .concat([...sitemapUrls].filter(url => !canonicalUrls.has(url)));
if (errors.length) throw new Error('Sitemap and canonical URLs disagree:\n' + errors.join('\n'));

const missing = [];
for (const asset of new Set([...referenced, ...routes])) {
  try {
    const stat = await fs.stat(path.join(dist, asset));
    if (!stat.isFile() || stat.size === 0) missing.push(asset);
  } catch { missing.push(asset); }
}
if (missing.length) {
  throw new Error('Missing published files:\n' + missing.sort().join('\n'));
}
console.log('UID_STUDIO_READY: ' + referenced.size + ' local asset references, ' + routes.size + ' page routes, ' + canonicalUrls.size + ' sitemap entries verified');
