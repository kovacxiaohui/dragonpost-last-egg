# Source outline — DRAGONPOST: The Last Egg of Aethervale (for the judge)

Static files under `game/`: `index.html` loads seven classic scripts from
`game/src/` in order. No libraries, no CDN, no network requests, no
external assets. Open from `file://` and it plays. `main.ts` (Node 22+,
no deps) copies `game/` + `screenshots/` to `/output` and writes
`dossier.json` with the vendored make.fun library.

## What the screenshots show

Real browser renders (1280×800) of the staged scenes `?shot=1..4`:

1. **Cover — dusk ride across the west bridge** with the [LEGENDARY]
   Dragon Egg aboard, shedding a golden aura and sparkles: glowing quest
   route on the bridge and minimap (forest, monsters and chests marked),
   Aether River with sailing ships, Dragonport Harbor sign plate, hero
   frame with live HP/MP/XP, main + side quest trackers, skill hotbar
   (J sword / K Frost Nova / H potion), gold, timer.
2. **Whisperwood combat** — Frost Nova shockwave ring and damage numbers
   (CRIT -41) against a slime, goblin, frost wolf and skeleton with
   nameplates + HP bars, the elite Frost Golem Lv.8 (224/260 HP) by its
   epic chest, Hermit Rowan's camp, side-quest tracker at 4/5 monsters,
   nova cooldown sweeping on the hotbar.
3. **Night town, Winterfest Market** — delivering the [EPIC] Runed Blade
   to Champion Sera under aurora ribbons and lit windows, market stalls,
   objective ring, Lv.5 hero frame, side quest complete.
4. **Quest complete** — rewards table by rarity (250/500/350/200 gold),
   total 2,140 gold with combat/chest/side-quest earnings, +860 XP,
   Lv.3 → Lv.6 LEVEL UP, 11 monsters slain, 5/5 chests, time and stars.

Every gameplay frame shows the map (minimap + in-world streets), the
character, the route, named landmarks, the current quest, and a world
crossed on foot and by mount.

## Architecture (one clear job per file)

1. `game/src/world.js` — seeded RNG + deterministic town generation
   (3200×2400 world, road grid, Aether River with 2 bridges, 10 named
   landmarks, 64 buildings, 150 trees, 100 lamps, stalls, ships) and
   Dijkstra routing over the road graph, so the glowing quest route
   follows streets and crosses the river only on bridges. No filler
   houses inside the Whisperwood forest zone; 135 extra forest pines.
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
4. `game/src/combat.js` — the combat & exploration layer: 15 monsters
   of 5 types (slime, goblin, frost wolf, skeleton, elite Frost Golem)
   with wander/aggro/chase/attack/leash/respawn AI, sword attack with
   crits + knockback, Frost Nova AoE + slow for MP, potions, hero
   damage/death/respawn, damage numbers, particle bursts, shockwave
   rings, Dragon Egg aura, 5 rarity treasure chests, Hermit Rowan's
   side quest (defeat 5 monsters, 300 gold), Whisperwood forest floor
   with glowing mushrooms, and all monster/chest/camp rendering.
5. `game/src/render.js` — layered Canvas 2D painter: dusk snow ground
   with guild rune circle, animated river with sailing ships, roads and
   festooned bridges, glowing route, objective beacon (light pillar,
   pulsing ring, floating item icon), buildings with lit windows and
   sign plates, trees, lamp glow, market stalls, characters with
   cloaks/swords/hoods and nameplates, the Swiftwind steed (gallop
   cycle, mane, saddle blanket, saddlebags, magic sparkle trail).
6. `game/src/hud.js` — RPG HUD: hero frame (portrait, Lv, HP/MP/XP
   bars), main-quest tracker (quest, objective EN+中文， distance,
   reward, progress), gold + bag, item hotbar with rarity-colored
   slots and a pulsing quest-item slot, minimap (river, roads,
   landmarks, dashed route, hero, steed), screen-edge objective arrow,
   NPC dialogue toasts, start / pause / quest-complete screens.
7. `game/src/main.js` — depth-sorted frame composition, quest NPC
   rendering with floating ! / ? markers, dusk vignette and snowfall,
   screenshot staging (`?shot=1..4`, inert without the parameter), boot
   loop.

## Controls

WASD/arrows walk · Shift run · E ride/dismount Swiftwind · W/S+A/D ride
and steer · mouse click walk-there · J/F sword attack · K/G Frost Nova ·
H/3 potion · P/Esc pause · M mute · Enter start/restart.

## Verification done

- `node --check` passes for every `game/src/*.js` file.
- Headless Node harness (stub DOM/Canvas) ran the real game code in
  scope, 32/32 PASS: boots to start screen, walking/mounting/riding/
  dismounting, pause/resume, river blocks crossing away from bridges
  while the west bridge is crossable, route Guild → Wyvern Roost,
  melee kills a slime and pays gold, Frost Nova damages + slows and
  costs MP, hero takes damage, potion heals, death respawns at the
  Guild with quest progress kept, chest opens for gold, hermit side
  quest accepts and pays 300 gold, elite Frost Golem is slain, the
  full 7-step quest chain still completes to the win screen with
  exactly 1,300 quest gold and 700 XP (Lv.3 → Lv.5) when no combat is
  done, restart resets combat/chests/side quest, all four screenshot
  scenes render, and every monster/chest/hermit spawn point is
  reachable (not stuck in a tree or house).
- `game/` contains zero `http://`/`https://` references — fully offline;
  the only references are the seven `src/*.js` files inside `game/`.
- Screenshots are unedited 1280×800 JPEG renders of the game's own code
  in a real Chromium browser (headless Puppeteer), each under the
  256 KiB cap.
- `MAKEFUN_OUTPUT_DIR=out node main.ts` builds `dossier.json`
  (906 KB, under the 1.5 MiB cap) and two consecutive runs are
  byte-identical (`diff -r` clean).
- `vendor/makefun-game.ts` is the official kit copy, unchanged
  (sha256 verified against the downloaded kit).
