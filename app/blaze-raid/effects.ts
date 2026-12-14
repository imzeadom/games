import { FLOOR, WIDTH, HEIGHT, type Game, type GameEvent, type Point } from "./simulation";
import { STAGE_ART } from "./assets";
import { BOSS_CARDS } from "./boss-cards";

type Particle = Point & { vx: number; vy: number; ticks: number; color: string; size: number };
type Effect = GameEvent & { age: number };

const fire = ["#fffcd1", "#ffbd28", "#ff762a", "#fc4821", "#ffed67"];
const electric = ["#eaffff", "#5ce6ff", "#fffc97"];
const drops = { health: "#ff574a", spread: "#23d7ff", energy: "#ffc545" };
const labels = { health: "生命恢复", spread: "散射强化", energy: "能量补给" };

// A light parallax layer. Keep the particles small and translucent so hostile
// projectiles are always recognisable by their thick red outlines.
function atmosphere(ctx: CanvasRenderingContext2D, { stage, camera, tick }: Game) {
  if (stage < 3) return;
  const count = stage === 3 ? 65 : 32;
  for (let i = 0; i < count; i++) {
    const speed = 0.6 + (i % 9) / 8;
    const drift = stage === 4 ? tick * 3.1 : stage === 3 ? tick : 0;
    const x = Math.round((i * 167 + (camera * 0.38 + drift) * speed) % WIDTH);
    const y = Math.round((i * 73 + tick * speed) % FLOOR);
    if (stage === 3) {
      ctx.fillStyle = i % 3 ? "#e6fcff9a" : "#e0ffff67";
      ctx.fillRect(WIDTH - x, y, 2 + (i % 3), 3);
    } else if (stage === 4) {
      ctx.fillStyle = "#ffdf9f78";
      ctx.fillRect(WIDTH - x, 180 + y * 0.6, 6 + (i % 12), 2);
    } else if (stage === 5) {
      ctx.strokeStyle = "#a9faff85";
      ctx.beginPath();
      ctx.arc(WIDTH - x + Math.sin(i + tick * 0.04) * 9, FLOOR - y, 1.5 + (i % 4), 0, Math.PI * 2);
      ctx.stroke();
    } else if (stage === 6) {
      ctx.fillStyle = i % 2 ? "#ff8936c0" : "#ffc960b0";
      ctx.fillRect(WIDTH - x + Math.round(Math.sin(y * 0.05) * 8), FLOOR - y, 3, 5);
    } else if ((i * 17 + tick) % 120 < 24) {
      const height = (i * 67) % 320;
      ctx.fillStyle = "#c0ecffad";
      ctx.fillRect(WIDTH - x - 3, height, 8, 2);
      ctx.fillRect(WIDTH - x, height - 3, 2, 8);
    }
  }
}

export class Effects {
  private sparks: Particle[] = [];
  private flashes: Effect[] = [];
  stop = 0;
  shake = 0;

  tick() {
    if (this.stop > 0) this.stop--;
    for (const s of this.sparks) {
      s.x += s.vx;
      s.y += s.vy;
      s.vy += 0.25;
      s.vx *= 0.94;
      s.ticks--;
    }
    this.sparks = this.sparks.filter((s) => s.ticks > 0);
    this.flashes = this.flashes.filter((f) => ++f.age < 60);
  }

  add(event: GameEvent) {
    const { x, y, kind } = event;
    const explosion = kind === "clear" || kind === "burst" || kind === "fail";
    const impact = kind === "kill" || kind === "strike" || kind === "hurt";
    const count = explosion ? 58 : impact ? 24 : kind === "fire" ? 2 : kind === "enemyFire" ? 0 : 7;
    const palette = ["dash", "jump", "burst", "pickup"].includes(kind) ? electric : fire;
    for (let i = 0; i < count; i++) {
      const vx = (Math.random() - 0.5) * (explosion ? 35 : impact ? 23 : 9);
      const vy = (Math.random() - 0.74) * (impact || explosion ? 18 : 6);
      this.sparks.push({
        x,
        y,
        vx,
        vy,
        ticks: 5 + Math.random() * (explosion ? 33 : impact ? 20 : 7),
        color: palette[i % palette.length],
        size: explosion || impact ? 3 + (i % 5) : 2 + (i % 3),
      });
    }
    if (explosion || impact) {
      this.shake = Math.max(this.shake, explosion ? 6 : kind === "hurt" ? 5 : 2.4);
      this.stop = Math.max(this.stop, explosion ? 5 : kind === "hurt" ? 4 : 2);
    }
    if (kind === "fire" || kind === "enemyFire" || kind === "hit" || kind === "land") return;
    this.flashes.push({ ...event, age: 0 });
  }

  draw(ctx: CanvasRenderingContext2D, game: Game) {
    const { camera, player: p, tick } = game;
    ctx.save();
    atmosphere(ctx, game);
    ctx.translate(-Math.round(camera), 0);
    const box = (x: number, y: number, w: number, h: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };
    function disc(x: number, y: number, r: number, color: string) {
      box(x - r, y - r * 0.65, 2 * r, 1.3 * r, color);
      box(x - r * 0.65, y - r, 1.3 * r, 2 * r, color);
      box(x - r * 0.84, y - r * 0.84, 1.68 * r, 1.68 * r, color);
    }
    function label(text: string, x: number, y: number, size: number, color: string) {
      ctx.font = "900 " + size + "px Raid, monospace";
      ctx.textAlign = "center";
      ctx.lineWidth = 5;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#0d1026";
      ctx.strokeText(text, x, y);
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
    }
    for (const e of game.enemies) {
      if (e.kind === "boss" && game.bossCard) {
        const color = BOSS_CARDS[game.bossCard].color;
        for (let i = 0; i < 16; i++) {
          const progress = ((tick + i * 17) % 52) / 52;
          const side = i % 2 ? 1 : -1;
          const x = e.x + side * e.width * (0.46 + 0.07 * Math.sin(i + progress * 6));
          const y = e.y - progress * e.height;
          box(x - 2, y - 2, 8, 15, color + "55");
          box(x, y, 4, 7, color);
        }
        continue;
      }
      if (e.x < camera || e.x > camera + WIDTH || e.kind === "boss") continue;
      const top = e.y - e.height - 12;
      if (e.fireCooldown < 19) {
        disc(e.x + e.facing * e.width * 0.4, e.y - e.height * 0.47, 4 + (tick % 6), "#ff413ca3");
        disc(e.x + e.facing * e.width * 0.4, e.y - e.height * 0.47, 4, "#fff796");
      }
      if (e.hp < e.maxHp) {
        box(e.x - 21, top, 42, 7, "#12132b");
        box(e.x - 19, top + 2, (38 * e.hp) / e.maxHp, 3, "#ff563a");
      }
    }
    for (const d of game.drops) {
      if (d.x > camera + WIDTH + 24) continue;
      ctx.save();
      if (Math.abs(d.x - p.x) < 60 && Math.abs(d.y - p.y + 36) < 55) ctx.globalAlpha = 0.4;
      const x = d.x,
        y = d.y + Math.sin(tick * 0.08) * 4;
      const c = drops[d.kind];
      disc(x, y, 23, c + "46");
      disc(x, y, 18, "#12162e");
      disc(x, y, 15, c);
      disc(x, y, 12, "#181d36");
      if (d.kind === "health") {
        box(x - 3, y - 9, 6, 18, c);
        box(x - 9, y - 3, 18, 6, c);
      } else if (d.kind === "spread") label("S", x, y + 7, 20, c);
      else for (let j = 0; j < 6; j++) box(x - j * 2 + 3 + (j > 2 ? 4 : 0), y - 10 + 3 * j, 6, 4, c);
      ctx.restore();
    }
    if (p.dash) {
      for (let j = 1; j < 12; j++) {
        box(
          p.x - j * 11 * p.facing,
          p.y - 70 + ((j * 7 + tick) % 60),
          (-40 + j * 2) * p.facing,
          4,
          "#39f8ffb7",
        );
      }
    }
    if (p.fireCooldown > 3) {
      const x = p.x + Math.cos(p.aim) * 43,
        y = p.y - 51 + Math.sin(p.aim) * 43;
      disc(x, y, 15, "#ffb53169");
      disc(x, y, 9, "#ffac1c");
      box(x - 12, y - 2, 24, 4, "#fffdb3");
      box(x - 2, y - 11, 4, 22, "#fffdb3");
    }
    for (const b of game.bullets) {
      if (b.hostile) {
        const r = b.radius;
        if (b.appearance === "ember") {
          for (let j = 6; j > 0; j--) {
            disc(b.x - b.vx * j + Math.sin(tick + j) * 4, b.y - b.vy * j, r - j, "#ff722685");
          }
        }
        disc(b.x - b.vx, b.y - b.vy, r + 6, "#ff323682");
        disc(b.x, b.y, r + 2, "#7c102c");
        disc(b.x, b.y, r, "#ff3033");
        if (b.appearance === "hail") {
          box(b.x - 4, b.y - r, 8, 2 * r, "#99faff");
          box(b.x - r, b.y - 4, 2 * r, 8, "#99faff");
          disc(b.x, b.y, 5, "#ffffff");
        } else if (b.appearance === "rock") {
          disc(b.x, b.y, r - 3, "#843331");
          disc(b.x - 2, b.y - 3, r - 6, "#de672f");
          box(b.x - 6, b.y - 7, 7, 5, "#ffc578");
          box(b.x, b.y - 2, 4, 6, "#923226");
        } else if (b.appearance === "bubble") {
          disc(b.x, b.y, r - 2, "#fd9aea");
          disc(b.x, b.y, r - 4, "#b52c90");
          box(b.x - 5, b.y - 6, 5, 4, "#fff9f8");
        } else {
          disc(b.x, b.y, r * 0.68, "#fff398");
          disc(b.x, b.y, r * 0.36, "#fffdf6");
        }
      } else {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(Math.atan2(b.vy, b.vx));
        box(-29, -3, 30, 6, "#ffb01a6a");
        box(-18, -4, 23, 8, p.spread ? "#21d4ff" : "#ff852a");
        box(-16, -2, 20, 4, "#fffed7");
        ctx.restore();
      }
    }
    for (const s of game.strikes) {
      const x = s.x - s.radius;
      box(x, 0, s.radius * 2, FLOOR, "#ff2c3336");
      for (let y = 0; y < FLOOR; y += 21) {
        box(x, y, 3, 13, "#ff443d");
        box(x + 2 * s.radius - 3, y, 3, 13, "#ff443d");
      }
      box(x, FLOOR - 10, 2 * s.radius, 10, "#fc292a");
      box(x, FLOOR - 10, s.radius * 2 * (1 - Math.min(1, s.ticks / 50)), 6, "#fff0a2");
      label("!", s.x, 120 + (tick % 10), 38, "#ff5540");
    }
    for (const s of this.sparks) {
      box(s.x, s.y, s.size, Math.min(s.size, Math.ceil(s.ticks)), s.color);
    }
    for (const f of this.flashes) {
      const { age: a, x, y, kind } = f;
      if (kind === "hurt" && a < 12) {
        box(camera, 0, WIDTH, HEIGHT, "#ff171729");
        box(camera, 0, WIDTH, 6, "#ff3b37");
        box(camera, HEIGHT - 6, WIDTH, 6, "#ff3b37");
      }
      if (kind === "strike" && a < 12) {
        const r = 45 - a * 3;
        const glow = game.stage === 7 ? "#b456ffcf" : game.stage === 5 ? "#40f7ffb0" : "#ff442eac";
        box(x - r, 0, r * 2, FLOOR, glow);
        if (game.stage === 6) {
          for (let j = -3; j <= 3; j++) {
            const h = 95 + ((a * 37 + j * 93 + 300) % 310);
            box(x + r * j * 0.36, FLOOR - h, r * 0.28, h, "#ffae27cc");
          }
        }
        box(x - r / 2, 0, r, FLOOR, "#fffcbc");
      }
      if ((kind === "burst" || kind === "jump") && a < 20) {
        ctx.save();
        ctx.globalAlpha = 1 - a / 20;
        ctx.strokeStyle = kind === "burst" ? "#fff8ac" : "#b8f6ff";
        ctx.lineWidth = kind === "burst" ? 14 : 3;
        ctx.beginPath();
        const radius = kind === "burst" ? a * 47 + 25 : a + 14;
        ctx.ellipse(x, y, radius, kind === "burst" ? radius : 6, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if ((kind === "kill" || kind === "clear" || kind === "fail") && a < 24) {
        const scale = kind === "clear" ? 2.8 : 1;
        for (let i = 0; i < 7; i++) {
          const r = (24 - a) * scale;
          const X = x + Math.sin(i * 5) * a * 2.3 * scale,
            Y = y + Math.cos(i * 5) * a * 2.3 * scale - a;
          disc(X, Y, r, "#ed4222");
          disc(X, Y, r * 0.75, "#ffae24");
          disc(X, Y, r * 0.5, "#fff5ad");
        }
      }
      if (kind === "kill" && a < 38) label("+" + f.points, x, y - 46 - a, 21, "#ffe878");
      if (kind === "pickup" && f.drop && a < 44) label(labels[f.drop], x, y - 60 - a, 18, drops[f.drop]);
      if (kind === "checkpoint") label("已到达检查点", camera + 480, 123, 22, "#fff7b6");
      if (kind === "boss") label("首领来袭", camera + 480, 123, 25, "#ff6954");
    }
    if (tick < 165 && !game.bossActive && game.stage >= 3 && game.checkpoint < WIDTH) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (165 - tick) / 30);
      label(STAGE_ART[game.stage].hint, camera + WIDTH / 2, 100, 19, "#fff7cd");
      ctx.restore();
    }
    if (tick < 190 && !game.bossActive && game.camera < 5) {
      label("1P", p.x, p.y - 101 + Math.sin(tick * 0.12) * 4, 19, "#7cfcff");
      for (let j = 0; j < 4; j++) box(p.x + j * 2 - 7, p.y - 95 + j * 2, 14 - 4 * j, 2, "#55eaff");
      label("GO ››", camera + 390 + Math.sin(tick * 0.15) * 5, 310, 26, "#ffdd54");
    }
    ctx.restore();
  }
}
