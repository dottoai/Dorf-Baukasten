/* =========================================================================
   Dorf-Baukasten – erzeugt die komplette Ortsseite aus einer ort.json
   Benötigt: qrcode.js, landschaften.js (vorher einbinden)
   Die Ortsseite setzt optional window.ORT_DATEN = "pfad/zur/ort.json"
   ========================================================================= */
(function () {
  "use strict";

  /* -----------------------------------------------------------------------
     1. FARBPALETTEN
     ----------------------------------------------------------------------- */
  const PALETTEN = {
    waldgruen: {
      p: "#2f6b47", pDark: "#1f4d35", pDeep: "#12301f", pTint: "#e4eee6", pSoft: "#eef3ee", bg: "#f4f7f3", line: "#d3ddd5",
      hero: ["#2a6142", "#1d4a32", "#133522"], onHero: "#e4f2e9",
      land: ["#133422", "#0f2b1c", "#123120", "#0e2619", "#0b1e14"], haus: "#0b1d13", tuer: "#07130c"
    },
    kuestenblau: {
      p: "#24557f", pDark: "#16395a", pDeep: "#0b1f33", pTint: "#e6edf4", pSoft: "#eff3f7", bg: "#f6f7f9", line: "#dde3ea",
      hero: ["#1d4268", "#13304d", "#0b1f33"], onHero: "#d5e0ec",
      land: ["#16334f", "#112b44", "#13304a", "#0d243a", "#0a1c2e"], haus: "#08172a", tuer: "#040c17"
    },
    weinrot: {
      p: "#8a2c3b", pDark: "#6b1f2c", pDeep: "#40111a", pTint: "#f5e3e6", pSoft: "#f6eef0", bg: "#faf6f6", line: "#e4d4d7",
      hero: ["#8a2c3b", "#68202c", "#45141d"], onHero: "#f8dfe3",
      land: ["#3d1a1f", "#331519", "#381a1d", "#2c1216", "#220d10"], haus: "#1f0b0f", tuer: "#130608"
    },
    heideviolett: {
      p: "#5d4389", pDark: "#45316a", pDeep: "#2a1d42", pTint: "#ece6f5", pSoft: "#f2eef7", bg: "#f7f5fa", line: "#ddd5e8",
      hero: ["#5d4389", "#45316a", "#30224d"], onHero: "#e8e0f6",
      land: ["#2c2142", "#241b37", "#281e3c", "#201731", "#181126"], haus: "#160f22", tuer: "#0d0816"
    }
  };

  function applyPalette(name) {
    const P = PALETTEN[name] || PALETTEN.waldgruen;
    const s = document.documentElement.style;
    const map = {
      "--p": P.p, "--p-dark": P.pDark, "--p-deep": P.pDeep, "--p-tint": P.pTint, "--p-soft": P.pSoft,
      "--bg": P.bg, "--line": P.line, "--hero-a": P.hero[0], "--hero-b": P.hero[1], "--hero-c": P.hero[2],
      "--on-hero": P.onHero, "--ground": P.land[4]
    };
    Object.keys(map).forEach(function (k) { s.setProperty(k, map[k]); });
    const meta = document.querySelector('meta[name="theme-color"]') || document.head.appendChild(Object.assign(document.createElement("meta"), { name: "theme-color" }));
    meta.content = P.pDeep;
    return P;
  }

  /* -----------------------------------------------------------------------
     2. HILFSFUNKTIONEN
     ----------------------------------------------------------------------- */
  const $ = function (id) { return document.getElementById(id); };
  const pad2 = function (n) { return String(n).padStart(2, "0"); };
  const esc = function (s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  };
  const WD = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
  const WD_LONG = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
  const MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
  const MON_SHORT = ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sep.", "Okt.", "Nov.", "Dez."];

  const mem = {};
  const store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (_) { return mem[k] == null ? null : mem[k]; } },
    set: function (k, v) { mem[k] = String(v); try { localStorage.setItem(k, String(v)); } catch (_) {} },
    del: function (k) { delete mem[k]; try { localStorage.removeItem(k); } catch (_) {} }
  };

  let toastTimer = null;
  function toast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 3600);
  }

  function copyText(text) {
    const fallback = function () {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.cssText = "position:fixed;left:-9999px";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (_) {}
      ta.remove();
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).catch(fallback);
    else fallback();
  }

  let lastFocus = null;
  function openModal(el) {
    lastFocus = document.activeElement;
    el.classList.remove("hidden");
    const first = el.querySelector("select, textarea, input:not([tabindex='-1']), button");
    if (first) first.focus();
  }
  let closeModal = function (el) {
    el.classList.add("hidden");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  };

  const today0 = function () { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const fmtTime = function (ev) {
    if (ev.ganztaegig) return "ganztägig";
    return new Date(ev.start).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) + " Uhr";
  };
  const fmtLongDate = function (d) {
    return d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  };
  const toLocalIso = function (d) {
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + "T" + pad2(d.getHours()) + ":" + pad2(d.getMinutes()) + ":" + pad2(d.getSeconds());
  };

  const ICON = {
    cal: '<svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    star: '<svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    starOn: '<svg class="btn-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    share: '<svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.6" y1="13.5" x2="15.4" y2="17.5"/><line x1="15.4" y1="6.5" x2="8.6" y2="10.5"/></svg>'
  };

  /* -----------------------------------------------------------------------
     4. APP
     ----------------------------------------------------------------------- */
  function start(O) {
    const ORT = O.ort || {};
    const LINKS = O.links || {};
    const TEXTE = O.texte || {};
    const DESIGN = O.design || {};
    const DEMO = Boolean(O.demo);
    const JAHR = ORT.jahr || new Date().getFullYear();
    const KEY = "dorf_" + String(ORT.name || "ort").toLowerCase().replace(/[^a-z0-9]+/g, "") + "_";
    const SITE = LINKS.seite || (location.protocol.indexOf("http") === 0 ? location.href.split("#")[0].split("?")[0] : "");
    const P = applyPalette(DESIGN.palette);
    const WOCHE = O.wochenplan || [];
    const VEREINE = O.vereine || [];
    const WZ = O.wahrzeichen || [];
    const MODE = new URLSearchParams(location.search).get("ansicht");
    const SUB = LINKS.kalenderAbo === "auto" ? (SITE ? new URL("termine.ics", SITE).href : "") : String(LINKS.kalenderAbo || "").trim();
    const routeUrl = function (q) { return "https://www.openstreetmap.org/search?query=" + encodeURIComponent(q); };

    document.title = "Dorfkalender " + ORT.name + " " + JAHR;
    const md = document.querySelector('meta[name="description"]');
    if (md) md.content = "Termine, regelmäßige Angebote und Mitmachen in " + ORT.name + (ORT.gemeinde ? " (" + ORT.gemeinde + ")" : "") + ".";

    let allEvents = [];
    let showAll = false;
    let showPast = false;
    const expanded = new Set();
    let weekFilter = "all";
    let weekActive = null;
    let dirActive = VEREINE[0] ? VEREINE[0].id : null;
    let lmActive = null;

    /* ---------- Wappen ---------- */
    function wappenHtml() {
      const w = DESIGN.wappen || {};
      if (w.typ === "bild" && w.src) return '<img src="' + esc(w.src) + '" alt="' + esc(w.alt || "Wappen " + ORT.name) + '"/>';
      const ch = esc((w.text || ORT.name || "?").charAt(0).toUpperCase());
      return '<svg viewBox="0 0 120 144" role="img" aria-label="Ortszeichen ' + esc(ORT.name) + ' (Platzhalter)">' +
        '<path d="M9 7 H111 V68 C111 106 86 129 60 137 C34 129 9 106 9 68 Z" fill="' + P.p + '" stroke="#ffffff" stroke-width="5" stroke-linejoin="round"/>' +
        '<text x="60" y="88" text-anchor="middle" font-family="Georgia, serif" font-size="64" font-weight="700" fill="#ffffff">' + ch + "</text></svg>";
    }

    /* ---------- Panorama ---------- */
    function panoramaSvg() {
      const LIB = window.DorfLandschaften;
      const L = LIB.landschaften[DESIGN.landschaft] || LIB.landschaften.hoehenzuege;
      const sw = L.sonneWest, so = L.sonneOst;
      let s = '<svg viewBox="0 0 1000 138" preserveAspectRatio="xMidYMax slice" overflow="visible" role="img" aria-label="' + esc(TEXTE.panoramaBeschreibung || "Silhouette von " + ORT.name) + '">' +
        '<g class="sun-west"><circle cx="' + sw[0] + '" cy="' + sw[1] + '" r="70" fill="#e8b07a" opacity="0.10"/><circle cx="' + sw[0] + '" cy="' + sw[1] + '" r="44" fill="#e39a5f" opacity="0.18"/><circle cx="' + sw[0] + '" cy="' + sw[1] + '" r="22" fill="#f1c89a" opacity="0.75"/></g>' +
        '<g class="sun-east"><circle cx="' + so[0] + '" cy="' + so[1] + '" r="76" fill="#f3e2b4" opacity="0.14"/><circle cx="' + so[0] + '" cy="' + so[1] + '" r="46" fill="#e8cc8a" opacity="0.26"/><circle cx="' + so[0] + '" cy="' + so[1] + '" r="23" fill="#fbf2d9" opacity="0.95"/></g>' +
        L.ebenen(P.land);
      WZ.forEach(function (w) {
        const g = LIB.gebaeude[w.typ];
        if (!g) return;
        const inner = g.svg(P.haus, P.tuer);
        if (g.deko || !w.titel) {
          s += '<g transform="translate(' + (w.x || 0) + ' 0)">' + inner + "</g>";
        } else {
          s += '<g class="lm" data-lm="' + esc(w.id) + '" transform="translate(' + (w.x || 0) + ' 0)" tabindex="0" role="button" aria-label="' + esc(w.titel) + ' – mehr erfahren">' + inner + "</g>";
        }
      });
      return s + "</svg>";
    }

    /* ---------- Seitengerüst ---------- */
    function skeleton() {
      const pills = WZ.filter(function (w) { return w.titel; }).map(function (w) {
        return '<button class="lm-pill" type="button" data-lm="' + esc(w.id) + '">' + esc(w.pill || w.titel) + "</button>";
      }).join("");
      const filterChips = '<button class="chip active" type="button" data-wf="all">Alle</button>' +
        (O.wochenplanFilter || []).map(function (f) { return '<button class="chip" type="button" data-wf="' + esc(f.id) + '">' + esc(f.label) + "</button>"; }).join("");
      const ortZeile = [ (ORT.bezeichnung ? ORT.bezeichnung + " " : "") + ORT.name, ORT.gemeinde ].filter(Boolean).join(", ");

      return (
        (DEMO ? '<div class="demo-bar" role="note">' + esc(TEXTE.demoHinweis || "Beispielseite – alle Inhalte sind erfunden.") + "</div>" : "") +
        '<a class="skip-link" href="#termine">Zu den Terminen springen</a>' +
        '<div class="topbar"><div class="wrap"><span class="topbar-place">' + esc(ortZeile) + "</span>" +
        '<div class="topbar-actions"><button id="copyLinkBtn" class="pill-btn" type="button">Link kopieren</button>' +
        '<button id="fontBtn" class="pill-btn" type="button" aria-pressed="false">A+ Große Schrift</button></div></div></div>' +

        '<header id="hero" class="hero"><div class="hero-glow"></div><div class="hero-glow-east"></div>' +
        '<div class="wrap hero-inner"><div class="hero-id"><div class="hero-wappen">' + wappenHtml() + "</div>" +
        '<div><p class="hero-kalender">Dorfkalender ' + JAHR + "</p><h1>" + esc(ORT.name) + "</h1></div></div>" +
        '<p class="hero-sub">' + esc(TEXTE.untertitel || "Termine, Vereinsangebote und Sitzungen auf einen Blick.") + "</p>" +
        '<div class="hero-actions"><button id="calBtn" class="btn btn-light" type="button">' + ICON.cal + "<span>Termine in meinen Kalender</span></button>" +
        '<button id="ideaBtn" class="btn btn-gold" type="button">Idee einreichen</button>' +
        '<button id="printBtn" class="btn btn-ghost" type="button">Aushang drucken</button>' +
        (LINKS.whatsapp ? '<a class="btn btn-ghost" href="' + esc(LINKS.whatsapp) + '" target="_blank" rel="noopener">WhatsApp-Kanal</a>' : "") +
        "</div></div>" +
        '<div class="panorama" id="panorama">' + panoramaSvg() + "</div>" +
        '<div class="hero-ground"><div class="wrap">' + (pills ? '<span class="hero-ground-label" id="skyLabel">' + esc(TEXTE.panoramaWest || "Abendlicht im Westen") + "</span>" + pills : "") + "</div></div>" +
        "</header>" +

        '<main id="main" class="wrap">' +
        '<section id="notice" class="notice" aria-label="Nächster Termin"></section>' +
        '<div id="aktuell" class="aktuell-list" aria-live="polite"></div>' +
        '<section id="lmInfo" class="lm-info hidden" aria-live="polite"><div><h2 id="lmTitle"></h2><p id="lmText"></p><p class="lm-meta" id="lmMeta"></p></div>' +
        '<button id="lmClose" class="close-x" type="button" aria-label="Info schließen">×</button></section>' +
        '<nav class="jumpnav" aria-label="Bereiche"><a href="#termine">Termine ' + JAHR + "</a>" +
        (WOCHE.length ? '<a href="#woche">Jede Woche</a>' : "") +
        (VEREINE.length ? '<a href="#vereine">Vereine &amp; Orte</a>' : "") +
        '<a href="#service">Gut zu wissen</a><a href="#mitmachen">Mitmachen</a></nav>' +

        '<section id="termine" class="section" aria-labelledby="termineH"><div class="section-head"><h2 id="termineH">Termine ' + JAHR + "</h2>" +
        "<p>Öffentliche Veranstaltungen, Dorfaktionen und Sitzungen.</p></div>" +
        '<div class="status" id="status"><div class="status-left"><span id="statusText"><span class="status-dot"></span>Termine werden geladen …</span>' +
        '<button id="reloadBtn" class="link-btn" type="button">Neu laden</button></div>' +
        '<button id="pastBtn" class="link-btn hidden" type="button"></button></div>' +
        '<div id="events"></div><div class="more-row hidden" id="moreRow"><button id="moreBtn" class="small-btn" type="button"></button></div></section>' +

        (WOCHE.length ? '<section id="woche" class="section" aria-labelledby="wocheH"><div class="section-head"><h2 id="wocheH">Jede Woche in ' + esc(ORT.name) + "</h2>" +
          "<p>Einfach vorbeikommen und reinschnuppern. Angebot antippen für Zeiten und Kontakt.</p></div>" +
          (TEXTE.wochenplanHinweis ? '<p class="section-note">' + esc(TEXTE.wochenplanHinweis) + "</p>" : "") +
          '<div class="chips" id="weekChips">' + filterChips + "</div>" +
          '<div class="week" id="week"></div><div class="week-open" id="weekOpen"></div><div id="weekDetail"></div></section>' : "") +

        (VEREINE.length ? '<section id="vereine" class="section" aria-labelledby="vereineH"><div class="section-head"><h2 id="vereineH">Vereine &amp; Orte</h2>' +
          "<p>Wer macht was im Dorf – und wen spreche ich an?</p></div>" +
          '<div class="dir"><ul class="dir-list" id="dirList"></ul><div id="dirDetail" class="detail dir-detail" aria-live="polite"></div></div></section>' : "") +

        '<section id="service" class="section" aria-labelledby="serviceH"><div class="section-head"><h2 id="serviceH">Gut zu wissen</h2>' +
        "<p>Wichtige Nummern und Anlaufstellen – auch für alle, die neu im Ort sind.</p></div><div class=\"service\" id=\"serviceList\"></div></section>" +

        '<section id="mitmachen" class="section" aria-labelledby="mitH"><div class="section-head"><h2 id="mitH">Mitmachen &amp; weitersagen</h2></div>' +
        '<div class="share"><div class="share-idea"><h3>Eine Idee für ' + esc(ORT.name) + "?</h3>" +
        "<p>Wünsche für Wege, Spielplatz oder Dorfleben, ein Hinweis oder sachliche Kritik: Schreib dem Ortsrat – auf Wunsch ohne Namen.</p>" +
        '<button id="ideaBtn2" class="btn btn-gold" type="button">Idee einreichen</button></div>' +
        '<div class="share-save"><div class="qr"><div id="qr"></div><div class="qr-url" id="qrUrl"></div></div><div><h3>Speichern &amp; aushängen</h3>' +
        "<p>QR-Code mit der Handykamera scannen, alle Termine in den Kalender laden oder den Aushang für den Schaukasten drucken.</p>" +
        '<div class="btns"><button id="icsAllBtn" class="small-btn" type="button">' + ICON.cal + "Alle Termine als .ics</button>" +
        '<button id="icsStarBtn" class="small-btn star-on hidden" type="button">' + ICON.starOn + '<span id="icsStarLabel"></span></button>' +
        '<button id="printBtn2" class="small-btn" type="button">Aushang drucken (A4)</button>' +
        '<button id="appBtn" class="small-btn" type="button">Als App aufs Handy</button></div></div></div></div></section>' +
        "</main>" +

        '<footer class="page-footer"><div class="wrap"><p>' + esc(TEXTE.herausgeber || "Ortsrat und Vereine") + " " + esc(ORT.name) + ". Angaben ohne Gewähr; diese Übersicht ersetzt keine offizielle Einladung.</p>" +
        '<p class="legal-links"><a href="#impressum" data-legal="impressum">Impressum</a><a href="#datenschutz" data-legal="datenschutz">Datenschutz</a>' +
        '<a href="#barrierefreiheit" data-legal="barrierefreiheit">Barrierefreiheit</a></p></div></footer>' +

        '<div id="legalModal" class="modal hidden" role="dialog" aria-modal="true" aria-labelledby="legalH"><div class="modal-card legal-card">' +
        '<div class="modal-head"><h3 id="legalH"></h3><button class="close-x" type="button" data-close aria-label="Schließen">×</button></div><div id="legalBody" class="legal-body"></div></div></div>' +

        '<div id="appModal" class="modal hidden" role="dialog" aria-modal="true" aria-labelledby="appH"><div class="modal-card">' +
        '<div class="modal-head"><h3 id="appH">Als App aufs Handy</h3><button class="close-x" type="button" data-close aria-label="Schließen">×</button></div>' +
        '<div class="steps"><strong>iPhone und iPad (Safari):</strong><ol><li>Unten auf das Teilen-Symbol tippen (Quadrat mit Pfeil).</li><li>„Zum Home-Bildschirm“ wählen und „Hinzufügen“ tippen.</li></ol>' +
        '<strong>Android (Chrome):</strong><ol><li>Oben rechts auf die drei Punkte tippen.</li><li>„Zum Startbildschirm hinzufügen“ oder „App installieren“ wählen.</li></ol>' +
        "Danach öffnet sich der Dorfkalender wie eine App – ohne App-Store und ohne Anmeldung. Zuletzt geladene Termine sind auch offline lesbar.</div></div></div>" +

        '<div id="ideaModal" class="modal hidden" role="dialog" aria-modal="true" aria-labelledby="ideaH"><div class="modal-card">' +
        '<div class="modal-head"><h3 id="ideaH">Idee an den Ortsrat</h3><button class="close-x" type="button" data-close aria-label="Schließen">×</button></div>' +
        '<p class="form-info" id="ideaInfo"></p><div id="ideaError" class="form-error hidden" role="alert"></div>' +
        '<form id="ideaForm"><div class="form-group"><label for="fCat">Thema</label><select id="fCat" class="field">' +
        ["Idee & Verbesserung", "Dorfleben & Vereine", "Verkehr, Wege & Sicherheit", "Kinder, Jugend & Familien", "Natur & Ortsbild", "Hinweis oder Kritik an den Ortsrat", "Sonstiges"].map(function (t) { return "<option>" + esc(t) + "</option>"; }).join("") +
        '</select></div><div class="form-group"><label for="fMsg">Deine Nachricht</label><textarea id="fMsg" class="field" rows="4" maxlength="2000" required></textarea></div>' +
        '<div class="form-group"><label for="fPlace">Ort im Dorf (freiwillig)</label><input id="fPlace" class="field" type="text" maxlength="120"/></div>' +
        '<div class="form-group"><label class="check"><input id="fReply" type="checkbox"/><span>Ich möchte eine Antwort</span></label></div>' +
        '<div class="form-group hidden" id="fContactWrap"><label for="fContact">Name und E-Mail oder Telefon</label><input id="fContact" class="field" type="text" maxlength="160" autocomplete="off"/></div>' +
        '<div class="honey" aria-hidden="true"><label>Nicht ausfüllen <input id="fHp" type="text" tabindex="-1" autocomplete="off"/></label></div>' +
        '<button id="fSubmit" class="btn btn-primary" type="submit" style="width:100%">Nachricht senden</button></form></div></div>' +

        '<div id="calModal" class="modal hidden" role="dialog" aria-modal="true" aria-labelledby="calH"><div class="modal-card">' +
        '<div class="modal-head"><h3 id="calH">Termine in den Kalender</h3><button class="close-x" type="button" data-close aria-label="Schließen">×</button></div>' +
        '<div class="tabs hidden" id="calTabs"></div><div class="steps" id="calSteps"></div>' +
        '<button id="calDownload" class="btn btn-primary" type="button" style="width:100%">' + ICON.cal + '<span id="calDownloadLabel">Alle Termine als .ics laden</span></button></div></div>' +

        '<div id="toast" class="toast" role="status" aria-live="polite"></div>' +
        '<div id="printSheet" aria-hidden="true"></div>'
      );
    }

    /* ---------- Termine laden ---------- */
    function sortEv(list) { return list.slice().sort(function (a, b) { return new Date(a.start) - new Date(b.start); }); }

    function classify(title, desc) {
      const c = (title + " " + (desc || "")).toLowerCase();
      if (/vorbesprechung|nicht öffentlich|intern\b|privat\b/.test(c)) return null;
      const rat = /ortsrat|stuhlkreis|ortsbegehung|sitzung/.test(c);
      return { kategorie: rat ? "ortsrat" : "dorf", kategorieLabel: rat ? "Ortsrat" : "Dorfleben" };
    }

    function fromFeed(list) {
      const out = [];
      (Array.isArray(list) ? list : []).forEach(function (it, i) {
        const titel = it && (it.title || it.titel) ? String(it.title || it.titel).trim() : "";
        const startV = it && it.start ? String(it.start) : "";
        if (!titel || !startV || isNaN(new Date(startV))) return;
        const desc = it.description || it.beschreibung || "";
        const c = classify(titel, desc);
        if (!c) return;
        out.push({
          id: String(it.id || "f" + i), titel: titel, start: startV, ende: it.end || it.ende || startV,
          ganztaegig: Boolean(it.isAllDay || it.ganztaegig), ort: String(it.location || it.ort || ORT.name),
          adresse: String(it.address || it.adresse || it.location || it.ort || ""),
          kategorie: c.kategorie, kategorieLabel: c.kategorieLabel, offen: true,
          kontakt: String(it.contact || it.kontakt || ""), hinweis: "", beschreibung: String(desc),
          status: /abgesagt|cancel/i.test(String(it.status || "")) || /^abgesagt[:\s]/i.test(titel) ? "abgesagt" : (/verschoben/i.test(String(it.status || "")) ? "verschoben" : ""),
          statusHinweis: String(it.statusHinweis || "")
        });
      });
      return sortEv(out);
    }

    function setStatus(state, text) {
      const st = $("status");
      st.classList.toggle("loading", state === "loading");
      st.classList.toggle("warning", state === "warning");
      $("statusText").innerHTML = '<span class="status-dot"></span>' + esc(text);
      $("reloadBtn").disabled = state === "loading";
      $("reloadBtn").classList.toggle("hidden", !LINKS.termineFeed);
    }

    async function loadEvents(force) {
      const feed = String(LINKS.termineFeed || "").trim();
      allEvents = sortEv(O.termine || []);
      if (!feed) { setStatus("ready", "Jahresplanung " + JAHR); renderAll(); return; }
      let cached = false;
      if (store.get(KEY + "feedUrl") === feed) {
        try {
          const c = JSON.parse(store.get(KEY + "feed") || "[]");
          if (c.length) { allEvents = c; cached = true; }
        } catch (_) {}
      }
      renderAll();
      setStatus("loading", "Termine werden aktualisiert …");
      try {
        const ctrl = new AbortController();
        const t = setTimeout(function () { ctrl.abort(); }, 12000);
        const res = await fetch(feed + (feed.indexOf("?") < 0 ? "?" : "&") + "t=" + Date.now(), { signal: ctrl.signal });
        clearTimeout(t);
        if (!res.ok) throw new Error("HTTP " + res.status);
        const data = await res.json();
        const evs = fromFeed(Array.isArray(data) ? data : data.events);
        const now = new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
        if (evs.length) {
          allEvents = evs;
          store.set(KEY + "feed", JSON.stringify(evs));
          store.set(KEY + "feedUrl", feed);
          setStatus("ready", "Aktuell, Stand " + now + " Uhr");
          if (force) toast("Termine aktualisiert.");
        } else {
          setStatus("warning", "Kalender noch leer – Jahresplanung wird gezeigt");
        }
      } catch (_) {
        setStatus("warning", cached ? "Gespeicherter Stand – Aktualisierung gerade nicht möglich" : "Jahresplanung – Aktualisierung gerade nicht möglich");
        if (force) toast("Aktualisieren hat nicht geklappt. Bitte später erneut versuchen.");
      }
      renderAll();
    }

    /* ---------- Merkliste ---------- */
    const getSet = function (k) { try { return new Set(JSON.parse(store.get(KEY + k) || "[]")); } catch (_) { return new Set(); } };
    const saveSet = function (k, s) { store.set(KEY + k, JSON.stringify(Array.from(s))); };
    const upcoming = function () { const t = today0(); return allEvents.filter(function (e) { return new Date(e.start) >= t; }); };

    /* ---------- ICS (Baustein kalender.js) ---------- */
    function ics(events) {
      return window.DorfKalender.ics(events, { name: "Dorfkalender " + ORT.name, site: SITE, uidDomain: KEY.replace(/_/g, "") + ".dorfkalender" });
    }
    function download(events, name) {
      const url = URL.createObjectURL(new Blob([ics(events)], { type: "text/calendar;charset=utf-8" }));
      const a = Object.assign(document.createElement("a"), { href: url, download: name });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }
    const slug = function (t) { return String(t).toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""); };

    /* ---------- Als Nächstes ---------- */
    function countdown(days) {
      if (days <= 0) return "Heute";
      if (days === 1) return "Morgen";
      if (days <= 14) return "In " + days + " Tagen";
      if (days <= 70) return "In " + Math.round(days / 7) + " Wochen";
      const m = Math.round(days / 30);
      return "In " + m + (m === 1 ? " Monat" : " Monaten");
    }
    function renderNotice() {
      const box = $("notice");
      const n = upcoming().filter(function (e) { return e.status !== "abgesagt"; })[0];
      if (!n) {
        box.innerHTML = '<div></div><div><p class="notice-label">Als Nächstes</p><p class="notice-title">' +
          (allEvents.length ? "Für " + JAHR + " stehen keine Termine mehr an." : "Noch keine Termine eingetragen.") + "</p></div><div></div>";
        return;
      }
      const d = new Date(n.start);
      const days = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - today0()) / 86400000);
      box.innerHTML =
        '<div class="notice-date" aria-hidden="true"><span class="d">' + d.getDate() + '.</span><span class="m">' + MON_SHORT[d.getMonth()] + "</span></div>" +
        '<div><p class="notice-label">Als Nächstes in ' + esc(ORT.name) + '</p><p class="notice-title">' + esc(n.titel) + "</p>" +
        '<p class="notice-meta">' + esc(fmtLongDate(d)) + ", " + esc(fmtTime(n)) + "<br/>" + esc(n.ort) +
        (n.adresse ? ' <a class="route" href="' + esc(routeUrl(n.adresse)) + '" target="_blank" rel="noopener">Route</a>' : "") + "</p>" +
        (n.status === "verschoben" ? '<p class="ev-status">' + esc(n.statusHinweis || "Dieser Termin wurde verschoben.") + "</p>" : "") + "</div>" +
        '<div class="notice-side"><span class="countdown">' + countdown(days) + "</span>" +
        '<button class="small-btn" type="button" id="noticeIcs">' + ICON.cal + "In meinen Kalender</button></div>";
      $("noticeIcs").onclick = function () { download([n], ORT.name + "_" + slug(n.titel) + ".ics"); toast("„" + n.titel + "“ zum Kalender hinzugefügt."); };
    }

    /* ---------- Terminliste ---------- */
    function renderEvents() {
      const box = $("events");
      const up = upcoming();
      const pastCount = allEvents.length - up.length;
      const list = showPast ? allEvents : up;
      const pastBtn = $("pastBtn");
      pastBtn.classList.toggle("hidden", pastCount === 0);
      pastBtn.textContent = showPast ? "Vergangene ausblenden" : "Vergangene Termine zeigen (" + pastCount + ")";

      const starBtn = $("icsStarBtn");
      const stars = getSet("stars");
      starBtn.classList.toggle("hidden", stars.size === 0);
      $("icsStarLabel").textContent = "Vorgemerkte Termine (" + stars.size + ")";

      if (!list.length) {
        box.innerHTML = '<p class="empty">' + (allEvents.length ? "Gerade stehen keine weiteren Termine an. Neue Termine erscheinen hier, sobald sie eingetragen sind." : "Noch keine Termine eingetragen.") + "</p>";
        $("moreRow").classList.add("hidden");
        return;
      }
      const LIMIT = 6;
      const hidden = !showAll && list.length > LIMIT;
      const visible = hidden ? list.slice(0, LIMIT) : list;
      const saved = getSet("saved");
      const t0 = today0();

      const groups = [];
      visible.forEach(function (e) {
        const d = new Date(e.start);
        const key = d.getFullYear() + "-" + d.getMonth();
        let g = groups[groups.length - 1];
        if (!g || g.key !== key) { g = { key: key, d: d, items: [] }; groups.push(g); }
        g.items.push(e);
      });

      box.innerHTML = groups.map(function (g) {
        return '<div class="month"><h3 class="month-name">' + MONTHS[g.d.getMonth()] + (g.d.getFullYear() !== JAHR ? "<small>" + g.d.getFullYear() + "</small>" : "") + "</h3><div>" +
          g.items.map(function (e) {
            const d = new Date(e.start);
            const star = stars.has(e.id);
            const open = expanded.has(e.id);
            const id = esc(e.id);
            const shareText = encodeURIComponent(e.titel + " – " + fmtLongDate(d) + ", " + fmtTime(e) + ", " + e.ort + (SITE ? ". Alle Termine: " + SITE : ""));
            const st = e.status === "abgesagt" ? '<span class="tag tag-cancel">Abgesagt</span>' : (e.status === "verschoben" ? '<span class="tag tag-moved">Verschoben</span>' : "");
            return '<article class="ev' + (d < t0 ? " past" : "") + (star ? " starred" : "") + (e.status === "abgesagt" ? " cancelled" : "") + '">' +
              '<div class="ev-date"><div class="wd">' + WD[d.getDay()] + '</div><div class="d">' + d.getDate() + "</div></div>" +
              "<div><h4 class=\"ev-title\">" + esc(e.titel) + "</h4>" +
              '<p class="ev-meta">' + esc(fmtTime(e)) + ", " + esc(e.ort) +
              (e.adresse ? ' <a class="route" href="' + esc(routeUrl(e.adresse)) + '" target="_blank" rel="noopener" aria-label="Route zu ' + esc(e.ort) + ' (OpenStreetMap)">Route</a>' : "") + "</p>" +
              '<div class="ev-tags">' + st + (e.offen && e.status !== "abgesagt" ? '<span class="tag tag-open">Offen für alle</span>' : "") + '<span class="tag">' + esc(e.kategorieLabel || "") + "</span></div>" +
              ((e.status && e.statusHinweis) ? '<p class="ev-status">' + esc(e.statusHinweis) + "</p>" : "") +
              (e.beschreibung ? '<p class="ev-desc">' + esc(e.beschreibung) + "</p>" : "") +
              (open ? '<div class="ev-extra">' + (e.adresse ? "<p><strong>Treffpunkt:</strong> " + esc(e.adresse) + "</p>" : "") +
                (e.hinweis ? "<p>" + esc(e.hinweis) + "</p>" : "") + (e.kontakt ? "<p><strong>Kontakt:</strong> " + esc(e.kontakt) + "</p>" : "") + "</div>" : "") +
              '<div class="ev-actions">' +
              ((e.adresse || e.hinweis || e.kontakt) ? '<button class="small-btn" type="button" data-more="' + id + '" aria-expanded="' + open + '">' + (open ? "Weniger" : "Mehr Infos") + "</button>" : "") +
              '<button class="small-btn' + (star ? " star-on" : "") + '" type="button" data-star="' + id + '" aria-pressed="' + star + '">' + (star ? ICON.starOn + "Vorgemerkt" : ICON.star + "Vormerken") + "</button>" +
              '<button class="small-btn' + (saved.has(e.id) ? " on" : "") + '" type="button" data-ics="' + id + '">' + ICON.cal + (saved.has(e.id) ? "Im Kalender" : "In Kalender") + "</button>" +
              '<a class="small-btn" href="https://wa.me/?text=' + shareText + '" target="_blank" rel="noopener" title="Per WhatsApp teilen">' + ICON.share + "Teilen</a>" +
              "</div></div></article>";
          }).join("") + "</div></div>";
      }).join("");

      const more = $("moreRow");
      if (list.length > LIMIT) {
        more.classList.remove("hidden");
        $("moreBtn").textContent = hidden ? "Alle " + list.length + " Termine zeigen" : "Weniger zeigen";
      } else more.classList.add("hidden");
    }

    function onEventsClick(ev) {
      const b = ev.target.closest("button[data-more],button[data-star],button[data-ics]");
      if (!b) return;
      const find = function (id) { return allEvents.find(function (x) { return x.id === id; }); };
      if (b.dataset.more) {
        if (expanded.has(b.dataset.more)) expanded.delete(b.dataset.more); else expanded.add(b.dataset.more);
      } else if (b.dataset.star) {
        const s = getSet("stars"); const e = find(b.dataset.star);
        if (s.has(b.dataset.star)) { s.delete(b.dataset.star); toast("Von der Merkliste genommen."); }
        else { s.add(b.dataset.star); toast("„" + (e ? e.titel : "Termin") + "“ vorgemerkt (nur auf diesem Gerät)."); }
        saveSet("stars", s);
      } else {
        const e = find(b.dataset.ics);
        if (!e) return;
        download([e], ORT.name + "_" + slug(e.titel) + ".ics");
        const s = getSet("saved"); s.add(e.id); saveSet("saved", s);
        toast("„" + e.titel + "“ zum Kalender hinzugefügt.");
      }
      renderEvents();
    }

    /* ---------- Wochenplan ---------- */
    function weekItems() {
      return WOCHE.filter(function (w) { return weekFilter === "all" || (w.tags || []).indexOf(weekFilter) !== -1; });
    }
    function slotHtml(w) {
      const tbd = !w.serienStart;
      return '<button class="slot' + (tbd ? " tbd" : "") + (weekActive === w.id ? " active" : "") + '" type="button" data-w="' + esc(w.id) + '" aria-expanded="' + (weekActive === w.id) + '">' +
        '<span class="slot-time">' + esc(w.offen ? "Termine folgen" : (tbd ? "Uhrzeit folgt" : w.zeit)) + "</span>" +
        '<span class="slot-title">' + esc(w.titel) + '</span><span class="slot-club">' + esc(w.verein) + "</span></button>";
    }
    function renderWeek() {
      if (!$("week")) return;
      const items = weekItems();
      const hasDay = function (n) { return WOCHE.some(function (w) { return (w.tage || []).indexOf(n) !== -1; }); };
      const days = [1, 2, 3, 4, 5].concat(hasDay(6) || hasDay(7) ? [6, 0] : []);
      $("week").style.setProperty("--cols", days.length);
      $("week").innerHTML = days.map(function (di) {
        const its = items.filter(function (w) { return (w.tage || []).indexOf(di === 0 ? 7 : di) !== -1; });
        return '<div class="day' + (its.length ? "" : " empty-day") + '"><div class="day-head">' + WD_LONG[di] + "</div>" +
          '<div class="slots">' + its.map(slotHtml).join("") + "</div></div>";
      }).join("");
      const open = items.filter(function (w) { return !(w.tage || []).length; });
      $("weekOpen").innerHTML = open.length ? '<span class="week-open-label">Ohne festen Tag:</span>' + open.map(slotHtml).join("") : "";

      const w = WOCHE.find(function (x) { return x.id === weekActive; });
      if (!w || items.indexOf(w) === -1) { $("weekDetail").innerHTML = ""; return; }
      $("weekDetail").innerHTML = '<div class="detail"><div class="detail-head"><div><h3>' + esc(w.titel) + '</h3><p class="detail-sub">' + esc(w.verein) + "</p></div>" +
        '<button class="close-x" type="button" data-wclose aria-label="Details schließen">×</button></div>' +
        (w.text ? '<p class="text">' + esc(w.text) + "</p>" : "") +
        "<dl><dt>Wann</dt><dd>" + esc(w.zeitLang || w.zeit || "Termine folgen") + "</dd><dt>Wo</dt><dd>" + esc(w.ort || "–") + (w.ort ? ' <a class="route" href="' + esc(routeUrl(w.adresse || (w.ort + ", " + ORT.name))) + '" target="_blank" rel="noopener">Route</a>' : "") + "</dd>" +
        (w.gruppen ? "<dt>Gruppen</dt><dd>" + esc(w.gruppen) + "</dd>" : "") +
        "<dt>Kontakt</dt><dd>" + esc(w.kontakt || "folgt") + "</dd></dl>" +
        (w.serienStart ? '<div class="detail-actions"><button class="small-btn" type="button" data-wics="' + esc(w.id) + '">' + ICON.cal + "Als Serientermin in meinen Kalender</button></div>" : "") +
        "</div>";
    }
    function onWeekClick(ev) {
      const s = ev.target.closest("[data-w]");
      if (s) { weekActive = weekActive === s.dataset.w ? null : s.dataset.w; renderWeek(); return; }
      if (ev.target.closest("[data-wclose]")) { weekActive = null; renderWeek(); return; }
      const ib = ev.target.closest("[data-wics]");
      if (ib) {
        const w = WOCHE.find(function (x) { return x.id === ib.dataset.wics; });
        download([{ id: w.id, titel: w.titel + " (" + w.verein + ")", start: w.serienStart, ende: w.serienEnde, ort: w.ort, rrule: w.rrule,
          beschreibung: (w.text || "") + "\nZeit: " + (w.zeitLang || w.zeit) + (w.gruppen ? "\n" + w.gruppen : "") + "\nKontakt: " + (w.kontakt || "folgt") + "\nÄnderungen vorbehalten." }],
          ORT.name + "_serie_" + slug(w.titel) + ".ics");
        toast("„" + w.titel + "“ als Serientermin hinzugefügt.");
      }
    }
    function setWeekFilter(f) {
      weekFilter = f || "all";
      document.querySelectorAll("#weekChips .chip").forEach(function (c) { c.classList.toggle("active", c.dataset.wf === weekFilter); });
      renderWeek();
    }

    /* ---------- Vereine & Orte ---------- */
    function renderDir() {
      if (!$("dirList")) return;
      $("dirList").innerHTML = VEREINE.map(function (v) {
        return '<li><button type="button" data-dir="' + esc(v.id) + '" aria-pressed="' + (v.id === dirActive) + '"><span class="n">' + esc(v.titel) + '</span><span class="s">' + esc(v.kurz) + "</span></button></li>";
      }).join("");
      const v = VEREINE.find(function (x) { return x.id === dirActive; }) || VEREINE[0];
      $("dirDetail").innerHTML = (v.rubrik ? '<p class="dir-rubrik">' + esc(v.rubrik) + "</p>" : "") + "<h3>" + esc(v.titel) + "</h3>" +
        (v.absaetze || []).map(function (p) { return '<p class="text">' + esc(p) + "</p>"; }).join("") +
        ((v.fakten || []).length ? "<dl>" + v.fakten.map(function (f) { return "<dt>" + esc(f.label) + "</dt><dd>" + esc(f.wert) + "</dd>"; }).join("") + "</dl>" : "") +
        '<div class="detail-actions">' + (v.wochenplanFilter && WOCHE.length ? '<button class="small-btn" type="button" data-jump="' + esc(v.wochenplanFilter) + '">' + esc(v.wochenplanLabel || "Im Wochenplan ansehen") + "</button>" : "") +
        (v.ideeButton ? '<button class="small-btn" type="button" data-idea>Idee an den Ortsrat</button>' : "") + "</div>";
    }

    /* ---------- Panorama & Wahrzeichen ---------- */
    function initPanorama() {
      const hero = $("hero");
      const label = $("skyLabel");
      const west = TEXTE.panoramaWest || "Abendlicht im Westen";
      const east = TEXTE.panoramaOst || "Morgensonne im Osten";
      const info = $("lmInfo");
      function reset() {
        lmActive = null; info.classList.add("hidden"); hero.classList.remove("sunrise");
        if (label) label.textContent = west;
        document.querySelectorAll("[data-lm]").forEach(function (e) { e.classList.remove("active", "is-selected"); });
      }
      function select(id) {
        const w = WZ.find(function (x) { return x.id === id; });
        if (!w) return;
        if (lmActive === id) { reset(); return; }
        lmActive = id;
        hero.classList.add("sunrise");
        if (label) label.textContent = east;
        $("lmTitle").textContent = w.titel; $("lmText").textContent = w.text || ""; $("lmMeta").textContent = w.meta || "";
        info.classList.remove("hidden");
        document.querySelectorAll(".lm-pill").forEach(function (p) { p.classList.toggle("active", p.dataset.lm === id); });
        document.querySelectorAll(".lm").forEach(function (g) { g.classList.toggle("is-selected", g.dataset.lm === id); });
      }
      // Sonnenaufgang, sobald die Maus über den ganzen Kopfbereich fährt
      // (nur echte Maus – Finger auf dem Handy lösen kein „Darüberfahren“ aus)
      let zeiger = "mouse";
      hero.addEventListener("pointerdown", function (e) { zeiger = e.pointerType; });
      hero.addEventListener("pointerenter", function (e) {
        zeiger = e.pointerType;
        if (e.pointerType !== "mouse") return;
        hero.classList.add("sunrise"); if (label && !lmActive) label.textContent = east;
      });
      hero.addEventListener("pointerleave", function (e) {
        if (e.pointerType !== "mouse" || lmActive) return;
        hero.classList.remove("sunrise"); if (label) label.textContent = west;
      });
      // Auf Handys (ohne Maus): Tippen auf das Panorama lässt die Sonne auf- bzw. untergehen
      $("panorama").addEventListener("click", function (e) {
        if (e.target.closest(".lm") || zeiger === "mouse") return;
        const an = !hero.classList.contains("sunrise");
        hero.classList.toggle("sunrise", an);
        if (label && !lmActive) label.textContent = an ? east : west;
      });
      document.querySelectorAll("[data-lm]").forEach(function (el) {
        el.addEventListener("click", function () { select(el.dataset.lm); });
        if (el.classList.contains("lm")) el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(el.dataset.lm); } });
      });
      $("lmClose").addEventListener("click", reset);
    }

    /* ---------- Kalender-Dialog ---------- */
    function renderCal(device) {
      const sub = SUB;
      const tabs = $("calTabs");
      $("calDownloadLabel").textContent = sub ? "Oder einmalig als Datei laden (.ics)" : "Alle Termine als .ics laden";
      if (!sub) {
        tabs.classList.add("hidden");
        $("calSteps").innerHTML = "<strong>So kommen die Termine in deinen Kalender:</strong><ol><li>Unten auf „Alle Termine als .ics laden“ tippen.</li>" +
          "<li>Die Datei öffnen und im Kalender bestätigen. Das klappt mit iPhone, Android, Outlook und Google Kalender.</li></ol>" +
          "Das ist ein einmaliger Import: Neue oder geänderte Termine kommen nicht automatisch nach. Einzelne Termine kannst du auch direkt beim Termin speichern.";
        return;
      }
      tabs.classList.remove("hidden");
      tabs.innerHTML = '<button class="tab' + (device === "apple" ? " active" : "") + '" data-dev="apple" type="button">iPhone / iPad</button>' +
        '<button class="tab' + (device === "google" ? " active" : "") + '" data-dev="google" type="button">Android / Google</button>';
      if (device === "apple") {
        $("calSteps").innerHTML = "<strong>Abo – neue und geänderte Termine kommen automatisch:</strong><ol><li>Auf „Abo öffnen“ tippen.</li><li>„Abonnieren“ bestätigen.</li></ol>" +
          '<a class="btn btn-primary" href="' + esc(sub.replace(/^https?:\/\//i, "webcal://")) + '">' + ICON.cal + "Abo öffnen</a>" +
          '<p class="steps-small">Auch für Outlook und den Mac-Kalender geeignet.</p>';
      } else {
        $("calSteps").innerHTML = "<strong>Abo – neue und geänderte Termine kommen automatisch:</strong><ol><li>Adresse kopieren.</li>" +
          "<li>Im Browser calendar.google.com öffnen (nicht in der App), bei „Weitere Kalender“ auf + und „Per URL“ wählen, Adresse einfügen.</li>" +
          "<li>Danach erscheint der Kalender auch in der Kalender-App.</li></ol>" +
          '<div class="copy-row"><input id="subUrl" readonly value="' + esc(sub) + '" aria-label="Kalender-Adresse"/><button class="small-btn" type="button" id="subCopy">Kopieren</button></div>';
      }
    }

    /* ---------- Ideen-Formular ---------- */
    function initIdea() {
      const modal = $("ideaModal");
      const endpoint = String(LINKS.formular || "").trim();
      const mail = (O.kontakt && O.kontakt.email) || "";
      const dienst = ((O.rechtliches || {}).formularDienst || {}).name;
      $("ideaInfo").innerHTML = (DEMO
        ? "Beispielseite: Nachrichten werden hier nicht verschickt."
        : "Du kannst ohne Namen schreiben. Kontaktdaten nur angeben, wenn du eine Antwort möchtest." +
          (endpoint ? " Die Nachricht geht über " + esc(dienst || "einen E-Mail-Dienst") + " an den Ortsrat." : (mail ? " Beim Senden öffnet sich dein E-Mail-Programm." : ""))) +
        ' <a href="#datenschutz" data-legal="datenschutz">Hinweise zum Datenschutz</a>';
      const open = function () { $("ideaError").classList.add("hidden"); openModal(modal); };
      ["ideaBtn", "ideaBtn2"].forEach(function (id) { $(id).addEventListener("click", open); });
      document.addEventListener("click", function (e) { if (e.target.closest("[data-idea]")) open(); });
      $("fReply").addEventListener("change", function () { $("fContactWrap").classList.toggle("hidden", !$("fReply").checked); });

      const mailto = function (p) {
        return "mailto:" + mail + "?subject=" + encodeURIComponent("Idee für " + ORT.name + ": " + p.thema) +
          "&body=" + encodeURIComponent("Thema: " + p.thema + "\nOrt: " + (p.ort || "–") + "\n\n" + p.text + (p.kontakt ? "\n\nKontakt: " + p.kontakt : ""));
      };

      $("ideaForm").addEventListener("submit", async function (e) {
        e.preventDefault();
        if ($("fHp").value) { closeModal(modal); return; }
        const p = { thema: $("fCat").value, text: $("fMsg").value.trim(), ort: $("fPlace").value.trim(), kontakt: $("fReply").checked ? $("fContact").value.trim() : "" };
        if (!p.text) return;
        const done = function (msg) { $("ideaForm").reset(); $("fContactWrap").classList.add("hidden"); closeModal(modal); toast(msg); };
        if (DEMO) { done("Beispielseite: Die Nachricht wurde nicht verschickt."); return; }
        if (!endpoint) {
          if (mail) { location.href = mailto(p); done("Dein E-Mail-Programm öffnet sich mit der Nachricht."); }
          return;
        }
        const btn = $("fSubmit");
        btn.disabled = true; btn.textContent = "Wird gesendet …";
        let ok = false;
        try {
          const ctrl = new AbortController();
          const t = setTimeout(function () { ctrl.abort(); }, 10000);
          const res = await fetch(endpoint, {
            method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, signal: ctrl.signal,
            body: JSON.stringify(/formsubmit\.co/i.test(endpoint)
              ? { _subject: "Idee für " + ORT.name + ": " + p.thema, _template: "table", _captcha: "false",
                  Thema: p.thema, Ort: p.ort || "–", Absender: p.kontakt || "anonym", Nachricht: p.text }
              : { ortschaft: ORT.name, thema: p.thema, nachricht: p.text, ort_im_dorf: p.ort, kontakt: p.kontakt })
          });
          clearTimeout(t);
          let data = null; try { data = await res.json(); } catch (_) {}
          ok = res.ok && (!data || data.success === true || data.success === "true");
        } catch (_) { ok = false; }
        btn.disabled = false; btn.textContent = "Nachricht senden";
        if (ok) done("Danke! Deine Nachricht ist beim Ortsrat angekommen.");
        else {
          $("ideaError").innerHTML = "Senden hat nicht geklappt. Deine Eingabe ist noch da." +
            (mail ? ' <a href="' + esc(mailto(p)) + '">Stattdessen per E-Mail an ' + esc(mail) + " schicken</a>." : "");
          $("ideaError").classList.remove("hidden");
        }
      });
    }

    /* ---------- A4-Aushang ---------- */
    function renderPrint() {
      const ev = upcoming().length ? upcoming() : allEvents;
      const evRows = ev.map(function (e) {
        const d = new Date(e.start);
        return '<tr><td class="when">' + WD[d.getDay()] + ", " + pad2(d.getDate()) + "." + pad2(d.getMonth() + 1) + ".<br/><small>" + esc(fmtTime(e)) +
          "</small></td><td><strong>" + (e.status === "abgesagt" ? "<s>" + esc(e.titel) + "</s> (abgesagt)" : esc(e.titel) + (e.status === "verschoben" ? " (verschoben)" : "")) +
          "</strong><br/><small>" + esc(e.ort) + "</small></td></tr>";
      }).join("");
      const wRows = WOCHE.map(function (w) {
        const tage = (w.tage || []).map(function (t) { return WD_LONG[t % 7]; }).join(", ");
        const when = w.offen ? "Termine folgen" : (w.tagLabel || tage || "–");
        const zeit = w.offen ? "" : (w.serienStart ? w.zeit : "Uhrzeit folgt");
        return '<tr><td class="when">' + esc(when) + "</td><td><strong>" + esc(w.titel) + "</strong><br/><small>" +
          esc([zeit, w.ort, w.verein].filter(Boolean).join(", ")) + "</small></td></tr>";
      }).join("");
      const qr = SITE ? window.DorfQR.svg(SITE, { size: 110 }) : "";
      $("printSheet").innerHTML =
        '<div class="ps-head">' + wappenHtml() + "<div><h1>Dorfkalender " + esc(ORT.name) + " " + JAHR + "</h1><p>" +
        esc([TEXTE.herausgeber || "Ortsrat und Vereine", ORT.gemeinde].filter(Boolean).join(", ")) + "</p></div></div>" +
        '<div class="ps-cols"><section><h2>Termine ' + JAHR + "</h2><table>" + evRows + "</table></section>" +
        (WOCHE.length ? "<section><h2>Jede Woche</h2><table>" + wRows + "</table></section>" : "") + "</div>" +
        '<div class="ps-foot">' + qr + "<div><p><strong>Immer aktuell und zum Speichern im Handy-Kalender:</strong></p>" +
        (SITE ? '<p class="ps-url">' + esc(SITE.replace(/^https?:\/\//, "").replace(/\/$/, "")) + "</p>" : "") +
        ((O.kontakt && O.kontakt.email) ? "<p>Ideen und Fragen an den Ortsrat: " + esc(O.kontakt.email) + "</p>" : "") +
        (SUB ? "<p>Kalender-Abo: Seite aufrufen und „Termine in meinen Kalender“ wählen.</p>" : "") +
        '<p class="ps-note">Angaben ohne Gewähr.' + (DEMO ? " Beispielaushang – alle Inhalte sind erfunden." : "") + "</p></div></div>";
    }

    /* ---------- Aktuelles (Hinweise mit Ablaufdatum) ---------- */
    function renderAktuell() {
      const t0 = today0();
      const list = (O.aktuelles || []).filter(function (a) {
        const ab = a.ab ? new Date(a.ab + "T00:00:00") : null;
        const bis = a.bis ? new Date(a.bis + "T23:59:59") : null;
        return a.text && (!ab || ab <= new Date()) && (!bis || bis >= t0);
      });
      $("aktuell").innerHTML = list.map(function (a) {
        const bis = a.bis ? new Date(a.bis + "T12:00:00") : null;
        return '<div class="aktuell aktuell-' + (a.art === "warnung" ? "warn" : "info") + '" role="' + (a.art === "warnung" ? "alert" : "note") + '">' +
          '<p><strong>' + esc(a.titel || (a.art === "warnung" ? "Wichtig" : "Hinweis")) + "</strong> " + esc(a.text) +
          (a.link ? ' <a href="' + esc(a.link) + '">' + esc(a.linkText || "Mehr erfahren") + "</a>" : "") + "</p>" +
          (bis ? '<p class="aktuell-bis">gilt bis ' + bis.toLocaleDateString("de-DE", { day: "numeric", month: "long" }) + "</p>" : "") + "</div>";
      }).join("");
    }

    /* ---------- Gut zu wissen ---------- */
    function renderService() {
      const NOTRUF = [
        { gruppe: "Im Notfall", label: "Feuerwehr und Rettungsdienst", wert: "112" },
        { gruppe: "Im Notfall", label: "Polizei", wert: "110" },
        { gruppe: "Im Notfall", label: "Ärztlicher Bereitschaftsdienst", wert: "116 117", hinweis: "Wenn die Hausarztpraxis geschlossen ist" },
        { gruppe: "Im Notfall", label: "Sperr-Notruf für Karten und Online-Banking", wert: "116 116" }
      ];
      const all = NOTRUF.concat(O.service || []);
      const groups = [];
      all.forEach(function (x) {
        let g = groups.find(function (y) { return y.name === (x.gruppe || "Im Ort"); });
        if (!g) { g = { name: x.gruppe || "Im Ort", items: [] }; groups.push(g); }
        g.items.push(x);
      });
      $("serviceList").innerHTML = groups.map(function (g) {
        return '<div class="service-group"><h3>' + esc(g.name) + "</h3><dl>" + g.items.map(function (x) {
          let v = esc(x.wert || "");
          if (/^[+\d][\d\s\/-]{2,}$/.test(x.wert || "")) v = '<a href="tel:' + esc(String(x.wert).replace(/[^\d+]/g, "")) + '">' + esc(x.wert) + "</a>";
          else if (/^[^@\s]+@[^@\s]+$/.test(x.wert || "")) v = '<a href="mailto:' + esc(x.wert) + '">' + esc(x.wert) + "</a>";
          if (x.link) v += (v ? " " : "") + '<a href="' + esc(x.link) + '" target="_blank" rel="noopener">' + esc(x.linkText || "Webseite") + "</a>";
          return "<dt>" + esc(x.label) + (x.hinweis ? "<small>" + esc(x.hinweis) + "</small>" : "") + "</dt><dd>" + v + "</dd>";
        }).join("") + "</dl></div>";
      }).join("");
    }

    /* ---------- Impressum, Datenschutz, Barrierefreiheit ---------- */
    function openLegal(key, fromHash) {
      const seite = window.DorfRecht && window.DorfRecht.seiten[key];
      if (!seite) return false;
      const extern = LINKS[key];
      if (extern) { location.href = extern; return true; }
      $("legalH").textContent = seite.titel;
      $("legalBody").innerHTML = seite.html(O);
      document.querySelectorAll(".modal:not(.hidden)").forEach(function (m) { if (m.id !== "legalModal") m.classList.add("hidden"); });
      openModal($("legalModal"));
      if (!fromHash && location.hash !== "#" + key) history.replaceState(null, "", "#" + key);
      return true;
    }

    function renderAll() { renderNotice(); renderEvents(); renderPrint(); }

    /* ---------- Start ---------- */
    const app = $("app");
    if (MODE === "icon") {
      document.documentElement.classList.add("icon-mode");
      app.innerHTML = '<div class="icon-tile">' + wappenHtml() + "</div>";
      return;
    }
    app.innerHTML = skeleton();
    if (MODE === "og") document.documentElement.classList.add("og-mode");

    if (SITE) {
      $("qr").innerHTML = window.DorfQR.svg(SITE, { size: 132 });
      $("qrUrl").textContent = SITE.replace(/^https?:\/\//, "").replace(/\/$/, "");
    } else {
      $("qr").parentNode.classList.add("hidden");
    }

    document.addEventListener("click", function (e) {
      const l = e.target.closest("[data-legal]");
      if (l && openLegal(l.dataset.legal)) e.preventDefault();
    });
    const fromHash = function () { const k = location.hash.slice(1); if (window.DorfRecht && window.DorfRecht.seiten[k]) openLegal(k, true); };
    window.addEventListener("hashchange", fromHash);

    const fontBtn = $("fontBtn");
    const setFont = function (on) {
      document.documentElement.classList.toggle("large-text", on);
      fontBtn.setAttribute("aria-pressed", String(on));
      fontBtn.textContent = on ? "A− Normale Schrift" : "A+ Große Schrift";
    };
    setFont(store.get("dorf_large_text") === "1");
    fontBtn.addEventListener("click", function () {
      const on = !document.documentElement.classList.contains("large-text");
      setFont(on); store.set("dorf_large_text", on ? "1" : "0");
    });

    $("copyLinkBtn").addEventListener("click", function () {
      copyText(SITE || location.href);
      toast("Link kopiert.");
    });

    initPanorama();
    initIdea();
    renderWeek();
    renderDir();
    renderAktuell();
    renderService();

    /* App aufs Handy (Web-App, ohne App-Store) */
    let installEvt = null;
    window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); installEvt = e; });
    $("appBtn").addEventListener("click", function () {
      if (installEvt) { installEvt.prompt(); installEvt = null; return; }
      openModal($("appModal"));
    });
    if (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) $("appBtn").classList.add("hidden");
    if (window.DORF_SW && "serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
      navigator.serviceWorker.register(window.DORF_SW).catch(function () {});
    }

    $("events").addEventListener("click", onEventsClick);
    $("moreBtn").addEventListener("click", function () { showAll = !showAll; renderEvents(); });
    $("pastBtn").addEventListener("click", function () { showPast = !showPast; renderEvents(); });
    $("reloadBtn").addEventListener("click", function () { store.del(KEY + "feed"); store.del(KEY + "feedUrl"); loadEvents(true); });

    if ($("week")) {
      $("woche").addEventListener("click", onWeekClick);
      document.querySelectorAll("#weekChips .chip").forEach(function (c) { c.addEventListener("click", function () { setWeekFilter(c.dataset.wf); }); });
    }
    if ($("dirList")) {
      $("vereine").addEventListener("click", function (e) {
        const b = e.target.closest("[data-dir]");
        if (b) { dirActive = b.dataset.dir; renderDir(); return; }
        const j = e.target.closest("[data-jump]");
        if (j) { setWeekFilter(j.dataset.jump); $("woche").scrollIntoView({ behavior: "smooth" }); }
      });
    }

    const calModal = $("calModal");
    let dev = "apple";
    $("calBtn").addEventListener("click", function () { dev = "apple"; renderCal(dev); openModal(calModal); });
    calModal.addEventListener("click", function (e) {
      const t = e.target.closest("[data-dev]");
      if (t) { dev = t.dataset.dev; renderCal(dev); }
      if (e.target.closest("#subCopy")) { copyText($("subUrl").value); toast("Adresse kopiert."); }
    });
    $("calDownload").addEventListener("click", function () {
      download(allEvents, "Dorfkalender_" + slug(ORT.name) + "_" + JAHR + ".ics");
      closeModal(calModal);
      toast("Alle Termine zum Kalender hinzugefügt.");
    });
    $("icsAllBtn").addEventListener("click", function () { download(allEvents, "Dorfkalender_" + slug(ORT.name) + "_" + JAHR + ".ics"); toast("Alle Termine zum Kalender hinzugefügt."); });
    $("icsStarBtn").addEventListener("click", function () {
      const s = getSet("stars");
      const sel = allEvents.filter(function (e) { return s.has(e.id); });
      if (sel.length) { download(sel, "Merkliste_" + slug(ORT.name) + ".ics"); toast(sel.length + " vorgemerkte Termine hinzugefügt."); }
    });

    document.querySelectorAll(".modal").forEach(function (m) {
      m.addEventListener("click", function (e) { if (e.target === m || e.target.closest("[data-close]")) closeModal(m); });
    });
    const origClose = closeModal;
    closeModal = function (m) {
      origClose(m);
      if (m && m.id === "legalModal" && /^#(impressum|datenschutz|barrierefreiheit)$/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search);
    };
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") document.querySelectorAll(".modal:not(.hidden)").forEach(closeModal);
    });

    const doPrint = function () { renderPrint(); window.print(); };
    $("printBtn").addEventListener("click", doPrint);
    $("printBtn2").addEventListener("click", doPrint);
    window.addEventListener("beforeprint", renderPrint);

    loadEvents(false);
    fromHash();
  }

  /* -----------------------------------------------------------------------
     5. LADEN DER ORTSDATEN
     ----------------------------------------------------------------------- */
  function boot() {
    // Vorschau aus dem Editor (noch nicht gespeicherte Daten)
    if (new URLSearchParams(location.search).get("vorschau") === "1") {
      const ordner = location.pathname.replace(/\/(index\.html)?$/, "").split("/").pop();
      let entwurf = null;
      try { entwurf = localStorage.getItem("dorf_vorschau_" + ordner); } catch (_) {}
      if (entwurf) {
        const daten = JSON.parse(entwurf);
        daten.texte = daten.texte || {};
        daten.demo = true;
        daten.texte.demoHinweis = "Vorschau aus dem Editor – diese Änderungen sind noch nicht gespeichert.";
        start(daten);
        return;
      }
    }
    const src = window.ORT_DATEN || "ort.json";
    if (typeof src === "object") { start(src); return; }
    fetch(src, { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(start)
      .catch(function (err) {
        document.getElementById("app").innerHTML = '<div class="boot-error"><strong>Die Ortsdaten konnten nicht geladen werden.</strong><br/>' +
          "Bitte die Seite neu laden. Wird die Seite direkt als Datei geöffnet, muss sie über einen Webserver (z. B. GitHub Pages) laufen." +
          '<br/><small>' + esc(err.message) + "</small></div>";
      });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
