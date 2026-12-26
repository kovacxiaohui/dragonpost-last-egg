# DRAGONPOST — Egg Resonance, 7 Regions, 15 Landmarks & Wyvern Flight vs a 3-Phase Dragon Boss

*The Last Egg of Aethervale · 龙邮：埃瑟谷的最后一枚龙蛋*

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/kovacxiaohui/dragonpost-last-egg/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/kovacxiaohui/dragonpost-last-egg/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

**7 regions · 15 landmarks · 12 named quest NPCs · 7-step main quest +
5 side quests · 48 Star Shards · 10 treasure chests · 30 monsters of
10 types + a 3-phase dragon boss · wyvern flight · world map with fast
travel · full day/night cycle · Egg Resonance light pillar** — a complete, original open-world
fantasy RPG in a 4800×3600 world, built as static files
(`game/index.html` + `game/src/*.js`). Pure Canvas 2D, **zero network
requests, zero external assets** — all art, sound and world generation
happen in code. Works offline from `file://` in any desktop browser.

冬幕之夜，你是冒险者公会的凯尔（Lv.3）。三件急任务等着你：给龙港舰队送治疗
药水、把即将孵化的龙蛋送到双足飞龙巢、把符文之剑送到冬幕竞技场冠军手里——
最后回公会领嘉奖。主线之外，7 大区域、48 枚星辰碎片、5 条支线和熔火巨龙
Boss 等你探索。

## How to play 怎么玩

Open `game/index.html` in a desktop browser and click **Begin Adventure**.

| Input | Action |
|---|---|
| WASD / Arrow keys | Walk 走路 |
| Shift | Run 奔跑 |
| Space | Dash 冲刺 |
| E | Ride / dismount Swiftwind the steed 上下坐骑 |
| Q | Mount / land the wyvern — fly anywhere 骑双足飞龙飞行 |
| Tab | World map — click a discovered landmark to fast travel 世界地图/快速旅行 |
| Mouse click | Walk to that point 点击移动 |
| J / F | Sword attack 挥剑攻击 |
| K / G | Frost Nova — AoE damage + slow, costs MP 冰霜新星 |
| H / 3 | Drink a healing potion 喝治疗药水 |
| T | Advance time of day 推进时间（昼夜循环） |
| P / Esc | Pause 暂停 |
| M or 🔊 button | Mute 静音 |

Follow the **glowing quest route** and the minimap. Stand in the golden ring
at each quest NPC to accept or turn in a quest. Earn gold + XP, level up,
and return to the Adventurers' Guild for the quest-complete screen.

## The world 世界 — 7 regions

- **Aethervale Town 埃瑟谷镇** — a 4800×3600 open world split by the
  **Aether River 以太河**, crossed by three festooned bridges (routes and
  roads cross only on bridges — or fly over on the wyvern).
- **Whisperwood 耳语森林** — dense pine forest, glowing mushrooms, a
  hermit's camp, and an elite Frost Golem Lv.8 guarding an epic chest.
- **Crystal Caverns 晶洞** — glowing purple crystal clusters and
  Shardlings, watched over by Crystal Sage Lyra.
- **Ember Shrine 余烬神龛火山** — lava pools, magma rocks, Magma Imps,
  and the **Magma Wyrm 熔火巨龙 (Lv.12 boss)**: top-of-screen boss bar,
  3 phases, fireballs, telegraphed eruption circles, enrage at 33%.
- **Frozen Lake 冻结湖** — ice sheet with cracks, ice shards, Ice
  Wraiths, and ice fisher Nils.
- **Sunpetal Meadow 向阳花海** — flower fields, Meadow Boars, beekeeper
  June's treasure hunt.
- **Sky Harbor 天空港** — cloud banks, sky platforms, Sky Harpies, and
  Sky Captain Aria's dragon-slaying bounty.

15 named bilingual landmarks: Adventurers' Guild 冒险者公会， Alchemy
Tower 炼金塔， Dragonport Harbor 龙港码头， Arcane Tower 奥术塔， Wyvern
Roost 双足飞龙巢， Ironforge Smithy 熔铁匠铺， Winterfest Market 冬幕集市，
Ancient Shrine 远古神龛， Gilded Boar Tavern 金猪酒馆， Mage Library
法师图书馆， Crystal Caverns 晶洞， Ember Shrine 余烬神龛， Frozen Lake
Lodge 冻结湖小屋， Sunpetal Meadow 向阳花海， Sky Harbor 天空港. Discovering
one unlocks it for fast travel on the world map.

## Quests, combat, exploration 任务/战斗/探索

- **Main quest**: 7 steps from named NPCs (Elara, Mira, Rhea, Theron,
  Finn, Bram, Sera) with rarity loot — Healing Potions ×12 [Rare],
  Dragon Egg [Legendary], Runed Blade [Epic] — paying 1,300 gold and
  700 XP (Lv.3 → Lv.5).
- **5 side quests**: Hermit Rowan （击败5只怪物）, Nils （收集6枚星辰碎片）,
  June （打开3个宝箱）, Lyra （击败8只怪物）, Aria （讨伐熔火巨龙）.
- **Combat**: sword swings with crits and knockback, Frost Nova AoE +
  slow, dash, damage numbers, particle bursts, monster AI (wander /
  aggro / chase / attack / leash / respawn), hero HP/MP, potions,
  friendly respawn at the Guild rune circle. 30 monsters of 10 types
  (slime, goblin, frost wolf, skeleton, frost golem, ice wraith, meadow
  boar, shardling, magma imp, sky harpy) plus the boss. Kills pay gold + XP.
- **Exploration**: 48 Star Shards 星辰碎片 with milestone bonuses, 10
  rarity treasure chests, region-discovery banners, an exploration %
  (regions + landmarks + shards + chests) in the HUD and on the map.
- **Day/night cycle**: 5-minute days — bright noon snow, orange dusk,
  aurora nights with lamp glow. T advances the clock.
- 75 buildings with lit windows and Winterfest light strings, 328
  trees, 246 street lamps, market stalls, sailing ships, 28 wandering
  townsfolk, falling snow, a glowing rune circle on the guild plaza.

## RPG systems 系统

- Hero frame with portrait, level, live HP / MP / XP bars (hurt flash)
- Exploration strip: ⭐ shards, 🧭 exploration %, clock + phase
- Skill hotbar: J sword, K Frost Nova with cooldown sweep, H potion count
- Main-quest tracker + 5-side-quest tracker with live progress
- Item hotbar with rarity-colored slots (common → legendary)
- Minimap with biome regions, river, roads, landmarks, route, hero
- **World map (Tab)**: regions, landmarks (discovered = fast travel),
  shards, chests, side-quest markers, boss, objective line, exploration %
- Boss bar with phase ticks at 66% / 33%
- Objective beacon with light pillar and screen-edge direction arrow
- Dijkstra route-finding over the real road graph (bridges only)
- Generated WebAudio sound effects, mutable
- Screenshot staging modes: `game/index.html?shot=1` … `?shot=4`

## Tech 技术

- `game/index.html` — entry page; `game/src/world.js` (world generation +
  routing), `quests.js` (quest chain, NPCs, state), `engine.js` (input,
  flow, collision, update), `combat.js` (monsters, combat, chests,
  Whisperwood), `explore.js` (7 regions/biomes, world map + fast travel,
  48 Star Shards, Magma Wyrm boss, wyvern flight, dash, 4 side quests,
  day/night), `render.js` (world painter), `hud.js` (RPG HUD + screens),
  `main.js` (frame composition, staging, boot)
- `main.ts` — Node 22+ entry: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` via the vendored make.fun library
  (`MAKEFUN_OUTPUT_DIR=out node main.ts` locally)
- `serve.ts` — optional local static server: `node serve.ts`
- Deterministic seeded world generation — the world is identical every load

## License

MIT — original work, made for the make.fun "best open world game" contest:
https://make.fun/bounty/best-open-world-game-20261224-0000
