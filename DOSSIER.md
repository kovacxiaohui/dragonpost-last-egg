# Source outline — DRAGONPOST: The Last Egg of Aethervale (for the judge)

Static files under `game/`: `index.html` loads six classic scripts from
`game/src/` in order. No libraries, no CDN, no network requests, no
external assets. Open from `file://` and it plays. `main.ts` (Node 22+,
no deps) copies `game/` + `screenshots/` to `/output` and writes
`dossier.json` with the vendored make.fun library.

## What the screenshots show

Real browser renders (1280×800) of the staged scenes `?shot=1..4`:

1. **Cover — riding Swiftwind across the west bridge** with the
   [LEGENDARY] Dragon Egg aboard: glowing quest route on the bridge and
   minimap, Aether River with a sailing ship, Dragonport Harbor and
   Gilded Boar Tavern sign plates, hero frame (Lv.3, HP/MP/XP), main
   quest tracker, rarity hotbar, gold, timer.
2. **Guild plaza** — accepting quests from Guildmaster Elara (nameplate +
   floating ! marker), hero Kael Lv.3 on the glowing rune circle, steed
   waiting, route heading west to the Alchemy Tower, edge arrow 102 m.
3. **Winterfest Market** — delivering the [EPIC] Runed Blade to Champion
   Sera (gold ? turn-in marker), objective ring, market stalls, Lv.4
   hero frame, quest tracker showing the 350-gold reward.
4. **Quest complete** — rewards table by rarity (250/500/350/200 gold),
   total 1,300 gold, +700 XP, Lv.3 → Lv.5 LEVEL UP, time and stars.

Every gameplay frame shows the map (minimap + in-world streets), the
character, the route, named landmarks, the current quest, and a world
crossed on foot and by mount.

## Architecture (one clear job per file)

1. `game/src/world.js` — seeded RNG + deterministic town generation
   (3200×2400 world, road grid, Aether River with 2 bridges, 10 named
   landmarks, 64 buildings, 150 trees, 100 lamps, stalls, ships) and
   Dijkstra routing over the road graph, so the glowing quest route
   follows streets and crosses the river only on bridges.
2. `game/src/quests.js` — rarity tiers, the 7-step main quest chain
   (accept from / deliver to named NPCs: Mira → Rhea, Theron → Finn,
   Bram → Sera, then Guildmaster Elara), 7 quest NPCs with professions,
   game state (gold, XP, level, bag), wandering townsfolk, snowfall.
3. `game/src/engine.js` — generated WebAudio SFX (pickup, turn-in,
   coins, level-up), keyboard/mouse input, game flow (start / pause /
   win / restart, mount & dismount, quest completion with gold + XP +
   level-ups), circle-vs-AABB collision with wall sliding and
   river/bridge rules, per-frame update (walking, riding, NPCs, camera
   with look-ahead, objective ring progress).
4. `game/src/render.js` — layered Canvas 2D painter: dusk snow ground
   with guild rune circle, animated river with sailing ships, roads and
   festooned bridges, glowing route, objective beacon (light pillar,
   pulsing ring, floating item icon), buildings with lit windows and
   sign plates, trees, lamp glow, market stalls, characters with
   cloaks/swords/hoods and nameplates, the Swiftwind steed (gallop
   cycle, mane, saddle blanket, saddlebags, magic sparkle trail).
5. `game/src/hud.js` — RPG HUD: hero frame (portrait, Lv, HP/MP/XP
   bars), main-quest tracker (quest, objective EN+中文， distance,
   reward, progress), gold + bag, item hotbar with rarity-colored
   slots and a pulsing quest-item slot, minimap (river, roads,
   landmarks, dashed route, hero, steed), screen-edge objective arrow,
   NPC dialogue toasts, start / pause / quest-complete screens.
6. `game/src/main.js` — depth-sorted frame composition, quest NPC
   rendering with floating ! / ? markers, dusk vignette and snowfall,
   screenshot staging (`?shot=1..4`, inert without the parameter), boot
   loop.

## Controls

WASD/arrows walk · Shift run · E ride/dismount Swiftwind · W/S+A/D ride
and steer · mouse click walk-there · P/Esc pause · M mute · Enter
start/restart.

## Verification done

- `node --check` passes for every `game/src/*.js` file.
- Headless Node harness (stub DOM/Canvas) ran the real game code in
  scope: boots to start screen, walking moves the hero, mounting /
  riding / dismounting work, P pauses/resumes, river blocks crossing
  away from bridges while the west bridge is crossable, route
  Guild → Wyvern Roost found, the full 7-step quest chain completes to
  the win screen with exactly 1,300 gold and 700 XP (Lv.3 → Lv.5),
  restart resets, all four screenshot scenes render. 20/20 PASS.
- `game/` contains zero `http://`/`https://` references — fully offline;
  the only references are the six `src/*.js` files inside `game/`.
- Screenshots are unedited 1280×800 JPEG renders of the game's own code
  in a real Chromium browser (headless Puppeteer), each under the
  256 KiB cap.
- `MAKEFUN_OUTPUT_DIR=out node main.ts` builds `dossier.json`
  (906 KB, under the 1.5 MiB cap) and two consecutive runs are
  byte-identical (`diff -r` clean).
- `vendor/makefun-game.ts` is the official kit copy, unchanged
  (sha256 verified against the downloaded kit).
