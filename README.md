# 小光頭華語教室 · Clazzroom Builder

React + TypeScript + Vite foundation for `cobras9/clazzroom-builder`.

## Included
- Complete Lesson 7–12 dialogues supplied by the project user, with reviewed character-level Zhuyin and supplied core phrases
- Shared lesson schema (Zod), reusable reading and random-card UI
- Traditional Chinese with character-level vertical Zhuyin
- Classroom lesson sidebar (overview, reading, core patterns, sentence game, random cards, quiz) and a sentence-reordering game built from each lesson's dialogue
- Teacher Studio Phase 1: form-based local authoring, persistent drafts, live classroom preview and validated JSON import/export
- Hash routing and GitHub Pages Actions deployment
## Run locally

```bash
npm ci
npm run dev
npm run build
npm test
npx playwright install chromium
npm run test:e2e
```

## Publish
In the repository's **Settings → Pages → Build and deployment → Source**, choose **GitHub Actions** instead of **Deploy from a branch**. The legacy `main` root contains Vite source files, not a production site; serving `/src/main.tsx` directly cannot run the app.

`.github/workflows/deploy-pages.yml` installs the locked dependencies with `npm ci`, runs `npm run build` (including content validation and TypeScript), uploads `dist` and deploys it using the official Pages actions. Pushes to `main` trigger deployment; pushes to `studio-phase1` do not. The Vite base is already `/clazzroom-builder/`.

Before dependency setup, the workflow rejects unresolved merge markers in tracked files. Resolve source and manifest conflicts before committing a merge; regenerate `package-lock.json` with `npm install`, then verify `npm ci` and the build. Do not commit `node_modules` or `.DS_Store`.

The workflow also runs the dependency-free `npm run validate:lockfile` before installation. It requires every declared Rollup and esbuild platform binary to be locked at the matching version and remain optional. macOS-only lockfiles can install locally but fail on the Linux Pages runner; do not add Linux binaries as unconditional dependencies.

If the lockfile is missing platform entries, regenerate it in a clean temporary directory containing **only a copy of `package.json`**, with neither `package-lock.json` nor `node_modules`: run `npm install --package-lock-only --ignore-scripts` there, copy the generated lockfile back, and review it for unintended version changes. Regenerating beside an existing `node_modules` tree can reproduce npm's optional-dependency pruning bug. Run `npm run validate:lockfile`, `npm ci`, build and tests before committing.

To deploy `studio-phase1` without merging its application changes:
1. Register this same workflow file on the default branch (`main`). GitHub requires the workflow to exist there before manual dispatch is available. Adding **only the workflow file** to `main` does not merge the Studio application changes; this step is not performed automatically.
2. Under **Settings → Environments → github-pages**, ensure any deployment branch restrictions allow `studio-phase1`. Preserve any required reviewer approvals.
3. Open **Actions → Deploy to GitHub Pages → Run workflow**, select **Branch: studio-phase1**, then click **Run workflow**. If the button is missing, check the default-branch prerequisite and your repository write access.
4. Wait for both **build** and **deploy** to succeed, then use the deployment URL reported by the workflow. A pushed workflow is not evidence of a deployed site.

A branch deployment replaces the repository's single Pages site; it is not a separate preview URL. A later successful `main` deployment replaces it again. This workflow does not change repository settings, merge branches or publish Teacher Studio drafts automatically.
## Editing

Edit the files in `content/lessons/` (`lesson-07.json` to `lesson-12.json`).
- `patterns`: core sentence patterns.
- `activities`: random-card games.
- `lines`: dialogue text and per-character Zhuyin (`characters`).
- `quiz`: learning assessment.

These files are the unified Classroom/Studio source. The older `content/lesson-*.json` files and `src/style.css` remain as legacy reference material; they are not imported by the application. The sidebar uses the shared Classroom sections rather than the older `sections` schema. Its classroom tasks, extra cards and assessment content have been carried into the unified application; the user's reviewed dialogue wording and core phrases remain authoritative.

The editor currently exports JSON for manual commit. It does **not** save to GitHub or offer authentication. To register a newly created lesson, add its import to `src/data.ts`.

## Teacher Studio local authoring
Open **Teacher Studio** from the header, or **編輯內容** from a classroom lesson to select that lesson's local draft. Classroom continues to use the checked-in lessons; editing a Studio draft never changes the student pages automatically.

Use the form to edit metadata, speakers, dialogue text and character-level Zhuyin. Add/delete/reorder dialogues and core sentence patterns; edit/reorder/add/delete cards and add/delete game decks. **新增課程** starts a blank lesson; **複製課程** deep-copies the selected lesson with a fresh ID and lesson number. Initial classroom copies and new/duplicated lessons start as drafts; marking content formal requires complete Zhuyin.

The live preview reuses the classroom reading and random-card components. Invalid content shows explicit errors rather than crashing or displaying a stale validated preview. When dialogue text changes, unchanged prefix/suffix readings are retained; the edited region starts with blank readings for teacher review. Drafts can omit Zhuyin, but malformed readings are always rejected.

Draft versions, selection and unapplied advanced JSON edits are stored in browser `localStorage` under `clazzroom.studio.v1`. Incomplete forms survive reload, but cannot be exported until shared validation passes. Storage failures are visible; corrupted stored data is not overwritten unless you explicitly choose recovery. Storage is local to this browser/origin, not cloud storage or a backup: export regularly, and do not edit the same workspace in multiple tabs.

JSON import validates before adding a new draft and never overwrites another draft. Advanced JSON changes must be applied or explicitly discarded before using the form; export validates pending JSON too. Existing quizzes remain intact and can be edited in advanced JSON.

To use an export in Classroom, save the downloaded `<id>.json` in `content/lessons/`, register a new lesson in `src/data.ts` (or replace the existing file), run the build and tests, then commit manually. There is no login, backend, remote publishing or automatic Git operation in this milestone.

## Known limitations
- Pronunciation follows the documented dictionary/lexical-tone convention below, not an audio model of connected speech. Teachers may adapt regional variants; automated validation is not proof of linguistic correctness.
- Browser-local drafts are not synchronized across devices or tabs. Clearing browser storage removes them; exported JSON is the portable backup.
- No audio service, accounts, or backend.
- Vite base is set to `/clazzroom-builder/`; adjust if repository name changes.

## Lesson source and pronunciation review
The full dialogues and core phrases were supplied by the project user for this change, not reconstructed from a third-party course. Wording, speaker names and punctuation are preserved, including `妳媽媽` in Lesson 7. Core phrases use the existing `patterns` field; Studio game decks are retained alongside the additional cards from main.

Every dialogue character was reviewed in its word/sentence context. Annotations retain lexical tones (including 一 and 不) rather than applying connected-speech tone sandhi; dictionary neutral tones and particles are explicit. Context-sensitive choices include 為 `ㄨㄟˋ`, 教 in 教室 `ㄐㄧㄠˋ`, 覺 in 覺得 `ㄐㄩㄝˊ`, 給 `ㄍㄟˇ`, 藏 in 捉迷藏 `ㄘㄤˊ`, and complement 得 `˙ㄉㄜ`.

Dictionary cross-checks against Taiwan Ministry of Education entries include [舒服](https://dict.revised.moe.edu.tw/dictView.jsp?ID=132968) (`ㄕㄨ ˙ㄈㄨ`), [喉嚨](https://dict.revised.moe.edu.tw/dictView.jsp?ID=81249) (`ㄏㄡˊ ˙ㄌㄨㄥ`), [時候](https://dict.revised.moe.edu.tw/dictView.jsp?ID=127914) (`ㄕˊ ㄏㄡˋ`), [休息](https://dict.revised.moe.edu.tw/dictView.jsp?ID=107349) (`ㄒㄧㄡ ㄒㄧˊ`), [吐](https://dict.revised.moe.edu.tw/dictView.jsp?ID=2784&ver=4) (`ㄊㄨˋ` for involuntary vomiting), [星期](https://dict.revised.moe.edu.tw/dictView.jsp?ID=110418) (`ㄒㄧㄥ ㄑㄧˊ`), [溜](https://dict.concised.moe.edu.tw/dictView.jsp?ID=14440) (`ㄌㄧㄡ` in 溜滑梯), [看看](https://dict.revised.moe.edu.tw/dictView.jsp?ID=77456) (`ㄎㄢˋ ˙ㄎㄢ`), and [石頭](https://dict.revised.moe.edu.tw/dictView.jsp?ID=167281&ver=4) (`ㄕˊ ˙ㄊㄡ`). These references inform the manual review; tests only guard the supplied text, reviewed choices and structural coverage.

Lessons 7–12 each use `sessions: 3`: one class per week for three weeks. Each class lasts 120 minutes including a 10–15 minute mid-class break; the teacher guides schedule a 15-minute break from minute 55 to 70 (105 minutes of activities). The schema records a class count, not duration or a calendar; no extra fields or UI are needed. Lesson 7's dialogue, Zhuyin and games are unchanged. Lesson 9's five supplied patterns each have a random-card deck; the sentence game uses the original dialogue, and the classroom task introduces the three-class neighborhood-map activity. Extra card scenarios are teacher practice, not additions to the dialogue.

The address `100` remains three digits with empty Zhuyin, and both half-width `?` marks remain exactly as supplied. Teachers can model saying 一百 without rewriting the source. Contextual choices include 還 `ㄏㄞˊ` in 還有, 沒 `ㄇㄟˊ` in 沒有人住, 棟 `ㄉㄨㄥˋ` and 隻 `ㄓ`. Education Ministry dictionary checks confirm [認識](https://dict.revised.moe.edu.tw/search.jsp?md=1&word=%E8%AA%8D%E8%AD%98&qMd=0&qCol=1) (`ㄖㄣˋ ˙ㄕ`), [鄰居](https://dict.revised.moe.edu.tw/search.jsp?md=1&word=%E9%84%B0%E5%B1%85&qMd=0&qCol=1) (`ㄌㄧㄣˊ ㄐㄩ`), [房子](https://dict.revised.moe.edu.tw/search.jsp?md=1&word=%E6%88%BF%E5%AD%90&qMd=0&qCol=1) (`ㄈㄤˊ ˙ㄗ`) and [朋友](https://dict.revised.moe.edu.tw/search.jsp?md=1&word=%E6%9C%8B%E5%8F%8B&qMd=0&qCol=1) (`ㄆㄥˊ ㄧㄡˇ`).

Lessons 10–12 follow Lesson 9's structure (`sessions: 3`, one random-card deck per supplied core pattern, dialogue-derived sentence game, classroom mission, five quiz questions). Supplied wording, speakers and punctuation are preserved exactly, including Lesson 10's half-width `?` and the space in `沒關係 ，`, which is stored as its own unannotated character. Erhua 一會兒 is annotated per character as `ㄧ ㄏㄨㄟˇ ㄦ` (MOE 一會兒). Contextual readings include 教 `ㄐㄧㄠ` (teach), 回去 `ㄏㄨㄟˊ ˙ㄑㄩ`, 沒關係 `ㄇㄟˊ ㄍㄨㄢ ˙ㄒㄧ`, 地方 (place) `ㄉㄧˋ ˙ㄈㄤ`, 旋轉 `ㄒㄩㄢˊ ㄓㄨㄢˇ` and 扯鈴 `ㄔㄜˇ ㄌㄧㄥˊ`; every MOE-attested word in these dialogues was checked against the revised dictionary.

## Zhuyin and validation
The reader uses larger Han characters (52px desktop, 44px narrow mobile) and centres one-, two- and three-symbol Zhuyin stacks vertically beside them. First tone has no visible mark; other lexical tone marks align to the final symbol in a reserved right-hand column. The neutral dot is centred directly above the first symbol and drawn independently of font metrics. All pronunciation marks share one colour. Each character, its Zhuyin and following closing punctuation stay together when wrapping; punctuation aligns with the character. The toggle hides pronunciation without removing text or punctuation. Classroom and Studio preview share this rendering.

Each `characters` entry must contain one Unicode character and concatenate exactly to the dialogue `text`. Published content requires Zhuyin on every Han character, non-Han text must have none, and game decks must not be empty. Draft lessons may leave readings blank. The structural parser accepts one to three ordered Bopomofo symbols, an optional trailing tone (including explicit first-tone `ˉ`), and a neutral `˙` at either end. Build and Teacher Studio preview/export enforce these checks. Neither validation nor a `published` status establishes source authorization, full-dialogue completeness, or context-sensitive reading accuracy.

## Classroom
Each lesson page has a sidebar (a horizontally scrolling bar on narrow screens) linking to its overview, reading, core patterns, sentence game, random cards, classroom task and quiz. Random cards include the instruction to say a complete sentence and avoid consecutive repeats when a deck has multiple cards. Existing `?section=reading`, `games` and `assessment` links continue to work. The sentence game (句子重組) splits each multi-clause dialogue line at punctuation, shuffles the phrases and asks students to tap them back into order; it needs no extra JSON fields, so lessons authored in Teacher Studio get it automatically and the Studio preview shows it.

Browser tests exercise Lessons 7–12 at desktop and narrow-mobile widths: tone geometry and wrapping, the Zhuyin toggle, sidebar navigation, the sentence game, every card deck, and the Studio authoring/import/export flows.

## Cooperative game templates (Milestone 1.2, phase one)
Lesson 7 adds **誰是神秘病人？** and **醫院緊急任務** to the sidebar. Existing games remain available; the Lesson 8 board template is described below. Auction games are not included.

The optional `playGames` JSON field contains at least three unique fictional patients (`id`, annotated `name`, `symptoms`, `started`, `clue`), annotated `helpers`, `mystery: {seconds, stages}` and `physical: {seconds, stations}`. Each of the three stages/stations has a `title` and an annotated `prompt` (`text`, `characters`, using the dialogue annotation format without `speaker`). Timers accept 10–1200 seconds. The published-content validator checks every annotated game text, unique patient IDs and three stages/stations. Any lesson with this field can use the shared templates; no lesson-number condition is needed.

Studio retains this field through local saving, duplication, JSON import/export and the shared game preview. Edit it in advanced JSON; this phase does not add a separate game-data form. Older drafts without `playGames` remain valid; import the updated Lesson 7 JSON as a new draft to use the games.

Mystery cards start hidden and are unmounted while hidden (including their accessibility labels). Turn off the projector or have others turn away **before** revealing a card to its sole reader, then hide it before questioning; this is a shared-device information-gap activity, not authentication or multi-device privacy. Public prompts do not expose patient answers. Teachers confirm each of three spoken stages; one star is awarded per completed round, never by the timer or by generating another patient.

The physical mission samples three distinct patients. Each must complete all three sequential stations, with teacher confirmation, before the team receives its badge. Move by walking or use seated card-passing; never move another child's body, simulate treatment or request personal health data. Clues are fictional language prompts, not medical causes or advice.

Both games offer three prompt levels and a Zhuyin toggle. Timers start only on request, can pause/reset, and expiration does not penalize children or automatically award completion. Progress is local to the mounted activity; navigation/reload resets it. Mystery defaults to a 60-second round; physical missions default to 15 minutes, leaving time for setup and reflection in a 15–20 minute classroom block. Browser tests cover both at 1280px desktop and 320px mobile, plus existing classroom and Studio regressions.

## Playground board template
Lesson 8 adds **遊戲大富翁 Playground Adventure** to its sidebar. Configure 2–4 unique team names, choose one of three language levels and take turns rolling 1–6. A roll displays a provisional destination; the actual token and score change only when the teacher confirms the spoken task. **再試一次** leaves the team in place, awards no stars and passes the turn, so everyone participates. Stars depend on the task (normally one; reward spaces two). After every team takes a turn the round advances; the supplied twelve-space circular board ends after three rounds, not at a finish line. Student-facing instructions, turn, result and task text carry Zhuyin (teacher-entered team names are shown as typed). The challenge space keeps the designed "看看誰站得久" comparison: one volunteer from each of two teams stands for at most ten seconds (chair support or a seated hold-the-paper alternative is fine) and the team describes who stood longer; the comparison does not affect stars. Celebrate shared language practice rather than speed or physical ability; no running or forced movement.

The optional `boardGame` field contains `rounds` (1–10), `spaces` (6–24 task IDs, repetitions allowed) and `tasks` (unique `id`, `icon`, annotated `title`, three annotated `prompts`, three annotated `examples`, and `stars` from 1–3). All references and published Zhuyin are validated. `teamTurns.ts` provides lesson-independent teams, turns and scoring; `boardState.ts` handles provisional moves and teacher resolution; the shared component uses an injectable random function. Other lessons can reuse the template without lesson-number checks. Lesson 8's original dialogue, annotations, random cards and other games are unchanged.

Studio preserves board data through local saving, duplication, advanced JSON editing, import/export and the shared board preview; no new form editor is added. Import the revised Lesson 8 JSON to add the template to old drafts. Scores, positions and turns are in-memory only and reset on navigation/reload. **重設遊戲** retains configured team names but clears all progress; **重新設定隊伍** returns to setup. Spoken accuracy is teacher-confirmed, not automatically recognized. Browser coverage includes 1280px desktop and 320px mobile.

## Lessons 9–12 game adaptations

Each lesson adds two activities using the existing templates, without changing its dialogue, core patterns or earlier games:

| Lesson | Activities |
| --- | --- |
| 9 | 鄰居偵探 (mystery), 鄰居地圖闖關 (physical) |
| 10 | 文化週策展闖關 (physical), 文化週大富翁 (board) |
| 11 | 遊樂園神秘遊客 (mystery), 遊樂園大富翁 (board) |
| 12 | 神秘生日卡片 (mystery), 生日卡片工作坊 (physical) |

Optional `playGames.modes` selects the enabled scenario activities; omitting it preserves both Lesson 7 games. Optional `presentation` supplies annotated titles, four card-field labels, instructions, safety, difficulty hints, completion and expiration text. Steps can supply annotated `titleText`; boards can supply an annotated `title`. All these fields are validated and retained by Studio import/export and preview. The existing `patients`/`symptoms` field names are retained for JSON compatibility, but adapted screens show scenario-specific labels, not medical terminology. No new game-editing form is added. Old drafts must be reimported to receive new game data.

Use fictional maps and birthdays only. Children need not disclose addresses, dates of birth or health information. Physical tasks can be completed by seated card-passing; the cultural activity uses paper balls rather than food. Teachers confirm spoken completion before awarding progress; navigation/reload resets game state. Lesson 7/8 content and default behavior are unchanged.
