/* DRAGONPOST — src/engine.js
   Engine: generated audio, keyboard/mouse input, game flow, collision, per-frame update. */
"use strict";

/* ---------------- 7. Audio: gentle generated bleeps ---------------- */
let AC = null;
function audio() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } return AC; }
function beep(freq, dur, delay, type, vol) {
  if (S.muted) return; const ac = audio(); if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + (delay || 0);
  o.type = type || "sine"; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol || 0.08, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + dur + 0.05);
}
const sfx = {
  pickup()  { beep(660, .14, 0); beep(880, .18, .1); },
  deliver() { beep(523, .16, 0); beep(659, .16, .12); beep(784, .3, .24); },
  coin()    { beep(1320, .1, 0, "triangle", .06); beep(1760, .22, .07, "triangle", .06); },
  door()    { beep(392, .12, 0, "triangle"); beep(330, .16, .1, "triangle"); },
  levelup() { [659,784,1047,1319].forEach((f,i)=>beep(f,.3,i*.13,"triangle",.1)); },
  win()     { [523,659,784,1047,784,1047].forEach((f,i)=>beep(f,.34,i*.16,"triangle",.09)); },
  click()   { beep(740, .07, 0, "triangle", .05); },
  slash()   { beep(1180, .09, 0, "sawtooth", .035); beep(760, .12, .03, "sawtooth", .03); },
  hit()     { beep(210, .1, 0, "square", .055); },
  hurt()    { beep(160, .16, 0, "square", .07); beep(120, .2, .07, "square", .06); },
  nova()    { [1568,1245,1047,1568].forEach((f,i)=>beep(f,.24,i*.06,"sine",.07)); },
  chest()   { [784,988,1175,1568].forEach((f,i)=>beep(f,.26,i*.09,"triangle",.09)); },
};

/* ---------------- 8. Input ---------------- */
window.addEventListener("keydown", e => {
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (["arrowup","arrowdown","arrowleft","arrowright"," ","tab"].includes(k)) e.preventDefault();
  if (k === "tab" && S.mode === "play") { S.mapOpen = !S.mapOpen; sfx.click(); return; }
  if (k === "escape" && S.mapOpen) { S.mapOpen = false; return; }
  if (k === "q" && S.mode === "play" && !S.mapOpen) toggleFlight();
  if (k === "t" && S.mode === "play") { S.dayT = (S.dayT + 0.125) % 1;
    showToast(phaseName() + " " + String(Math.floor(S.dayT * 24)).padStart(2, "0") + ":00", 1.8); }
  if (k === " " && S.mode === "play") dash();
  if (k === "m") { S.muted = !S.muted; showToast(S.muted ? "🔇 Sound off 静音" : "🔊 Sound on 声音开", 1.6); }
  if ((k === "p" || k === "escape") && (S.mode === "play" || S.mode === "pause"))
    S.mode = S.mode === "play" ? "pause" : "play";
  if (k === "e" && S.mode === "play") toggleMount();
  if ((k === "j" || k === "f") && S.mode === "play") attack();
  if ((k === "k" || k === "g") && S.mode === "play") frostNova();
  if ((k === "h" || k === "3") && S.mode === "play") usePotion();
  if ((k === "enter" || k === " ") && S.mode === "start") startGame();
  if ((k === "enter" || k === "r") && S.mode === "win") restart();
});
window.addEventListener("keyup", e => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener("mousemove", e => { mouse = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener("click", e => {
  const mx = e.clientX, my = e.clientY;
  // Mute button (top-right corner).
  if (mx > VW - 58 && my < 58) { S.muted = !S.muted; sfx.click(); return; }
  if (S.mode === "start") { if (hitStartBtn(mx, my)) startGame(); return; }
  if (S.mode === "win")   { if (hitRestartBtn(mx, my)) restart(); return; }
  if (S.mode === "pause") { S.mode = "play"; return; }
  if (S.mapOpen) { mapClick(mx, my); return; }
  // Click-to-move: walk (or steer) toward the clicked world point.
  if (S.mode === "play" && !mount.occupied)
    player.clickTarget = { x: mx + cam.x - VW / 2, y: my + cam.y - VH / 2 };
});
function startBtnRect()   { return { x: VW/2 - 150, y: VH/2 + 118, w: 300, h: 62 }; }
function restartBtnRect() { return { x: VW/2 - 150, y: VH/2 + 242, w: 300, h: 58 }; }
function hitStartBtn(x, y)   { const r = startBtnRect();   return x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h; }
function hitRestartBtn(x, y) { const r = restartBtnRect(); return x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h; }

/* ---------------- 9. Game flow ---------------- */
function startGame() {
  audio(); sfx.click();
  S.mode = "play";
  showToast("⚔️ Winterfest Eve! Tab world map, Q fly wyvern, J attack. 冬幕夜：Tab地图 Q飞行 J攻击，探索7大区域！", 5.5);
}
function restart() {
  S.taskIdx = 0; S.gold = 0; S.xp = 0; S.elapsed = 0; S.carrying = null; S.progress = 0;
  S.hp = S.maxHp; S.mp = S.maxMp; S.potions = 3; S.kills = 0; S.chestsOpened = 0;
  S.sideQuest = 0; S.atkCd = 0; S.novaCd = 0; S.hurtT = 0; player.kx = 0; player.ky = 0;
  resetCombat(); resetExplore();
  player.x = 1600; player.y = 560; player.clickTarget = null;
  mount.x = 1760; mount.y = 560; mount.angle = -Math.PI / 2; mount.speed = 0; mount.occupied = false;
  cam.x = player.x; cam.y = player.y;
  S.mode = "play"; sfx.click();
  showToast("⚔️ A new Winterfest Eve adventure begins! 新的冒险开始啦！", 4);
}
function toggleMount() {
  if (mount.occupied) {
    mount.occupied = false;
    player.x = mount.x + Math.cos(mount.angle + Math.PI / 2) * 48;
    player.y = mount.y + Math.sin(mount.angle + Math.PI / 2) * 48;
    sfx.door(); showToast("🚶 On foot 步行", 1.4);
  } else if (dist(player.x, player.y, mount.x, mount.y) < 84) {
    mount.occupied = true; player.clickTarget = null;
    sfx.door(); showToast("🐴 Riding Swiftwind! W/S ride, A/D steer, E dismount. 骑上疾风坐骑！", 3.2);
  }
}
function completeTask() {
  const task = curTask();
  const lvBefore = heroLevel();
  if (task.kind === "pickup") {
    S.carrying = { icon: task.icon, item: task.item, itemCn: task.itemCn, rarity: task.rarity };
    sfx.pickup();
  }
  if (task.kind === "deliver") { S.carrying = null; sfx.deliver(); sfx.coin(); }
  if (task.kind === "home") sfx.deliver();
  S.gold += task.gold; S.xp += task.xp;
  let msg = task.say + "  (+" + task.xp + " XP)";
  if (heroLevel() > lvBefore) { msg += "  ⭐ LEVEL UP! Lv." + heroLevel() + " 升级啦！"; levelUpFx(); }
  showToast(msg, 5.5);
  S.progress = 0;
  S.taskIdx++;
  if (S.taskIdx >= TASKS.length) { S.mode = "win"; sfx.win(); }
  S.routeTimer = 0; // force route recompute
}

/* ---------------- 10. Collision ----------------
   Circle vs building AABBs, tree circles, river band (bridges exempt),
   and the world edge. Axis-separated resolution lets you slide along
   walls instead of sticking to them.                                  */
function blocked(x, y, r) {
  if (x < r + 24 || y < r + 24 || x > WORLD_W - r - 24 || y > WORLD_H - r - 24) return true;
  if (y > RIVER_Y0 + r * 0.4 && y < RIVER_Y1 - r * 0.4) {
    const onBridge = BRIDGE_X.some(bx => Math.abs(x - bx) < ROAD_W / 2 - 6);
    if (!onBridge) return true;
  }
  for (const c of colliders)
    if (x > c.x0 - r && x < c.x1 + r && y > c.y0 - r && y < c.y1 + r) return true;
  for (const tr of trees)
    if (dist(x, y, tr.x, tr.y) < r + tr.r * 0.42) return true;
  return false;
}
function moveEntity(e, dx, dy, r) {
  if (!blocked(e.x + dx, e.y, r)) e.x += dx;
  if (!blocked(e.x, e.y + dy, r)) e.y += dy;
}

/* ---------------- 11. Update ---------------- */
function update(dt) {
  S.t += dt;
  // Snow always falls, even on menu screens.
  for (const f of snow) {
    f.y += f.s * dt / Math.max(VH, 1); f.x += Math.sin(S.t * 1.4 + f.ph) * 0.00035;
    if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
  }
  // NPCs stroll along their street, turning at the town edge.
  for (const n of npcs) {
    n.walk += dt * 7;
    if (n.horiz) { n.x += n.dir * n.speed * dt; if (n.x < 140 || n.x > WORLD_W - 140) n.dir *= -1; }
    else         { n.y += n.dir * n.speed * dt; if (n.y < 140 || n.y > WORLD_H - 140) n.dir *= -1; }
  }
  if (S.mode !== "play") { // menu camera slowly pans around the guild plaza
    if (S.mode === "start" && !S.shot) {
      cam.x = 1600 + Math.sin(S.t * 0.07) * 260;
      cam.y = 620 + Math.cos(S.t * 0.05) * 90;
    }
    return;
  }
  if (S.shot) return; // screenshot staging: hold the staged pose, world still animates
  if (S.mapOpen) return; // world map open: world pauses, map stays live
  S.elapsed += dt;

  /* --- movement: flying wyvern / riding Swiftwind / on foot --- */
  if (S.flying) { /* updateExplore moves the hero */ }
  else if (mount.occupied) {
    const fwd = (keys["w"] || keys["arrowup"]) ? 1 : 0;
    const back = (keys["s"] || keys["arrowdown"]) ? 1 : 0;
    const left = (keys["a"] || keys["arrowleft"]) ? 1 : 0;
    const right = (keys["d"] || keys["arrowright"]) ? 1 : 0;
    const boost = (keys["shift"]) ? 1.45 : 1;
    mount.speed += (fwd * 340 * boost - back * 190 - mount.speed * 1.6) * dt;
    mount.speed = clamp(mount.speed, -170, 470);
    const steer = (right - left) * clamp(Math.abs(mount.speed) / 190, 0, 1) * Math.sign(mount.speed || 1);
    mount.angle += steer * 2.5 * dt;
    moveEntity(mount, Math.cos(mount.angle) * mount.speed * dt,
                       Math.sin(mount.angle) * mount.speed * dt, 24);
    player.x = mount.x; player.y = mount.y;
    player.moving = Math.abs(mount.speed) > 12;
    player.face = Math.cos(mount.angle) >= 0 ? 1 : -1;
  } else {
    let dx = 0, dy = 0;
    if (keys["a"] || keys["arrowleft"]) dx -= 1;
    if (keys["d"] || keys["arrowright"]) dx += 1;
    if (keys["w"] || keys["arrowup"]) dy -= 1;
    if (keys["s"] || keys["arrowdown"]) dy += 1;
    if (dx || dy) player.clickTarget = null;
    else if (player.clickTarget) {
      const d = dist(player.x, player.y, player.clickTarget.x, player.clickTarget.y);
      if (d < 14) player.clickTarget = null;
      else { dx = (player.clickTarget.x - player.x) / d; dy = (player.clickTarget.y - player.y) / d; }
    }
    const len = Math.hypot(dx, dy);
    player.moving = len > 0;
    if (player.moving) {
      const sp = (keys["shift"] ? 315 : 198);
      moveEntity(player, dx / len * sp * dt, dy / len * sp * dt, 15);
      if (dx) player.face = dx > 0 ? 1 : -1;
      player.walk += dt * (keys["shift"] ? 13 : 9.5);
    }
  }

  /* --- combat, monsters, chests, side quest, particles --- */
  updateCombat(dt);
  updateExplore(dt);

  /* --- objective ring: stand in it to pick up / deliver / arrive --- */
  const op = objectivePoint();
  const dObj = dist(player.x, player.y, op.x, op.y);
  if (dObj < 74 && !S.flying) {
    S.progress += dt / 0.85;
    if (S.progress >= 1) completeTask();
  } else S.progress = Math.max(0, S.progress - dt * 1.6);

  /* --- route refresh (throttled) --- */
  S.routeTimer -= dt;
  if (S.routeTimer <= 0 && S.mode === "play") {
    S.route = findRoute(player.x, player.y, op.x, op.y);
    S.routeTimer = 0.6;
  }

  /* --- smooth camera with look-ahead, clamped to the world --- */
  const lookX = mount.occupied ? Math.cos(mount.angle) * 90 : 0;
  const lookY = mount.occupied ? Math.sin(mount.angle) * 60 : 0;
  cam.x = lerp(cam.x, player.x + lookX, 1 - Math.pow(0.0015, dt));
  cam.y = lerp(cam.y, player.y + lookY, 1 - Math.pow(0.0015, dt));
  cam.x = clamp(cam.x, Math.min(VW / 2, WORLD_W / 2), Math.max(WORLD_W - VW / 2, WORLD_W / 2));
  cam.y = clamp(cam.y, Math.min(VH / 2, WORLD_H / 2), Math.max(WORLD_H - VH / 2, WORLD_H / 2));
}
