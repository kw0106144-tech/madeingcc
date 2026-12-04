// Screenshots of the room for review (local checks; not part of the build):
//   npm run build && node scripts/shots.mjs <out dir for the PNGs>
// Serves out/ on a local port, opens it in Google Chrome (H.264 video) with software WebGL, and walks the flow.
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
// playwright: from this folder if installed, else the global install (it is not a dependency of the scene)
const req = createRequire(import.meta.url);
let pw; try { pw = req("playwright"); } catch { pw = req(join(execSync("npm root -g").toString().trim(), "playwright")); }
const { chromium } = pw;

const dest = process.argv[2] || "shots"; mkdirSync(dest, { recursive: true });
const only = process.argv[3] ? process.argv[3].split(",") : null;
const port = 4391;
const srv = spawn(process.execPath, ["scripts/serve.mjs", "out", String(port)], { stdio: "ignore" });
await new Promise((r) => setTimeout(r, 600));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// software rendering is slow: wait until the camera has (nearly) arrived and the open screens show their content
async function settle(page, maxMs) {
  const t0 = Date.now();
  let last = null;
  while (Date.now() - t0 < maxMs) {
    const st = await page.evaluate(() => {
      const c = window.__cam.position, s = window.__mig.room.get();
      const holo = [...document.querySelectorAll(".holo")];
      return { p: [c.x, c.y, c.z], on: !s.selected || holo.some((h) => h.classList.contains("is-on") && +getComputedStyle(h).opacity > 0.98) };
    });
    if (last && st.on && Math.hypot(st.p[0] - last[0], st.p[1] - last[1], st.p[2] - last[2]) < 0.012) return;
    last = st.p;
    await wait(500);
  }
}

const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/google-chrome",
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required", "--mute-audio"],
});
async function run(name, { w, h, lang, mobile }, steps) {
  if (only && !only.includes(name)) return;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: !!mobile, hasTouch: !!mobile });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error") console.log(`[${name}] console:`, m.text()); });
  page.on("pageerror", (e) => console.log(`[${name}] pageerror:`, e.message));
  await page.goto(`http://localhost:${port}/?shot=1&lang=${lang}`, { waitUntil: "load" });
  await page.waitForFunction(() => window.__mig && window.__mig.room.get().ready, null, { timeout: 120000 });
  await wait(2500);
  for (const s of steps) {
    if (s.do) await page.evaluate(s.do);
    if (s.wait) await wait(s.wait);
    if (s.settle) await settle(page, s.settle);
    if (s.shot) { await page.screenshot({ path: join(dest, `${name}-${s.shot}.png`) }); console.log("shot", name, s.shot, await page.evaluate(() => JSON.stringify({ ...window.__mig.room.get() }))); }
  }
  await ctx.close();
}

const flow = [
  { shot: "0-intro" },
  { do: () => window.__mig.enter(), wait: 4000, settle: 25000, shot: "1-establishing" },
  { do: () => window.__mig.zayed().seek(9.0), wait: 200, shot: "2-greeting-gesture" },
  { do: () => window.__mig.pick("SA"), wait: 2000, settle: 25000, shot: "3-saudi" },
  { do: () => window.__mig.zayed().seek(25.5), wait: 900, shot: "4-saudi-tenders" },
  { do: () => window.__mig.pick("AE"), wait: 2000, settle: 25000, shot: "5-uae" },
  { do: () => window.__mig.pick("BH"), wait: 2000, settle: 25000, shot: "6-bahrain" },
];
await run("desk-ar", { w: 1440, h: 900, lang: "ar" }, flow);
await run("desk-en", { w: 1440, h: 900, lang: "en" }, flow);
await run("phone-ar", { w: 390, h: 844, lang: "ar", mobile: true }, flow.filter((s) => !s.shot || ["0-intro", "1-establishing", "2-greeting-gesture", "3-saudi", "5-uae"].includes(s.shot)));
await browser.close();
srv.kill();
