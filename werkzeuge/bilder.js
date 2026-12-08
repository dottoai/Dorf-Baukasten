#!/usr/bin/env node
/* =========================================================================
   Erzeugt pro Ort: vorschau.png (1200×630, fürs Teilen), icon-192.png,
   icon-512.png und apple-touch-icon.png (180×180).
   Braucht Playwright (npm i -D playwright && npx playwright install chromium).
   Aufruf: node werkzeuge/bilder.js   – nach Änderungen an Name, Farbe,
   Wappen oder Landschaft eines Ortes erneut ausführen.
   ========================================================================= */
"use strict";
const fs = require("fs");
const path = require("path");
const http = require("http");
const { chromium } = require("playwright");

const ROOT = path.join(__dirname, "..");
const CFG = JSON.parse(fs.readFileSync(path.join(ROOT, "baukasten.json"), "utf8"));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff": "font/woff" };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]);
  if (p.endsWith("/")) p += "index.html";
  const file = path.join(ROOT, p);
  if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});

(async () => {
  await new Promise((r) => server.listen(0, r));
  const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch();
  for (const slug of CFG.orte) {
    const dir = path.join(ROOT, slug);
    const og = await browser.newPage({ viewport: { width: 1200, height: 630 } });
    await og.goto(base + slug + "/?ansicht=og");
    await og.waitForTimeout(800);
    await og.screenshot({ path: path.join(dir, "vorschau.png") });
    await og.close();

    const ic = await browser.newPage({ viewport: { width: 512, height: 512 } });
    await ic.goto(base + slug + "/?ansicht=icon");
    await ic.waitForTimeout(500);
    const tile = ic.locator(".icon-tile");
    await tile.screenshot({ path: path.join(dir, "icon-512.png") });
    for (const [size, name] of [[192, "icon-192.png"], [180, "apple-touch-icon.png"]]) {
      await ic.setViewportSize({ width: 512, height: 512 });
      const buf = await tile.screenshot();
      const small = await browser.newPage({ viewport: { width: size, height: size } });
      await small.setContent('<body style="margin:0"><img src="data:image/png;base64,' + buf.toString("base64") + '" style="width:' + size + "px;height:" + size + 'px;display:block"></body>');
      await small.screenshot({ path: path.join(dir, name), clip: { x: 0, y: 0, width: size, height: size } });
      await small.close();
    }
    await ic.close();
    console.log("• " + slug + ": vorschau.png, icon-192.png, icon-512.png, apple-touch-icon.png");
  }
  await browser.close();
  server.close();
})();
