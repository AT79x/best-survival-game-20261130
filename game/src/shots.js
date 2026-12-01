// PULAU TERPENCIL — staged states for the screenshots (?shot=...&seed=7).
// Each one sets up a real, deterministic frame of the game: the same world,
// the same rules, frozen at the moment that reads best. Together the four
// shots must show: character in the world, DAY and NIGHT, health + hunger,
// inventory, something gathered AND something built, and a threat.
import { DAY_LEN } from './config.js';
import { KIND_CAMPFIRE, KIND_HUT, KIND_SIGNAL, KIND_RAFT } from './world.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function stockInv(s, inv) {
  Object.assign(s.inv, inv);
}

function placeCamp(s) {
  // Campfire + hut stand by the camp, as in a real game.
  const fire = s.structures.find((x) => x.kind === KIND_CAMPFIRE);
  const hut = s.structures.find((x) => x.kind === KIND_HUT);
  if (fire) { fire.x = s.player.x - 120; fire.y = s.player.y + 60; fire.built = true; fire.lit = true; }
  if (hut) { hut.x = s.player.x - 220; hut.y = s.player.y + 40; hut.built = true; }
}

export function stageShot(name, world) {
  const s = world.state;
  if (name === 'day') {
    // Cover: bright daylight, player chopping a palm, boar in frame, camp
    // behind, inventory stocked, axe owned.
    world.debug.setDay(1);
    world.debug.setTime(24);
    stockInv(s, { wood: 6, fruit: 3, coconut: 2, fish: 1, meat: 0 });
    s.tools.axe = true;
    s.player.x = 1200; s.player.y = 1150;
    s.player.facing = -0.6;
    s.player.swingT = 0.2;
    placeCamp(s);
    // A palm right in front of the player, mid-chop.
    s.palms.push({ kind: 'palm', x: 1252, y: 1100, hp: 1, sway: 0.4, hasCoconut: true });
    s.palms.push({ kind: 'palm', x: 1120, y: 1060, hp: 3, sway: 1.2, hasCoconut: true });
    s.palms.push({ kind: 'palm', x: 1330, y: 1080, hp: 3, sway: 2.1, hasCoconut: false });
    s.bushes.push({ kind: 'bush', x: 1080, y: 1220, fruit: 3, regrow: 0 });
    s.bushes.push({ kind: 'bush', x: 1360, y: 1210, fruit: 2, regrow: 0 });
    // Boar threat, right side of the frame.
    world.debug.spawnBoarAt(1420, 1180);
    s.boars[0].mode = 'charge';
    // Chopping particles + float.
    for (let i = 0; i < 8; i += 1) {
      s.particles.push({ x: 1252 + (s.rng() - 0.5) * 30, y: 1080, vx: (s.rng() - 0.5) * 120, vy: -60 - s.rng() * 60, life: 0.6, maxLife: 0.6, size: 3, color: '#a16207' });
    }
    s.floats.push({ x: 1252, y: 1040, text: '+2 kayu', color: '#fbbf24', life: 1.1, maxLife: 1.1 });
    return { screen: SCREEN_PLAY };
  }

  if (name === 'night') {
    // Night: campfire glow, torch in hand, snake closing in, dark world.
    world.debug.setDay(2);
    world.debug.setTime(DAY_LEN + 22);
    stockInv(s, { wood: 5, fruit: 2, coconut: 3, fish: 2, meat: 1 });
    s.tools.axe = true;
    s.tools.torch = true;
    s.player.x = 1200; s.player.y = 1300;
    s.player.facing = 0.5;
    placeCamp(s);
    s.palms.push({ kind: 'palm', x: 1100, y: 1240, hp: 3, sway: 0.9, hasCoconut: true });
    s.palms.push({ kind: 'palm', x: 1360, y: 1260, hp: 3, sway: 2.4, hasCoconut: false });
    world.debug.spawnSnakeAt(1380, 1360);
    world.debug.spawnSnakeAt(1020, 1420);
    s.floats.push({ x: 1200, y: 1240, text: 'MALAM TIBA — cari api!', color: '#c4b5fd', life: 1.1, maxLife: 1.1 });
    return { screen: SCREEN_PLAY };
  }

  if (name === 'build') {
    // Day 3: hut + signal fire standing, player building, boar far off.
    world.debug.setDay(3);
    world.debug.setTime(30);
    stockInv(s, { wood: 8, fruit: 4, coconut: 3, fish: 1, meat: 2 });
    s.tools.axe = true;
    s.tools.torch = true;
    s.player.x = 1200; s.player.y = 1250;
    s.player.facing = -1.2;
    placeCamp(s);
    s.structures.push({ kind: KIND_SIGNAL, x: 1330, y: 1180, lit: true, built: true });
    s.palms.push({ kind: 'palm', x: 1080, y: 1160, hp: 3, sway: 0.3, hasCoconut: true });
    s.palms.push({ kind: 'palm', x: 1400, y: 1300, hp: 3, sway: 1.8, hasCoconut: false });
    s.bushes.push({ kind: 'bush', x: 1120, y: 1330, fruit: 3, regrow: 0 });
    world.debug.spawnBoarAt(1520, 1300);
    for (let i = 0; i < 10; i += 1) {
      s.particles.push({ x: 1330 + (s.rng() - 0.5) * 30, y: 1160, vx: (s.rng() - 0.5) * 80, vy: -50 - s.rng() * 60, life: 0.7, maxLife: 0.7, size: 3, color: '#fb923c' });
    }
    s.floats.push({ x: 1330, y: 1120, text: 'Api sinyal siap!', color: '#fb923c', life: 1.1, maxLife: 1.1 });
    return { screen: SCREEN_PLAY };
  }

  if (name === 'escape') {
    // Day 5: raft on the beach, WIN banner over the play scene.
    world.debug.setDay(5);
    world.debug.setTime(26);
    stockInv(s, { wood: 2, fruit: 1, coconut: 1, fish: 0, meat: 0 });
    s.tools.axe = true;
    s.tools.torch = true;
    s.player.x = 1200; s.player.y = 1380;
    s.player.facing = -Math.PI / 2;
    s.structures.push({ kind: KIND_RAFT, x: 1200, y: 1440, lit: false, built: true });
    s.palms.push({ kind: 'palm', x: 1060, y: 1300, hp: 3, sway: 0.6, hasCoconut: false });
    s.palms.push({ kind: 'palm', x: 1340, y: 1320, hp: 3, sway: 1.5, hasCoconut: true });
    s.banner = { text: 'SELAMAT!', sub: 'KAMU LOLOS DARI PULAU — HARI 5', color: '#4ade80' };
    s.bannerT = 999;
    for (let i = 0; i < 30; i += 1) {
      s.particles.push({
        x: 1200 + (s.rng() - 0.5) * 260, y: 1300 + (s.rng() - 0.5) * 120,
        vx: (s.rng() - 0.5) * 60, vy: -20 - s.rng() * 60,
        life: 1.2, maxLife: 1.2, size: 3,
        color: ['#22d3ee', '#fbbf24', '#4ade80', '#f472b6'][i % 4],
      });
    }
    return { screen: SCREEN_PLAY };
  }

  return { screen: SCREEN_TITLE };
}
