import assert from "node:assert/strict";
import test from "node:test";
import { Controls } from "../app/blaze-raid/controls.ts";
import { createGame, stepGame } from "../app/blaze-raid/simulation.ts";

test("the stick clamps travel, changes direction immediately and stops at center or release", () => {
  const controls = new Controls();
  assert.deepEqual(controls.steer(1, 3, -4), { x: 0.6, y: -0.8 });
  assert.deepEqual(controls.sample(), { right: true });
  controls.steer(1, 0.4, 0);
  controls.steer(1, -0.7, 0);
  assert.deepEqual(controls.sample(), { left: true });
  controls.steer(1, 0.1, 0.85);
  assert.deepEqual(controls.sample(), {});
  controls.steer(1, 1, 0);
  controls.release(1);
  assert.deepEqual(controls.sample(), {});
});

test("locked fire continues through movement and jump, independently of manual fire", () => {
  const controls = new Controls();
  const game = createGame();
  const start = game.player.x;
  controls.setFireLock(true);
  controls.steer(1, 1, 0);
  controls.press(2, "jump");
  let shots = 0;
  for (let i = 0; i < 30; i++) {
    stepGame(game, controls.sample());
    shots += game.events.filter((e) => e.kind === "fire").length;
  }
  assert.ok(shots > 1 && game.player.x > start && !game.player.grounded);
  controls.release(1);
  controls.release(2);
  assert.deepEqual(controls.sample(), { fire: true });
  controls.press(3, "fire");
  controls.setFireLock(false);
  assert.deepEqual(controls.sample(), { fire: true });
  assert.deepEqual(controls.sample(), { fire: true });
  controls.release(3);
  assert.deepEqual(controls.sample(), {});
  controls.setFireLock(true);
  controls.reset();
  assert.deepEqual(controls.sample(), {});
});

test("drawing releases touches but still respects a keyboard fire hold and its keyup", () => {
  const controls = new Controls();
  controls.steer(1, 1, 0);
  controls.press(2, "jump");
  controls.setFireLock(true);
  controls.press("KeyJ", "fire");
  controls.releaseTouches();
  assert.deepEqual(controls.sample(), { fire: true });
  controls.release("KeyJ");
  assert.deepEqual(controls.sample(), {});
});
