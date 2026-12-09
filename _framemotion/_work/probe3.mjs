import { chromium } from "playwright";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1080 } });
await page.goto("file:///Users/teste/Documents/Projetos Sistemas/Caldo de Cana Filmes/_framemotion/logo-motion.html");
await page.waitForTimeout(800);
const ok = await page.evaluate(() => {
  const tl = window.__timelines && window.__timelines["logo-motion"];
  if (!tl) return { ok: false };
  tl.seek(2.3);
  return { ok: true, duration: tl.duration() };
});
console.log(JSON.stringify(ok));
await page.screenshot({ path: "_work/standalone-2.3s.png" });
await browser.close();
