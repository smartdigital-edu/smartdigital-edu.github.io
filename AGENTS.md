# Notes for coding agents (Codex, Claude Code, …)

One Vite + vanilla JS codebase that builds three PWAs: **Kiddora** (bilingual EN/BM early learning, ages 3–6), **Grammar Hub** (KSSR English grammar) and **Kiddy Reads** (50 read-along storybooks). Read `README.md` first, then `src/apps/kiddora/config.js`, `src/games/index.js` and `src/games/kd/`.

## Finished job: the old Kiddora games, ported natively

Port every game from the old Kiddora site (https://bijakdigital21-lang.github.io/KIDDORA/, source: github.com/bijakdigital21-lang/KIDDORA, main code in `scripts/app-05-transport-*.js`) into this app, module by module.

- **No iframe, bridge or redirect.** Copy the layout, questions, sounds (Web Audio, same notes), messages and sizes 1:1.
- **Done:** ABC (8 games), 123 (10 games), Colour (7), Animals (4), Body Parts (4), Shapes (4), Transport (4), Fruit & Vegetable (3), Jobs (3), Colouring, Space Adventure, Puzzle, Emergency Hero, Money (Little Money Explorer) and Kiddy Reads. See `src/games/kd/` and the git log on `dev`.
- **Grammar Hub (done 2026-12-13):** a 1:1 copy of the old Grammar Hub (https://bijakdigital21-lang.github.io/Grammarhub./): same 13 topics, lessons, 547 questions, spelling pictures, sentences, sounds and look. Game: `src/games/gh/topic.js` (+ `data.json`, `gh.css`); look: `src/apps/grammarhub/classic.css` and the `classic` app option (side menu in `src/core/shell.js`, home in `src/core/screens/main.js`).
- **Kiddy Reads app (2026-12-13):** the storybooks are their own app (`APP=kiddyreads`, `src/apps/kiddyreads/`, served at `/kiddyreads/`). Same Firebase project and allowlist, so the same account logs in; no learner profiles or scores (`start` opens the library after login). Kiddora no longer has a Kiddy Reads tile (removed at the owner's request), and the storybook files ship only in the Kiddy Reads build.
- **Bijak Math app, shown as "Minda Math" (2026-12-17):** renamed at the owner's request with the robot logo (`public/images/bijakmath/logo.webp`) and a blue/yellow theme (the "Minda Math look" block at the end of `bm.css`); the code id and folders stay `bijakmath`, but it is served at `/mindamath/` (`path` in `src/apps/meta.js`); the build also writes `/bijakmath/`, a page and service worker that forward old links and installed copies there. Originally a copy of the old Bijak Math (https://bijakdigital21-lang.github.io/bijakmath/) as its own app (`APP=bijakmath`, served at `/bijakmath/`): same 67 topics (Tahun 1–6), 1,655 questions in BM and English, sounds and look. Login uses our accounts and allowlist instead of Google; learners and scores are saved in our database. Code: `src/apps/bijakmath/config.js` (login card) and `src/games/bm/` (the whole app as one engine). Since 2026-12-17 each quiz is half the original questions and half new picture / interactive ones made fresh each time (`gen.js` makes them, `visuals.js` draws clocks, coins, fractions, rulers, scales and charts, `answers.js` has the tap, type, order, coins, colour-in and set-the-clock answers). Every new question has `how` (the "Cara kira" steps shown after answering). The original 1,655 questions have `howMs` / `howEn` too: written in `scripts/bm-how/how-t*.txt` and merged into `data.json` by `node scripts/bm-how/build.mjs`, which also checks the answer appears in the working. That build also fixes 9 wrong answers from the old site (listed in `FIXES` in `build.mjs`); edit the `.txt` files and rerun it, never `data.json` by hand.
- **Migration complete:** every module from the old site and its background music (`src/core/music.js`, same tune at volume 0.2, follows the 🔊 button, plays only when signed in) are ported.

### How a game is wired

- Each game is an engine `(root, config, api)`, registered in `src/games/index.js` and added to its module in `config.js` with `act(...)`.
- A module with `page: { title, sub }` gets the picture-card menu.
- Shared styles are in `src/games/kd/kit.css`; shared helpers are in `src/games/kd/n123kit.js`.
- Every game except the "Learn" ones calls `api.finish({ correct, total })`, which saves the score.
- BM speech uses the recorded voice in `src/core/malayVoice.js`.

### Pictures

- The old site's own files and its Imgur pictures belong to the owner: copy them into `public/images/kiddora/` and add a row to `CREDITS.md`.
- Google Images and Unsplash pictures: since 2026-12-12 the owner has chosen to copy these too (their decision, after being told they are other people's photos). Copy them into `public/images/kiddora/`, list them in `CREDITS.md` as Google/Unsplash thumbnails used at the owner's request, and use emoji only when a picture can't be fetched.

## Rules

- **Testing:**
  - After changes, run `npx vitest run` and `npm run e2e`.
  - Test each game to the end in the browser (`npm run dev`; demo login `demo@kiddora.test` / `demo123`), on a phone-sized screen too.
- **Git:**
  - Commit each finished module on the `dev` branch.
  - Don't push unless the owner says so. Pushing `dev` deploys staging, and `main` is the live site: release only when the owner says "release" or "push to prod".
- **Security:**
  - Never commit `.env`.
  - Admin-approved emails only, no open sign-up.
- **Talking to the owner:** they're not technical. Explain things simply, and check before saying something is done.
