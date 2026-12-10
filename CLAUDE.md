# CLAUDE.md

Static site (no build step, no backend): `index.html`, `style.css`, `app.js`, `config.js`, `bosque/index.html`. Deployed to GitHub Pages by `.github/workflows/deploy.yml` on push to `master`.

## Rules
- Plain HTML, CSS and vanilla JS only. No frameworks, no bundlers, no npm.
- Code identifiers in English; user-facing text in Spanish. No code comments unless necessary.
- Never use em dashes in user-facing text.
- Content (texts, answers, coordinates, rewards, audio trimming, shop, letter) lives in `config.js`; prefer editing it over `app.js`.
- Progress is stored in `localStorage` under `storageKey`. State is deep-merged with defaults on load, so adding fields is safe. Never rename existing state fields or `storageKey`, or the player loses progress mid-game after a deploy.
- `bosque/index.html` signals completion by writing `${storageKey}:forest = "1"`; the main page awards rupees from that key.
- After changing CSS or JS, bump the `?v=` query in `index.html`.
- Test locally with `python3 -m http.server` and a mobile viewport (390x844).

## Structure of app.js
State and storage, `Sound` (Web Audio music buses with crossfade and synthesized SFX), `Geo` (watchPosition + proximity sensor), intro and boot, slate views (quest, map with fog of war, shop, journal), puzzles (`lightPuzzle`, `songPuzzle`, `cipherPuzzle`), fragment and final ceremonies, settings with companion tools and reset.

## Stage logic
For each temple in order: `puzzle` -> `travel` (riddle + GPS or companion seal) -> `proof` (questions) -> `done`. Then `final` (Triforce ceremony, books, letter), then `complete`.
