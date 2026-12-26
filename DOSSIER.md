# Source outline — DRAGONPOST — Egg Resonance, 7 Regions, 15 Landmarks & Wyvern Flight vs a 3-Phase Dragon Boss (for the judge)

**7 regions · 15 landmarks · 12 named quest NPCs · 7-step main quest +
5 side quests · 48 Star Shards · 10 treasure chests · 30 monsters of
10 types + a 3-phase dragon boss · wyvern flight · world map with fast
travel · day/night cycle · Egg Resonance light pillar** in a 4800×3600 open world.

Static files under `game/`: `index.html` loads eight classic scripts from
`game/src/` in order. No libraries, no CDN, no network requests, no
external assets. Open from `file://` and it plays. `main.ts` (Node 22+,
no deps) copies `game/` + `screenshots/` to `/output` and writes
`dossier.json` with the vendored make.fun library.

## What the screenshots show

Real browser renders (1280×800) of the staged scenes `?shot=1..4`:

1. **Cover — noon wyvern flight over Sunpetal Meadow** with the
   [LEGENDARY] Dragon Egg aboard: saturated flower fields, the meadow
   landmark, hero frame, exploration strip (⭐ 18/48, 🧭 74%), one
   main-quest tracker, biome minimap, skill hotbar, gold, timer.
   (Screenshot staging shows a slim English HUD; the game itself is
   bilingual with a side-quest tracker.)
2. **Magma Wyrm boss fight, Ember Shrine volcano** — top boss bar
   (Lv.12, Phase 2/3, 512/950 HP, phase ticks), region banner, red
   telegraphed eruption circles, fireballs, Frost Nova ring, CRIT -47,
   Magma Imps, lava pools, the parked wyvern and steed.
3. **Full world map (Tab)** — all 7 regions in biome colors (town,
   Whisperwood, Crystal Caverns, Ember Shrine, Frozen Lake, Sunpetal
   Meadow, Sky Harbor), 15 named landmarks, river, roads, shard/chest/
   side-quest/boss markers, hero marker, objective line, exploration
   83% · ⭐ 27/48 · regions 7/7 · landmarks 15/15, fast-travel hint.
4. **Quest complete at night** — rewards table by rarity (250/500/350/
   200 gold), total 3,240 gold, +1,240 XP, Lv.3 → Lv.7 LEVEL UP,
   23 kills, 8/10 chests, 36/48 shards, 5/5 side quests, Boss ✓,
   time and stars, Winterfest Market behind.

Every gameplay frame shows the map (minimap / world map + in-world
streets), the character, the route, named landmarks, the current quest,
and a world crossed on foot, by mount, and by wyvern flight.

## Architecture (one clear job per file)

1. `game/src/world.js` — seeded RNG + deterministic world generation
   (4800×3600 world, road grid, Aether River with 3 bridges, 15 named
   landmarks, 75 buildings, 328 trees, 246 lamps, stalls, boats) and
   Dijkstra routing over the road graph, so the glowing quest route
   follows streets and crosses the river only on bridges. No filler
   houses inside the Whisperwood forest or the v3 wild biomes.
2. `game/src/quests.js` — rarity tiers, the 7-step main quest chain
   (accept from / deliver to named NPCs: Mira → Rhea, Theron → Finn,
   Bram → Sera, then Guildmaster Elara; exactly 1,300 gold, 700 XP),
   7 quest NPCs, game state, 28 wandering townsfolk, snowfall.
3. `game/src/engine.js` — generated WebAudio SFX, keyboard/mouse input
   (Tab map, Q flight, Space dash, T time), game flow (start / pause /
   win / restart), collision with wall sliding and river/bridge rules,
   per-frame update (walking, riding, flying, NPCs, camera).
4. `game/src/combat.js` — 30 monsters of 10 types (slime, goblin, frost
   wolf, skeleton, elite Frost Golem, ice wraith, meadow boar,
   shardling, magma imp, sky harpy) with wander/aggro/chase/attack/
   leash/respawn AI, sword attack with crits + knockback, Frost Nova
   AoE + slow for MP, potions, hero damage/death/respawn, damage
   numbers, particles, 10 rarity treasure chests, Hermit Rowan's side
   quest, Whisperwood rendering.
5. `game/src/explore.js` — the v3 exploration layer: 7 regions / 5 new
   biomes (Crystal Caverns, Ember Shrine volcano, Frozen Lake,
   Sunpetal Meadow, Sky Harbor) with unique palettes, 107 props
   (crystals, lava rocks, ice shards, sky platforms, flowers), name
   plates and discovery banners; full world map (Tab) with fast travel
   to discovered landmarks and exploration %; 48 Star Shards with
   milestone bonuses; Magma Wyrm boss (950 HP, 3 phases, fireballs,
   telegraphed eruptions, enrage, boss bar); wyvern flight (Q, stamina,
   land rules) and dash (Space); 4 extra side quests (Nils, June,
   Lyra, Aria — 5 total with Rowan); day/night cycle driving ground,
   tint, lamp glow and aurora.
6. `game/src/render.js` — layered Canvas 2D painter: day/night snow
   ground with guild rune circle, animated river with sailing ships,
   roads that stop at riverbanks, festooned bridges, glowing route,
   objective beacon, buildings with lit windows and sign plates, trees,
   lamp glow, market stalls, characters, the Swiftwind steed.
7. `game/src/hud.js` — RPG HUD: hero frame (HP/MP/XP), exploration
   strip (shards / exploration % / clock), main + side quest trackers,
   gold + bag, item hotbar with rarity slots, biome minimap, screen-edge
   objective arrow, dialogue toasts, start / pause / quest-complete
   screens.
8. `game/src/main.js` — depth-sorted frame composition, quest markers,
   day/night tint + aurora, boss bar / region banner / world map
   overlays, screenshot staging (`?shot=1..4`), boot loop.

## Controls

WASD/arrows walk · Shift run · Space dash · E ride/dismount Swiftwind ·
Q mount/land wyvern (fly) · Tab world map + fast travel · mouse click
walk-there · J/F sword attack · K/G Frost Nova · H/3 potion · T advance
time · P/Esc pause · M mute · Enter start/restart.

## Verification done

- `node --check` passes for every `game/src/*.js` file.
- Headless Node harness (stub DOM/Canvas, kept outside the repo) ran the
  real game code, **46/46 PASS**: counts (7 regions, 15 landmarks, 48
  shards, 30 monsters, 10 chests, 10 types), boot/start, the full
  7-step main chain to the win screen with exactly 1,300 gold and
  700 XP (Lv.3 → Lv.5), restart resets everything, melee kill, Frost
  Nova damage/slow/MP, potion, every landmark door / shard / monster
  spawn / chest / side NPC / boss arena / wyvern perch reachable (not
  stuck in a house or tree), shard collection + 12-shard milestone,
  region + landmark discovery, world-map fast travel to a discovered
  landmark and refusal for undiscovered ones, side-quest accept/turn-in,
  boss aggro/banner, phase 2 at <66% with telegraphs that damage the
  hero, fireballs, phase 3 at <33%, boss kill rewards (+800 gold,
  +2 potions) and Aria's bounty completion, wyvern mount, flight
  across the river off-bridge, cannot land in the river, landing,
  attacks disabled while flying, dash, day/night daylight range and
  cycle advance, all four screenshot stagings render (map open, boss
  phase 2, bright-morning flight), and routes cross the river only on
  bridges.
- `game/` contains zero `http://`/`https://` references — fully offline;
  the only references are the eight `src/*.js` files inside `game/`.
- Screenshots are unedited 1280×800 JPEG renders of the game's own code
  in a real Chromium browser, each under the 256 KiB cap.
- `MAKEFUN_OUTPUT_DIR=out node main.ts` builds `dossier.json` under the
  1.5 MiB cap.
- `vendor/makefun-game.ts` is the official kit copy, unchanged
  (sha256 verified against the downloaded kit).
