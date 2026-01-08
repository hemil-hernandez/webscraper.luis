# Webscrapper (proveedores.com) — How it works + how to change category

This project uses **Puppeteer** to visit category listing pages on `proveedores.com`, collect **provider profile URLs**, then visit each provider page and extract contact data into an **Excel (.xlsx)** file. It also writes a small **status JSON** file while it runs so you can monitor progress.

---

## How the scraper works (high level)

### 1) Pick a category + paging config
Each category scraper has a `CONFIG` object near the top:

- `CONFIG.category.name`: the category label written into the output (Excel column `Category`)
- `CONFIG.category.url`: the **base URL** for the category listing on proveedores.com
- `CONFIG.startPage` / `CONFIG.maxPages`: which pages to scrape (used for resume/continue)
- `CONFIG.statusFile`: where progress is written (`output/status-*.json`)
- `existingFile` (inside `main()`): the output Excel file to load/append to

### 2) Open the category listing page (pagination loop)
For every page number:

- The scraper navigates to the listing URL, adding `page=` to the URL.
- It collects provider links by querying the DOM for:
  - `a.duration-200` (see `getProviderLinks()` in each scraper)

### 3) Visit each provider page and extract fields
For each provider URL found:

- It opens the provider page.
- In the browser context (`page.evaluate`) it extracts:
  - **Name** (`h1`)
  - **Email** (first `li` text containing `@`)
  - **WhatsApp** (`li.cwhats-small`)
  - **Contacts** (phone-like text found in `li.custom-inline-list`)
  - **SEDE** (first matching Spanish province name found in page text)
  - **Tipo de Proveedor** (detected by keywords + `_t/` links)

### 4) Save results after each listing page
After finishing one listing page, it writes the whole dataset to an Excel file in `output/`.

### 5) Status tracking
While running, the scraper updates `output/status-*.json` with fields like:

- `status`: `starting` | `scraping` | `completed` | `error`
- `currentPage` / `totalPages`
- `providersScraped`
- `lastProvider`

---

## Which script should I run?

Your `package.json` has these useful scripts:

- `npm run scrape-mascotas` → `src/scraper-mascotas.js`
- `npm run continue-mascotas` → `src/scraper-mascotas-continue.js`
- `npm run scrape-casa-jardin` → `src/scraper-casa-jardin.js`
- `npm run continue-casa-jardin` → `src/scraper-casa-jardin-continue.js`
- `npm run continue` → `src/scraper-continue.js` (Aceite resume example)

Note: `npm start` / `npm run scrape` runs `src/scraper.js`, which is **currently empty** in this workspace, so it won’t scrape anything unless you add code there.

---

## How to change category (the exact link you change)

### The main thing you change every time
In the scraper file you’re using, edit **this line** inside `CONFIG`:

- `CONFIG.category.url`  ✅ **THIS is the category link**
- `CONFIG.category.name` (recommended so the Excel `Category` column is correct)

Examples from current scrapers:

- `src/scraper-mascotas.js` and `src/scraper-casa-jardin.js` use a **search URL** like:
  - `https://www.proveedores.com/search?...`
- `src/scraper-continue.js` uses a **category slug URL** like:
  - `https://www.proveedores.com/aceite/`

### Important: pagination depends on the URL type
The code builds the page URL like this:

- If the base URL already contains `?` (search URLs), it uses:
  - `BASE_URL + "&page=2"`
- If the base URL does **not** contain `?` (slug URLs like `/aceite/`), it uses:
  - `BASE_URL + "?page=2"`

In your current code:

- **Mascotas/Casa y Jardín**: uses `&page=` (because `CONFIG.category.url` already has query params)
- **Aceite**: uses `?page=` (because `https://www.proveedores.com/aceite/` has no query string)

So when you paste a new category URL:

- If it looks like `https://www.proveedores.com/search?...` → keep `&page=`
- If it looks like `https://www.proveedores.com/<categoria>/` → switch to `?page=`

---

## Checklist when switching to a new category

### Required changes (minimum)
- **Change category URL**: `CONFIG.category.url`
- **Change category name**: `CONFIG.category.name`

### Strongly recommended changes (so outputs don’t overwrite each other)
- **Change output Excel filename** (the `existingFile` and the `XLSX.writeFile(...)` name)
  - Examples:
    - Mascotas: `equipamiento_mascotas_test.xlsx`
    - Casa/Jardín: `casa_jardin_test.xlsx`
    - Aceite: `aceite_test.xlsx`
- **Change status filename**: `CONFIG.statusFile`
  - Example pattern: `output/status-<category>.json`

### If you are resuming a partial run
- **Set** `CONFIG.startPage` to the page you want to continue from
- Keep `existingFile` pointing to the same `.xlsx` so it loads previously scraped rows

### If you don’t know the total pages
- Start with a high `CONFIG.maxPages` (e.g. 100)
- The scraper will stop early if it finds **0 provider links** on a page

---

## Where the category link is in each existing scraper

- `src/scraper-mascotas.js` → `CONFIG.category.url`
- `src/scraper-mascotas-continue.js` → `CONFIG.category.url`
- `src/scraper-casa-jardin.js` → `CONFIG.category.url`
- `src/scraper-casa-jardin-continue.js` → `CONFIG.category.url`
- `src/scraper-continue.js` (Aceite) → `CONFIG.category.url`

---

## Output files

All outputs go into `output/`:

- `*.xlsx`: results (Excel)
- `status-*.json`: live progress indicator

Columns written to Excel:

- Name, Email, WhatsApp, Contacts, SEDE, Tipo de Proveedor, Category, URL

