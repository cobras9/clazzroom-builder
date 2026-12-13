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
npm test
npx playwright install chromium
npm run test:e2e
```

## Publish
Push to `main`; in GitHub Settings → Pages choose **GitHub Actions** as source.

## Content workflow
Edit `content/lessons/lesson-07.json` or `lesson-08.json`. Teacher Studio currently exports a JSON file for manual commit; it **does not publish directly**. For a new lesson, duplicate a JSON file, update its `id`, `lesson`, `title`, and data, then register it in `src/data.ts`. Automatic discovery and one-click publishing are future milestones.

## Known limitations
- Only the existing two lines per lesson are included. No complete authorized source is present; import the full dialogues from authorized material before claiming lesson completeness.
- Existing excerpt annotations use conventional character readings (including 為 in 為什麼, 教 in 教室, 藏 in 捉迷藏, and particle 了). Neutral-tone particles are marked with a leading dot; lexical tones are retained rather than applying connected-speech tone sandhi. These annotations still need authoritative teacher review, particularly regional/neutral-tone conventions; automated validation is not proof of linguistic correctness.
- The editor is a JSON-based Phase 1 prototype, not yet a full form-driven authoring UI.
- No audio service, accounts, or backend.
- Vite base is set to `/clazzroom-builder/`; adjust if repository name changes.
- This package was generated separately and has **not** been pushed to GitHub.

## Zhuyin and validation
The reader keeps each Han character and its right-hand vertical Zhuyin in one non-splitting unit. First tone has no visible mark; other lexical tone marks have a reserved column beside the symbols; neutral tone appears above the symbols. The toggle hides pronunciation without removing text or punctuation.

Each `characters` entry must contain one Unicode character and concatenate exactly to the dialogue `text`. Published content requires Zhuyin on every Han character, non-Han text must have none, and game decks must not be empty. Draft lessons may leave readings blank. The structural parser accepts one to three ordered Bopomofo symbols, an optional trailing tone (including explicit first-tone `ˉ`), and a neutral `˙` at either end. Build and Teacher Studio preview/export enforce these checks. Neither validation nor a `published` status establishes source authorization, full-dialogue completeness, or context-sensitive reading accuracy.

Browser tests exercise both lessons at desktop and narrow-mobile widths, tone geometry and wrapping, the toggle, navigation, card decks, and Studio validation. The current navigation is a header, not a sidebar; its existing links are preserved.
