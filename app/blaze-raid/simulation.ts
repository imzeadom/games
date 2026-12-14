import { routes } from "./levels";
import { drawBossCards, type BossCard } from "./boss-cards";

// The game advances by one 60 Hz tick per step. All distances are world pixels.
export const WIDTH = 960;
export const HEIGHT = 540;
export const FLOOR = 450;
export const MAX_HP = 6;
export const DASH_CD = 60;
export const DIFFICULTIES = { normal: "普通", hard: "困难" } as const;
export type Difficulty = keyof typeof DIFFICULTIES;

export const STAGES = [
  { name: "黄昏港口", boss: "铁甲蛛王", width: 12030 },
  { name: "霓虹工厂", boss: "夜枭战舰", width: 12910 },
  { name: "云端要塞", boss: "熔核巨像", width: 13790 },
  { name: "极光冰原", boss: "冰牙战狼", width: 13650 },
  { name: "赤岩峡谷", boss: "狂沙巨蝎", width: 14530 },
  { name: "深海遗迹", boss: "深渊水母", width: 13800 },
  { name: "熔岩铸炉", boss: "炽焰魔龙", width: 15110 },
  { name: "星环核心", boss: "星环主宰", width: 15840 },
] as const;

export type Input = Partial<Record<"left" | "right" | "jump" | "fire" | "dash" | "burst", boolean>>;
export type EnemyKind = "drone" | "trooper" | "turret" | "boss";
export type DropKind = "health" | "spread" | "energy";
export type Point = { x: number; y: number };
export type Platform = Point & { width: number }; // top-left. y === FLOOR denotes ground.
export type Drop = Point & { kind: DropKind };
type Body = Point & {
  vx: number;
  vy: number;
  facing: -1 | 1;
  hp: number;
  flash: number;
}; // x,y = bottom center for bodies; center for projectiles/drops/events.
export type Player = Body & {
  grounded: boolean;
  invulnerable: number;
  dash: number;
  dashCooldown: number;
  spread: number;
  energy: number; // spread = ticks left, energy 0..100
  aim: number; // absolute world firing angle in radians
  fireCooldown: number;
  jumps: number;
  coyote: number;
  jumpBuffer: number;
};
export type Enemy = Body & {
  kind: EnemyKind;
  width: number;
  height: number;
  maxHp: number;
  id: number;
  age: number;
  origin: Point;
  fireCooldown: number;
};
export type Bullet = Point & {
  vx: number;
  vy: number;
  hostile: boolean;
  radius: number;
  appearance?: "hail" | "rock" | "bubble" | "ember";
  gravity?: number;
  bounces?: number;
};
export type Strike = { x: number; radius: number; ticks: number }; // vertical warning, 0 = impact
export type GameEvent = Point & {
  kind:
    | "jump"
    | "land"
    | "dash"
    | "fire"
    | "burst"
    | "hit"
    | "kill"
    | "hurt"
    | "pickup"
    | "checkpoint"
    | "boss"
    | "draw"
    | "strike"
    | "clear"
    | "fail"
    | "enemyFire";
  points?: number;
  drop?: DropKind;
};

export type Game = {
  status: "playing" | "drawing" | "cleared" | "failed";
  stage: number;
  difficulty: Difficulty;
  tick: number;
  score: number;
  kills: number;
  combo: number;
  comboTicks: number;
  camera: number;
  width: number;
  checkpoint: number; // world x
  bossActive: boolean;
  bossHand: readonly BossCard[];
  bossCard: BossCard | null;
  player: Player;
  enemies: Enemy[];
  bullets: Bullet[];
  drops: Drop[];
  platforms: Platform[];
  strikes: Strike[];
  events: GameEvent[]; // replaced each step
  previous: Input;
  checkpointScore: number;
  checkpointKills: number;
};

const CAMERA_LEAD = 304;
const DASH_TICKS = 12;
const RUN_SPEED = 4.9;
const BULLET_SPEED = 17;

function clamp(value: number, low: number, high: number) {
  return Math.max(low, Math.min(high, value));
}

function enemy(
  kind: EnemyKind,
  x: number,
  y: number,
  stage: number,
  id: number,
  difficulty: Difficulty,
): Enemy {
  const [width, height, baseHp] = {
    drone: [76, 48, 2],
    trooper: [74, 72, 3 + Number(stage >= 2)],
    turret: [93, 64, 6 + Math.min(2, stage)],
    boss: [
      [213, 168, 86],
      [232, 160, 103],
      [221, 226, 110],
      [216, 142, 111],
      [230, 176, 114],
      [178, 180, 116],
      [232, 184, 117],
      [230, 220, 127],
    ][stage],
  }[kind];
  // Each boss now has two health bars, with the same health in both phases.
  const hp = kind === "boss" && difficulty === "hard" ? Math.round(baseHp * 1.2) : baseHp;
  return {
    kind,
    id,
    x,
    y,
    width,
    height,
    hp,
    maxHp: hp,
    origin: { x, y },
    age: 0,
    vx: 0,
    vy: 0,
    facing: -1,
    flash: 0,
    fireCooldown: (difficulty === "hard" ? 30 : 40) + (id % 4) * 8,
  };
}

function buildRoute(stage: number, difficulty: Difficulty) {
  const width = STAGES[stage].width;
  const platforms: Platform[] = [];
  const enemies: Enemy[] = [];
  const drops: Drop[] = [];
  let floorStart = 0;
  for (const { start, gaps, ledges, guards, supplies } of routes[stage]) {
    for (const [x, size] of gaps) {
      platforms.push({ x: floorStart, y: FLOOR, width: start + x - floorStart });
      floorStart = start + x + size;
    }
    for (const [x, y, size] of ledges) platforms.push({ x: start + x, y, width: size });
    for (const [kind, x, y = FLOOR] of guards) {
      enemies.push(enemy(kind, start + x, y, stage, enemies.length, difficulty));
    }
    for (const [kind, x, y = FLOOR - 32] of supplies) drops.push({ kind, x: start + x, y });
  }
  platforms.push({ x: floorStart, y: FLOOR, width: width - floorStart });
  return { width, enemies, platforms, drops };
}

export function createGame(
  stage = 0,
  score = 0,
  difficulty: Difficulty = "normal",
  random = Math.random,
): Game {
  const start = routes[stage][0].start;
  return {
    stage,
    score,
    difficulty,
    ...buildRoute(stage, difficulty),
    status: "playing",
    tick: 0,
    kills: 0,
    combo: 0,
    comboTicks: 0,
    camera: 0,
    checkpoint: start,
    checkpointScore: score,
    checkpointKills: 0,
    bossActive: false,
    // Deal once per attempt. Simulation ticks and UI re-renders never reroll the hand.
    bossHand: drawBossCards(random),
    bossCard: null,
    bullets: [],
    strikes: [],
    events: [],
    previous: {},
    player: {
      x: start,
      y: FLOOR,
      vx: 0,
      vy: 0,
      facing: 1,
      hp: MAX_HP,
      flash: 0,
      grounded: true,
      invulnerable: 0,
      dash: 0,
      dashCooldown: 0,
      spread: 0,
      energy: 100,
      aim: 0,
      fireCooldown: 0,
      jumps: 0,
      coyote: 0,
      jumpBuffer: 0,
    },
  };
}

function enterArena(game: Game) {
  const x = game.width - 174;
  const y = [FLOOR, 273, FLOOR, FLOOR, FLOOR, 308, 284, 343][game.stage];
  game.bossActive = true;
  game.enemies = [enemy("boss", x, y, game.stage, -1, game.difficulty)];
  game.bullets = [];
  game.strikes = [];
  game.drops = [{ x: game.camera + 125, y: FLOOR - 32, kind: "health" }];
  game.player.hp = Math.max(4, game.player.hp);
  game.events.push({ kind: "boss", x, y });
}

export function selectBossCard(game: Game, card: BossCard) {
  if (game.status !== "drawing" || !game.bossHand.includes(card)) return false;
  const boss = game.enemies[0];
  boss.hp = boss.maxHp;
  boss.x = boss.origin.x;
  boss.y = boss.origin.y;
  boss.age = boss.flash = boss.vx = boss.vy = 0;
  game.bossCard = card;
  game.player.hp = Math.min(MAX_HP, game.player.hp + 2);
  game.player.invulnerable = Math.max(game.player.invulnerable, 60);
  game.previous = {};
  game.status = "playing";
  return true;
}

export function retryGame(previous: Game): Game {
  const game = createGame(previous.stage, previous.checkpointScore, previous.difficulty);
  const x = previous.checkpoint;
  game.kills = game.checkpointKills = previous.checkpointKills;
  game.checkpoint = game.player.x = x;
  game.camera = Math.max(0, x - CAMERA_LEAD);
  game.enemies = game.enemies.filter((e) => e.x >= x);
  game.drops = game.drops.filter((d) => d.x >= x);
  if (previous.bossActive) enterArena(game);
  return game;
}

function updateProgress(game: Game) {
  const p = game.player;
  game.camera = clamp(p.x - CAMERA_LEAD, game.camera, game.width - WIDTH);
  if (game.bossActive) return;

  // Sections begin on safe ground. Prior score and kills are committed only once,
  // so replaying a checkpoint never awards points again for the same encounter.
  const arena = game.width - WIDTH + CAMERA_LEAD;
  const next = routes[game.stage].find((s) => s.start > game.checkpoint)?.start ?? arena;
  if (p.x < next) return;
  game.checkpoint = next;
  game.checkpointScore = game.score;
  game.checkpointKills = game.kills;
  if (next === arena) {
    enterArena(game);
  } else {
    p.hp = Math.min(MAX_HP, p.hp + 1);
    game.events.push({ kind: "checkpoint", x: next, y: FLOOR });
  }
}

function hurt(game: Game, fell = false) {
  const p = game.player;
  if (p.hp <= 0 || (!fell && p.invulnerable > 0)) return;
  p.hp--;
  p.flash = 9;
  p.invulnerable = 88;
  game.combo = game.comboTicks = 0;
  if (fell) {
    const floor = game.platforms.find((s) => s.y === FLOOR && s.x + s.width >= p.x);
    if (floor) p.x = clamp(p.x, floor.x + 45, floor.x + floor.width - 45);
    p.vx = p.vy = p.dash = p.jumps = 0;
    p.y = FLOOR;
    p.grounded = true;
  }
  game.events.push({ kind: "hurt", x: p.x, y: p.y - 40 });
  if (!p.hp) {
    game.status = "failed";
    game.events.push({ kind: "fail", x: p.x, y: p.y - 40 });
  }
}

function move(game: Game, input: Input) {
  const p = game.player;
  const dir = Number(!!input.right) - Number(!!input.left);
  if (p.invulnerable) p.invulnerable--;
  if (p.flash) p.flash--;
  if (p.dashCooldown) p.dashCooldown--;
  if (p.dash) p.dash--;
  if (p.spread) p.spread--;
  if (p.fireCooldown) p.fireCooldown--;
  if (p.grounded) p.coyote = 6;
  else if (p.coyote) p.coyote--;
  if (p.jumpBuffer) p.jumpBuffer--;
  if (!p.dash && dir) p.facing = dir > 0 ? 1 : -1;
  if (input.dash && !game.previous.dash && !p.dashCooldown) {
    p.dash = DASH_TICKS;
    p.dashCooldown = DASH_CD;
    p.invulnerable = Math.max(p.invulnerable, DASH_TICKS + 4);
    game.events.push({ kind: "dash", x: p.x, y: p.y - 35 });
  }
  if (input.jump && !game.previous.jump) p.jumpBuffer = Math.max(8, p.dash + 2);
  if (p.dash) {
    p.vx = 14 * p.facing;
    p.vy = 0;
  } else {
    // Rapid starts, short braking and full air control keep inputs precise.
    p.vx = clamp(p.vx, -RUN_SPEED, RUN_SPEED);
    const onIce = game.stage === 3 && p.grounded;
    const acceleration = dir ? 1.7 : onIce ? 0.45 : 2.2;
    p.vx += clamp(dir * RUN_SPEED - p.vx, -acceleration, acceleration);
    if (!p.coyote && !p.grounded && !p.jumps) p.jumps = 1;
    if (p.jumpBuffer && p.jumps < 2) {
      p.vy = p.jumps ? -11.9 : -13.0;
      p.jumps++;
      p.grounded = false;
      p.jumpBuffer = p.coyote = 0;
      game.events.push({ kind: "jump", x: p.x, y: p.y });
    }
    if (!input.jump && p.vy < -7.5) p.vy = -7.5;
    // In the submerged ruins the same jump reaches the higher galleries.
    p.vy = game.stage === 5 ? Math.min(9, p.vy + 0.36) : Math.min(16, p.vy + 0.49);
  }
  p.x = clamp(p.x + p.vx, game.camera + 22, game.width - 24);
  const lastY = p.y;
  const landed = p.grounded;
  p.y += p.vy;
  if (p.y < 92) {
    p.y = 92;
    p.vy = 0;
  }
  p.grounded = false;
  for (const s of game.platforms) {
    if (p.x + 10 < s.x || p.x - 10 > s.x + s.width || lastY > s.y || p.y < s.y) continue;
    if (!landed && p.vy > 4) game.events.push({ kind: "land", x: p.x, y: s.y });
    p.y = s.y;
    p.vy = p.jumps = 0;
    p.grounded = true;
  }
  if (p.y > HEIGHT + 64) hurt(game, true);
}

function charge(p: Player, amount: number) {
  p.energy = Math.min(100, p.energy + amount);
}

function collect(game: Game) {
  const p = game.player;
  game.drops = game.drops.filter((d) => {
    if (d.x < game.camera - 50) return false;
    if (Math.abs(p.x - d.x) > 36 || Math.abs(p.y - 36 - d.y) > 46) return true;
    if (d.kind === "health") {
      if (p.hp === MAX_HP) return true;
      p.hp = Math.min(MAX_HP, p.hp + 2);
    } else if (d.kind === "spread") p.spread = 420;
    else charge(p, 45);
    game.events.push({ kind: "pickup", x: d.x, y: d.y, drop: d.kind });
    return false;
  });
}

function damage(game: Game, e: Enemy, amount: number, point: Point) {
  e.hp = Math.max(0, e.hp - amount);
  e.flash = 5;
  if (e.hp > 0) {
    if (e.kind === "boss" && amount === 1) charge(game.player, 1);
    game.events.push({ kind: "hit", x: point.x, y: point.y });
    return;
  }
  if (e.kind === "boss" && !game.bossCard) {
    game.status = "drawing";
    game.bullets = [];
    game.strikes = [];
    game.events.push({ kind: "draw", x: e.x, y: e.y - e.height / 2 });
    return;
  }
  game.kills++;
  game.combo++;
  game.comboTicks = 156;
  const base = { trooper: 100, drone: 150, turret: 200, boss: 2000 }[e.kind];
  const points = base + Math.min(game.combo - 1, 12) * 25;
  game.score += points;
  charge(game.player, 9);
  const x = e.x;
  const y = e.y - e.height / 2;
  game.events.push({ kind: "kill", x, y, points });

  if (e.kind === "boss") {
    game.status = "cleared";
    const bonus = game.player.hp * 200 + 1000;
    game.score += bonus;
    game.events.push({ kind: "clear", x, y, points: bonus });
    game.bullets = [];
    game.strikes = [];
  } else if (e.kind === "turret" && e.id % 2 === 0) {
    game.drops.push({ x, y, kind: "energy" });
  }
}

function assistedAim(game: Game) {
  const p = game.player;
  const y = p.y - 51;
  let best = Infinity;
  let aim = p.facing > 0 ? 0 : Math.PI;
  for (const e of game.enemies) {
    const dx = e.x - p.x;
    const dy = e.y - e.height * 0.5 - y;
    const distance = Math.hypot(dx, dy);
    if (e.hp <= 0 || dx * p.facing < 0 || distance > best) continue;
    if (e.x < game.camera || e.x > game.camera + WIDTH) continue;
    best = distance;
    // Lead the moving target slightly. Limit prediction on oscillating drones.
    const lead = Math.min(distance / BULLET_SPEED, 20);
    aim = Math.atan2(dy + e.vy * lead, dx + e.vx * lead);
  }
  return aim;
}

function playerAttack(game: Game, input: Input) {
  const p = game.player;
  if (input.burst && !game.previous.burst && p.energy === 100) {
    p.energy = 0;
    p.invulnerable = Math.max(p.invulnerable, 30);
    game.bullets = game.bullets.filter((b) => !b.hostile);
    game.strikes = [];
    game.events.push({ kind: "burst", x: p.x, y: p.y - 40 });
    for (const e of game.enemies) {
      if (e.x < game.camera || e.x > game.camera + WIDTH || e.hp <= 0) continue;
      damage(game, e, 24, { x: e.x, y: e.y - e.height / 2 });
    }
  }
  p.aim = assistedAim(game);
  if (!input.fire || p.fireCooldown || game.status !== "playing") return;
  p.fireCooldown = p.spread ? 5 : 6;
  const x = p.x + Math.cos(p.aim) * 39;
  const y = p.y - 51 + Math.sin(p.aim) * 39;
  for (const offset of p.spread ? [-0.18, 0, 0.18] : [0]) {
    const vx = Math.cos(p.aim + offset) * BULLET_SPEED;
    const vy = Math.sin(p.aim + offset) * BULLET_SPEED;
    game.bullets.push({ x, y, vx, vy, hostile: false, radius: 5 });
  }
  game.events.push({ kind: "fire", x, y });
}

function volley(game: Game, e: Enemy, count: number, speed: number, spacing = 0.19) {
  if (game.difficulty === "hard") speed *= 1.15;
  const p = game.player;
  const x = e.x + e.facing * e.width * 0.35;
  const y = e.y - e.height * 0.47;
  const aim = Math.atan2(p.y - 35 - y, p.x - x);
  for (let i = 0; i < count; i++) {
    const angle = aim + (i - (count - 1) / 2) * spacing;
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed;
    game.bullets.push({ x, y, vx, vy, hostile: true, radius: e.kind === "boss" ? 9 : 7 });
  }
  game.events.push({ kind: "enemyFire", x, y });
}

function updateGuard(game: Game, e: Enemy) {
  const t = e.age;
  const extra = Math.min(2, game.stage);
  if (e.kind === "drone") {
    e.x = e.origin.x + Math.sin(t * 0.032) * 93;
    e.y = e.origin.y + Math.sin(t * 0.056) * 43;
  } else if (e.kind === "trooper") {
    e.x = e.origin.x - Math.sin(t * 0.034) * 37;
  }
  if (e.x >= game.camera && e.x <= game.camera + WIDTH && --e.fireCooldown <= 0) {
    const count = e.kind === "turret" ? 3 : 1;
    volley(game, e, count, 3.7 + extra * 0.62, 0.17);
    const interval = (e.kind === "turret" ? 110 : 100) - extra * 14;
    e.fireCooldown = game.difficulty === "hard" ? Math.round(interval * 0.8) : interval;
  }
}

function mark(game: Game, x: number, radius: number, ticks: number) {
  game.strikes.push({ x, radius, ticks });
}

// A radial pattern leaves widening lanes for a player who keeps their distance.
function ring(game: Game, e: Enemy, rays: number, speed: number, offset: number) {
  if (game.difficulty === "hard") speed *= 1.15;
  const x = e.x;
  const y = e.y - e.height / 2;
  for (let i = 0; i < rays; i++) {
    const angle = (2 * Math.PI * i) / rays + offset;
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed;
    game.bullets.push({ x, y, vx, vy, hostile: true, radius: 9 });
  }
  game.events.push({ kind: "enemyFire", x, y });
}

function wolf(game: Game, e: Enemy, angry: boolean) {
  // Leap in, release a pair of low ice waves, then bound back to safety.
  const t = e.age % 326;
  const leap = clamp((t - 107) / 63, 0, 1);
  const retreat = clamp((t - 232) / 70, 0, 1);
  e.x = e.origin.x - 503 * (leap - retreat);
  e.y = FLOOR - 168 * Math.sin(Math.PI * leap) - 92 * Math.sin(Math.PI * retreat);
  if (t === 48 || (angry && t === 274)) volley(game, e, 3, 5, 0.21);
  if (t === 108) mark(game, game.player.x, 53, 63);
  if (t === 170) {
    for (const vx of [-5.7, 5.7]) {
      game.bullets.push({ x: e.x, y: FLOOR - 25, vx, vy: 0, radius: 13, hostile: true });
    }
  }
}

function scorpion(game: Game, e: Enemy, angry: boolean) {
  const t = e.age % 286;
  e.x = e.origin.x - 116 * (1 - Math.cos((2 * Math.PI * t) / 286));
  if (t === 49 || t === 191) {
    // Lob bouncing shots that land in a fan centered on the hero's last position.
    const x = e.x + e.facing * 43;
    const y = e.y - e.height + 40;
    const vx = (game.player.x - x) / 71;
    for (const offset of angry ? [-2.7, 0, 2.7] : [-1.7, 1.7]) {
      game.bullets.push({
        x,
        y,
        vx: vx + offset,
        vy: -6.9,
        radius: 12,
        hostile: true,
        gravity: 0.24,
        appearance: "rock",
        bounces: 1,
      });
    }
    game.events.push({ kind: "enemyFire", x, y });
  }
  if (t === 106) {
    mark(game, game.player.x, 45, 58);
    mark(game, game.player.x + 238, 45, 58);
  }
  if (t === 238) volley(game, e, angry ? 5 : 3, 4.6);
}

function jellyfish(game: Game, e: Enemy, angry: boolean) {
  // Opposing pulses leave different gaps on each pass of the figure eight.
  const phase = (e.age * Math.PI) / 216;
  e.x = e.origin.x - 199 * (1 - Math.cos(phase));
  e.y = e.origin.y + Math.sin(phase * 2) * 60;
  const t = e.age % 288;
  if (t === 43 || t === 104 || t === 207) ring(game, e, angry ? 16 : 12, 3.6, phase);
  if (t === 135) {
    mark(game, game.player.x, 52, 58);
    if (angry) mark(game, game.player.x + 225, 47, 74);
  }
  if (t === 256) volley(game, e, 3, 4.2, 0.26);
}

function dragon(game: Game, e: Enemy, angry: boolean) {
  // Dive low in the middle of the pass and leave a trail of falling fire.
  const t = e.age % 344;
  const dive = Math.sin(Math.PI * clamp((t - 92) / 188, 0, 1));
  e.x = e.origin.x - 474 * dive;
  e.y = e.origin.y + 123 * dive ** 4;
  if (t === 62 || t === 299) volley(game, e, angry ? 5 : 3, 5.1, 0.16);
  if (t === 98) mark(game, game.player.x, 60, 59);
  if (t >= 108 && t <= 250 && t % 20 === 0) {
    const x = e.x;
    const y = e.y - 40;
    game.bullets.push({
      x,
      y,
      vx: -1.8,
      vy: 2.8,
      radius: 14,
      hostile: true,
      gravity: 0.1,
      appearance: "ember",
    });
    game.events.push({ kind: "enemyFire", x, y });
  }
  if (angry && t === 184) {
    for (const vx of [-5, 5]) {
      game.bullets.push({ x: e.x, y: FLOOR - 26, vx, vy: 0, radius: 12, hostile: true });
    }
  }
}

function starLord(game: Game, e: Enemy) {
  const t = e.age % 342;
  const phase = (game.bossCard ? 1 : 0.5) - (0.5 * e.hp) / e.maxHp;
  const orbit = (2 * Math.PI * t) / 342;
  e.x = e.origin.x - 132 * (1 - Math.cos(orbit));
  e.y = e.origin.y + 56 * Math.sin(orbit);
  // Rotating five-point stars, then converging columns. At low health,
  // the direction reverses and a second star appears between the first rays.
  if (t >= 45 && t <= 120 && t % 15 === 0) {
    ring(game, e, phase > 0.68 ? 10 : 5, 4.1, orbit * (phase > 0.68 ? -2 : 2));
  }
  if (t === 146) {
    const target = game.player.x;
    mark(game, target, 56, 72);
    for (const side of [-1, 1]) {
      mark(game, target + 254 * side, 57, 49);
    }
  }
  if (t === 251 || t === 296) volley(game, e, phase > 0.33 ? 5 : 3, 5.2, 0.19);
}

// The chosen attack runs alongside the boss's own movement and attacks.
function cardAttack(game: Game, e: Enemy, card: BossCard) {
  const t = e.age % (game.difficulty === "hard" ? 150 : 180);
  if (t !== 75 && !(card === "thunder" && t === 111)) return;
  const target = game.player.x;
  if (card === "pulse") {
    ring(game, e, 14, 3.8, e.age * 0.01);
  } else if (card === "thunder") {
    mark(game, target, 44, 48);
  } else if (card === "wave") {
    for (const vx of [-5.4, 5.4]) {
      game.bullets.push({ x: e.x, y: FLOOR - 22, vx, vy: 0, radius: 14, hostile: true });
    }
    game.events.push({ kind: "enemyFire", x: e.x, y: FLOOR - 22 });
  } else if (card === "hail") {
    for (let x = game.camera + 138; x < game.camera + WIDTH; x += 155) {
      game.bullets.push({
        x,
        y: 0,
        vx: -1.35,
        vy: 4.5,
        radius: 11,
        hostile: true,
        appearance: "hail",
      });
    }
  } else if (card === "rock") {
    for (const side of [-1, 1]) {
      game.bullets.push({
        x: clamp(target + side * 142, game.camera + 18, game.camera + WIDTH - 18),
        y: 0,
        vx: -side * 2,
        vy: 1,
        gravity: 0.15,
        radius: 15,
        hostile: true,
        appearance: "rock",
        bounces: 1,
      });
    }
  }
}

function updateBoss(game: Game, e: Enemy) {
  const t = e.age;
  const angry = game.bossCard !== null;
  const target = game.player.x;
  if (game.stage === 0) {
    // A vertical strike marks the start of the ground charge.
    const phase = t % 310;
    const travel = clamp((phase - 195) / 32, 0, 1) - clamp((phase - 245) / 65, 0, 1);
    e.x = e.origin.x - travel * 466 - Math.sin(t * 0.03) * 26;
    if (phase === 150) mark(game, target, 50, 48);
    if ([56, 126, 264].includes(phase)) volley(game, e, angry ? 5 : 3, angry ? 5.2 : 4.2);
  } else if (game.stage === 1) {
    // Aerial patrol alternates short salvos and a delayed vertical sweep.
    e.x = e.origin.x - (1 - Math.cos(t * 0.021)) * 210;
    e.y = e.origin.y + Math.sin(t * 0.031) * 77;
    const phase = t % 245;
    if ([45, 66, 87].includes(phase)) volley(game, e, angry ? 3 : 1, 5.1);
    if (phase === 115) {
      const direction = target < game.camera + WIDTH / 2 ? 1 : -1;
      for (let i = 0; i < (angry ? 5 : 3); i++)
        mark(game, target + 120 * i * direction, 43, 49 + i * 14);
    }
  } else if (game.stage === 2) {
    // The giant jumps, slams and projects mirrored rows of shockwaves.
    const phase = t % 270;
    const leap = Math.sin(Math.PI * clamp((phase - 113) / 63, 0, 1));
    e.x = e.origin.x - 168 * (1 - Math.cos(t * 0.023));
    e.y = e.origin.y - 124 * leap;
    if ([36, 92, 229].includes(phase)) volley(game, e, angry ? 7 : 5, angry ? 5.6 : 4.7, 0.22);
    if (phase === 124) {
      mark(game, target, 69, 53);
      if (angry) {
        mark(game, target + 225, 62, 53);
        mark(game, target - 225, 62, 53);
      }
    }
    if (phase === 176) {
      for (const vx of [-6, 6]) {
        game.bullets.push({ x: e.x, y: FLOOR - 20, vx, vy: 0, hostile: true, radius: 14 });
      }
      game.events.push({ kind: "strike", x: e.x, y: FLOOR });
    }
  } else if (game.stage === 3) wolf(game, e, angry);
  else if (game.stage === 4) scorpion(game, e, angry);
  else if (game.stage === 5) jellyfish(game, e, angry);
  else if (game.stage === 6) dragon(game, e, angry);
  else starLord(game, e);
  if (game.bossCard) cardAttack(game, e, game.bossCard);
}

function updateEnemies(game: Game) {
  const p = game.player;
  for (const e of game.enemies) {
    if (e.hp <= 0 || (e.age === 0 && e.x > game.camera + WIDTH)) continue;
    const { x, y } = e;
    if (e.flash) e.flash--;
    e.age++;
    e.facing = p.x >= e.x ? 1 : -1;
    if (e.kind === "boss") updateBoss(game, e);
    else updateGuard(game, e);
    e.vx = e.x - x;
    e.vy = e.y - y;
  }
}

function updateBullets(game: Game) {
  const p = game.player;
  const active: Bullet[] = [];
  for (const b of game.bullets) {
    if (b.gravity) b.vy += b.gravity;
    b.x += b.vx;
    b.y += b.vy;
    if (b.bounces && b.y >= FLOOR - b.radius && b.vy > 0) {
      b.y = FLOOR - b.radius;
      b.vy *= -0.65;
      b.bounces--;
    }
    if (b.x < game.camera - 12 || b.x > game.camera + WIDTH + 12 || b.y < -12 || b.y > FLOOR + 12)
      continue;
    if (b.hostile) {
      if (Math.abs(p.x - b.x) < 13 + b.radius && Math.abs(p.y - 34 - b.y) < 25 + b.radius) {
        hurt(game);
        if (game.status === "failed") return;
        continue;
      }
    } else {
      const hit = game.enemies.find(
        (e) =>
          e.hp > 0 &&
          e.x >= game.camera &&
          e.x <= game.camera + WIDTH &&
          Math.abs(e.x - b.x) <= e.width * 0.47 + b.radius &&
          Math.abs(e.y - e.height / 2 - b.y) <= e.height * 0.48 + b.radius,
      );
      if (hit) {
        damage(game, hit, 1, b);
        if (game.status !== "playing") return;
        continue;
      }
    }
    active.push(b);
  }
  game.bullets = active;
}

function updateHazards(game: Game) {
  const p = game.player;
  game.strikes = game.strikes.filter((s) => {
    if (--s.ticks > 0) return true;
    game.events.push({ kind: "strike", x: s.x, y: FLOOR });
    if (Math.abs(p.x - s.x) <= s.radius + 8) hurt(game);
    if (game.stage === 6 && !game.bossActive) {
      for (const vx of [-2.8, 2.8]) {
        game.bullets.push({
          x: s.x,
          y: FLOOR,
          vx,
          vy: -8,
          gravity: 0.2,
          appearance: "ember",
          radius: 10,
          hostile: true,
        });
      }
    }
    return false;
  });
  for (const e of game.enemies) {
    if (
      Math.abs(p.x - e.x) < e.width * 0.38 + 13 &&
      Math.abs(p.y - 34 - e.y + e.height / 2) < e.height * 0.41 + 25
    )
      hurt(game);
  }
}

function routeHazards(game: Game) {
  const { stage, tick } = game;
  const x = game.player.x;
  if ((stage === 1 || stage === 2) && tick % 220 === 0) {
    mark(game, x, 48, 53);
    if (stage === 2) mark(game, x + 220, 48, 53);
  } else if (stage === 3 && tick % 186 === 0) {
    // Two slanting rows of hail with a clear lane between them.
    for (const dx of [188, 545]) {
      game.bullets.push({
        x: x + dx,
        y: 0,
        vx: -1.4,
        vy: 4.6,
        radius: 11,
        hostile: true,
        appearance: "hail",
      });
    }
  } else if (stage === 4 && tick % 203 === 0) {
    // Falling debris rehearses the scorpion's bouncing projectiles.
    const dx = tick % 406 === 0 ? 310 : 520;
    game.bullets.push({
      x: x + dx,
      y: 0,
      vx: -2,
      vy: 2,
      radius: 15,
      hostile: true,
      gravity: 0.18,
      appearance: "rock",
      bounces: 2,
    });
  } else if (stage === 5 && tick % 169 === 0) {
    for (const dx of [208, 466]) {
      game.bullets.push({
        x: x + dx,
        y: FLOOR,
        vx: -1.2,
        vy: -2.8,
        radius: 12,
        hostile: true,
        appearance: "bubble",
      });
    }
  } else if (stage === 6 && tick % 235 === 0) {
    mark(game, x + 120, 51, 54);
    mark(game, x + 405, 51, 54);
  } else if (stage === 7 && tick % 212 === 0) {
    // A staggered orbital barrage encourages changing lanes or dashing past.
    mark(game, x, 46, 52);
    mark(game, x + 170, 46, 64);
    mark(game, x + 445, 46, 72);
  }
}

export function stepGame(game: Game, input: Input) {
  game.events = [];
  if (game.status !== "playing") return;
  game.tick++;
  if (game.comboTicks && --game.comboTicks === 0) game.combo = 0;
  if (game.tick % 24 === 0) charge(game.player, 1);
  move(game, input);
  if (game.player.hp <= 0) return;
  updateProgress(game);
  collect(game);
  updateEnemies(game);
  if (!game.bossActive) routeHazards(game);
  playerAttack(game, input);
  if (game.status === "playing") updateBullets(game);
  game.enemies = game.enemies.filter(
    (e) => game.status === "drawing" || (e.hp > 0 && e.x > game.camera - e.width),
  );
  if (game.status === "playing") updateHazards(game);
  game.previous = { ...input };
}
