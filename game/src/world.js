"use strict";
/* =====================================================================
   DRAGONPOST — The Last Egg of Aethervale / 龙邮：埃瑟谷的最后一枚龙蛋
   ---------------------------------------------------------------------
   You are Kael, a Lv.3 adventurer of the Adventurers' Guild, spending
   Winterfest Eve running three urgent quests across a snowy fantasy
   river town: Healing Potions for the harbor fleet, a hatching Dragon
   Egg for the Wyvern Roost, and a Runed Blade for the Winterfest
   tournament — then home to the Guild to level up.

   Architecture (single file, no dependencies):
     1. Seeded RNG + world generation (roads, river, bridges, buildings,
        trees, lamps, landmarks, NPCs) — deterministic, so the town is
        identical on every load.
     2. Road graph + Dijkstra routing for the glowing quest route.
     3. Quest state machine: start screen -> 7-step quest chain (accept
        from named NPCs, deliver, earn gold + XP, level up) -> win.
     4. Update: hero on foot / riding the Swiftwind steed, collision,
        wandering townsfolk, snow, camera, objective progress ring.
     5. Render: layered Canvas 2D painter (ground, river, roads,
        buildings sorted by depth, characters with quest markers,
        lighting, weather), then RPG HUD (hero frame with HP/MP/XP,
        quest tracker, minimap with route, item hotbar with rarity
        colors, gold, timer, toasts, edge arrow) and overlay screens.
     6. WebAudio bleeps generated in code; mute with M or the button.
   ===================================================================== */

/* ---------------- 1. Basics: canvas, RNG, helpers ---------------- */
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
let VW = 0, VH = 0, DPR = 1;
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  VW = window.innerWidth; VH = window.innerHeight;
  canvas.width = Math.round(VW * DPR); canvas.height = Math.round(VH * DPR);
}
window.addEventListener("resize", resize); resize();

const WORLD_W = 4800, WORLD_H = 3600;   // v3: 7 regions, town + 6 wild biomes          // world is much larger than the screen
const RIVER_Y0 = 1060, RIVER_Y1 = 1300;        // the Aether River band
const BRIDGE_X = [560, 2620, 3680];                  // two bridges cross it
const ROAD_W = 92;                             // road width
const H_ROADS = [430, 900, 1470, 1920, 2620, 3320];        // horizontal road centerlines
const V_ROADS = [560, 1600, 2620, 3680, 4400];             // vertical road centerlines (560/2620 = bridges)

// Deterministic seeded RNG so the town layout never changes between loads.
let _seed = 20261224;
function rnd() { _seed |= 0; _seed = (_seed + 0x6D2B79F5) | 0;
  let t = Math.imul(_seed ^ (_seed >>> 15), 1 | _seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
function rr(a, b) { return a + rnd() * (b - a); }
function pick(arr) { return arr[Math.floor(rnd() * arr.length)]; }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function dist(ax, ay, bx, by) { const dx = bx - ax, dy = by - ay; return Math.hypot(dx, dy); }
function lerp(a, b, t) { return a + (b - a) * t; }
function fmtTime(s) { const m = Math.floor(s / 60), ss = Math.floor(s % 60);
  return m + ":" + String(ss).padStart(2, "0"); }

/* ---------------- 2. Landmarks (the places that matter) ----------------
   Each landmark is a named building with a door point where deliveries
   happen. Labels are bilingual so any player can read the town.      */
const LANDMARKS = [
  { id:"guild",   en:"Adventurers' Guild", cn:"冒险者公会", x:1600, y:300,  w:300, h:170, roof:"#8e2f38", wall:"#f3e2c7", icon:"⚔️", door:[1600,430] },
  { id:"alchemy", en:"Alchemy Tower",      cn:"炼金塔",     x:430,  y:300,  w:240, h:150, roof:"#1f7a6d", wall:"#e2f2ec", icon:"⚗️", door:[560,430] },
  { id:"port",    en:"Dragonport Harbor",  cn:"龙港码头",   x:430,  y:1360, w:260, h:140, roof:"#31556e", wall:"#dfe7ea", icon:"⛵", door:[560,1470] },
  { id:"arcane",  en:"Arcane Tower",       cn:"奥术塔",     x:2770, y:300,  w:280, h:160, roof:"#5b4a8a", wall:"#e9e4f2", icon:"🔮", door:[2620,430] },
  { id:"roost",   en:"Wyvern Roost",       cn:"双足飞龙巢", x:2770, y:1790, w:300, h:170, roof:"#2f7a4d", wall:"#e8f0dc", icon:"🐲", door:[2620,1920] },
  { id:"smithy",  en:"Ironforge Smithy",   cn:"熔铁匠铺",   x:430,  y:1790, w:240, h:150, roof:"#7a3b1e", wall:"#f0e0cc", icon:"🔨", door:[560,1920] },
  { id:"market",  en:"Winterfest Market",  cn:"冬幕集市",   x:1600, y:1790, w:320, h:170, roof:"#2f7a4d", wall:"#f2ecd8", icon:"🎄", door:[1600,1920] },
  { id:"shrine",  en:"Ancient Shrine",     cn:"远古神龛",   x:1600, y:740,  w:130, h:130, roof:"#6e3b2e", wall:"#e5d3ae", icon:"🗿", door:[1600,900] },
  { id:"tavern",  en:"Gilded Boar Tavern", cn:"金猪酒馆",   x:1030, y:1360, w:190, h:120, roof:"#b07a3f", wall:"#f6ead2", icon:"🍺", door:[1030,1470] },
  { id:"library", en:"Mage Library",       cn:"法师图书馆", x:2170, y:1360, w:210, h:130, roof:"#44586e", wall:"#e6e2d8", icon:"📚", door:[2170,1470] },
  { id:"crystal", en:"Crystal Caverns",    cn:"晶洞",       x:4250, y:650,  w:260, h:150, roof:"#6a4a9e", wall:"#e9e0f7", icon:"💎", door:[4250,900] },
  { id:"ember",   en:"Ember Shrine",       cn:"余烬神龛",   x:4250, y:1720, w:260, h:150, roof:"#8e3b26", wall:"#f2ddcc", icon:"🌋", door:[4250,1920] },
  { id:"lake",    en:"Frozen Lake Lodge",  cn:"冻结湖小屋", x:800,  y:3000, w:250, h:145, roof:"#2e6f8e", wall:"#e2f2fa", icon:"🧊", door:[800,3320] },
  { id:"meadow",  en:"Sunpetal Meadow",    cn:"向阳花海",   x:2300, y:3000, w:260, h:145, roof:"#7ab648", wall:"#f4f2dc", icon:"🌻", door:[2300,3320] },
  { id:"sky",     en:"Sky Harbor",         cn:"天空港",     x:4250, y:3050, w:270, h:155, roof:"#31556e", wall:"#dfeaf5", icon:"🛩️", door:[4250,3320] },
];
function lm(id) { return LANDMARKS.find(l => l.id === id); }

/* ---------------- 3. World generation ---------------- */
const buildings = [];   // {x,y,w,h,roof,wall,windows[],lights,landmark?}
const trees = [];       // {x,y,r,pine,hue}
const lamps = [];       // {x,y}
const stalls = [];      // market stalls {x,y,color}
const boats = [];       // moored boats on the river {x,y,dir,color}
const colliders = [];   // AABBs {x0,y0,x1,y1}

function onRoad(x, y, pad) {
  for (const ry of H_ROADS) if (Math.abs(y - ry) < ROAD_W / 2 + pad) return true;
  for (const rx of V_ROADS) if (Math.abs(x - rx) < ROAD_W / 2 + pad) return true;
  return false;
}
function inRiver(x, y, pad) { return y > RIVER_Y0 - pad && y < RIVER_Y1 + pad; }

const ROOFS = ["#8e2f38","#31556e","#2f7a4d","#5b4a8a","#b07a3f","#6e3b2e","#2e6f8e","#7a4a2b","#94505e","#3f6185"];
const WALLS = ["#f3e2c7","#e8f0ee","#f7e8ec","#e9e4f2","#f0e3d0","#e6e2d8","#f6ead2","#e2ecf5"];

function addBuilding(x, y, w, h, roof, wall, landmark) {
  const b = { x, y, w, h, roof, wall, landmark: landmark || null, windows: [], lights: rnd() < 0.55 };
  const cols = Math.max(2, Math.floor(w / 46)), rows = Math.max(1, Math.floor(h / 52));
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++)
    b.windows.push({ dx: (i + 0.5) / cols, dy: (j + 0.5) / rows, lit: rnd() < 0.72, warm: rnd() });
  buildings.push(b);
  colliders.push({ x0: x - w / 2, y0: y - h / 2, x1: x + w / 2, y1: y + h / 2 });
  return b;
}

// Landmark buildings first, then filler houses on a jittered grid that
// avoids roads, the river and each other.
for (const L of LANDMARKS) addBuilding(L.x, L.y, L.w, L.h, L.roof, L.wall, L);
let placed = 0, guard = 0;
while (placed < 104 && guard++ < 20000) {
  const x = rr(150, WORLD_W - 150), y = rr(150, WORLD_H - 150);
  const w = rr(115, 205), h = rr(92, 155);
  if (onRoad(x, y, Math.max(w, h) / 2 + 16)) continue;
  if (inRiver(x, y, h / 2 + 26)) continue;
  if (x > 2240 && x < 3160 && y > 480 && y < 1060) continue;  // Whisperwood forest
  if (x > 3300 || y > 2430) continue;   // v3 wild biomes stay wild (no filler houses)
  if (dist(x, y, 780, 2050) < 190 || dist(x, y, 2885, 2155) < 190) continue; // wolf den + roost chest clearings
  // Keep the guild plaza (spawn, steed, quest NPCs) and every landmark door clear.
  if (x > 1330 && x < 1880 && y > 400 && y < 760) continue;
  let doorClear = true;
  for (const L of LANDMARKS)
    if (dist(x, y, L.door[0], L.door[1]) < Math.max(w, h) / 2 + 130) { doorClear = false; break; }
  if (!doorClear) continue;
  let ok = true;
  for (const b of buildings)
    if (Math.abs(b.x - x) < (b.w + w) / 2 + 22 && Math.abs(b.y - y) < (b.h + h) / 2 + 22) { ok = false; break; }
  if (!ok) continue;
  addBuilding(x, y, w, h, pick(ROOFS), pick(WALLS), null);
  placed++;
}
// Trees everywhere they fit: parks, riverbanks, between houses.
guard = 0;
while (trees.length < 250 && guard++ < 12000) {
  const x = rr(60, WORLD_W - 60), y = rr(60, WORLD_H - 60);
  if (onRoad(x, y, 16) || inRiver(x, y, -6)) continue;
  if (x > 1330 && x < 1880 && y > 400 && y < 760) continue;   // guild plaza
  if (x > 3300 && y < 2430) continue;   // crystal / ember biomes: props instead of pines
  if (x > 3300 && y > 2430) continue;   // sky harbor platforms
  let doorClear = true;
  for (const L of LANDMARKS) if (dist(x, y, L.door[0], L.door[1]) < 78) { doorClear = false; break; }
  if (!doorClear) continue;
  let ok = true;
  for (const b of buildings)
    if (Math.abs(b.x - x) < b.w / 2 + 30 && Math.abs(b.y - y) < b.h / 2 + 30) { ok = false; break; }
  if (!ok) continue;
  trees.push({ x, y, r: rr(20, 34), pine: rnd() < 0.62, hue: rr(-14, 14), deco: rnd() < 0.16 });
}
// Whisperwood: a dense pine forest in the north-east (combat zone,
// hermit camp, epic chest). Extra big pines packed between the roads.
guard = 0;
let forestTrees = 0;
while (forestTrees < 135 && guard++ < 9000) {
  const x = rr(2290, 3110), y = rr(525, 1015);
  if (onRoad(x, y, 30)) continue;
  if (dist(x, y, 2930, 655) < 150) continue;              // hermit camp clearing
  if (dist(x, y, 3005, 905) < 95 || dist(x, y, 2395, 690) < 80) continue; // chests
  let ok = true;
  for (const b of buildings)
    if (Math.abs(b.x - x) < b.w / 2 + 34 && Math.abs(b.y - y) < b.h / 2 + 34) { ok = false; break; }
  if (!ok) continue;
  trees.push({ x, y, r: rr(27, 43), pine: true, hue: rr(-18, 6), deco: rnd() < 0.22 });
  forestTrees++;
}
// Street lamps along every road.
for (const ry of H_ROADS) for (let x = 190; x < WORLD_W; x += 380) {
  lamps.push({ x, y: ry - ROAD_W / 2 - 14 }); lamps.push({ x: x + 190, y: ry + ROAD_W / 2 + 14 });
}
for (const rx of V_ROADS) for (let y = 190; y < WORLD_H; y += 380) {
  if (inRiver(rx, y, 0)) continue;
  lamps.push({ x: rx - ROAD_W / 2 - 14, y }); lamps.push({ x: rx + ROAD_W / 2 + 14, y: y + 190 });
}
// Winterfest market stalls in front of the market hall.
for (let i = 0; i < 8; i++)
  stalls.push({ x: 1330 + (i % 4) * 180, y: 2020 + Math.floor(i / 4) * 130,
                color: pick(["#c0392b","#2f7a4d","#b07a3f","#5b4a8a"]) });
// Moored boats + a ferry silhouette on the river.
for (let i = 0; i < 7; i++)
  boats.push({ x: rr(200, WORLD_W - 200), y: pick([RIVER_Y0 + 42, RIVER_Y1 - 42]),
               dir: rnd() < 0.5 ? 1 : -1, color: pick(["#7a4a2b","#31556e","#8e2f38","#2f7a4d"]) });

/* ---------------- 4. Road graph + route finding (Dijkstra) ----------------
   Nodes are road intersections plus every landmark door. Edges run along
   road centerlines, so the glowing route always follows real streets
   and crosses the river only on the two bridges.                     */
const graph = new Map(); // key "x,y" -> {x,y,edges:[{to,w}]}
function nodeKey(x, y) { return Math.round(x) + "," + Math.round(y); }
function addNode(x, y) {
  const k = nodeKey(x, y);
  if (!graph.has(k)) graph.set(k, { x, y, edges: [] });
  return k;
}
function addEdge(a, b) {
  const A = graph.get(a), B = graph.get(b), w = dist(A.x, A.y, B.x, B.y);
  A.edges.push({ to: b, w }); B.edges.push({ to: a, w });
}
(function buildGraph() {
  for (const ry of H_ROADS) for (const rx of V_ROADS) addNode(rx, ry);
  // Chain intersections along each road.
  for (const ry of H_ROADS) {
    const xs = [...V_ROADS].sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i++) addEdge(nodeKey(xs[i], ry), nodeKey(xs[i + 1], ry));
  }
  for (const rx of V_ROADS) {
    const ys = [...H_ROADS].sort((a, b) => a - b);
    for (let i = 0; i + 1 < ys.length; i++) {
      if (ys[i] < RIVER_Y0 && ys[i + 1] > RIVER_Y1 && !BRIDGE_X.includes(rx)) continue; // river: bridges only
      addEdge(nodeKey(rx, ys[i]), nodeKey(rx, ys[i + 1]));
    }
  }
  // Connect each landmark door to the nearest point on its nearest road.
  for (const L of LANDMARKS) {
    const dk = addNode(L.door[0], L.door[1]);
    let best = null, bd = 1e9;
    for (const [k, n] of graph) {
      if (k === dk) continue;
      const d = dist(L.door[0], L.door[1], n.x, n.y);
      if (d < bd) { bd = d; best = k; }
    }
    if (best) addEdge(dk, best);
  }
})();
function nearestNode(x, y) {
  let best = null, bd = 1e18;
  for (const [k, n] of graph) { const d = dist(x, y, n.x, n.y); if (d < bd) { bd = d; best = k; } }
  return best;
}
function findRoute(sx, sy, tx, ty) {
  const start = nearestNode(sx, sy), goal = nearestNode(tx, ty);
  const distMap = new Map([[start, 0]]), prev = new Map(), open = new Set([start]);
  while (open.size) {
    let cur = null, cd = 1e18;
    for (const k of open) if (distMap.get(k) < cd) { cd = distMap.get(k); cur = k; }
    if (cur === goal) break;
    open.delete(cur);
    for (const e of graph.get(cur).edges) {
      const nd = cd + e.w;
      if (nd < (distMap.get(e.to) ?? 1e18)) { distMap.set(e.to, nd); prev.set(e.to, cur); open.add(e.to); }
    }
  }
  const pts = [{ x: sx, y: sy }];
  const chain = []; let cur = goal;
  while (cur) { chain.unshift(graph.get(cur)); cur = prev.get(cur); }
  for (const n of chain) pts.push({ x: n.x, y: n.y });
  pts.push({ x: tx, y: ty });
  /* If the first/last hop crosses the river away from a bridge (hero
     standing on a bank), route it over the nearest bridge instead. */
  for (let i = 0; i + 1 < pts.length; i++) {
    const A = pts[i], B = pts[i + 1];
    if ((A.y - 1180) * (B.y - 1180) < 0 &&
        !BRIDGE_X.some(bx => Math.abs(A.x - bx) < 70 && Math.abs(B.x - bx) < 70)) {
      const bx = BRIDGE_X.reduce((best, v) =>
        Math.abs(v - A.x) < Math.abs(best - A.x) ? v : best, BRIDGE_X[0]);
      const dir = A.y < 1180 ? 1 : -1;
      pts.splice(i + 1, 0, { x: bx, y: 1180 - dir * 190 }, { x: bx, y: 1180 + dir * 190 });
      i += 2;
    }
  }
  return pts;
}
