/* =========================================================================
   Dorfkalender-Editor: ort.json bearbeiten ohne Code.
   Speichern: als Datei herunterladen oder direkt über die GitHub-API.
   Entwürfe bleiben im Browser erhalten, bis gespeichert wurde.
   ========================================================================= */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const pad2 = (n) => String(n).padStart(2, "0");
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (_) {} },
    del(k) { try { localStorage.removeItem(k); } catch (_) {} }
  };
  const sess = {
    get(k) { try { return sessionStorage.getItem(k); } catch (_) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (_) {} },
    del(k) { try { sessionStorage.removeItem(k); } catch (_) {} }
  };
  let toastT = null;
  function toast(m) { const t = $("toast"); t.textContent = m; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 3500); }

  const TAGE = [[1, "Mo"], [2, "Di"], [3, "Mi"], [4, "Do"], [5, "Fr"], [6, "Sa"], [7, "So"]];
  const BYDAY = { 1: "MO", 2: "TU", 3: "WE", 4: "TH", 5: "FR", 6: "SA", 7: "SU" };
  const TAG_LANG = { 1: "Montags", 2: "Dienstags", 3: "Mittwochs", 4: "Donnerstags", 5: "Freitags", 6: "Samstags", 7: "Sonntags" };

  let CFG = { orte: [], github: {} };
  let slug = "";
  let data = null;
  let original = "";
  let tab = "termine";

  /* ---------- Hilfen für Datum/Zeit ---------- */
  const datumTeil = (iso) => (iso || "").slice(0, 10);
  const zeitTeil = (iso) => (iso || "").length > 10 ? iso.slice(11, 16) : "";
  const zusammen = (d, t) => d ? d + "T" + (t || "00:00") + ":00" : "";
  const anzeigeDatum = (iso) => { const d = datumTeil(iso); return d ? d.slice(8, 10) + "." + d.slice(5, 7) + "." + d.slice(0, 4) : "ohne Datum"; };

  /* ---------- Felder je Bereich ---------- */
  const F = {
    text: (k, l, extra) => Object.assign({ k, l, t: "text" }, extra || {}),
    area: (k, l, extra) => Object.assign({ k, l, t: "textarea", wide: true }, extra || {}),
    date: (k, l, extra) => Object.assign({ k, l, t: "date" }, extra || {}),
    sel: (k, l, o, extra) => Object.assign({ k, l, t: "select", o }, extra || {}),
    check: (k, l, extra) => Object.assign({ k, l, t: "check" }, extra || {})
  };

  const BEREICHE = {
    termine: {
      titel: "Termine", liste: "termine", neu: () => ({ id: "t-" + Date.now().toString(36), titel: "", start: "", ort: "", adresse: "", kategorie: "dorf", kategorieLabel: "Dorfleben", offen: true, kontakt: "", hinweis: "", beschreibung: "" }),
      hilfe: "Öffentliche Jahrestermine. Bei einer Absage den Termin nicht löschen, sondern „abgesagt“ wählen – so sehen alle, dass er ausfällt, auch im Kalender-Abo.",
      sortieren: (a, b) => String(a.start).localeCompare(String(b.start)),
      zusammenfassung: (e) => ({ datum: anzeigeDatum(e.start), titel: e.titel || "(ohne Titel)", flag: e.status }),
      felder: [
        F.text("titel", "Titel", { req: true, wide: true }),
        { k: "datum", l: "Datum", t: "date", req: true, get: (e) => datumTeil(e.start), set: (e, v) => { e.start = zusammen(v, zeitTeil(e.start)); if (e.ende) e.ende = zusammen(v, zeitTeil(e.ende)); } },
        { k: "von", l: "Beginn", t: "time", get: (e) => zeitTeil(e.start), set: (e, v) => { e.start = zusammen(datumTeil(e.start), v); } },
        { k: "bis", l: "Ende", t: "time", hint: "optional", get: (e) => zeitTeil(e.ende), set: (e, v) => { if (v && datumTeil(e.start)) e.ende = zusammen(datumTeil(e.start), v); else delete e.ende; } },
        F.check("ganztaegig", "Ganztägig"),
        F.text("ort", "Ort (kurz)", { hint: "z. B. DGH" }),
        F.text("adresse", "Adresse", { hint: "für Route und Kalender" }),
        F.sel("kategorie", "Art", [["dorf", "Dorfleben"], ["ortsrat", "Ortsrat"]]),
        F.text("kategorieLabel", "Kategorie-Name", { hint: "z. B. Feste, Kultur" }),
        F.check("offen", "Offen für alle"),
        F.sel("status", "Status", [["", "findet statt"], ["verschoben", "verschoben"], ["abgesagt", "abgesagt"]]),
        F.text("statusHinweis", "Hinweis zum Status", { wide: true, hint: "z. B. Grund der Absage oder neuer Termin" }),
        F.area("beschreibung", "Beschreibung"),
        F.text("hinweis", "Zusatzinfo", { wide: true }),
        F.text("kontakt", "Kontakt")
      ]
    },
    aktuelles: {
      titel: "Aktuelles", liste: "aktuelles", neu: () => ({ art: "info", titel: "", text: "", bis: "" }),
      hilfe: "Kurze Hinweise oben auf der Seite, z. B. Sperrungen oder Absagen. Mit „Anzeigen bis“ verschwinden sie automatisch.",
      sortieren: null,
      zusammenfassung: (a) => ({ datum: a.bis ? "bis " + anzeigeDatum(a.bis).slice(0, 6) : "ohne Ende", titel: (a.titel ? a.titel + " " : "") + (a.text || "(leer)"), flag: a.art === "warnung" ? "wichtig" : "" }),
      felder: [
        F.sel("art", "Art", [["info", "Hinweis (blau)"], ["warnung", "Wichtig (rot)"]]),
        F.text("titel", "Überschrift", { hint: "z. B. „Sperrung:“" }),
        F.area("text", "Text", { req: true }),
        F.date("ab", "Anzeigen ab"),
        F.date("bis", "Anzeigen bis"),
        F.text("link", "Link (optional)"),
        F.text("linkText", "Linktext")
      ]
    },
    wochenplan: {
      titel: "Jede Woche", liste: "wochenplan", neu: () => ({ id: "w-" + Date.now().toString(36), tage: [], titel: "", verein: "", ort: "", tags: [], text: "", kontakt: "" }),
      hilfe: "Regelmäßige Angebote. Sobald Tag und Uhrzeit eingetragen sind, gibt es automatisch einen Serientermin für den Kalender. Ohne Uhrzeit steht dort „Uhrzeit folgt“.",
      sortieren: (a, b) => ((a.tage || [9])[0] - (b.tage || [9])[0]) || String(a.serienStart || "").slice(11).localeCompare(String(b.serienStart || "").slice(11)),
      zusammenfassung: (w) => ({ datum: (w.tage || []).map((t) => TAGE[t - 1][1]).join(", ") || "ohne Tag", titel: w.titel || "(ohne Titel)", flag: w.offen ? "Termine folgen" : (w.serienStart ? "" : "Uhrzeit folgt") }),
      felder: [
        F.text("titel", "Angebot", { req: true }),
        F.text("verein", "Verein / Gruppe"),
        { k: "tage", l: "Wochentag", t: "days", wide: true },
        { k: "von", l: "Uhrzeit von", t: "time", get: (w) => zeitTeil(w.serienStart), set: (w, v) => { w._von = v; serieAktualisieren(w); } },
        { k: "bisZeit", l: "bis", t: "time", get: (w) => zeitTeil(w.serienEnde), set: (w, v) => { w._bis = v; serieAktualisieren(w); } },
        { k: "zweiwoechig", l: "14-täglich", t: "check", get: (w) => /INTERVAL=2/.test(w.rrule || ""), set: (w, v) => { w._zwei = v; serieAktualisieren(w); } },
        { k: "ab", l: "gilt ab", t: "date", get: (w) => datumTeil(w.serienStart), set: (w, v) => { w._ab = v; serieAktualisieren(w); } },
        F.text("ort", "Ort"),
        F.text("gruppen", "Altersgruppen"),
        { k: "tags", l: "Filter", t: "text", hint: "z. B. sport, kids", get: (w) => (w.tags || []).join(", "), set: (w, v) => { w.tags = v.split(",").map((x) => x.trim()).filter(Boolean); } },
        F.check("offen", "Tag und Zeit stehen noch nicht fest"),
        F.area("text", "Beschreibung"),
        F.text("kontakt", "Kontakt", { wide: true })
      ]
    },
    service: {
      titel: "Gut zu wissen", liste: "service", neu: () => ({ gruppe: "Im Ort", label: "", wert: "" }),
      hilfe: "Wichtige Nummern und Anlaufstellen. Notrufnummern (112, 110, 116 117, 116 116) stehen automatisch dabei.",
      sortieren: null,
      zusammenfassung: (x) => ({ datum: x.gruppe || "", titel: x.label || "(ohne Bezeichnung)" }),
      felder: [F.text("gruppe", "Gruppe", { hint: "z. B. Stadt, Im Ort" }), F.text("label", "Bezeichnung", { req: true }), F.text("wert", "Telefon oder E-Mail"),
        F.text("hinweis", "Kurzer Hinweis"), F.text("link", "Webadresse"), F.text("linkText", "Linktext")]
    }
  };

  // Wochenplan: Serientermin aus Tag + Uhrzeit ableiten
  function serieAktualisieren(w) {
    const tag = (w.tage || [])[0];
    const von = w._von !== undefined ? w._von : zeitTeil(w.serienStart);
    const bis = w._bis !== undefined ? w._bis : zeitTeil(w.serienEnde);
    const zwei = w._zwei !== undefined ? w._zwei : /INTERVAL=2/.test(w.rrule || "");
    const jahr = (data.ort && data.ort.jahr) || new Date().getFullYear();
    let ab = w._ab !== undefined ? w._ab : datumTeil(w.serienStart);
    if (!tag || !von || w.offen) { delete w.serienStart; delete w.serienEnde; delete w.rrule; return; }
    // erstes passendes Datum ab „gilt ab“ (oder 1. Januar)
    const d = new Date((ab || jahr + "-01-01") + "T12:00:00");
    while (((d.getDay() + 6) % 7) + 1 !== tag) d.setDate(d.getDate() + 1);
    ab = d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
    w.serienStart = ab + "T" + von + ":00";
    w.serienEnde = ab + "T" + (bis || von) + ":00";
    w.rrule = "FREQ=WEEKLY;" + (zwei ? "INTERVAL=2;" : "") + "BYDAY=" + (w.tage || []).map((t) => BYDAY[t]).join(",");
    w.zeit = bis ? von + "–" + bis : von;
    w.zeitLang = (zwei ? "Jeden 2. " + TAG_LANG[tag].replace(/s$/, "") : (w.tage || []).map((t) => TAG_LANG[t]).join(" und ")) + " " + (bis ? von + "–" + bis + " Uhr" : "ab " + von + " Uhr");
  }

  /* ---------- Tabs ---------- */
  const TABS = [["termine", "Termine"], ["aktuelles", "Aktuelles"], ["wochenplan", "Jede Woche"], ["service", "Gut zu wissen"], ["grunddaten", "Grunddaten"], ["rechtliches", "Impressum & Datenschutz"], ["json", "Alle Daten"]];
  function renderTabs() {
    $("tabs").innerHTML = TABS.map(([k, l]) => '<button class="ed-tab" role="tab" type="button" data-tab="' + k + '" aria-selected="' + (k === tab) + '">' + l + "</button>").join("");
  }

  /* ---------- Listen-Bereiche ---------- */
  function feldHtml(f, item, idx) {
    const val = f.get ? f.get(item) : item[f.k];
    const id = "f_" + idx + "_" + f.k;
    const attr = 'id="' + id + '" data-i="' + idx + '" data-k="' + f.k + '"';
    let input;
    if (f.t === "textarea") input = '<textarea class="field" ' + attr + ">" + esc(val) + "</textarea>";
    else if (f.t === "select") input = '<select class="field" ' + attr + ">" + f.o.map(([v, l]) => '<option value="' + esc(v) + '"' + ((val || "") === v ? " selected" : "") + ">" + esc(l) + "</option>").join("") + "</select>";
    else if (f.t === "check") return '<div><label class="check"><input type="checkbox" ' + attr + (val ? " checked" : "") + "/><span>" + esc(f.l) + "</span></label></div>";
    else if (f.t === "days") {
      return '<div class="wide"><label>' + esc(f.l) + '</label><div class="ed-days">' + TAGE.map(([n, l]) =>
        '<label><input type="checkbox" data-i="' + idx + '" data-k="tage" data-day="' + n + '"' + ((item.tage || []).includes(n) ? " checked" : "") + "/>" + l + "</label>").join("") + "</div></div>";
    } else input = '<input class="field" type="' + (f.t || "text") + '" ' + attr + ' value="' + esc(val || "") + '"/>';
    return '<div class="' + (f.wide ? "wide" : "") + '"><label for="' + id + '">' + esc(f.l) + (f.req ? " *" : "") + (f.hint ? ' <span class="hint">' + esc(f.hint) + "</span>" : "") + "</label>" + input + "</div>";
  }

  function renderListe(key, offen) {
    const B = BEREICHE[key];
    const list = data[B.liste] = data[B.liste] || [];
    const html = list.map((item, i) => {
      const s = B.zusammenfassung(item);
      return '<details class="ed-item"' + (offen === i ? " open" : "") + ' data-item="' + i + '"><summary><span class="ed-sum-date">' + esc(s.datum) + '</span><span class="ed-sum-title">' + esc(s.titel) + "</span>" +
        (s.flag ? '<span class="ed-sum-flag ' + esc(s.flag) + '">' + esc(s.flag) + "</span>" : "") + "</summary>" +
        '<div class="ed-grid">' + B.felder.map((f) => feldHtml(f, item, i)).join("") + "</div>" +
        '<div class="ed-item-actions"><button class="small-btn" type="button" data-dup="' + i + '">Kopieren</button>' +
        '<button class="small-btn ed-danger" type="button" data-del="' + i + '">Löschen</button></div></details>';
    }).join("");
    $("panel").innerHTML = '<p class="ed-help">' + esc(B.hilfe) + "</p>" + (html || '<p class="ed-help">Noch keine Einträge.</p>') +
      '<button class="btn btn-primary ed-add" type="button" data-add="' + key + '">+ Neu</button>';
  }

  /* ---------- Formular-Bereiche ---------- */
  function pfad(obj, p, v) {
    const teile = p.split(".");
    let o = obj;
    for (let i = 0; i < teile.length - 1; i++) { o[teile[i]] = o[teile[i]] || {}; o = o[teile[i]]; }
    if (arguments.length === 3) o[teile[teile.length - 1]] = v;
    return o[teile[teile.length - 1]];
  }
  function formHtml(felder) {
    return '<div class="ed-item" style="padding:0"><div class="ed-grid">' + felder.map((f) => {
      const v = pfad(data, f.p);
      const id = "g_" + f.p.replace(/\./g, "_");
      const attr = 'id="' + id + '" data-p="' + f.p + '"';
      if (f.t === "check") return '<div><label class="check"><input type="checkbox" ' + attr + (v ? " checked" : "") + "/><span>" + esc(f.l) + "</span></label></div>";
      const lab = '<label for="' + id + '">' + esc(f.l) + (f.hint ? ' <span class="hint">' + esc(f.hint) + "</span>" : "") + "</label>";
      if (f.t === "select") return '<div>' + lab + '<select class="field" ' + attr + ">" + f.o.map(([a, b]) => '<option value="' + a + '"' + (v === a ? " selected" : "") + ">" + b + "</option>").join("") + "</select></div>";
      if (f.t === "textarea") return '<div class="wide">' + lab + '<textarea class="field" ' + attr + ">" + esc(v) + "</textarea></div>";
      return '<div class="' + (f.wide ? "wide" : "") + '">' + lab + '<input class="field" type="' + (f.t || "text") + '" ' + attr + ' value="' + esc(v == null ? "" : v) + '"/></div>';
    }).join("") + "</div></div>";
  }
  const GRUND = [
    { p: "ort.name", l: "Ortsname" }, { p: "ort.bezeichnung", l: "Bezeichnung", hint: "z. B. Ortschaft" }, { p: "ort.gemeinde", l: "Gemeinde", hint: "z. B. Stadt Gehrden" },
    { p: "ort.jahr", l: "Jahr", t: "number" }, { p: "texte.untertitel", l: "Untertitel", t: "textarea" },
    { p: "design.palette", l: "Farbe", t: "select", o: [["kuestenblau", "Küstenblau"], ["waldgruen", "Waldgrün"], ["weinrot", "Weinrot"], ["heideviolett", "Heideviolett"]] },
    { p: "design.landschaft", l: "Landschaft", t: "select", o: [["hoehenzuege", "Höhenzüge"], ["flachland", "Flachland"], ["kueste", "Küste"]] },
    { p: "kontakt.email", l: "E-Mail des Ortsrats" }, { p: "texte.wochenplanHinweis", l: "Hinweis über dem Wochenplan", wide: true },
    { p: "links.termineFeed", l: "Live-Termine (Google Apps Script)", wide: true, hint: "leer = nur Termine aus diesem Editor" },
    { p: "links.formular", l: "Formular-Dienst (Adresse)", wide: true, hint: "leer = Ideen werden per E-Mail-Programm verschickt" },
    { p: "links.whatsapp", l: "WhatsApp-Kanal (Link)", wide: true },
    { p: "demo", l: "Beispielseite (Inhalte sind erfunden)", t: "check" }
  ];
  const RECHT = [
    { p: "rechtliches.verantwortlich.name", l: "Betreiber (Name)", hint: "z. B. Ortsrat Redderse" }, { p: "rechtliches.verantwortlich.vertreten", l: "Vertreten durch" },
    { p: "rechtliches.verantwortlich.anschrift", l: "Anschrift", t: "textarea" },
    { p: "rechtliches.verantwortlich.email", l: "E-Mail" }, { p: "rechtliches.verantwortlich.telefon", l: "Telefon (optional)" },
    { p: "rechtliches.formularDienst.name", l: "Formular-Dienst (Name)" }, { p: "rechtliches.formularDienst.anbieter", l: "Anbieter / Sitz" },
    { p: "rechtliches.formularDienst.land", l: "Land der Verarbeitung", hint: "z. B. DE, EU, USA" },
    { p: "rechtliches.aufsicht.name", l: "Datenschutz-Aufsichtsbehörde", wide: true }, { p: "rechtliches.aufsicht.anschrift", l: "Anschrift der Aufsicht", wide: true },
    { p: "rechtliches.stand", l: "Stand", t: "date" },
    { p: "rechtliches.geprueft", l: "Texte wurden rechtlich geprüft (Hinweis „Vorlage“ ausblenden)", t: "check" }
  ];

  function renderPanel(offen) {
    renderTabs();
    if (BEREICHE[tab]) return renderListe(tab, offen);
    if (tab === "grunddaten") $("panel").innerHTML = '<p class="ed-help">Name, Farbe, Landschaft und Verbindungen zu anderen Diensten.</p>' + formHtml(GRUND);
    else if (tab === "rechtliches") $("panel").innerHTML = '<p class="ed-help">Daraus entstehen Impressum, Datenschutzerklärung und Erklärung zur Barrierefreiheit. Fehlende Angaben sind auf der Seite rot markiert.</p>' + formHtml(RECHT);
    else $("panel").innerHTML = '<p class="ed-help">Alle Daten des Ortes, auch Vereine und Wahrzeichen. Nur ändern, wenn du dich mit dem Format auskennst – danach „Übernehmen“ tippen.</p>' +
      '<textarea class="field ed-json" id="jsonArea" spellcheck="false">' + esc(JSON.stringify(data, null, 2)) + '</textarea><p style="margin-top:0.6rem"><button class="btn btn-primary" type="button" id="jsonApply">Übernehmen</button></p>';
  }

  /* ---------- Änderungen ---------- */
  function geaendert() {
    const jetzt = JSON.stringify(sauber(data));
    const dirty = jetzt !== original;
    $("dirty").textContent = dirty ? "Ungespeicherte Änderungen (Entwurf im Browser gesichert)" : "Alles gespeichert";
    if (dirty) store.set("dorf_editor_entwurf_" + slug, jetzt); else store.del("dorf_editor_entwurf_" + slug);
  }
  function sauber(d) {
    return JSON.parse(JSON.stringify(d, (k, v) => (k.charAt(0) === "_" ? undefined : v)));
  }

  $("panel").addEventListener("input", (e) => {
    const el = e.target;
    if (el.dataset.p) { pfad(data, el.dataset.p, el.type === "checkbox" ? el.checked : (el.type === "number" ? Number(el.value) : el.value)); geaendert(); return; }
    if (el.dataset.i === undefined) return;
    const B = BEREICHE[tab];
    const item = data[B.liste][+el.dataset.i];
    if (el.dataset.day) {
      const n = +el.dataset.day;
      item.tage = (item.tage || []).filter((t) => t !== n);
      if (el.checked) item.tage.push(n);
      item.tage.sort();
      serieAktualisieren(item);
    } else {
      const f = B.felder.find((x) => x.k === el.dataset.k);
      const v = el.type === "checkbox" ? el.checked : el.value;
      if (f.set) f.set(item, v); else if (v === "" && !f.req) delete item[f.k]; else item[f.k] = v;
      if (tab === "wochenplan" && f.k === "offen") serieAktualisieren(item);
    }
    const sum = el.closest("details").querySelector("summary");
    const s = B.zusammenfassung(item);
    sum.querySelector(".ed-sum-date").textContent = s.datum;
    sum.querySelector(".ed-sum-title").textContent = s.titel;
    let flag = sum.querySelector(".ed-sum-flag");
    if (s.flag) {
      if (!flag) { flag = document.createElement("span"); sum.appendChild(flag); }
      flag.className = "ed-sum-flag " + s.flag; flag.textContent = s.flag;
    } else if (flag) flag.remove();
    geaendert();
  });

  $("panel").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const B = BEREICHE[tab];
    if (b.dataset.add) {
      data[B.liste].push(B.neu());
      renderPanel(data[B.liste].length - 1);
      const neu = $("panel").querySelector("details[open] input, details[open] textarea");
      if (neu) neu.focus();
      geaendert();
    } else if (b.dataset.del !== undefined) {
      const item = data[B.liste][+b.dataset.del];
      if (!confirm("„" + (item.titel || item.label || item.text || "Eintrag") + "“ wirklich löschen?" + (tab === "termine" ? "\n\nTipp: Bei einer Absage besser den Status „abgesagt“ wählen." : ""))) return;
      data[B.liste].splice(+b.dataset.del, 1);
      renderPanel(); geaendert();
    } else if (b.dataset.dup !== undefined) {
      const copy = JSON.parse(JSON.stringify(data[B.liste][+b.dataset.dup]));
      if (copy.id) copy.id = copy.id.replace(/-k\w+$/, "") + "-k" + Date.now().toString(36);
      data[B.liste].splice(+b.dataset.dup + 1, 0, copy);
      renderPanel(+b.dataset.dup + 1); geaendert();
    } else if (b.id === "jsonApply") {
      try { data = JSON.parse($("jsonArea").value); toast("Übernommen."); geaendert(); }
      catch (err) { toast("Fehler im Format: " + err.message); }
    }
  });
  // Checkboxen lösen in manchen Browsern kein „input“ aus
  $("panel").addEventListener("change", (e) => {
    if (e.target.type === "checkbox" || e.target.tagName === "SELECT") e.target.dispatchEvent(new Event("input", { bubbles: true }));
  });

  $("tabs").addEventListener("click", (e) => {
    const t = e.target.closest("[data-tab]");
    if (t) { tab = t.dataset.tab; renderPanel(); }
  });

  /* ---------- Prüfen & Ausgabe ---------- */
  function pruefen() {
    const fehler = [];
    (data.termine || []).forEach((t, i) => {
      if (!t.titel) fehler.push("Termin " + (i + 1) + ": Titel fehlt.");
      if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(t.start || "")) fehler.push("„" + (t.titel || "Termin " + (i + 1)) + "“: Datum fehlt.");
      if (t.ende && t.start && t.ende < t.start) fehler.push("„" + (t.titel || "Termin " + (i + 1)) + "“: Ende (" + zeitTeil(t.ende) + " Uhr) liegt vor dem Beginn.");
    });
    (data.wochenplan || []).forEach((w, i) => { if (!w.titel) fehler.push("Wochenangebot " + (i + 1) + ": Bezeichnung fehlt."); });
    (data.aktuelles || []).forEach((a, i) => { if (!a.text) fehler.push("Hinweis " + (i + 1) + ": Text fehlt."); });
    if (!data.ort || !data.ort.name) fehler.push("Grunddaten: Ortsname fehlt.");
    $("errors").innerHTML = fehler.length ? "<strong>Bitte noch korrigieren:</strong><ul>" + fehler.map((f) => "<li>" + esc(f) + "</li>").join("") + "</ul>" : "";
    $("errors").classList.toggle("hidden", !fehler.length);
    return fehler.length === 0;
  }
  function ausgabe() {
    const d = sauber(data);
    Object.keys(BEREICHE).forEach((k) => { const s = BEREICHE[k].sortieren; if (s && d[k]) d[k].sort(s); });
    return JSON.stringify(d, null, 2) + "\n";
  }

  $("previewBtn").addEventListener("click", () => {
    store.set("dorf_vorschau_" + slug, ausgabe());
    window.open("../" + slug + "/?vorschau=1", "_blank", "noopener");
  });
  $("downloadBtn").addEventListener("click", () => {
    if (!pruefen()) return;
    const url = URL.createObjectURL(new Blob([ausgabe()], { type: "application/json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "ort.json" });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("ort.json heruntergeladen – im Ordner „" + slug + "“ ersetzen.");
  });

  /* ---------- GitHub ---------- */
  const gh = $("ghModal");
  $("githubBtn").addEventListener("click", () => {
    if (!pruefen()) return;
    $("ghOwner").value = CFG.github.owner || ""; $("ghRepo").value = CFG.github.repo || ""; $("ghBranch").value = CFG.github.branch || "main";
    $("ghToken").value = sess.get("dorf_gh_token") || "";
    $("ghRemember").checked = !!sess.get("dorf_gh_token");
    $("ghError").classList.add("hidden");
    gh.classList.remove("hidden");
    $("ghToken").focus();
  });
  gh.addEventListener("click", (e) => { if (e.target === gh || e.target.closest("[data-close]")) gh.classList.add("hidden"); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") gh.classList.add("hidden"); });

  function b64(text) {
    const bytes = new TextEncoder().encode(text);
    let s = ""; bytes.forEach((b) => { s += String.fromCharCode(b); });
    return btoa(s);
  }
  $("ghSave").addEventListener("click", async () => {
    const token = $("ghToken").value.trim();
    const owner = $("ghOwner").value.trim(), repo = $("ghRepo").value.trim(), branch = $("ghBranch").value.trim() || "main";
    const err = (m) => { $("ghError").textContent = m; $("ghError").classList.remove("hidden"); };
    if (!token) return err("Bitte den Zugangsschlüssel eintragen.");
    if ($("ghRemember").checked) sess.set("dorf_gh_token", token); else sess.del("dorf_gh_token");
    const api = "https://api.github.com/repos/" + encodeURIComponent(owner) + "/" + encodeURIComponent(repo) + "/contents/" + slug + "/ort.json";
    const headers = { Authorization: "Bearer " + token, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
    const btn = $("ghSave"); btn.disabled = true; btn.textContent = "Wird gespeichert …";
    try {
      const cur = await fetch(api + "?ref=" + encodeURIComponent(branch), { headers });
      if (cur.status === 401) throw new Error("Der Zugangsschlüssel ist ungültig oder abgelaufen.");
      if (cur.status === 404) throw new Error("Datei oder Repository nicht gefunden. Bitte Projekt-Einstellungen prüfen.");
      if (!cur.ok) throw new Error("GitHub antwortet mit Fehler " + cur.status + ".");
      const info = await cur.json();
      const msg = ($("ghMsg").value.trim() || "Ortsdaten aktualisiert") + " (" + (data.ort.name || slug) + ", Editor)";
      const put = await fetch(api, { method: "PUT", headers, body: JSON.stringify({ message: msg, content: b64(ausgabe()), sha: info.sha, branch }) });
      if (put.status === 403) throw new Error("Keine Schreibrechte. Beim Token „Contents: Read and write“ für dieses Repository wählen.");
      if (put.status === 409) throw new Error("Die Datei wurde zwischenzeitlich geändert. Seite neu laden und Änderungen erneut eintragen.");
      if (!put.ok) throw new Error("Speichern fehlgeschlagen (Fehler " + put.status + ").");
      original = JSON.stringify(sauber(data)); geaendert();
      gh.classList.add("hidden");
      toast("Gespeichert. Die Seite ist in ein bis zwei Minuten aktuell.");
    } catch (e) { err(e.message || "Speichern fehlgeschlagen."); }
    btn.disabled = false; btn.textContent = "Jetzt speichern";
  });

  /* ---------- Laden ---------- */
  async function laden(neu) {
    slug = neu;
    $("state").textContent = "Lädt …";
    try {
      const res = await fetch("../" + slug + "/ort.json", { cache: "no-cache" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const geladen = await res.json();
      original = JSON.stringify(geladen);
      data = geladen;
      const entwurf = store.get("dorf_editor_entwurf_" + slug);
      if (entwurf && entwurf !== original && confirm("Es gibt einen nicht gespeicherten Entwurf für diesen Ort. Weiterbearbeiten?\n\n(Abbrechen verwirft den Entwurf.)")) data = JSON.parse(entwurf);
      else store.del("dorf_editor_entwurf_" + slug);
      $("state").textContent = (data.ort && data.ort.name) + (data.demo ? " (Beispielseite)" : "");
      renderPanel(); geaendert(); pruefen();
    } catch (e) {
      $("state").textContent = "Fehler beim Laden";
      $("panel").innerHTML = '<p class="form-error">Die Ortsdaten konnten nicht geladen werden (' + esc(e.message) + "). Der Editor muss über die Webseite aufgerufen werden, nicht als Datei.</p>";
    }
  }
  window.addEventListener("beforeunload", (e) => { if (data && JSON.stringify(sauber(data)) !== original) { e.preventDefault(); e.returnValue = ""; } });

  fetch("../baukasten.json", { cache: "no-cache" }).then((r) => r.json()).then((cfg) => {
    CFG = cfg;
    const wunsch = new URLSearchParams(location.search).get("ort");
    $("ortWahl").innerHTML = cfg.orte.map((o) => '<option value="' + esc(o) + '">' + esc(o.charAt(0).toUpperCase() + o.slice(1)) + "</option>").join("");
    const start = cfg.orte.includes(wunsch) ? wunsch : cfg.orte[0];
    $("ortWahl").value = start;
    $("ortWahl").addEventListener("change", (e) => {
      if (data && JSON.stringify(sauber(data)) !== original && !confirm("Ungespeicherte Änderungen bleiben als Entwurf erhalten. Ort wechseln?")) { e.target.value = slug; return; }
      laden(e.target.value);
    });
    laden(start);
  }).catch(() => { $("state").textContent = "baukasten.json fehlt"; });
})();
