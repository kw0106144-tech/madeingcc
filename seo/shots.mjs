// Screenshots of the generated SEO pages for review (a local check, not part of the build):
//   node seo/shots.mjs <site dir> <out dir> [/path/,/en/path/ …]
// Serves the site folder (scene/scripts/serve.mjs), opens each page at 390 px and 1440 px and saves full-page PNGs; prints any
// console error and any horizontal overflow.
import { spawn, execSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const req = createRequire(import.meta.url);
let pw; try { pw = req("playwright"); } catch { pw = req(join(execSync("npm root -g").toString().trim(), "playwright")); }
const here = dirname(fileURLToPath(import.meta.url));
const site = resolve(process.argv[2] || "site-dist"), dest = resolve(process.argv[3] || "seo-shots");
const paths = (process.argv[4] || "/countries/uae/,/en/countries/uae/,/suppliers-procurement/,/en/suppliers-procurement/,/membership/,/en/membership/,/faq/,/en/faq/,/about/,/en/about/").split(",");
mkdirSync(dest, { recursive: true });
const port = 4400 + Math.floor(Math.random() * 300);
const srv = spawn(process.execPath, [join(here, "../scene/scripts/serve.mjs"), site, String(port)], { stdio: "ignore" });
await new Promise((r) => setTimeout(r, 700));
const browser = await pw.chromium.launch({ args: ["--no-sandbox"] });
try {
  for (const [w, h] of [[390, 844], [1440, 900]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    for (const p of paths) {
      const page = await ctx.newPage();
      page.on("console", (m) => { if (m.type() === "error") console.log(`console error ${p} @${w}: ${m.text()}`); });
      await page.goto(`http://localhost:${port}${p}`, { waitUntil: "networkidle" });
      const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (over > 0) console.log(`horizontal overflow ${p} @${w}: ${over}px`);
      const name = (p.replace(/^\/|\/$/g, "").replace(/\//g, "_") || "home") + `-${w}.png`;
      await page.screenshot({ path: join(dest, name), fullPage: w === 390 ? false : true });
      await page.close();
    }
    await ctx.close();
  }
} finally { await browser.close(); srv.kill(); }
console.log("screenshots in " + dest);
