// Bundle only this game, without the arcade router, server or Service Worker.
import { build } from "esbuild";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { extname } from "node:path";

const { outputFiles } = await build({
  stdin: {
    contents: `
      import {createRoot} from "react-dom/client";
      import {BlazeRaid} from "./app/blaze-raid/BlazeRaid";
      createRoot(document.getElementById("root")).render(<BlazeRaid />);
    `,
    resolveDir: process.cwd(),
    loader: "tsx",
  },
  jsx: "automatic",
  bundle: true,
  write: false,
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
  outfile: "blaze.js",
  format: "iife",
  target: "es2022",
  external: ["/blaze-raid/*"],
});
const types = { ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2" };
function inline(extension) {
  const file = outputFiles.find((f) => f.path.endsWith(extension));
  return file.text.replace(/\/blaze-raid\/[\w/-]+\.(?:webp|png|woff2)/g, (path) => {
    const data = readFileSync("public" + path);
    return "data:" + types[extname(path)] + ";base64," + data.toString("base64");
  });
}

const notices = [
  "public/blaze-raid/OFL.txt",
  "node_modules/phaser/LICENSE.md",
  ...["eventemitter3", "react", "react-dom", "scheduler"].map((p) => "node_modules/" + p + "/LICENSE"),
]
  .map((file) => file + "\n" + readFileSync(file, "utf8"))
  .join("\n\n");

const html = `<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover">
<title>赤焰突击</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#0c1127}
button{padding:0;border:none;background:none;font:inherit;color:inherit}
p{margin:0}svg{display:block}
${inline(".css")}
</style>
<main id="root"></main>
<script>${inline(".js").replace(/<\/script/gi, "<\\/script")}</script>
<!-- ${notices.replaceAll("-->", "-- >")} --></html>`;
mkdirSync("outputs", { recursive: true });
writeFileSync("outputs/赤焰突击.html", html);
console.log("已导出 outputs/赤焰突击.html");
