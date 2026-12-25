/* DRAGONPOST — src/quests.js
   Quests: rarity tiers, the 7-step quest chain, named quest NPCs, game state, townsfolk, snow. */
"use strict";

/* ---------------- 5. Story: the Winterfest Eve quest chain ----------------
   Three quests from named NPCs, then home to the Guild. Items carry
   mainstream RPG rarity tiers; rewards are gold + XP (level ups).     */
const RARITY = { common:"#b8b8b8", uncommon:"#3ddc5a", rare:"#2e9bff",
                 epic:"#b45cff", legendary:"#ff9d1c" };
const RARITY_CN = { common:"普通", uncommon:"优秀", rare:"稀有",
                    epic:"史诗", legendary:"传说" };
const TASKS = [
  { kind:"pickup",  at:"alchemy", icon:"🧪", item:"Healing Potions ×12", itemCn:"治疗药水×12",
    rarity:"rare", quest:"Potions for the Fleet", gold:0, xp:30,
    en:"Accept Mira's quest — Alchemy Tower",
    cn:"去炼金塔接炼金术士米拉的任务",
    say:"Mira 米拉：舰队出海前需要这批治疗药水，拜托了，冒险者！" },
  { kind:"deliver", at:"port",    icon:"🧪", item:"Healing Potions ×12", itemCn:"治疗药水×12",
    rarity:"rare", quest:"Potions for the Fleet", gold:250, xp:120,
    en:"Deliver Potions to Captain Rhea",
    cn:"把治疗药水送到龙港码头给船长瑞娅",
    say:"Captain Rhea 瑞娅：药水到了，舰队能出海了！赏金 250 金币！" },
  { kind:"pickup",  at:"arcane",  icon:"🥚", item:"Dragon Egg", itemCn:"龙蛋",
    rarity:"legendary", quest:"The Dragon Egg", gold:0, xp:40,
    en:"Accept Theron's quest — Arcane Tower",
    cn:"去奥术塔接大法师塞隆的任务",
    say:"Archmage Theron 塞隆：这枚龙蛋今晚就要孵化，送去双足飞龙巢！" },
  { kind:"deliver", at:"roost",   icon:"🥚", item:"Dragon Egg", itemCn:"龙蛋",
    rarity:"legendary", quest:"The Dragon Egg", gold:500, xp:220,
    en:"Deliver Dragon Egg to Keeper Finn",
    cn:"把龙蛋送到双足飞龙巢给驯龙人芬恩",
    say:"Keeper Finn 芬恩：蛋壳在发光！小龙要出生了——500 金币，你应得的！" },
  { kind:"pickup",  at:"smithy",  icon:"⚔️", item:"Runed Blade", itemCn:"符文之剑",
    rarity:"epic", quest:"Blade of the Tournament", gold:0, xp:30,
    en:"Accept Bram's quest at the Smithy",
    cn:"去熔铁匠铺接铁匠布拉姆的任务",
    say:"Bram 布拉姆：符文之剑锻好了，冬幕竞技场的冠军等着用它！" },
  { kind:"deliver", at:"market",  icon:"⚔️", item:"Runed Blade", itemCn:"符文之剑",
    rarity:"epic", quest:"Blade of the Tournament", gold:350, xp:160,
    en:"Deliver Runed Blade to Champion Sera",
    cn:"把符文之剑送到冬幕集市给竞技冠军塞拉",
    say:"Champion Sera 塞拉：好剑！今晚的冠军非我莫属——350 金币拿好！" },
  { kind:"home",    at:"guild",   icon:"🏆", item:"Guild Commendation", itemCn:"公会嘉奖",
    rarity:"legendary", quest:"Hero of Aethervale", gold:200, xp:100,
    en:"Return to the Adventurers' Guild",
    cn:"回冒险者公会领取嘉奖",
    say:"Guildmaster Elara 艾拉拉：三件任务全部完成，你是埃瑟谷的英雄！" },
];
/* Named quest NPCs standing at their landmark doors, with mainstream
   RPG nameplates and floating ! / ? quest markers. */
const QUEST_NPCS = [
  { at:"guild",   name:"Elara",  title:"Guildmaster",  cn:"公会会长", coat:"#7a4a8e", dx: 148 },
  { at:"alchemy", name:"Mira",   title:"Alchemist",    cn:"炼金术士", coat:"#1f7a6d", dx: 96 },
  { at:"port",    name:"Rhea",   title:"Ship Captain", cn:"船长",     coat:"#31556e", dx: 96 },
  { at:"arcane",  name:"Theron", title:"Archmage",     cn:"大法师",   coat:"#5b4a8a", dx:-104 },
  { at:"roost",   name:"Finn",   title:"Dragon Keeper",cn:"驯龙人",   coat:"#2f7a4d", dx:-104 },
  { at:"smithy",  name:"Bram",   title:"Blacksmith",   cn:"铁匠",     coat:"#7a3b1e", dx: 96 },
  { at:"market",  name:"Sera",   title:"Champion",     cn:"竞技冠军", coat:"#c0392b", dx: 156 },
];

/* ---------------- 6. Game state ---------------- */
const S = {
  mode: "start",            // start | play | pause | win
  t: 0,                     // global animation clock (s)
  elapsed: 0,               // run timer (s)
  taskIdx: 0,
  gold: 0,
  xp: 0,                    // experience; level = 3 + floor(xp / 250)
  carrying: null,           // {icon,item,itemCn,rarity} quest item in the bag
  progress: 0,              // 0..1 standing-in-the-ring progress
  toast: null,              // {text, until}
  route: [], routeTimer: 0,
  muted: false,
  shot: 0,                  // ?shot=1..4 screenshot staging mode
  hp: 128, maxHp: 128,      // hero health (monsters bite back)
  mp: 64, maxMp: 64,        // mana for Frost Nova
  potions: 3,               // healing potions (H / 3)
  kills: 0, chestsOpened: 0,
  sideQuest: 0,             // 0 unmet Rowan, 1 active, 2 complete
  atkCd: 0, novaCd: 0, swingT: 0, swingDir: 1,
  shards: 0, mapOpen: false, flying: false, bossKilled: false, // v3 exploration
  dashCd: 0, dayT: 0.32, banner: null,
  hurtT: 0, iframes: 0, lastHurt: -99,
};
const player = { x: 1600, y: 560, vx: 0, vy: 0, kx: 0, ky: 0, face: 1, walk: 0, moving: false, clickTarget: null };
const mount  = { x: 1760, y: 560, angle: -Math.PI / 2, speed: 0, occupied: false };
const cam = { x: player.x, y: player.y };
const keys = {};
let mouse = { x: 0, y: 0 };

function curTask() { return TASKS[S.taskIdx]; }
function heroLevel() { return 3 + Math.floor(S.xp / 250); }
function objectivePoint() { const d = lm(curTask().at).door; return { x: d[0], y: d[1] }; }
function showToast(text, secs) { S.toast = { text, until: S.t + (secs || 4) }; }

/* Townsfolk NPCs wandering the sidewalks. */
const NPC_COLORS = ["#c0392b","#2e6f8e","#2f7a4d","#b07a3f","#5b4a8a","#c25e7e","#44586e","#94505e"];
const npcs = [];
for (let i = 0; i < 28; i++) {
  const horiz = rnd() < 0.6;
  npcs.push({
    x: horiz ? rr(200, WORLD_W - 200) : pick(V_ROADS) + pick([-1, 1]) * (ROAD_W / 2 + 22),
    y: horiz ? pick(H_ROADS) + pick([-1, 1]) * (ROAD_W / 2 + 22) : rr(200, WORLD_H - 200),
    horiz, dir: rnd() < 0.5 ? 1 : -1, speed: rr(42, 78),
    color: pick(NPC_COLORS), walk: rr(0, 6), hat: rnd() < 0.5,
  });
}
/* Snowfall particles (screen-space, wrap around). */
const snow = [];
for (let i = 0; i < 220; i++) snow.push({ x: rnd(), y: rnd(), r: rr(1, 3.2), s: rr(24, 70), ph: rr(0, 6.28) });
