// Renderiza uma página local (ou svg) em PNG num tamanho exato.
// uso: node shot.mjs <arquivo> <largura> <altura> <saida.png> [--transparent]
import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import path from "node:path";

const [, , file, w, h, out, transparent] = process.argv;
const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: Number(w), height: Number(h) },
  deviceScaleFactor: 1,
});
await page.goto(pathToFileURL(path.resolve(file)).href);
await page.waitForTimeout(400);
await page.screenshot({
  path: out,
  omitBackground: transparent === "--transparent",
});
await browser.close();
console.log("ok", out);
