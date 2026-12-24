import assert from "node:assert/strict";
import { access, readdir, readFile } from "node:fs/promises";
import test from "node:test";
import { CAST, STAGE_ART } from "../app/blaze-raid/assets.ts";
import { STAGES } from "../app/blaze-raid/simulation.ts";
import { pictures } from "../app/jigsaw/book.ts";

const projectRoot = new URL("../", import.meta.url);

async function render(pathname = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set(
    "test",
    `${pathname}-${process.pid}-${Date.now()}`,
  );
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request(`https://games.example${pathname}`, {
      headers: { accept: "text/html", host: "games.example" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the game hub and route-specific PWA metadata", async () => {
  const routes = [
    ["/", "纸上游戏厅｜十一款轻松小游戏与实用工具", "manifest.webmanifest"],
    ["/sudoku", "纸上数独｜纸上游戏厅", "manifest-sudoku.webmanifest"],
    ["/1024", "合成 1024｜纸上游戏厅", "manifest-1024.webmanifest"],
    ["/sky-hop", "云雀跃｜纸上游戏厅", "manifest-sky-hop.webmanifest"],
    [
      "/twilight-canopy",
      "暮色拾星｜纸上游戏厅",
      "manifest-twilight.webmanifest",
    ],
    ["/maze", "纸上迷宫｜纸上游戏厅", "manifest.webmanifest"],
    [
      "/crossword",
      "Crossword 单词寻踪｜纸上游戏厅",
      "manifest.webmanifest",
    ],
    ["/tools/dice", "骰子工具｜纸上游戏厅", "manifest.webmanifest"],
    ["/tools/counter", "长期计数器｜纸上游戏厅", "manifest.webmanifest"],
    ["/history", "历史成绩｜纸上游戏厅", "manifest.webmanifest"],
    ["/hanzi-listen", "听音找汉字｜纸上游戏厅", "manifest.webmanifest"],
    [
      "/block-puzzle",
      "方块星阵｜纸上游戏厅",
      "manifest-block-puzzle.webmanifest",
    ],
    [
      "/blaze-raid",
      "赤焰突击｜纸上游戏厅",
      "manifest-blaze-raid.webmanifest",
    ],
    ["/coloring", "涂色乐园｜纸上游戏厅", "manifest-coloring.webmanifest"],
    ["/jigsaw", "拼图乐园｜纸上游戏厅", "manifest-jigsaw.webmanifest"],
    ["/privacy", "隐私说明｜纸上游戏厅", "manifest.webmanifest"],
  ];

  for (const [pathname, title, manifest] of routes) {
    const response = await render(pathname);
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /<html lang="zh-CN">/);
    assert.ok(html.includes(`<title>${title}</title>`));
    assert.match(html, new RegExp(`rel="manifest"[^>]+${manifest}`));
    assert.match(
      html,
      /rel="manifest"[^>]+crossorigin="use-credentials"|crossorigin="use-credentials"[^>]+rel="manifest"/,
    );
    assert.doesNotMatch(html, /codex-preview|Your site is taking shape/);
    if (pathname === "/") {
      assert.match(html, /<main class="hub-shell" id="library">/);
      assert.doesNotMatch(html, /<section\b[^>]*\bclass="br-root\b/);
      const raidCard = html.match(/<a\b[^>]*\bhref="\/blaze-raid"[^>]*>/)?.[0];
      assert.match(raidCard ?? "", /class="game-card blaze-raid-card"/);
      assert.match(html, /赤焰突击/);
      assert.match(html, /小兔收集水滴/);
      const coloringCard = html.match(/<a\b[^>]*\bhref="\/coloring"[^>]*>/)?.[0];
      assert.match(coloringCard ?? "", /class="game-card coloring-card"/);
      assert.equal((html.match(/class="game-card(?: [^"]*)?"/g) ?? []).length, 11);
      const jigsawCard = html.match(/<a\b[^>]*\bhref="\/jigsaw"[^>]*>/)?.[0];
      assert.match(jigsawCard ?? "", /class="game-card jigsaw-card"/);
      assert.match(html, /拼图乐园/);
    } else if (pathname === "/blaze-raid") {
      assert.match(html, /<section\b[^>]*\bclass="br-root\b/);
      assert.match(html, /<nav class="br-actions" aria-label="主菜单">/);
      assert.match(html, /aria-label="选择难度"/);
      assert.match(html, /普通/);
      assert.match(html, /困难/);
    } else {
      // Randomised games render a loading screen until the client mounts.
      const page = /<main class="(?:loading-screen|block-loading)"/.test(html)
        ? await readFile(new URL(`app${pathname}/page.tsx`, projectRoot), "utf8")
        : html;
      assert.match(page, /href="\/#library"/, `Missing game library return link on ${pathname}`);
    }
    if (pathname === "/history") {
      assert.match(html, /value="blaze-raid">赤焰突击<\/option>/);
      assert.match(html, /value="普通">普通<\/option>/);
    }
  }
});

test("preloads the Blaze Raid standalone entry, textures and fonts for offline play", async () => {
  const publicDir = new URL("../public/", import.meta.url);
  const manifest = JSON.parse(
    await readFile(new URL("manifest-blaze-raid.webmanifest", publicDir), "utf8"),
  );
  assert.equal(manifest.start_url, "/blaze-raid");
  const worker = await readFile(new URL("sw.js", publicDir), "utf8");
  assert.ok(worker.includes(JSON.stringify(manifest.start_url)));
  assert.match(worker, /"\/manifest-blaze-raid\.webmanifest"/);
  const files = await readdir(new URL("blaze-raid/", publicDir), { recursive: true });
  const art = files
    .filter((name) => /\.(png|webp|jpg|svg|woff2)$/.test(name))
    .map((name) => `/blaze-raid/${name.replaceAll("\\", "/")}`);
  const cached = [...worker.matchAll(/"(\/blaze-raid\/[^"]+)"/g)]
    .map((match) => match[1]);
  assert.ok(art.includes("/blaze-raid/cover.webp"));
  assert.equal(STAGE_ART.length, STAGES.length);
  const scenes = STAGE_ART.map((entry) => entry.backdrop);
  const bosses = STAGE_ART.map((entry) => CAST[entry.boss]);
  assert.equal(new Set(scenes).size, STAGES.length);
  assert.equal(new Set(bosses).size, STAGES.length);
  for (const path of [...scenes, ...bosses]) {
    assert.ok(art.includes(path), `Missing stage artwork at ${path}`);
  }
  assert.deepEqual(cached.sort(), art.sort());
});

test("coloring book ships six themes with eight cached pages each", async () => {
  const themes = ["animals", "plants", "monsters", "aliens", "houses", "vehicles"];
  const paths = themes.flatMap((theme) =>
    Array.from({ length: 8 }, (_, index) => `coloring/pages/${theme}-${index + 1}.svg`),
  );
  assert.equal(paths.length, 48);
  assert.equal(new Set(paths).size, 48);

  const serviceWorker = await readFile(
    new URL("../public/sw.js", import.meta.url),
    "utf8",
  );
  for (const theme of themes) assert.ok(serviceWorker.includes(`"${theme}"`));
  assert.match(serviceWorker, /\/coloring\/pages\/\$\{theme\}-\$\{index \+ 1\}\.svg/);
  const separateAssets = [
    "coloring/logo.webp",
    "coloring/tools.webp",
    "coloring/doodles.svg",
  ];
  for (const path of separateAssets) assert.ok(serviceWorker.includes(`/${path}`));

  await Promise.all(
    [...paths, ...separateAssets].map((path) =>
      access(new URL(`../public/${path}`, import.meta.url)),
    ),
  );
});

test("jigsaw book ships four themes with sixteen cached illustrations each", async () => {
  const themes = ["animals", "houses", "vehicles", "food"];
  const paths = pictures.map((picture) => picture.src.slice(1));
  assert.equal(paths.length, 64);
  assert.equal(new Set(paths).size, 64);
  for (const theme of themes) {
    assert.equal(pictures.filter((picture) => picture.theme === theme).length, 16);
  }
  const serviceWorker = await readFile(new URL("../public/sw.js", import.meta.url), "utf8");
  assert.match(serviceWorker, /"\/jigsaw"/);
  assert.match(serviceWorker, /"\/jigsaw\/meadow\.webp"/);
  assert.match(serviceWorker, /manifest-jigsaw\.webmanifest/);
  assert.match(serviceWorker, /jigsaw\/\$\{theme\}-\$\{String\(index \+ 1\)\.padStart\(2, "0"\)\}\.webp/);
  assert.match(serviceWorker, /\.\.\.\["animals", "houses", "vehicles", "food"\]\.flatMap\(\(theme\) =>\s+Array\.from\(\{ length: 16 \}/);
  const manifest = JSON.parse(await readFile(new URL("../public/manifest-jigsaw.webmanifest", import.meta.url), "utf8"));
  assert.equal(manifest.start_url, "/jigsaw");
  await Promise.all([...paths, "jigsaw/meadow.webp"].map((path) => access(new URL(`../public/${path}`, import.meta.url))));
});

test("ships animated games, original art, privacy, and discovery assets", async () => {
  const [
    hub,
    sudoku,
    merge,
    skyHop,
    twilight,
    privacy,
    privacyActions,
    site,
    llms,
    styles,
    serviceWorker,
    maze,
    crossword,
    crosswordGenerator,
    dice,
    history,
    hanzi,
    vocabulary,
    otherVocabulary,
    pwaRegister,
    blockPuzzle,
    blockPuzzleLogic,
  ] =
    await Promise.all([
      readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
      readFile(new URL("../app/sudoku/page.tsx", import.meta.url), "utf8"),
      readFile(new URL("../app/1024/page.tsx", import.meta.url), "utf8"),
      readFile(new URL("../app/sky-hop/page.tsx", import.meta.url), "utf8"),
      readFile(
        new URL("../app/twilight-canopy/page.tsx", import.meta.url),
        "utf8",
      ),
      readFile(new URL("../app/privacy/page.tsx", import.meta.url), "utf8"),
      readFile(
        new URL("../app/privacy/privacy-actions.tsx", import.meta.url),
        "utf8",
      ),
      readFile(new URL("../app/site.ts", import.meta.url), "utf8"),
      readFile(new URL("../public/llms.txt", import.meta.url), "utf8"),
      readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
      readFile(new URL("../public/sw.js", import.meta.url), "utf8"),
      readFile(new URL("../app/maze/page.tsx", import.meta.url), "utf8"),
      readFile(new URL("../app/crossword/page.tsx", import.meta.url), "utf8"),
      readFile(
        new URL("../app/crossword/generator.ts", import.meta.url),
        "utf8",
      ),
      readFile(new URL("../app/tools/dice/page.tsx", import.meta.url), "utf8"),
      readFile(new URL("../app/history/page.tsx", import.meta.url), "utf8"),
      readFile(new URL("../app/hanzi-listen/page.tsx", import.meta.url), "utf8"),
      readFile(
        new URL("../app/crossword/vocabulary.ts", import.meta.url),
        "utf8",
      ),
      readFile(
        new URL("../app/crossword/other-vocabulary.ts", import.meta.url),
        "utf8",
      ),
      readFile(new URL("../app/pwa-register.tsx", import.meta.url), "utf8"),
      readFile(new URL("../app/block-puzzle/page.tsx", import.meta.url), "utf8"),
      readFile(new URL("../app/block-puzzle/logic.ts", import.meta.url), "utf8"),
    ]);

  assert.match(hub, /纸上数独/);
  assert.match(hub, /合成 1024/);
  assert.match(hub, /云雀跃/);
  assert.match(hub, /暮色拾星/);
  assert.match(hub, /纸上迷宫/);
  assert.match(hub, /Crossword · 单词寻踪/);
  assert.match(hub, /掷骰子/);
  assert.match(hub, /听音找汉字/);
  assert.match(hub, /方块星阵/);
  assert.match(hanzi, /SpeechSynthesisUtterance/);
  assert.match(hanzi, /家长字库/);
  assert.match(hanzi, /<PwaMenuActions \/>/);
  assert.match(sudoku, /label: "困难"/);
  assert.match(sudoku, /setNoteMode/);
  assert.match(sudoku, /completionDismissed/);
  assert.match(merge, /TileMovement/);
  assert.match(merge, /moving-tile/);
  assert.match(merge, /mergedTargets/);
  assert.match(merge, /movementDistance/);
  assert.match(merge, /completeSwipe/);
  assert.match(merge, /dismissResult/);
  assert.match(merge, /aria-label="关闭本局结果"/);
  assert.match(styles, /@keyframes tile-move/);
  assert.match(styles, /@keyframes tile-merge/);
  assert.doesNotMatch(styles, /var\(--move-column\) \*/);
  assert.match(skyHop, /drawGate/);
  assert.match(skyHop, /sky-lark\.png/);
  assert.doesNotMatch(skyHop, /next\/image/);
  assert.match(twilight, /generateAhead/);
  assert.match(twilight, /bufferedUntil/);
  assert.match(twilight, /world\.glide/);
  assert.match(twilight, /world\.rescueBand/);
  assert.match(twilight, /fib\(world\.combo\)/);
  assert.match(twilight, /灵蝶相伴 · 总分 ×2/);
  assert.match(twilight, /unlockedThemes/);
  assert.match(twilight, /const BOUNCE_SPEED = 710/);
  assert.match(twilight, /HORIZONTAL_SPEED_MULTIPLIER = 1\.5/);
  assert.match(twilight, /doublePlatform/);
  assert.match(twilight, /requestFullscreen/);
  assert.match(twilight, /DeviceOrientationEvent/);
  assert.match(twilight, /PlatformBehavior/);
  assert.match(twilight, /behavior === "moving"/);
  assert.match(twilight, /platform\.behavior !== "blinking"/);
  assert.match(twilight, /behavior === "fragile"/);
  assert.match(twilight, /behavior === "bell"/);
  assert.match(twilight, /activateRocket/);
  assert.match(twilight, /lastHudSync/);
  assert.match(twilight, /endGame\(\)/);
  assert.match(twilight, /DIFFICULTY_STAGES/);
  assert.match(twilight, /startsAt: 270/);
  assert.match(twilight, /difficultyStageFor/);
  assert.match(twilight, /world\.nextGustAt/);
  assert.match(twilight, /const deadZone = 1\.2/);
  assert.match(twilight, /gamma \/ 12/);
  assert.match(privacy, /不接入广告、行为分析、营销追踪/);
  assert.match(privacyActions, /paper-arcade-block-puzzle-v1/);
  assert.match(privacyActions, /paper-arcade:blaze-raid:v1/);
  assert.match(site, /https:\/\/games\.imzeadom\.chatgpt\.site/);
  assert.match(llms, /https:\/\/games\.imzeadom\.chatgpt\.site/);
  assert.doesNotMatch(llms, /paper-sudoku-games/);
  for (const image of ["/maze/rabbit.webp", "/maze/carrot.webp", "/hanzi-listen-card.png"]) {
    assert.ok(serviceWorker.includes(JSON.stringify(image)), `Missing offline artwork at ${image}`);
  }
  assert.match(privacyActions, /paper-arcade-coloring/);
  assert.match(privacyActions, /deleteDatabase\("paper-arcade-coloring"\)/);
  assert.match(privacyActions, /clearDrawingMemory\(\)/);
  assert.match(privacyActions, /onblocked = \(\) => resolve\(false\)/);
  assert.match(site, /https:\/\/games\.imzeadom\.chatgpt\.site/);
  assert.match(llms, /https:\/\/games\.imzeadom\.chatgpt\.site/);
  assert.doesNotMatch(llms, /paper-sudoku-games/);
  assert.match(serviceWorker, /const CACHE_NAME = "paper-arcade-v17"/);
  assert.match(serviceWorker, /twilight-canopy/);
  assert.match(serviceWorker, /crossword/);
  assert.match(serviceWorker, /hanzi-listen/);
  assert.match(serviceWorker, /block-puzzle/);
  assert.match(serviceWorker, /coloring/);
  assert.match(serviceWorker, /manifest-coloring\.webmanifest/);
  assert.match(serviceWorker, /vehicles/);
  assert.match(serviceWorker, /SKIP_WAITING/);
  assert.match(serviceWorker, /ASSET_REFERENCE_PATTERN/);
  assert.match(serviceWorker, /precacheApp/);
  assert.match(serviceWorker, /cache: "no-store"/);
  assert.match(serviceWorker, /isRscRequest/);
  assert.match(serviceWorker, /request\.mode === "navigate"/);
  assert.doesNotMatch(serviceWorker, /cache\.put\(event\.request/);
  assert.match(pwaRegister, /强制刷新/);
  assert.match(pwaRegister, /registration\.update\(\)/);
  assert.match(pwaRegister, /updateViaCache: "none"/);
  assert.match(
    pwaRegister,
    /SERVICE_WORKER_ENABLED = process\.env\.NODE_ENV === "production"/,
  );
  assert.match(pwaRegister, /registration\.unregister\(\)/);
  for (const page of [
    hub,
    sudoku,
    merge,
    skyHop,
    twilight,
    privacy,
    maze,
    crossword,
    dice,
    history,
    hanzi,
    blockPuzzle,
  ]) {
    assert.match(page, /<PwaMenuActions \/>/);
  }
  assert.doesNotMatch(styles, /\.install-pwa-button/);
  assert.doesNotMatch(pwaRegister, /className="install-pwa-button"/);
  assert.match(pwaRegister, /className="menu-pwa-button menu-install-button"/);
  assert.match(pwaRegister, /installContext\.installLabel/);
  assert.match(pwaRegister, /display-mode: standalone/);
  assert.match(pwaRegister, /installationHelpFor/);
  assert.match(pwaRegister, /添加到主屏幕/);
  assert.match(pwaRegister, /useCachedDocumentNavigation/);
  assert.match(pwaRegister, /window\.location\.assign/);
  assert.match(maze, /generateMaze/);
  assert.match(maze, /analysis\.reachable !== cells\.length/);
  assert.match(maze, /branchDepth/);
  assert.match(maze, /maze-token/);
  assert.match(maze, /is-trail/);
  assert.doesNotMatch(maze, /留在这一局查看路径/);
  assert.match(maze, /label: "困难"/);
  assert.match(maze, /recordScore/);
  assert.match(maze, /PRINT_COUNTS = \[1, 5, 10, 20\]/);
  assert.match(maze, /生成并打印/);
  assert.match(maze, /printMazes/);
  assert.match(crosswordGenerator, /VOCABULARY/);
  assert.match(crossword, /from "\.\/generator"/);
  assert.match(crossword, /从 250 个动词原形和 750 个其他常用词中随机出题/);
  assert.match(crosswordGenerator, /label: "困难"/);
  assert.match(crossword, /showWinModal/);
  assert.match(crossword, /aria-label="关闭完成提示"/);
  assert.match(crosswordGenerator, /size: 10/);
  assert.match(crosswordGenerator, /size: 12/);
  assert.match(crossword, /PRINT_COUNTS = \[1, 5, 10, 20\]/);
  assert.match(crossword, /生成并打印/);
  assert.match(crossword, /printPuzzles/);
  assert.doesNotMatch(crossword, /例句|activeWord|word-example/);
  assert.match(vocabulary, /VOCABULARY\.length !== 1000/);
  assert.match(vocabulary, /VERB_SEEDS\.length !== 250/);
  assert.match(vocabulary, /OTHER_WORDS\.length !== 750/);
  assert.doesNotMatch(vocabulary, /formsFor|FORM_LABELS|EXAMPLES|example:/);
  assert.match(otherVocabulary, /parseSeeds\(NOUN_SEEDS, "名词"\)/);
  assert.match(otherVocabulary, /parseSeeds\(ADJECTIVE_SEEDS, "形容词"\)/);
  assert.match(otherVocabulary, /parseSeeds\(ADVERB_SEEDS, "副词"\)/);
  assert.ok(
    [vocabulary, otherVocabulary]
      .join("\n")
      .split("\n")
      .filter((line) => /^\w+\|.+$/.test(line)).length >= 1000,
  );
  assert.match(styles, /@media print/);
  assert.match(styles, /\.print-sheet/);
  assert.match(styles, /break-after: page/);
  assert.match(dice, /DICE_SIDES = \[6, 8, 10, 12, 20\]/);
  assert.match(dice, /D6_PIPS/);
  assert.doesNotMatch(dice, /⚀|⚁|⚂|⚃|⚄|⚅/);
  assert.match(styles, /\.die\.is-d6 span/);
  assert.doesNotMatch(sudoku, /留在这一局查看棋盘/);
  assert.match(history, /getScoreHistory/);
  assert.match(blockPuzzle, /onPointerDown/);
  assert.match(blockPuzzle, /requestFullscreen/);
  assert.match(blockPuzzle, /救援重抽/);
  assert.match(blockPuzzle, /aria-live="polite"/);
  assert.match(blockPuzzleLogic, /placeAndClear/);
  assert.match(blockPuzzleLogic, /completedRows/);
  assert.match(blockPuzzleLogic, /completedColumns/);

  await Promise.all([
    access(new URL("../public/icon-1024-192.png", import.meta.url)),
    access(new URL("../public/icon-sky-192.png", import.meta.url)),
    access(new URL("../public/sky-hop-background.png", import.meta.url)),
    access(new URL("../public/sky-lark.png", import.meta.url)),
    access(new URL("../public/og.png", import.meta.url)),
    access(new URL("../public/favicon.ico", import.meta.url)),
    access(new URL("../public/llms.txt", import.meta.url)),
    access(new URL("../public/manifest-block-puzzle.webmanifest", import.meta.url)),
    access(new URL("../public/manifest-coloring.webmanifest", import.meta.url)),
    access(new URL("../app/sitemap.ts", import.meta.url)),
    access(new URL("../app/robots.ts", import.meta.url)),
  ]);
  await assert.rejects(access(new URL("../app/_sites-preview", projectRoot)));
});

test("counter tool has durable owner-scoped data plumbing", async () => {
  const [page, schema, api, detailApi, hosting, serviceWorker] = await Promise.all([
    readFile(new URL("../app/tools/counter/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../db/schema.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/counters/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/counters/[id]/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../.openai/hosting.json", import.meta.url), "utf8"),
    readFile(new URL("../public/sw.js", import.meta.url), "utf8"),
  ]);
  assert.match(page, /充值计数/);
  assert.match(page, /type="color"/);
  assert.match(page, /aria-live="polite"/);
  assert.match(page, /<PwaMenuActions \/>/);
  assert.match(schema, /idx_counters_owner_id/);
  assert.match(api, /httpOnly: true/);
  assert.match(api, /ownerId/);
  assert.match(detailApi, /MAX\(-\$\{MAX_VALUE\}/);
  assert.match(detailApi, /请提供要修改的字段/);
  assert.match(api, /const db = await getDb\(\)/);
  assert.match(detailApi, /const db = await getDb\(\)/);
  assert.match(hosting, /"d1": "DB"/);
  assert.match(serviceWorker, /"\/tools\/counter"/);
});
