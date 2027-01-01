# Apna College — Learning Studio (Frontend-Only)

A fast, static, frontend-only Learning Studio web application built from the `apnacollege-scraper.zip` dataset — **no backend server required**.

## Highlights
- **64 Batches · 2,081 Modules · 36,161 Lessons** (33,058 Videos + 3,103 PDFs)
- **Instant Initial Load**: The 39.8 MB `complete-data.json` is pre-split into:
  - `public/data/catalog.json` (**30 KB**)
  - `public/data/batches/<batchId>.json` (64 lazy-loaded batch files)
  - `public/data/search-index.json` (lazy-loaded client-side index for all 36,161 lessons)
- **Global Search (`Ctrl+K`)**: Instant search across every batch and lesson with Video/PDF filtering.
- **Built-in Studio Player**:
  - HTML5 video playback with speed controls (`0.75x`–`2x`), skip ±10s, auto-advance, and resume timestamp prompts.
  - Embedded Google Drive PDF preview with one-click Open & Download buttons.
  - Collapsible curriculum sidebar with per-batch search and filter chips (`All`, `Video`, `PDF`, `Done`, `Saved`).
- **100% Client-Side Persistence (`localStorage`)**:
  - Lesson completion checkmarks & batch progress bars
  - Bookmarks / Saved lessons
  - Watch history & Continue Learning rail
  - Per-lesson personal notes
  - Export / Import progress backup JSON

## Commands
```bash
# Start development server
npm run dev

# Build static production bundle (outputs to dist/)
npm run build

# Preview production build
npm run preview
```

Deploy the `dist/` folder directly to Vercel, Netlify, Cloudflare Pages, or GitHub Pages.
