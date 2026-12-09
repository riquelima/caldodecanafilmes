import { chromium } from "playwright";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1080 } });
await page.goto("file:///Users/teste/Documents/Projetos Sistemas/Caldo de Cana Filmes/_framemotion/logo-motion.html");
await page.waitForTimeout(500);
const out = await page.evaluate(() => {
  const tl = window.__timelines["logo-motion"];
  const obj = document.querySelector("#object-wrap");
  const svg = document.querySelector("#logo");
  const res = [];
  for (const t of [0, 0.05, 0.2, 0.4]) {
    tl.seek(t);
    const b = svg.getBoundingClientRect();
    res.push({ t, transform: obj.getAttribute("transform"), progress: tl.progress(), rectY: +b.y.toFixed(1), rectH: +b.height.toFixed(1) });
  }
  return res;
});
console.log(JSON.stringify(out, null, 2));
await browser.close();
