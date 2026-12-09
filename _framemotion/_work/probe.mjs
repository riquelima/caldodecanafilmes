import { chromium } from "playwright";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1080 } });
await page.goto("file:///Users/teste/Documents/Projetos Sistemas/Caldo de Cana Filmes/_framemotion/logo-motion.html");
await page.waitForTimeout(600);
const info = await page.evaluate(() => {
  const tl = window.__timelines["logo-motion"];
  tl.seek(3.0);
  const sun = document.querySelector("#sun-wrap");
  const shape = document.querySelector("#sun-shape");
  const cup = document.querySelector("#cup-wrap");
  const obj = document.querySelector("#object-wrap");
  const cam = document.querySelector("#camera");
  const r = (el) => { const b = el.getBoundingClientRect(); const leaves = document.querySelector("#leaves-wrap");
  return {x:+b.x.toFixed(2),y:+b.y.toFixed(2),w:+b.width.toFixed(2),h:+b.height.toFixed(2)}; };
  const leaves = document.querySelector("#leaves-wrap");
  return {
    t: tl.time(),
    sunTransform: sun.getAttribute("transform"),
    sunCss: getComputedStyle(sun).transform,
    cupTransform: cup.getAttribute("transform"),
    objTransform: obj.getAttribute("transform"),
    camScale: getComputedStyle(cam).transform,
    sunRect: r(shape),
    cupRect: r(document.querySelector("#cup-shape")),
    svgRect: r(document.querySelector("#logo")),
    leavesTransform: leaves.getAttribute("transform"),
  };
});
console.log(JSON.stringify(info, null, 2));
await browser.close();
