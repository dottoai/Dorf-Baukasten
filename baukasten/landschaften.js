/* =========================================================================
   Landschafts- und Gebäude-Bausteine für das Dorf-Panorama
   - Zeichenfläche: viewBox 0 0 1000 138, Boden bei y = 124
   - Jedes Gebäude ist lokal ab x = 0 gezeichnet und wird per x-Wert platziert.
   - Farben kommen aus der Palette (f = Gebäude, d = Tür/Tiefe).
   Neue Bausteine einfach hier ergänzen – keine Änderung an dorf.js nötig.
   ========================================================================= */
(function (global) {
  "use strict";

  const W = function (attrs) { return '<path class="warm-window" ' + attrs + "/>"; };
  const WR = function (x, y, w, h, color, op) {
    return '<rect class="warm-window" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="1" fill="' + color + '" opacity="' + op + '"/>';
  };

  const GEBAEUDE = {
    /* Fachwerk-Kapelle mit Dachreiter (Breite 100) */
    kapelle: {
      breite: 100,
      svg: function (f) {
        return '<rect x="6" y="88" width="88" height="36" rx="1.5" fill="' + f + '"/>' +
          '<polygon points="0,88 50,68 100,88" fill="' + f + '"/>' +
          '<rect x="39" y="49" width="22" height="21" fill="' + f + '"/>' +
          '<polygon points="36,49 50,29 64,49" fill="' + f + '"/>' +
          '<line x1="50" y1="19" x2="50" y2="29" stroke="#fde073" stroke-width="2.2" stroke-linecap="round"/>' +
          '<line x1="46" y1="23" x2="54" y2="23" stroke="#fde073" stroke-width="2.2" stroke-linecap="round"/>' +
          W('d="M22 113 V98 A5 5 0 0 1 32 98 V113 Z" fill="#fbbf24" opacity="0.58"') +
          W('d="M45 113 V98 A5 5 0 0 1 55 98 V113 Z" fill="#fbbf24" opacity="0.58"') +
          W('d="M68 113 V98 A5 5 0 0 1 78 98 V113 Z" fill="#fbbf24" opacity="0.58"') +
          WR(47, 55, 6, 9, "#fbbf24", 0.58);
      }
    },

    /* Steinkirche mit spitzem Turm (Breite 116) */
    kirche: {
      breite: 116,
      svg: function (f, d) {
        return '<rect x="30" y="84" width="84" height="40" rx="1.5" fill="' + f + '"/>' +
          '<polygon points="26,84 72,64 118,84" fill="' + f + '"/>' +
          '<rect x="6" y="42" width="28" height="82" fill="' + f + '"/>' +
          '<polygon points="3,42 20,8 37,42" fill="' + f + '"/>' +
          '<line x1="20" y1="0" x2="20" y2="9" stroke="#fde073" stroke-width="2.2" stroke-linecap="round"/>' +
          '<line x1="16" y1="3.5" x2="24" y2="3.5" stroke="#fde073" stroke-width="2.2" stroke-linecap="round"/>' +
          '<circle class="warm-window" cx="20" cy="54" r="4.2" fill="#fde047" opacity="0.6"/>' +
          '<path d="M14 124 V110 A6 6 0 0 1 26 110 V124 Z" fill="' + d + '"/>' +
          W('d="M50 112 V98 A5 5 0 0 1 60 98 V112 Z" fill="#fbbf24" opacity="0.6"') +
          W('d="M72 112 V98 A5 5 0 0 1 82 98 V112 Z" fill="#fbbf24" opacity="0.6"') +
          W('d="M94 112 V98 A5 5 0 0 1 104 98 V112 Z" fill="#fbbf24" opacity="0.6"');
      }
    },

    /* Feuerwehrgerätehaus mit Schlauchturm (Breite 128) */
    feuerwehr: {
      breite: 128,
      svg: function (f, d) {
        return '<rect x="107" y="38" width="18" height="86" fill="' + f + '"/>' +
          '<polygon points="104,38 116,26 128,38" fill="' + f + '"/>' +
          WR(113, 46, 6, 10, "#fb923c", 0.52) +
          '<rect x="5" y="81" width="104" height="43" rx="1.5" fill="' + f + '"/>' +
          '<polygon points="0,81 57,64 114,81" fill="' + f + '"/>' +
          '<rect x="17" y="92" width="34" height="32" rx="1.5" fill="' + d + '"/>' +
          WR(21, 97, 11, 7, "#fb923c", 0.62) + WR(36, 97, 11, 7, "#fb923c", 0.62) +
          '<rect x="61" y="92" width="34" height="32" rx="1.5" fill="' + d + '"/>' +
          WR(65, 97, 11, 7, "#fb923c", 0.62) + WR(80, 97, 11, 7, "#fb923c", 0.62);
      }
    },

    /* Dorfgemeinschaftshaus (Breite 150) */
    dgh: {
      breite: 150,
      svg: function (f, d) {
        return '<rect x="7" y="80" width="136" height="44" rx="1.5" fill="' + f + '"/>' +
          '<polygon points="0,80 75,59 150,80" fill="' + f + '"/>' +
          '<rect x="63" y="98" width="24" height="26" fill="' + d + '"/>' +
          WR(69, 102, 12, 10, "#fde047", 0.58) +
          WR(19, 91, 14, 15, "#fde047", 0.64) + WR(39, 91, 14, 15, "#fde047", 0.64) +
          WR(97, 91, 14, 15, "#fde047", 0.64) + WR(117, 91, 14, 15, "#fde047", 0.64) +
          '<circle class="warm-window" cx="75" cy="73" r="4.5" fill="#fde047" opacity="0.55"/>';
      }
    },

    /* Bruchstein-Grotte (Breite 86) */
    grotte: {
      breite: 86,
      svg: function (f, d) {
        return '<path d="M0 124 C1 97 18 83 43 83 C68 83 85 97 86 124 Z" fill="' + f + '"/>' +
          '<path d="M21 124 V106 A22 22 0 0 1 65 106 V124 Z" fill="' + d + '"/>' +
          W('d="M27 124 V108 A16 16 0 0 1 59 108 V124 Z" fill="#f59e0b" opacity="0.56"');
      }
    },

    /* Windmühle – Flügel drehen sich beim „Sonnenaufgang“ (Breite 84) */
    muehle: {
      breite: 84,
      svg: function (f, d) {
        return '<polygon points="28,124 34,66 50,66 56,124" fill="' + f + '"/>' +
          '<polygon points="30,67 42,54 54,67" fill="' + f + '"/>' +
          '<g class="muehle-fluegel" style="transform-origin:42px 60px">' +
          '<rect x="39.5" y="14" width="5" height="44" fill="' + f + '"/>' +
          '<rect x="39.5" y="62" width="5" height="44" fill="' + f + '"/>' +
          '<rect x="-4" y="57.5" width="44" height="5" fill="' + f + '"/>' +
          '<rect x="44" y="57.5" width="44" height="5" fill="' + f + '"/>' +
          "</g>" +
          '<circle cx="42" cy="60" r="3.2" fill="' + f + '"/>' +
          WR(38, 80, 8, 10, "#fde047", 0.6) +
          '<rect x="37" y="108" width="10" height="16" rx="1" fill="' + d + '"/>';
      }
    },

    /* Fachwerkhof / Bauernhaus (Breite 132) */
    hof: {
      breite: 132,
      svg: function (f, d) {
        return '<rect x="6" y="86" width="120" height="38" rx="1.5" fill="' + f + '"/>' +
          '<polygon points="0,86 66,58 132,86" fill="' + f + '"/>' +
          '<path d="M50 124 V104 A16 16 0 0 1 82 104 V124 Z" fill="' + d + '"/>' +
          WR(16, 94, 12, 10, "#fde047", 0.58) + WR(32, 94, 12, 10, "#fde047", 0.58) +
          WR(90, 94, 12, 10, "#fde047", 0.58) + WR(106, 94, 12, 10, "#fde047", 0.58) +
          WR(60, 72, 12, 9, "#fde047", 0.5);
      }
    },

    /* Baumgruppe – reine Kulisse (Breite 50) */
    baeume: {
      breite: 50,
      deko: true,
      svg: function (f) {
        return '<rect x="13" y="106" width="4" height="18" fill="' + f + '"/>' +
          '<rect x="33" y="100" width="4" height="24" fill="' + f + '"/>' +
          '<circle cx="15" cy="102" r="12" fill="' + f + '"/>' +
          '<circle cx="35" cy="94" r="15" fill="' + f + '"/>';
      }
    }
  };

  /* Landschaften: Hintergrund-Ebenen (von hinten nach vorn) + Sonnenpositionen */
  const LANDSCHAFTEN = {
    /* Zwei Höhenzüge – links ein Kamm (z. B. Deister), rechts ein Hügel mit Turm */
    hoehenzuege: {
      sonneWest: [195, 68],
      sonneOst: [845, 56],
      ebenen: function (L) {
        return '<path d="M0 78 L42 66 L96 54 L152 60 L215 36 L278 44 L348 34 L418 46 L486 58 L552 80 L610 96 L610 138 L0 138 Z" fill="' + L[0] + '" opacity="0.82"/>' +
          '<path d="M0 96 L78 82 L168 88 L255 66 L338 74 L428 68 L516 84 L605 104 L605 138 L0 138 Z" fill="' + L[1] + '" opacity="0.92"/>' +
          '<path d="M585 110 L668 90 L745 68 L802 52 L846 46 L892 52 L948 70 L1000 84 L1000 138 L585 138 Z" fill="' + L[2] + '" opacity="0.86"/>' +
          '<g fill="' + L[3] + '"><rect x="839" y="21" width="14" height="27" rx="1"/><rect x="836" y="18" width="20" height="4" rx="1"/>' +
          '<rect x="838" y="14" width="3.5" height="4"/><rect x="844.2" y="14" width="3.5" height="4"/><rect x="850.5" y="14" width="3.5" height="4"/>' +
          '<rect class="warm-window" x="844" y="26" width="4" height="6" rx="1" fill="#fde047" opacity="0.45"/></g>' +
          '<path d="M620 116 L710 96 L795 82 L875 84 L952 96 L1000 102 L1000 138 L620 138 Z" fill="' + L[3] + '" opacity="0.94"/>' +
          '<path d="M0 122 L240 114 L520 118 L770 113 L1000 118 L1000 138 L0 138 Z" fill="' + L[4] + '"/>';
      }
    },

    /* Flachland mit sanften Wellen und Feldrainen */
    flachland: {
      sonneWest: [150, 74],
      sonneOst: [860, 66],
      ebenen: function (L) {
        return '<path d="M0 94 C120 86 240 92 360 85 C480 78 600 90 720 83 C840 76 920 86 1000 80 L1000 138 L0 138 Z" fill="' + L[0] + '" opacity="0.8"/>' +
          '<g fill="' + L[1] + '" opacity="0.9"><circle cx="70" cy="92" r="7"/><circle cx="82" cy="90" r="8"/><circle cx="300" cy="88" r="6"/><circle cx="640" cy="87" r="7"/><circle cx="652" cy="89" r="6"/><circle cx="930" cy="83" r="7"/></g>' +
          '<path d="M0 106 C160 98 320 104 500 98 C680 92 840 102 1000 96 L1000 138 L0 138 Z" fill="' + L[1] + '" opacity="0.92"/>' +
          '<path d="M0 116 C200 110 420 114 620 109 C780 105 900 110 1000 108 L1000 138 L0 138 Z" fill="' + L[3] + '" opacity="0.95"/>' +
          '<path d="M0 122 L260 118 L540 121 L800 117 L1000 120 L1000 138 L0 138 Z" fill="' + L[4] + '"/>';
      }
    },

    /* Küste mit Deich und Leuchtturm rechts */
    kueste: {
      sonneWest: [170, 80],
      sonneOst: [840, 70],
      ebenen: function (L) {
        return '<path d="M0 104 L1000 104 L1000 138 L0 138 Z" fill="' + L[0] + '" opacity="0.55"/>' +
          '<path d="M0 108 C120 106 240 109 360 107 C480 105 600 108 720 106 C840 104 920 107 1000 106" stroke="' + L[1] + '" stroke-width="1.5" fill="none" opacity="0.6"/>' +
          '<g fill="' + L[2] + '"><polygon points="900,104 904,52 916,52 920,104"/><rect x="899" y="46" width="22" height="7" rx="1"/>' +
          '<rect class="warm-window" x="905" y="40" width="10" height="7" rx="1" fill="#fde047" opacity="0.7"/><polygon points="902,40 910,32 918,40"/></g>' +
          '<path d="M0 112 C140 104 300 104 460 108 C620 112 780 102 1000 104 L1000 138 L0 138 Z" fill="' + L[3] + '" opacity="0.95"/>' +
          '<path d="M0 122 L260 118 L540 121 L800 117 L1000 120 L1000 138 L0 138 Z" fill="' + L[4] + '"/>';
      }
    }
  };

  global.DorfLandschaften = { gebaeude: GEBAEUDE, landschaften: LANDSCHAFTEN };
})(typeof window !== "undefined" ? window : globalThis);
