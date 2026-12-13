import { FLOOR, HEIGHT, WIDTH, type Game } from "./simulation";

const paints = [
  {
    accent: "#ffb845",
    highlight: "#fff4b4",
    rail: "#302840",
    reflection: "#a37371",
    steel: "#4e4358",
  },
  {
    accent: "#20e4df",
    highlight: "#ccfff9",
    rail: "#151535",
    reflection: "#5f62ab",
    steel: "#303760",
  },
  {
    accent: "#fc553d",
    highlight: "#ffeece",
    rail: "#26335a",
    reflection: "#95abd3",
    steel: "#445787",
  },
  {
    accent: "#58cbff",
    highlight: "#f0ffff",
    rail: "#193159",
    reflection: "#89c4e3",
    steel: "#365989",
  },
  {
    accent: "#ffac32",
    highlight: "#fff3bc",
    rail: "#432733",
    reflection: "#dd9261",
    steel: "#895044",
  },
  {
    accent: "#28f2bc",
    highlight: "#c0fffe",
    rail: "#0a2c41",
    reflection: "#52a8b1",
    steel: "#1d586a",
  },
  {
    accent: "#ff6721",
    highlight: "#fff694",
    rail: "#381f35",
    reflection: "#db7355",
    steel: "#6a3948",
  },
  {
    accent: "#b484ff",
    highlight: "#f7d9ff",
    rail: "#211a48",
    reflection: "#9783da",
    steel: "#464378",
  },
];

type Rect = (x: number, y: number, w: number, h: number, color: string) => void;
const navy = "#0b1123";

// Build the stonework first so adjoining blocks don't cover the light inlay.
function ring(rect: Rect, stage: number, cx: number, cy: number, gap = 0) {
  const { rail, reflection, steel } = paints[stage];
  for (const inlay of [false, true]) {
    for (let n = 0; n < (gap ? 49 : 96); n++) {
      if (gap && n > 28 && n < 28 + gap) continue;
      const a = (n / 48) * Math.PI;
      const u = cx + Math.cos(a) * 43;
      const v = cy - Math.sin(a) * 43;
      if (!inlay) rect(u - 5, v - 5, 11, 11, rail);
      else rect(u - 1, v - 1, 3, 3, n % 8 < 2 ? reflection : steel);
    }
  }
}

// Midground objects stay inside a repeating 316-pixel strip. Keep their tops
// irregular and low-contrast so only the playable deck has a bright solid edge.
function drawSector(rect: Rect, stage: number, x: number, index: number) {
  const { rail, reflection, steel, accent } = paints[stage];
  const alternate = index & 1;
  if (stage === 3) {
    // Faceted radome, heated windows and ice-coated guy wires.
    const cx = x + 55 + alternate * 64;
    const y = 187 + alternate * 13;
    for (let i = 0; i < 11; i++) {
      const r = Math.round(Math.sqrt(121 - i * i) * 3);
      rect(cx - r, y - i * 3, 2 * r, 3, steel);
      rect(cx - r, y - i * 3, Math.ceil(r * 0.42), 3, reflection);
      for (const edge of [-1, 1]) rect(cx + edge * r * 0.5, y - i * 3, 2, 3, rail);
      if (i % 4 === 0) rect(cx - r, y - i * 3, 2 * r, 1, rail);
    }
    rect(cx - 38, y, 76, 55, rail);
    rect(cx - 40, y, 80, 3, reflection);
    for (let i = 0; i < 7; i++) rect(cx - 31 + i * 9, y + 8, 6, 3, i % 3 ? "#ffcc86" : steel);
    const pole = x + 239;
    const top = 147 - alternate * 20;
    for (let i = 0; i < 40; i++) {
      rect(pole + i, top + 14 + i * 2, 1, 2, steel);
      rect(pole - i, top + 14 + i * 2, 1, 2, steel);
    }
    rect(pole - 2, top, 4, 99, rail);
    for (let i = 0; i < 4; i++) rect(pole - 9, top + 10 + i * 6, 18, 2, reflection);
    rect(pole - 1, top - 2, 2, 3, "#ff8368");
  } else if (stage === 4) {
    // Cross-braced ore railway with uneven loads of sandstone.
    for (let n = 0; n < 4; n++) {
      const u = x + n * 79;
      rect(u, 207, 79, 7, rail);
      rect(u, 213, 5, 44, steel);
      for (let j = 0; j < 13; j++) {
        rect(u + j * 3, 214 + j * 2, 4, 3, rail);
        rect(u + 75 - j * 3, 214 + j * 2, 4, 3, rail);
      }
      if (alternate || n === 0) continue;
      for (let j = 0; j < 8; j++) {
        const depth = 9 - Math.abs(j - 4) + ((n * 7 + j * 5) % 4);
        rect(u + 7 + j * 8, 191 - depth, 9, depth, "#8d4333");
        rect(u + 7 + j * 8, 191 - depth, 7, 2, reflection);
      }
      rect(u + 7, 190, 65, 9, steel);
      rect(u + 5, 189, 69, 2, rail);
      rect(u + 3, 199, 73, 3, rail);
      for (const j of [10, 20, 50, 60]) {
        rect(u + j, 201, 8, 6, navy);
        rect(u + j + 2, 202, 4, 4, steel);
      }
      for (let j = 0; j < 5; j++) rect(u + 8 + 15 * j, 191, 3, 8, rail);
    }
  } else if (stage === 5) {
    // Broken archways, embedded tide gauges and strands of kelp.
    const cx = x + 86 + alternate * 110;
    const cy = 175 + alternate * 12;
    ring(rect, stage, cx, cy, 5 + 4 * alternate);
    for (const u of [cx - 43, cx + 43]) {
      rect(u - 6, cy, 12, 75, rail);
      rect(u, cy, 2, 40, steel);
      for (let j = 0; j < 3; j++) rect(u - 9, cy + j * 22, 18, 4, steel);
      rect(u - 1, cy + 7, 2, 8, accent);
    }
    for (let n = 0; n < 7; n++) {
      for (let i = 0; i < 10 + ((n * 7) % 13); i++) {
        const u = x + n * 46 + 8 * Math.sin(n + i * 0.42) + 9;
        rect(u, 227 - i * 3, 5, 3, rail);
        if (i % 3 === 0) rect(u + (i % 2 ? 3 : -3), 225 - i * 3, 5, 3, steel);
      }
    }
  } else if (stage === 6) {
    // A row of blast furnaces with exposed glowing channels.
    for (let n = 0; n < 2; n++) {
      const u = x + 33 + n * 49 + alternate * 24;
      const y = 126 + ((n + alternate) % 2) * 32;
      rect(u, y, 31, 105, rail);
      rect(u + 4, y, 5, 106, steel);
      rect(u + 18, y, 6, 106, "#a43427");
      rect(u + 19, y, 2, 106, accent);
      for (let j = 0; j < 6; j++) {
        rect(u - 3, y + j * 17, 37, 5, navy);
        rect(u - 1, y + j * 17, 34, 1, reflection);
      }
      rect(u + 4, y - 5, 22, 4, accent);
    }
    // Hanging chain, alternating face and side links.
    for (let n = 0; n < 12 + alternate * 4; n++) {
      const u = x + 222;
      rect(u, n * 8, 3, 8, rail);
      if (n % 2 === 0) {
        rect(u - 2, n * 8, 7, 10, rail);
        rect(u, n * 8 + 2, 3, 6, steel);
      }
    }
  } else {
    // Twin photovoltaic wings and a docking ring with segmented running lights.
    const cx = x + 157;
    const cy = 172 + alternate * 21;
    for (const sign of [-1, 1]) {
      rect(cx + (sign === 1 ? 36 : -136), cy + 4, 100, 5, rail);
      for (let i = 0; i < 7; i++) {
        const u = cx + sign * (57 + i * 13) - 6;
        const v = cy - 8 + (alternate ? 6 - i * 2 : i * 2 - 6);
        rect(u, v, 12, 31, rail);
        for (let j = 0; j < 4; j++) rect(u + 1, v + 1 + j * 7, 10, 6, steel);
        rect(u, v, 12, 1, reflection);
      }
    }
    rect(cx - 13, cy + 39, 26, 40, rail);
    ring(rect, stage, cx, cy);
  }
}

// A half-resolution pixel grid keeps stage geometry crisp and walkable surfaces distinct.
export function drawScenery(ctx: CanvasRenderingContext2D, game: Game) {
  const { camera, stage } = game;
  const { accent, highlight, rail, reflection, steel } = paints[stage];
  function rect(x: number, y: number, w: number, h: number, color: string) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }
  ctx.clearRect(0, 0, WIDTH / 2, HEIGHT / 2);

  // A middle-distance silhouette layer behind the moving deck.
  const offset = Math.round(camera * (stage < 3 ? 0.32 : 0.24));
  ctx.globalAlpha = stage < 3 ? 0.77 : 0.66;
  for (let k = Math.floor(offset / 316) - 1; k * 316 < offset + 480; k++) {
    const x = 316 * k - offset;
    if (stage >= 3) {
      if (x + 316 > 0) drawSector(rect, stage, x, k);
      continue;
    }
    if (stage === 0) {
      for (let j = 0; j < 2; j++) {
        const cx = x + 62 * j,
          y = 192 + ((k + j) % 2) * 12;
        rect(cx, y, 60, 34, rail);
        rect(cx, y, 60, 1, reflection);
        for (let n = 0; n < 9; n++) rect(cx + 3 + 6 * n, y + 4, 3, 24, navy);
        rect(cx + 41, y + 6, 14, 8, steel);
        rect(cx + 43, y + 8, 10, 1, reflection);
      }
    } else if (stage === 1) {
      rect(x, 0, 32, 225, navy);
      for (const j of [0, 23]) {
        rect(x + j, 0, 9, 220, rail);
        rect(x + j + 3, 0, 2, 220, steel);
        rect(x + j + 3, 12, 2, 24, accent);
      }
      for (let i = 0; i < 5; i++) rect(x - 2, 40 + i * 44, 36, 5, steel);
    } else {
      rect(x, 157, 6, 78, rail);
      rect(x + 2, 118, 2, 40, steel);
      for (let i = 0; i < 6; i++) {
        rect(x + 1 - i, 158 + i * 10, 2, 14, steel);
        rect(x + 4 + i, 158 + i * 10, 2, 14, steel);
      }
      rect(x - 9, 158, 25, 4, navy);
      rect(x - 8, 158, 22, 1, reflection);
      rect(x + 2, 118, 2, 2, accent);
    }
    rect(x + 200, 135, 3, 96, rail);
    rect(x + 202, 135, 1, 90, reflection);
    for (let n = 0; n < 10; n++) rect(x + 198 - 2 * n, 134 + n, 5, 2, rail);
    rect(x + 188, 133, 16, 3, navy);
    rect(x + 189, 136, 8, 1, highlight);
    // Slack electrical lines between the gantries.
    for (let n = 0; n < 316; n += 2) {
      const drop = Math.round(Math.sin((n * Math.PI) / 316) * 32);
      rect(x + 201 + n, 147 + drop, 2, 1, rail);
      rect(x + 201 + n, 151 + Math.round(drop * 0.68), 2, 1, rail);
    }
  }
  ctx.globalAlpha = 1;

  for (const platform of game.platforms) {
    const x = Math.round((platform.x - camera) / 2);
    const y = Math.round(platform.y / 2);
    const w = Math.round(platform.width / 2);
    const ground = platform.y === FLOOR;
    if (x + w < 0 || x > 480) continue;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, 0, w, 270);
    ctx.clip();
    const start = Math.max(0, Math.floor(-x / 64)) * 64;
    if (ground) {
      for (let n = start; n < w && x + n < 480; n += 64) {
        const u = x + n;
        rect(u, y - 15, 64, 2, rail);
        rect(u, y - 15, 64, 1, reflection);
        if (stage === 3) {
          rect(u + 4, y - 16, 41, 2, highlight);
          rect(u + 24, y - 17, 11, 1, highlight);
        }
        rect(u, y - 9, 64, 1, rail);
        rect(u, y - 16, 3, 17, navy);
        rect(u + 1, y - 16, 1, 16, steel);
        rect(u, y - 16, 3, 1, highlight);
        for (const j of [0, 32]) {
          rect(u + j, y + 21, 32, 24, navy);
          rect(u + j + 3, y + 22, 25, 18, rail);
          for (let i = 0; i < 5; i++) {
            const v = y + 24 + i * 3;
            rect(u + j + 6, v, 19, 2, navy);
            if (stage === 6) rect(u + j + 7, v, 17, 1, i < 3 ? accent : reflection);
          }
        }
        rect(u - 3, y + 7, 7, 48, steel);
        rect(u - 3, y + 11, 1, 39, reflection);
      }
      rect(x, y + 17, w, 5, navy);
      rect(x, y + 18, w, 1, steel);
    }
    if (stage >= 3) rect(x, y - 1, w, 1, navy);
    rect(x, y, w, ground ? 17 : 12, navy);
    rect(x, y, w, ground ? 3 : 2, highlight);
    rect(x, y + 2, w, 2, accent);
    rect(x, y + 4, w, 1, steel);
    for (let n = start; n < w && x + n < 480; n += 64) {
      const u = x + n;
      rect(u, y, 1, 4, rail);
      rect(u + 2, y + 6, 60, ground ? 9 : 4, steel);
      rect(u + 2, y + 6, 60, 1, reflection);
      for (const j of [4, 58]) rect(u + j, y + 8, 2, 2, navy);
      if (ground) {
        rect(u + 8, y + 9, 48, 5, rail);
        if (stage === 5 || stage === 7) {
          rect(u + 10, y + 11, 44, 1, accent);
          for (const j of [13, 46]) {
            rect(u + j, y + 9, 5, 5, accent);
            rect(u + j + 1, y + 10, 3, 2, highlight);
          }
        } else {
          for (let j = 0; j < 4; j++)
            for (let i = 0; i < 5; i++) rect(u + 11 + j * 12 - i, y + 9 + i, 5, 1, accent);
        }
      } else {
        rect(u + 24, y + 8, 16, 1, accent);
        if (stage === 3) {
          for (const j of [18, 22, 27, 43]) {
            rect(u + j, y + 12, 3, 3, reflection);
            rect(u + j + 1, y + 14, 1, 2 + (j % 5), accent);
          }
        }
      }
    }
    if (!ground) {
      for (const a of [x + 2, x + w - 13]) {
        rect(a, y + 3, 10, 10, navy);
        rect(a + 1, y + 4, 8, 7, steel);
        rect(a + 3, y + 6, 4, 3, accent);
        rect(a + 4, y + 6, 2, 1, highlight);
        rect(a + 1, y + 13, 8, 2, navy);
      }
    } else {
      for (const edge of [x + 2, x + w - 6]) {
        rect(edge, y - 22, 4, 22, navy);
        rect(edge, y - 21, 4, 4, "#ff4b34");
        rect(edge, y - 20, 4, 2, "#fff5be");
      }
    }
    ctx.restore();
  }
}
