// PULAU TERPENCIL — tuning. One difficulty row per day; pressure rises on
// several axes at once (hunger, thirst, night cold, threat count), never
// just enemy HP.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 2400;
export const WORLD_H = 1600;

// Island shape: superellipse centred in the world. value < 0.78 = grass,
// 0.78..1 = sand beach, > 1 = sea. Shallow water is the band just outside.
export const ISLAND_CX = WORLD_W / 2;
export const ISLAND_CY = WORLD_H / 2;
export const ISLAND_RX = 980;
export const ISLAND_RY = 640;

export const STEP = 1 / 60;

export const PLAYER = {
  speed: 185,
  radius: 16,
  hp: 100,
  hunger: 100,
  thirst: 100,
  gatherRange: 70,
  attackRange: 62,
  attackArc: 1.1,
  attackCooldown: 0.45,
};

export const DAYS = [
  // day 1..5
  { hunger: 0.30, thirst: 0.35, nightCold: 1.2, nightLen: 40, boars: 1, snakes: 1, palms: 26, bushes: 14 },
  { hunger: 0.38, thirst: 0.44, nightLen: 45, nightCold: 1.8, boars: 1, snakes: 2, palms: 24, bushes: 13 },
  { hunger: 0.46, thirst: 0.54, nightLen: 50, nightCold: 2.4, boars: 2, snakes: 2, palms: 22, bushes: 12 },
  { hunger: 0.55, thirst: 0.65, nightLen: 55, nightCold: 3.0, boars: 2, snakes: 3, palms: 20, bushes: 11 },
  { hunger: 0.68, thirst: 0.80, nightLen: 60, nightCold: 4.0, boars: 3, snakes: 3, palms: 18, bushes: 10 },
];
export const DAY_LEN = 75; // seconds of daylight, every day
export const ESCAPE_DAY = 5;

export const COSTS = {
  axe: { wood: 3 },
  torch: { wood: 2, coconut: 1 },
  campfire: { wood: 4 },
  hut: { wood: 8 },
  signal: { wood: 6 },
  raft: { wood: 10, coconut: 4 },
};

export const EAT = {
  fruit: { hunger: 25, thirst: 5, hp: 0 },
  coconut: { hunger: 5, thirst: 30, hp: 0 },
  fish: { hunger: 30, thirst: 0, hp: 5 },
  meat: { hunger: 45, thirst: 0, hp: 5 },
};

export const BOAR = { hp: 60, speed: 95, chargeSpeed: 210, damage: 12, aggro: 230, attackRange: 40, cooldown: 1.0 };
export const SNAKE = { hp: 20, speed: 70, damage: 8, aggro: 260, attackRange: 34, cooldown: 1.5 };
export const AXE_DAMAGE = 34;
export const PUNCH_DAMAGE = 8;

export const WARM_RADIUS = 150; // campfire / hut shelter radius
export const TORCH_RADIUS = 130; // light radius while holding a torch
export const SNAKE_TORCH_KEEPOUT = 130; // snakes will not come closer than this to a lit torch

export const TITLE = 'PULAU TERPENCIL';
export const SUBTITLE = 'SURVIVAL GAME // 5 HARI DI PULAU';
