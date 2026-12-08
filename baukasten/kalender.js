/* =========================================================================
   Kalender-Baustein (RFC 5545) – läuft im Browser UND in Node.js.
   Wird von dorf.js (Download einzelner Termine) und von
   werkzeuge/bauen.js (Abo-Datei termine.ics) gemeinsam genutzt.
   ========================================================================= */
(function (global) {
  "use strict";

  const pad2 = function (n) { return String(n).padStart(2, "0"); };
  const VTIMEZONE = ["BEGIN:VTIMEZONE", "TZID:Europe/Berlin",
    "BEGIN:DAYLIGHT", "TZOFFSETFROM:+0100", "TZOFFSETTO:+0200", "TZNAME:CEST", "DTSTART:19700329T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU", "END:DAYLIGHT",
    "BEGIN:STANDARD", "TZOFFSETFROM:+0200", "TZOFFSETTO:+0100", "TZNAME:CET", "DTSTART:19701025T030000", "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU", "END:STANDARD",
    "END:VTIMEZONE"];

  // Lokale Zeitangabe „2027-03-20T10:00:00“ direkt zerlegen – unabhängig von der Zeitzone des Rechners
  function teile(iso) {
    const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2}))?)?/);
    if (!m) return null;
    return { y: +m[1], mo: +m[2], d: +m[3], h: +(m[4] || 0), mi: +(m[5] || 0), s: +(m[6] || 0) };
  }
  const lokal = function (t) { return t.y + pad2(t.mo) + pad2(t.d) + "T" + pad2(t.h) + pad2(t.mi) + pad2(t.s); };
  const tag = function (t) { return t.y + pad2(t.mo) + pad2(t.d); };
  const plus = function (t, ms) {
    const x = new Date(Date.UTC(t.y, t.mo - 1, t.d, t.h, t.mi, t.s) + ms);
    return { y: x.getUTCFullYear(), mo: x.getUTCMonth() + 1, d: x.getUTCDate(), h: x.getUTCHours(), mi: x.getUTCMinutes(), s: x.getUTCSeconds() };
  };
  const text = function (t) { return String(t || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n"); };

  function utf8len(ch) {
    const c = ch.codePointAt(0);
    return c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4;
  }
  function fold(line) {
    const out = []; let cur = ""; let bytes = 0;
    for (const ch of line) {
      const b = utf8len(ch);
      if (bytes + b > 74) { out.push(cur); cur = " "; bytes = 1; }
      cur += ch; bytes += b;
    }
    out.push(cur);
    return out.join("\r\n");
  }

  /* Termine (ort.json-Format) → ICS-Text
     opts: { name, site, uidDomain, erinnerung (true), refresh ("PT6H") } */
  function ics(events, opts) {
    opts = opts || {};
    const name = opts.name || "Dorfkalender";
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Dorf-Baukasten//" + name + "//DE", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
      "X-WR-CALNAME:" + text(name), "X-WR-TIMEZONE:Europe/Berlin"];
    if (opts.refresh) lines.push("REFRESH-INTERVAL;VALUE=DURATION:" + opts.refresh, "X-PUBLISHED-TTL:" + opts.refresh);
    lines.push.apply(lines, VTIMEZONE);
    const stamp = opts.stamp || new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const domain = opts.uidDomain || "dorfkalender";

    events.forEach(function (e) {
      const s = teile(e.start);
      if (!s) return;
      lines.push("BEGIN:VEVENT", "UID:" + e.id + "@" + domain, "DTSTAMP:" + stamp);
      if (e.ganztaegig) {
        lines.push("DTSTART;VALUE=DATE:" + tag(s), "DTEND;VALUE=DATE:" + tag(plus(s, 86400000)));
      } else {
        const en = teile(e.ende) || plus(s, 7200000);
        lines.push("DTSTART;TZID=Europe/Berlin:" + lokal(s), "DTEND;TZID=Europe/Berlin:" + lokal(en));
      }
      if (e.rrule) lines.push("RRULE:" + e.rrule);
      if (e.status === "abgesagt") lines.push("STATUS:CANCELLED");
      const titel = (e.status === "abgesagt" ? "ABGESAGT: " : e.status === "verschoben" ? "VERSCHOBEN: " : "") + e.titel;
      const beschr = [e.statusHinweis, e.beschreibung, e.hinweis, e.kontakt ? "Kontakt: " + e.kontakt : ""].filter(Boolean).join("\n") +
        "\n\nAngaben ohne Gewähr" + (opts.site ? " – aktueller Stand: " + opts.site : "");
      lines.push("SUMMARY:" + text(titel), "LOCATION:" + text(e.adresse || e.ort || ""), "DESCRIPTION:" + text(beschr));
      if (opts.site) lines.push("URL:" + opts.site);
      if (opts.erinnerung !== false && e.status !== "abgesagt") {
        lines.push("BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", "DESCRIPTION:Erinnerung: " + text(e.titel), "END:VALARM");
      }
      lines.push("END:VEVENT");
    });
    lines.push("END:VCALENDAR");
    return lines.map(fold).join("\r\n") + "\r\n";
  }

  /* Wochenplan-Eintrag → Serientermin (nur mit bekannter Uhrzeit) */
  function serie(w) {
    if (!w.serienStart || !w.rrule) return null;
    return {
      id: w.id, titel: w.titel + " (" + w.verein + ")", start: w.serienStart, ende: w.serienEnde, ort: w.ort, adresse: w.adresse || w.ort,
      rrule: w.rrule, beschreibung: [w.text, "Zeit: " + (w.zeitLang || w.zeit), w.gruppen, "Änderungen vorbehalten."].filter(Boolean).join("\n"),
      kontakt: w.kontakt
    };
  }

  const api = { ics: ics, serie: serie, teile: teile };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.DorfKalender = api;
})(typeof window !== "undefined" ? window : globalThis);
