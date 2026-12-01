# TxTxx.github.io

Personal academic homepage and blog built with Astro.

## Local development

```bash
npm install
npm run dev
```

## Content

- The home shelf automatically includes each published Markdown article from `src/content/blog/`. Special volumes open the article catalogue, OpenVLA, Paper Radar and Atlas. Custom bindings live in `src/data/tapes.ts`.
- The full article catalogue lives at `/blog/` and reads posts from `src/content/blog`.
- The author profile beneath the shelf and at `/about/` reads from `src/data/profile.ts`.
- GitHub Pages deploys from `.github/workflows/deploy.yml`

## Reading pages and Atlas

- Publishing articles and handwritten addenda: [docs/writing.md](docs/writing.md)
- Maintenance and Obsidian/Zotero integration boundaries: [docs/reading-site.md](docs/reading-site.md)
- After building, verify integration data and reading routes with `node scripts/verify-reading-site.mjs`.
- Verify light/dark preferences and page coverage with `node scripts/verify-theme.mjs`.
