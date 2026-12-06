// Captures streaming.html step by step into PNG frames for docs/img/streaming.gif.
// Usage: CHROME=/path/to/chrome node capture-streaming.cjs <frames-dir>
//   (needs playwright-core resolvable, e.g. `npx -p playwright-core node capture-streaming.cjs frames`)
const path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_CORE || "playwright-core");
(async () => {
  const outDir = path.resolve(process.argv[2] || "frames");
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const page = await browser.newPage({ viewport: { width: 760, height: 410 }, deviceScaleFactor: 1 });
  await page.goto("file://" + path.join(__dirname, "streaming.html"));
  await page.evaluate(() => document.fonts.ready);
  const total = await page.evaluate(() => window.TOTAL);
  for (let i = 0; i <= total; i++) {
    await page.evaluate((step) => window.render(step), i);
    await page.screenshot({ path: path.join(outDir, `f${String(i).padStart(3, "0")}.png`) });
  }
  console.log("frames", total + 1);
  await browser.close();
})();
