# UID Studio

Portfolio site for UID Studio — interior architecture, retail and showroom design,
and architectural CGI by Umut İdil. Static HTML, one stylesheet, one runtime script; the production build copies
and validates locally versioned assets without generating textures.

## Pages

| File | What it is |
| --- | --- |
| `index.html` | Overview: rotating hero and the eight selected projects |
| `work.html` | Project index with type filters (`?type=`) and optional URL sorting (`?order=`) |
| `studio.html` | About, portrait and capabilities |
| `process.html` | The five-step working process |
| `contact.html` | Contact details, social links and the inquiry form |
| `project-*.html` | One page per project (IIFF, POW, Mobiliyum, Datça, Manisa, Wave, Masaa) |
| `selected-renders.html` | The 2026 CGI selection |

Shared assets live in `assets/`: `styles.css`, `site.js`, `favicon.svg` and the
WebP images in `assets/images/`.

## Languages

English lives at the root; Turkish mirrors it file for file under `tr/` with the
same names (`work.html` → `tr/work.html`). Both versions share `assets/`, so an
image or a stylesheet is stored once.

- The address decides the language: `/` and `/work` are English, `/tr/` and
  `/tr/work` are Turkish. There is no browser-language sniffing, no stored
  preference and no redirect; the switch is always an explicit link.
- The switch in the header is a pair of plain links — English / Türkçe — each
  written in its own language, with the active one marked by weight and a
  hairline as well as by `aria-current="page"`. The switch works with JavaScript off.
- The link points at the counterpart page; with JavaScript on, `site.js` appends
  the current `?query` and `#hash`, so a filtered work index arrives filtered in
  the other language.
- Strings that only exist in JavaScript (menu label, lightbox labels, the
  index counter and form request feedback) come from the `UI` dictionary in
  `site.js`, chosen by `document.documentElement.lang`. Text and attributes that
  a visitor or screen reader can read live in the HTML itself.
- Technical keys never change between languages: `data-page`, `data-section`,
  `data-nav`, `data-filter`, `data-sort`, `data-type`, `name`, `id` and filter
  values such as `retail` stay as they are.
- Each page carries its own canonical URL plus reciprocal `hreflang` links;
  `sitemap.xml` lists both versions with the same alternates.

## Local preview

The repository ships a small PowerShell static server, so nothing needs to be
installed:

```powershell
powershell -ExecutionPolicy Bypass -File .\serve.ps1
```

Then open <http://localhost:5500>. `serve.ps1` serves the current folder with
`no-store`, so edits show up on reload. Extensionless paths behave like the live
host: `/work` serves `work.html` and `/tr/project-manisa` serves
`tr/project-manisa.html`.

## Editing notes

- A project's cover is the image used in the hero slide, the homepage teaser, the
  work row and the project page hero. Keep those four in step.
- Gallery rows are justified rows: each `.gallery-item` carries `--r` (width ÷
  height) and the row divides its height by the sum of those ratios, so images are
  never cropped. Adding or removing a figure means rebalancing the row it lives in.
- `data-year` is written by `site.js` with the current year; use `data-release` for
  a fixed project year on work rows.
- The project index displays type filters; optional URL sorting supports curated order, newest, oldest, A–Z and Z–A.
  Known project months are stored in `data-month`; year-only entries follow
  month-dated entries within the same year in either date direction. Exact ties
  retain the curated order. Alphabetic sorting follows the page's language.
- Source photographs and the raw export folders are git-ignored. Only the WebP
  copies in `assets/images/` are published.
- When a sentence changes, change it in both languages. Page text is in the HTML,
  not generated at runtime, and the two files keep identical class, id and path
  structure — only the words differ.

## Publishing

Run `npm run build` to create the `dist/` publish directory. Netlify (`netlify.toml`)
and Vercel (`vercel.json`) use the same offline asset-copy and validation step.
All production images, including photo material swatches, are committed under
`assets/images/`. The optional `npm run build:materials` command regenerates
material studies from their original sources in `dist/`; only reviewed outputs
should be copied into the source assets and committed. The normal production
build makes no network requests for material images. The inquiry form validates the fields and opens a localized email draft through `mailto:`. The visitor reviews and sends it in their email application. No form backend is required.

The Powered by Netlify badge is a hosting setting, not part of these source
files. It can be disabled in **Project configuration → General → Powered by
Netlify badge**. A custom domain likewise requires the desired domain and
hosting configuration.

`thank-you.html` and `tr/thank-you.html` are form confirmation pages, marked
`noindex` and intentionally omitted from the sitemap.
