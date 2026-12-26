/* DRAGONPOST — src/hud.js
   HUD: hero frame (HP/MP/XP), quest tracker, item hotbar, minimap, edge arrow, start/pause/win screens. */
"use strict";

/* ---------------- 14. HUD ---------------- */
function panel(x, y, w, h, r) {
  ctx.fillStyle = "rgba(20,26,52,0.78)"; rr2(x, y, w, h, r || 16); ctx.fill();
  ctx.strokeStyle = "rgba(255,217,138,0.4)"; ctx.lineWidth = 1.6; ctx.stroke();
}
function drawHUD() {
  if (S.mode === "start" || S.mode === "win") return; // overlays have their own panels
  const task = curTask(), L = lm(task.at), op = objectivePoint();
  const dObj = Math.round(dist(player.x, player.y, op.x, op.y) / 10);
  const lv = heroLevel();

  /* Hero frame (top-left): portrait, name, level, HP / MP / XP bars. */
  panel(18, 18, 336, 106, 18);
  const pg = ctx.createRadialGradient(58, 58, 6, 64, 64, 38);
  pg.addColorStop(0, "#7a5fd0"); pg.addColorStop(1, "#3d2a6e");
  ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(64, 64, 36, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 3; ctx.stroke();
  text("⚔️", 64, 66, 34, "#fff", "center", 400);
  text(S.shot ? "Kael" : "Kael 凯尔", 114, 40, 21, "#ffffff", "left", 800);
  text("Lv." + lv + " Adventurer", 336, 40, 15, "#ffd98a", "right", 700);
  const bar = (x, y, w, h, frac, c0, c1, label) => {
    ctx.fillStyle = "rgba(10,14,34,0.85)"; rr2(x, y, w, h, h / 2); ctx.fill();
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, c0); g.addColorStop(1, c1);
    ctx.fillStyle = g; rr2(x + 1.5, y + 1.5, Math.max(6, (w - 3) * frac), h - 3, (h - 3) / 2); ctx.fill();
    text(label, x + w / 2, y + h / 2 + 0.5, 11.5, "#ffffff", "center", 800);
  };
  bar(114, 52, 222, 15, clamp(S.hp / S.maxHp, 0, 1), "#c0392b", "#ff7a5c",
      "HP " + Math.ceil(S.hp) + " / " + S.maxHp);
  bar(114, 71, 222, 12, clamp(S.mp / S.maxMp, 0, 1), "#2456c8", "#4db2ff",
      "MP " + Math.floor(S.mp) + " / " + S.maxMp);
  if (S.hurtT > 0) { ctx.strokeStyle = "rgba(255,80,60," + (S.hurtT * 1.8) + ")";
    ctx.lineWidth = 3.4; rr2(18, 18, 336, 106, 18); ctx.stroke(); }
  bar(114, 87, 222, 13, (S.xp % 250) / 250, "#7a3fd0", "#c98aff", "XP " + S.xp);
  /* Exploration strip (v3): shards, exploration %, clock. */
  panel(18, 134, 336, 42, 14);
  text("⭐ " + S.shards + "/" + SHARDS.length + "   🧭 " + explorationPct() + "%   " +
       phaseName() + " " + String(Math.floor(S.dayT * 24)).padStart(2, "0") + ":00",
       36, 156, 16.5, "#ffe9b0", "left", 800);

  /* Quest tracker (right, under the minimap). */
  const qx = VW - 322, qy = 306;
  panel(qx, qy, 304, 166, 18);
  text(S.shot ? "⚔ MAIN QUEST" : "⚔ MAIN QUEST 主线任务", qx + 18, qy + 26, 16, "#ffd166", "left", 800);
  text(task.quest, qx + 18, qy + 54, 20, "#ffffff", "left", 800);
  text(task.icon + " " + task.en, qx + 18, qy + 82, 13.5, "#cfe0f5", "left", 600);
  text(S.shot ? "7 regions · 15 landmarks · 48 shards" : task.cn, qx + 18, qy + 103, 14, "#9fd8ff", "left", 600);
  text("📍 " + dObj + " m · " + L.en, qx + 18, qy + 125, 14, "#ffe9b0", "left", 700);
  text((S.shot ? "Reward 🪙" : "Reward 奖励 🪙") + task.gold + " · " + task.xp + " XP", qx + 18, qy + 147, 13.5, "#ffd166", "left", 700);
  for (let i = 0; i < TASKS.length; i++) {
    ctx.fillStyle = i < S.taskIdx ? "#6ee7a0" : i === S.taskIdx ? "#ffc93f" : "rgba(255,255,255,0.3)";
    ctx.beginPath(); ctx.arc(qx + 286 - (TASKS.length - 1 - i) * 14, qy + 147, 4.6, 0, 6.29); ctx.fill();
  }

  if (!S.shot) drawSideQuestPanel(qx, qy + 178);   // v3: all 5 side quests

  /* Gold + bag (bottom-left). */
  panel(18, VH - 84, 272, 66, 16);
  text("🪙 " + S.gold + " gold", 40, VH - 58, 25, "#ffd166", "left", 800);
  text(S.carrying ? "🎒 " + S.carrying.item + (S.shot ? "" : " " + S.carrying.itemCn) : "🎒 Bag empty 背包空",
       40, VH - 31, 14.5, S.carrying ? RARITY[S.carrying.rarity] : "#cfe0f5", "left", 700);

  /* Item hotbar (bottom-center) with rarity-colored slots. */
  const HOTBAR = [["🗡️","uncommon","J"],["🔮","epic","K"],["🧪","rare","H"],
                  ["🛡️","common",""],["📜","epic",""],["🏹","rare",""],["🪓","uncommon",""]];
  const slot = 54, gap = 6, hw = (HOTBAR.length + 1) * slot + HOTBAR.length * gap;
  const hx = VW / 2 - hw / 2, hy = VH - 78;
  HOTBAR.forEach(([icon, rar, key], i) => {
    const x = hx + i * (slot + gap);
    ctx.fillStyle = "rgba(16,20,44,0.82)"; rr2(x, hy, slot, slot, 10); ctx.fill();
    ctx.strokeStyle = RARITY[rar]; ctx.lineWidth = 2.6; ctx.stroke();
    text(icon, x + slot / 2, hy + slot / 2 + 1, 29, "#fff", "center", 400);
    text(key || String(i + 1), x + 11, hy + 11, 12, key ? "#ffd166" : "rgba(255,255,255,0.75)", "center", 800);
    if (key === "K" && S.novaCd > 0) {           // Frost Nova cooldown sweep
      ctx.fillStyle = "rgba(8,12,30,0.72)";
      rr2(x + 2, hy + 2, slot - 4, (slot - 4) * (S.novaCd / 6), 8); ctx.fill();
      text(S.novaCd.toFixed(1), x + slot / 2, hy + slot / 2 + 1, 17, "#aee6ff", "center", 900);
    }
    if (key === "H") text("×" + S.potions, x + slot - 13, hy + slot - 11, 14, "#ffffff", "center", 900);
    if (key === "J" && S.atkCd > 0) {
      ctx.fillStyle = "rgba(8,12,30,0.55)";
      rr2(x + 2, hy + 2, slot - 4, (slot - 4) * (S.atkCd / 0.38), 8); ctx.fill();
    }
  });
  { // Quest-item slot: pulses with the carried item's rarity color.
    const x = hx + HOTBAR.length * (slot + gap);
    ctx.fillStyle = "rgba(16,20,44,0.88)"; rr2(x, hy, slot, slot, 10); ctx.fill();
    ctx.strokeStyle = S.carrying ? RARITY[S.carrying.rarity] : "rgba(255,255,255,0.35)";
    ctx.lineWidth = S.carrying ? 3.4 + Math.sin(S.t * 5) * 1.1 : 2; ctx.stroke();
    text(S.carrying ? S.carrying.icon : "🎒", x + slot / 2, hy + slot / 2 + 1, 29, "#fff", "center", 400);
    text("Q", x + 10, hy + 11, 11, "#ffd166", "center", 800);
    if (S.carrying) {
      const lbl = "[" + S.carrying.rarity.toUpperCase() + "] " + S.carrying.item +
                  (S.shot ? "" : " · " + RARITY_CN[S.carrying.rarity] + S.carrying.itemCn);
      ctx.font = "800 16px 'Segoe UI', system-ui, 'Microsoft YaHei', sans-serif";
      const lw = ctx.measureText(lbl).width + 36;
      ctx.fillStyle = "rgba(16,20,44,0.85)"; rr2(VW / 2 - lw / 2, hy - 38, lw, 32, 16); ctx.fill();
      ctx.strokeStyle = RARITY[S.carrying.rarity]; ctx.lineWidth = 2; ctx.stroke();
      text(lbl, VW / 2, hy - 21, 16, RARITY[S.carrying.rarity], "center", 800);
    }
  }

  /* Timer + controls hint (bottom-right). */
  panel(VW - 318, VH - 84, 300, 66, 16);
  text("⏱ " + fmtTime(S.elapsed), VW - 296, VH - 58, 24, "#ffffff", "left", 800);
  text(S.flying ? "WASD fly · Q land · Shift boost" :
       mount.occupied ? "W/S ride · A/D steer · E dismount" :
       "WASD · J atk · K nova · Tab map · Q wyvern",
       VW - 296, VH - 31, 14.5, "#cfe0f5", "left", 600);

  /* Mute button (top-right corner, clickable). */
  panel(VW - 58, 18, 42, 42, 12);
  text(S.muted ? "🔇" : "🔊", VW - 37, 40, 20, "#fff", "center", 400);

  drawMinimap();
  drawEdgeArrow(op);

  /* Toast: NPC dialogue lines. */
  if (S.toast && S.t < S.toast.until) {
    const fade = clamp((S.toast.until - S.t) / 0.6, 0, 1);
    ctx.globalAlpha = fade;
    ctx.font = "700 19px 'Segoe UI', system-ui, 'Microsoft YaHei', sans-serif";
    const tw = Math.min(ctx.measureText(S.toast.text).width + 52, VW - 80);
    panel(VW / 2 - tw / 2, 196, tw, 52, 26);
    text(S.toast.text, VW / 2, 223, 19, "#fff3d6", "center", 700);
    ctx.globalAlpha = 1;
  }
}

/* Minimap: whole town, river, roads, landmarks, route, player, goal. */
function drawMinimap() {
  const mw = 252, mh = 189, mx = VW - mw - 18, my = 72;
  panel(mx - 8, my - 8, mw + 16, mh + 16, 18);
  const sx = v => mx + (v / WORLD_W) * mw, sy = v => my + (v / WORLD_H) * mh;
  ctx.save(); rr2(mx, my, mw, mh, 12); ctx.clip();
  ctx.fillStyle = "#b9c8e4"; ctx.fillRect(mx, my, mw, mh);
  for (const r of REGIONS.slice(1)) {       // v3 biome regions
    ctx.fillStyle = r.color + "b3";
    ctx.fillRect(sx(r.x0), sy(r.y0), sx(r.x1) - sx(r.x0), sy(r.y1) - sy(r.y0));
    text(r.icon, sx((r.x0 + r.x1) / 2), sy((r.y0 + r.y1) / 2), 14, "#14352a", "center", 400);
  }
  ctx.fillStyle = "#3d7cae"; ctx.fillRect(mx, sy(RIVER_Y0), mw, sy(RIVER_Y1) - sy(RIVER_Y0));
  ctx.strokeStyle = "rgba(74,80,100,0.85)"; ctx.lineWidth = 4;
  for (const ry of H_ROADS) { ctx.beginPath(); ctx.moveTo(mx, sy(ry)); ctx.lineTo(mx + mw, sy(ry)); ctx.stroke(); }
  for (const rx of V_ROADS) {
    if (BRIDGE_X.includes(rx)) { ctx.beginPath(); ctx.moveTo(sx(rx), my); ctx.lineTo(sx(rx), my + mh); ctx.stroke(); }
    else {
      ctx.beginPath(); ctx.moveTo(sx(rx), my); ctx.lineTo(sx(rx), sy(RIVER_Y0)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sx(rx), sy(RIVER_Y1)); ctx.lineTo(sx(rx), my + mh); ctx.stroke();
    }
  }
  // Buildings as soft blocks, landmarks as labeled dots.
  ctx.fillStyle = "rgba(240,244,252,0.75)";
  for (const b of buildings) ctx.fillRect(sx(b.x - b.w/2), sy(b.y - b.h/2), b.w / WORLD_W * mw, b.h / WORLD_H * mh);
  // Dashed route.
  if (S.route.length > 1 && S.mode === "play") {
    ctx.strokeStyle = "#ff9d1c"; ctx.lineWidth = 3; ctx.setLineDash([6, 5]);
    ctx.lineDashOffset = -S.t * 26;
    ctx.beginPath();
    S.route.forEach((p, i) => i ? ctx.lineTo(sx(p.x), sy(p.y)) : ctx.moveTo(sx(p.x), sy(p.y)));
    ctx.stroke(); ctx.setLineDash([]);
  }
  for (const L of LANDMARKS) {
    const isGoal = curTask().at === L.id;
    ctx.fillStyle = isGoal ? "#ffc93f" : "#ffffff";
    ctx.beginPath(); ctx.arc(sx(L.x), sy(L.y), isGoal ? 7 + Math.sin(S.t * 5) * 1.6 : 4.6, 0, 6.29); ctx.fill();
    ctx.strokeStyle = "#2b3350"; ctx.lineWidth = 1.6; ctx.stroke();
    text(L.icon, sx(L.x), sy(L.y) - 11, 13, "#2b3350", "center", 400);
  }
  for (const c of CHESTS) if (!c.opened) text("🎁", sx(c.x), sy(c.y), 11, "#333", "center", 400);
  for (const e of enemies) if (!e.dead) {
    ctx.fillStyle = ENEMY_TYPES[e.type].elite ? "#b45cff" : "#e63946";
    ctx.beginPath(); ctx.arc(sx(e.x), sy(e.y), ENEMY_TYPES[e.type].elite ? 4.6 : 3, 0, 6.29); ctx.fill();
  }
  text("🌲", sx(HERMIT.x), sy(HERMIT.y) - 8, 12, "#333", "center", 400);
  // Steed + hero.
  text("🐴", sx(mount.x), sy(mount.y), 14, "#333", "center", 400);
  ctx.fillStyle = "#e63946"; ctx.beginPath(); ctx.arc(sx(player.x), sy(player.y), 6, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.restore();
  ctx.fillStyle = "rgba(20,26,52,0.82)"; rr2(mx + mw / 2 - 104, my + mh + 12, 208, 27, 13); ctx.fill();
  text(S.shot ? "🗺 Aethervale · Tab map" : "🗺 Aethervale 埃瑟谷 · Tab 地图", mx + mw / 2, my + mh + 26, 14.5, "#ffe9b0", "center", 700);
}

/* Screen-edge arrow pointing at the objective when it is off-screen. */
function drawEdgeArrow(op) {
  if (S.mode !== "play") return;
  const ox = cam.x - VW / 2, oy = cam.y - VH / 2;
  const x = op.x - ox, y = op.y - oy;
  if (x > 70 && x < VW - 70 && y > 130 && y < VH - 110) return; // already visible
  const cx = VW / 2, cy = VH / 2;
  const ang = Math.atan2(y - cy, x - cx);
  const ex = clamp(x, 76, VW - 76), ey = clamp(y, 216, VH - 120);
  ctx.save(); ctx.translate(ex, ey); ctx.rotate(ang);
  ctx.fillStyle = "#ffc93f";
  ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(-12, -17); ctx.lineTo(-4, 0); ctx.lineTo(-12, 17);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#8a5a00"; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.restore();
  const d = Math.round(dist(player.x, player.y, op.x, op.y) / 10);
  text(curTask().icon + " " + d + "m", ex, ey + 34, 16, "#ffe9b0", "center", 800);
}

/* ---------------- 15. Overlay screens ---------------- */
function dimScreen(a) { ctx.fillStyle = "rgba(16,20,44," + a + ")"; ctx.fillRect(0, 0, VW, VH); }
function bigButton(r, label, sub) {
  const hover = mouse.x > r.x && mouse.x < r.x + r.w && mouse.y > r.y && mouse.y < r.y + r.h;
  const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
  g.addColorStop(0, hover ? "#e0493f" : "#c0392b"); g.addColorStop(1, hover ? "#b03024" : "#96281b");
  ctx.fillStyle = g; rr2(r.x, r.y, r.w, r.h, 31); ctx.fill();
  ctx.strokeStyle = "#ffd98a"; ctx.lineWidth = 3; ctx.stroke();
  text(label, r.x + r.w / 2, r.y + r.h / 2 - (sub ? 11 : 0), 25, "#ffffff", "center", 800);
  if (sub) text(sub, r.x + r.w / 2, r.y + r.h / 2 + 17, 15, "#ffe9b0", "center", 600);
}
function drawStartScreen() {
  dimScreen(0.38);
  const cx = VW / 2;
  text("🐉", cx, VH / 2 - 224, 58, "#fff", "center", 400);
  text("DRAGONPOST", cx, VH / 2 - 156, 70, "#ffffff", "center", 900);
  text("The Last Egg of Aethervale · 龙邮：埃瑟谷的最后一枚龙蛋", cx, VH / 2 - 104, 27, "#ffd98a", "center", 800);
  text("Winterfest Eve. 7 regions, 15 landmarks, 48 Star Shards, one dragon boss.",
       cx, VH / 2 - 60, 20, "#e6eefc", "center", 600);
  text("冬幕之夜，三件任务，跨过以太河，拯救埃瑟谷。", cx, VH / 2 - 30, 19, "#cfe0f5", "center", 600);
  // Quest card: the three quests with rarity-colored loot.
  panel(cx - 360, VH / 2 - 2, 720, 106, 18);
  const lines = [["🧪","Healing Potions ×12","rare","Alchemy Tower → Dragonport"],
                 ["🥚","Dragon Egg","legendary","Arcane Tower → Wyvern Roost"],
                 ["⚔️","Runed Blade","epic","Ironforge Smithy → Winterfest Market"]];
  lines.forEach((l, i) => {
    const lx = cx - 330 + i * 232;
    text(l[0], lx + 20, VH / 2 + 26, 32, "#fff", "center", 400);
    text(l[1], lx + 20, VH / 2 + 58, 15.5, RARITY[l[2]], "center", 800);
    text("[" + l[2].toUpperCase() + "] " + l[3], lx + 20, VH / 2 + 82, 12.5, "#9fd8ff", "center", 600);
  });
  bigButton(startBtnRect(), "▶  Begin Adventure 开始冒险", "or press Enter 回车开始");
  text("WASD walk 走路 · Shift run · Space dash 冲刺 · E ride 骑马 · Q fly wyvern 骑飞龙 · Tab world map 世界地图",
       cx, VH / 2 + 222, 17, "#e6eefc", "center", 600);
  text("J attack 攻击 · K Frost Nova 冰霜新星 · H potion 药水 · T time 时间 · 5 side quests 支线 · boss in Ember Shrine 火山Boss",
       cx, VH / 2 + 252, 17, "#cfe0f5", "center", 600);
}
function drawPauseScreen() {
  dimScreen(0.45);
  text("⏸ Paused 暂停", VW / 2, VH / 2 - 30, 46, "#ffffff", "center", 900);
  text("Press P / Esc or click to continue 按P继续", VW / 2, VH / 2 + 24, 20, "#ffd98a", "center", 600);
}
function drawWinScreen() {
  dimScreen(0.42);
  const cx = VW / 2;
  // Confetti burst.
  const cols = ["#ff5a5a","#ffd166","#6ee7a0","#6ec3ff","#ff9ff3"];
  for (let i = 0; i < 90; i++) {
    const fx = (i * 137.5 + S.t * (30 + i % 5 * 14)) % VW;
    const fy = (i * 89.3 + S.t * (55 + i % 7 * 16)) % VH;
    ctx.fillStyle = cols[i % 5]; ctx.globalAlpha = 0.85;
    ctx.fillRect(fx, fy, 7, 11);
  }
  ctx.globalAlpha = 1;
  panel(cx - 370, VH / 2 - 300, 740, 612, 26);
  text("🏆", cx, VH / 2 - 214, 54, "#fff", "center", 400);
  text("QUEST COMPLETE!", cx, VH / 2 - 154, 52, "#ffffff", "center", 900);
  text(S.shot ? "The hero of Aethervale is born! 🎉" : "全部任务完成！埃瑟谷的英雄诞生了 🎉", cx, VH / 2 - 108, 26, "#ffd98a", "center", 800);
  text(S.shot ? "Guildmaster Elara: \"Well done, Kael — the Guild is proud!\"" : "Guildmaster Elara 艾拉拉：干得漂亮，凯尔！公会以你为荣。", cx, VH / 2 - 68, 19, "#e6eefc", "center", 600);
  const rows = [["🧪 Healing Potions 治疗药水 → Captain Rhea", "🪙 250", "rare"],
                ["🥚 Dragon Egg 龙蛋 → Keeper Finn", "🪙 500", "legendary"],
                ["⚔️ Runed Blade 符文之剑 → Champion Sera", "🪙 350", "epic"],
                ["🏆 Guild Commendation 公会嘉奖", "🪙 200", "legendary"]];
  rows.forEach((r, i) => {
    text(r[0], cx - 290, VH / 2 - 30 + i * 36, 19, RARITY[r[2]], "left", 700);
    text(r[1], cx + 290, VH / 2 - 30 + i * 36, 19, "#ffd166", "right", 800);
  });
  ctx.strokeStyle = "rgba(255,217,138,0.55)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx - 300, VH / 2 + 104); ctx.lineTo(cx + 300, VH / 2 + 104); ctx.stroke();
  text("Total gold 总金币", cx - 290, VH / 2 + 132, 21, "#ffffff", "left", 800);
  text("🪙 " + S.gold, cx + 290, VH / 2 + 132, 29, "#ffd166", "right", 900);
  text("⭐ +" + S.xp + " XP    Lv.3 → Lv." + heroLevel() + " LEVEL UP!", cx, VH / 2 + 166, 21, "#c98aff", "center", 800);
  text("⚔ Kills 击败 " + S.kills + "  🎁 Chests 宝箱 " + S.chestsOpened + "/" + CHESTS.length +
       "  ⭐ Shards 碎片 " + S.shards + "/" + SHARDS.length +
       "  ❗ Side 支线 " + sideQuestsDone() + "/5" + (S.bossKilled ? "  🐲 Boss ✓" : ""),
       cx, VH / 2 + 196, 17.5, "#8ef2c8", "center", 700);
  const stars = S.elapsed < 240 ? "⭐⭐⭐" : S.elapsed < 420 ? "⭐⭐" : "⭐";
  text("⏱ Time 用时 " + fmtTime(S.elapsed) + "    " + stars, cx, VH / 2 + 224, 19, "#9fd8ff", "center", 700);
  bigButton(restartBtnRect(), "↻  Play Again 再战一轮", "or press Enter");
}
