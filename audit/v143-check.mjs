import { chromium } from "/usr/local/lib/pnpm/5/.pnpm/playwright@1.63.0-alpha-2026-08-31/node_modules/playwright/index.mjs";
const BASE = process.argv[2] || "http://localhost:8765/";
const OUT = "/workspace/mansion-mini-put-3d/shots/v143/";
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
const errors = [];
async function setup(vp, mobile) {
  const ctx = await browser.newContext({ viewport: vp, hasTouch: mobile, isMobile: mobile, deviceScaleFactor: mobile ? 2 : 1 });
  const page = await ctx.newPage();
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", e => errors.push(String(e)));
  await page.goto(BASE, { waitUntil: "load" });
  await page.waitForFunction(() => window.__MMP_DEBUG__);
  return page;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const results = [];
for (const [label, vp, mobile] of [["portrait_390x844", { width: 390, height: 844 }, true], ["desktop_1280x720", { width: 1280, height: 720 }, false]]) {
  const page = await setup(vp, mobile);
  await page.evaluate(() => { window.__MMP_DEBUG__.startPlay(1); window.__MMP_DEBUG__.setCameraMode("overview"); });
  await sleep(1500);
  // close-up of the bottom-left marble corner
  await page.evaluate(() => { window.__CAM_OVR__ = { pos: [-5.2, 5.2, -1.2], look: [-6.0, 0, -5.8] }; });
  await sleep(600);
  await page.screenshot({ path: `${OUT}${label}_hole2_corner_closeup.png` });
  await page.evaluate(() => { delete window.__CAM_OVR__; });
  await sleep(800);
  await page.screenshot({ path: `${OUT}${label}_hole2_overview.png` });

  // Putt from the tee straight down into the bottom-left marble corner
  const shots = [
    { name: "straight_down_into_corner", dir: [0, -1], power: 0.62 },
    { name: "angled_into_corner_left", dir: [-0.18, -0.98], power: 0.7 },
    { name: "hard_into_corner", dir: [-0.05, -1], power: 1.0 },
  ];
  for (const s of shots) {
    await page.evaluate(() => { window.__MMP_DEBUG__.loadHole(1); window.__MMP_DEBUG__.setCameraMode("overview"); });
    await sleep(500);
    const before = await page.evaluate(() => window.__MMP_DEBUG__.getState());
    await page.evaluate(s => window.__MMP_DEBUG__.shoot(s.dir[0], s.dir[1], s.power), s);
    let oobSeen = false, minZ = 99, path = [];
    for (let k = 0; k < 60; k++) {
      await sleep(100);
      const txt = await page.evaluate(() => { const c = document.getElementById("callout"); return c && !c.classList.contains("hidden") ? c.textContent : ""; });
      if (/OUT OF BOUNDS/i.test(txt)) oobSeen = true;
      const st = await page.evaluate(() => window.__MMP_DEBUG__.getState());
      minZ = Math.min(minZ, st.ball.z);
      if (k % 5 === 0) path.push([+st.ball.x.toFixed(2), +st.ball.z.toFixed(2)]);
      if (!st.ball.moving && k > 5) break;
    }
    const after = await page.evaluate(() => window.__MMP_DEBUG__.getState());
    if (s.name === "straight_down_into_corner") {
      await page.evaluate(() => { window.__CAM_OVR__ = { pos: [-3.5, 5.5, -1.0], look: [-5.8, 0, -5.6] }; });
      await sleep(500);
      await page.screenshot({ path: `${OUT}${label}_hole2_after_corner_putt.png` });
      await page.evaluate(() => { delete window.__CAM_OVR__; });
    }
    results.push({ label, shot: s.name, oobSeen, strokesBefore: before.strokes, strokesAfter: after.strokes, minZ: +minZ.toFixed(2), end: [+after.ball.x.toFixed(2), +after.ball.z.toFixed(2)], path });
  }
  // overview of every hole for visual scan
  if (!mobile) {
    for (let i = 0; i < 12; i++) {
      await page.evaluate(i => { window.__MMP_DEBUG__.loadHole(i); window.__MMP_DEBUG__.setCameraMode("overview"); }, i);
      await sleep(700);
      await page.screenshot({ path: `${OUT}desktop_hole${i + 1}_overview.png` });
    }
  }
  await page.context().close();
}
console.log(JSON.stringify(results, null, 1));
console.log("errors:", JSON.stringify(errors));
await browser.close();
