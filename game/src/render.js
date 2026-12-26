/* DRAGONPOST — src/render.js
   Render: world painter — ground, river, roads, route, objective beacon, buildings, trees, lamps, stalls, characters, the Swiftwind steed. */
"use strict";

/* ---------------- 12. Rendering helpers ---------------- */
function rr2(x, y, w, h, r) { // rounded rect path
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(str, x, y, size, color, align, weight) {
  if (S.shot) str = String(str).replace(/\s*[\u3400-\u9fff]+/g, "").replace(/\s{2,}/g, " ");
  ctx.font = (weight || 600) + " " + size + "px 'Segoe UI', system-ui, 'Microsoft YaHei', sans-serif";
  ctx.textAlign = align || "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}
function shadowEllipse(x, y, rx, ry, a) {
  ctx.fillStyle = "rgba(20,26,54," + (a || 0.28) + ")";
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 6.29); ctx.fill();
}

/* ---------------- 13. World rendering ---------------- */
function drawGround(ox, oy) {
  // Snowy dusk ground with a soft blue-violet gradient.
  const dl = daylight();   // v3 day/night: bright noon snow -> dusk blue
  const g = ctx.createLinearGradient(0, 0, 0, VH);
  g.addColorStop(0, mixHex("#6d82b8", "#bfe0f7", dl));
  g.addColorStop(0.5, mixHex("#8799c6", "#dceefb", dl));
  g.addColorStop(1, mixHex("#9dadd2", "#f2f8ff", dl));
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  // Plaza / park patches for texture (deterministic positions).
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  const patches = [[1080,640,520,300],[2140,640,520,300],[1080,1660,520,320],[2140,1660,520,320],[1600,1180,0,0]];
  for (const [x,y,w,h] of patches) if (w) { rr2(x-w/2-ox, y-h/2-oy, w, h, 46); ctx.fill(); }
  // Glowing rune circle on the guild plaza (spawn point).
  {
    const gx = 1600 - ox, gy = 560 - oy;
    if (gx > -260 && gx < VW + 260 && gy > -260 && gy < VH + 260) {
      ctx.fillStyle = "rgba(240,244,252,0.55)";
      ctx.beginPath(); ctx.ellipse(gx, gy, 215, 118, 0, 0, 6.29); ctx.fill();
      ctx.strokeStyle = "rgba(120,90,220,0.75)"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(gx, gy, 150, 82, 0, 0, 6.29); ctx.stroke();
      ctx.strokeStyle = "rgba(255,201,63,0.8)"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(gx, gy, 118, 64, 0, 0, 6.29); ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * 6.283 + S.t * 0.25;
        text("✦", gx + Math.cos(a) * 134, gy + Math.sin(a) * 73, 17, "rgba(140,110,240,0.9)", "center", 400);
      }
    }
  }
  // Town boundary hedge.
  ctx.strokeStyle = "rgba(47,90,64,0.55)"; ctx.lineWidth = 26;
  ctx.strokeRect(20-ox, 20-oy, WORLD_W-40, WORLD_H-40);
}

function drawRiver(ox, oy) {
  const y0 = RIVER_Y0 - oy, y1 = RIVER_Y1 - oy;
  if (y1 < -60 || y0 > VH + 60) return;
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, "#2b5f8a"); g.addColorStop(0.5, "#3d7cae"); g.addColorStop(1, "#2b5f8a");
  ctx.fillStyle = g; ctx.fillRect(0, y0, VW, y1 - y0);
  // Animated sparkle streaks + reflected lamp light.
  ctx.lineWidth = 3; ctx.lineCap = "round";
  for (let i = 0; i < 90; i++) {
    const sx = ((i * 373.7) % WORLD_W) - ox + Math.sin(S.t * 0.9 + i * 1.7) * 14;
    const sy = RIVER_Y0 + 24 + ((i * 61.3) % (RIVER_Y1 - RIVER_Y0 - 48)) - oy;
    if (sx < -80 || sx > VW + 80) continue;
    ctx.strokeStyle = i % 5 === 0 ? "rgba(255,196,110,0.5)" : "rgba(190,225,255,0.4)";
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 34 + (i % 4) * 12, sy); ctx.stroke();
  }
  // Snowy banks.
  ctx.fillStyle = "#eef2fb";
  ctx.fillRect(0, y0 - 14, VW, 14); ctx.fillRect(0, y1, VW, 14);
  // Boats.
  for (const b of boats) {
    const bx = b.x - ox, by = b.y - oy;
    if (bx < -120 || bx > VW + 120 || by < -80 || by > VH + 80) continue;
    shadowEllipse(bx, by + 16, 52, 10, 0.22);
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.moveTo(bx - 54 * b.dir, by); ctx.lineTo(bx + 54 * b.dir, by);
    ctx.lineTo(bx + 38 * b.dir, by + 17); ctx.lineTo(bx - 38 * b.dir, by + 17);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f3e2c7"; rr2(bx - 20, by - 20, 40, 20, 5); ctx.fill();
    ctx.fillStyle = "#ffd98a"; ctx.fillRect(bx - 6, by - 15, 12, 10); // cabin light
    // Sail with a guild emblem.
    ctx.strokeStyle = "#5a4632"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(bx + 26 * b.dir, by - 4); ctx.lineTo(bx + 26 * b.dir, by - 58); ctx.stroke();
    ctx.fillStyle = "#f6ead2";
    ctx.beginPath();
    ctx.moveTo(bx + 26 * b.dir, by - 58); ctx.lineTo(bx + 26 * b.dir, by - 8);
    ctx.lineTo(bx + 58 * b.dir, by - 8); ctx.closePath(); ctx.fill();
    text("⚔️", bx + 36 * b.dir, by - 24, 15, "#8e2f38", "center", 400);
  }
  text("以 太 河  ·  AETHER RIVER", VW / 2, (y0 + y1) / 2, 21, "rgba(230,244,255,0.75)", "center", 700);
}

function drawRoads(ox, oy) {
  // Sidewalks then asphalt, for every road; bridges over the river.
  for (const pass of [0, 1]) {
    for (const ry of H_ROADS) {
      ctx.fillStyle = pass ? "#7d6a52" : "#e6d7b8";
      const w = pass ? ROAD_W : ROAD_W + 30;
      ctx.fillRect(0, ry - w / 2 - oy, VW, w);
    }
    for (const rx of V_ROADS) {
      ctx.fillStyle = pass ? "#7d6a52" : "#e6d7b8";
      const w = pass ? ROAD_W : ROAD_W + 30;
      if (BRIDGE_X.includes(rx)) ctx.fillRect(rx - w / 2 - ox, 0, w, VH);
      else {  // road stops at the riverbanks; only bridges cross
        ctx.fillRect(rx - w / 2 - ox, 0, w, RIVER_Y0 - oy);
        ctx.fillRect(rx - w / 2 - ox, RIVER_Y1 - oy, w, VH - (RIVER_Y1 - oy));
      }
    }
  }
  // Bridge decks + rails where vertical roads cross the river.
  for (const bx of BRIDGE_X) {
    const x = bx - ox, y0 = RIVER_Y0 - oy - 16, y1 = RIVER_Y1 - oy + 16;
    ctx.fillStyle = "#8a5a3b"; ctx.fillRect(x - ROAD_W/2 - 10, y0, ROAD_W + 20, y1 - y0);
    ctx.fillStyle = "#7d6a52"; ctx.fillRect(x - ROAD_W/2, y0, ROAD_W, y1 - y0);
    ctx.fillStyle = "#c0392b";
    ctx.fillRect(x - ROAD_W/2 - 12, y0, 9, y1 - y0);
    ctx.fillRect(x + ROAD_W/2 + 3, y0, 9, y1 - y0);
    // Festive bulbs along the rails.
    const bulbCols = ["#ff5a5a","#ffd166","#6ee7a0","#6ec3ff","#ff9ff3"];
    for (let i = 0; i < 9; i++) {
      const by = y0 + 18 + i * ((y1 - y0 - 36) / 8);
      for (const side of [-1, 1]) {
        ctx.fillStyle = bulbCols[(i + (side > 0 ? 2 : 0)) % 5];
        ctx.beginPath(); ctx.arc(x + side * (ROAD_W/2 + 8), by, 4.6, 0, 6.29); ctx.fill();
      }
    }
  }
  // Dashed center lines.
  ctx.strokeStyle = "rgba(255,226,150,0.85)"; ctx.lineWidth = 4; ctx.setLineDash([26, 24]);
  for (const ry of H_ROADS) { ctx.beginPath(); ctx.moveTo(0, ry - oy); ctx.lineTo(VW, ry - oy); ctx.stroke(); }
  for (const rx of V_ROADS) {
    if (BRIDGE_X.includes(rx)) { ctx.beginPath(); ctx.moveTo(rx - ox, 0); ctx.lineTo(rx - ox, VH); ctx.stroke(); }
    else {
      ctx.beginPath(); ctx.moveTo(rx - ox, 0); ctx.lineTo(rx - ox, RIVER_Y0 - oy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(rx - ox, RIVER_Y1 - oy); ctx.lineTo(rx - ox, VH); ctx.stroke();
    }
  }
  ctx.setLineDash([]);
  // Crosswalks at intersections.
  ctx.fillStyle = "rgba(240,244,252,0.75)";
  for (const ry of H_ROADS) for (const rx of V_ROADS) {
    for (let i = -2; i <= 2; i++) {
      ctx.fillRect(rx - ox + i * 19 - 6, ry - oy - ROAD_W/2 - 16, 12, 22);
      ctx.fillRect(rx - ox + i * 19 - 6, ry - oy + ROAD_W/2 - 6, 12, 22);
    }
  }
}

/* The glowing route: animated dashes along real streets. */
function drawRoute(ox, oy) {
  if (S.mode !== "play" || S.route.length < 2) return;
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (const [w, style] of [[13, "rgba(255,170,40,0.30)"], [6, "rgba(255,196,64,0.95)"]]) {
    ctx.strokeStyle = style; ctx.lineWidth = w;
    ctx.setLineDash([20, 16]); ctx.lineDashOffset = -S.t * 90;
    ctx.beginPath();
    S.route.forEach((p, i) => i ? ctx.lineTo(p.x - ox, p.y - oy) : ctx.moveTo(p.x - ox, p.y - oy));
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

/* Objective beacon: pulsing ring, light pillar, floating icon + label. */
function drawObjective(ox, oy) {
  if (S.mode !== "play" && S.mode !== "pause") return;
  const task = curTask(), L = lm(task.at), op = objectivePoint();
  const x = op.x - ox, y = op.y - oy;
  const pulse = 1 + Math.sin(S.t * 4) * 0.14;
  // Light pillar so the goal reads from far away.
  const g = ctx.createLinearGradient(0, y - 190, 0, y);
  g.addColorStop(0, "rgba(255,205,80,0)"); g.addColorStop(1, "rgba(255,205,80,0.4)");
  ctx.fillStyle = g; ctx.fillRect(x - 17, y - 190, 34, 190);
  ctx.strokeStyle = "#ffc93f"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(x, y, 56 * pulse, 30 * pulse, 0, 0, 6.29); ctx.stroke();
  ctx.strokeStyle = "rgba(255,201,63,0.45)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(x, y, 76 * pulse, 41 * pulse, 0, 0, 6.29); ctx.stroke();
  // Progress arc while standing in the ring.
  if (S.progress > 0) {
    ctx.strokeStyle = "#6ee7a0"; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.ellipse(x, y, 56, 30, 0, -Math.PI/2, -Math.PI/2 + S.progress * 6.283); ctx.stroke();
  }
  // Floating marker.
  const bob = Math.sin(S.t * 3.2) * 7;
  ctx.fillStyle = "#ffc93f";
  ctx.beginPath(); ctx.moveTo(x, y - 62 + bob); ctx.lineTo(x - 15, y - 92 + bob); ctx.lineTo(x + 15, y - 92 + bob);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y - 108 + bob, 27, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#fff3d6"; ctx.lineWidth = 3.5; ctx.stroke();
  text(task.icon, x, y - 107 + bob, 27, "#333", "center", 400);
  // Label plate.
  const label = L.icon + " " + L.en + " " + L.cn;
  ctx.font = "700 19px 'Segoe UI', system-ui, 'Microsoft YaHei', sans-serif";
  const tw = ctx.measureText(label).width + 30;
  ctx.fillStyle = "rgba(24,30,58,0.82)"; rr2(x - tw/2, y - 168 + bob, tw, 36, 18); ctx.fill();
  ctx.strokeStyle = "rgba(255,201,63,0.8)"; ctx.lineWidth = 2; ctx.stroke();
  text(label, x, y - 149 + bob, 19, "#ffe9b0", "center", 700);
}

function drawBuilding(b, ox, oy) {
  const x = b.x - b.w / 2 - ox, y = b.y - b.h / 2 - oy;
  if (x > VW + 80 || y > VH + 80 || x + b.w < -80 || y + b.h < -80) return;
  shadowEllipse(b.x - ox + 12, y + b.h + 12, b.w * 0.54, 20, 0.26);
  // Walls (front face) with a slight vertical gradient.
  const wg = ctx.createLinearGradient(0, y, 0, y + b.h);
  wg.addColorStop(0, b.wall); wg.addColorStop(1, shade(b.wall, -26));
  ctx.fillStyle = wg; rr2(x, y + b.h * 0.30, b.w, b.h * 0.70, 7); ctx.fill();
  // Roof: trapezoid cap with snow blanket.
  ctx.fillStyle = b.roof;
  ctx.beginPath();
  ctx.moveTo(x - 9, y + b.h * 0.36); ctx.lineTo(x + b.w * 0.14, y - 8);
  ctx.lineTo(x + b.w * 0.86, y - 8); ctx.lineTo(x + b.w + 9, y + b.h * 0.36);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(245,248,255,0.92)";
  ctx.beginPath();
  ctx.moveTo(x + b.w * 0.14, y - 8); ctx.lineTo(x + b.w * 0.86, y - 8);
  ctx.lineTo(x + b.w * 0.80, y + b.h * 0.10); ctx.lineTo(x + b.w * 0.20, y + b.h * 0.10);
  ctx.closePath(); ctx.fill();
  // Lit windows.
  for (const win of b.windows) {
    const wx = x + win.dx * b.w - 11, wy = y + b.h * 0.40 + win.dy * b.h * 0.44 - 10;
    ctx.fillStyle = win.lit ? (win.warm > 0.4 ? "#ffd98a" : "#ffeec2") : "#5a6480";
    rr2(wx, wy, 22, 20, 4); ctx.fill();
    ctx.strokeStyle = "rgba(70,58,44,0.5)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(wx + 11, wy); ctx.lineTo(wx + 11, wy + 20); ctx.stroke();
  }
  // Door.
  ctx.fillStyle = "#6e4a2f";
  rr2(b.x - ox - 15, y + b.h - 44, 30, 44, 6); ctx.fill();
  ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(b.x - ox + 8, y + b.h - 22, 3, 0, 6.29); ctx.fill();
  // Winterfest light string along the eaves.
  if (b.lights) {
    const cols = ["#ff5a5a","#ffd166","#6ee7a0","#6ec3ff","#ff9ff3"];
    const n = Math.max(6, Math.floor(b.w / 26));
    for (let i = 0; i <= n; i++) {
      const lx = x + (i / n) * b.w, ly = y + b.h * 0.36 + Math.sin(i * 1.9) * 4 + 5;
      ctx.fillStyle = cols[i % 5];
      ctx.globalAlpha = 0.75 + 0.25 * Math.sin(S.t * 3 + i * 1.3);
      ctx.beginPath(); ctx.arc(lx, ly, 4.2, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // Landmark sign plate (always readable — screenshots show the map's places).
  if (b.landmark) {
    const L = b.landmark, label = L.icon + " " + L.en + " · " + L.cn;
    ctx.font = "700 18px 'Segoe UI', system-ui, 'Microsoft YaHei', sans-serif";
    const tw = ctx.measureText(label).width + 28;
    const sx = b.x - ox - tw / 2, sy = y - 52;
    ctx.fillStyle = "rgba(24,30,58,0.85)"; rr2(sx, sy, tw, 34, 17); ctx.fill();
    ctx.strokeStyle = "rgba(255,217,138,0.75)"; ctx.lineWidth = 2; ctx.stroke();
    text(label, b.x - ox, sy + 18, 18, "#ffe9b0", "center", 700);
  }
}
/* Darken/lighten a #rrggbb color by amt. */
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp((n >> 16) + amt, 0, 255), g = clamp((n >> 8 & 255) + amt, 0, 255), b = clamp((n & 255) + amt, 0, 255);
  return "rgb(" + r + "," + g + "," + b + ")";
}

function drawTree(tr, ox, oy) {
  const x = tr.x - ox, y = tr.y - oy;
  if (x < -70 || x > VW + 70 || y < -90 || y > VH + 70) return;
  shadowEllipse(x + 6, y + 8, tr.r * 0.9, tr.r * 0.34, 0.24);
  ctx.fillStyle = "#6e4a2f"; ctx.fillRect(x - 4, y - 6, 8, 16);
  if (tr.pine) {
    for (let i = 0; i < 3; i++) {
      const w = tr.r * (1.25 - i * 0.3), top = y - tr.r * (1.15 + i * 0.62);
      ctx.fillStyle = "hsl(" + (146 + tr.hue) + ",42%," + (26 + i * 5) + "%)";
      ctx.beginPath(); ctx.moveTo(x - w, top + tr.r * 0.95); ctx.lineTo(x, top); ctx.lineTo(x + w, top + tr.r * 0.95);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(245,248,255,0.85)";
      ctx.beginPath(); ctx.moveTo(x - w * 0.42, top + tr.r * 0.42); ctx.lineTo(x, top); ctx.lineTo(x + w * 0.42, top + tr.r * 0.42);
      ctx.closePath(); ctx.fill();
    }
    if (tr.deco) { // decorated Winterfest pine
      const cols = ["#ff5a5a","#ffd166","#6ec3ff","#ff9ff3"];
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4, rad = tr.r * (0.75 - i * 0.06);
        ctx.fillStyle = cols[i % 4];
        ctx.beginPath(); ctx.arc(x + Math.cos(a) * rad * 0.8, y - tr.r * 0.7 - i * tr.r * 0.16, 3.6, 0, 6.29); ctx.fill();
      }
      text("⭐", x, y - tr.r * 2.55, 17, "#ffd166", "center", 400);
    }
  } else {
    ctx.fillStyle = "hsl(" + (128 + tr.hue) + ",36%,32%)";
    ctx.beginPath(); ctx.arc(x, y - tr.r * 0.75, tr.r, 0, 6.29); ctx.fill();
    ctx.fillStyle = "rgba(245,248,255,0.9)";
    ctx.beginPath(); ctx.arc(x - tr.r * 0.2, y - tr.r * 1.12, tr.r * 0.62, 0, 6.29); ctx.fill();
  }
}

function drawLampGlow(ox, oy) {
  // Warm pools of light; drawn additively over the dusk scene.
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  for (const l of lamps) {
    const x = l.x - ox, y = l.y - oy;
    if (x < -130 || x > VW + 130 || y < -130 || y > VH + 130) continue;
    const g = ctx.createRadialGradient(x, y - 34, 2, x, y - 34, 105);
    g.addColorStop(0, "rgba(255,205,110," + (0.38 - daylight() * 0.24) + ")"); g.addColorStop(1, "rgba(255,205,110,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 34, 105, 0, 6.29); ctx.fill();
  }
  ctx.restore();
  for (const l of lamps) {
    const x = l.x - ox, y = l.y - oy;
    if (x < -40 || x > VW + 40 || y < -70 || y > VH + 40) continue;
    ctx.strokeStyle = "#39415c"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 40); ctx.stroke();
    ctx.fillStyle = "#ffe3a1"; ctx.beginPath(); ctx.arc(x, y - 45, 7, 0, 6.29); ctx.fill();
    ctx.strokeStyle = "#39415c"; ctx.lineWidth = 2.4; ctx.stroke();
  }
}

function drawStalls(ox, oy) {
  for (const s of stalls) {
    const x = s.x - ox, y = s.y - oy;
    if (x < -120 || x > VW + 120 || y < -120 || y > VH + 120) continue;
    shadowEllipse(x, y + 34, 62, 14, 0.25);
    ctx.fillStyle = "#8a5a3b"; rr2(x - 56, y, 112, 36, 6); ctx.fill();          // counter
    ctx.fillStyle = "#f6ead2"; rr2(x - 56, y - 4, 112, 12, 5); ctx.fill();      // cloth
    for (let i = 0; i < 5; i++) {                                               // goods
      ctx.fillStyle = ["#ff5a5a","#ffd166","#6ee7a0","#ff9ff3","#6ec3ff"][i];
      ctx.beginPath(); ctx.arc(x - 38 + i * 19, y - 12, 7, 0, 6.29); ctx.fill();
    }
    // Striped awning.
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? "#f6ead2" : s.color;
      ctx.beginPath();
      ctx.moveTo(x - 66 + i * 22, y - 30); ctx.lineTo(x - 55 + i * 22, y - 62);
      ctx.lineTo(x - 33 + i * 22, y - 62); ctx.lineTo(x - 44 + i * 22, y - 30);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "rgba(245,248,255,0.9)"; ctx.fillRect(x - 56, y - 66, 112, 6); // snow
  }
}

/* A little townsfolk character: coat, scarf, swinging legs, bobbing. */
function drawPerson(x, y, opt) {
  const s = opt.scale || 1, walk = opt.walk || 0, moving = opt.moving;
  const bob = moving ? Math.abs(Math.sin(walk)) * 3.2 : Math.sin(S.t * 2 + x * 0.01) * 0.8;
  shadowEllipse(x, y + 4, 17 * s, 6.5 * s, 0.3);
  const legSwing = moving ? Math.sin(walk) * 10 : 0;
  ctx.strokeStyle = "#333a52"; ctx.lineWidth = 6.5 * s; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x - 5 * s, y - 16 * s - bob); ctx.lineTo(x - 5 * s + legSwing * s, y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 5 * s, y - 16 * s - bob); ctx.lineTo(x + 5 * s - legSwing * s, y); ctx.stroke();
  // Cloak flowing behind the shoulders.
  if (opt.cloak) {
    ctx.fillStyle = opt.cloak;
    ctx.beginPath();
    ctx.moveTo(x - 13 * s, y - 42 * s - bob); ctx.lineTo(x + 13 * s, y - 42 * s - bob);
    ctx.lineTo(x + 21 * s, y + 3 * s); ctx.lineTo(x - 21 * s, y + 3 * s);
    ctx.closePath(); ctx.fill();
  }
  // Coat.
  ctx.fillStyle = opt.coat;
  rr2(x - 13 * s, y - 42 * s - bob, 26 * s, 30 * s, 9 * s); ctx.fill();
  // Arms swing opposite the legs.
  ctx.strokeStyle = shade(opt.coat, -18); ctx.lineWidth = 6 * s;
  ctx.beginPath(); ctx.moveTo(x - 12 * s, y - 36 * s - bob); ctx.lineTo(x - 16 * s - legSwing * 0.7 * s, y - 16 * s - bob); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 12 * s, y - 36 * s - bob); ctx.lineTo(x + 16 * s + legSwing * 0.7 * s, y - 16 * s - bob); ctx.stroke();
  // Sword slung across the back.
  if (opt.sword) {
    ctx.strokeStyle = "#d7e3f2"; ctx.lineWidth = 5 * s; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x + 10 * s, y - 52 * s - bob); ctx.lineTo(x + 30 * s, y - 16 * s - bob); ctx.stroke();
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 4 * s;
    ctx.beginPath(); ctx.moveTo(x + 4 * s, y - 46 * s - bob); ctx.lineTo(x + 16 * s, y - 58 * s - bob); ctx.stroke();
  }
  // Scarf + head + hat.
  ctx.fillStyle = opt.scarf || "#e8eef7"; rr2(x - 10 * s, y - 47 * s - bob, 20 * s, 8 * s, 4 * s); ctx.fill();
  ctx.fillStyle = "#f2c79b"; ctx.beginPath(); ctx.arc(x, y - 56 * s - bob, 11.5 * s, 0, 6.29); ctx.fill();
  if (opt.hood) {
    ctx.strokeStyle = opt.cloak || opt.coat; ctx.lineWidth = 8 * s;
    ctx.beginPath(); ctx.arc(x, y - 56 * s - bob, 13.5 * s, Math.PI * 0.95, Math.PI * 2.05); ctx.stroke();
    ctx.fillStyle = opt.cloak || opt.coat;
    ctx.beginPath();
    ctx.moveTo(x - 6 * s, y - 68 * s - bob); ctx.lineTo(x + 4 * s, y - 80 * s - bob);
    ctx.lineTo(x + 10 * s, y - 66 * s - bob); ctx.closePath(); ctx.fill();
  } else if (opt.hat) {
    ctx.fillStyle = opt.hatColor || "#c0392b";
    ctx.beginPath(); ctx.arc(x, y - 60 * s - bob, 12 * s, Math.PI, 0); ctx.fill();
    ctx.fillRect(x - 13 * s, y - 62 * s - bob, 26 * s, 4.5 * s);
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y - 72 * s - bob, 4.5 * s, 0, 6.29); ctx.fill();
  } else {
    ctx.fillStyle = opt.hair || "#3a2c22";
    ctx.beginPath(); ctx.arc(x, y - 59 * s - bob, 11.5 * s, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
  }
  // Eyes look toward facing.
  const f = opt.face || 1;
  ctx.fillStyle = "#2b2b33";
  ctx.beginPath(); ctx.arc(x + f * 4.4 * s - 3.4 * s, y - 55 * s - bob, 1.7 * s, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(x + f * 4.4 * s + 3.4 * s, y - 55 * s - bob, 1.7 * s, 0, 6.29); ctx.fill();
  if (opt.carry) {
    const pulse = 1 + Math.sin(S.t * 4.2) * 0.16;
    const gg = ctx.createRadialGradient(x + 20 * s, y - 44 * s - bob, 2, x + 20 * s, y - 44 * s - bob, 34 * pulse);
    gg.addColorStop(0, "rgba(255,196,64,0.75)"); gg.addColorStop(1, "rgba(255,196,64,0)");
    ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(x + 20 * s, y - 44 * s - bob, 34 * pulse, 0, 6.29); ctx.fill();
    text(opt.carry, x + 20 * s, y - 44 * s - bob, 23 * s, "#fff", "center", 400);
  }
  if (opt.name) {
    ctx.font = "700 15px 'Segoe UI', system-ui, 'Microsoft YaHei', sans-serif";
    const tw = ctx.measureText(opt.name).width + 20;
    ctx.fillStyle = "rgba(24,30,58,0.8)"; rr2(x - tw/2, y - 100 * s - bob, tw, 26, 13); ctx.fill();
    text(opt.name, x, y - 86 * s - bob, 15, "#ffe9b0", "center", 700);
  }
}

/* Swiftwind, the hero's steed: galloping legs, mane, saddle blanket,
   saddlebags carrying the quest item, magic sparkle trail. */
function drawMount(ox, oy) {
  const x = mount.x - ox, y = mount.y - oy;
  ctx.save(); ctx.translate(x, y); ctx.rotate(mount.angle); ctx.scale(1.2, 1.2);
  shadowEllipse(2, 16, 52, 20, 0.3);
  const gallop = mount.occupied && Math.abs(mount.speed) > 20 ? Math.sin(S.t * 13) * 15 : 0;
  // Magic sparkle trail.
  if (mount.occupied) for (let i = 0; i < 7; i++) {
    ctx.globalAlpha = 0.75 - i * 0.1;
    text("✦", -58 - i * 17, Math.sin(S.t * 6 + i * 1.8) * 13, 15 - i, "#b45cff", "center", 400);
  }
  ctx.globalAlpha = 1;
  // Legs (gallop cycle).
  ctx.strokeStyle = "#5f3d24"; ctx.lineWidth = 7.5; ctx.lineCap = "round";
  for (const [lx, ly, ph] of [[30,-13,0],[30,13,1],[-30,-13,1],[-30,13,0]]) {
    const sw = gallop * (ph ? 1 : -1);
    ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + sw, ly + (ly > 0 ? 17 : -17)); ctx.stroke();
  }
  // Tail.
  ctx.strokeStyle = "#3d2a1a"; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(-46, 0);
  ctx.quadraticCurveTo(-66, Math.sin(S.t * 4) * 7, -72, 16); ctx.stroke();
  // Body.
  const bg = ctx.createLinearGradient(0, -26, 0, 26);
  bg.addColorStop(0, "#a06a42"); bg.addColorStop(1, "#7c4f2c");
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.ellipse(0, 0, 48, 25, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = "rgba(246,234,210,0.5)";
  ctx.beginPath(); ctx.ellipse(4, 9, 34, 13, 0, 0, 6.29); ctx.fill();
  // Neck + head + mane + ears.
  ctx.fillStyle = "#8a5a36";
  ctx.beginPath();
  ctx.moveTo(30, -18); ctx.lineTo(58, -30); ctx.lineTo(70, -12); ctx.lineTo(44, 6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#96653c"; rr2(56, -26, 36, 21, 10); ctx.fill();      // head
  ctx.fillStyle = "#c9a06b"; rr2(80, -21, 14, 13, 6); ctx.fill();       // muzzle
  ctx.fillStyle = "#3d2a1a";
  ctx.beginPath(); ctx.moveTo(58, -26); ctx.lineTo(62, -40); ctx.lineTo(68, -26); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(44, -22); ctx.lineTo(34, -34); ctx.lineTo(30, -14); ctx.closePath(); ctx.fill(); // mane
  ctx.fillStyle = "#241a12"; ctx.beginPath(); ctx.arc(70, -17, 3.2, 0, 6.29); ctx.fill(); // eye
  ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 3;                          // bridle
  ctx.beginPath(); ctx.moveTo(84, -22); ctx.lineTo(60, -8); ctx.stroke();
  // Saddle blanket + saddle.
  ctx.fillStyle = "#8e2f38"; rr2(-24, -27, 46, 54, 9); ctx.fill();
  ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2.5; ctx.stroke();
  text("⚔️", -1, 0, 19, "#ffe9b0", "center", 400);
  ctx.fillStyle = "#5f3d24";
  ctx.beginPath(); ctx.ellipse(0, 0, 17, 13, 0, 0, 6.29); ctx.fill();
  // Saddlebags + quest item.
  ctx.fillStyle = "#6e4a2f";
  rr2(-46, -34, 22, 17, 5); ctx.fill(); rr2(-46, 17, 22, 17, 5); ctx.fill();
  if (S.carrying) {
    const pulse = 1 + Math.sin(S.t * 4.2) * 0.16;
    const gg = ctx.createRadialGradient(-35, -42, 2, -35, -42, 40 * pulse);
    gg.addColorStop(0, "rgba(255,196,64,0.8)"); gg.addColorStop(1, "rgba(255,196,64,0)");
    ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(-35, -42, 40 * pulse, 0, 6.29); ctx.fill();
    text(S.carrying.icon, -35, -42, 27, "#fff", "center", 400);
  }
  ctx.restore();
  // Rider above the saddle.
  if (mount.occupied)
    drawPerson(x, y - 14, { coat:"#1f6f8e", cloak:"#274b73", scarf:"#ffd166", hood:true,
      sword:true, face:player.face, moving:false, scale:0.92 });
  else if (S.mode === "play" && dist(player.x, player.y, mount.x, mount.y) < 140) {
    const bob = Math.sin(S.t * 3.4) * 4;
    ctx.fillStyle = "rgba(24,30,58,0.88)"; rr2(x - 158, y - 104 + bob, 316, 36, 18); ctx.fill();
    ctx.strokeStyle = "rgba(255,217,138,0.7)"; ctx.lineWidth = 1.6; ctx.stroke();
    text("🐴 Press E to ride Swiftwind 按E骑乘疾风坐骑", x, y - 85 + bob, 16.5, "#ffe9b0", "center", 700);
  }
}
