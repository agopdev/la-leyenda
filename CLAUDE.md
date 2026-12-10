# CLAUDE.md

Static site (no build step, no backend): `index.html`, `style.css`, `app.js`, `config.js`, `mail.js`, puzzle pages (`sello-luz/`, `piedra-aullante/`, `mensaje-crepusculo/`), `bosque/index.html`, `404.html`. Deployed to GitHub Pages by `.github/workflows/deploy.yml` on push to `master`.

## Rules
- Plain HTML, CSS and vanilla JS only. No frameworks, no bundlers, no npm.
- Code identifiers in English; user-facing text in Spanish. No code comments unless necessary.
- Never use em dashes in user-facing text.
- Content (texts, answers, coordinates, rewards, audio trimming, shop, letter) lives in `config.js`; prefer editing it over `app.js`.
- Progress is stored in `localStorage` under `storageKey`. State is deep-merged with defaults on load, so adding fields is safe. Never rename existing state fields or `storageKey`, or the player loses progress mid-game after a deploy.
- `bosque/index.html` signals completion by writing `${storageKey}:forest = "1"`; the main page awards rupees from that key.
- After changing CSS or JS, bump the `?v=` query in `index.html`, the three puzzle pages and `bosque/index.html`.
- Email goes through EmailJS (`mail.js`). Keys and addresses live in `.env` locally and in GitHub Secrets; `scripts/write_secrets.py` turns them into `secrets.js` (gitignored, generated in the deploy workflow). Never commit `.env` or `secrets.js`.
- Puzzle pages load `app.js` with `<body data-puzzle="...">`, which runs `runPuzzlePage` instead of the slate. They may open in a different browser (Gmail in-app), so completion is carried by a typed code word (`puzzles.*.code`, `forestCode`); a `localStorage` signal `${storageKey}:puzzle:<name>` is only a shortcut when storage is shared.
- Test locally with `python3 scripts/write_secrets.py && python3 -m http.server` and a mobile viewport (390x844).

## Structure of app.js
State and storage, `Sound` (Web Audio music buses with crossfade and synthesized SFX), `Geo` (watchPosition + proximity sensor), intro and boot, slate views (quest, map with fog of war, shop, journal), puzzles (`lightPuzzle`, `songPuzzle`, `cipherPuzzle`), fragment and final ceremonies, settings with companion tools and reset.

## Stage logic
For each temple in order: `travel` (riddle + GPS or companion seal) -> `puzzle` (scroll emailed to the player with a link to the puzzle page; she types the seal word back) -> `proof` (questions) -> `done`. Temple 3's puzzle chain is cipher page -> `/bosque` -> `DEKU` (emailed). Then `final` (Triforce ceremony, books, letter also emailed), then `complete`. Alerts are emailed to `ALERT_EMAIL` on arrival, fragment, side quest photo and final. `state.mail` records sent emails so nothing is sent twice.
