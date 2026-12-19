# Parlor Pigskin

An original dice football game styled like an early-1960s promotional folder.

- `web/`: the web version (plain HTML/CSS/JS, no build). Solo against the computer, two players at one screen, or two players online with a four-letter invite code.
  - `engine.js`: rules and play tables, pure functions over a JSON state.
  - `app.js`: screens. `online.js`: host/join over Supabase Realtime broadcast (host's browser owns the game and rolls the dice).
  - `node web/test.mjs` plays 600 computer-vs-computer games and checks the rules.
  - Run locally: `python3 -m http.server 8771 --directory web`, then open http://localhost:8771
- `Sources/`, `build.sh`: the native Mac app (SwiftUI). `./build.sh` writes `dist/Parlor Pigskin.app`. Same rules and tables as the web engine; change both if the tables change.
