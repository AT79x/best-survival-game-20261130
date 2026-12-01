// PULAU TERPENCIL — the world: terrain, gathering, crafting, day/night,
// threats, win/lose. All logic, no drawing (see render.js).
import {
  AXE_DAMAGE, BOAR, COSTS, DAY_LEN, DAYS, EAT, ESCAPE_DAY, ISLAND_CX, ISLAND_CY,
  ISLAND_RX, ISLAND_RY, PLAYER, PUNCH_DAMAGE, SNAKE, SNAKE_TORCH_KEEPOUT,
  STEP, TORCH_RADIUS, WARM_RADIUS, WORLD_H, WORLD_W,
} from './config.js';
import { clamp, dist } from './rng.js';

export const EVENT_NONE = 0;
export const EVENT_HURT = 1;
export const EVENT_WIN = 2;
export const EVENT_OVER = 4;
export const EVENT_DAY = 8;
export const EVENT_NIGHT = 16;
export const EVENT_GATHER = 32;
export const EVENT_CRAFT = 64;

export const KIND_PALM = 'palm';
export const KIND_BUSH = 'bush';
export const KIND_COCONUT = 'coconut';
export const KIND_FISH = 'fish';
export const KIND_BOAR = 'boar';
export const KIND_SNAKE = 'snake';
export const KIND_CAMPFIRE = 'campfire';
export const KIND_HUT = 'hut';
export const KIND_SIGNAL = 'signal';
export const KIND_RAFT = 'raft';

/** Superellipse value: <0.78 grass, 0.78..1 sand, >1 sea, 1..1.12 shallow. */
export function landValue(x, y) {
  const dx = (x - ISLAND_CX) / ISLAND_RX;
  const dy = (y - ISLAND_CY) / ISLAND_RY;
  return Math.pow(Math.abs(dx), 2.4) + Math.pow(Math.abs(dy), 2.4);
}

export function zoneAt(x, y) {
  const v = landValue(x, y);
  if (v > 1.12) return 'sea';
  if (v > 1) return 'shallow';
  if (v > 0.78) return 'sand';
  return 'grass';
}

function randomLandPoint(rng, zone) {
  for (let i = 0; i < 60; i += 1) {
    const x = 120 + rng() * (WORLD_W - 240);
    const y = 120 + rng() * (WORLD_H - 240);
    if (zoneAt(x, y) === zone) return { x, y };
  }
  return { x: ISLAND_CX, y: ISLAND_CY };
}

export function createWorld(rng) {
  const state = {
    rng,
    day: 1,
    time: 8, // seconds into the current day (day starts at dawn)
    player: {
      x: ISLAND_CX, y: ISLAND_CY + 600, hp: PLAYER.hp, hunger: PLAYER.hunger,
      thirst: PLAYER.thirst, facing: -Math.PI / 2, attackCd: 0, swingT: 0,
      gatherCd: 0, moving: false, hurtT: 0,
    },
    inv: { wood: 0, fruit: 0, coconut: 0, fish: 0, meat: 0 },
    tools: { axe: false, torch: false },
    palms: [],
    bushes: [],
    coconuts: [],
    fish: [],
    boars: [],
    snakes: [],
    structures: [],
    particles: [],
    floats: [],
    stats: { gathered: 0, crafted: 0, boarsKilled: 0, snakesKilled: 0, eaten: 0, daysSurvived: 0 },
    banner: null,
    bannerT: 0,
    shake: 0,
    over: false,
    won: false,
    timeScale: 1,
    elapsed: 0,
    nightAnnounced: false,
  };

  // The camp the player starts at: one campfire already lit.
  state.structures.push({
    kind: KIND_CAMPFIRE, x: ISLAND_CX + 90, y: ISLAND_CY + 600, lit: true, built: true,
  });
  state.structures.push({
    kind: KIND_HUT, x: ISLAND_CX - 110, y: ISLAND_CY + 560, lit: false, built: false,
  });

  function dayRow() { return DAYS[state.day - 1]; }
  function nightLen() { return dayRow().nightLen; }
  function dayTotal() { return DAY_LEN + nightLen(); }
  function isNight() { return state.time >= DAY_LEN; }
  function nightFactor() {
    if (!isNight()) return 0;
    const t = (state.time - DAY_LEN) / nightLen();
    return Math.min(1, Math.min(t * 4, (1 - t) * 4 + 0.4));
  }

  function spawnPalms(n) {
    for (let i = 0; i < n; i += 1) {
      const p = randomLandPoint(rng, 'grass');
      if (dist(p.x, p.y, state.player.x, state.player.y) < 160) continue;
      state.palms.push({ kind: KIND_PALM, x: p.x, y: p.y, hp: 3, sway: rng() * Math.PI * 2, hasCoconut: rng() < 0.7 });
    }
  }
  function spawnBushes(n) {
    for (let i = 0; i < n; i += 1) {
      const p = randomLandPoint(rng, 'grass');
      state.bushes.push({ kind: KIND_BUSH, x: p.x, y: p.y, fruit: 3, regrow: 0 });
    }
  }
  function spawnCoconuts(n) {
    for (let i = 0; i < n; i += 1) {
      const p = randomLandPoint(rng, 'sand');
      state.coconuts.push({ kind: KIND_COCONUT, x: p.x, y: p.y });
    }
  }
  function spawnFish(n) {
    for (let i = 0; i < n; i += 1) {
      const p = randomLandPoint(rng, 'shallow');
      state.fish.push({ kind: KIND_FISH, x: p.x, y: p.y, vx: 0, vy: 0, dir: rng() * Math.PI * 2 });
    }
  }
  function spawnBoar(nearX, nearY) {
    const p = nearX !== undefined
      ? { x: nearX, y: nearY }
      : randomLandPoint(rng, 'grass');
    state.boars.push({
      kind: KIND_BOAR, x: p.x, y: p.y, hp: BOAR.hp, vx: 0, vy: 0,
      mode: 'wander', modeT: 1 + rng() * 3, dir: rng() * Math.PI * 2,
      attackCd: 0, hurtT: 0,
    });
  }
  function spawnSnake(nearX, nearY) {
    const a = rng() * Math.PI * 2;
    const d = 380 + rng() * 220;
    const x = nearX !== undefined ? nearX : state.player.x + Math.cos(a) * d;
    const y = nearY !== undefined ? nearY : state.player.y + Math.sin(a) * d;
    if (zoneAt(x, y) === 'sea') return;
    state.snakes.push({
      kind: KIND_SNAKE, x, y, hp: SNAKE.hp, vx: 0, vy: 0,
      attackCd: 0, hurtT: 0, slither: rng() * Math.PI * 2,
    });
  }

  spawnPalms(dayRow().palms);
  spawnBushes(dayRow().bushes);
  spawnCoconuts(9);
  spawnFish(7);
  spawnBoar();

  function addFloat(x, y, text, color) {
    state.floats.push({ x, y, text, color: color || '#ffffff', life: 1.1, maxLife: 1.1 });
  }
  function addParticles(x, y, n, color, speed) {
    for (let i = 0; i < n; i += 1) {
      const a = rng() * Math.PI * 2;
      const sp = (speed || 120) * (0.4 + rng() * 0.8);
      state.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
        life: 0.5 + rng() * 0.5, maxLife: 1, size: 2 + rng() * 3, color,
      });
    }
  }

  function nearWarm() {
    for (const s of state.structures) {
      if (!s.built) continue;
      if (s.kind === KIND_CAMPFIRE && s.lit && dist(state.player.x, state.player.y, s.x, s.y) < WARM_RADIUS) return true;
      if (s.kind === KIND_HUT && dist(state.player.x, state.player.y, s.x, s.y) < WARM_RADIUS) return true;
    }
    return false;
  }

  function hurtPlayer(amount, cause) {
    const p = state.player;
    if (p.hurtT > 0) return false;
    p.hp = Math.max(0, p.hp - amount);
    p.hurtT = 0.5;
    state.shake = 6;
    addFloat(p.x, p.y - 26, `-${amount} ${cause}`, '#f87171');
    return true;
  }

  function gather() {
    const p = state.player;
    if (p.gatherCd > 0) return EVENT_NONE;
    let best = null;
    let bestD = PLAYER.gatherRange;
    const consider = (e, d) => { if (d < bestD) { bestD = d; best = e; } };
    for (const palm of state.palms) consider(palm, dist(p.x, p.y, palm.x, palm.y));
    for (const bush of state.bushes) consider(bush, dist(p.x, p.y, bush.x, bush.y));
    for (const c of state.coconuts) consider(c, dist(p.x, p.y, c.x, c.y));
    for (const f of state.fish) consider(f, dist(p.x, p.y, f.x, f.y));
    if (!best) return EVENT_NONE;
    p.gatherCd = 0.35;
    const axeBonus = state.tools.axe ? 1 : 0;
    if (best.kind === KIND_PALM) {
      const wood = 1 + axeBonus;
      state.inv.wood += wood;
      best.hp -= 1 + axeBonus;
      addParticles(best.x, best.y - 30, 6, '#a16207', 90);
      addFloat(best.x, best.y - 44, `+${wood} kayu`, '#fbbf24');
      if (best.hp <= 0) {
        state.inv.wood += 2;
        if (best.hasCoconut) { state.inv.coconut += 1; addFloat(best.x, best.y - 62, '+1 kelapa', '#fde68a'); }
        addParticles(best.x, best.y - 20, 14, '#78350f', 160);
        state.palms.splice(state.palms.indexOf(best), 1);
      }
      state.stats.gathered += 1;
      return EVENT_GATHER;
    }
    if (best.kind === KIND_BUSH) {
      if (best.fruit <= 0) { addFloat(best.x, best.y - 30, 'Belum berbuah…', '#d1d5db'); return EVENT_NONE; }
      best.fruit -= 1;
      best.regrow = 20;
      state.inv.fruit += 1;
      addParticles(best.x, best.y - 14, 5, '#ef4444', 70);
      addFloat(best.x, best.y - 30, '+1 buah', '#f87171');
      state.stats.gathered += 1;
      return EVENT_GATHER;
    }
    if (best.kind === KIND_COCONUT) {
      state.inv.coconut += 1;
      addFloat(best.x, best.y - 20, '+1 kelapa', '#fde68a');
      state.coconuts.splice(state.coconuts.indexOf(best), 1);
      state.stats.gathered += 1;
      return EVENT_GATHER;
    }
    if (best.kind === KIND_FISH) {
      state.inv.fish += 1;
      addParticles(best.x, best.y, 8, '#7dd3fc', 110);
      addFloat(best.x, best.y - 20, '+1 ikan', '#7dd3fc');
      state.fish.splice(state.fish.indexOf(best), 1);
      state.stats.gathered += 1;
      return EVENT_GATHER;
    }
    return EVENT_NONE;
  }

  function eat(kind) {
    const p = state.player;
    if (state.inv[kind] <= 0) return EVENT_NONE;
    const e = EAT[kind];
    state.inv[kind] -= 1;
    p.hunger = clamp(p.hunger + e.hunger, 0, 100);
    p.thirst = clamp(p.thirst + e.thirst, 0, 100);
    p.hp = clamp(p.hp + e.hp, 0, 100);
    addFloat(p.x, p.y - 30, kind === 'coconut' ? 'Segar!' : 'Nyam!', '#4ade80');
    state.stats.eaten += 1;
    return EVENT_GATHER;
  }

  function canAfford(cost) {
    return Object.entries(cost).every(([k, v]) => state.inv[k] >= v);
  }
  function pay(cost) {
    for (const [k, v] of Object.entries(cost)) state.inv[k] -= v;
  }

  function craft(kind, cost, label) {
    const p = state.player;
    if (!canAfford(cost)) {
      addFloat(p.x, p.y - 30, 'Bahan kurang!', '#f87171');
      return EVENT_NONE;
    }
    pay(cost);
    state.stats.crafted += 1;
    addParticles(p.x, p.y - 10, 12, '#fbbf24', 130);
    addFloat(p.x, p.y - 34, label, '#fbbf24');
    return EVENT_CRAFT;
  }

  function buildStructure(kind, cost, label) {
    const p = state.player;
    if (!canAfford(cost)) {
      addFloat(p.x, p.y - 30, 'Bahan kurang!', '#f87171');
      return EVENT_NONE;
    }
    pay(cost);
    state.structures.push({ kind, x: p.x + 40, y: p.y + 30, lit: kind === KIND_CAMPFIRE, built: true });
    state.stats.crafted += 1;
    addParticles(p.x + 40, p.y + 30, 16, '#fb923c', 150);
    addFloat(p.x, p.y - 34, label, '#fb923c');
    return EVENT_CRAFT;
  }

  function attack() {
    const p = state.player;
    if (p.attackCd > 0) return EVENT_NONE;
    p.attackCd = PLAYER.attackCooldown;
    p.swingT = 0.25;
    const dmg = state.tools.axe ? AXE_DAMAGE : PUNCH_DAMAGE;
    let hit = false;
    const tryHit = (e, range) => {
      const d = dist(p.x, p.y, e.x, e.y);
      if (d > range + 14) return;
      const ang = Math.atan2(e.y - p.y, e.x - p.x);
      let diff = Math.abs(ang - p.facing);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff > PLAYER.attackArc) return;
      e.hp -= dmg;
      e.hurtT = 0.3;
      const kb = 220;
      e.vx = Math.cos(ang) * kb;
      e.vy = Math.sin(ang) * kb;
      addParticles(e.x, e.y - 10, 8, '#fca5a5', 140);
      hit = true;
    };
    for (const b of state.boars) tryHit(b, PLAYER.attackRange);
    for (const s of state.snakes) tryHit(s, PLAYER.attackRange);
    return hit ? EVENT_GATHER : EVENT_NONE;
  }

  function stepBoar(b, dt) {
    const p = state.player;
    b.attackCd = Math.max(0, b.attackCd - dt);
    b.hurtT = Math.max(0, b.hurtT - dt);
    const d = dist(b.x, b.y, p.x, p.y);
    if (b.mode === 'charge' && d > BOAR.aggro * 1.4) b.mode = 'wander';
    if (b.mode === 'wander') {
      b.modeT -= dt;
      if (b.modeT <= 0) { b.modeT = 1 + state.rng() * 3; b.dir = state.rng() * Math.PI * 2; }
      b.x += Math.cos(b.dir) * BOAR.speed * 0.4 * dt;
      b.y += Math.sin(b.dir) * BOAR.speed * 0.4 * dt;
      if (d < BOAR.aggro) { b.mode = 'charge'; }
    } else {
      const ang = Math.atan2(p.y - b.y, p.x - b.x);
      const sp = d < 120 ? BOAR.chargeSpeed : BOAR.speed;
      b.x += Math.cos(ang) * sp * dt;
      b.y += Math.sin(ang) * sp * dt;
      if (d < BOAR.attackRange && b.attackCd <= 0) {
        b.attackCd = BOAR.cooldown;
        if (hurtPlayer(BOAR.damage, 'babi hutan!')) return EVENT_HURT;
      }
    }
    b.x += b.vx * dt; b.y += b.vy * dt;
    b.vx *= 0.86; b.vy *= 0.86;
    if (zoneAt(b.x, b.y) === 'sea' || zoneAt(b.x, b.y) === 'shallow') {
      b.x -= b.vx * dt * 2; b.y -= b.vy * dt * 2; b.dir += Math.PI;
    }
    b.x = clamp(b.x, 60, WORLD_W - 60);
    b.y = clamp(b.y, 60, WORLD_H - 60);
    return EVENT_NONE;
  }

  function stepSnake(s, dt) {
    const p = state.player;
    s.attackCd = Math.max(0, s.attackCd - dt);
    s.hurtT = Math.max(0, s.hurtT - dt);
    s.slither += dt * 6;
    const d = dist(s.x, s.y, p.x, p.y);
    const torchKeepsOut = state.tools.torch && d < SNAKE_TORCH_KEEPOUT;
    const ang = Math.atan2(p.y - s.y, p.x - s.x);
    if (torchKeepsOut) {
      s.x -= Math.cos(ang) * SNAKE.speed * dt;
      s.y -= Math.sin(ang) * SNAKE.speed * dt;
    } else {
      s.x += Math.cos(ang) * SNAKE.speed * dt;
      s.y += Math.sin(ang) * SNAKE.speed * dt;
    }
    s.x += s.vx * dt; s.y += s.vy * dt;
    s.vx *= 0.86; s.vy *= 0.86;
    if (d < SNAKE.attackRange && s.attackCd <= 0 && !torchKeepsOut) {
      s.attackCd = SNAKE.cooldown;
      if (hurtPlayer(SNAKE.damage, 'ular!')) return EVENT_HURT;
    }
    return EVENT_NONE;
  }

  function step(dt, input, keys) {
    if (state.over || state.won) return EVENT_NONE;
    let events = EVENT_NONE;
    const p = state.player;
    const row = dayRow();
    const night = isNight();

    // --- clock ---
    const prevTime = state.time;
    state.time += dt;
    state.elapsed += dt;
    if (state.time >= dayTotal()) {
      state.time = 0;
      state.day += 1;
      state.stats.daysSurvived += 1;
      state.nightAnnounced = false;
      if (state.day > ESCAPE_DAY) {
        // Survived 5 days without escaping: the island keeps you.
        state.over = true;
        return EVENT_OVER;
      }
      const next = DAYS[state.day - 1];
      spawnPalms(Math.max(0, next.palms - state.palms.length));
      spawnBushes(Math.max(0, next.bushes - state.bushes.length));
      for (let i = state.boars.length; i < next.boars; i += 1) spawnBoar();
      addFloat(p.x, p.y - 40, `HARI ${state.day}`, '#fbbf24');
      events |= EVENT_DAY;
    }
    if (!night && state.time >= DAY_LEN && prevTime < DAY_LEN) {
      state.nightAnnounced = true;
      const next = row;
      for (let i = state.snakes.length; i < next.snakes; i += 1) spawnSnake();
      addFloat(p.x, p.y - 40, 'MALAM TIBA — cari api!', '#c4b5fd');
      events |= EVENT_NIGHT;
    }
    if (night && state.time >= dayTotal()) state.snakes.length = 0;

    // --- movement ---
    const dir = input.direction();
    p.moving = dir.x !== 0 || dir.y !== 0;
    if (p.moving) {
      const nx = p.x + dir.x * PLAYER.speed * dt;
      const ny = p.y + dir.y * PLAYER.speed * dt;
      p.facing = Math.atan2(dir.y, dir.x);
      const tryMove = (x, y) => zoneAt(x, y) !== 'sea';
      if (tryMove(nx, p.y)) p.x = nx;
      if (tryMove(p.x, ny)) p.y = ny;
      p.x = clamp(p.x, 40, WORLD_W - 40);
      p.y = clamp(p.y, 40, WORLD_H - 40);
    }
    p.attackCd = Math.max(0, p.attackCd - dt);
    p.swingT = Math.max(0, p.swingT - dt);
    p.gatherCd = Math.max(0, p.gatherCd - dt);
    p.hurtT = Math.max(0, p.hurtT - dt);
    state.shake = Math.max(0, state.shake - dt * 30);
    state.bannerT = Math.max(0, state.bannerT - dt);

    // --- keys ---
    for (const k of keys) {
      if (k === 'e') events |= gather();
      else if (k === ' ') events |= attack();
      else if (k === '1') events |= eat('fruit');
      else if (k === '2') events |= eat('coconut');
      else if (k === '3') events |= eat('fish');
      else if (k === '4') events |= eat('meat');
      else if (k === 'k' && !state.tools.axe) {
        const e = craft('axe', COSTS.axe, 'Kapak dibuat!');
        if (e) state.tools.axe = true;
        events |= e;
      } else if (k === 't' && !state.tools.torch) {
        const e = craft('torch', COSTS.torch, 'Obor dibuat!');
        if (e) state.tools.torch = true;
        events |= e;
      } else if (k === 'f') events |= buildStructure(KIND_CAMPFIRE, COSTS.campfire, 'Api unggun menyala!');
      else if (k === 'h') {
        const hut = state.structures.find((s) => s.kind === KIND_HUT);
        if (hut && !hut.built) {
          if (!canAfford(COSTS.hut)) {
            addFloat(p.x, p.y - 30, 'Bahan kurang!', '#f87171');
          } else {
            pay(COSTS.hut);
            hut.built = true;
            state.stats.crafted += 1;
            addParticles(hut.x, hut.y - 10, 16, '#fb923c', 150);
            addFloat(p.x, p.y - 34, 'Pondok berdiri!', '#fb923c');
            events |= EVENT_CRAFT;
          }
        } else if (hut && hut.built) {
          addFloat(p.x, p.y - 30, 'Pondok sudah ada!', '#d1d5db');
        }
      } else if (k === 'g') events |= buildStructure(KIND_SIGNAL, COSTS.signal, 'Api sinyal siap!');
      else if (k === 'b') {
        if (state.day < ESCAPE_DAY) {
          addFloat(p.x, p.y - 30, `Rakit hanya bisa dibuat hari ${ESCAPE_DAY}!`, '#f87171');
        } else if (zoneAt(p.x, p.y) !== 'sand' && zoneAt(p.x, p.y) !== 'shallow') {
          addFloat(p.x, p.y - 30, 'Bangun rakit di pantai!', '#f87171');
        } else if (state.structures.some((s) => s.kind === KIND_RAFT)) {
          // already escaping
        } else {
          const e = buildStructure(KIND_RAFT, COSTS.raft, 'RAKIT SELESAI!');
          if (e) {
            state.won = true;
            state.banner = { text: 'SELAMAT!', sub: `KAMU LOLOS DARI PULAU — HARI ${state.day}`, color: '#4ade80' };
            state.bannerT = 999;
            return EVENT_WIN;
          }
          events |= e;
        }
      }
    }

    // --- survival drains ---
    p.hunger = clamp(p.hunger - row.hunger * dt, 0, 100);
    p.thirst = clamp(p.thirst - row.thirst * dt, 0, 100);
    if (p.hunger <= 0) p.hp = Math.max(0, p.hp - 2 * dt);
    if (p.thirst <= 0) p.hp = Math.max(0, p.hp - 2 * dt);
    if (night) {
      if (!nearWarm()) {
        p.hp = Math.max(0, p.hp - row.nightCold * dt);
      } else if (state.structures.some((s) => s.kind === KIND_HUT && s.built && dist(p.x, p.y, s.x, s.y) < WARM_RADIUS)) {
        p.hp = clamp(p.hp + 1 * dt, 0, 100);
      }
    }

    // --- threats ---
    for (let i = state.boars.length - 1; i >= 0; i -= 1) {
      const b = state.boars[i];
      events |= stepBoar(b, dt);
      if (b.hp <= 0) {
        state.inv.meat += 2;
        addFloat(b.x, b.y - 30, '+2 daging', '#fca5a5');
        addParticles(b.x, b.y, 12, '#92400e', 140);
        state.boars.splice(i, 1);
        state.stats.boarsKilled += 1;
      }
    }
    for (let i = state.snakes.length - 1; i >= 0; i -= 1) {
      const s = state.snakes[i];
      events |= stepSnake(s, dt);
      if (s.hp <= 0) {
        addParticles(s.x, s.y, 8, '#4ade80', 120);
        state.snakes.splice(i, 1);
        state.stats.snakesKilled += 1;
      }
    }

    // --- regrowth / respawn ---
    for (const bush of state.bushes) {
      if (bush.fruit < 3) {
        bush.regrow -= dt;
        if (bush.regrow <= 0) { bush.fruit += 1; bush.regrow = 20; }
      }
    }
    if (state.rng() < dt * 0.05 && state.fish.length < 8) spawnFish(1);
    if (state.rng() < dt * 0.02 && state.coconuts.length < 10) spawnCoconuts(1);

    // --- particles / floats ---
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 60 * dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.floats.length - 1; i >= 0; i -= 1) {
      const f = state.floats[i];
      f.life -= dt;
      f.y -= 24 * dt;
      if (f.life <= 0) state.floats.splice(i, 1);
    }

    // --- campfire embers ---
    for (const s of state.structures) {
      if (s.kind === KIND_CAMPFIRE && s.lit && state.rng() < dt * 12) {
        state.particles.push({
          x: s.x + (state.rng() - 0.5) * 16, y: s.y - 8,
          vx: (state.rng() - 0.5) * 20, vy: -40 - state.rng() * 40,
          life: 0.7, maxLife: 0.7, size: 2 + state.rng() * 2,
          color: state.rng() < 0.5 ? '#fb923c' : '#fbbf24',
        });
      }
    }

    if (p.hp <= 0) {
      state.over = true;
      return EVENT_OVER;
    }
    return events;
  }

  function reset() {
    const fresh = createWorld(state.rng);
    for (const k of Object.keys(state)) delete state[k];
    Object.assign(state, fresh.state);
  }

  return {
    state, step, reset, isNight, nightFactor, dayTotal, nearWarm, spawnBoar, spawnSnake,
    // Debug hooks for the play-test harness (not part of normal play).
    debug: {
      setTime(t) { state.time = t; },
      setDay(d) { state.day = d; state.time = 0; },
      teleport(x, y) { state.player.x = x; state.player.y = y; },
      give(inv) { Object.assign(state.inv, inv); },
      setStats(s) { Object.assign(state.player, s); },
      spawnBoarAt(x, y) { spawnBoar(x, y); },
      spawnSnakeAt(x, y) { spawnSnake(x, y); },
    },
  };
}

export { STEP };
