# 小光頭華語教室 · Clazzroom Builder

React + TypeScript + Vite foundation for `cobras9/clazzroom-builder`.

## Delivered in milestone 1
- Reusable per-lesson **sidebar navigation**, driven by `sections` in JSON.
- Lesson 7 and Lesson 8 complete dialogue text and core sentence patterns.
- Reusable **random card** games, based on lesson `activities`.
- Reading mode, line focus, print control and vertical Zhuyin renderer (pronunciation data awaiting verification).
- Teacher Studio Phase 1: JSON import, validation and download.
- GitHub Pages workflow and hash-based routes.

## Run locally

```bash
npm install
npm run dev
npm run build
```

## Publish

Push to `main` and set GitHub **Settings > Pages > Build and deployment > Source: GitHub Actions**.
The Vite base path is `/clazzroom-builder/`.

## Editing

Edit `content/lesson-07.json` or `content/lesson-08.json`.
- `sections`: sidebar items and ordering.
- `patterns`: core sentence patterns.
- `activities`: random-card games.
- `dialogue`: text and per-character Zhuyin (`tokens`).

The editor currently exports JSON for manual commit. It does **not** save to GitHub or offer authentication. To register a newly created lesson, add its import to `src/data.ts`.

## Known limitations

- **Zhuyin tokens are deliberately blank** until reviewed. This avoids publishing unverified readings. The component renders vertical Zhuyin as soon as values are supplied.
- Lesson 7 and 8 have lesson-level activities, not yet a full timed three-session curriculum UI.
- `npm install` and `npm run build` completed successfully in the build environment.
- No speech service or external API is required.
- Files are supplied as a ZIP; nothing has been pushed to GitHub.
