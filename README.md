# 小光頭華語教室 · Clazzroom Builder

React + TypeScript + Vite prototype for [cobras9/clazzroom-builder](https://github.com/cobras9/clazzroom-builder).

## Included
- Complete Lesson 7 and Lesson 8 dialogues supplied by the project user (eight lines each), with reviewed character-level Zhuyin and supplied core phrases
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
- Pronunciation follows the documented dictionary/lexical-tone convention below, not an audio model of connected speech. Teachers may adapt regional variants; automated validation is not proof of linguistic correctness.
- The editor is a JSON-based Phase 1 prototype, not yet a full form-driven authoring UI.
- No audio service, accounts, or backend.
- Vite base is set to `/clazzroom-builder/`; adjust if repository name changes.

## Lesson source and pronunciation review
The full dialogues and core phrases were supplied by the project user for this change, not reconstructed from a third-party course. Wording, speaker names and punctuation are preserved, including `妳媽媽` in Lesson 7. Core phrases use the existing `patterns` field; existing game decks are unchanged.

Every dialogue character was reviewed in its word/sentence context. Annotations retain lexical tones (including 一 and 不) rather than applying connected-speech tone sandhi; dictionary neutral tones and particles are explicit. Context-sensitive choices include 為 `ㄨㄟˋ`, 教 in 教室 `ㄐㄧㄠˋ`, 覺 in 覺得 `ㄐㄩㄝˊ`, 給 `ㄍㄟˇ`, 藏 in 捉迷藏 `ㄘㄤˊ`, and complement 得 `˙ㄉㄜ`.

Dictionary cross-checks against Taiwan Ministry of Education entries include [舒服](https://dict.revised.moe.edu.tw/dictView.jsp?ID=132968) (`ㄕㄨ ˙ㄈㄨ`), [喉嚨](https://dict.revised.moe.edu.tw/dictView.jsp?ID=81249) (`ㄏㄡˊ ˙ㄌㄨㄥ`), [時候](https://dict.revised.moe.edu.tw/dictView.jsp?ID=127914) (`ㄕˊ ㄏㄡˋ`), [休息](https://dict.revised.moe.edu.tw/dictView.jsp?ID=107349) (`ㄒㄧㄡ ㄒㄧˊ`), [吐](https://dict.revised.moe.edu.tw/dictView.jsp?ID=2784&ver=4) (`ㄊㄨˋ` for involuntary vomiting), [星期](https://dict.revised.moe.edu.tw/dictView.jsp?ID=110418) (`ㄒㄧㄥ ㄑㄧˊ`), [溜](https://dict.concised.moe.edu.tw/dictView.jsp?ID=14440) (`ㄌㄧㄡ` in 溜滑梯), [看看](https://dict.revised.moe.edu.tw/dictView.jsp?ID=77456) (`ㄎㄢˋ ˙ㄎㄢ`), and [石頭](https://dict.revised.moe.edu.tw/dictView.jsp?ID=167281&ver=4) (`ㄕˊ ˙ㄊㄡ`). These references inform the manual review; tests only guard the supplied text, reviewed choices and structural coverage.

## Zhuyin and validation
The reader keeps each Han character and its right-hand vertical Zhuyin in one non-splitting unit. First tone has no visible mark; other lexical tone marks have a reserved column beside the symbols; neutral tone appears above the symbols. The toggle hides pronunciation without removing text or punctuation.

Each `characters` entry must contain one Unicode character and concatenate exactly to the dialogue `text`. Published content requires Zhuyin on every Han character, non-Han text must have none, and game decks must not be empty. Draft lessons may leave readings blank. The structural parser accepts one to three ordered Bopomofo symbols, an optional trailing tone (including explicit first-tone `ˉ`), and a neutral `˙` at either end. Build and Teacher Studio preview/export enforce these checks. Neither validation nor a `published` status establishes source authorization, full-dialogue completeness, or context-sensitive reading accuracy.

Browser tests exercise both lessons at desktop and narrow-mobile widths, tone geometry and wrapping, the toggle, navigation, card decks, and Studio validation. The current navigation is a header, not a sidebar; its existing links are preserved.
