#!/usr/bin/env node
/* =========================================================================
   Bau-Skript: erzeugt für jeden Ort aus ort.json
     - index.html            (mit Vorschaubild-Angaben für WhatsApp & Co.)
     - manifest.webmanifest  (für „Als App aufs Handy“)
     - termine.ics           (Kalender-Abo: Termine + Wochenangebote)
   Aufruf:  node werkzeuge/bauen.js          (nur Daten aus ort.json)
            node werkzeuge/bauen.js --live   (zusätzlich Live-Termine abrufen)
   Läuft automatisch als GitHub Action (.github/workflows/bauen.yml).
   ========================================================================= */
"use strict";
const fs = require("fs");
const path = require("path");
const K = require("../baukasten/kalender.js");

const ROOT = path.join(__dirname, "..");
const CFG = JSON.parse(fs.readFileSync(path.join(ROOT, "baukasten.json"), "utf8"));
const LIVE = process.argv.includes("--live");
const PALETTE_DEEP = { waldgruen: "#12301f", kuestenblau: "#0d2b40", weinrot: "#40111a", heideviolett: "#2a1d42" };

const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

async function liveTermine(url) {
  try {
    const res = await fetch(url + (url.includes("?") ? "&" : "?") + "t=" + Date.now(), { signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    const list = Array.isArray(data) ? data : data.events || [];
    return list.map((it, i) => ({
      id: String(it.id || "f" + i), titel: String(it.title || it.titel || "").trim(), start: String(it.start || ""),
      ende: it.end || it.ende || "", ganztaegig: Boolean(it.isAllDay || it.ganztaegig),
      ort: String(it.location || it.ort || ""), adresse: String(it.address || it.adresse || it.location || ""),
      beschreibung: String(it.description || it.beschreibung || ""), status: /abgesagt|cancel/i.test(String(it.status || "")) ? "abgesagt" : ""
    })).filter((e) => e.titel && e.start && !/vorbesprechung|nicht öffentlich|intern\b|privat\b/i.test(e.titel + " " + e.beschreibung));
  } catch (err) {
    console.warn("  Live-Termine nicht erreichbar (" + err.message + ") – nutze ort.json");
    return null;
  }
}

function shell(slug, O, site) {
  const name = O.ort.name;
  const titel = "Dorfkalender " + name + " " + (O.ort.jahr || "");
  const beschr = (O.texte && O.texte.untertitel) || ("Termine, regelmäßige Angebote und Mitmachen in " + name + ".");
  const farbe = PALETTE_DEEP[(O.design || {}).palette] || PALETTE_DEEP.kuestenblau;
  const bild = site + "vorschau.png";
  return `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(titel.trim())}</title>
  <meta name="description" content="${esc(beschr)}" />
  <meta name="theme-color" content="${farbe}" />
  ${O.demo ? '<meta name="robots" content="noindex" />\n  ' : ""}<link rel="canonical" href="${esc(site)}" />
  <!-- Vorschau beim Teilen (WhatsApp, Signal, Facebook …) -->
  <meta property="og:type" content="website" />
  <meta property="og:locale" content="de_DE" />
  <meta property="og:site_name" content="Dorfkalender ${esc(name)}" />
  <meta property="og:title" content="${esc(titel.trim())}" />
  <meta property="og:description" content="${esc(beschr)}" />
  <meta property="og:url" content="${esc(site)}" />
  <meta property="og:image" content="${esc(bild)}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="Panorama von ${esc(name)} mit dem Schriftzug Dorfkalender" />
  <meta name="twitter:card" content="summary_large_image" />
  <!-- Als App aufs Handy -->
  <link rel="manifest" href="manifest.webmanifest" />
  <link rel="icon" href="icon-192.png" type="image/png" />
  <link rel="apple-touch-icon" href="apple-touch-icon.png" />
  <meta name="apple-mobile-web-app-title" content="${esc(name)}" />
  ${O.links && O.links.kalenderAbo ? `<link rel="alternate" type="text/calendar" title="Termine ${esc(name)}" href="termine.ics" />\n  ` : ""}<link rel="preload" href="../baukasten/schrift/bitter-latin-var.woff" as="font" type="font/woff" crossorigin />
  <link rel="stylesheet" href="../baukasten/dorf.css" />
</head>
<body>
  <div id="app"></div>
  <noscript><p style="max-width:40rem;margin:3rem auto;font-family:sans-serif">Bitte JavaScript aktivieren, um den Dorfkalender zu sehen.</p></noscript>
  <!-- Diese Datei wird von werkzeuge/bauen.js erzeugt. Inhalte stehen in ort.json. -->
  <script>window.DORF_SW = "../sw.js";</script>
  <script src="../baukasten/qrcode.js"></script>
  <script src="../baukasten/kalender.js"></script>
  <script src="../baukasten/landschaften.js"></script>
  <script src="../baukasten/rechtliches.js"></script>
  <script src="../baukasten/dorf.js"></script>
</body>
</html>
`;
}

function manifest(O) {
  const farbe = PALETTE_DEEP[(O.design || {}).palette] || PALETTE_DEEP.kuestenblau;
  return JSON.stringify({
    name: "Dorfkalender " + O.ort.name,
    short_name: O.ort.name,
    description: "Termine und Angebote in " + O.ort.name,
    lang: "de",
    start_url: "./",
    scope: "./",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: farbe,
    icons: [
      { src: "icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }
    ]
  }, null, 2) + "\n";
}

(async function () {
  for (const slug of CFG.orte) {
    const dir = path.join(ROOT, slug);
    const O = JSON.parse(fs.readFileSync(path.join(dir, "ort.json"), "utf8"));
    const site = (O.links && O.links.seite) || (CFG.basisUrl.replace(/\/?$/, "/") + slug + "/");
    console.log("• " + O.ort.name);

    fs.writeFileSync(path.join(dir, "index.html"), shell(slug, O, site));
    fs.writeFileSync(path.join(dir, "manifest.webmanifest"), manifest(O));

    let termine = O.termine || [];
    if (LIVE && O.links && O.links.termineFeed) {
      const live = await liveTermine(O.links.termineFeed);
      if (live && live.length) { termine = live; console.log("  " + live.length + " Live-Termine übernommen"); }
    }
    const serien = (O.wochenplan || []).map(K.serie).filter(Boolean);
    const ics = K.ics(termine.concat(serien), {
      name: "Dorfkalender " + O.ort.name, site: site, uidDomain: slug + ".dorfkalender", refresh: "PT6H"
    });
    // Nur schreiben, wenn sich inhaltlich etwas geändert hat (Zeitstempel ignorieren)
    const icsPfad = path.join(dir, "termine.ics");
    const ohneStempel = (t) => t.replace(/^DTSTAMP:.*$/gm, "");
    const alt = fs.existsSync(icsPfad) ? fs.readFileSync(icsPfad, "utf8") : "";
    if (ohneStempel(alt) !== ohneStempel(ics)) fs.writeFileSync(icsPfad, ics);
    console.log("  termine.ics: " + termine.length + " Termine, " + serien.length + " Wochenangebote" + (ohneStempel(alt) === ohneStempel(ics) ? " (unverändert)" : ""));
  }
})();
