// Screenshots of the room for review (local checks; not part of the build):
//   npm run build && node scripts/shots.mjs <out dir for the PNGs> [only these runs, comma-separated]
//   SITE=../site-dist node scripts/shots.mjs <dir>   the combined production folder (scripts/build-site.sh): also shoots /explore/
// Serves out/ (or $SITE) on a local port, opens it in Google Chrome (H.264 video) with software WebGL, and walks the flow.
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
const port = +(process.env.PORT || 4391);
const site = process.env.SITE || "out";
const srv = spawn(process.execPath, ["scripts/serve.mjs", site, String(port)], { stdio: "ignore" });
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
      const r = holo.length ? holo[holo.length - 1].getBoundingClientRect() : null;
      // only the wanted screen is in the room (the previous one has folded away), lit and fully opaque
      const want = s.live !== "off" ? "LIVE" : s.selected;
      const on = !want ? holo.length === 0 : holo.length === 1 && holo[0].dataset.screen === want && holo[0].classList.contains("is-on") && +getComputedStyle(holo[0]).opacity > 0.98;
      return { p: [c.x, c.y, c.z], r: r ? [r.width, r.height, r.top] : [0, 0, 0], on };
    });
    // the camera has arrived and the screen has finished opening (its box no longer changes)
    if (last && st.on && Math.hypot(st.p[0] - last.p[0], st.p[1] - last.p[1], st.p[2] - last.p[2]) < 0.012 && Math.abs(st.r[0] - last.r[0]) < 1 && Math.abs(st.r[1] - last.r[1]) < 1 && Math.abs(st.r[2] - last.r[2]) < 1) return;
    last = st;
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
    if (s.shot) { await page.screenshot({ path: join(dest, `${name}-${s.shot}.png`), timeout: 120000 }); console.log("shot", name, s.shot, await page.evaluate(() => JSON.stringify({ ...window.__mig.room.get() }))); }
  }
  await ctx.close();
}

const flow = [
  { shot: "0-intro" },
  { do: () => window.__mig.enter(), wait: 4000, settle: 25000, shot: "1-establishing" },
  { do: () => window.__mig.zayed().seek(9.0), wait: 300, shot: "2-greeting-gesture" },
  // the tour: Saudi Arabia, then «next» to the UAE (mid-way)
  { do: () => window.__mig.tour(), wait: 2000, settle: 25000 },
  { do: () => window.__mig.next(), wait: 2000, settle: 25000, shot: "3-tour-midway" },
  { do: () => window.__mig.pick("SA"), wait: 2000, settle: 25000 },
  { do: () => window.__mig.zayed().seek(25.5), wait: 900, shot: "4-saudi" },
  { do: () => window.__mig.pick("AE"), wait: 2000, settle: 25000, shot: "5-uae" },
  { do: () => window.__mig.pick("QA"), wait: 2000, settle: 25000, shot: "6-qatar" },
  { do: () => window.__mig.pick("KW"), wait: 2000, settle: 25000, shot: "7-kuwait" },
  { do: () => window.__mig.pick("OM"), wait: 2000, settle: 25000, shot: "8-oman" },
  { do: () => window.__mig.pick("BH"), wait: 2000, settle: 25000, shot: "9-bahrain" },
  // the live call: no Pages Function here, so the screen says «قريباً»; then its «connected» look without calling anyone
  { do: () => window.__mig.goLive(), wait: 6000, settle: 25000, shot: "10-live-soon" },
  // he answers in the visitor's language: an English answer on the Arabic page keeps its own direction
  { do: () => window.__mig.mockLive("live", "Made in GCC links the national platforms of the GCC countries: factories, products, tenders and projects."), wait: 2500, shot: "11-live-mock" },
];
await run("desk-ar", { w: 1440, h: 900, lang: "ar" }, flow);
await run("desk-en", { w: 1440, h: 900, lang: "en" }, flow);
await run("laptop-ar", { w: 1280, h: 800, lang: "ar" }, flow);
await run("laptop-en", { w: 1280, h: 800, lang: "en" }, flow);
await run("phone-ar", { w: 390, h: 844, lang: "ar", mobile: true }, flow);
await run("phone-en", { w: 390, h: 844, lang: "en", mobile: true }, flow);
// without WebGL 2 (?nogl forces it): the poster and the screens as HTML
for (const [name, w, h, lang, mobile] of [["nogl-desk-ar", 1440, 900, "ar", false], ["nogl-phone-en", 390, 844, "en", true]]) {
  if (only && !only.includes(name)) continue;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log(`[${name}] pageerror:`, e.message));
  await page.goto(`http://localhost:${port}/?nogl&lang=${lang}`, { waitUntil: "load" });
  await wait(4000);
  await page.screenshot({ path: join(dest, `${name}.png`) });
  await page.evaluate(() => document.querySelector(".nogl")?.scrollTo(0, 1100)); await wait(800);
  await page.screenshot({ path: join(dest, `${name}-screens.png`) }); console.log("shot", name);
  await ctx.close();
}
// the map app under /explore/ (combined folder only)
if (process.env.SITE) for (const [name, w, h, lang, mobile] of [["explore-desk-ar", 1440, 900, "ar", false], ["explore-desk-en", 1440, 900, "en", false], ["explore-phone-ar", 390, 844, "ar", true]]) {
  if (only && !only.includes(name)) continue;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log(`[${name}] pageerror:`, e.message));
  page.on("requestfailed", (r) => console.log(`[${name}] failed:`, r.url()));
  page.on("response", (r) => { if (r.status() >= 400) console.log(`[${name}] ${r.status()}:`, r.url()); });
  await page.goto(`http://localhost:${port}/explore?lang=${lang}`, { waitUntil: "load" });
  await wait(9000);
  await page.screenshot({ path: join(dest, `${name}.png`) }); console.log("shot", name, page.url());
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await wait(1500);
  await page.screenshot({ path: join(dest, `${name}-footer.png`) });
  await ctx.close();
}
await browser.close();
srv.kill();
