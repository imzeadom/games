import * as Phaser from "phaser";
import { type Game, stepGame, WIDTH, HEIGHT } from "./simulation";
import type { Controls } from "./controls";
import { STAGE_ART, CAST } from "./assets";
import type { RaidAudio } from "./audio";
import { drawScenery } from "./scenery";
import { prepareHero, prepareHit } from "./animation";
import { Effects } from "./effects";

type Callbacks = {
  ready: () => void;
  hud: () => void;
  error: () => void;
  draw: () => void;
  finish: () => void;
  options: () => { playing: boolean; shake: boolean };
};
const frameTime = 1000 / 60;

export function mount(
  host: HTMLElement,
  game: Game,
  controls: Controls,
  audio: RaidAudio,
  cb: Callbacks,
) {
  const art = STAGE_ART[game.stage];
  const cast = ["soldier", "drone", "turret", art.boss] as const;
  let closed = false;
  let failed = false;

  class Mission extends Phaser.Scene {
    private horizon!: Phaser.GameObjects.Image;
    private scenery!: Phaser.Textures.CanvasTexture;
    private player!: Phaser.GameObjects.Sprite;
    private guards = new Map<number, Phaser.GameObjects.Image>();
    private fx = new Effects();
    private accumulator = 0;
    private ending = 0;
    private lastCamera = -1;

    preload() {
      this.load.on("loaderror", () => {
        failed = true;
        cb.error();
      });
      this.load.image("horizon", art.backdrop);
      this.load.image("hero", CAST.hero);
      for (const name of cast) {
        this.load.image(name, CAST[name]);
      }
    }

    create() {
      if (failed || closed) return;
      this.horizon = this.add
        .image(0, 0, "horizon")
        .setOrigin(0)
        .setDisplaySize(3 * HEIGHT, HEIGHT);
      this.add.rectangle(0, 0, WIDTH, HEIGHT, 0x0d1229, game.stage === 1 ? 0.33 : 0.16).setOrigin(0);
      this.scenery = this.textures.createCanvas("deck", WIDTH / 2, HEIGHT / 2)!;
      this.add.image(0, 0, "deck").setOrigin(0).setScale(2);
      prepareHero(this.textures);
      for (const key of cast) prepareHit(this.textures, key);
      this.player = this.add.sprite(0, 0, "poses", 7).setOrigin(0.5, 1).setDepth(2);
      this.events.on(Phaser.Scenes.Events.RENDER, () => {
        this.fx.draw(this.sys.context as CanvasRenderingContext2D, game);
      });
      this.syncSprites();
      cb.hud();
      cb.ready();
    }

    private syncSprites() {
      const { player: p, camera } = game;
      if (this.lastCamera !== camera) {
        this.horizon.x = -Math.round(((3 * HEIGHT - WIDTH) * camera) / (game.width - WIDTH));
        drawScenery(this.scenery.getContext(), game);
        this.lastCamera = camera;
      }
      const running = Math.abs(p.vx) > 1 || p.dash;
      const pose = !p.grounded ? 5 : running ? 1 + (Math.floor(game.tick / 5) % 4) : 0;
      const angle = p.fireCooldown ? Math.round((Math.asin(Math.sin(p.aim)) * 18) / Math.PI) : 0;
      this.player
        .setFrame(pose * 15 + 7 + Math.max(-7, Math.min(7, angle)))
        .setFlipX(p.facing < 0)
        .setPosition(
          Math.round(p.x - camera) - (p.fireCooldown >= 5 ? 2 * p.facing : 0),
          Math.round(p.y),
        )
        .setAlpha(p.invulnerable && !p.dash && game.tick % 9 < 3 ? 0.72 : 1);
      const visible = new Set<number>();
      for (const e of game.enemies) {
        const x = e.x - camera;
        if (x < -e.width || x > WIDTH + e.width) continue;
        visible.add(e.id);
        const texture = e.kind === "boss" ? art.boss : e.kind === "trooper" ? "soldier" : e.kind;
        let body = this.guards.get(e.id);
        if (!body) {
          body = this.add.image(x, e.y, texture).setOrigin(0.5, 1);
          this.guards.set(e.id, body);
        }
        const lift = e.kind === "trooper" ? Math.round(Math.abs(Math.sin(e.age * 0.16)) * 2) : 0;
        const frame = e.flash > 3 ? texture + "-hit" : texture;
        if (body.texture.key !== frame) body.setTexture(frame);
        body
          .setPosition(Math.round(x + e.flash * 0.5 * e.facing * -1), Math.round(e.y - lift))
          .setDisplaySize(e.width, e.height)
          .setFlipX(e.facing === 1);
      }
      for (const [id, body] of this.guards) {
        if (visible.has(id)) continue;
        body.destroy();
        this.guards.delete(id);
      }
    }

    update(_time: number, delta: number) {
      if (closed || failed) return;
      const { playing, shake } = cb.options();
      if (!playing) return;
      this.accumulator += Math.min(delta, 100);
      let sync = false;
      while (this.accumulator >= frameTime) {
        if (game.status === "drawing") {
          this.accumulator = 0;
          break;
        }
        this.accumulator -= frameTime;
        this.fx.tick();
        if (game.status !== "playing") {
          if (++this.ending === (game.status === "cleared" ? 52 : 28)) cb.finish();
          continue;
        }
        if (this.fx.stop > 0) continue;
        stepGame(game, controls.sample());
        for (const event of game.events) {
          audio.cue(event.kind);
          this.fx.add(event);
          if (event.kind === "draw") cb.draw();
        }
        sync ||= game.tick % 4 === 0 || game.events.length > 0;
      }
      this.syncSprites();
      if (shake && this.fx.shake > 0) {
        this.cameras.main.shake(65, this.fx.shake / HEIGHT, true);
        this.fx.shake = 0;
      }
      if (sync) cb.hud();
    }
  }

  const app = new Phaser.Game({
    parent: host,
    type: Phaser.CANVAS,
    width: WIDTH,
    height: HEIGHT,
    backgroundColor: "#12172b",
    banner: false,
    pixelArt: true,
    roundPixels: true,
    audio: { noAudio: true },
    input: { keyboard: false, mouse: false, touch: false },
    scene: Mission,
    fps: { smoothStep: false },
    disableContextMenu: true,
  });
  return () => {
    closed = true;
    app.destroy(true);
  };
}
