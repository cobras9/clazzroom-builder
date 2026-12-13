# 小光頭華語教室 · Clazzroom Builder

React + TypeScript + Vite prototype for [cobras9/clazzroom-builder](https://github.com/cobras9/clazzroom-builder).

## Included
- Lesson 7 and Lesson 8 starter excerpts only; full dialogue and Zhuyin must be imported from your authoritative content
- Shared lesson schema (Zod), reusable reading and random-card UI
- Traditional Chinese with character-level vertical Zhuyin
- Teacher Studio Phase 1: import, validate, preview and export JSON
- Hash routing and GitHub Pages Actions deployment

## Run
```bash
npm install
npm run dev
npm run build
```

## Publish
Push to `main`; in GitHub Settings → Pages choose **GitHub Actions** as source.

## Content workflow
Edit `content/lessons/lesson-07.json` or `lesson-08.json`. Teacher Studio currently exports a JSON file for manual commit; it **does not publish directly**. For a new lesson, duplicate a JSON file, update its `id`, `lesson`, `title`, and data, then register it in `src/data.ts`. Automatic discovery and one-click publishing are future milestones.

## Known limitations
- Starter excerpts have blank Zhuyin; import authoritative character-level pronunciation before teaching.
- The editor is a JSON-based Phase 1 prototype, not yet a full form-driven authoring UI.
- No audio service, accounts, or backend.
- Vite base is set to `/clazzroom-builder/`; adjust if repository name changes.
- This package was generated separately and has **not** been pushed to GitHub.
