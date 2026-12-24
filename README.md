# Ninja Sabar

A 2D pixel-art endless runner with troll traps. Everything (art, sound, UI) is procedural, with no external assets.

- `src/ninja-sabar.html` — game source (artifact body)
- `index.html` — standalone build (`node tools/build.js`)
- `tools/test.js` — runs the self-tests in headless Chromium (`node tools/test.js <out-dir> tests`)
- `tools/visual.js` — trap screenshots, death flow, FPS, mobile touch

Features: 4 zones (each with its own traps, music and a boss at the end), checkpoints, and a Daily Challenge (same course for everyone, with a shareable result).

Controls: Space/↑ jump (press again in the air for a double jump), ↓ slide, P pause, R restart, M sound, N music, ` or F2 debug (I = invincible).


## Stage 4 — Arena

- Same 60-second seeded course for everyone, rotating at midnight WIB (UTC+7). Arena has no checkpoint and is separate from normal/ daily Dojo progress.
- The daily leaderboard keeps one best result per browser ID, ranks the top ten by score then distance, and offers ghost challenges. Submissions require an explicit button press. The server recomputes scores from the recorded fixed-step input. This detects forged score values; it does not prevent automated players or browser ID changes.
- Challenge links resolve to the runner's best record for that date, available for up to seven days. Access still depends on the host's sharing settings.
- Simpan GIF exports the last seconds from the existing replay ring without audio.

### Run locally

Use Node.js 24+. Run `npm test` for the leaderboard/validation integration tests, or `npm run dev` to play at http://localhost:4173. Local preview uses an in-memory SQLite database; its leaderboard resets when the server restarts. Opening index.html directly supports normal play, local Arena ghosts and GIF export; a server is needed for global scores.

To host the Arena API on Cloudflare Workers, run `npm run build`, set the Worker entry point to `dist/server/index.js`, provision a D1 binding named `DB` and apply the schema in `arena.sql` once. Keep the game source and the server build on the same version. Do not put credentials in this repository. The existing `node tools/build.js` still builds index.html from the synchronized src/ninja-sabar.html.
