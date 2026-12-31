# Kotoba Dojo — audit and implementation report

December 2026. This round covers the "Complete UI/UX, Functionality & Learning Experience Overhaul" brief. Earlier rounds (the redesign brief, expression-first learning and School mode) are summarised at the end, because much of this brief was already in place.

## 1. Audit

### Architecture

- **App:** a framework-free, single-page app. Sources in `src/` (`js/` and `css/`, numbered by load order) are built by `node build.mjs` into one `index.html` plus `late.js`, which holds the chat, the town, the topic and expression data, and loads after the first screen. There are no runtime dependencies. `vendor/` holds only the offline font and stroke data.
- **Data:** `build-data.mjs` is run by GitHub Actions on every push. It builds `data/` from open sources: the JLPT lists, JMdict, KANJIDIC, KanjiVG, Tatoeba, the hanabira grammar and native recordings. Credits are in `LICENSES.md`. Without the built data the app runs on a 118-word starter set (`00-starter-data.js`).
- **Storage:** `localStorage` holds settings, progress (one store, keyed by card id), the review log, lists and game progress. IndexedDB holds imported Anki decks. Backup and restore is a JSON file. A service worker gives offline use.
- **Scheduler:** FSRS-5 with its published default parameters, a well-documented modern algorithm. The audit found it appropriate, so it was kept unchanged.
- **Deployment:** GitHub Pages through `.github/workflows/deploy.yml`. It checks that `index.html` matches `src/` and runs the tests before anything is published. Paths are relative, so the `/Kotoba-Dojo/` base works.

### What was checked

- Every view at 360 px and 1280 px, with a script recording page errors, console errors, horizontal overflow, unlabelled controls, small touch targets and images without alt text.
- Light and dark mode.
- The unit tests, plus click-through tests of the main flows.

### Findings

| Area | Finding | Status |
| --- | --- | --- |
| Robustness | Opening an unknown view (an old link or a typo) threw a TypeError and left a blank page | **Fixed**: falls back to Home |
| Review | Cards couldn't be suspended or reset one at a time (the brief asks for both) | **Added** |
| Code | The "Your record …" line was copied six times across views | **Merged** into `recLine()`, which now carries Suspend and Reset |
| Library | The word list had no filter for learned/unlearned/starred, or for kanji vs kana-only words | **Added** |
| Home | Nothing answered "what did I learn recently?" | **Added** a "Studied recently" card (real answers, last 3 days) |
| Touch targets | "Another quote" was 27 px high | **Fixed**: 40 px. The remaining small targets are inline credit links in running text, which is acceptable |
| Console | No errors on any view. The only network failure is Google Fonts in a sandbox without internet, and the app falls back to system fonts | OK |
| Overflow | None at 360 px | OK |
| Labels | The audit flagged chips inside collapsed `<details>` panels; on inspection all of them have visible text | OK, false positive |
| Working features | Search, the FSRS review with forecast and limits, the dashboard, progress charts, settings, backup and restore, Anki import, mock exams, writing, listening, the reading library, conjugation and pitch accent all worked. None needed rebuilding | Kept |

## 2. Visual improvements

The default Dojo design (ivory, charcoal ink and muted vermilion, with Shippori Mincho for display text and Zen Kaku Gothic for Japanese) already matched most of the requested direction. The brief's missing elements were added as one small layer, `src/css/25-washi.css`, without restyling working screens:

- **Washi paper:** a faint fibre texture behind the light theme, drawn once as an inline SVG with no image download. Dark mode stays flat charcoal.
- **Deep navy (`--navy`)** as the second colour. It marks the selected mode and segmented control, so vermilion is kept for the one main action on each screen.
- **Seigaiha (wave) pattern:** a thin band under the header, and the corner of the main "next step" card on Home.
- **Restrained gold:** the streak and full-marks stars only.
- Light and dark tokens for all of the above. Reduced motion is respected.

## 3. Functionality improvements

- **Suspend and reset single cards** from any word, kanji, kanji-reading, kana, grammar or expression page.
  - A suspended card keeps its whole history and is parked out of the schedule. Every due check, the forecast, the flashcards and the learn rounds skip it.
  - Unsuspending it, or answering it anywhere, returns it to its old schedule.
  - Review lists suspended cards, with "Unsuspend all".
  - Reset needs a second tap within four seconds, so it can't happen by accident.
- **Word list filters:** status (new, learning, known, starred) and writing (kanji or kana only). These are browse-only, so they never change what you study.
- **Studied recently** on Home, which can be switched off under Settings → Home screen.
- **Unknown views go home** instead of breaking.
- **Mixed-kind quizzes** in the quiz engine (words, kanji and grammar in one test), used by the School graduation exams.

## 4. New features in this period

- **School** (Learn, Library and Practice): Preschool to University, each grade teaching differently.
  - Tap-only picture and sound games for kana and first words.
  - Subject classes by JLPT level.
  - Graduation exams that move you up a grade.
  - Child-friendly mode, which hides chat until a grown-up answers a sum.
- **Everyday expressions:**
  - 111 expressions in 18 situations.
  - Comparisons and sentence frames.
  - Recognise and use cards.
  - Real recorded sentences, with a listening exercise.
  - A native-speaker review workflow.
- **Card suspension and reset**, word list filters, and Studied recently (this round).

## 5. Files

**Created this round:** `src/css/25-washi.css`, `tests/suspend.test.mjs`, `IMPLEMENTATION-REPORT.md`

**Modified this round:**

- `src/index.html`
- `src/js/03-progress-spaced-repetition.js` (suspend, wake, `recLine`)
- `src/js/04-state.js`
- `src/js/05-views.js`
- `src/js/06-quiz-engine.js`
- `src/js/07-grammar-data.js`
- `src/js/10-kana.js`
- `src/js/12-render-actions.js`
- `src/js/21-grammar-chapters.js`
- `src/js/24-kanji-readings-in-use.js`
- `src/js/30-genki-practice.js`
- `src/js/38-hubs.js`
- `src/js/40-review.js`
- `src/js/47-expressions.js`
- built `index.html` and `late.js`

**Earlier in this period:**

- School: `src/js/48-school.js`, `src/css/24-school.css`
- Expressions:
  - `src/js/46-expr-data.js`, `46-expr-checked.js`, `47-expressions.js`, `src/css/23-expressions.css`
  - `lib/expr-listen.mjs`, `tools/expr/`, `data-src/expressions-review.csv`
  - tests: `tests/expressions.test.mjs`, `tests/expr-listen.test.mjs`

## 6. Testing

- **Unit tests:** `node --test tests/*.test.mjs` gives 47 passing, 0 failing. They cover FSRS scheduling and skills, usage data, everyday words, expression data and recorded-sentence picking, and suspend and wake.
- **Build check:** `node build.mjs --check` confirms `index.html` and `late.js` match `src/`. It also runs in CI before every deploy.
- **Browser (Playwright, Chromium):**
  - Every view at 360 px and 1280 px: no page or console errors, no overflow.
  - Suspend → card not due and listed in Review → Unsuspend all → due again.
  - Reset with two taps.
  - Word list filters.
  - The unknown view falls back to Home.
  - Dark mode.
  - School classes and exams, and the expression lessons.
- **Persistence:** all changes write through the existing `save()` / `store.set` and survive a reload. Suspension uses extra fields on the existing progress entry, so older backups still import and older app versions read the data correctly.
- **Deployment:** pushed to `main`, and the "Build data and deploy" workflow ran its tests and published to GitHub Pages.

## 7. Remaining limitations

- **No synthetic voice.** The brief suggests browser speech synthesis. The project owner's standing rule is native recordings only, so words, sentences and expressions play real recordings where they exist, with no autoplay except listening questions. Single kana have no recordings yet; Preschool shows their sound in letters for a parent to read.
- **No frequency data for expressions** until NINJAL's CEJC table terms are confirmed.
- **Expressions not yet native-checked.** They are marked as such, and the review sheet and tools are ready.
- **Kanji library filters:** the kanji list has frequency and JLPT ordering but not the new status filters. They could be added the same way as the word list.
- **Local testing used the starter set.** The full data is only built in CI, so picture- and recording-dependent screens were tested with sample data.

## 8. Deployment

The project builds and deploys on GitHub Pages through the existing workflow, with no backend, no new dependencies and relative paths. Existing progress, settings and backups are untouched.

## Addendum: UI/UX review (ui-ux-pro-max checklist), 21 Dec 2026

Every main view was measured at 390 px as a touch device, in light and dark mode. The checks covered touch targets, text contrast, text under 12 px, and emoji used as icons.

- **Touch targets:** on touch screens, the header buttons (search, theme, profile, logo) were 34 px; they are now 44 px. Segmented controls, chips, small buttons and the grammar level tabs are also at least 44 px tall.
- **Furigana:** never smaller than 10 px. It was 8.8–9.4 px in sentences on phones.
- **Small text:** labels at 10.5–11.5 px (week days, calendar key, tile meanings, chip counts, mode labels) are now 12 px.
- **Contrast:**
  - School grade names were written in the grade colour (orange on ivory, 2.0:1). They are now mixed toward the ink colour to pass in both themes.
  - The station-sign banner had white text on the light line colours in dark mode (2.1:1). It now uses dark text.
- **Emoji as icons replaced:**
  - The theme switch uses SVG sun and moon icons.
  - Grammar chapters show a seal with the chapter's first character (基, 時, 理…) instead of 🧱 💭 🧭.
  - School uses SVG lock and graduation-cap icons, and a drawn はなまる instead of 💮.
  - Emoji inside chat messages and the kanji part pictures are content, so they stay.
- **Not adopted:** the tool's generic design system for "education apps" (indigo, claymorphism, Comic Neue, a testimonials landing page) contradicts the brief's direction (washi, navy, muted red, no generic look) and doesn't fit a study app, so it wasn't applied.

## Addendum: full review (ui-ux-pro-max + frontend-design), 21 Dec 2026

**Workability**
- **Click crawl:** every visible button on 23 screens was clicked, 243 in all (destructive actions such as Reset or Import were skipped). Result: no errors, no buttons without a handler.
- **End-to-end flows:** word lessons, flashcards, a word test, a kana lesson, Review and a School class all run to completion. Progress, School stars and the chosen design all survive a reload.
- **Bug fixed:** a learning round could crash while building wrong answers if an item without dictionary senses landed in the pool (`vgl` in `05-views.js`).

**Design**
- **Hub tiles (Learn, Library, Practice):** the generic line icons in tinted squares are replaced by the kanji for each activity: 復 review, 読 reading, 問 word quiz, 書 kanji writing, 文 grammar, 聞 listening, 試 exam, 学 School, and so on. This is the same device as the mode tiles (場 札 学 試) and the welcome page, so the whole app shares one visual language tied to its subject.
- **Interface copy:** spaced em dashes and "label · tap to…" strings in results screens and settings were rewritten as plain sentences, for example "Missed this round (3). Tap one to look again." Dialogue lines that use a dash between two speakers were left alone.
- **Checks that passed:** no all-caps labels anywhere, no text-contrast failures in either theme, and every button has a handler.
- **Left as they are:** Sakura and Ocean stay simple colour variants, and the Clay design follows its own brief.

## Addendum: comparison with leading Japanese apps, 21 Dec 2026

I checked Kotoba Dojo against what learners rate highly in WaniKani, Bunpro, renshuu, jpdb, Jiten and current Japanese kanji/FSRS apps.

**Already here:** FSRS reviews, kanji writing, native audio, mock exams, graded reading, conjugation drills, pitch accent, Anki import, cram and trouble spots (similar to Bunpro's ghost reviews), School, everyday expressions.

**Added in this round:**
- **Read your own text:** paste any Japanese and see each word marked as known, learning or new, with how much of the text you already know, plus one tap to add the new words. This is the idea jpdb and Jiten are known for.
- **Conjugation-aware search:** searching a conjugated form finds the dictionary word, as dictionary apps do. The index is built from the app's own conjugator, so a form is only matched if the app itself would produce it.
- **Furigana over unstudied kanji only:** the default in renshuu, here as a setting.

**Tests:** 49 unit tests, including the new `tests/lookup.test.mjs`, plus the full click crawl, which now includes the text reader.

## Addendum: the hall redesign, 22 Dec 2026

**Why:** the previous default (cream background, warm red accent, Inter, rounded cards, icon tiles, stat boxes) was very close to the most common look of AI-made pages, and it was plain.

**References:** WaniKani and Bunpro users' feedback on their dashboards (people want to see the actual kanji and the review forecast, not big totals), Japanese dojo name-plate walls (名札掛け), and shop curtains (暖簾).

**What changed**
- Home opens with the curtain (one next action) and the wall of plates (`src/js/51-hall.js`, `src/css/27-hall.css`). Library has a bookshelf, Review shows the next cards face up.
- Lists replace card grids on Learn, Library and Practice. School grades have a coloured cloth tab, situations use kanji instead of emoji, and the study card is larger and set in Kaisei Tokumin.
- Removed: cream and terracotta, Inter, icon tiles, coloured side stripes, the dashed box, the all-caps card label, and the paper texture and wave pattern from the earlier washi layer.

**Bugs fixed**
- The washi layer had broken the sticky phone header and the desktop header position.
- "Next" after an answer was white on white in the Dojo design.
- The due count in the tab bar was unreadable in Station, Terminal, Sakura and Ocean.
- Level tags in those four designs, and the answer bar in several designs, had too little contrast.
- The level check was described as 5 minutes in some places and 10 in others; the short descriptions no longer give a time.

**Correction:** the previous addendum said there were no all-caps labels anywhere. There was one, on the flashcard ("WORD"). It is gone.

**Checked:** 16 screens for text contrast in all six designs, light and dark; the answer bar in the same twelve combinations; 247 buttons clicked with no errors; full lesson, test, review and School flows; empty and new-user states; 360, 390 and 1280 px; a wall with 8,000 words; 49 unit tests. All in a test browser with sample progress and the starter data, not on a physical phone.

## Addendum: shadcn/ui patterns, 31 Dec 2026

**Decision:** shadcn/ui is a set of React and Tailwind components. This app has no framework, so using the library itself would mean rewriting every screen. Its component behaviour was rebuilt here instead (`src/js/52-shell.js`, `src/css/28-shell.css`), with native `<dialog>` elements and each design's own colours. No shadcn code is included.

| shadcn component | Here |
| --- | --- |
| Alert Dialog | `ask()`, replacing ten browser `confirm()` pop-ups |
| Sonner | `toast(message, undo)`: Undo for card reset, suspend, custom words and full reset |
| Command | Ctrl/⌘ K or `/`; also handles Enter correctly while a Japanese keyboard is converting |
| Drawer | word panel: labelled dialog, focus kept inside and returned, swipe to close |
| Tabs | Settings: You, Study, Look, My words, Backup |
| Kbd | key hints on buttons (only with a mouse and keyboard) and a shortcuts list |

**Bug fixed:** Back left the app from every screen except an open word panel, even mid-lesson. Screens are now in the browser history. Finished rounds leave no entry behind, scroll position returns, and a round in progress asks first.

**Checked:** 41 history, dialog, swipe, undo, tab and command-menu checks; text contrast of the new parts in 11 design and theme combinations; the full click crawl including every Settings tab; lesson, test, review and School flows; 49 unit tests.

## Addendum: sections, 31 Dec 2026

- Every main section has its own curtain and colour, and inner pages carry the same cloth behind their title (`src/css/29-sections.css`). Learn is an alcove of hanging scrolls, Practice a 4½-mat room. "Read your own text" moved from Drills to "Use it".
- Updates: the service worker now always checks the page with the server instead of accepting the browser's 10-minute copy, and an open app offers "A new version is ready" when one is published.

## Addendum: softer shapes, 31 Dec 2026

Feedback: the look was too square and pointy. `src/css/30-soft.css` rounds every design except Terminal: curtain panels end in rounded corners, plates, scrolls, mats, books, cards, buttons and lists are rounded, with smaller radii inside larger ones. The default design now uses one rounded family, Zen Maru Gothic, in place of Kaisei Tokumin and Zen Kaku Gothic New.

## Addendum: the Mochi design, 31 Dec 2026

A seventh, optional design for testing (`src/css/31-mochi.css`, `mochi()` in `src/js/51-hall.js`). It reuses the Dojo layout rules and changes materials, shapes and motion only. Headings use Mochiy Pop One (SIL Open Font License, Google Fonts); words being studied stay in Zen Maru Gothic so their shapes are standard. The mochi character is original. Dojo is still the default.
