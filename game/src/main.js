/* DRAGONPOST — src/main.js
   Main: frame composition (depth-sorted entities, quest markers), screenshot staging, boot loop. */
"use strict";

/* ---------------- 16. Main render ---------------- */
function render() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const ox = cam.x - VW / 2, oy = cam.y - VH / 2;
  drawGround(ox, oy);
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

  drawLampGlow(ox, oy);

  /* Dusk vignette: deep blue edges, warm center. */
  const vg = ctx.createRadialGradient(VW/2, VH/2, Math.min(VW, VH) * 0.42, VW/2, VH/2, Math.max(VW, VH) * 0.78);
  vg.addColorStop(0, "rgba(30,36,80,0)"); vg.addColorStop(1, "rgba(24,28,66,0.42)");
  ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH);
  ctx.fillStyle = "rgba(58,64,130,0.10)"; ctx.fillRect(0, 0, VW, VH);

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
  if (n === 1) {           // Cover: riding Swiftwind across the west bridge, Dragon Egg aboard
    S.mode = "play"; S.taskIdx = 3;
    S.carrying = { icon:"🥚", item:"Dragon Egg", itemCn:"龙蛋", rarity:"legendary" };
    S.gold = 250; S.xp = 190; S.elapsed = 184;
    mount.occupied = true; mount.x = 560; mount.y = 1180; mount.angle = Math.PI / 2 - 0.38; mount.speed = 300;
    player.x = mount.x; player.y = mount.y; cam.x = 620; cam.y = 1160;
    showToast("🥚 The Dragon Egg is hatching soon — ride, Kael! 龙蛋快孵化了，骑快点！", 60);
  } else if (n === 2) {    // Guild plaza: accepting quests from Guildmaster Elara
    S.mode = "play"; S.taskIdx = 0; S.carrying = null; S.gold = 0; S.xp = 0; S.elapsed = 12;
    player.x = 1576; player.y = 540; player.face = 1; player.moving = true; player.walk = 2.0;
    mount.x = 1820; mount.y = 600; mount.angle = -0.6; mount.occupied = false;
    cam.x = 1600; cam.y = 500;
    showToast("Elara 艾拉拉：凯尔，三件急任务等着你！Kael, three urgent quests await!", 60);
  } else if (n === 3) {    // Delivering the Runed Blade at the Winterfest Market
    S.mode = "play"; S.taskIdx = 5;
    S.carrying = { icon:"⚔️", item:"Runed Blade", itemCn:"符文之剑", rarity:"epic" };
    S.gold = 750; S.xp = 440; S.elapsed = 402;
    player.x = 1536; player.y = 1964; player.face = 1; player.moving = true; player.walk = 2.2;
    mount.x = 1880; mount.y = 1960; mount.angle = 0.2; mount.occupied = false;
    cam.x = 1600; cam.y = 1904;
    showToast("⚔️ Champion Sera awaits her Runed Blade 竞技冠军塞拉等着符文之剑", 60);
  } else if (n === 4) {    // Quest complete / level-up screen at the Guild
    S.mode = "win"; S.taskIdx = TASKS.length; S.gold = 1300; S.xp = 700; S.elapsed = 512;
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
