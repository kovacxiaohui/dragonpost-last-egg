/* DRAGONPOST — src/explore.js (v3)
   Exploration layer: 7 regions / 5 new biomes (Frozen Lake, Sunpetal
   Meadow, Crystal Caverns, Ember Shrine volcano, Sky Harbor), full
   world map with fast travel (Tab), 48 Star Shards, the Magma Wyrm
   boss (3 phases, telegraphed AoE, fireballs), wyvern flight (Q),
   dash (Space), 4 extra side quests, and a day/night cycle (T). */
"use strict";

/* ---------------- Regions / biomes ---------------- */
const REGIONS = [
  { id:"town",    en:"Aethervale Town",   cn:"埃瑟谷镇",   icon:"🏰", x0:0,    y0:0,    x1:3350, y1:2480, color:"#b9c8e4", plate:[1600,640] },
  { id:"forest",  en:"Whisperwood",       cn:"耳语森林",   icon:"🌲", x0:2260, y0:500,  x1:3140, y1:1040, color:"#2e6e50", plate:[2385,545] },
  { id:"crystal", en:"Crystal Caverns",   cn:"晶洞",       icon:"💎", x0:3350, y0:80,   x1:4720, y1:1020, color:"#6a4a9e", plate:[4040,180] },
  { id:"ember",   en:"Ember Shrine",      cn:"余烬神龛火山", icon:"🌋", x0:3350, y0:1380, x1:4720, y1:2380, color:"#c1441e", plate:[4040,1480] },
  { id:"lake",    en:"Frozen Lake",       cn:"冻结湖",     icon:"🧊", x0:80,   y0:2480, x1:1520, y1:3520, color:"#9fd4e8", plate:[800,2580] },
  { id:"meadow",  en:"Sunpetal Meadow",   cn:"向阳花海",   icon:"🌻", x0:1620, y0:2480, x1:3220, y1:3520, color:"#4fae24", plate:[2420,2580] },
  { id:"sky",     en:"Sky Harbor",        cn:"天空港",     icon:"🛩️", x0:3320, y0:2480, x1:4720, y1:3520, color:"#5a8ec9", plate:[4020,2580] },
];
function regionAt(x, y) {
  for (let i = 1; i < REGIONS.length; i++) { const r = REGIONS[i];
    if (x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1) return r; }
  return REGIONS[0];
}
const discoveredRegions = new Set(["town"]);
const discoveredLandmarks = new Set(["guild"]);
let currentRegion = "town";

/* Biome props: crystals, lava rocks, ice shards, sky platforms.
   Some are solid (colliders), placed clear of spawns/doors/chests. */
const PROPS = [];
(function scatterProps() {
  const kinds = { crystal:["crystal","#b45cff"], ember:["rock","#4a3430"],
                  lake:["ice","#dff4ff"], sky:["platform","#c9a06b"], meadow:["flower","#ff9ff3"] };
  for (const r of REGIONS.slice(2)) {
    const [kind, color] = kinds[r.id];
    for (let i = 0; i < 46; i++) {
      const x = rr(r.x0 + 70, r.x1 - 70), y = rr(r.y0 + 70, r.y1 - 70);
      if (onRoad(x, y, 26) || inRiver(x, y, 10)) continue;
      const solid = (kind === "crystal" || kind === "rock") && i % 2 === 0;
      if (solid) {
        if (enemies.some(e => dist(x, y, e.hx, e.hy) < 120)) continue;
        if (CHESTS.some(c => dist(x, y, c.x, c.y) < 110)) continue;
        if (LANDMARKS.some(L => dist(x, y, L.door[0], L.door[1]) < 150)) continue;
        if (dist(x, y, 4250, 2180) < 260) continue;              // boss arena
        colliders.push({ x0: x - 22, y0: y - 14, x1: x + 22, y1: y + 16 });
      }
      PROPS.push({ x, y, kind, color, s: rr(0.7, 1.5), ph: rr(0, 6.28) });
    }
  }
})();

/* ---------------- Star Shards: 48 collectibles ---------------- */
const SHARDS = [];
(function scatterShards() {
  const pools = REGIONS.slice(1).concat([REGIONS[0]]);
  let guard = 0;
  while (SHARDS.length < 48 && guard++ < 20000) {
    const r = pools[SHARDS.length % pools.length];
    const x = rr(r.x0 + 80, r.x1 - 80), y = rr(r.y0 + 80, r.y1 - 80);
    if (inRiver(x, y, 24) || onRoad(x, y, -6)) continue;
    if (blocked(x, y, 15)) continue;
    if (SHARDS.some(s => dist(x, y, s.x, s.y) < 150)) continue;
    SHARDS.push({ x, y, got: false, ph: rr(0, 6.28) });
  }
})();
function explorationPct() {
  return Math.round(100 * (0.30 * discoveredRegions.size / REGIONS.length +
    0.30 * discoveredLandmarks.size / LANDMARKS.length +
    0.30 * S.shards / SHARDS.length +
    0.10 * S.chestsOpened / CHESTS.length));
}

/* ---------------- Side quests (4 new + Rowan = 5) ---------------- */
const SIDE_QUESTS = [
  { id:"nils", name:"Nils", title:"Ice Fisher", cn:"冰钓人尼尔斯", x:980, y:3180, coat:"#2e6f8e",
    quest:"Shards on the Ice 冰上星辰", type:"shards", goal:6, gold:250, xp:120, state:0, base:0,
    say:"Nils 尼尔斯：冻结湖的星辰碎片能换好价钱，收集 6 枚给我！" },
  { id:"june", name:"June", title:"Beekeeper", cn:"养蜂人琼", x:2480, y:3180, coat:"#b07a3f",
    quest:"Treasure of the Meadow 花海宝藏", type:"chests", goal:3, gold:300, xp:140, state:0, base:0,
    say:"June 琼：花海里埋着宝箱，打开 3 个，我分你蜂蜜和金币！" },
  { id:"lyra", name:"Lyra", title:"Crystal Sage", cn:"晶洞贤者莱拉", x:4050, y:820, coat:"#6a4a9e",
    quest:"Silence the Caverns 晶洞清剿", type:"kills", goal:8, gold:350, xp:180, state:0, base:0,
    say:"Lyra 莱拉：晶洞怪物惊扰了水晶，击败 8 只怪物！" },
  { id:"aria", name:"Aria", title:"Sky Captain", cn:"天空港长艾莉亚", x:4050, y:3220, coat:"#31556e",
    quest:"Slay the Magma Wyrm 讨伐熔火巨龙", type:"boss", goal:1, gold:600, xp:300, state:0, base:0,
    say:"Aria 艾莉亚：余烬火山的熔火巨龙威胁航线，讨伐它！" },
];
function questMetric(q) {
  return q.type === "shards" ? S.shards : q.type === "chests" ? S.chestsOpened :
         q.type === "kills" ? S.kills : (S.bossKilled ? 1 : 0);
}
function questProgress(q) { return clamp(questMetric(q) - q.base, 0, q.goal); }
function sideQuestsDone() {
  return (S.sideQuest === 2 ? 1 : 0) + SIDE_QUESTS.filter(q => q.state === 2).length;
}

/* ---------------- Boss: Magma Wyrm 熔火巨龙 ---------------- */
const boss = { x:4250, y:2180, hx:4250, hy:2180, hp:950, maxHp:950, lv:12,
  aggro:false, dead:false, phase:1, face:-1, walk:0, hurtT:0, slowT:0,
  fireCd:2, teleCd:3.5, announced:false };
const projectiles = [], telegraphs = [];
function damageBoss(dmg, crit) {
  if (boss.dead) return;
  boss.hp -= dmg; boss.hurtT = 0.22; boss.aggro = true;
  addFloater(boss.x, boss.y - 150, (crit ? "CRIT " : "") + "-" + dmg,
             crit ? "#ffd166" : "#ffffff", crit ? 27 : 21);
  burst(boss.x, boss.y - 70, crit ? "#ffd166" : "#ff8a3c", crit ? 22 : 13, 190, 0.55, 4.2);
  sfx.hit();
  const ph = boss.hp > boss.maxHp * 0.66 ? 1 : boss.hp > boss.maxHp * 0.33 ? 2 : 3;
  if (ph > boss.phase && boss.hp > 0) {
    boss.phase = ph;
    addRing(boss.x, boss.y - 40, 260, "rgba(255,110,40,0.95)");
    burst(boss.x, boss.y - 80, "#ff6a28", 46, 280, 0.9, 5);
    showToast(ph === 2 ? "🌋 Magma Wyrm Phase 2 — watch the red circles! 熔火巨龙二阶段，躲开红圈！"
                       : "🔥 Magma Wyrm ENRAGED Phase 3! 熔火巨龙狂暴三阶段！", 4.5);
    sfx.nova();
  }
  if (boss.hp <= 0) {
    boss.dead = true; boss.aggro = false; S.bossKilled = true; S.kills++;
    S.gold += 800; S.potions += 2;
    const lvBefore = heroLevel(); S.xp += 400;
    burst(boss.x, boss.y - 80, "#ff6a28", 90, 340, 1.3, 5.5);
    burst(boss.x, boss.y - 80, "#ffd166", 60, 260, 1.2, 4.5);
    addRing(boss.x, boss.y - 40, 340, "rgba(255,209,102,0.95)");
    addFloater(boss.x, boss.y - 190, "🪙 +800", "#ffd166", 30);
    sfx.win(); if (heroLevel() > lvBefore) levelUpFx();
    showToast("🐲 BOSS SLAIN! Magma Wyrm defeated 讨伐熔火巨龙！🪙+800 · +400 XP · 🧪+2", 6.5);
  }
}

/* ---------------- Wyvern flight + dash ---------------- */
const wyvern = { x:2860, y:2080, angle:-0.6, alt:0, stamina:14 };
function toggleFlight() {
  if (S.mode !== "play") return;
  if (S.flying) {
    if (blocked(player.x, player.y, 15)) {
      showToast("🐲 Can't land here — river or rooftop! 这里不能降落", 2); return;
    }
    S.flying = false; wyvern.x = player.x + 60; wyvern.y = player.y + 30;
    sfx.door(); showToast("🐲 Landed. Press Q near the wyvern to fly again. 已降落", 2.6);
  } else if (dist(player.x, player.y, wyvern.x, wyvern.y) < 120) {
    S.flying = true; mount.occupied = false; player.clickTarget = null;
    player.x = wyvern.x; player.y = wyvern.y;
    sfx.pickup();
    showToast("🐲 Flying the wyvern! WASD fly, Q land — cross the river anywhere! 骑双足飞龙飞行！", 4);
  }
}
function dash() {
  if (S.mode !== "play" || S.flying || mount.occupied || S.dashCd > 0) return;
  let dx = (keys["d"] ? 1 : 0) - (keys["a"] ? 1 : 0);
  let dy = (keys["s"] ? 1 : 0) - (keys["w"] ? 1 : 0);
  if (!dx && !dy) dx = player.face;
  const len = Math.hypot(dx, dy);
  player.kx = dx / len * 640; player.ky = dy / len * 640;
  S.dashCd = 1.6; sfx.slash();
  burst(player.x, player.y - 26, "rgba(180,220,255,0.9)", 14, 130, 0.4, 3.4);
}

/* ---------------- Day / night cycle ---------------- */
function daylight() {  // 0.08 midnight .. 1 noon; S.dayT 0..1, .5 = noon
  return clamp(0.5 + Math.sin((S.dayT - 0.25) * 6.283) * 0.78, 0.08, 1);
}
function phaseName() {
  const h = S.dayT * 24;
  return h < 5 ? "🌙 Night 夜晚" : h < 8 ? "🌅 Dawn 黎明" : h < 16.5 ? "☀️ Day 白天" :
         h < 19.5 ? "🌇 Dusk 黄昏" : "🌙 Night 夜晚";
}
function mixHex(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const c = s => Math.round(((pa >> s) & 255) + (((pb >> s) & 255) - ((pa >> s) & 255)) * t);
  return "rgb(" + c(16) + "," + c(8) + "," + c(0) + ")";
}

/* ---------------- Fast travel + world map ---------------- */
function mapRect() {
  let w = Math.min(VW * 0.88, 1020), h = w * WORLD_H / WORLD_W;
  if (h > VH * 0.80) { h = VH * 0.80; w = h * WORLD_W / WORLD_H; }
  return { x: VW / 2 - w / 2, y: VH / 2 - h / 2 + 6, w, h };
}
function fastTravel(L) {
  player.x = L.door[0]; player.y = L.door[1] + 46;
  mount.x = player.x + 130; mount.y = player.y; mount.occupied = false;
  if (S.flying) { S.flying = false; wyvern.x = player.x + 90; wyvern.y = player.y - 60; }
  cam.x = player.x; cam.y = player.y; S.mapOpen = false; S.routeTimer = 0;
  burst(player.x, player.y - 40, "#b45cff", 36, 190, 0.9, 4.2);
  addRing(player.x, player.y - 20, 150, "rgba(180,92,255,0.95)");
  sfx.door();
  showToast("🗺 Fast travel → " + L.icon + " " + L.en + " " + L.cn, 3.2);
}
function mapClick(mx, my) {
  const m = mapRect();
  const wx = (mx - m.x) / m.w * WORLD_W, wy = (my - m.y) / m.h * WORLD_H;
  let best = null, bd = 240;
  for (const L of LANDMARKS) {
    const d = dist(wx, wy, L.x, L.y);
    if (d < bd) { bd = d; best = L; }
  }
  if (!best) return;
  if (discoveredLandmarks.has(best.id)) fastTravel(best);
  else showToast("❓ Undiscovered — explore there first 未发现，先去探索", 2.4);
}

/* ---------------- Per-frame exploration update ---------------- */
function updateExplore(dt) {
  S.dayT = (S.dayT + dt / 300) % 1;                    // full day = 5 minutes
  S.dashCd = Math.max(0, S.dashCd - dt);
  /* Region discovery + entry banner. */
  const r = regionAt(player.x, player.y);
  if (r.id !== currentRegion) {
    currentRegion = r.id;
    if (!discoveredRegions.has(r.id)) {
      discoveredRegions.add(r.id);
      S.banner = { text: r.icon + " " + r.en + " · " + r.cn + "  —  New region discovered! 发现新区域",
                   until: S.t + 3.6 };
      sfx.pickup();
    } else if (r.id !== "town") {
      S.banner = { text: r.icon + " " + r.en + " · " + r.cn, until: S.t + 2.2 };
    }
  }
  for (const L of LANDMARKS)
    if (!discoveredLandmarks.has(L.id) && dist(player.x, player.y, L.x, L.y) < 360) {
      discoveredLandmarks.add(L.id);
      showToast("📍 Discovered " + L.icon + " " + L.en + " " + L.cn + " — fast travel unlocked 可快速旅行", 3.4);
      sfx.coin();
    }
  /* Star Shards. */
  for (const s of SHARDS) {
    if (s.got || dist(player.x, player.y, s.x, s.y) > 52) continue;
    s.got = true; S.shards++; S.gold += 15;
    burst(s.x, s.y - 26, "#ffd166", 22, 165, 0.8, 4);
    addFloater(s.x, s.y - 74, "⭐ Star Shard " + S.shards + " / " + SHARDS.length, "#ffd166", 20);
    sfx.coin();
    if (S.shards % 12 === 0) {
      const bonus = S.shards === 48 ? 500 : 150;
      S.gold += bonus;
      showToast("⭐ " + S.shards + " Star Shards! Milestone bonus 🪙+" + bonus +
                " 星辰碎片里程碑奖励", 4.5);
      sfx.levelup();
    }
  }
  /* Side-quest givers: walk up to accept / turn in. */
  for (const q of SIDE_QUESTS) {
    if (dist(player.x, player.y, q.x, q.y) > 96) continue;
    if (q.state === 0) {
      q.state = 1; q.base = questMetric(q);
      if (q.type === "boss" && S.bossKilled) q.base = 0;
      showToast("❗ " + q.say + "  (🪙" + q.gold + " · " + q.xp + " XP)", 6);
      sfx.pickup();
    } else if (q.state === 1 && questProgress(q) >= q.goal) {
      q.state = 2; S.gold += q.gold;
      const lvBefore = heroLevel(); S.xp += q.xp;
      burst(q.x, q.y - 50, "#ffd166", 32, 185, 0.9, 4.2);
      addFloater(q.x, q.y - 112, "🪙 +" + q.gold, "#ffd166", 23);
      sfx.deliver(); sfx.coin();
      if (heroLevel() > lvBefore) levelUpFx();
      showToast("✅ Side quest complete 支线完成：" + q.quest + " 🪙+" + q.gold +
                " · +" + q.xp + " XP  (" + sideQuestsDone() + " / 5)", 5.5);
    }
  }
  /* Wyvern flight movement (ignores river / rooftops). */
  wyvern.alt = clamp(wyvern.alt + (S.flying ? dt * 1.6 : -dt * 2.2), 0, 1);
  if (S.flying) {
    let dx = (keys["d"] || keys["arrowright"] ? 1 : 0) - (keys["a"] || keys["arrowleft"] ? 1 : 0);
    let dy = (keys["s"] || keys["arrowdown"] ? 1 : 0) - (keys["w"] || keys["arrowup"] ? 1 : 0);
    const len = Math.hypot(dx, dy);
    if (len) {
      const sp = keys["shift"] ? 700 : 545;
      player.x = clamp(player.x + dx / len * sp * dt, 60, WORLD_W - 60);
      player.y = clamp(player.y + dy / len * sp * dt, 60, WORLD_H - 60);
      wyvern.angle = Math.atan2(dy, dx);
      player.face = dx ? (dx > 0 ? 1 : -1) : player.face;
      player.moving = true;
    } else player.moving = false;
    wyvern.x = player.x; wyvern.y = player.y;
    wyvern.stamina -= dt;
    if (wyvern.stamina < 3 && wyvern.stamina + dt >= 3)
      showToast("🐲 Wyvern tired — land soon! 双足飞龙累了，快降落", 2.6);
    if (wyvern.stamina <= 0 && !blocked(player.x, player.y, 15)) toggleFlight();
    if (Math.random() < 0.5)
      particles.push({ x: player.x - Math.cos(wyvern.angle) * 70, y: player.y - 60,
        vx: Math.random() * 30 - 15, vy: 26, life: 0.8, maxLife: 0.8, color: "#aee6ff", size: 3.2 });
  } else wyvern.stamina = Math.min(14, wyvern.stamina + dt * 1.4);
  updateBoss(dt);
}
function updateBoss(dt) {
  boss.hurtT = Math.max(0, boss.hurtT - dt);
  boss.slowT = Math.max(0, boss.slowT - dt);
  /* Fireballs + telegraphed eruptions. */
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
    if (Math.random() < 0.8) particles.push({ x: p.x, y: p.y, vx: 0, vy: -20,
      life: 0.4, maxLife: 0.4, color: "#ff8a3c", size: 4 });
    if (dist(p.x, p.y, player.x, player.y - 30) < 44) {
      hurtPlayer(15, p.x - p.vx * 0.1, p.y - p.vy * 0.1);
      burst(p.x, p.y, "#ff6a28", 20, 175, 0.55, 4.2);
      projectiles.splice(i, 1);
    } else if (p.life <= 0) projectiles.splice(i, 1);
  }
  for (let i = telegraphs.length - 1; i >= 0; i--) {
    const t = telegraphs[i];
    t.t -= dt;
    if (t.t <= 0) {
      burst(t.x, t.y - 16, "#ff6a28", 42, 290, 0.85, 5.2);
      burst(t.x, t.y - 16, "#ffd166", 24, 210, 0.8, 4.2);
      addRing(t.x, t.y - 10, t.r, "rgba(255,110,40,0.95)");
      sfx.hit();
      if (!S.flying && dist(player.x, player.y, t.x, t.y) < t.r)
        hurtPlayer(24, t.x, t.y);
      telegraphs.splice(i, 1);
    }
  }
  if (boss.dead) return;
  const dHero = dist(boss.x, boss.y, player.x, player.y);
  if (!boss.aggro && dHero < 640) {
    boss.aggro = true;
    if (!boss.announced) {
      boss.announced = true;
      S.banner = { text: "🐲 MAGMA WYRM 熔火巨龙 Lv.12 — BOSS", until: S.t + 3.6 };
      sfx.nova();
    }
  }
  if (!boss.aggro) return;
  if (dHero > 1050) { boss.aggro = false; return; }
  boss.face = player.x >= boss.x ? 1 : -1;
  boss.walk += dt * (boss.phase === 3 ? 8 : 5.5);
  const slow = boss.slowT > 0 ? 0.5 : 1;
  if (dHero > 150) {
    const sp = (boss.phase === 1 ? 66 : boss.phase === 2 ? 82 : 104) * slow;
    moveEntity(boss, (player.x - boss.x) / dHero * sp * dt,
                     (player.y - boss.y) / dHero * sp * dt, 46);
  } else if (boss.fireCd <= 0.4) hurtPlayer(21, boss.x, boss.y);
  boss.fireCd -= dt;
  if (boss.fireCd <= 0) {
    boss.fireCd = boss.phase === 1 ? 2.3 : boss.phase === 2 ? 1.75 : 1.25;
    const n = boss.phase === 3 ? 3 : 1;
    for (let i = 0; i < n; i++) {
      const a = Math.atan2(player.y - 30 - (boss.y - 84), player.x - boss.x) + (i - (n - 1) / 2) * 0.24;
      projectiles.push({ x: boss.x + boss.face * 66, y: boss.y - 84,
        vx: Math.cos(a) * 345, vy: Math.sin(a) * 345, life: 2.6 });
    }
    sfx.slash();
  }
  boss.teleCd -= dt;
  if (boss.phase >= 2 && boss.teleCd <= 0) {
    boss.teleCd = boss.phase === 2 ? 4.2 : 3.2;
    const n = boss.phase === 2 ? 2 : 3;
    for (let i = 0; i < n; i++)
      telegraphs.push({ x: player.x + (i ? (Math.random() * 340 - 170) : 0),
                        y: player.y + (i ? (Math.random() * 260 - 130) : 0),
                        r: 128, t: 1.15, maxT: 1.15 });
    showToast("⚠️ Eruption incoming — move! 火山喷发预警，快躲开！", 1.8);
  }
}
function resetExplore() {
  S.shards = 0; S.mapOpen = false; S.flying = false; S.bossKilled = false;
  S.dashCd = 0; S.dayT = 0.32; S.banner = null;
  for (const s of SHARDS) s.got = false;
  for (const q of SIDE_QUESTS) { q.state = 0; q.base = 0; }
  Object.assign(boss, { x: boss.hx, y: boss.hy, hp: boss.maxHp, aggro: false,
    dead: false, phase: 1, hurtT: 0, slowT: 0, announced: false });
  projectiles.length = 0; telegraphs.length = 0;
  discoveredRegions.clear(); discoveredRegions.add("town");
  discoveredLandmarks.clear(); discoveredLandmarks.add("guild");
  currentRegion = "town";
  wyvern.x = 2860; wyvern.y = 2080; wyvern.alt = 0; wyvern.stamina = 14;
}

/* ---------------- Biome rendering ---------------- */
function drawRegions(ox, oy) {
  for (const r of REGIONS.slice(2)) {
    const x = r.x0 - ox, y = r.y0 - oy, w = r.x1 - r.x0, h = r.y1 - r.y0;
    if (x > VW + 60 || y > VH + 60 || x + w < -60 || y + h < -60) continue;
    const g = ctx.createRadialGradient(x + w/2, y + h/2, 90, x + w/2, y + h/2, w * 0.66);
    g.addColorStop(0, r.color + "d9"); g.addColorStop(0.78, r.color + "a6"); g.addColorStop(1, r.color + "00");
    ctx.fillStyle = g; rr2(x, y, w, h, 110); ctx.fill();
    if (r.id === "lake") {           // frozen lake sheet + cracks
      ctx.fillStyle = "rgba(225,246,255,0.85)";
      ctx.beginPath(); ctx.ellipse(x + w/2, y + h/2 + 40, w * 0.36, h * 0.30, 0, 0, 6.29); ctx.fill();
      ctx.strokeStyle = "rgba(120,190,225,0.75)"; ctx.lineWidth = 2.6;
      for (let i = 0; i < 14; i++) {
        const cx = x + ((i * 211.7) % w), cy = y + 120 + ((i * 137.3) % (h - 200));
        ctx.beginPath(); ctx.moveTo(cx, cy);
        ctx.lineTo(cx + 60 + (i % 4) * 22, cy + 18 - (i % 3) * 16);
        ctx.lineTo(cx + 110 + (i % 3) * 30, cy + 44); ctx.stroke();
      }
    }
    if (r.id === "ember") {          // lava pools + glowing cracks
      for (let i = 0; i < 24; i++) {
        const lx = x + 90 + ((i * 263.9) % (w - 180)), ly = y + 90 + ((i * 171.7) % (h - 180));
        if (lx < -90 || lx > VW + 90 || ly < -60 || ly > VH + 60) continue;
        const pulse = 1 + Math.sin(S.t * 2.4 + i * 1.7) * 0.10;
        ctx.fillStyle = "#ff6a28";
        ctx.beginPath(); ctx.ellipse(lx, ly, 52 * pulse, 24 * pulse, 0.3, 0, 6.29); ctx.fill();
        ctx.fillStyle = "#ffd166";
        ctx.beginPath(); ctx.ellipse(lx, ly, 30 * pulse, 13 * pulse, 0.3, 0, 6.29); ctx.fill();
      }
    }
    if (r.id === "sky") {            // drifting cloud banks under the harbor
      ctx.fillStyle = "rgba(245,250,255,0.55)";
      for (let i = 0; i < 18; i++) {
        const cx = x + ((i * 331.3 + S.t * 14) % (w + 240)) - 120;
        const cy = y + 80 + ((i * 149.9) % (h - 140));
        ctx.beginPath(); ctx.ellipse(cx, cy, 105, 30, 0, 0, 6.29); ctx.fill();
        ctx.beginPath(); ctx.ellipse(cx + 52, cy - 16, 66, 24, 0, 0, 6.29); ctx.fill();
      }
    }
    /* Region name plate. */
    const lx = r.plate[0] - ox, ly = r.plate[1] - oy;
    if (lx > -260 && lx < VW + 260 && ly > -60 && ly < VH + 60) {
      const label = r.icon + " " + r.en + (S.shot ? "" : " · " + r.cn);
      ctx.font = "700 19px 'Segoe UI', system-ui, 'Microsoft YaHei', sans-serif";
      const tw = ctx.measureText(label).width + 32;
      ctx.fillStyle = "rgba(20,26,52,0.86)"; rr2(lx - tw/2, ly - 19, tw, 38, 19); ctx.fill();
      ctx.strokeStyle = r.color; ctx.lineWidth = 2.2; ctx.stroke();
      text(label, lx, ly + 1, 19, "#ffffff", "center", 700);
    }
  }
  /* Props. */
  for (const p of PROPS) {
    const x = p.x - ox, y = p.y - oy;
    if (x < -70 || x > VW + 70 || y < -90 || y > VH + 70) continue;
    if (p.kind === "crystal") {
      const glow = 0.6 + 0.4 * Math.sin(S.t * 2.6 + p.ph);
      ctx.globalAlpha = 0.30 * glow; ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(x, y - 26 * p.s, 44 * p.s, 0, 6.29); ctx.fill(); ctx.globalAlpha = 1;
      for (const [dx, hh, col] of [[0, 62, "#b45cff"], [-20, 40, "#8e5fd0"], [20, 46, "#d0a2ff"]]) {
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.moveTo(x + (dx - 11) * p.s, y);
        ctx.lineTo(x + dx * p.s, y - hh * p.s); ctx.lineTo(x + (dx + 11) * p.s, y);
        ctx.closePath(); ctx.fill();
      }
    } else if (p.kind === "rock") {
      ctx.fillStyle = "#4a3430";
      ctx.beginPath(); ctx.moveTo(x - 30 * p.s, y); ctx.lineTo(x - 12 * p.s, y - 38 * p.s);
      ctx.lineTo(x + 16 * p.s, y - 46 * p.s); ctx.lineTo(x + 32 * p.s, y); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#ff8a3c"; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(x - 8 * p.s, y - 30 * p.s); ctx.lineTo(x + 4 * p.s, y - 8 * p.s); ctx.stroke();
    } else if (p.kind === "ice") {
      ctx.fillStyle = "rgba(235,250,255,0.92)";
      ctx.beginPath(); ctx.moveTo(x - 16 * p.s, y); ctx.lineTo(x, y - 52 * p.s);
      ctx.lineTo(x + 16 * p.s, y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(160,215,245,0.8)";
      ctx.beginPath(); ctx.moveTo(x, y - 52 * p.s); ctx.lineTo(x + 16 * p.s, y); ctx.lineTo(x, y);
      ctx.closePath(); ctx.fill();
    } else if (p.kind === "platform") {
      shadowEllipse(x, y + 26, 52 * p.s, 13, 0.22);
      ctx.fillStyle = "#8a5a3b"; rr2(x - 52 * p.s, y - 8, 104 * p.s, 18, 7); ctx.fill();
      ctx.strokeStyle = "#5d3a1e"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x - 40 * p.s, y - 8); ctx.lineTo(x - 40 * p.s, y - 34); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 40 * p.s, y - 8); ctx.lineTo(x + 40 * p.s, y - 34); ctx.stroke();
      ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(x, y - 40, 5, 0, 6.29); ctx.fill();
    } else {  // meadow flowers
      for (let i = 0; i < 6; i++) {
        const fx = x + Math.cos(p.ph + i * 2.4) * 30 * p.s, fy = y + Math.sin(p.ph + i * 2.4) * 15 * p.s;
        ctx.fillStyle = ["#ff9ff3","#ffd166","#ffffff","#ff7a9e"][i % 4];
        ctx.beginPath(); ctx.arc(fx, fy, 5.2, 0, 6.29); ctx.fill();
        ctx.fillStyle = "#ff9d1c"; ctx.beginPath(); ctx.arc(fx, fy, 2.2, 0, 6.29); ctx.fill();
      }
    }
  }
}
function drawShards(ox, oy) {
  for (const s of SHARDS) {
    if (s.got) continue;
    const x = s.x - ox, y = s.y - oy;
    if (x < -50 || x > VW + 50 || y < -70 || y > VH + 50) continue;
    const bob = Math.sin(S.t * 3 + s.ph) * 6;
    const g = ctx.createRadialGradient(x, y - 30 + bob, 2, x, y - 30 + bob, 42);
    g.addColorStop(0, "rgba(255,209,102,0.65)"); g.addColorStop(1, "rgba(255,209,102,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 30 + bob, 42, 0, 6.29); ctx.fill();
    text("⭐", x, y - 30 + bob, 27, "#ffd166", "center", 400);
  }
}
function drawTelegraphs(ox, oy) {
  for (const t of telegraphs) {
    const x = t.x - ox, y = t.y - oy;
    ctx.fillStyle = "rgba(230,57,40,0.30)";
    ctx.beginPath(); ctx.ellipse(x, y, t.r, t.r * 0.62, 0, 0, 6.29); ctx.fill();
    const frac = 1 - t.t / t.maxT;
    ctx.strokeStyle = "#ff3b28"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(x, y, t.r * frac, t.r * 0.62 * frac, 0, 0, 6.29); ctx.stroke();
    text("⚠️", x, y - 8, 26, "#ffffff", "center", 400);
  }
}
function drawProjectiles(ox, oy) {
  for (const p of projectiles) {
    const x = p.x - ox, y = p.y - oy;
    const g = ctx.createRadialGradient(x, y, 2, x, y, 34);
    g.addColorStop(0, "rgba(255,220,140,0.95)"); g.addColorStop(0.45, "rgba(255,110,40,0.8)");
    g.addColorStop(1, "rgba(255,80,30,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 34, 0, 6.29); ctx.fill();
    text("🔥", x, y, 24, "#fff", "center", 400);
  }
}
function drawBoss(ox, oy) {
  if (boss.dead) return;
  const x = boss.x - ox, y = boss.y - oy;
  if (x < -260 || x > VW + 260 || y < -300 || y > VH + 160) return;
  const flash = boss.hurtT > 0, bob = Math.sin(boss.walk) * 4;
  shadowEllipse(x, y + 14, 108, 30, 0.36);
  ctx.save(); ctx.translate(x, y + bob); ctx.scale(boss.face, 1);
  const flap = Math.sin(S.t * (boss.phase === 3 ? 9 : 6)) * 26;
  for (const s of [-1, 1]) {                                      // wings
    ctx.fillStyle = flash ? "#fff" : (s < 0 ? "#5d2418" : "#7a2e1e");
    ctx.beginPath(); ctx.moveTo(-6, -86);
    ctx.quadraticCurveTo(-86, -178 - flap, -178, -118 - flap * 0.6);
    ctx.quadraticCurveTo(-104, -92, -62, -52); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(255,138,60,0.8)"; ctx.lineWidth = 3.4; ctx.stroke();
  }
  ctx.strokeStyle = flash ? "#fff" : "#5d2418"; ctx.lineWidth = 17; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-72, -34);                          // tail
  ctx.quadraticCurveTo(-138, -18 + Math.sin(S.t * 3) * 12, -164, -52); ctx.stroke();
  ctx.fillStyle = "#ff6a28";                                      // tail flame
  ctx.beginPath(); ctx.ellipse(-168, -58, 17, 25 + Math.sin(S.t * 11) * 5, 0.5, 0, 6.29); ctx.fill();
  const bg = ctx.createLinearGradient(0, -118, 0, -8);            // body
  bg.addColorStop(0, flash ? "#fff" : "#b04a2c"); bg.addColorStop(1, flash ? "#fff" : "#6e2c1c");
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.ellipse(0, -62, 88, 56, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = flash ? "#fff" : "#e8b07a";                     // belly
  ctx.beginPath(); ctx.ellipse(16, -42, 56, 34, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = flash ? "#fff" : "#8e3b26";                     // legs
  rr2(-58, -34, 30, 40, 12); ctx.fill(); rr2(34, -34, 30, 40, 12); ctx.fill();
  ctx.strokeStyle = "#ff8a3c"; ctx.lineWidth = 3.4;               // magma cracks
  for (let i = 0; i < 5; i++) {
    ctx.beginPath(); ctx.moveTo(-52 + i * 26, -104 + (i % 2) * 18);
    ctx.lineTo(-40 + i * 26, -66 + (i % 3) * 12); ctx.stroke();
  }
  ctx.fillStyle = flash ? "#fff" : "#a8432a";                     // neck + head
  ctx.beginPath(); ctx.moveTo(52, -92); ctx.lineTo(102, -138); ctx.lineTo(128, -104);
  ctx.lineTo(84, -56); ctx.closePath(); ctx.fill();
  rr2(92, -150, 66, 42, 15); ctx.fill();
  ctx.fillStyle = flash ? "#fff" : "#e8b07a"; rr2(132, -128, 34, 24, 9); ctx.fill(); // jaw
  ctx.fillStyle = "#fff";                                         // fangs
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(140 + i * 8, -106); ctx.lineTo(144 + i * 8, -92);
    ctx.lineTo(148 + i * 8, -106); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "#3d2a1a";                                      // horns
  ctx.beginPath(); ctx.moveTo(100, -148); ctx.lineTo(78, -186); ctx.lineTo(116, -156); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(128, -150); ctx.lineTo(118, -188); ctx.lineTo(142, -156); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffd166";                                      // eye
  ctx.beginPath(); ctx.arc(126, -132, 6.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#2b1208"; ctx.beginPath(); ctx.arc(127, -132, 3, 0, 6.29); ctx.fill();
  if (boss.phase === 3) text("🔥", 176, -118 + Math.sin(S.t * 9) * 4, 30, "#fff", "center", 400);
  ctx.restore();
  text("🐲 MAGMA WYRM 熔火巨龙 Lv.12" + (boss.phase > 1 ? " · Phase " + boss.phase : ""),
       x, y - 218 + bob, 18, "#ffb37a", "center", 900);
}
function drawWyvern(ox, oy) {
  const x = wyvern.x - ox, y = wyvern.y - oy - wyvern.alt * 104;
  if (x < -220 || x > VW + 220 || y < -240 || y > VH + 160) return;
  shadowEllipse(wyvern.x - ox + wyvern.alt * 34, wyvern.y - oy + 16,
                74 - wyvern.alt * 22, 20 - wyvern.alt * 6, 0.30 - wyvern.alt * 0.13);
  ctx.save(); ctx.translate(x, y); ctx.rotate(wyvern.angle); if (S.flying) ctx.scale(1.45, 1.45);
  const flap = Math.sin(S.t * (S.flying ? 10 : 3.2)) * (S.flying ? 34 : 9);
  ctx.fillStyle = "#159e84";                                      // wings
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(2, s * 12);
    ctx.quadraticCurveTo(-28, s * (86 + flap), -86, s * (72 + flap * 0.7));
    ctx.quadraticCurveTo(-40, s * 34, -34, s * 10); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = "#256356"; ctx.lineWidth = 11; ctx.lineCap = "round";  // tail
  ctx.beginPath(); ctx.moveTo(-44, 0); ctx.quadraticCurveTo(-82, 8, -104, -6); ctx.stroke();
  const bg = ctx.createLinearGradient(0, -24, 0, 24);             // body
  bg.addColorStop(0, "#2ec4a6"); bg.addColorStop(1, "#14705c");
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.ellipse(0, 0, 54, 25, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#8e2f38"; rr2(-20, -24, 38, 48, 9); ctx.fill();  // saddle blanket
  ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = "#2f7a6e";                                      // neck + head
  ctx.beginPath(); ctx.moveTo(36, -14); ctx.lineTo(72, -26); ctx.lineTo(84, -6);
  ctx.lineTo(50, 10); ctx.closePath(); ctx.fill();
  rr2(68, -28, 38, 22, 9); ctx.fill();
  ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(88, -19, 3.6, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#e8d9b0";                                      // horns
  ctx.beginPath(); ctx.moveTo(72, -27); ctx.lineTo(58, -44); ctx.lineTo(82, -30); ctx.closePath(); ctx.fill();
  if (S.carrying) text(S.carrying.icon, -34, -30, 26, "#fff", "center", 400);
  ctx.restore();
  if (S.flying)
    drawPerson(x, y - 24, { coat:"#1f6f8e", cloak:"#274b73", scarf:"#ffd166", hood:true,
      sword:true, face:player.face, moving:false, scale:1.0 });
  else if (S.mode === "play" && dist(player.x, player.y, wyvern.x, wyvern.y) < 170) {
    const bob = Math.sin(S.t * 3.4) * 4;
    ctx.fillStyle = "rgba(20,26,52,0.9)"; rr2(x - 190, y - 108 + bob, 380, 38, 19); ctx.fill();
    ctx.strokeStyle = "rgba(110,227,200,0.8)"; ctx.lineWidth = 1.8; ctx.stroke();
    text("🐲 Press Q to fly the wyvern 按Q骑双足飞龙飞行", x, y - 88 + bob, 17, "#c8ffe2", "center", 700);
  }
}
function drawSideNpc(q, ox, oy) {
  const x = q.x - ox, y = q.y - oy;
  if (x < -180 || x > VW + 180 || y < -200 || y > VH + 120) return;
  drawPerson(x, y, { coat: q.coat, cloak: shade(q.coat, -34), scarf: "#f2e3c9",
    hat: true, hatColor: q.coat, face: -1, moving: false,
    name: q.name + " · " + q.title + " " + q.cn, scale: 1.02 });
  const mark = q.state === 2 ? "✓" : q.state === 1 && questProgress(q) >= q.goal ? "?" : "!";
  const bob = Math.sin(S.t * 3.6 + q.x * 0.01) * 5;
  ctx.fillStyle = q.state === 2 ? "#6ee7a0" : "#8ef2c8";
  ctx.beginPath(); ctx.arc(x, y - 132 + bob, 16, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#1e4634"; ctx.lineWidth = 2.6; ctx.stroke();
  text(mark, x, y - 131 + bob, 22, "#14352a", "center", 900);
}

/* ---------------- Boss bar, region banner, side-quest panel -------- */
function drawBossBar() {
  if (boss.dead || !boss.aggro || S.mode !== "play") return;
  const w = Math.min(540, VW - 780), x = VW / 2 - w / 2, y = 24;
  panel(x - 14, y - 8, w + 28, 66, 16);
  text((S.shot ? "🐲 MAGMA WYRM  Lv.12 · Phase " : "🐲 MAGMA WYRM 熔火巨龙  Lv.12 · Phase ") + boss.phase + " / 3",
       VW / 2, y + 13, 19, "#ffb37a", "center", 900);
  ctx.fillStyle = "rgba(10,14,34,0.9)"; rr2(x, y + 28, w, 17, 8); ctx.fill();
  const frac = clamp(boss.hp / boss.maxHp, 0, 1);
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, "#e63946"); g.addColorStop(1, "#ff8a3c");
  ctx.fillStyle = g; rr2(x + 2, y + 30, Math.max(8, (w - 4) * frac), 13, 6); ctx.fill();
  ctx.fillStyle = "#ffffff";
  for (const f of [0.33, 0.66]) ctx.fillRect(x + w * f - 1.5, y + 28, 3, 17);
  text(Math.max(0, Math.ceil(boss.hp)) + " / " + boss.maxHp, VW / 2, y + 37, 13, "#ffffff", "center", 800);
}
function drawRegionBanner() {
  if (!S.banner || S.t > S.banner.until || S.mode !== "play") return;
  const fade = clamp((S.banner.until - S.t) / 0.7, 0, 1);
  ctx.globalAlpha = fade;
  ctx.font = "900 30px 'Segoe UI', system-ui, 'Microsoft YaHei', sans-serif";
  const tw = ctx.measureText(S.banner.text).width + 64;
  panel(VW / 2 - tw / 2, 104, tw, 58, 29);
  text(S.banner.text, VW / 2, 134, 30, "#ffe9b0", "center", 900);
  ctx.globalAlpha = 1;
}
function drawSideQuestPanel(qx, qy) {
  const rows = [];
  if (S.sideQuest > 0)
    rows.push(["🌲 Rowan 罗文 — " + (S.sideQuest === 2 ? "✓ done 已完成" :
      S.kills >= SIDE_QUEST_KILLS ? "? return to Rowan 交任务" :
      "monsters 怪物 " + S.kills + " / " + SIDE_QUEST_KILLS + " · 🪙" + SIDE_QUEST_GOLD), "#8ef2c8"]);
  for (const q of SIDE_QUESTS) if (q.state > 0)
    rows.push([(q.state === 2 ? "✓ " : "❗ ") + q.name + " " + q.cn.slice(-2) + " — " +
      (q.state === 2 ? "done 已完成" : questProgress(q) + " / " + q.goal + " · 🪙" + q.gold), "#c8ffe2"]);
  const h = 40 + Math.max(1, rows.length) * 23;
  panel(qx, qy, 304, h, 16);
  text("❗ SIDE QUESTS 支线 " + sideQuestsDone() + " / 5", qx + 18, qy + 20, 15, "#8ef2c8", "left", 800);
  if (!rows.length)
    text("Explore regions — 5 side quests await 探索各区域接支线", qx + 18, qy + 44, 13.5, "#e6f5ec", "left", 600);
  rows.forEach((r, i) => text(r[0], qx + 18, qy + 44 + i * 23, 13.5, r[1], "left", 700));
}

/* ---------------- Full world map overlay (Tab) ---------------- */
function drawWorldMap() {
  if (!S.mapOpen || S.mode !== "play") return;
  dimScreen(0.62);
  const m = mapRect();
  const sx = v => m.x + v / WORLD_W * m.w, sy = v => m.y + v / WORLD_H * m.h;
  panel(m.x - 18, m.y - 58, m.w + 36, m.h + 118, 22);
  text(S.shot ? "🗺 WORLD MAP — Aethervale: 7 regions, 15 landmarks" : "🗺 WORLD MAP 世界地图 — Aethervale 埃瑟谷", VW / 2, m.y - 34, 25, "#ffe9b0", "center", 900);
  ctx.save(); rr2(m.x, m.y, m.w, m.h, 14); ctx.clip();
  ctx.fillStyle = "#aebadd"; ctx.fillRect(m.x, m.y, m.w, m.h);
  for (const r of REGIONS) {
    ctx.fillStyle = r.color + (discoveredRegions.has(r.id) ? "cc" : "66");
    ctx.fillRect(sx(r.x0), sy(r.y0), sx(r.x1) - sx(r.x0), sy(r.y1) - sy(r.y0));
  }
  ctx.fillStyle = "#3d7cae"; ctx.fillRect(m.x, sy(RIVER_Y0), m.w, sy(RIVER_Y1) - sy(RIVER_Y0));
  text("AETHER RIVER 以太河", VW / 2, sy((RIVER_Y0 + RIVER_Y1) / 2), 13, "rgba(230,244,255,0.9)", "center", 700);
  ctx.strokeStyle = "rgba(74,80,100,0.8)"; ctx.lineWidth = 3;
  for (const ry of H_ROADS) { ctx.beginPath(); ctx.moveTo(m.x, sy(ry)); ctx.lineTo(m.x + m.w, sy(ry)); ctx.stroke(); }
  for (const rx of V_ROADS) { ctx.beginPath(); ctx.moveTo(sx(rx), m.y); ctx.lineTo(sx(rx), m.y + m.h); ctx.stroke(); }
  for (const r of REGIONS)
    text(r.icon + " " + (discoveredRegions.has(r.id) ? r.en + (S.shot ? "" : " " + r.cn) : "???"),
         sx((r.x0 + r.x1) / 2), sy(r.y0) + 17, 14.5,
         discoveredRegions.has(r.id) ? "#ffffff" : "rgba(255,255,255,0.65)", "center", 800);
  for (const s of SHARDS) if (!s.got) {
    ctx.fillStyle = "rgba(255,209,102,0.9)";
    ctx.beginPath(); ctx.arc(sx(s.x), sy(s.y), 2.6, 0, 6.29); ctx.fill();
  }
  for (const c of CHESTS) if (!c.opened) text("🎁", sx(c.x), sy(c.y), 13, "#333", "center", 400);
  for (const q of SIDE_QUESTS) if (q.state < 2)
    text(q.state === 1 && questProgress(q) >= q.goal ? "?" : "!", sx(q.x), sy(q.y) - 8, 17, "#1e7a4d", "center", 900);
  if (!boss.dead && discoveredRegions.has("ember"))
    text("🐲", sx(boss.x), sy(boss.y), 24, "#fff", "center", 400);
  const op = objectivePoint();
  ctx.strokeStyle = "#ffc93f"; ctx.lineWidth = 3.4; ctx.setLineDash([8, 6]);
  ctx.lineDashOffset = -S.t * 30;
  ctx.beginPath(); ctx.moveTo(sx(player.x), sy(player.y)); ctx.lineTo(sx(op.x), sy(op.y)); ctx.stroke();
  ctx.setLineDash([]);
  text(curTask().icon, sx(op.x), sy(op.y) - 16, 22, "#fff", "center", 400);
  for (const L of LANDMARKS) {
    const known = discoveredLandmarks.has(L.id);
    const hover = known && dist(mouse.x, mouse.y, sx(L.x), sy(L.y)) < 30;
    ctx.fillStyle = hover ? "#ffc93f" : known ? "#ffffff" : "rgba(120,130,155,0.9)";
    ctx.beginPath(); ctx.arc(sx(L.x), sy(L.y), hover ? 11 : 8, 0, 6.29); ctx.fill();
    ctx.strokeStyle = "#2b3350"; ctx.lineWidth = 2; ctx.stroke();
    text(known ? L.icon : "?", sx(L.x), sy(L.y) + 0.5, 12, "#2b3350", "center", 800);
    if (known) text(L.en + (S.shot ? "" : " " + L.cn),
      sx(L.x) + (L.id === "port" ? -26 : L.id === "tavern" ? 34 : 0),
      sy(L.y) + 20, 12, "#1c2440", "center", 700);
  }
  const pulse = 1 + Math.sin(S.t * 5) * 0.22;               // hero marker
  ctx.fillStyle = "#e63946";
  ctx.beginPath(); ctx.arc(sx(player.x), sy(player.y), 9 * pulse, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.stroke();
  text("Kael 凯尔", sx(player.x), sy(player.y) - 20, 14, "#ffffff", "center", 900);
  ctx.restore();
  text("🧭 Exploration" + (S.shot ? " " : " 探索度 ") + explorationPct() + "%   ⭐ Star Shards" + (S.shot ? " " : " 星辰碎片 ") + S.shards + " / " + SHARDS.length +
       "   🏰 Regions" + (S.shot ? " " : " 区域 ") + discoveredRegions.size + " / " + REGIONS.length +
       "   📍 Landmarks" + (S.shot ? " " : " 地标 ") + discoveredLandmarks.size + " / " + LANDMARKS.length,
       VW / 2, m.y + m.h + 26, 16.5, "#ffe9b0", "center", 800);
  text("Click a discovered landmark to fast travel 点击已发现地标快速旅行 · Tab / Esc close 关闭",
       VW / 2, m.y + m.h + 50, 15, "#cfe0f5", "center", 600);
}
