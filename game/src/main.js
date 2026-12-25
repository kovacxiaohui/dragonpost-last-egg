/* DRAGONPOST — src/main.js
   Main: frame composition (depth-sorted entities, quest markers), screenshot staging, boot loop. */
"use strict";

/* ---------------- 16. Main render ---------------- */
function render() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const ox = cam.x - VW / 2, oy = cam.y - VH / 2;
  drawGround(ox, oy);
  drawForestFloor(ox, oy);
  drawRiver(ox, oy);
  drawRoads(ox, oy);
  drawRoute(ox, oy);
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
  if (!mount.occupied) ents.push({ y: player.y, fn: () => drawPerson(player.x - ox, player.y - oy, {
    coat:"#1f6f8e", cloak:"#274b73", scarf:"#ffd166", hood:true, sword:true,
    face: player.face, walk: player.walk, moving: player.moving,
    carry: S.carrying ? S.carrying.icon : null,
    name:"Kael Lv." + heroLevel(), scale:1.08 }) });
  ents.sort((a, b) => a.y - b.y);
  for (const e of ents) e.fn();

  drawEggAura(ox, oy);
  drawSwing(ox, oy);
  drawFx(ox, oy);
  drawLampGlow(ox, oy);

  /* Dusk vignette: deep blue edges, warm center. */
  const vg = ctx.createRadialGradient(VW/2, VH/2, Math.min(VW, VH) * 0.40, VW/2, VH/2, Math.max(VW, VH) * 0.80);
  vg.addColorStop(0, "rgba(26,30,74,0)"); vg.addColorStop(1, "rgba(16,20,56,0.58)");
  ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH);
  ctx.fillStyle = "rgba(46,52,118,0.16)"; ctx.fillRect(0, 0, VW, VH);
  /* Aurora ribbons shimmering over the dusk town. */
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  for (let band = 0; band < 3; band++) {
    ctx.beginPath();
    for (let x = 0; x <= VW; x += 32) {
      const y = 26 + band * 30 + Math.sin(x * 0.004 + S.t * 0.35 + band * 1.7) * 22;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.strokeStyle = band === 1 ? "rgba(180,92,255,0.10)" : "rgba(80,240,190,0.12)";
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
  resetCombat();
  if (n === 1) {           // Cover: dusk ride across the west bridge, glowing Dragon Egg aboard
    S.mode = "play"; S.taskIdx = 3;
    S.carrying = { icon:"🥚", item:"Dragon Egg", itemCn:"龙蛋", rarity:"legendary" };
    S.gold = 640; S.xp = 330; S.elapsed = 184; S.hp = 112; S.mp = 52;
    S.kills = 3; S.chestsOpened = 1; S.sideQuest = 1; S.potions = 3;
    mount.occupied = true; mount.x = 560; mount.y = 1180; mount.angle = Math.PI / 2 - 0.38; mount.speed = 330;
    player.x = mount.x; player.y = mount.y; cam.x = 650; cam.y = 1150;
    burst(player.x, player.y - 50, "#ffc93f", 34, 150, 1.1, 4.2);
    burst(player.x - 70, player.y - 20, "#b45cff", 18, 110, 1.0, 3.8);
    addFloater(player.x + 60, player.y - 130, "[LEGENDARY] Dragon Egg 龙蛋", "#ff9d1c", 21);
    showToast("🥚 The Dragon Egg is hatching soon — ride, Kael! 龙蛋快孵化了，骑快点！", 60);
  } else if (n === 2) {    // Combat: Frost Nova vs the Whisperwood monsters
    S.mode = "play"; S.taskIdx = 2; S.carrying = null;
    S.gold = 890; S.xp = 470; S.elapsed = 318; S.hp = 94; S.mp = 34;
    S.kills = 4; S.chestsOpened = 2; S.sideQuest = 1; S.potions = 2;
    S.swingT = 0.2; S.swingDir = 1; S.novaCd = 4.2;
    player.x = 2745; player.y = 745; player.face = 1; player.moving = true; player.walk = 2.4;
    mount.x = 2560; mount.y = 880; mount.angle = -0.5; mount.occupied = false;
    cam.x = 2765; cam.y = 720;
    // Stage the pack around the hero: slime + goblin in the nova, wolf
    // lunging in, the elite Frost Golem looming by its epic chest.
    const place = (type, x, y, hpFrac) => {
      const e = enemies.find(en => en.type === type && !en.staged);
      e.staged = true; e.x = x; e.y = y; e.hp = Math.round(e.maxHp * hpFrac);
      e.aggro = true; e.face = x > player.x ? -1 : 1; e.hurtT = 0;
      if (type !== "golem") e.slowT = 2;
      return e;
    };
    place("slime", 2862, 712, 0.42); place("goblin", 2850, 800, 0.58);
    place("wolf", 2635, 668, 0.8);   place("skeleton", 2648, 828, 0.66);
    place("golem", 2975, 845, 0.86);
    for (const e of enemies) delete e.staged;
    addRing(player.x, player.y - 18, 205, "rgba(127,212,232,0.95)");
    rings[0].r = 168;
    burst(player.x, player.y - 34, "#aee6ff", 44, 250, 0.8, 4.2);
    burst(2862, 686, "#ffd166", 16, 170, 0.7, 4);
    addFloater(2862, 640, "CRIT -41", "#ffd166", 26);
    addFloater(2850, 728, "-33", "#ffffff", 21);
    addFloater(2648, 756, "-29", "#ffffff", 20);
    addFloater(player.x - 40, player.y - 128, "❄ Frost Nova 冰霜新星", "#aee6ff", 21);
    showToast("🌲 Rowan's quest 隐士任务：4 / 5 monsters — one more! 还差一只！", 60);
  } else if (n === 3) {    // Night town: delivering the Runed Blade at Winterfest Market
    S.mode = "play"; S.taskIdx = 5;
    S.carrying = { icon:"⚔️", item:"Runed Blade", itemCn:"符文之剑", rarity:"epic" };
    S.gold = 1420; S.xp = 640; S.elapsed = 402; S.hp = 121; S.mp = 58;
    S.kills = 7; S.chestsOpened = 3; S.sideQuest = 2; S.potions = 3;
    player.x = 1536; player.y = 1964; player.face = 1; player.moving = true; player.walk = 2.2;
    mount.x = 1880; mount.y = 1960; mount.angle = 0.2; mount.occupied = false;
    cam.x = 1600; cam.y = 1904;
    burst(player.x + 30, player.y - 60, "#b45cff", 22, 130, 1.0, 4);
    addFloater(player.x + 90, player.y - 140, "[EPIC] Runed Blade 符文之剑", "#b45cff", 20);
    showToast("⚔️ Champion Sera awaits her Runed Blade 竞技冠军塞拉等着符文之剑", 60);
  } else if (n === 4) {    // Quest complete / level-up screen at the Guild
    S.mode = "win"; S.taskIdx = TASKS.length; S.gold = 2140; S.xp = 860; S.elapsed = 512;
    S.hp = 128; S.mp = 64; S.kills = 11; S.chestsOpened = 5; S.sideQuest = 2;
    player.x = 1600; player.y = 500; cam.x = 1600; cam.y = 560;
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
