/* =========================================================================
   Rechtliche Seiten: Impressum, Datenschutzerklärung, Erklärung zur
   Barrierefreiheit – erzeugt aus ort.json („rechtliches“, „links“, „kontakt“).
   Die Texte sind eine VORLAGE und ersetzen keine Rechtsberatung.
   Fehlende Pflichtangaben werden sichtbar markiert.
   ========================================================================= */
(function (global) {
  "use strict";

  const esc = function (s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  };
  const fehlt = function (was) { return '<mark class="fehlt">' + esc(was) + " – bitte in ort.json eintragen</mark>"; };
  const wert = function (v, was) { return v ? esc(v) : fehlt(was); };
  const zeilen = function (v) { return esc(v).replace(/\n/g, "<br/>"); };
  const datum = function (iso) {
    if (!iso) return "";
    const d = new Date(iso + "T12:00:00");
    return isNaN(d) ? esc(iso) : d.toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });
  };

  function hinweisVorlage(R, demo) {
    if (demo) return '<p class="legal-note">Beispielseite: Alle Angaben sind erfunden und dienen nur der Vorschau.</p>';
    if (R.geprueft) return "";
    return '<p class="legal-note">Vorlage aus dem Dorf-Baukasten. Bitte vor der Veröffentlichung prüfen lassen – sie ersetzt keine Rechtsberatung.</p>';
  }

  function impressum(O) {
    const R = O.rechtliches || {};
    const V = R.verantwortlich || {};
    const I = R.inhaltlich || V;
    return hinweisVorlage(R, O.demo) +
      "<h3>Angaben nach § 5 Digitale-Dienste-Gesetz (DDG)</h3>" +
      "<p>" + wert(V.name, "Name des Betreibers") + "<br/>" + (V.anschrift ? zeilen(V.anschrift) : fehlt("Anschrift")) + "</p>" +
      (V.vertreten ? "<p><strong>Vertreten durch:</strong> " + esc(V.vertreten) + "</p>" : "") +
      "<h3>Kontakt</h3><p>" +
      "E-Mail: " + (V.email ? '<a href="mailto:' + esc(V.email) + '">' + esc(V.email) + "</a>" : fehlt("E-Mail")) +
      (V.telefon ? "<br/>Telefon: " + esc(V.telefon) : "") + "</p>" +
      "<h3>Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h3>" +
      "<p>" + wert(I.name, "Name der inhaltlich verantwortlichen Person") + "<br/>" + (I.anschrift ? zeilen(I.anschrift) : fehlt("Anschrift")) + "</p>" +
      "<h3>Hinweis zu den Inhalten</h3>" +
      "<p>Die Termine und Angebote werden von Ortsrat und Vereinen zusammengetragen und sorgfältig gepflegt. Für Richtigkeit, Vollständigkeit und Aktualität wird keine Gewähr übernommen. " +
      "Die Übersicht ersetzt keine offiziellen Einladungen. Für Inhalte verlinkter fremder Seiten sind ausschließlich deren Betreiber verantwortlich.</p>";
  }

  function datenschutz(O) {
    const R = O.rechtliches || {};
    const V = R.verantwortlich || {};
    const L = O.links || {};
    const H = R.hosting || { name: "GitHub Pages", anbieter: "GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, USA" };
    const F = R.formularDienst || {};
    const A = R.aufsicht || {};
    const formular = String(L.formular || "").trim();
    const nr = { n: 0 };
    const h = function (t) { nr.n++; return "<h3>" + nr.n + ". " + t + "</h3>"; };

    let s = hinweisVorlage(R, O.demo) +
      h("Verantwortliche Stelle") +
      "<p>" + wert(V.name, "Name") + "<br/>" + (V.anschrift ? zeilen(V.anschrift) : fehlt("Anschrift")) + "<br/>E-Mail: " + wert(V.email, "E-Mail") + "</p>" +
      (R.datenschutzbeauftragter ? "<p><strong>Datenschutzbeauftragte Stelle:</strong> " + zeilen(R.datenschutzbeauftragter) + "</p>" : "") +

      h("Aufruf der Seite und Hosting") +
      "<p>Diese Seite wird über <strong>" + esc(H.name) + "</strong> bereitgestellt (" + esc(H.anbieter) + "). " +
      "Beim Aufruf verarbeitet der Anbieter technisch notwendige Daten wie IP-Adresse, Zeitpunkt, aufgerufene Datei und Browser-Kennung, um die Seite auszuliefern und vor Missbrauch zu schützen. " +
      "Dabei können Daten in die USA übermittelt werden. Rechtsgrundlage ist Art. 6 Abs. 1 lit. e bzw. lit. f DSGVO (Information der Einwohnerinnen und Einwohner, sicherer Betrieb).</p>" +

      h("Keine Cookies, keine Reichweitenmessung") +
      "<p>Die Seite setzt keine Cookies und verwendet keine Analyse- oder Werbedienste. Schriften und Grafiken werden vom eigenen Server geladen, nicht von Drittanbietern.</p>" +

      h("Speicherung auf deinem Gerät") +
      "<p>Damit die Seite bequem bleibt, speichert dein Browser einige Angaben lokal auf deinem Gerät: deine Merkliste, die gewählte Schriftgröße und einen Zwischenstand der Termine. " +
      "Zusätzlich werden die Seitendateien für die Offline-Nutzung zwischengespeichert. Diese Angaben verlassen dein Gerät nicht und lassen sich über die Browser-Einstellungen („Websitedaten löschen“) jederzeit entfernen.</p>";

    if (L.termineFeed) {
      s += h("Aktuelle Termine aus Google Kalender") +
        "<p>Die Termine werden beim Aufruf aus einem Google-Kalender abgerufen (Google Apps Script der Google Ireland Ltd. bzw. Google LLC, USA). " +
        "Dabei wird deine IP-Adresse an Google übermittelt. Rechtsgrundlage ist Art. 6 Abs. 1 lit. e bzw. lit. f DSGVO (aktuelle Information). " +
        "Ist der Abruf nicht möglich, zeigt die Seite die hinterlegte Jahresplanung.</p>";
    }

    s += h("Ideen und Anregungen an den Ortsrat");
    if (O.demo) {
      s += "<p>Auf dieser Beispielseite werden keine Nachrichten übertragen.</p>";
    } else if (formular) {
      s += "<p>Wenn du das Formular nutzt, werden Thema, Nachricht und – nur falls angegeben – Ort im Dorf sowie Name und Kontaktdaten übertragen. " +
        "Die Übermittlung erfolgt über den Dienst <strong>" + esc(F.name || "Formular-Dienst") + "</strong>" + (F.anbieter ? " (" + esc(F.anbieter) + ")" : "") +
        ", der die Nachricht per E-Mail an die verantwortliche Stelle weiterleitet" + (F.land && !/^(DE|Deutschland|EU)$/i.test(F.land) ? "; dabei können Daten in " + esc(F.land) + " verarbeitet werden" : "") + ". " +
        "Zweck ist die Bearbeitung deines Anliegens; Rechtsgrundlage ist Art. 6 Abs. 1 lit. e DSGVO bzw. deine Einwilligung (Art. 6 Abs. 1 lit. a DSGVO) für freiwillige Kontaktangaben. " +
        "Nachrichten werden gelöscht, sobald das Anliegen erledigt ist, spätestens nach " + esc(R.loeschfrist || "12 Monaten") + ".</p>";
    } else {
      s += "<p>Das Formular öffnet dein eigenes E-Mail-Programm. Es werden nur die Angaben übermittelt, die du selbst per E-Mail abschickst. " +
        "Sie werden zur Bearbeitung deines Anliegens verwendet und danach gelöscht.</p>";
    }

    s += h("Links zu anderen Diensten") +
      "<p>Die Schaltflächen „Teilen“ (WhatsApp) und „Route“ (OpenStreetMap) sind einfache Links. Erst wenn du sie antippst, wird der jeweilige Dienst aufgerufen; dann gelten dessen Datenschutzbestimmungen. " +
      "Kalenderdateien (.ics) werden direkt auf deinem Gerät erzeugt.</p>" +

      h("Deine Rechte") +
      "<p>Du hast das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) " +
      "und Widerspruch gegen die Verarbeitung (Art. 21). Wende dich dazu an die oben genannte Stelle.</p>" +
      "<p>Außerdem kannst du dich bei einer Datenschutz-Aufsichtsbehörde beschweren, zum Beispiel bei: " +
      (A.name ? esc(A.name) + (A.anschrift ? ", " + esc(A.anschrift) : "") : fehlt("zuständige Aufsichtsbehörde")) + ".</p>" +
      (R.stand ? "<p class=\"legal-stand\">Stand: " + datum(R.stand) + "</p>" : "");
    return s;
  }

  function barrierefreiheit(O) {
    const R = O.rechtliches || {};
    const B = R.barrierefreiheit || {};
    const V = R.verantwortlich || {};
    const S = B.schlichtung || {};
    const mail = (O.kontakt && O.kontakt.email) || V.email;
    const einschr = (B.einschraenkungen && B.einschraenkungen.length) ? B.einschraenkungen : [
      "Das Dorf-Panorama ist eine Grafik. Alle Wahrzeichen sind zusätzlich über Schaltflächen mit Text erreichbar.",
      "Heruntergeladene Kalenderdateien (.ics) und der Druck-Aushang werden von Kalender- bzw. Druckprogrammen dargestellt; deren Barrierefreiheit liegt nicht bei uns.",
      "Verlinkte Dienste (WhatsApp, OpenStreetMap) sind nicht Teil dieses Angebots."
    ];
    return hinweisVorlage(R, O.demo) +
      "<p>" + wert(V.name, "Name") + " ist bemüht, diese Seite barrierefrei zugänglich zu machen" +
      (B.rechtsgrundlage ? " – im Einklang mit " + esc(B.rechtsgrundlage) : "") + ".</p>" +
      "<h3>Stand der Vereinbarkeit</h3>" +
      "<p>Diese Seite ist " + esc(B.stand_vereinbarkeit || "teilweise") + " mit den Anforderungen der WCAG 2.1 (Stufe AA) vereinbar. " +
      "Sie lässt sich per Tastatur bedienen, hat ausreichende Kontraste, eine umschaltbare große Schrift und berücksichtigt die Einstellung „Bewegung reduzieren“.</p>" +
      "<h3>Nicht barrierefreie Inhalte</h3><ul>" + einschr.map(function (e) { return "<li>" + esc(e) + "</li>"; }).join("") + "</ul>" +
      "<h3>Erstellung dieser Erklärung</h3>" +
      "<p>Die Erklärung beruht auf einer Selbstbewertung" + (B.erstellt ? " vom " + datum(B.erstellt) : "") + (B.ueberprueft ? " und wurde zuletzt am " + datum(B.ueberprueft) + " überprüft" : "") + ".</p>" +
      "<h3>Barrieren melden</h3>" +
      "<p>Ist dir eine Barriere aufgefallen? Schreib uns: " + (mail ? '<a href="mailto:' + esc(mail) + '">' + esc(mail) + "</a>" : fehlt("Kontakt-E-Mail")) + ".</p>" +
      (S.name ? "<h3>Schlichtungsverfahren</h3>" +
        "<p>Wenn du auf deine Meldung keine zufriedenstellende Antwort erhältst, kannst du dich an die kostenlose Schlichtungsstelle wenden:</p>" +
        "<p>" + esc(S.name) + (S.anschrift ? "<br/>" + zeilen(S.anschrift) : "") + (S.telefon ? "<br/>Telefon: " + esc(S.telefon) : "") +
        (S.email ? '<br/>E-Mail: <a href="mailto:' + esc(S.email) + '">' + esc(S.email) + "</a>" : "") + "</p>" : "");
  }

  global.DorfRecht = {
    seiten: {
      impressum: { titel: "Impressum", html: impressum },
      datenschutz: { titel: "Datenschutz", html: datenschutz },
      barrierefreiheit: { titel: "Barrierefreiheit", html: barrierefreiheit }
    }
  };
})(typeof window !== "undefined" ? window : globalThis);
