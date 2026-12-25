# DRAGONPOST — The Last Egg of Aethervale 龙邮：埃瑟谷的最后一枚龙蛋

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/kovacxiaohui/dragonpost-last-egg/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/kovacxiaohui/dragonpost-last-egg/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

A complete, original **open-world fantasy RPG adventure** in a snowy river
town, built as static files (`game/index.html` + `game/src/*.js`). Pure
Canvas 2D, **zero network requests, zero external assets** — all art, sound
and world generation happen in code. Works offline from `file://` in any
desktop browser.

冬幕之夜，你是冒险者公会的凯尔（Lv.3）。三件急任务等着你：给龙港舰队送治疗
药水、把即将孵化的龙蛋送到双足飞龙巢、把符文之剑送到冬幕竞技场冠军手里——
最后回公会领嘉奖，升到 Lv.5。

## How to play 怎么玩

Open `game/index.html` in a desktop browser and click **Begin Adventure**.

| Input | Action |
|---|---|
| WASD / Arrow keys | Walk 走路 |
| Shift | Run 奔跑 |
| E | Ride / dismount Swiftwind the steed 上下坐骑 |
| W/S + A/D (riding) | Ride + steer 骑乘 |
| Mouse click | Walk to that point 点击移动 |
| J / F | Sword attack 挥剑攻击 |
| K / G | Frost Nova — AoE damage + slow, costs MP 冰霜新星 |
| H / 3 | Drink a healing potion 喝治疗药水 |
| P / Esc | Pause 暂停 |
| M or 🔊 button | Mute 静音 |

Follow the **glowing quest route** and the minimap. Stand in the golden ring
at each quest NPC to accept or turn in a quest. Earn gold + XP, level up,
and return to the Adventurers' Guild for the quest-complete screen.

## The world 世界

- A 3200×2400 open world — far larger than the screen — split by the
  **Aether River 以太河**, crossed by two festooned bridges. The whole town
  is crossable on foot or on horseback.
- 10 named bilingual landmarks: Adventurers' Guild 冒险者公会， Alchemy
  Tower 炼金塔， Dragonport Harbor 龙港码头， Arcane Tower 奥术塔， Wyvern
  Roost 双足飞龙巢， Ironforge Smithy 熔铁匠铺， Winterfest Market 冬幕集市，
  Ancient Shrine 远古神龛， Gilded Boar Tavern 金猪酒馆， Mage Library
  法师图书馆.
- 7 named quest NPCs with nameplates and floating **! / ?** quest markers:
  Guildmaster Elara, Alchemist Mira, Captain Rhea, Archmage Theron,
  Dragon Keeper Finn, Blacksmith Bram, Champion Sera.
- A 7-step main quest chain with mainstream RPG loot and rarity tiers —
  Healing Potions ×12 [Rare], Dragon Egg [Legendary], Runed Blade [Epic] —
  paying 1,300 gold and 700 XP (Lv.3 → Lv.5).
- 64 buildings with lit windows and Winterfest light strings, 220 trees,
  100 glowing street lamps, market stalls, sailing ships, 16 wandering
  townsfolk, falling snow and aurora ribbons over a dusk-night town, a
  glowing rune circle on the guild plaza.
- **Whisperwood 耳语森林**: a dense pine forest in the north-east with
  glowing mushrooms, a hermit's campfire, and monsters — slimes 史莱姆，
  goblins 哥布林， frost wolves 霜狼， skeletons 骷髅兵， and an elite
  **Frost Golem 寒冰巨像 (Lv.8)** guarding an epic treasure chest.
- **Combat**: sword swings with crits and knockback, Frost Nova AoE +
  slow, damage numbers, particle bursts, monster AI (wander / aggro /
  chase / attack / leash / respawn), hero HP/MP, potions, friendly
  respawn at the Guild rune circle. Kills pay gold + XP.
- **Exploration**: 5 hidden treasure chests （宝箱） with rarity glows and
  a side quest from Hermit Rowan 隐士罗文 — defeat 5 monsters for
  300 gold. The carried Dragon Egg sheds a golden aura and sparkles.

## RPG systems 系统

- Hero frame with portrait, level, live HP / MP / XP bars (hurt flash)
- Skill hotbar: J sword, K Frost Nova with cooldown sweep, H potion count
- Main-quest tracker: quest name, objective (EN + 中文）, distance, reward,
  progress dots
- Item hotbar with rarity-colored slots (common → legendary); the quest
  item slot pulses in its rarity color
- Minimap with river, roads, landmarks, dashed route, hero and steed
- Objective beacon with light pillar, floating item icon, distance meter
  and a screen-edge direction arrow
- Dijkstra route-finding over the real road graph (routes follow streets
  and cross the river only on bridges)
- Generated WebAudio sound effects (pickup, turn-in, coins, level-up
  fanfare), mutable
- Screenshot staging modes: `game/index.html?shot=1` … `?shot=4`

## Tech 技术

- `game/index.html` — entry page; `game/src/world.js` (world generation +
  routing), `quests.js` (quest chain, NPCs, state), `engine.js` (input,
  flow, collision, update), `combat.js` (monsters, combat, chests,
  Whisperwood, side quest, particles), `render.js` (world painter),
  `hud.js` (RPG HUD + screens), `main.js` (frame composition, staging,
  boot)
- `main.ts` — Node 22+ entry: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` via the vendored make.fun library
  (`MAKEFUN_OUTPUT_DIR=out node main.ts` locally)
- `serve.ts` — optional local static server: `node serve.ts`
- Deterministic seeded world generation — the town is identical every load

## License

MIT — original work, made for the make.fun "best open world game" contest:
https://make.fun/bounty/best-open-world-game-20261224-0000
