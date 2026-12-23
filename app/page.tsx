import Link from "next/link";
import { PwaMenuActions } from "./pwa-register";
import { SITE_NAME, SITE_URL } from "./site";

const BLOCK_PREVIEW_COLORS: Record<number, number> = {
  0: 5,
  1: 5,
  2: 5,
  8: 4,
  10: 2,
  11: 2,
  12: 2,
  16: 4,
  18: 6,
  20: 1,
  24: 4,
  25: 4,
  26: 4,
  28: 1,
  29: 1,
  30: 1,
  31: 1,
  34: 3,
  36: 6,
  37: 6,
  39: 2,
  42: 3,
  44: 6,
  47: 2,
  48: 5,
  49: 5,
  50: 3,
  52: 6,
  55: 2,
  56: 5,
  58: 3,
  59: 3,
  60: 3,
  61: 3,
  62: 3,
};

const games = [
  {
    href: "/sudoku",
    number: "01",
    title: "纸上数独",
    description: "在行、列与九宫格中，找到每个数字唯一的位置。",
    action: "开始推理",
    className: "sudoku-card",
    preview: (
      <div className="mini-sudoku" aria-hidden="true">
        {[5, 3, 0, 0, 7, 0, 6, 0, 0, 1, 9, 5, 0, 9, 8, 0].map(
          (value, index) => (
            <span key={index}>{value || ""}</span>
          ),
        )}
      </div>
    ),
  },
  {
    href: "/1024",
    number: "02",
    title: "合成 1024",
    description: "滑动方块、合并相同数字，一步步抵达 1024。",
    action: "开始合成",
    className: "merge-card",
    preview: (
      <div className="mini-merge" aria-hidden="true">
        <span>16</span>
        <span>32</span>
        <span>64</span>
        <span>128</span>
        <span>256</span>
        <span>512</span>
        <strong>1024</strong>
      </div>
    ),
  },
  {
    href: "/sky-hop",
    number: "03",
    title: "云雀跃",
    description: "轻点屏幕穿过云门，让小云雀飞得更远。",
    action: "振翅起飞",
    className: "sky-card",
    preview: (
      <div className="mini-sky" aria-hidden="true">
        <span className="cloud cloud-one" />
        <span className="cloud cloud-two" />
        {/* Static PNG avoids a runtime image optimizer request on Sites. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/sky-lark.png" alt="" width={110} height={110} />
      </div>
    ),
  },
  {
    href: "/twilight-canopy",
    number: "04",
    title: "暮色拾星",
    description: "踏亮林冠间的灯笼，滑翔追回每一次差一点的落点。",
    action: "去林冠拾星",
    className: "twilight-card",
    preview: (
      <div className="mini-twilight" aria-hidden="true">
        <span className="mini-moon">✦</span>
        <span className="mini-leaf leaf-a" />
        <span className="mini-leaf leaf-b" />
        <span className="mini-lantern" />
        <span className="mini-squirrel">
          <i />
          <b />
        </span>
        <span className="mini-butterfly">◆</span>
      </div>
    ),
  },
  {
    href: "/maze",
    number: "05",
    title: "纸上迷宫",
    description: "陪小猫找小鱼，或带小兔收集水滴、蹦跳着寻找胡萝卜。",
    action: "走进迷宫",
    className: "maze-card",
    preview: (
      <div className="mini-maze" aria-hidden="true">
        {Array.from({ length: 36 }, (_, index) => (
          <span
            key={index}
            className={
              [0, 1, 7, 8, 14, 15, 21, 27, 28, 29, 35].includes(index)
                ? "is-route"
                : ""
            }
          />
        ))}
        <i />
        <b>◎</b>
      </div>
    ),
  },
  {
    href: "/crossword",
    number: "06",
    title: "Crossword · 单词寻踪",
    description: "找出交错隐藏的英文单词，顺手记住中文意思和例句。",
    action: "开始找词",
    className: "crossword-card",
    preview: (
      <div className="mini-crossword" aria-hidden="true">
        {"BRIDGEPLANETWORDGAME".split("").map((letter, index) => (
          <span
            key={index}
            className={index >= 4 && index <= 9 ? "is-word" : ""}
          >
            {letter}
          </span>
        ))}
      </div>
    ),
  },
  {
    href: "/hanzi-listen",
    number: "07",
    title: "听音找汉字 · 小耳朵识字",
    description: "听一听读音，在暖暖的识字花园里找到对应的汉字。",
    action: "去听一听",
    className: "hanzi-card",
    preview: (
      <div className="mini-hanzi" aria-hidden="true">
        {/* Static PNG avoids a runtime image optimizer request on Sites. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/hanzi-listen-card.png" alt="" width={640} height={360} />
      </div>
    ),
  },
  {
    href: "/block-puzzle",
    number: "08",
    title: "方块星阵",
    description: "拖放三组拼块，填满横行或竖列，在连消中留住空间。",
    action: "点亮星阵",
    className: "block-puzzle-card",
    preview: (
      <div className="mini-block-puzzle" aria-hidden="true">
        {Array.from({ length: 64 }, (_, index) => {
          return (
            <span
              className={
                BLOCK_PREVIEW_COLORS[index]
                  ? `is-filled mini-block-color-${BLOCK_PREVIEW_COLORS[index]}`
                  : undefined
              }
              key={index}
            />
          );
        })}
      </div>
    ),
  },
  {
    href: "/blaze-raid",
    number: "09",
    title: "赤焰突击",
    description: "二段跳越过火线，冲刺躲开弹幕，击败八关的机甲首领。",
    action: "开始突击",
    className: "blaze-raid-card",
    preview: (
      // Use the same local cover as the game's offline title screen.
      // eslint-disable-next-line @next/next/no-img-element
      <img src="/blaze-raid/cover.webp" alt="" loading="lazy" />
    ),
  },
  {
    href: "/coloring",
    number: "10",
    title: "涂色乐园",
    description: "挑一张喜欢的图，用彩笔、蜡笔和星星画笔涂出新颜色。",
    action: "开始涂色",
    className: "coloring-card",
    preview: (
      <div className="mini-coloring" aria-hidden="true">
        <div className="mini-coloring-paper">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/coloring/pages/animals-1.svg" alt="" width={180} height={180} />
        </div>
        <div className="mini-coloring-tools">
          <i /><i /><i /><i /><i />
        </div>
        <span className="mini-coloring-spark">✦</span>
      </div>
    ),
  },
  {
    href: "/jigsaw",
    number: "11",
    title: "拼图乐园",
    description: "挑选动物、房子、交通工具或美食，拼好一幅喜欢的图。",
    action: "开始拼图",
    className: "jigsaw-card",
    preview: (
      <div className="mini-jigsaw" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/jigsaw/animals-01.webp" alt="" width={320} height={240} />
        <svg viewBox="0 0 320 240" focusable="false">
          <path d="M106.7 0V39c0-9 6-14 14-13 9 1 15 8 15 17s-6 14-14 17c8 3 14 8 14 17s-6 16-15 17c-8 1-14-4-14-13v39V159c0-9 6-14 14-13 9 1 15 8 15 17s-6 14-14 17c8 3 14 8 14 17s-6 16-15 17c-8 1-14-4-14-13v39" />
          <path d="M213.3 0V39c0-9-6-14-14-13-9 1-15 8-15 17s6 14 14 17c-8 3-14 8-14 17s6 16 15 17c8 1 14-4 14-13v39V159c0-9-6-14-14-13-9 1-15 8-15 17s6 14 14 17c-8 3-14 8-14 17s6 16 15 17c8 1 14-4 14-13v39" />
          <path d="M0 120h42c-9 0-14 6-13 14 1 9 8 15 17 15s14-6 17-14c3 8 8 14 17 14s16-6 17-15c1-8-4-14-13-14h53c-9 0-14-6-13-14 1-9 8-15 17-15s14 6 17 14c3-8 8-14 17-14s16 6 17 15c1 8-4 14-13 14h53c-9 0-14 6-13 14 1 9 8 15 17 15s14-6 17-14c3 8 8 14 17 14s16-6 17-15c1-8-4-14-13-14h42" />
        </svg>
        <span>✦</span>
      </div>
    ),
  },
];

export default function GamesHome() {
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        inLanguage: "zh-CN",
      },
      {
        "@type": "ItemList",
        name: "纸上游戏厅游戏列表",
        numberOfItems: games.length,
        itemListElement: games.map((game, index) => ({
          "@type": "ListItem",
          position: index + 1,
          url: `${SITE_URL}${game.href}`,
          name: game.title,
          description: game.description,
        })),
      },
      {
        "@type": "SoftwareApplication",
        name: SITE_NAME,
        applicationCategory: "GameApplication",
        operatingSystem: "Any",
        url: SITE_URL,
        description:
          "包含赤焰突击、数独、迷宫、英文单词寻踪等动作与益智游戏的中文 PWA 游戏合集。",
        offers: {
          "@type": "Offer",
          price: 0,
          priceCurrency: "USD",
        },
      },
    ],
  };

  return (
    <main className="hub-shell" id="library">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <header className="site-header hub-header">
        <Link className="brand" href="/" aria-label="纸上游戏厅首页">
          <span className="brand-mark" aria-hidden="true">
            游
          </span>
          <span>
            <strong>纸上游戏厅</strong>
            <small>PAPER ARCADE</small>
          </span>
        </Link>
        <div className="hub-actions">
          <Link href="/history">历史成绩</Link>
          <PwaMenuActions />
          <span className="hub-count">十一款小游戏 · 随时开局</span>
        </div>
      </header>

      <section className="hub-hero">
        <div>
          <p className="eyebrow">一小局，也有好心情</p>
          <h1>
            留一点时间，
            <br />
            给简单的快乐。
          </h1>
        </div>
        <p>
          十一款轻量小游戏，不用注册进度也会留在当前设备。支持离线游玩，
          也可以分别安装到手机主屏幕。
        </p>
      </section>

      <section className="game-library" aria-label="游戏列表">
        {games.map((game) => (
          <Link
            className={`game-card ${game.className}`}
            href={game.href}
            key={game.href}
          >
            <div className="card-topline">
              <span>{game.number}</span>
              <span>离线可玩</span>
            </div>
            <div className="card-preview">{game.preview}</div>
            <div className="card-copy">
              <h2>{game.title}</h2>
              <p>{game.description}</p>
              <span className="card-action">
                {game.action}
                <b aria-hidden="true">↗</b>
              </span>
            </div>
          </Link>
        ))}
      </section>

      <section className="hub-tools" aria-labelledby="tools-title">
        <div className="tools-heading">
          <div>
            <p className="eyebrow">GAME TOOLS</p>
            <h2 id="tools-title">顺手可用的小工具</h2>
          </div>
          <p>不设输赢，也不计入成绩。需要的时候，随手打开。</p>
        </div>
        <Link className="tool-card" href="/tools/dice">
          <div className="tool-card-icon" aria-hidden="true">
            <i className="paper-die paper-die-back" />
            <i className="paper-die paper-die-front" />
          </div>
          <div>
            <span>01 · 骰子工具</span>
            <h3>掷骰子</h3>
            <p>支持 1–6 枚 D6、D8、D10、D12 与 D20。</p>
          </div>
          <b aria-hidden="true">↗</b>
        </Link>
        <Link className="tool-card counter-tool-card" href="/tools/counter">
          <div className="tool-card-icon counter-tool-icon" aria-hidden="true">
            <span>＋</span>
          </div>
          <div>
            <span>02 · 长期记录</span>
            <h3>计数器</h3>
            <p>支持多组计数、充值与自定义颜色，数据云端保存。</p>
          </div>
          <b aria-hidden="true">↗</b>
        </Link>
      </section>

      <footer className="hub-footer">
        <span>纸上游戏厅 · 持续更新</span>
        <span>
          <Link href="/history">历史成绩</Link> · 无广告 ·
          进度仅存于你的设备 · <Link href="/privacy">隐私说明</Link>
        </span>
      </footer>
    </main>
  );
}
