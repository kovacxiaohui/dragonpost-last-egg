/* DRAGONPOST — src/main.js
   Main: frame composition (depth-sorted entities, quest markers), screenshot staging, boot loop. */
"use strict";

/* ---------------- 16. Main render ---------------- */
function render() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const ox = cam.x - VW / 2, oy = cam.y - VH / 2;
  drawGround(ox, oy);
  drawRegions(ox, oy);
  drawForestFloor(ox, oy);
  drawRiver(ox, oy);
  drawRoads(ox, oy);
  drawRoute(ox, oy);
  drawTelegraphs(ox, oy);
  drawShards(ox, oy);
  drawObjective(ox, oy);
  drawStalls(ox, oy);

  /* Depth-sorted entities: buildings, trees, townsfolk, quest NPCs,
     the steed and the hero. Sorted by ground-line y so nearer things
     overlap farther things correctly. */
  const ents = [];
  for (const b of buildings) ents.push({ y: b.y + b.h / 2, fn: () => drawBuilding(b, ox, oy) });
  for (const tr of trees) ents.push({ y: tr.y + 10, fn: () => drawTree(tr, ox, oy) });
  for (const n of npcs) ents.push({ y: n.y, fn: () => drawPerson(n.x - ox, n.y - oy, {
    coat: n.color, scarf: "#f2e3c9", hat: n.hat, hatColor: n.color,
    face: n.horiz ? n.dir : 1, walk: n.walk, moving: true, scale: 0.94 }) });
  for (const c of CHESTS) ents.push({ y: c.y + 12, fn: () => drawChest(c, ox, oy) });
  ents.push({ y: HERMIT.y + 20, fn: () => drawHermitCamp(ox, oy) });
  for (const q of SIDE_QUESTS) ents.push({ y: q.y, fn: () => drawSideNpc(q, ox, oy) });
  ents.push({ y: boss.y + 10, fn: () => drawBoss(ox, oy) });
  ents.push({ y: wyvern.y + 14, fn: () => drawWyvern(ox, oy) });
  for (const e of enemies) if (!e.dead)
    ents.push({ y: e.y + 8, fn: () => drawEnemy(e, ox, oy) });
  ents.push({ y: mount.y + 16, fn: () => drawMount(ox, oy) });
  // Named quest NPCs at their doors, with ! / ? quest markers.
  for (const npc of QUEST_NPCS) {
    const door = lm(npc.at).door;
    const nx = door[0] + npc.dx, ny = door[1] + 26;
    ents.push({ y: ny, fn: () => {
      const x = nx - ox, y = ny - oy;
      drawPerson(x, y, { coat: npc.coat, cloak: shade(npc.coat, -34), scarf: "#f2e3c9",
        hat: true, hatColor: npc.coat, face: npc.dx > 0 ? -1 : 1, moving: false,
        name: npc.name + " · " + npc.title + " " + npc.cn, scale: 1.02 });
      // Floating quest marker: gold ? = turn in here, gold ! = quest here,
      // silver ! = this NPC has a quest later in the chain.
      const isCurrent = (S.mode === "play" || S.mode === "pause") && curTask().at === npc.at;
      const mark = isCurrent && curTask().kind !== "pickup" ? "?" : "!";
      const bob = Math.sin(S.t * 3.6 + nx * 0.01) * 5;
      ctx.fillStyle = isCurrent ? "#ffc93f" : "rgba(210,220,238,0.92)";
      ctx.beginPath(); ctx.arc(x, y - 132 + bob, 17, 0, 6.29); ctx.fill();
      ctx.strokeStyle = isCurrent ? "#8a5a00" : "#5a6480"; ctx.lineWidth = 2.6; ctx.stroke();
      text(mark, x, y - 131 + bob, 24, isCurrent ? "#5a3a00" : "#44506e", "center", 900);
    }});
  }
  if (!mount.occupied && !S.flying) ents.push({ y: player.y, fn: () => drawPerson(player.x - ox, player.y - oy, {
    coat:"#1f6f8e", cloak:"#274b73", scarf:"#ffd166", hood:true, sword:true,
    face: player.face, walk: player.walk, moving: player.moving,
    carry: S.carrying ? S.carrying.icon : null,
    name:"Kael Lv." + heroLevel(), scale:1.08 }) });
  ents.sort((a, b) => a.y - b.y);
  for (const e of ents) e.fn();

  drawEggAura(ox, oy);
  drawSwing(ox, oy);
  drawProjectiles(ox, oy);
  drawFx(ox, oy);
  drawLampGlow(ox, oy);

  /* Day/night tint: bright warm noon, deep blue night (v3 cycle). */
  const dl = daylight();
  const vg = ctx.createRadialGradient(VW/2, VH/2, Math.min(VW, VH) * 0.40, VW/2, VH/2, Math.max(VW, VH) * 0.80);
  vg.addColorStop(0, "rgba(26,30,74,0)");
  vg.addColorStop(1, "rgba(16,20,56," + (0.62 - dl * 0.48) + ")");
  ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH);
  ctx.fillStyle = dl > 0.72 ? "rgba(255,214,140," + (dl - 0.72) * 0.35 + ")"
                            : "rgba(46,52,118," + (0.72 - dl) * 0.30 + ")";
  ctx.fillRect(0, 0, VW, VH);
  /* Aurora ribbons shimmering over the dusk town. */
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  for (let band = 0; band < 3; band++) {
    ctx.beginPath();
    for (let x = 0; x <= VW; x += 32) {
      const y = 26 + band * 30 + Math.sin(x * 0.004 + S.t * 0.35 + band * 1.7) * 22;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.strokeStyle = band === 1 ? "rgba(180,92,255," + (0.16 - dl * 0.14) + ")"
                                 : "rgba(80,240,190," + (0.19 - dl * 0.16) + ")";
    ctx.lineWidth = 26 - band * 5; ctx.lineCap = "round"; ctx.stroke();
  }
  ctx.restore();
  if (S.hurtT > 0) {   // red edge flash when bitten
    const hg = ctx.createRadialGradient(VW/2, VH/2, Math.min(VW, VH) * 0.34, VW/2, VH/2, Math.max(VW, VH) * 0.72);
    hg.addColorStop(0, "rgba(220,40,30,0)");
    hg.addColorStop(1, "rgba(220,40,30," + (S.hurtT * 0.85) + ")");
    ctx.fillStyle = hg; ctx.fillRect(0, 0, VW, VH);
  }

  /* Snowfall (screen space). */
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  for (const f of snow) {
    ctx.globalAlpha = 0.45 + f.r * 0.18;
    ctx.beginPath(); ctx.arc(f.x * VW, f.y * VH, f.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawHUD();
  drawBossBar();
  drawRegionBanner();
  drawWorldMap();
  if (S.mode === "start") drawStartScreen();
  if (S.mode === "pause") drawPauseScreen();
  if (S.mode === "win") drawWinScreen();
}

/* ---------------- 17. Screenshot staging (?shot=1..4) ----------------
   Stages a perfect still for contest screenshots: correct task, place,
   vehicle, toast and camera, with the HUD fully live. Take the shot
   ~1 second after load. No effect without the query parameter.       */
function stageShot(n) {
  S.shot = n;
  resetCombat(); resetExplore();
  const discoverAll = () => { for (const r of REGIONS) discoveredRegions.add(r.id);
                              for (const L of LANDMARKS) discoveredLandmarks.add(L.id); };
  const takeShards = k => { SHARDS.forEach((s, i) => { if (i < k) s.got = true; }); S.shards = k; };
  if (n === 1) {           // Cover: bright morning wyvern flight over the river, Dragon Egg aboard
    discoverAll(); takeShards(18);
    S.mode = "play"; S.taskIdx = 3; S.dayT = 0.40;
    S.carrying = { icon:"🥚", item:"Dragon Egg", itemCn:"龙蛋", rarity:"legendary" };
    S.gold = 1240; S.xp = 330; S.elapsed = 184; S.hp = 128; S.mp = 64;
    S.kills = 6; S.chestsOpened = 3; S.sideQuest = 1; S.potions = 3;
    SIDE_QUESTS[0].state = 1; SIDE_QUESTS[0].base = 14;
    SIDE_QUESTS[2].state = 1; SIDE_QUESTS[2].base = 2;
    S.flying = true; wyvern.alt = 1; wyvern.angle = -0.32; wyvern.stamina = 12;
    player.x = 820; player.y = 1150; player.face = 1;
    wyvern.x = player.x; wyvern.y = player.y;
    mount.x = 1760; mount.y = 560; mount.occupied = false;
    cam.x = 920; cam.y = 1070;
    burst(player.x, player.y - 130, "#ffc93f", 34, 150, 1.1, 4.2);
    burst(player.x - 90, player.y - 70, "#aee6ff", 20, 120, 1.0, 3.8);
    addFloater(player.x + 40, player.y - 215, "[LEGENDARY] Dragon Egg 龙蛋", "#ff9d1c", 22);
    showToast("🐲 Flying the wyvern over the Aether River — 7 regions await! 骑飞龙越过以太河，7大区域等你探索！", 60);
  } else if (n === 2) {    // Boss: Magma Wyrm phase 2 in the Ember Shrine volcano
    discoverAll(); takeShards(27);
    S.mode = "play"; S.taskIdx = 2; S.carrying = null; S.dayT = 0.63;
    S.gold = 1890; S.xp = 720; S.elapsed = 486; S.hp = 96; S.mp = 38;
    S.kills = 14; S.chestsOpened = 6; S.sideQuest = 2; S.potions = 3;
    SIDE_QUESTS[3].state = 1; SIDE_QUESTS[2].state = 2;
    S.swingT = 0.2; S.swingDir = 1; S.novaCd = 3.4;
    player.x = 4080; player.y = 2260; player.face = 1; player.moving = true; player.walk = 2.4;
    mount.x = 3900; mount.y = 2380; mount.angle = -0.5; mount.occupied = false;
    wyvern.x = 3720; wyvern.y = 2280; wyvern.angle = 0.4;
    cam.x = 4260; cam.y = 2210;
    boss.x = 4330; boss.y = 2230; boss.hp = 512; boss.phase = 2;
    boss.aggro = true; boss.announced = true; boss.face = -1;
    telegraphs.push({ x: player.x + 30, y: player.y + 66, r: 128, t: 0.55, maxT: 1.15 });
    telegraphs.push({ x: player.x - 190, y: player.y - 120, r: 128, t: 0.85, maxT: 1.15 });
    projectiles.push({ x: 4210, y: 2136, vx: -300, vy: 90, life: 2 });
    projectiles.push({ x: 4140, y: 2080, vx: -290, vy: 150, life: 2 });
    const place = (type, x, y, hpFrac) => {
      const e = enemies.find(en => en.type === type && !en.staged);
      e.staged = true; e.x = x; e.y = y; e.hp = Math.round(e.maxHp * hpFrac);
      e.aggro = true; e.face = x > player.x ? -1 : 1;
      return e;
    };
    place("imp", 4200, 2320, 0.6); place("imp", 3980, 2000, 0.8);
    for (const e of enemies) delete e.staged;
    addRing(player.x, player.y - 18, 205, "rgba(127,212,232,0.95)");
    rings[rings.length - 1].r = 168;
    burst(player.x, player.y - 34, "#aee6ff", 44, 250, 0.8, 4.2);
    burst(boss.x - 80, boss.y - 90, "#ffd166", 22, 190, 0.8, 4.4);
    addFloater(boss.x - 150, boss.y - 150, "CRIT -47", "#ffd166", 27);
    addFloater(player.x - 30, player.y - 132, "❄ Frost Nova 冰霜新星", "#aee6ff", 21);
    S.banner = { text: "🌋 Ember Shrine · 余烬神龛火山", until: S.t + 60 };
    showToast("🐲 Magma Wyrm Phase 2 — dodge the red eruption circles! 熔火巨龙二阶段，躲开红圈！", 60);
  } else if (n === 3) {    // World map: 7 regions, exploration %, fast travel
    discoverAll(); takeShards(27);
    S.mode = "play"; S.taskIdx = 3; S.dayT = 0.46; S.mapOpen = true;
    S.carrying = { icon:"🥚", item:"Dragon Egg", itemCn:"龙蛋", rarity:"legendary" };
    S.gold = 1890; S.xp = 720; S.elapsed = 486; S.hp = 118; S.mp = 52;
    S.kills = 14; S.chestsOpened = 6; S.sideQuest = 2; S.potions = 3;
    SIDE_QUESTS[0].state = 2; SIDE_QUESTS[2].state = 1; SIDE_QUESTS[3].state = 1;
    player.x = 2420; player.y = 3020; player.face = 1;
    mount.x = 2560; mount.y = 3060; mount.occupied = false;
    cam.x = 2420; cam.y = 3020;
  } else if (n === 4) {    // Quest complete at night, Winterfest Market behind
    discoverAll(); takeShards(36);
    S.mode = "win"; S.taskIdx = TASKS.length; S.dayT = 0.93;
    S.gold = 3240; S.xp = 1240; S.elapsed = 612;
    S.hp = 128; S.mp = 64; S.kills = 23; S.chestsOpened = 8; S.sideQuest = 2;
    S.bossKilled = true; boss.dead = true;
    SIDE_QUESTS.forEach(q => q.state = 2);
    player.x = 1600; player.y = 1964; cam.x = 1600; cam.y = 1920;
  }
  if (S.mode === "play") {
    const op = objectivePoint();
    S.route = findRoute(player.x, player.y, op.x, op.y);
  }
}

/* ---------------- 18. Boot + main loop ---------------- */
(function boot() {
  const m = /[?&]shot=([1-4])/.exec(window.location.search);
  if (m) stageShot(parseInt(m[1], 10));
  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
