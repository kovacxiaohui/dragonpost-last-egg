/* DRAGONPOST — src/combat.js
   Combat & exploration: wild monsters with AI (slimes, goblins, wolves,
   skeletons, an elite Frost Golem), melee attack + Frost Nova skill,
   damage numbers, particle bursts, treasure chests, the Whisperwood
   forest zone, and Hermit Rowan's side quest. */
"use strict";

/* ---------------- 6b. Whisperwood forest + hermit camp ----------------
   A dense pine forest in the north-east of the map: darker ground,
   glowing mushrooms, a hermit's campfire, monsters and an epic chest
   guarded by an elite golem. Exploration off the quest route pays.   */
const FOREST = { x0: 2260, y0: 500, x1: 3140, y1: 1040 };
const HERMIT = { x: 2930, y: 655, name: "Rowan", title: "Hermit", cn: "隐士" };
const SIDE_QUEST_KILLS = 5, SIDE_QUEST_GOLD = 300, SIDE_QUEST_XP = 150;

/* Treasure chests hidden around the world; walk up to open one. */
const CHESTS = [
  { x: 3005, y: 905,  rarity: "epic",     gold: 260, potion: 1, opened: false, label: "Golem's Hoard 巨像宝藏" },
  { x: 2415, y: 710,  rarity: "rare",     gold: 140, potion: 1, opened: false, label: "Whisperwood Cache 森林宝箱" },
  { x: 1755, y: 815,  rarity: "rare",     gold: 120, potion: 0, opened: false, label: "Shrine Offering 神龛贡品" },
  { x: 295,  y: 1545, rarity: "uncommon", gold: 85,  potion: 1, opened: false, label: "Harbor Crate 码头货箱" },
  { x: 2885, y: 2155, rarity: "rare",     gold: 150, potion: 0, opened: false, label: "Roost Cache 龙巢宝箱" },
  { x: 420,  y: 3180, rarity: "rare",     gold: 160, potion: 1, opened: false, label: "Frozen Lake Cache 冰湖宝箱" },
  { x: 2750, y: 3180, rarity: "rare",     gold: 170, potion: 1, opened: false, label: "Meadow Cache 花海宝箱" },
  { x: 4580, y: 420,  rarity: "epic",     gold: 280, potion: 1, opened: false, label: "Crystal Hoard 晶洞宝藏" },
  { x: 4580, y: 2250, rarity: "legendary",gold: 420, potion: 2, opened: false, label: "Wyrm's Hoard 巨龙宝藏" },
  { x: 4580, y: 3180, rarity: "epic",     gold: 300, potion: 1, opened: false, label: "Sky Harbor Cache 天空港宝箱" },
];

/* ---------------- 6c. Monsters ----------------
   Mainstream RPG bestiary. Each monster has a home, wanders until the
   hero comes close (or hurts it), then chases and attacks with a
   cooldown. Kills pay gold + XP; monsters respawn after a while.     */
const ENEMY_TYPES = {
  slime:    { name: "Slime",       cn: "史莱姆",   lv: 2, hp: 36,  dmg: 6,  speed: 74,  gold: 18, xp: 22, r: 24, color: "#57d977" },
  goblin:   { name: "Goblin",      cn: "哥布林",   lv: 3, hp: 56,  dmg: 9,  speed: 118, gold: 34, xp: 38, r: 20, color: "#7fae4c" },
  wolf:     { name: "Frost Wolf",  cn: "霜狼",     lv: 4, hp: 48,  dmg: 11, speed: 158, gold: 30, xp: 42, r: 24, color: "#9fb6c9" },
  skeleton: { name: "Skeleton",    cn: "骷髅兵",   lv: 5, hp: 72,  dmg: 13, speed: 96,  gold: 48, xp: 58, r: 20, color: "#e8e4d8" },
  golem:    { name: "Frost Golem", cn: "寒冰巨像", lv: 8, hp: 260, dmg: 19, speed: 66,  gold: 220, xp: 180, r: 42, color: "#7fd4e8", elite: true },
  wraith:   { name: "Ice Wraith",  cn: "冰魂",     lv: 6, hp: 84,  dmg: 15, speed: 104, gold: 62,  xp: 74,  r: 21, color: "#a8dcf2", icon: "👻" },
  boar:     { name: "Meadow Boar", cn: "花海野猪", lv: 4, hp: 78,  dmg: 12, speed: 132, gold: 44,  xp: 52,  r: 24, color: "#a8763e", icon: "🐗" },
  shardling:{ name: "Shardling",   cn: "晶簇怪",   lv: 7, hp: 110, dmg: 17, speed: 82,  gold: 86,  xp: 96,  r: 23, color: "#b45cff", icon: "💎" },
  imp:      { name: "Magma Imp",   cn: "熔火小鬼", lv: 7, hp: 92,  dmg: 18, speed: 128, gold: 92,  xp: 102, r: 20, color: "#e85d3c", icon: "👺" },
  harpy:    { name: "Sky Harpy",   cn: "鹰身女妖", lv: 8, hp: 104, dmg: 19, speed: 150, gold: 110, xp: 118, r: 22, color: "#5a8ec9", icon: "🦅" },
};
const enemies = [];
function spawnEnemy(type, x, y) {
  const t = ENEMY_TYPES[type];
  enemies.push({ type, x, y, hx: x, hy: y, hp: t.hp, maxHp: t.hp, lv: t.lv,
    face: -1, walk: Math.random() * 6, aggro: false, atkCd: 0, hurtT: 0,
    slowT: 0, dead: false, respawnT: 0, wanderA: Math.random() * 6.28, wanderT: 0 });
}
spawnEnemy("slime", 2480, 600);  spawnEnemy("slime", 2560, 820);
spawnEnemy("slime", 2700, 600);  spawnEnemy("goblin", 2660, 760);
spawnEnemy("goblin", 2840, 840); spawnEnemy("goblin", 2420, 940);
spawnEnemy("wolf", 2900, 560);   spawnEnemy("wolf", 2780, 960);
spawnEnemy("golem", 2975, 845);
spawnEnemy("slime", 980, 1010);  spawnEnemy("goblin", 2050, 1010);
spawnEnemy("skeleton", 1470, 700); spawnEnemy("skeleton", 1740, 700);
spawnEnemy("wolf", 780, 2050);   spawnEnemy("slime", 2280, 2050);
spawnEnemy("wraith", 420, 2780); spawnEnemy("wraith", 1150, 2850); spawnEnemy("wraith", 650, 3420);
spawnEnemy("boar", 1950, 2780);  spawnEnemy("boar", 2750, 2850);   spawnEnemy("boar", 2200, 3420);
spawnEnemy("shardling", 3650, 420); spawnEnemy("shardling", 4580, 760); spawnEnemy("shardling", 3850, 820);
spawnEnemy("imp", 3650, 1600);   spawnEnemy("imp", 4580, 1750);    spawnEnemy("imp", 3900, 2250);
spawnEnemy("harpy", 3650, 2780); spawnEnemy("harpy", 4580, 2850);  spawnEnemy("harpy", 3950, 3420);
/* Clear trees out of monster homes, chest spots and the hermit camp so
   nothing spawns stuck inside a pine. */
for (let i = trees.length - 1; i >= 0; i--) {
  const tr = trees[i];
  const near = (x, y, r) => dist(tr.x, tr.y, x, y) < r;
  if (enemies.some(e => near(e.hx, e.hy, 66)) ||
      CHESTS.some(c => near(c.x, c.y, 76)) ||
      near(HERMIT.x, HERMIT.y, 120) || near(HERMIT.x + 80, HERMIT.y, 90))
    trees.splice(i, 1);
}

/* ---------------- 6d. Particles, damage numbers, shockwave rings ------ */
const particles = [], floaters = [], rings = [];
function burst(x, y, color, n, speed, life, size) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, sp = speed * (0.35 + Math.random() * 0.85);
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 34,
      life: life * (0.6 + Math.random() * 0.7), maxLife: life,
      color, size: size * (0.6 + Math.random() * 0.9) });
  }
  if (particles.length > 700) particles.splice(0, particles.length - 700);
}
function addFloater(x, y, str, color, size) {
  floaters.push({ x: x + (Math.random() * 26 - 13), y, str, color,
    size: size || 19, life: 1.15 });
  if (floaters.length > 60) floaters.shift();
}
function addRing(x, y, maxR, color) { rings.push({ x, y, r: 12, maxR, color, life: 0.55 }); }

/* ---------------- 6e. Hero combat actions ----------------
   J / F: sword swing (arc in front of Kael).  K / G: Frost Nova —
   AoE damage + slow, costs MP.  H / 3: drink a healing potion.      */
function heroDamage(base) {
  const crit = Math.random() < 0.2;
  return { dmg: Math.round(base * (0.85 + Math.random() * 0.4) * (crit ? 1.8 : 1)), crit };
}
function attack() {
  if (S.mode !== "play" || S.atkCd > 0 || mount.occupied || S.flying) return;
  S.atkCd = 0.38; S.swingT = 0.24;
  // Face the nearest living monster in reach, like a real action RPG.
  let near = null, nd = 175;
  for (const e of enemies) {
    if (e.dead) continue;
    const d = dist(player.x, player.y, e.x, e.y);
    if (d < nd) { nd = d; near = e; }
  }
  if (!boss.dead && dist(player.x, player.y, boss.x, boss.y) < 240)
    player.face = boss.x >= player.x ? 1 : -1;
  else if (near) player.face = near.x >= player.x ? 1 : -1;
  S.swingDir = player.face;
  sfx.slash();
  let hitAny = false;
  for (const e of enemies) {
    if (e.dead) continue;
    const d = dist(player.x, player.y, e.x, e.y);
    const inArc = (e.x - player.x) * player.face > -26 || d < 52;
    if (d < 122 + ENEMY_TYPES[e.type].r && inArc) {
      const { dmg, crit } = heroDamage(17 + heroLevel() * 1.6);
      damageEnemy(e, dmg, crit, player.x, player.y);
      hitAny = true;
    }
  }
  if (!boss.dead && dist(player.x, player.y, boss.x, boss.y) < 178 &&
      (boss.x - player.x) * player.face > -40) {
    const bd = heroDamage(17 + heroLevel() * 1.6);
    damageBoss(bd.dmg, bd.crit); hitAny = true;
  }
  if (!hitAny) burst(player.x + player.face * 44, player.y - 34, "rgba(220,235,255,0.9)", 5, 90, 0.3, 3);
}
function frostNova() {
  if (S.mode !== "play" || S.novaCd > 0 || mount.occupied || S.flying) return;
  if (S.mp < 16) { showToast("🔮 Not enough MP 法力不足", 1.4); return; }
  S.mp -= 16; S.novaCd = 6; S.swingT = 0.3; S.swingDir = player.face;
  sfx.nova();
  addRing(player.x, player.y - 18, 205, "rgba(127,212,232,0.95)");
  addRing(player.x, player.y - 18, 150, "rgba(200,240,255,0.9)");
  burst(player.x, player.y - 30, "#aee6ff", 46, 265, 0.75, 4.2);
  burst(player.x, player.y - 30, "#ffffff", 22, 180, 0.6, 3);
  for (const e of enemies) {
    if (e.dead) continue;
    if (dist(player.x, player.y, e.x, e.y) < 205 + ENEMY_TYPES[e.type].r) {
      e.slowT = 2.6;
      const { dmg, crit } = heroDamage(30 + heroLevel() * 2);
      damageEnemy(e, dmg, crit, player.x, player.y);
    }
  }
  if (!boss.dead && dist(player.x, player.y, boss.x, boss.y) < 262) {
    boss.slowT = 2.2;
    const bd = heroDamage(30 + heroLevel() * 2);
    damageBoss(bd.dmg, bd.crit);
  }
}
function usePotion() {
  if (S.mode !== "play") return;
  if (S.potions <= 0) { showToast("🧪 No potions left 没有药水了", 1.4); return; }
  if (S.hp >= S.maxHp) { showToast("❤️ HP already full 生命已满", 1.2); return; }
  S.potions--; S.hp = Math.min(S.maxHp, S.hp + 55);
  sfx.pickup();
  addFloater(player.x, player.y - 92, "+55 HP", "#6ee7a0", 21);
  burst(player.x, player.y - 40, "#6ee7a0", 18, 110, 0.7, 3.6);
}
function damageEnemy(e, dmg, crit, fromX, fromY) {
  e.hp -= dmg; e.hurtT = 0.22; e.aggro = true;
  const d = Math.max(1, dist(fromX, fromY, e.x, e.y));
  const kb = e.type === "golem" ? 6 : 30;
  moveEntity(e, (e.x - fromX) / d * kb, (e.y - fromY) / d * kb, ENEMY_TYPES[e.type].r * 0.7);
  addFloater(e.x, e.y - 64, (crit ? "CRIT " : "") + "-" + dmg,
             crit ? "#ffd166" : "#ffffff", crit ? 25 : 19);
  burst(e.x, e.y - 26, crit ? "#ffd166" : "#ff8a7a", crit ? 20 : 11, 175, 0.5, 3.8);
  sfx.hit();
  if (e.hp <= 0) killEnemy(e);
}
function killEnemy(e) {
  const t = ENEMY_TYPES[e.type];
  e.dead = true; e.respawnT = 28; e.aggro = false;
  S.kills++; S.gold += t.gold;
  const lvBefore = heroLevel(); S.xp += t.xp;
  addFloater(e.x, e.y - 92, "🪙 +" + t.gold, "#ffd166", 20);
  addFloater(e.x, e.y - 116, "+" + t.xp + " XP", "#c98aff", 17);
  burst(e.x, e.y - 26, t.color, 30, 215, 0.8, 4.6);
  burst(e.x, e.y - 26, "#ffd166", 14, 150, 0.9, 3.6);
  sfx.coin();
  if (heroLevel() > lvBefore) levelUpFx();
  if (t.elite) showToast("👑 Elite slain! Frost Golem defeated 击败精英寒冰巨像！🪙+" + t.gold, 5);
  else if (S.sideQuest === 1 && S.kills < SIDE_QUEST_KILLS)
    showToast("🌲 Rowan's quest 隐士任务：" + S.kills + " / " + SIDE_QUEST_KILLS + " monsters 怪物", 2.6);
  else if (S.sideQuest === 1 && S.kills === SIDE_QUEST_KILLS)
    showToast("🌲 Side quest complete! Return to Hermit Rowan 支线完成，回耳语森林找隐士罗文！", 5);
}
function levelUpFx() {
  sfx.levelup();
  addRing(player.x, player.y - 20, 130, "rgba(255,209,102,0.95)");
  burst(player.x, player.y - 44, "#ffd166", 42, 190, 1.0, 4.4);
  addFloater(player.x, player.y - 122, "⭐ LEVEL UP! Lv." + heroLevel(), "#ffd166", 26);
}
function hurtPlayer(dmg, fromX, fromY) {
  if (S.iframes > 0 || S.mode !== "play") return;
  S.iframes = 0.55; S.hurtT = 0.4; S.lastHurt = S.t;
  S.hp -= dmg;
  addFloater(player.x, player.y - 96, "-" + dmg, "#ff7a5c", 21);
  burst(player.x, player.y - 40, "#ff7a5c", 12, 150, 0.45, 3.6);
  const d = Math.max(1, dist(fromX, fromY, player.x, player.y));
  player.kx = (player.x - fromX) / d * 210; player.ky = (player.y - fromY) / d * 210;
  sfx.hurt();
  if (S.hp <= 0) {
    // Friendly respawn at the Guild rune circle — no progress lost.
    S.hp = S.maxHp; S.mp = S.maxMp;
    player.x = 1600; player.y = 560; player.kx = 0; player.ky = 0;
    mount.occupied = false; S.flying = false;
    for (const e of enemies) e.aggro = false;
    addRing(player.x, player.y - 20, 150, "rgba(140,110,240,0.95)");
    burst(player.x, player.y - 40, "#b45cff", 36, 180, 0.9, 4.2);
    showToast("💫 The Guild rune circle revives you 公会符文阵将你复活，任务进度保留", 5);
  }
}

/* ---------------- 6f. Per-frame combat / exploration update ---------- */
function updateCombat(dt) {
  S.atkCd = Math.max(0, S.atkCd - dt);
  S.novaCd = Math.max(0, S.novaCd - dt);
  S.swingT = Math.max(0, S.swingT - dt);
  S.hurtT = Math.max(0, S.hurtT - dt);
  S.iframes = Math.max(0, S.iframes - dt);
  S.mp = Math.min(S.maxMp, S.mp + 3.2 * dt);
  if (S.t - S.lastHurt > 6) S.hp = Math.min(S.maxHp, S.hp + 1.1 * dt);
  // Knockback slide.
  if (player.kx || player.ky) {
    moveEntity(player, player.kx * dt, player.ky * dt, 15);
    player.kx *= Math.pow(0.001, dt); player.ky *= Math.pow(0.001, dt);
    if (Math.abs(player.kx) < 4) player.kx = 0;
    if (Math.abs(player.ky) < 4) player.ky = 0;
  }
  /* Monsters: wander near home, aggro, chase, attack, leash, respawn. */
  for (const e of enemies) {
    const t = ENEMY_TYPES[e.type];
    if (e.dead) {
      e.respawnT -= dt;
      if (e.respawnT <= 0) { e.dead = false; e.hp = e.maxHp; e.x = e.hx; e.y = e.hy; }
      continue;
    }
    e.hurtT = Math.max(0, e.hurtT - dt);
    e.atkCd = Math.max(0, e.atkCd - dt);
    e.slowT = Math.max(0, e.slowT - dt);
    const dHero = dist(e.x, e.y, player.x, player.y);
    if (!e.aggro && dHero < 265) e.aggro = true;
    if (e.aggro && (dHero > 620 || dist(e.x, e.y, e.hx, e.hy) > 560)) {
      e.aggro = false; e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.5);
    }
    const slow = e.slowT > 0 ? 0.45 : 1;
    if (e.aggro) {
      e.face = player.x >= e.x ? 1 : -1;
      e.walk += dt * 9;
      if (dHero > t.r + 30) {
        const dx = (player.x - e.x) / dHero, dy = (player.y - e.y) / dHero;
        moveEntity(e, dx * t.speed * slow * dt, dy * t.speed * slow * dt, t.r * 0.7);
      } else if (e.atkCd <= 0 && !S.flying) {
        e.atkCd = 1.15;
        hurtPlayer(Math.round(t.dmg * (0.8 + Math.random() * 0.45)), e.x, e.y);
      }
    } else {
      e.wanderT -= dt;
      if (e.wanderT <= 0) { e.wanderT = 1.6 + Math.random() * 2.4; e.wanderA = Math.random() * 6.283; }
      const dx = Math.cos(e.wanderA), dy = Math.sin(e.wanderA);
      if (dist(e.x + dx * 60, e.y + dy * 60, e.hx, e.hy) < 150) {
        moveEntity(e, dx * t.speed * 0.32 * dt, dy * t.speed * 0.32 * dt, t.r * 0.7);
        e.face = dx >= 0 ? 1 : -1; e.walk += dt * 5;
      }
    }
  }
  /* Chests open when the hero walks up. */
  for (const c of CHESTS) {
    if (c.opened) continue;
    if (dist(player.x, player.y, c.x, c.y) < 62) {
      c.opened = true; S.chestsOpened++; S.gold += c.gold;
      if (c.potion) S.potions += c.potion;
      sfx.chest(); sfx.coin();
      burst(c.x, c.y - 30, "#ffd166", 34, 205, 0.95, 4.4);
      burst(c.x, c.y - 30, RARITY[c.rarity], 20, 150, 0.8, 4);
      addFloater(c.x, c.y - 84, "🪙 +" + c.gold, "#ffd166", 23);
      showToast("🎁 [" + c.rarity.toUpperCase() + "] " + c.label + " opened! 🪙+" + c.gold +
                (c.potion ? " 🧪+1 potion 药水" : ""), 4.5);
    }
  }
  /* Hermit Rowan: side quest giver in the Whisperwood. */
  if (dist(player.x, player.y, HERMIT.x, HERMIT.y) < 96) {
    if (S.sideQuest === 0) {
      S.sideQuest = 1;
      showToast("🌲 Rowan 罗文：怪物扰了森林。击败 " + SIDE_QUEST_KILLS +
                " 只怪物，我付你 " + SIDE_QUEST_GOLD + " 金币。Defeat " +
                SIDE_QUEST_KILLS + " monsters, hero.", 6);
      sfx.pickup();
    } else if (S.sideQuest === 1 && S.kills >= SIDE_QUEST_KILLS) {
      S.sideQuest = 2; S.gold += SIDE_QUEST_GOLD;
      const lvBefore = heroLevel(); S.xp += SIDE_QUEST_XP;
      sfx.deliver(); sfx.coin();
      burst(HERMIT.x, HERMIT.y - 50, "#ffd166", 30, 180, 0.9, 4.2);
      addFloater(HERMIT.x, HERMIT.y - 110, "🪙 +" + SIDE_QUEST_GOLD, "#ffd166", 23);
      if (heroLevel() > lvBefore) levelUpFx();
      showToast("🌲 Rowan 罗文：森林安静了。Side quest complete 支线完成！🪙+" +
                SIDE_QUEST_GOLD + " · +" + SIDE_QUEST_XP + " XP", 6);
    }
  }
  /* Ambient magic: the carried Dragon Egg sheds golden sparkles;
     fireflies drift around the camera at dusk. */
  if (S.carrying && S.carrying.item === "Dragon Egg" && Math.random() < 0.75)
    particles.push({ x: player.x + (Math.random() * 70 - 35), y: player.y - 30 + (Math.random() * 50 - 25),
      vx: Math.random() * 30 - 15, vy: -26 - Math.random() * 30,
      life: 0.9, maxLife: 0.9, color: "#ffc93f", size: 3.4 });
  if (Math.random() < 0.35)
    particles.push({ x: cam.x + (Math.random() * VW - VW / 2), y: cam.y + (Math.random() * VH - VH / 2),
      vx: Math.random() * 22 - 11, vy: -9 - Math.random() * 14,
      life: 2.2, maxLife: 2.2, color: "#ffe9a8", size: 2.2 });
  updateFx(dt);
}
function updateFx(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 130 * dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i];
    f.life -= dt; f.y -= 46 * dt;
    if (f.life <= 0) floaters.splice(i, 1);
  }
  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i];
    r.life -= dt; r.r += (r.maxR - r.r) * Math.min(1, dt * 9);
    if (r.life <= 0) rings.splice(i, 1);
  }
}
function resetCombat() {
  for (const e of enemies) { e.dead = false; e.hp = e.maxHp; e.x = e.hx; e.y = e.hy; e.aggro = false; }
  for (const c of CHESTS) c.opened = false;
  particles.length = 0; floaters.length = 0; rings.length = 0;
}

/* ---------------- 6g. Combat rendering ---------------- */
function drawForestFloor(ox, oy) {
  const x = FOREST.x0 - ox, y = FOREST.y0 - oy;
  const w = FOREST.x1 - FOREST.x0, h = FOREST.y1 - FOREST.y0;
  if (x > VW + 60 || y > VH + 60 || x + w < -60 || y + h < -60) return;
  const g = ctx.createRadialGradient(x + w / 2, y + h / 2, 80, x + w / 2, y + h / 2, w * 0.62);
  g.addColorStop(0, "rgba(38,84,66,0.55)"); g.addColorStop(0.75, "rgba(38,84,66,0.38)");
  g.addColorStop(1, "rgba(38,84,66,0)");
  ctx.fillStyle = g; rr2(x, y, w, h, 90); ctx.fill();
  // Glowing mushrooms + magic flowers (deterministic scatter).
  for (let i = 0; i < 70; i++) {
    const mx = FOREST.x0 + ((i * 173.3) % w) - ox, my = FOREST.y0 + ((i * 97.7) % h) - oy;
    if (mx < -20 || mx > VW + 20 || my < -20 || my > VH + 20) continue;
    const tw = 0.55 + 0.45 * Math.sin(S.t * 2.6 + i * 1.9);
    ctx.globalAlpha = tw;
    ctx.fillStyle = i % 3 ? "#8ef2c8" : "#c98aff";
    ctx.beginPath(); ctx.arc(mx, my, 3.4, 0, 6.29); ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Forest name plate at its west entrance.
  const lx = 2385 - ox, ly = 545 - oy;
  if (lx > -220 && lx < VW + 220 && ly > -60 && ly < VH + 60) {
    const label = "🌲 Whisperwood · 耳语森林";
    ctx.font = "700 18px 'Segoe UI', system-ui, 'Microsoft YaHei', sans-serif";
    const tw2 = ctx.measureText(label).width + 30;
    ctx.fillStyle = "rgba(18,42,34,0.88)"; rr2(lx - tw2 / 2, ly - 18, tw2, 36, 18); ctx.fill();
    ctx.strokeStyle = "rgba(142,242,200,0.8)"; ctx.lineWidth = 2; ctx.stroke();
    text(label, lx, ly + 1, 18, "#c8ffe2", "center", 700);
  }
}
function drawChest(c, ox, oy) {
  const x = c.x - ox, y = c.y - oy;
  if (x < -80 || x > VW + 80 || y < -90 || y > VH + 80) return;
  if (!c.opened) { // rarity glow beacon so explorers spot it
    const g = ctx.createRadialGradient(x, y - 16, 4, x, y - 16, 74);
    g.addColorStop(0, RARITY[c.rarity] + "55"); g.addColorStop(1, RARITY[c.rarity] + "00");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 16, 74, 0, 6.29); ctx.fill();
    const bob = Math.sin(S.t * 3 + c.x * 0.01) * 4;
    text("✦", x, y - 66 + bob, 20, RARITY[c.rarity], "center", 400);
  }
  shadowEllipse(x, y + 14, 34, 10, 0.3);
  ctx.fillStyle = "#7a4a26"; rr2(x - 30, y - 22, 60, 36, 7); ctx.fill();
  ctx.fillStyle = c.opened ? "#5d3a1e" : "#96602f";
  if (c.opened) { rr2(x - 32, y - 44, 60, 16, 7); ctx.fill(); }        // lid thrown back
  else { ctx.beginPath(); ctx.ellipse(x, y - 20, 30, 15, 0, Math.PI, 0); ctx.fill(); }
  ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(x - 30, y - 8); ctx.lineTo(x + 30, y - 8); ctx.stroke();
  ctx.fillStyle = "#ffd166"; rr2(x - 7, y - 16, 14, 17, 4); ctx.fill();
  ctx.fillStyle = "#7a4a00"; ctx.beginPath(); ctx.arc(x, y - 8, 3.4, 0, 6.29); ctx.fill();
  if (!c.opened && S.mode === "play" && dist(player.x, player.y, c.x, c.y) < 150)
    text("🎁 Treasure chest 宝箱 — walk up 打开", x, y - 92, 15, "#ffe9b0", "center", 700);
}
function drawHermitCamp(ox, oy) {
  const x = HERMIT.x - ox, y = HERMIT.y - oy;
  if (x < -240 || x > VW + 240 || y < -240 || y > VH + 240) return;
  // Tent.
  shadowEllipse(x + 78, y + 26, 62, 15, 0.28);
  ctx.fillStyle = "#5d6e46";
  ctx.beginPath(); ctx.moveTo(x + 26, y + 24); ctx.lineTo(x + 80, y - 58); ctx.lineTo(x + 134, y + 24);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#42522f";
  ctx.beginPath(); ctx.moveTo(x + 62, y + 24); ctx.lineTo(x + 80, y - 22); ctx.lineTo(x + 98, y + 24);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(245,248,255,0.9)";
  ctx.beginPath(); ctx.moveTo(x + 62, y - 34); ctx.lineTo(x + 80, y - 58); ctx.lineTo(x + 98, y - 34);
  ctx.lineTo(x + 88, y - 28); ctx.lineTo(x + 72, y - 28); ctx.closePath(); ctx.fill();
  // Campfire with animated flame + light pool.
  const fx = x + 34, fy = y + 34;
  const g = ctx.createRadialGradient(fx, fy - 12, 4, fx, fy - 12, 118);
  g.addColorStop(0, "rgba(255,170,70,0.42)"); g.addColorStop(1, "rgba(255,170,70,0)");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(fx, fy - 12, 118, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#5d3a1e"; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(fx - 18, fy + 8); ctx.lineTo(fx + 18, fy - 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(fx + 18, fy + 8); ctx.lineTo(fx - 18, fy - 2); ctx.stroke();
  const fl = 1 + Math.sin(S.t * 11) * 0.16;
  ctx.fillStyle = "#ff8a3c";
  ctx.beginPath(); ctx.ellipse(fx, fy - 14 * fl, 13, 21 * fl, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#ffd166";
  ctx.beginPath(); ctx.ellipse(fx, fy - 10 * fl, 7.5, 13 * fl, 0, 0, 6.29); ctx.fill();
  // The hermit himself, with a side-quest marker.
  drawPerson(x, y, { coat: "#5d6e46", cloak: "#42522f", scarf: "#e8d9b0",
    hat: true, hatColor: "#5d6e46", face: -1, moving: false,
    name: "Rowan · Hermit 隐士罗文", scale: 1.02 });
  const mark = S.sideQuest === 2 ? "✓" : (S.sideQuest === 1 && S.kills >= SIDE_QUEST_KILLS) ? "?" : "!";
  const bob = Math.sin(S.t * 3.6) * 5;
  ctx.fillStyle = S.sideQuest === 2 ? "#6ee7a0" : "#8ef2c8";
  ctx.beginPath(); ctx.arc(x, y - 132 + bob, 16, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#1e4634"; ctx.lineWidth = 2.6; ctx.stroke();
  text(mark, x, y - 131 + bob, 22, "#14352a", "center", 900);
}
function drawEnemy(e, ox, oy) {
  if (e.dead) return;
  const t = ENEMY_TYPES[e.type];
  const x = e.x - ox, y = e.y - oy;
  if (x < -110 || x > VW + 110 || y < -130 || y > VH + 110) return;
  const flash = e.hurtT > 0;
  const body = flash ? "#ffffff" : t.color;
  shadowEllipse(x, y + 6, t.r * 1.05, t.r * 0.34, 0.3);
  if (e.type === "slime") {
    const sq = 1 + Math.sin(e.walk * 2.2) * 0.13;
    ctx.fillStyle = body; ctx.globalAlpha = 0.92;
    ctx.beginPath(); ctx.ellipse(x, y - 17 * sq, 27 / sq, 21 * sq, 0, 0, 6.29); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.beginPath(); ctx.ellipse(x - 9, y - 27 * sq, 8, 5.5, -0.5, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#173d22";
    ctx.beginPath(); ctx.arc(x + e.face * 7 - 7, y - 19 * sq, 3, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(x + e.face * 7 + 7, y - 19 * sq, 3, 0, 6.29); ctx.fill();
  } else if (e.type === "wolf") {
    ctx.save(); ctx.translate(x, y); ctx.scale(e.face, 1);
    const run = Math.sin(e.walk * 2) * 9;
    ctx.strokeStyle = flash ? "#fff" : "#7d95ab"; ctx.lineWidth = 6.5; ctx.lineCap = "round";
    for (const [lx, ph] of [[20, 0], [20, 1], [-20, 1], [-20, 0]]) {
      ctx.beginPath(); ctx.moveTo(lx, -14);
      ctx.lineTo(lx + run * (ph ? 1 : -1), 4); ctx.stroke();
    }
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(0, -24, 34, 17, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = "rgba(245,248,255,0.85)";
    ctx.beginPath(); ctx.ellipse(-2, -36, 26, 9, 0, 0, 6.29); ctx.fill();   // frosty back
    ctx.fillStyle = body; rr2(24, -42, 27, 19, 8); ctx.fill();              // head
    ctx.beginPath(); ctx.moveTo(28, -42); ctx.lineTo(32, -56); ctx.lineTo(38, -42); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#e63946"; ctx.beginPath(); ctx.arc(41, -34, 3.2, 0, 6.29); ctx.fill(); // eye
    ctx.fillStyle = "#2b2b33"; ctx.beginPath(); ctx.arc(51, -30, 3.4, 0, 6.29); ctx.fill(); // nose
    ctx.strokeStyle = flash ? "#fff" : "#7d95ab"; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-32, -28);
    ctx.quadraticCurveTo(-48, -38 + Math.sin(e.walk) * 5, -52, -20); ctx.stroke();          // tail
    ctx.restore();
  } else if (e.type === "golem") {
    const bob = Math.sin(e.walk) * 3;
    ctx.fillStyle = flash ? "#fff" : "#5d93a8";
    rr2(x - 30, y - 34 + bob, 24, 36, 9); ctx.fill();                        // legs
    rr2(x + 8, y - 34 - bob, 24, 36, 9); ctx.fill();
    const g = ctx.createLinearGradient(0, y - 118, 0, y - 30);
    g.addColorStop(0, flash ? "#ffffff" : "#a8e2f2"); g.addColorStop(1, flash ? "#fff" : "#5d93a8");
    ctx.fillStyle = g; rr2(x - 42, y - 118 + bob, 84, 88, 20); ctx.fill();   // torso
    ctx.fillStyle = flash ? "#fff" : "#7fb8cc";
    rr2(x - 66, y - 104 + bob, 26, 66, 13); ctx.fill();                      // arms
    rr2(x + 40, y - 104 - bob, 26, 66, 13); ctx.fill();
    ctx.fillStyle = flash ? "#fff" : "#c9eef9"; rr2(x - 21, y - 146 + bob, 42, 34, 11); ctx.fill(); // head
    ctx.fillStyle = "#2b6f8e";                                               // ice crown spikes
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(x + i * 15 - 6, y - 144 + bob);
      ctx.lineTo(x + i * 15, y - 168 + bob - (i === 0 ? 8 : 0));
      ctx.lineTo(x + i * 15 + 6, y - 144 + bob); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "#e63946";                                               // glowing eyes
    ctx.beginPath(); ctx.arc(x - 10, y - 128 + bob, 4.2, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 10, y - 128 + bob, 4.2, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#b45cff";                                               // arcane core
    const pulse = 1 + Math.sin(S.t * 4.5) * 0.18;
    ctx.beginPath(); ctx.arc(x, y - 76 + bob, 11 * pulse, 0, 6.29); ctx.fill();
    ctx.strokeStyle = "#e6ccff"; ctx.lineWidth = 2.6; ctx.stroke();
    text("👑 ELITE 精英", x, y - 186 + bob, 16, "#ffd166", "center", 900);
  } else { // goblin / skeleton: little humanoids
    const skel = e.type === "skeleton";
    drawPerson(x, y, { coat: flash ? "#ffffff" : (skel ? "#d8d2c2" : t.color),
      cloak: flash ? "#fff" : (skel ? "#8a8474" : shade(t.color, -42)),
      scarf: skel ? "#3a3a44" : "#a83a32", hat: e.type === "goblin", hatColor: "#6e8f3e",
      hair: skel ? "#e8e4d8" : shade(t.color, -30),
      face: e.face, walk: e.walk, moving: e.aggro, scale: 0.96 });
    if (!skel) { // pointy goblin ears
      ctx.fillStyle = flash ? "#fff" : "#7fae4c";
      ctx.beginPath(); ctx.moveTo(x - 10, y - 60); ctx.lineTo(x - 27, y - 68); ctx.lineTo(x - 10, y - 50); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 10, y - 60); ctx.lineTo(x + 27, y - 68); ctx.lineTo(x + 10, y - 50); ctx.closePath(); ctx.fill();
    }
    if (t.icon) text(t.icon, x, y - 84, 24, "#fff", "center", 400);
    // Weapon in hand.
    ctx.strokeStyle = skel ? "#d7e3f2" : "#c9a06b"; ctx.lineWidth = 4.4; ctx.lineCap = "round";
    const wx = x + e.face * 19, wy = y - 30 + Math.sin(e.walk) * 3;
    ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + e.face * 17, wy - 19); ctx.stroke();
  }
  if (e.slowT > 0) text("❄", x + t.r, y - 52, 17, "#aee6ff", "center", 400);
  /* Nameplate + HP bar (always for the elite, once hurt/aggro else). */
  if (t.elite || e.hp < e.maxHp || e.aggro) {
    const w = t.elite ? 118 : 82, topY = y - (t.elite ? 172 : 96);
    const label = t.name + " Lv." + t.lv + " " + t.cn;
    ctx.font = "700 13px 'Segoe UI', system-ui, 'Microsoft YaHei', sans-serif";
    const tw = ctx.measureText(label).width + 18;
    ctx.fillStyle = "rgba(24,30,58,0.8)"; rr2(x - tw / 2, topY - 24, tw, 22, 11); ctx.fill();
    text(label, x, topY - 12, 13, t.elite ? "#ffd166" : "#ffb3a3", "center", 700);
    ctx.fillStyle = "rgba(10,14,34,0.88)"; rr2(x - w / 2, topY + 2, w, 10, 5); ctx.fill();
    const frac = clamp(e.hp / e.maxHp, 0, 1);
    ctx.fillStyle = frac > 0.45 ? "#e63946" : "#ff7a3c";
    rr2(x - w / 2 + 1.5, topY + 3.5, Math.max(4, (w - 3) * frac), 7, 3.5); ctx.fill();
    if (t.elite) text(e.hp + " / " + e.maxHp, x, topY + 22, 12.5, "#ffffff", "center", 800);
  }
}
function drawFx(ox, oy) {
  for (const r of rings) {
    ctx.globalAlpha = clamp(r.life / 0.55, 0, 1) * 0.9;
    ctx.strokeStyle = r.color; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(r.x - ox, r.y - oy, r.r, r.r * 0.62, 0, 0, 6.29); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  for (const p of particles) {
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x - ox, p.y - oy, p.size, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of floaters) {
    ctx.globalAlpha = clamp(f.life / 0.5, 0, 1);
    ctx.font = "900 " + f.size + "px 'Segoe UI', system-ui, 'Microsoft YaHei', sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.lineWidth = 4; ctx.strokeStyle = "rgba(16,20,44,0.85)";
    ctx.strokeText(f.str, f.x - ox, f.y - oy);
    ctx.fillStyle = f.color; ctx.fillText(f.str, f.x - ox, f.y - oy);
  }
  ctx.globalAlpha = 1;
}
/* Sword-swing arc in front of the hero while S.swingT runs. */
function drawSwing(ox, oy) {
  if (S.swingT <= 0 || mount.occupied) return;
  const x = player.x - ox, y = player.y - oy - 34;
  const p = 1 - S.swingT / 0.3;
  ctx.save(); ctx.translate(x, y); ctx.scale(S.swingDir, 1);
  ctx.globalAlpha = 0.85 * (1 - p * 0.6);
  ctx.strokeStyle = "#eaf4ff"; ctx.lineWidth = 9; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(14, 0, 56, -1.9 + p * 2.6, -0.7 + p * 2.6); ctx.stroke();
  ctx.strokeStyle = "rgba(127,212,232,0.8)"; ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.arc(14, 0, 68, -1.8 + p * 2.6, -0.8 + p * 2.6); ctx.stroke();
  ctx.restore(); ctx.globalAlpha = 1;
}
/* Golden aura + orbiting sparkles around the carried Dragon Egg. */
function drawEggAura(ox, oy) {
  if (!S.carrying || S.carrying.item !== "Dragon Egg") return;
  const x = player.x - ox, y = player.y - oy - 36;
  const pulse = 1 + Math.sin(S.t * 4.2) * 0.14;
  const g = ctx.createRadialGradient(x, y, 6, x, y, 118 * pulse);
  g.addColorStop(0, "rgba(255,190,60,0.42)"); g.addColorStop(0.55, "rgba(255,150,40,0.18)");
  g.addColorStop(1, "rgba(255,150,40,0)");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 118 * pulse, 0, 6.29); ctx.fill();
  const beam = ctx.createLinearGradient(x, y - 340, x, y);   // egg resonance pillar
  beam.addColorStop(0, "rgba(255,201,63,0)"); beam.addColorStop(1, "rgba(255,201,63,0.36)");
  ctx.fillStyle = beam; ctx.fillRect(x - 13, y - 340, 26, 340);
  for (let i = 0; i < 9; i++) {
    const a = S.t * 2.4 + i / 9 * 6.283;
    text("✦", x + Math.cos(a) * 62, y + Math.sin(a) * 40, 16, "#ffd166", "center", 400);
  }
}
