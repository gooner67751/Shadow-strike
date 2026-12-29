# SHADOWSTRIKE (singleplayer)

A 3D arena FPS where you fight AI bots. No server, no accounts: stats and settings are saved in your browser.

## Play
- Locally: `npm start`, then open http://localhost:3000
- GitHub Pages: upload this whole folder to a repository and turn on Pages (main branch, root).

## Modes
- **Deathmatch:** you vs 5 bots, last one alive wins the round, first to 3 rounds.
- **Gun Game:** every kill upgrades your weapon.
- **Sandbox:** practice targets.

Bot skill follows your rating (starts at 1000, moves after each match; leaving a match counts as a loss). Bots use grenades and gadgets, smoke blocks their sight, and you can collect ammo, grenades and armor. Bot code is in `public/js/ai/Bot.js`.

## Tests
`npm test`
