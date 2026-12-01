// PULAU TERPENCIL — all drawing: terrain, entities, night light, HUD,
// title / pause / win / game-over screens. Canvas only, no images.
import { VIEW_H, VIEW_W, WORLD_H, WORLD_W, TITLE, SUBTITLE } from './config.js';
import { landValue, zoneAt } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_WIN = 'win';
export const SCREEN_OVER = 'over';

function bar(ctx, x, y, w, h, frac, fill, label, value) {
  ctx.fillStyle = 'rgba(2, 10, 20, 0.72)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, Math.max(0, w * Math.max(0, Math.min(1, frac))), h);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${label} ${value}`, x + 6, y + h / 2 + 0.5);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  let terrain = null;
  let terrainSeed = null;
  const nightCanvas = document.createElement('canvas');
  nightCanvas.width = VIEW_W;
  nightCanvas.height = VIEW_H;
  const nctx = nightCanvas.getContext('2d');

  function buildTerrain(rng) {
    terrain = document.createElement('canvas');
    terrain.width = WORLD_W;
    terrain.height = WORLD_H;
    const t = terrain.getContext('2d');
    // Sea.
    const sea = t.createLinearGradient(0, 0, WORLD_W, WORLD_H);
    sea.addColorStop(0, '#0e7490');
    sea.addColorStop(0.5, '#0369a1');
    sea.addColorStop(1, '#075985');
    t.fillStyle = sea;
    t.fillRect(0, 0, WORLD_W, WORLD_H);
    // Shallow ring + sand + grass via the same superellipse as the logic.
    const cell = 8;
    for (let gy = 0; gy < WORLD_H / cell; gy += 1) {
      for (let gx = 0; gx < WORLD_W / cell; gx += 1) {
        const x = gx * cell + cell / 2;
        const y = gy * cell + cell / 2;
        const v = landValue(x, y);
        if (v > 1.12) continue;
        if (v > 1) t.fillStyle = 'rgba(125, 211, 252, 0.55)';
        else if (v > 0.78) t.fillStyle = '#e7c989';
        else t.fillStyle = (gx + gy) % 2 === 0 ? '#b08a58' : '#a37e4e';
        t.fillRect(gx * cell, gy * cell, cell, cell);
      }
    }
    // Jungle patches: deep-green foliage clusters on the brown earth,
    // with a dark outline and lighter leaf speckles so they read as
    // foliage, not flat vague blobs.
    for (let i = 0; i < 46; i += 1) {
      const x = 150 + rng() * (WORLD_W - 300);
      const y = 150 + rng() * (WORLD_H - 300);
      if (zoneAt(x, y) !== 'grass') continue;
      const r = 40 + rng() * 90;
      const rot = rng() * 3;
      t.fillStyle = '#14532d';
      t.beginPath();
      t.ellipse(x, y, r, r * 0.7, rot, 0, Math.PI * 2);
      t.fill();
      t.strokeStyle = '#052e16';
      t.lineWidth = 3;
      t.beginPath();
      t.ellipse(x, y, r, r * 0.7, rot, 0, Math.PI * 2);
      t.stroke();
      for (let d = 0; d < 16; d += 1) {
        const a = rng() * Math.PI * 2;
        const rr = Math.sqrt(rng());
        const lx = x + Math.cos(a) * rr * r * 0.88;
        const ly = y + Math.sin(a) * rr * r * 0.6;
        t.fillStyle = d % 3 === 0 ? '#4ade80' : (d % 3 === 1 ? '#22c55e' : '#166534');
        t.beginPath(); t.arc(lx, ly, 3 + rng() * 3, 0, Math.PI * 2); t.fill();
      }
    }
    // Sand speckles and grass tufts.
    for (let i = 0; i < 2600; i += 1) {
      const x = rng() * WORLD_W;
      const y = rng() * WORLD_H;
      const z = zoneAt(x, y);
      if (z === 'sea') continue;
      if (z === 'sand') {
        t.fillStyle = 'rgba(120, 90, 40, 0.35)';
        t.fillRect(x, y, 2, 2);
      } else {
        // Grass tuft: three short olive strokes, clearly different from
        // the brown ground and the deep-green bushes.
        t.strokeStyle = 'rgba(124, 138, 63, 0.6)';
        t.lineWidth = 1.5;
        t.beginPath();
        t.moveTo(x, y); t.lineTo(x - 2, y - 4);
        t.moveTo(x + 2, y); t.lineTo(x + 2, y - 5);
        t.moveTo(x + 4, y); t.lineTo(x + 6, y - 4);
        t.stroke();
      }
    }
    // Wave arcs on the sand edge.
    t.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    t.lineWidth = 2;
    for (let i = 0; i < 90; i += 1) {
      const a = rng() * Math.PI * 2;
      const rx = 980 + rng() * 60;
      const ry = 640 + rng() * 40;
      const x = WORLD_W / 2 + Math.cos(a) * rx;
      const y = WORLD_H / 2 + Math.sin(a) * ry;
      if (zoneAt(x, y) !== 'shallow') continue;
      t.beginPath();
      t.arc(x, y, 14 + rng() * 22, a, a + 1.2);
      t.stroke();
    }
  }

  function drawPalm(t, x, y, sway, hasCoconut) {
    t.save();
    t.translate(x, y);
    t.rotate(Math.sin(sway) * 0.05);
    t.strokeStyle = '#92400e';
    t.lineWidth = 7;
    t.beginPath();
    t.moveTo(0, 0);
    t.quadraticCurveTo(6, -26, 2, -48);
    t.stroke();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      const tipX = 2 + Math.cos(a) * 42;
      const tipY = -48 + Math.sin(a) * 42 + 14;
      t.beginPath();
      t.moveTo(2, -48);
      t.quadraticCurveTo(2 + Math.cos(a) * 26, -48 + Math.sin(a) * 26 - 8, tipX, tipY);
      t.quadraticCurveTo(2 + Math.cos(a) * 26, -48 + Math.sin(a) * 26 + 6, 2, -48);
      // Dark outline so each frond reads against the ground.
      t.strokeStyle = '#14532d';
      t.lineWidth = 3;
      t.stroke();
      t.fillStyle = '#16a34a';
      t.fill();
      // Light midrib highlight.
      t.strokeStyle = '#4ade80';
      t.lineWidth = 1.5;
      t.beginPath();
      t.moveTo(2, -48);
      t.lineTo(tipX, tipY);
      t.stroke();
    }
    if (hasCoconut) {
      t.fillStyle = '#78350f';
      t.beginPath(); t.arc(-6, -40, 5, 0, Math.PI * 2); t.fill();
      t.beginPath(); t.arc(8, -38, 5, 0, Math.PI * 2); t.fill();
    }
    t.restore();
  }

  function drawBush(t, x, y, fruit) {
    // Deep saturated green with a dark outline and lighter leaf dots, so
    // the bush reads as foliage against the brown ground.
    const blobs = [[-12, -4, 14], [10, -6, 15], [0, -14, 14]];
    for (const [bx, by, br] of blobs) {
      t.fillStyle = '#15803d';
      t.beginPath(); t.arc(x + bx, y + by, br, 0, Math.PI * 2); t.fill();
      t.strokeStyle = '#052e16';
      t.lineWidth = 2;
      t.stroke();
    }
    t.fillStyle = '#4ade80';
    for (const [lx, ly] of [[-16, -10], [4, -18], [14, -2], [-4, -6], [8, -12]]) {
      t.beginPath(); t.arc(x + lx, y + ly, 3, 0, Math.PI * 2); t.fill();
    }
    t.fillStyle = '#ef4444';
    for (let i = 0; i < fruit; i += 1) {
      t.beginPath();
      t.arc(x - 14 + i * 13, y - 8 - (i % 2) * 8, 4, 0, Math.PI * 2);
      t.fill();
    }
  }

  function drawBoar(t, b) {
    t.save();
    t.translate(b.x, b.y);
    const dir = b.mode === 'charge' ? Math.atan2(b.vy || 0, b.vx || 0) : b.dir;
    t.rotate(dir);
    if (b.hurtT > 0) t.globalAlpha = 0.6;
    t.fillStyle = '#7c2d12';
    t.beginPath(); t.ellipse(0, 0, 26, 15, 0, 0, Math.PI * 2); t.fill();
    t.beginPath(); t.arc(24, -2, 10, 0, Math.PI * 2); t.fill();
    t.fillStyle = '#fbbf24';
    t.beginPath(); t.moveTo(30, -6); t.lineTo(38, -2); t.lineTo(30, 2); t.fill();
    t.fillStyle = '#fde68a';
    t.beginPath(); t.arc(26, -6, 2, 0, Math.PI * 2); t.fill();
    t.strokeStyle = '#451a03';
    t.lineWidth = 4;
    for (const [lx, ly] of [[-14, -10], [-14, 10], [12, -10], [12, 10]]) {
      t.beginPath(); t.moveTo(lx, ly); t.lineTo(lx, ly + (ly < 0 ? -8 : 8)); t.stroke();
    }
    t.restore();
  }

  function drawSnake(t, s) {
    t.save();
    t.translate(s.x, s.y);
    if (s.hurtT > 0) t.globalAlpha = 0.6;
    t.strokeStyle = '#16a34a';
    t.lineWidth = 9;
    t.lineCap = 'round';
    t.beginPath();
    for (let i = 0; i <= 6; i += 1) {
      const px = -18 + i * 6;
      const py = Math.sin(s.slither + i * 1.2) * 7;
      if (i === 0) t.moveTo(px, py); else t.lineTo(px, py);
    }
    t.stroke();
    t.fillStyle = '#15803d';
    t.beginPath(); t.arc(20, Math.sin(s.slither + 7.2) * 7, 7, 0, Math.PI * 2); t.fill();
    t.fillStyle = '#ffffff';
    t.beginPath(); t.arc(23, Math.sin(s.slither + 7.2) * 7 - 2, 2, 0, Math.PI * 2); t.fill();
    t.restore();
  }

  function drawPlayer(t, p, tools) {
    t.save();
    t.translate(p.x, p.y);
    if (p.hurtT > 0 && Math.floor(p.hurtT * 12) % 2 === 0) t.globalAlpha = 0.55;
    // Shadow.
    t.fillStyle = 'rgba(0, 0, 0, 0.3)';
    t.beginPath(); t.ellipse(0, 12, 14, 5, 0, 0, Math.PI * 2); t.fill();
    // Body.
    t.fillStyle = '#0ea5e9';
    t.beginPath(); t.arc(0, 0, 13, 0, Math.PI * 2); t.fill();
    // Face direction tick.
    t.fillStyle = '#fef3c7';
    t.beginPath();
    t.arc(Math.cos(p.facing) * 8, Math.sin(p.facing) * 8 - 2, 4, 0, Math.PI * 2);
    t.fill();
    // Straw hat.
    t.fillStyle = '#fbbf24';
    t.beginPath(); t.ellipse(0, -6, 15, 6, 0, 0, Math.PI * 2); t.fill();
    t.fillStyle = '#d97706';
    t.beginPath(); t.arc(0, -8, 7, Math.PI, 0); t.fill();
    // Torch glow in hand.
    if (tools.torch) {
      t.fillStyle = '#fb923c';
      t.beginPath(); t.arc(Math.cos(p.facing) * 18, Math.sin(p.facing) * 18, 5, 0, Math.PI * 2); t.fill();
    }
    // Axe swing arc.
    if (p.swingT > 0) {
      t.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      t.lineWidth = 4;
      t.beginPath();
      t.arc(0, 0, 44, p.facing - 0.9, p.facing + 0.9);
      t.stroke();
    }
    t.restore();
  }

  function drawStructure(t, s, time) {
    if (!s.built) return;
    if (s.kind === 'campfire') {
      t.fillStyle = '#78716c';
      for (let i = 0; i < 7; i += 1) {
        const a = (i / 7) * Math.PI * 2;
        t.beginPath(); t.arc(s.x + Math.cos(a) * 16, s.y + Math.sin(a) * 10, 5, 0, Math.PI * 2); t.fill();
      }
      t.strokeStyle = '#78350f';
      t.lineWidth = 4;
      t.beginPath(); t.moveTo(s.x - 10, s.y + 4); t.lineTo(s.x + 10, s.y - 4); t.stroke();
      t.beginPath(); t.moveTo(s.x + 10, s.y + 4); t.lineTo(s.x - 10, s.y - 4); t.stroke();
      if (s.lit) {
        const f = 1 + Math.sin(time * 9) * 0.15;
        t.fillStyle = '#f97316';
        t.beginPath(); t.moveTo(s.x, s.y - 26 * f); t.quadraticCurveTo(s.x + 9, s.y - 8, s.x, s.y + 2); t.quadraticCurveTo(s.x - 9, s.y - 8, s.x, s.y - 26 * f); t.fill();
        t.fillStyle = '#fde047';
        t.beginPath(); t.moveTo(s.x, s.y - 16 * f); t.quadraticCurveTo(s.x + 5, s.y - 4, s.x, s.y + 2); t.quadraticCurveTo(s.x - 5, s.y - 4, s.x, s.y - 16 * f); t.fill();
      }
    } else if (s.kind === 'hut') {
      t.fillStyle = '#92400e';
      t.fillRect(s.x - 34, s.y - 20, 68, 34);
      t.fillStyle = '#78350f';
      t.fillRect(s.x - 8, s.y - 6, 16, 20);
      t.fillStyle = '#f59e0b';
      t.beginPath(); t.moveTo(s.x - 42, s.y - 18); t.lineTo(s.x, s.y - 48); t.lineTo(s.x + 42, s.y - 18); t.closePath(); t.fill();
      t.strokeStyle = '#b45309';
      t.lineWidth = 2;
      t.beginPath(); t.moveTo(s.x - 20, s.y - 32); t.lineTo(s.x + 20, s.y - 32); t.stroke();
    } else if (s.kind === 'signal') {
      t.fillStyle = '#78716c';
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        t.beginPath(); t.arc(s.x + Math.cos(a) * 20, s.y + Math.sin(a) * 12, 6, 0, Math.PI * 2); t.fill();
      }
      t.fillStyle = '#f97316';
      t.beginPath(); t.moveTo(s.x, s.y - 34); t.quadraticCurveTo(s.x + 12, s.y - 10, s.x, s.y + 2); t.quadraticCurveTo(s.x - 12, s.y - 10, s.x, s.y - 34); t.fill();
      t.fillStyle = 'rgba(255, 255, 255, 0.5)';
      t.beginPath(); t.ellipse(s.x + 6, s.y - 70, 10, 26, 0.2, 0, Math.PI * 2); t.fill();
    } else if (s.kind === 'raft') {
      t.fillStyle = '#a16207';
      for (let i = 0; i < 5; i += 1) t.fillRect(s.x - 44, s.y - 18 + i * 9, 88, 7);
      t.fillStyle = '#78350f';
      t.fillRect(s.x - 3, s.y - 52, 6, 40);
      t.fillStyle = '#fef3c7';
      t.beginPath(); t.moveTo(s.x + 3, s.y - 50); t.lineTo(s.x + 3, s.y - 12); t.lineTo(s.x + 40, s.y - 12); t.closePath(); t.fill();
    }
  }

  function drawHUD(state, screen, nightF, time, w) {
    const p = state.player;
    const s = state;
    ctx.textBaseline = 'alphabetic';
    // Top bar.
    ctx.fillStyle = 'rgba(2, 10, 20, 0.78)';
    ctx.fillRect(0, 0, VIEW_W, 64);
    ctx.fillStyle = '#22d3ee';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(TITLE, 14, 26);
    ctx.fillStyle = '#a5f3fc';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(SUBTITLE, 14, 46);
    bar(ctx, 300, 14, 170, 16, p.hp / 100, p.hp > 30 ? '#22c55e' : '#ef4444', '❤', Math.round(p.hp));
    bar(ctx, 300, 36, 170, 16, p.hunger / 100, '#f97316', '🍖', Math.round(p.hunger));
    bar(ctx, 480, 14, 170, 16, p.thirst / 100, '#38bdf8', '💧', Math.round(p.thirst));
    // Day / time.
    const dayTotal = w ? w.dayTotal() : 115;
    const frac = state.time / dayTotal;
    const isNight = state.time >= 75;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`HARI ${state.day}/5  ${isNight ? '🌙 MALAM' : '☀️ SIANG'}`, 670, 26);
    ctx.fillStyle = '#334155';
    ctx.fillRect(670, 34, 170, 10);
    ctx.fillStyle = isNight ? '#7c3aed' : '#fbbf24';
    ctx.fillRect(670, 34, 170 * frac, 10);
    // Objective + score.
    ctx.fillStyle = '#fef9c3';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'right';
    const obj = state.won ? 'KAMU LOLOS!' : state.day >= 5
      ? 'Tujuan: bangun RAKIT (B) di pantai!'
      : 'Tujuan: bertahan sampai hari 5!';
    ctx.fillText(obj, VIEW_W - 14, 26);
    ctx.fillStyle = '#a5f3fc';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(`SKOR ${state.stats.gathered * 10 + state.stats.crafted * 50 + state.stats.boarsKilled * 100 + (state.day - 1) * 1000}`, VIEW_W - 14, 46);
    // Inventory (bottom-left).
    const inv = state.inv;
    const items = [
      ['🪵', 'Kayu', inv.wood], ['🍎', 'Buah', inv.fruit], ['🥥', 'Kelapa', inv.coconut],
      ['🐟', 'Ikan', inv.fish], ['🥩', 'Daging', inv.meat],
      ['🪓', 'Kapak', state.tools.axe ? 1 : 0], ['🔥', 'Obor', state.tools.torch ? 1 : 0],
    ];
    ctx.textAlign = 'left';
    let ix = 14;
    ctx.fillStyle = 'rgba(2, 10, 20, 0.72)';
    ctx.fillRect(10, VIEW_H - 58, 480, 48);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('TAS', 14, VIEW_H - 44);
    ix = 52;
    for (const [icon, name, n] of items) {
      ctx.font = '18px system-ui, sans-serif';
      ctx.fillText(icon, ix, VIEW_H - 26);
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillStyle = n > 0 ? '#ffffff' : '#64748b';
      ctx.fillText(String(n), ix + 22, VIEW_H - 26);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px system-ui, sans-serif';
      ctx.fillText(name, ix, VIEW_H - 14);
      ix += 62;
    }
    // Craft hints (bottom-right).
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(2, 10, 20, 0.72)';
    ctx.fillRect(VIEW_W - 620, VIEW_H - 58, 610, 48);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('E kumpul · Spasi serang · 1-4 makan/minum · P jeda · M suara', VIEW_W - 24, VIEW_H - 38);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('K kapak 3🪵 · T obor 2🪵+1🥥 · F api 4🪵 · H pondok 8🪵 · G sinyal 6🪵 · B rakit 10🪵+4', VIEW_W - 36, VIEW_H - 18);
    // Banner.
    if (state.banner && state.bannerT > 0) {
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(2, 10, 20, 0.6)';
      ctx.fillRect(0, VIEW_H / 2 - 70, VIEW_W, 110);
      ctx.fillStyle = state.banner.color;
      ctx.font = 'bold 52px system-ui, sans-serif';
      ctx.fillText(state.banner.text, VIEW_W / 2, VIEW_H / 2 - 8);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText(state.banner.sub, VIEW_W / 2, VIEW_H / 2 + 26);
    }
    // Floating texts.
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px system-ui, sans-serif';
    for (const f of state.floats) {
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x - state.camX, f.y - state.camY);
    }
    ctx.globalAlpha = 1;
    void nightF;
    void time;
    void screen;
  }

  function drawScreenOverlay(screen, state) {
    if (screen === SCREEN_PLAY) return;
    ctx.fillStyle = 'rgba(2, 10, 20, 0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    if (screen === SCREEN_TITLE) {
      ctx.fillStyle = '#22d3ee';
      ctx.font = 'bold 64px system-ui, sans-serif';
      ctx.fillText(TITLE, VIEW_W / 2, 190);
      ctx.fillStyle = '#a5f3fc';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText(SUBTITLE, VIEW_W / 2, 226);
      ctx.fillStyle = '#ffffff';
      ctx.font = '20px system-ui, sans-serif';
      ctx.fillText('Terdampar di pulau tropis. Kumpulkan kayu, buah, dan kelapa.', VIEW_W / 2, 300);
      ctx.fillText('Buat kapak, obor, pondok — dan rakit untuk pulang di hari ke-5.', VIEW_W / 2, 330);
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillText('WASD gerak · E kumpul · Spasi serang · 1-4 makan/minum · K/T/F/H/G/B buat · P jeda', VIEW_W / 2, 400);
      ctx.fillStyle = '#4ade80';
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.fillText('Tekan ENTER untuk mulai', VIEW_W / 2, 470);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '14px system-ui, sans-serif';
      ctx.fillText('Awas babi hutan di siang hari — dan ular di malam hari. Api unggun melindungimu dari dingin malam.', VIEW_W / 2, 520);
    } else if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 48px system-ui, sans-serif';
      ctx.fillText('JEDA', VIEW_W / 2, 330);
      ctx.font = '20px system-ui, sans-serif';
      ctx.fillText('Tekan P atau Enter untuk lanjut', VIEW_W / 2, 380);
    } else if (screen === SCREEN_WIN) {
      ctx.fillStyle = '#4ade80';
      ctx.font = 'bold 60px system-ui, sans-serif';
      ctx.fillText('SELAMAT!', VIEW_W / 2, 300);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 24px system-ui, sans-serif';
      ctx.fillText(`Kamu lolos dari pulau di hari ${state.day}!`, VIEW_W / 2, 350);
      ctx.font = '18px system-ui, sans-serif';
      ctx.fillText(`Skor ${state.stats.gathered * 10 + state.stats.crafted * 50 + state.stats.boarsKilled * 100 + (state.day - 1) * 1000} · ${state.stats.gathered} dikumpulkan · ${state.stats.crafted} dibuat`, VIEW_W / 2, 390);
      ctx.fillStyle = '#4ade80';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText('Tekan ENTER untuk main lagi', VIEW_W / 2, 460);
    } else if (screen === SCREEN_OVER) {
      ctx.fillStyle = '#f87171';
      ctx.font = 'bold 56px system-ui, sans-serif';
      ctx.fillText('KAMU TIDAK BERTAHAN', VIEW_W / 2, 300);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.fillText(`Pulau mengalahkanmu di hari ${state.day}.`, VIEW_W / 2, 350);
      ctx.font = '18px system-ui, sans-serif';
      ctx.fillText(`Skor ${state.stats.gathered * 10 + state.stats.crafted * 50 + state.stats.boarsKilled * 100 + (state.day - 1) * 1000}`, VIEW_W / 2, 390);
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText('Tekan ENTER untuk coba lagi', VIEW_W / 2, 460);
    }
  }

  function draw(state, screen, time, w) {
    const rng = state.rng;
    if (!terrain || terrainSeed !== state.seedTag) {
      buildTerrain(rng);
      terrainSeed = state.seedTag;
    }
    const p = state.player;
    const camX = Math.max(0, Math.min(WORLD_W - VIEW_W, p.x - VIEW_W / 2 + (state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0)));
    const camY = Math.max(0, Math.min(WORLD_H - VIEW_H, p.y - VIEW_H / 2 + (state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0)));
    state.camX = camX;
    state.camY = camY;

    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    ctx.drawImage(terrain, -camX, -camY);

    const t = ctx;
    t.save();
    t.translate(-camX, -camY);
    // Fish (under everything, in the water).
    for (const f of state.fish) {
      t.fillStyle = '#0ea5e9';
      t.beginPath();
      t.ellipse(f.x, f.y, 10, 5, Math.sin(time * 2 + f.x) * 0.2, 0, Math.PI * 2);
      t.fill();
      t.beginPath();
      t.moveTo(f.x - 9, f.y);
      t.lineTo(f.x - 15, f.y - 5);
      t.lineTo(f.x - 15, f.y + 5);
      t.closePath();
      t.fill();
    }
    // Ground coconuts.
    for (const c of state.coconuts) {
      t.fillStyle = '#78350f';
      t.beginPath(); t.arc(c.x, c.y, 7, 0, Math.PI * 2); t.fill();
      t.fillStyle = '#92400e';
      t.beginPath(); t.arc(c.x - 2, c.y - 2, 3, 0, Math.PI * 2); t.fill();
    }
    // Structures (sorted with entities below by y — draw hut/signal/raft here, campfire after for glow).
    const drawables = [];
    for (const palm of state.palms) drawables.push({ y: palm.y, f: () => drawPalm(t, palm.x, palm.y, time * 0.7 + palm.sway, palm.hasCoconut) });
    for (const bush of state.bushes) drawables.push({ y: bush.y, f: () => drawBush(t, bush.x, bush.y, bush.fruit) });
    for (const s of state.structures) drawables.push({ y: s.y, f: () => drawStructure(t, s, time) });
    for (const b of state.boars) drawables.push({ y: b.y, f: () => drawBoar(t, b) });
    for (const s of state.snakes) drawables.push({ y: s.y, f: () => drawSnake(t, s) });
    drawables.push({ y: p.y, f: () => drawPlayer(t, p, state.tools) });
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.f();
    // Particles.
    for (const pt of state.particles) {
      t.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      t.fillStyle = pt.color;
      t.beginPath(); t.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); t.fill();
    }
    t.globalAlpha = 1;
    t.restore();

    // Night darkness with light holes.
    const nightF = w ? w.nightFactor() : 0;
    if (nightF > 0.02) {
      nctx.clearRect(0, 0, VIEW_W, VIEW_H);
      nctx.fillStyle = `rgba(8, 12, 40, ${0.62 * nightF})`;
      nctx.fillRect(0, 0, VIEW_W, VIEW_H);
      nctx.globalCompositeOperation = 'destination-out';
      const hole = (x, y, r, a) => {
        const g = nctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(0, 0, 0, ${a})`);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        nctx.fillStyle = g;
        nctx.beginPath(); nctx.arc(x, y, r, 0, Math.PI * 2); nctx.fill();
      };
      hole(p.x - camX, p.y - camY, 130, 0.85);
      for (const s of state.structures) {
        if (s.built && s.kind === 'campfire' && s.lit) hole(s.x - camX, s.y - camY, 190, 0.95);
        if (s.built && s.kind === 'signal') hole(s.x - camX, s.y - camY, 170, 0.9);
      }
      if (state.tools.torch) hole(p.x - camX, p.y - camY, 190, 0.95);
      nctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(nightCanvas, 0, 0);
    }

    drawHUD(state, screen, nightF, time, w);
    drawScreenOverlay(screen, state);
  }

  return { draw };
}
