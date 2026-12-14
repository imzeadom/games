import assert from "node:assert/strict";
import test from "node:test";
import { BOSS_CARDS } from "../app/blaze-raid/boss-cards.ts";
import {
  createGame,
  stepGame,
  retryGame,
  selectBossCard,
  STAGES,
  WIDTH,
  FLOOR,
  MAX_HP,
  DASH_CD,
} from "../app/blaze-raid/simulation.ts";

function advance(game, count, input = {}) {
  for (let i = 0; i < count; i++) stepGame(game, input);
}

function underFire(game) {
  game.bullets.push({
    x: game.player.x + 4,
    y: game.player.y - 35,
    vx: -4,
    vy: 0,
    hostile: true,
    radius: 7,
  });
}

test("grounded enemies and pickups sit on platforms, and every pit is dashable", () => {
  for (let stage = 0; stage < STAGES.length; stage++) {
    const { enemies, platforms, drops } = createGame(stage);
    const supported = (x, y) => platforms.some((s) => s.y === y && s.x <= x && x <= s.x + s.width);
    for (const e of enemies) {
      if (e.kind !== "drone") assert.ok(supported(e.x, e.y));
    }
    for (const d of drops) assert.ok(supported(d.x, d.y + 32));
    const ground = platforms.filter((s) => s.y === FLOOR);
    for (const [index, span] of ground.slice(1).entries()) {
      const game = createGame(stage);
      game.player.x = ground[index].x + ground[index].width - 5;
      advance(game, 12, { right: true, dash: true });
      assert.ok(game.player.x >= span.x && game.player.grounded);
      assert.equal(game.player.hp, MAX_HP);
    }
  }
});

test("jump height, mid-air jump, edge grace and queued landing inputs", () => {
  const tap = createGame();
  const held = createGame();
  stepGame(tap, { jump: true });
  advance(tap, 13);
  advance(held, 14, { jump: true });
  assert.ok(held.player.y < tap.player.y);
  assert.equal(held.player.jumps, 1);
  stepGame(tap, { jump: true });
  assert.equal(tap.player.jumps, 2);
  assert.ok(tap.player.vy < -10);
  stepGame(tap, {});
  stepGame(tap, { jump: true });
  assert.equal(
    tap.events.some((e) => e.kind === "jump"),
    false,
  );
  while (tap.tick < 90 && (tap.player.vy < 0 || tap.player.y < FLOOR - 32)) stepGame(tap, {});
  stepGame(tap, { jump: true });
  advance(tap, 5);
  assert.equal(tap.player.jumps, 1);
  assert.ok(tap.player.vy < 0);

  const edge = createGame();
  edge.platforms = [{ x: 0, y: FLOOR, width: edge.player.x }];
  advance(edge, 6, { right: true });
  assert.equal(edge.player.grounded, false);
  stepGame(edge, { jump: true });
  assert.equal(edge.player.jumps, 1);
  assert.ok(edge.player.vy < -10);
});

test("dash evades damage, buffers jumps and cannot be repeated during cooldown", () => {
  const game = createGame();
  const p = game.player;
  const start = p.x;
  underFire(game);
  stepGame(game, { dash: true, jump: true });
  assert.equal(p.hp, MAX_HP);
  assert.equal(p.dashCooldown, DASH_CD);
  advance(game, 12);
  assert.ok(p.x - start > 150);
  assert.ok(p.vy < 0);
  stepGame(game, { dash: true });
  assert.equal(p.dash, 0);
  advance(game, DASH_CD);
  stepGame(game, { dash: true });
  assert.ok(p.dash > 0);
});

test("a burst cancels strikes and bullets, scores visible enemies and spends energy", () => {
  const game = createGame();
  underFire(game);
  game.strikes.push({ x: game.player.x, radius: 45, ticks: 1 });
  stepGame(game, { burst: true });
  assert.equal(game.player.hp, MAX_HP);
  assert.equal(game.strikes.length, 0);
  assert.equal(game.bullets.length, 0);
  assert.equal(game.kills, 2);
  assert.equal(game.combo, game.kills);
  assert.ok(game.score > 0 && game.player.energy < 100);
  assert.ok(game.enemies.length > 0);
  stepGame(game, {});
  stepGame(game, { burst: true });
  assert.equal(
    game.events.some((e) => e.kind === "burst"),
    false,
  );
});

test("collecting spread changes automatic fire, recovery prevents stacked hits", () => {
  const game = createGame();
  const p = game.player;
  game.drops.push({ x: p.x, y: p.y - 32, kind: "spread" });
  underFire(game);
  underFire(game);
  stepGame(game, { fire: true });
  assert.equal(p.hp, MAX_HP - 1);
  assert.equal(game.bullets.length, 3);
  assert.ok(p.spread > 0);
  advance(game, 5, { fire: true });
  assert.equal(game.bullets.length, 6);
  game.drops.push({ x: p.x, y: p.y - 32, kind: "health" });
  stepGame(game, {});
  assert.equal(p.hp, MAX_HP);
});

test("ice adds a short glide and underwater jumps reach the highest galleries", () => {
  const ordinary = createGame(0);
  const ice = createGame(3);
  const sea = createGame(5);
  for (const game of [ordinary, ice, sea]) {
    advance(game, 8, { right: true });
    advance(game, 4);
  }
  assert.equal(ordinary.player.vx, 0);
  assert.ok(ice.player.vx > 0);
  advance(ice, 12);
  assert.equal(ice.player.vx, 0);
  advance(ordinary, 32, { jump: true });
  advance(sea, 32, { jump: true });
  assert.ok(sea.player.y < ordinary.player.y - 50);
});

test("new routes introduce hail, bouncing rocks, rising bubbles, vents and orbital strikes", () => {
  function firstHazard(stage) {
    const game = createGame(stage);
    game.enemies = []; // isolate scenery hazards from normal enemy shots
    while (!game.bullets.length && !game.strikes.length && game.tick < 300) stepGame(game, {});
    return game;
  }
  const hail = firstHazard(3).bullets;
  assert.ok(hail.length >= 2 && hail.every((b) => b.vx < 0 && b.vy > 0));
  const rocks = firstHazard(4);
  const rock = rocks.bullets[0];
  for (let i = 0; i < 100 && rock.vy >= 0; i++) stepGame(rocks, {});
  assert.ok(rock.vy < 0 && rock.y <= FLOOR);
  const bubbles = firstHazard(5).bullets;
  assert.ok(bubbles.length && bubbles.every((b) => b.vy < 0));
  const vents = firstHazard(6);
  assert.equal(vents.bullets.length, 0);
  assert.ok(vents.strikes[0].ticks > 30);
  advance(vents, vents.strikes[0].ticks);
  assert.ok(vents.bullets.some((b) => b.vy < 0 && b.gravity > 0));
  const orbit = firstHazard(7);
  assert.equal(new Set(orbit.strikes.map((s) => s.ticks)).size, 3);
});

function campaignInput(game) {
  const p = game.player;
  if (!game.bossActive) {
    const gap = game.platforms.some((s) => {
      const distance = s.x + s.width - p.x;
      return s.y === FLOOR && distance >= 20 && distance <= 50;
    });
    return {
      right: true,
      fire: true,
      jump: gap || p.vy < 0,
      burst: game.difficulty === "hard" && p.hp <= 4 && p.energy === 100,
    };
  }
  // Retreat to the health pickup, turn towards the boss and evade its attacks.
  const dash = game.strikes.some((s) => Math.abs(p.x - s.x) < s.radius + 10 && s.ticks < 12);
  const jump = game.bullets.some(
    (b) => b.hostile && b.x >= p.x && b.x < p.x + 138 && b.y > p.y - 80,
  );
  const safeBehind = !game.strikes.some((s) => s.x + s.radius + 10 < p.x);
  const left = p.x - game.camera > (p.facing < 0 ? 109 : 120) && !p.dash && !dash && safeBehind;
  return {
    left,
    right: !left && p.facing < 0,
    fire: true,
    jump: jump || p.vy < 0,
    dash,
    burst: p.energy === 100,
  };
}

function playCampaign(difficulty, card, random) {
  let score = 0;
  assert.equal(STAGES.length, 8);
  for (let i = 0; i < STAGES.length; i++) {
    const game = createGame(i, score, difficulty, random);
    const log = [];
    while (game.status === "playing" && game.tick < 5000) {
      stepGame(game, campaignInput(game));
      for (const e of game.events) log.push(e.kind);
      if (game.status === "drawing") {
        assert.equal(new Set(game.bossHand).size, 3);
        assert.equal(selectBossCard(game, card), true);
        assert.equal(game.enemies[0].hp, game.enemies[0].maxHp);
      }
    }
    assert.equal(game.status, "cleared", STAGES[i].name);
    assert.equal(game.camera, game.width - WIDTH);
    assert.ok(game.score > score);
    assert.equal(log.filter((kind) => kind === "checkpoint").length, 3);
    assert.equal(log.filter((kind) => kind === "draw").length, 1);
    assert.equal(log.filter((kind) => kind === "clear").length, 1);
    for (const event of ["jump", "dash", "hit", "pickup", "burst", "boss", "strike"]) {
      assert.ok(log.includes(event), `Missing ${event} on stage ${i}`);
    }
    const finalTick = game.tick;
    score = game.score;
    stepGame(game, { fire: true });
    assert.equal(game.tick, finalTick);
    assert.equal(game.score, score);
  }
}

const cards = Object.keys(BOSS_CARDS);
for (const difficulty of ["normal", "hard"]) {
  for (const [index, card] of cards.entries()) {
    test(`all eight stages with continuous scoring, ${difficulty} difficulty and ${card}`, () => {
      // Force one card into the draw without changing the game state or combat rules.
      playCampaign(difficulty, card, () => (index + 0.5) / cards.length);
    });
  }
}

function startArena(difficulty = "normal", random = () => 0) {
  const game = createGame(0, 500, difficulty, random);
  game.player.x = game.width - WIDTH + 320;
  while (!game.bossActive && game.tick < 10) stepGame(game, {});
  assert.ok(game.bossActive);
  return game;
}

test("hard mode changes enemy timing, projectile speed and both boss health bars", () => {
  const normal = createGame();
  const hard = createGame(0, 0, "hard");
  assert.equal(normal.difficulty, "normal");
  advance(normal, 30);
  advance(hard, 30);
  assert.ok(!normal.bullets.length && hard.bullets.length);
  advance(normal, 10);
  const speed = (b) => Math.hypot(b.vx, b.vy);
  assert.ok(speed(hard.bullets[0]) > speed(normal.bullets[0]));
  assert.ok(hard.enemies[0].fireCooldown < normal.enemies[0].fireCooldown);
  const easyBoss = startArena();
  const hardBoss = startArena("hard");
  for (const game of [easyBoss, hardBoss]) {
    game.enemies[0].hp = 1;
    stepGame(game, { burst: true });
    assert.equal(game.status, "drawing");
    assert.equal(selectBossCard(game, game.bossHand[0]), true);
  }
  assert.ok(hardBoss.enemies[0].hp > easyBoss.enemies[0].hp);
});

test("drawing freezes combat, clears hazards and awards no kill or points until phase two", () => {
  const game = startArena("hard");
  const boss = game.enemies[0];
  const [card, other] = game.bossHand;
  assert.equal(selectBossCard(game, card), false);
  game.player.hp = 2;
  game.strikes.push({ x: game.player.x, radius: 100, ticks: 1 });
  boss.hp = 1;
  const hit = { x: boss.x, y: boss.y - 40, vx: 0, vy: 0, hostile: false, radius: 5 };
  game.bullets.push(hit, { ...hit });
  underFire(game);
  stepGame(game, {});
  assert.equal(game.status, "drawing");
  assert.equal(game.bullets.length + game.strikes.length, 0);
  assert.equal(game.player.hp, 2);
  assert.equal(game.score, 500);
  assert.equal(game.kills, 0);
  const tick = game.tick;
  advance(game, 120, { right: true, fire: true, burst: true });
  assert.equal(game.tick, tick);
  assert.equal(
    selectBossCard(
      game,
      cards.find((id) => !game.bossHand.includes(id)),
    ),
    false,
  );
  assert.equal(selectBossCard(game, card), true);
  assert.equal(selectBossCard(game, other), false);
  assert.equal(game.bossCard, card);
  assert.equal(game.player.hp, 4);
  assert.equal(boss.hp, boss.maxHp);
  const retry = retryGame(game);
  assert.equal(retry.difficulty, "hard");
  assert.equal(retry.bossCard, null);
  assert.equal(retry.enemies[0].hp, boss.maxHp);
  assert.equal(retry.score, 500);
  boss.hp = 1;
  stepGame(game, { burst: true });
  assert.equal(game.status, "cleared");
  assert.equal(game.kills, 1);
  assert.ok(game.score > 500);
});

test("each card creates a distinct additional boss attack", () => {
  for (const [index, card] of cards.entries()) {
    const game = startArena("normal", () => (index + 0.5) / cards.length);
    game.enemies[0].hp = 1;
    stepGame(game, { burst: true });
    selectBossCard(game, card);
    advance(game, 74);
    game.bullets = [];
    stepGame(game, {});
    if (card === "pulse") assert.equal(game.bullets.length, 14);
    if (card === "wave")
      assert.deepEqual(
        game.bullets.map((b) => b.vy),
        [0, 0],
      );
    if (card === "rock") assert.equal(game.bullets.filter((b) => b.bounces).length, 2);
    if (card === "hail") assert.ok(game.bullets.filter((b) => b.appearance === "hail").length >= 4);
    if (card === "thunder") {
      assert.equal(game.strikes.length, 1);
      advance(game, 36, { right: true });
      assert.equal(game.strikes.length, 2);
      assert.notEqual(game.strikes[0].x, game.strikes[1].x);
    }
  }
});

test("failure and retry roll back to a safe checkpoint, including boss arenas", () => {
  const game = createGame();
  const start = game.checkpoint;
  while (game.tick < 900 && game.checkpoint === start && game.status === "playing") {
    stepGame(game, campaignInput(game));
  }
  const { checkpoint, score, kills } = game;
  assert.ok(checkpoint > start && score > 0);
  advance(game, 120, { right: true, fire: true });
  advance(game, 45, { right: true });
  advance(game, 1800);
  assert.equal(game.status, "failed");
  assert.ok(game.score > score);
  const retry = retryGame(game);
  assert.equal(retry.score, score);
  assert.equal(retry.kills, kills);
  assert.equal(retry.player.x, checkpoint);
  assert.equal(retry.player.hp, MAX_HP);
  assert.ok(retry.enemies.every((e) => e.x >= checkpoint));
  while (retry.tick < 3000 && !retry.bossActive && retry.status === "playing") {
    stepGame(retry, campaignInput(retry));
  }
  assert.equal(retry.bossActive, true);
  advance(retry, 2100);
  assert.equal(retry.status, "failed");
  const arena = retryGame(retry);
  assert.equal(arena.status, "playing");
  assert.equal(arena.bossActive, true);
  assert.equal(arena.enemies.length, 1);
  assert.equal(arena.enemies[0].kind, "boss");
  assert.equal(arena.enemies[0].hp, arena.enemies[0].maxHp);
  assert.equal(arena.camera, arena.width - WIDTH);
});

test("input buffer catches a short tap, independent holds and clears all on pause", async () => {
  const { Controls, KEYS } = await import("../app/blaze-raid/controls.ts");
  const controls = new Controls();
  controls.press(1, "right");
  controls.press(2, "fire");
  controls.press("Space", KEYS.Space);
  controls.release("Space");
  assert.deepEqual(controls.sample(), { right: true, fire: true, jump: true });
  assert.deepEqual(controls.sample(), { right: true, fire: true });
  controls.release(2);
  assert.deepEqual(controls.sample(), { right: true });
  controls.press(3, "burst");
  controls.reset();
  assert.deepEqual(controls.sample(), {});
});
