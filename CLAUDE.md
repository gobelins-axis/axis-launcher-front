# axis-launcher-front

Nuxt menu page loaded fullscreen by the Electron launcher on the Axis arcade cabinet
(`axis-launcher.netlify.app`). It runs inside the launcher window with node
integration on, receives inputs through axis-api, and selects games by sending the
`url:changed` IPC. See `../CLAUDE.md` for the ecosystem and shared contracts.

## Run

`npm install`, `npm run dev` (Nuxt 2), `npm run generate` for the static build deployed on Netlify.

## Design system source of truth

Other Axis surfaces (the launcher's calibration page, the hub) copy from here:

- `assets/styles/resources/_variables.scss`: black `#000`, `#1F1F1F`, white; font `'Darker Grotesque'`; base font-size `1vw`; `rem(px, 'large')` converts against a 2560 reference (1rem = 25.6px).
- `assets/styles/core/_fonts.scss`: Darker Grotesque from Google Fonts at 500/600/700/800 (Google mapping: 700 = Bold). Local TTFs exist in `static/fonts/darker-grotesque/`.
- `components/InputIndicator` + `components/Inputs`: button glyph (`assets/icons/input-a/x/i/s.svg`, rendered at intrinsic 42px, not sized in CSS) + label 700 at 32/43, 20px apart; indicators 30px apart; row 80px from bottom-right; inputs list comes from the `inputs` store and swaps with fade 0.1s out / 0.5s in.
- `components/GameTag`: white pill, 700 at 20/27, padding 3/12/5/12, 20px radius with a square bottom-left corner.
- `components/GameDetails`: title 800 at 128/115, description 700 at 36/49.
- Logo in `assets/icons/logo.svg`, placed top-right at 80px, 152.5×60px.

## Notes

- Back from a game the menu opens on that game's card: `GameList.selectGame` saves the game id (`utils/lastGame.js`, localStorage, read once), `data/setGames` turns it into `startIndex`, and `GameList`, the gallery and the background all start there (no scroll from the first card).
- The calibration tool now lives in `axis-tools`, loaded like a game (the launcher's `calibration:open` was removed).
- The launcher preload adds `is-axis-machine` on `<html>` when running on the cabinet.
- Alternative controllers: `components/AlternativeControllerNotification` (home page, top-right under the logo) shows "connectée / déconnectée" with the board name for 6 s when axis-api reports `alternative:connected` / `alternative:disconnected`. Boards reported in the first 3 s after load (axis-api's `alternative:list` sync, i.e. already plugged) are ignored, and nothing shows while asleep. While visible, S launches Axis Tools on its input debugger: the game is found in the list by id (`config/axis-tools.js`), `tools/inputs/` is appended to its `url`, and `GameList.scrollToGameAndSelect(id, url)` steps card by card (like the joystick, ~1.5 s in total, shortest way round) to that card, ignoring user navigation and buttons meanwhile, shows it for 1 s, then selects it as usual with the overridden url (`GameDetails.select(url)`). No S hint if the game is missing or disabled.
- LEDs: showing a game card (`GameDetails.show`) plays `utils/LedGradient.js` on every LED (both strips and the 11 button lights): a moving gradient between `colors.first` and `colors.secondary`, lit at once, along the same path as the launcher's idle rainbow (left strip up, buttons W1 A1 X1 I1 S1 Home A2 X2 I2 S2 W2, right strip down; each button counts as 4 strip LEDs so the whole gradient shows across the panel), ~30 fps, only changed LEDs sent. Nothing else in the menu sets button colours. It runs until the next card replaces it; the Axis card stops it and fills the strips white. The launcher keeps the last frame when a game starts.
- Node: there is no `.nvmrc` here; use Node 16 (`nvm use 16`).
