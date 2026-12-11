// ==UserScript==
// @name         Okoun kapybara · Hejna myšlenek
// @namespace    okoun-kapybara-hejna
// @version      0.1.3
// @description  O čem se teď na Okounu mluví napříč kluby: myšlenky, memy a vracející se spory na mapě klubů. Vrstva 💭 v okně Sítě (kapybara+) nebo samostatné okno. Staví na Paměti (okoun-kapybara-pamet), bez jmen, jen veřejné kluby, nic neodesílá.
// @match        https://kapybara.okoun.cz/*
// @match        https://www.okoun.cz/*
// @match        https://okoun.cz/*
// @run-at       document-idle
// @grant        none
// @noframes
// @homepageURL  https://github.com/trendspotter/okoun-cz
// @updateURL    https://raw.githubusercontent.com/trendspotter/okoun-cz/main/okoun-kapybara-hejna.user.js
// @downloadURL  https://raw.githubusercontent.com/trendspotter/okoun-cz/main/okoun-kapybara-hejna.user.js
// ==/UserScript==

/*
  CO TO JE
  Okoun je ryba a myšlenky na něm táhnou jako hejna: objeví se v jednom
  klubu, za pár dní plavou ve třech dalších. Hejna to ukážou na mapě.
  - ✦ myšlenka teď: o čem se v posledních dnech píše ve více klubech
    zároveň (sílí / drží se / slábne),
  - ∞ mem: obrat, který žije roky a putuje mezi kluby (z Paměti),
  - 〰 vrací se: myšlenka, která už na Okounu několikrát byla (navazuje
    na Ozvěny – jedním klepnutím otevřeš celý příběh sporu).
  Mapa má dva pohledy: „kolem klubu“ (kde jsi) a „celý Okoun“ (kluby,
  které píšou o podobném, leží blízko sebe a tvoří kraje).
  Karta „Odkud to je“ ukáže, v kterých klubech, kolik příspěvků a hlasů,
  čím se myšlenka pozná, s čím souvisí a tři ukázky s odkazem.
  ▶ přehraje, v jakém pořadí se myšlenka objevovala v klubech.

  KDE
  - 🕸 Síť (kapybara+): v liště okna přepínač 💭 myšlenky,
  - jinde: 🐟 v doku doplňků, Shift+J.

  SOUKROMÍ (pevná pravidla)
  - Ukazuje, CO se říká a KDE. Nikdy KDO: žádná jména, jen počty hlasů.
    Přezdívky v ukázkách se zakrývají.
  - Myšlenka se ukáže až od 3 klubů, 3 různých lidí a 8 příspěvků;
    jeden člověk ve více klubech je jeden hlas.
  - Žádné „kdo s tím začal“: šíření se ukazuje jen po klubech a dnech.
  - Osobní témata (zdraví, smrt, dluhy, rodinné krize…) jen jako šedý
    bod „osobní téma“ bez popisku a bez ukázek.
  - Jen veřejné kluby, které zná Paměť (sdílený seznam hbx2-omezene).
    Klub, v jehož záhlaví je značka #nemapovat, se vynechá.
  - Nic neodesílá a nic nestahuje. Do Paměti jen čte.

  Pro ostatní doplňky:
  window.dispatchEvent(new CustomEvent('hbx-hejna', { detail: { akce: 'ukaz', dotaz: 'slova' } }))
  akce: 'otevri' | 'zavri' | 'prepni' | 'ukaz' (zvýrazní myšlenku podle slov)
*/

(function () {
  'use strict';
  // Jen nový Okoun (dnes kapybara.okoun.cz, od přechodu www.okoun.cz).
  // Starý Okoun nemá na <html> atribut data-ui-mode → skript nic nedělá.
  if (!document.documentElement.hasAttribute('data-ui-mode')) return;

  if (window.__hbxHejna) return;
  window.__hbxHejna = true;

  var VERZE = '0.1.3';
  var KLIC = 'hbx-hejna-';
  var html = document.documentElement;
  var DEN = 86400000;
  var PRAH = { kluby: 3, lide: 3, prispevky: 6 };
  var OBDOBI = [['den', 'dnes', 1], ['tyden', 'týden', 7], ['mesic', 'měsíc', 30], ['rok', 'rok', 365], ['vse', '25 let', 0]];

  /* ---------------------------- nastavení ------------------------------ */
  function nacti(k, vychozi) {
    try { var v = localStorage.getItem(KLIC + k); return v == null ? vychozi : JSON.parse(v); }
    catch (e) { return vychozi; }
  }
  function uloz(k, v) {
    try { localStorage.setItem(KLIC + k, JSON.stringify(v)); } catch (e) { /* plné úložiště */ }
  }
  var nast = Object.assign({
    obdobi: 'tyden',      // den | tyden | mesic | rok | vse
    pohled: 'vse',        // 'klub' (kolem klubu) | 'vse' (celý Okoun)
    vSiti: false,         // vrstva v okně Sítě zapnutá
    tlacitko: true,
    skryte: []            // myšlenky, které si uživatel skryl (klíče slov)
  }, nacti('nastaveni', {}));
  var geo = Object.assign({ x: null, y: null, w: 1100, h: 720 }, nacti('okno', {}));
  function ulozNast() { uloz('nastaveni', nast); }

  /* ----------------------------- pomocníci ----------------------------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  var SVGNS = 'http://www.w3.org/2000/svg';
  function sv(tag, attrs, rodic) {
    var e = document.createElementNS(SVGNS, tag);
    if (attrs) for (var k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (rodic) rodic.appendChild(e);
    return e;
  }
  function tlac(cls, ikona, popis, fn) {
    var b = el('button', cls, ikona);
    b.type = 'button';
    if (popis) { b.title = popis; b.setAttribute('aria-label', popis); }
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); fn(e, b); });
    return b;
  }
  function den(t) { var d = new Date(t); return isNaN(d) ? '' : d.getDate() + '. ' + (d.getMonth() + 1) + '.'; }
  function datum(t) { var d = new Date(t); return isNaN(d) ? '' : d.getDate() + '. ' + (d.getMonth() + 1) + '. ' + d.getFullYear(); }
  function cislo(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function pocetSlovem(n, jedna, dve, pet) { return cislo(n) + ' ' + (n === 1 ? jedna : n >= 2 && n <= 4 ? dve : pet); }
  function chvilka() { return new Promise(function (ok) { setTimeout(ok, 0); }); }
  function zkrat(s, n) {
    s = String(s || '').replace(/\s+/g, ' ').trim();
    if (s.length <= n) return s;
    var c = s.slice(0, n), m = c.lastIndexOf(' ');
    return (m > n * 0.6 ? c.slice(0, m) : c) + '…';
  }
  function odkaz(slug, id) { return '/boards/' + encodeURIComponent(slug) + '/c/' + encodeURIComponent(id) + '#p' + encodeURIComponent(id); }
  function hash32(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function hezkyNazev(slug) { var t = String(slug || '').replace(/[_-]+/g, ' ').trim(); return t.charAt(0).toUpperCase() + t.slice(1); }

  /* ======================================================================
     JAZYK – stejný lehký český stemmer jako Paměť a Ozvěny
     ====================================================================== */
  var DIA = { 'á': 'a', 'č': 'c', 'ď': 'd', 'é': 'e', 'ě': 'e', 'í': 'i', 'ň': 'n', 'ó': 'o', 'ř': 'r', 'š': 's', 'ť': 't', 'ú': 'u', 'ů': 'u', 'ý': 'y', 'ž': 'z', 'ä': 'a', 'ô': 'o', 'ĺ': 'l', 'ľ': 'l', 'ŕ': 'r', 'ö': 'o', 'ü': 'u' };
  function bezDiakritiky(s) { return s.replace(/[áčďéěíňóřšťúůýžäôĺľŕöü]/g, function (c) { return DIA[c]; }); }

  var STOP = {};
  ('a aby aj ale ani ano asi az bez bude budem budes budete budou byl byla byli bylo byly bych bys byt ' +
   'ci clanek clanku co coz cz dalsi dnes do ho i jak jako jake jaky je jeho jej jeji jejich jen jeste jestli ji jine jiz jsem jses jsi jsme jsou jste ' +
   'k kam kde kdo kdy kdyz ke ktera ktere kteri kterou ktery ma mate me mezi mi mit mne mnou moc moje mu muj muze my na nad nam nami nas nase nasi ne nebo nebyl necht neni nez ni nic nich nim no nove novy o od ode on ona oni ono ony pak po pod podle pokud potom pouze prave pred pres pri pro proc proto protoze prvni s se si sice sve svych svym svymi ta tak take takze tam tamhle tato te tedy ten tento teto tim timto tipy to tohle toho tohoto tom tomto tomuto tu tuto tve ty tyto u uz v vam vas vase ve vice vsak vy z za zda zde ze zpet ' +
   'taky tady jo jen jenom treba proste fakt tak nejak neco nekdo nekde nekdy vsechno vsichni vsechny kazdy uplne hodne docela spis porad jeste ted pak jinak furt zase snad mozna ' +
   'meli mel mela melo budes budeme bys byste jsme mohl mohla mohli muset musi musis nebude nebudu nevim neni nejsou ' +
   'myslim mam mas mame maji muzes muzu chci chce rict rikam rika vim vis pravda dobre dobry jasne bude byt jde jdu tim tom ' +
   'http https www com jpg png gif html').split(' ').forEach(function (w) { if (w) STOP[w] = 1; });

  function konci(s, x) { return s.length >= x.length && s.slice(-x.length) === x; }
  var K5 = ['ech', 'ich', 'ích', 'ého', 'ěmi', 'emi', 'ému', 'ěte', 'ete', 'ěti', 'eti', 'ího', 'iho', 'ími', 'ímu', 'imu', 'ách', 'ata', 'aty', 'ých', 'ama', 'ami', 'ové', 'ovi', 'ými'];
  var K4 = ['em', 'es', 'ém', 'ím', 'ům', 'at', 'ám', 'os', 'us', 'ým', 'mi', 'ou'];
  var K3 = 'aeiouůyáéíýě';
  function stem(s) {
    var n = s.length, i;
    if (n > 7 && konci(s, 'atech')) s = s.slice(0, -5);
    else if (n > 6 && (konci(s, 'ětem') || konci(s, 'etem') || konci(s, 'atům'))) s = s.slice(0, -4);
    else {
      var hotovo = false;
      if (n > 5) for (i = 0; i < K5.length; i++) if (konci(s, K5[i])) { s = s.slice(0, -3); hotovo = true; break; }
      if (!hotovo && n > 4) for (i = 0; i < K4.length; i++) if (konci(s, K4[i])) { s = s.slice(0, -2); hotovo = true; break; }
      if (!hotovo && n > 3 && K3.indexOf(s.charAt(n - 1)) >= 0) s = s.slice(0, -1);
    }
    n = s.length;
    if (n > 5 && (konci(s, 'ov') || konci(s, 'in') || konci(s, 'ův'))) s = s.slice(0, -2);
    n = s.length;
    if (n > 1) {
      if (konci(s, 'čt')) s = s.slice(0, -2) + 'ck';
      else if (konci(s, 'št')) s = s.slice(0, -2) + 'sk';
      else {
        var c = s.charAt(n - 1);
        if (c === 'c' || c === 'č') s = s.slice(0, -1) + 'k';
        else if (c === 'z' || c === 'ž') s = s.slice(0, -1) + 'h';
      }
      n = s.length;
      if (n > 2 && s.charAt(n - 2) === 'e') s = s.slice(0, n - 2) + s.charAt(n - 1);
      n = s.length;
      if (n > 2 && s.charAt(n - 2) === 'ů') s = s.slice(0, n - 2) + 'o' + s.charAt(n - 1);
    }
    return bezDiakritiky(s);
  }
  var RE_SLOVO = /[0-9a-záčďéěíňóřšťúůýžäôĺľŕöü]+/g;
  var stemCache = Object.create(null), stemCacheN = 0;
  function kmen(w) {
    var k = stemCache[w];
    if (k !== undefined) return k;
    var f = bezDiakritiky(w);
    if (f.length < 3 || STOP[f] || /^\d+$/.test(f)) k = '';
    else k = stem(w);
    if (k && (STOP[k] || k.length < 3)) k = '';
    if (stemCacheN > 300000) { stemCache = Object.create(null); stemCacheN = 0; }
    stemCache[w] = k; stemCacheN++;
    return k;
  }
  function tokeny(text, povrch) {
    var out = [];
    var m, s = String(text || '').toLowerCase();
    RE_SLOVO.lastIndex = 0;
    while ((m = RE_SLOVO.exec(s))) {
      var w = m[0];
      if (w.length < 3 || w.length > 40) continue;
      var k = kmen(w);
      if (!k) continue;
      out.push(k);
      if (povrch) {
        var p = povrch[k];
        if (!p) povrch[k] = [w, 1];
        else if (p[0] === w) p[1]++;
        else if (--p[1] <= 0) povrch[k] = [w, 1];
      }
    }
    return out;
  }


  /* ======================================================================
     STRÁNKA A SOUKROMÍ
     ====================================================================== */
  function slugKlubu() {
    var m = /^\/boards\/([^/?#]+)/.exec(location.pathname);
    if (!m || m[1] === 'new') return null;
    try { return decodeURIComponent(m[1]).toLowerCase(); } catch (e) { return m[1].toLowerCase(); }
  }
  function omezene() { try { return JSON.parse(localStorage.getItem('hbx2-omezene')) || {}; } catch (e) { return {}; } }
  /* #nemapovat: zakladatel klubu může klub z map vyřadit značkou v záhlaví.
     Pamatujeme si to z navštívených klubů a z uložených záhlaví Sítě. */
  function nemapovat() {
    var n = nacti('nemapovat', {}) || {};
    try {
      var c = JSON.parse(localStorage.getItem('hbx2-sit')) || {};
      Object.keys(c).forEach(function (k) {
        if (k.indexOf('k:') !== 0 || !c[k]) return;
        if (/#nemapovat/i.test(String(c[k].d || '') + ' ' + String(c[k].h || ''))) n[k.slice(2)] = 1;
      });
    } catch (e) { /* nic */ }
    return n;
  }
  function zkontrolujZahlavi() {
    var slug = slugKlubu();
    if (!slug) return;
    var z = $('.board-header, .board-description, .welcome, [class*="welcome"], [class*="header-text"]');
    var text = z ? z.textContent : '';
    var n = nacti('nemapovat', {}) || {};
    var je = /#nemapovat/i.test(text);
    if (!!n[slug] !== je && z) { if (je) n[slug] = 1; else delete n[slug]; uloz('nemapovat', n); }
  }

  // obecná slovesa a výplně, které o myšlence nic neřeknou
  ('rikal rikala rikali psal psala psali napsal napsala myslel myslela videl videla chtel chtela musel musela delal delala ' +
   'slo sel sla prisel prisla rekl rekla vidim vidis taky stejne porad furt nekdo nekomu nikdo neco nic vubec celkem ' +
   'clovek lidi lide den dny tyden rok roky let mesic dnes vcera zitra rano vecer jednou dvakrat hned pak potom ' +
   'diky dik dekuju dekuji radu rada rady souhlasim souhlas uvidime ahoj zdravim pozdrav otazka pravda pravdu').split(' ').forEach(function (w) { STOP[w] = 1; });
  stemCache = Object.create(null);
  var CITLIVE = {};
  ['nemoc', 'nemocnice', 'nemocný', 'rakovina', 'nádor', 'diagnóza', 'léčba', 'chemoterapie', 'onkologie', 'operace', 'infarkt', 'mrtvice',
   'smrt', 'zemřel', 'zemřela', 'pohřeb', 'umírá', 'umírat', 'hospic', 'sebevražda', 'deprese', 'úzkost', 'psychiatr', 'psychiatrie', 'terapie',
   'dluh', 'dluhy', 'exekuce', 'exekutor', 'insolvence', 'rozvod', 'potrat', 'těhotenství', 'neplodnost', 'alkoholismus', 'závislost',
   'týrání', 'znásilnění', 'šikana', 'nevěra'].forEach(function (w) { var k = kmen(w); if (k) CITLIVE[k] = 1; });

  /* ======================================================================
     PAMĚŤ – jen čtení z databáze doplňku Paměť (IndexedDB „hbx-pamet“)
     p: {id, k, r, a, t, x}  k: {slug, nazev, n}  v: {id, k, m, q}  m: memy
     ====================================================================== */
  var dbSlib = null;
  function otevriPamet() {
    if (dbSlib) return dbSlib;
    dbSlib = new Promise(function (ok) {
      var hotovo = false;
      function nic() { if (!hotovo) { hotovo = true; dbSlib = null; ok(null); } }
      try {
        if (!window.indexedDB) return nic();
        var r = indexedDB.open('hbx-pamet');
        r.onupgradeneeded = function () { try { r.transaction.abort(); } catch (e) { /* nic */ } };
        r.onsuccess = function () {
          var d = r.result;
          if (!d.objectStoreNames.contains('p') || !d.objectStoreNames.contains('k')) { d.close(); return nic(); }
          d.onversionchange = function () { d.close(); dbSlib = null; };
          hotovo = true; ok(d);
        };
        r.onerror = function (e) { if (e && e.preventDefault) e.preventDefault(); nic(); };
        r.onblocked = nic;
        setTimeout(nic, 8000);
      } catch (e) { nic(); }
    });
    return dbSlib;
  }
  function vsechnoZ(db, store) {
    return new Promise(function (ok, chyba) {
      var t = db.transaction(store, 'readonly'), out = [];
      t.objectStore(store).openCursor().onsuccess = function (e) { var c = e.target.result; if (c) { out.push(c.value); c.continue(); } };
      t.oncomplete = function () { ok(out); };
      t.onerror = function () { chyba(t.error); };
    });
  }
  /* nejnovější příspěvky od času `od` (ISO), nejvýš `max` */
  function prispevkyOd(db, odIso, max) {
    return new Promise(function (ok, chyba) {
      var t = db.transaction('p', 'readonly'), s = t.objectStore('p'), out = [];
      if (s.indexNames.contains('t')) {
        var rng = odIso ? IDBKeyRange.lowerBound(odIso) : null;
        s.index('t').openCursor(rng, 'prev').onsuccess = function (e) {
          var c = e.target.result; if (!c) return;
          out.push(c.value);
          if (out.length < max) c.continue();
        };
      } else {
        s.openCursor().onsuccess = function (e) {
          var c = e.target.result; if (!c) return;
          var v = c.value;
          if (!odIso || (v.t && v.t >= odIso)) out.push(v);
          c.continue();
        };
      }
      t.oncomplete = function () {
        if (!s.indexNames.contains('t')) { out.sort(function (a, b) { return a.t < b.t ? 1 : -1; }); out = out.slice(0, max); }
        ok(out);
      };
      t.onerror = function () { chyba(t.error); };
    });
  }
  /* rovnoměrný vzorek starších příspěvků (pozadí: co je na Okounu běžné) */
  function vzorekPred(db, doIso, max) {
    return new Promise(function (ok, chyba) {
      var t = db.transaction('p', 'readonly'), s = t.objectStore('p'), out = [];
      if (!s.indexNames.contains('t')) {
        var krok0 = 0;
        s.openCursor().onsuccess = function (e) {
          var c = e.target.result; if (!c) return;
          if (c.value.t && c.value.t < doIso && (krok0++ % 3 === 0) && out.length < max) out.push(c.value);
          c.continue();
        };
      } else {
        var ix = s.index('t'), rng = IDBKeyRange.upperBound(doIso, true);
        ix.count(rng).onsuccess = function (e) {
          var n = e.target.result || 0;
          if (!n) return;
          var krok = Math.max(1, Math.floor(n / max));
          ix.openCursor(rng, 'prev').onsuccess = function (ev) {
            var c = ev.target.result; if (!c) return;
            out.push(c.value);
            if (out.length < max) c.advance(krok);
          };
        };
      }
      t.oncomplete = function () { ok(out); };
      t.onerror = function () { chyba(t.error); };
    });
  }
  function otiskyPro(db, ids) {
    if (!db.objectStoreNames.contains('v') || !ids.length) return Promise.resolve(new Map());
    return new Promise(function (ok) {
      var t = db.transaction('v', 'readonly'), s = t.objectStore('v'), out = new Map(), model = '';
      ids.forEach(function (id) {
        s.get(id).onsuccess = function (e) {
          var o = e.target.result;
          if (!o || !o.q) return;
          if (!model) model = o.m || '?';
          if ((o.m || '?') === model) out.set(id, o.q);
        };
      });
      t.oncomplete = function () { ok(out); };
      t.onerror = function () { ok(new Map()); };
    });
  }
  function prispevkyPodleId(db, ids) {
    return new Promise(function (ok) {
      var t = db.transaction('p', 'readonly'), s = t.objectStore('p'), out = new Map();
      ids.forEach(function (id) { s.get(String(id)).onsuccess = function (e) { if (e.target.result) out.set(String(id), e.target.result); }; });
      t.oncomplete = function () { ok(out); };
      t.onerror = function () { ok(out); };
    });
  }
  /* memy z Paměti: aspoň 3 lidé ve 3 klubech, živé v období */
  function nactiMemy(db, odMs, om) {
    if (!db.objectStoreNames.contains('m')) return Promise.resolve([]);
    return new Promise(function (ok) {
      var t = db.transaction('m', 'readonly'), out = [], start = Date.now();
      t.objectStore('m').openCursor().onsuccess = function (e) {
        var c = e.target.result; if (!c) return;
        var r = c.value;
        if (r && r.h && r.h.charAt(0) !== '_' && r.f && r.f.length >= 6 && r.au && r.au.length >= 3 && r.kl && (!odMs || r.do >= odMs)) {
          var kl = r.kl.filter(function (k) { return !om[k]; });
          if (kl.length >= 3) {
            out.push({ h: r.h, f: r.f, n: r.n, kl: kl, od: r.od, do: r.do, pr: (r.pr || []).filter(function (x) { return !om[x[1]]; }), y: r.y || {} });
            if (out.length > 600) { out.sort(function (a, b) { return b.n - a.n; }); out.length = 300; }
          }
        }
        if (Date.now() - start < 4000) c.continue();
      };
      t.oncomplete = function () { out.sort(function (a, b) { return b.n - a.n; }); ok(out.slice(0, 40)); };
      t.onerror = function () { ok(out); };
    });
  }

  /* ======================================================================
     MYŠLENKY – z toho, co má Paměť, poskládá hejna (bez jmen)
     ====================================================================== */
  function jmena(posty) {
    var kmeny = new Set(), cele = new Set();
    posty.forEach(function (p) {
      var a = String(p.a || '').toLowerCase().trim();
      if (!a) return;
      cele.add(bezDiakritiky(a));
      a.split(/[^0-9a-záčďéěíňóřšťúůýžäôĺľŕöü]+/).forEach(function (w) {
        if (w.length < 3) return;
        cele.add(bezDiakritiky(w));
        var k = kmen(w); if (k) kmeny.add(k);
      });
    });
    return { kmeny: kmeny, cele: cele };
  }
  /* přezdívky a @zmínky v ukázce zakryjeme */
  function zakryj(text, J) {
    return String(text || '').replace(/@[^\s,.:;!?]+/g, '…').replace(/[0-9A-Za-zÁČĎÉĚÍŇÓŘŠŤÚŮÝŽáčďéěíňóřšťúůýžäôĺľŕöü_]+/g, function (w) {
      return J.cele.has(bezDiakritiky(w.toLowerCase())) && /^[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ_0-9]/.test(w) ? '…' : w;
    });
  }
  function unikat(a) { var s = new Set(a); return Array.from(s); }
  function prunik(a, b) {           // dvě rostoucí pole indexů
    var i = 0, j = 0, n = 0;
    while (i < a.length && j < b.length) { if (a[i] === b[j]) { n++; i++; j++; } else if (a[i] < b[j]) i++; else j++; }
    return n;
  }
  function kosinus(a, b) {
    var s = 0, na = 0, nb = 0;
    for (var i = 0; i < a.length; i++) { s += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
    return na && nb ? s / Math.sqrt(na * nb) : 0;
  }

  function nactiData(obdobi, prubeh) {
    var dny = (OBDOBI.filter(function (o) { return o[0] === obdobi; })[0] || OBDOBI[1])[2];
    var ted = Date.now(), od = dny ? ted - dny * DEN : 0;
    var odIso = od ? new Date(od).toISOString() : '';
    var om = omezene(), nm = nemapovat(), db;
    var D = { obdobi: obdobi, od: od, ted: ted, kluby: {}, okno: [], pozadi: [], memy: [], otisky: new Map() };
    function verejny(p) { return p && p.k && !om[p.k] && !nm[p.k] && p.x && p.t && Date.parse(p.t) > 0; }
    return otevriPamet().then(function (d) {
      db = d;
      if (!db) return null;
      prubeh('Skládám mapu…');
      return Promise.all([vsechnoZ(db, 'k'), prispevkyOd(db, odIso, dny ? 40000 : 400000)]);
    }).then(function (r) {
      if (!r) return null;
      r[0].forEach(function (k) { if (!om[k.slug] && !nm[k.slug]) D.kluby[k.slug] = k; });
      var okno = r[1].filter(verejny);
      if (!dny && okno.length > 40000) {                     // 25 let: rovnoměrný výběr
        var krok = okno.length / 40000, vyb = [];
        for (var i = 0; i < 40000; i++) vyb.push(okno[Math.floor(i * krok)]);
        okno = vyb;
      }
      okno.reverse();                                          // od nejstarších
      D.okno = okno;
      D.dbOd = okno.length ? Date.parse(okno[0].t) : ted;
      if (!dny) D.od = D.dbOd;
      return Promise.all([
        dny ? vzorekPred(db, odIso, 25000) : Promise.resolve([]),
        nactiMemy(db, dny ? od : 0, om),
        otiskyPro(db, okno.slice(-20000).map(function (p) { return p.id; }))
      ]);
    }).then(function (r) {
      if (!r) return null;
      D.pozadi = r[0].filter(verejny);
      D.memy = r[1];
      D.otisky = r[2];
      D.db = db;
      return D;
    });
  }

  function analyzuj(D, prubeh) {
    var W = D.okno, B = D.pozadi, nW = W.length, nB = B.length;
    var J = jmena(W.concat(B.slice(0, 5000)));
    var klW = {}; W.forEach(function (p) { klW[p.k] = 1; });
    var A = { D: D, J: J, nW: nW, klubuW: Object.keys(klW).length, termy: new Array(nW), cas: new Float64Array(nW), au: new Uint32Array(nW), povrch: Object.create(null),
      df: new Map(), dfB: new Map(), post: new Map(), klT: new Map(), auT: new Map(), mysl: [], kluby: {} };
    var i = 0;
    function davkaW() {
      var konec = Math.min(nW, i + 2500);
      for (; i < konec; i++) {
        var p = W[i];
        A.cas[i] = Date.parse(p.t);
        A.au[i] = hash32('a:' + (p.a || '?'));
        var t = unikat(tokeny(p.x, A.povrch)).filter(function (k) { return !J.kmeny.has(k); });
        A.termy[i] = t;
        for (var j = 0; j < t.length; j++) {
          var k = t[j];
          A.df.set(k, (A.df.get(k) || 0) + 1);
          var ps = A.post.get(k); if (!ps) A.post.set(k, ps = []); ps.push(i);
          var kl = A.klT.get(k); if (!kl) A.klT.set(k, kl = new Set()); kl.add(p.k);
          var au = A.auT.get(k); if (!au) A.auT.set(k, au = new Set()); au.add(A.au[i]);
        }
      }
      if (i < nW) return chvilka().then(davkaW);
      i = 0;
      return davkaB();
    }
    A.pozT = new Array(nB);
    function davkaB() {
      var konec = Math.min(nB, i + 2500);
      for (; i < konec; i++) {
        var t = unikat(tokeny(B[i].x));
        A.pozT[i] = t;
        for (var j = 0; j < t.length; j++) A.dfB.set(t[j], (A.dfB.get(t[j]) || 0) + 1);
      }
      if (i < nB) return chvilka().then(davkaB);
      return chvilka().then(function () { return skladej(A); });
    }
    prubeh('Skládám mapu…');
    return chvilka().then(davkaW);
  }

  function lift(A, k) {
    var d = A.df.get(k) || 0, nB = A.D.pozadi.length;
    if (nB >= 300) return ((d + 1) / (A.nW + 2)) / (((A.dfB.get(k) || 0) + 1) / (nB + 2));
    return Math.log(1 + A.nW / Math.max(1, d));            // bez pozadí (25 let): vzácnost v období
  }
  function slovo(A, k) { var p = A.povrch[k]; return p ? p[0] : k; }

  function skladej(A) {
    var D = A.D, nW = A.nW, maPozadi = D.pozadi.length >= 300;
    var minDf = Math.max(3, Math.round(PRAH.prispevky / 2));
    var kand = [];
    A.df.forEach(function (d, k) {
      if (d < minDf || d / Math.max(1, nW) > 0.12) return;
      if (A.klT.get(k).size < PRAH.kluby || A.auT.get(k).size < PRAH.lide) return;
      var l = lift(A, k);
      if (maPozadi && l < 2.2) return;
      kand.push({ k: k, d: d, l: l, s: d * Math.log(1 + l) * Math.log(1 + A.klT.get(k).size) });
    });
    kand.sort(function (a, b) { return b.s - a.s; });
    kand = kand.slice(0, 160);
    var pouzito = new Set(), skupiny = [];
    kand.forEach(function (c) {
      if (pouzito.has(c.k)) return;
      var g = [c], pa = A.post.get(c.k);
      kand.forEach(function (x) {
        if (g.length >= 6 || x === c || pouzito.has(x.k)) return;
        var co = prunik(pa, A.post.get(x.k));
        if (co >= 3 && co / Math.min(c.d, x.d) >= 0.3) g.push(x);
      });
      g.forEach(function (x) { pouzito.add(x.k); });
      skupiny.push(g);
    });
    // příspěvky skupiny: obsahují hlavní slovo, nebo aspoň dvě její slova
    var mysl = [];
    skupiny.forEach(function (g) {
      var pocty = new Map();
      g.forEach(function (x) { A.post.get(x.k).forEach(function (ix) { pocty.set(ix, (pocty.get(ix) || 0) + 1); }); });
      var clenove = [];
      var hlavni = new Set(A.post.get(g[0].k));
      pocty.forEach(function (n, ix) { if (n >= 2 || (hlavni.has(ix) && g.length <= 2)) clenove.push(ix); });
      if (g.length > 2) hlavni.forEach(function (ix) { if ((pocty.get(ix) || 0) < 2 && clenove.length < 4) clenove.push(ix); });
      mysl.push({ g: g, clenove: clenove });
    });
    // totéž jinými slovy: příspěvky blízké významem (jsou-li otisky z modelu)
    if (D.otisky && D.otisky.size > 50) {
      var idx = []; D.okno.forEach(function (p, ix) { if (D.otisky.has(p.id)) idx.push(ix); });
      mysl.forEach(function (m) {
        var vek = null, n = 0;
        m.clenove.forEach(function (ix) {
          var q = D.otisky.get(D.okno[ix].id); if (!q) return;
          if (!vek) vek = new Float32Array(q.length);
          for (var j = 0; j < q.length; j++) vek[j] += q[j];
          n++;
        });
        if (!vek || n < 4) return;
        var uz = new Set(m.clenove), nove = [];
        idx.forEach(function (ix) {
          if (uz.has(ix)) return;
          if (kosinus(vek, D.otisky.get(D.okno[ix].id)) >= 0.9) nove.push(ix);
        });
        m.clenove = m.clenove.concat(nove.slice(0, Math.ceil(m.clenove.length * 0.5)));
      });
    }
    // statistiky a prahy soukromí
    mysl.forEach(function (m) {
      m.clenove.sort(function (a, b) { return a - b; });
      var kl = {}, au = new Set();
      m.clenove.forEach(function (ix) {
        var p = D.okno[ix];
        au.add(A.au[ix]);
        var z = kl[p.k] || (kl[p.k] = { n: 0, prvni: A.cas[ix] });
        z.n++;
      });
      m.kl = kl; m.nKl = Object.keys(kl).length; m.lide = au.size; m.n = m.clenove.length;
    });
    mysl = mysl.filter(function (m) { return m.nKl >= PRAH.kluby && m.lide >= PRAH.lide && m.n >= PRAH.prispevky; });
    // sloučit hejna, která jsou vlastně jedno
    mysl.sort(function (a, b) { return b.n - a.n; });
    var vysl = [];
    mysl.forEach(function (m) {
      var s = new Set(m.clenove);
      for (var j = 0; j < vysl.length; j++) {
        var o = vysl[j], co = 0;
        o.clenove.forEach(function (ix) { if (s.has(ix)) co++; });
        if (co / Math.min(o.n, m.n) > 0.3) {
          var u = new Set(o.clenove.concat(m.clenove));
          o.clenove = Array.from(u).sort(function (a, b) { return a - b; });
          o.g = o.g.concat(m.g.filter(function (x) { return !o.g.some(function (y) { return y.k === x.k; }); })).slice(0, 8);
          return;
        }
      }
      vysl.push(m);
    });
    vysl.forEach(function (m) { popisMyslenku(A, m); });
    // stejná myšlenka jinými slovy: sdílí aspoň dvě ze tří hlavních slov → jedno hejno
    for (var zmena = true; zmena;) {
      zmena = false;
      for (var x = 0; x < vysl.length && !zmena; x++) for (var y = x + 1; y < vysl.length && !zmena; y++) {
        var sa = vysl[x].slova.slice(0, 3), sb = vysl[y].slova.slice(0, 3);
        if (sa.filter(function (k) { return sb.indexOf(k) >= 0; }).length < 2) continue;
        var o = vysl[x], m2 = vysl[y];
        o.clenove = Array.from(new Set(o.clenove.concat(m2.clenove))).sort(function (a, b) { return a - b; });
        o.g = o.g.concat(m2.g.filter(function (q) { return !o.g.some(function (r) { return r.k === q.k; }); })).slice(0, 8);
        popisMyslenku(A, o);
        vysl.splice(y, 1);
        zmena = true;
      }
    }
    vysl = vysl.filter(function (m) { return m.nKl >= PRAH.kluby && m.lide >= PRAH.lide; });
    vysl.sort(function (a, b) { return b.vaha - a.vaha; });
    var skryte = new Set(nast.skryte || []);
    A.skryto = vysl.filter(function (m) { return skryte.has(m.klic); }).length;
    A.mysl = vysl.filter(function (m) { return !skryte.has(m.klic); }).slice(0, 14);
    return pridejMemy(A).then(function () { return A; });
  }

  function popisMyslenku(A, m) {
    var D = A.D;
    // znovu spočítat (po sloučení)
    var kl = {}, au = new Set(), cit = 0, tf = new Map();
    m.clenove.forEach(function (ix) {
      var p = D.okno[ix];
      au.add(A.au[ix]);
      var z = kl[p.k] || (kl[p.k] = { n: 0, prvni: A.cas[ix] });
      z.n++;
      var t = A.termy[ix], ma = false;
      for (var j = 0; j < t.length; j++) { tf.set(t[j], (tf.get(t[j]) || 0) + 1); if (CITLIVE[t[j]]) ma = true; }
      if (ma) cit++;
    });
    m.kl = kl; m.nKl = Object.keys(kl).length; m.lide = au.size; m.n = m.clenove.length;
    // slova, podle kterých se myšlenka pozná
    var sl = [];
    tf.forEach(function (n, k) {
      if (n < 2 || A.J.kmeny.has(k)) return;
      var podil = n / m.n;
      if (podil < 0.12) return;
      sl.push({ k: k, s: n * Math.log(1 + lift(A, k)) });
    });
    sl.sort(function (a, b) { return b.s - a.s; });
    m.slova = sl.slice(0, 6).map(function (x) { return x.k; });
    if (!m.slova.length) m.slova = m.g.map(function (x) { return x.k; }).slice(0, 4);
    m.nazev = m.slova.slice(0, 3).map(function (k) { return slovo(A, k); }).join(' · ');
    m.klic = m.slova.slice(0, 3).slice().sort().join('+');
    m.osobni = m.slova.slice(0, 4).some(function (k) { return CITLIVE[k]; }) || cit / Math.max(1, m.n) >= 0.25;
    // kdy: první a poslední, trend
    var t0 = D.od || A.cas[0], t1 = D.ted, rozp = Math.max(DEN / 24, t1 - t0);
    var hranice = t0 + rozp * 0.6, pozde = 0, vse = 0, celkPozde = 0;
    m.clenove.forEach(function (ix) { if (A.cas[ix] >= hranice) pozde++; vse++; });
    for (var i = 0; i < A.nW; i++) if (A.cas[i] >= hranice) celkPozde++;
    var cekane = vse * (celkPozde / Math.max(1, A.nW));
    var pomer = cekane ? pozde / cekane : 1;
    m.trend = pomer > 1.35 ? 'sílí' : pomer < 0.7 ? 'slábne' : 'drží se';
    m.prvni = A.cas[m.clenove[0]]; m.posledni = A.cas[m.clenove[m.clenove.length - 1]];
    // průběh v čase (30 dílků)
    var R = 30, rada = new Array(R).fill(0), celk = new Array(R).fill(0);
    for (i = 0; i < A.nW; i++) celk[Math.min(R - 1, Math.max(0, Math.floor((A.cas[i] - t0) / rozp * R)))]++;
    m.clenove.forEach(function (ix) { rada[Math.min(R - 1, Math.max(0, Math.floor((A.cas[ix] - t0) / rozp * R)))]++; });
    m.rada = rada; m.radaCelk = celk; m.t0 = t0; m.t1 = t1;
    // pořadí klubů (šíření)
    m.poradi = Object.keys(kl).sort(function (a, b) { return kl[a].prvni - kl[b].prvni; });
    m.vaha = m.n * Math.log(1 + m.nKl) * (m.trend === 'sílí' ? 1.3 : 1);
    // vrací se? (stejná slova v dřívějších vlnách)
    m.ozvena = ozvena(A, m);
    // ukázky: tři kluby, nejnovější, věta s nejvíc slovy myšlenky
    m.ukazky = [];
    if (!m.osobni) {
      var vid = {}, slS = new Set(m.slova);
      for (i = m.clenove.length - 1; i >= 0 && m.ukazky.length < 3; i--) {
        var ix = m.clenove[i], p = D.okno[ix];
        if (vid[p.k]) continue;
        var veta = nejlepsiVeta(p.x, slS);
        if (!veta) continue;
        vid[p.k] = 1;
        m.ukazky.push({ text: zakryj(veta, A.J), k: p.k, t: A.cas[ix], id: p.id });
      }
    }
  }
  function nejlepsiVeta(text, slS) {
    var vety = String(text || '').replace(/\s+/g, ' ').split(/(?<=[.!?…])\s+/);
    var best = '', bs = -1;
    vety.forEach(function (v) {
      if (v.length < 12) return;
      var s = 0; tokeny(v).forEach(function (k) { if (slS.has(k)) s++; });
      if (s > bs || (s === bs && v.length < best.length)) { bs = s; best = v; }
    });
    return best ? zkrat(best, 150) : '';
  }
  /* Vrací se myšlenka? Ve vzorku starších příspěvků hledá měsíce, kdy se
     o tomtéž psalo výrazně víc než jindy; aspoň dva různé roky = vrací se. */
  function ozvena(A, m) {
    // Vrací se myšlenka? V dřívějších letech hledá roky, kdy se o tomtéž
    // psalo výrazně častěji než obvykle (podíl na všem, co je z toho roku
    // v Paměti – funguje i s řídkými ukázkami z různých let).
    var sl = m.slova.slice(0, 4), min = Math.min(2, sl.length);
    var tot = {}, hit = {}, T = 0, H = 0, hranice = A.D.ted - 60 * DEN;
    function zapocti(t, terms) {
      var y = new Date(t).getFullYear(), n = 0;
      tot[y] = (tot[y] || 0) + 1; T++;
      for (var j = 0; j < sl.length; j++) if (terms.indexOf(sl[j]) >= 0) n++;
      if (n >= min) { hit[y] = (hit[y] || 0) + 1; H++; }
    }
    var B = A.D.pozadi, i;
    for (i = 0; i < B.length; i++) if (A.pozT && A.pozT[i]) zapocti(Date.parse(B[i].t), A.pozT[i]);
    for (i = 0; i < A.nW; i++) if (A.cas[i] < hranice) zapocti(A.cas[i], A.termy[i]);
    if (T < 200 || H < 4) return null;
    var podil = H / T, letos = new Date(A.D.ted).getFullYear();
    var roky = Object.keys(hit).filter(function (y) { return +y < letos && hit[y] >= 2 && (tot[y] || 0) >= 15 && hit[y] / tot[y] >= podil * 2; }).map(Number).sort();
    return roky.length >= 2 ? roky : null;
  }

  function pridejMemy(A) {
    var D = A.D, rok = new Date().getFullYear();
    var memy = D.memy.filter(function (r) { return !/\d{4,}/.test(r.f); });
    memy.forEach(function (r) {
      var y = 0; Object.keys(r.y).forEach(function (x) { if (!D.od || +x >= new Date(D.od).getFullYear()) y += r.y[x]; });
      r.ted = y; r.rok = rok;
    });
    memy.sort(function (a, b) { return b.ted - a.ted || b.n - a.n; });
    A.memy = memy.slice(0, 6).map(function (r) {
      return { typ: 'mem', klic: 'm:' + r.h, nazev: '„' + zkrat(r.f, 40) + '“', f: r.f, n: r.n, kl: r.kl, od: r.od, do: r.do, pr: r.pr, y: r.y };
    });
    // myšlenka, která je jen memem v jiných šatech, se ukáže jako mem
    A.memy.forEach(function (r) {
      var km = unikat(tokeny(r.f));
      A.mysl = A.mysl.filter(function (m) { return m.slova.slice(0, 3).filter(function (k) { return km.indexOf(k) >= 0; }).length < 2; });
    });
    // ukázky memů (věty z příkladů, bez jmen)
    var ids = []; A.memy.forEach(function (m) { m.pr.slice(0, 4).forEach(function (x) { ids.push(String(x[0])); }); });
    if (!ids.length) return Promise.resolve();
    return prispevkyPodleId(D.db, ids).then(function (mapa) {
      A.memy.forEach(function (m) {
        m.ukazky = [];
        m.pr.forEach(function (x) {
          var p = mapa.get(String(x[0])); if (!p || m.ukazky.length >= 3) return;
          var s = String(p.x || ''), ix = bezDiakritiky(s.toLowerCase()).indexOf(bezDiakritiky(m.f.toLowerCase()).slice(0, 12));
          var kus = ix >= 0 ? s.slice(Math.max(0, ix - 50), ix + 100) : s.slice(0, 140);
          m.ukazky.push({ text: zakryj(zkrat(kus, 150), A.J), k: x[1], t: Date.parse(p.t), id: p.id });
        });
        // s kterými myšlenkami souvisí (stejné kluby)
        m.souvisi = A.mysl.filter(function (t) { return m.kl.filter(function (k) { return t.kl[k]; }).length >= 2; }).map(function (t) { return t.klic; });
      });
    });
  }

  /* hledaná myšlenka (z Paměti „ukázat v síti“) – stejná pravidla */
  function myslenkaZDotazu(A, dotaz) {
    var sl = unikat(tokeny(dotaz)).slice(0, 6);
    if (!sl.length) return null;
    var pocty = new Map();
    sl.forEach(function (k) { (A.post.get(k) || []).forEach(function (ix) { pocty.set(ix, (pocty.get(ix) || 0) + 1); }); });
    var min = sl.length >= 3 ? 2 : 1, clen = [];
    pocty.forEach(function (n, ix) { if (n >= min) clen.push(ix); });
    if (!clen.length) return { prazdna: true, nazev: dotaz };
    var m = { g: sl.map(function (k) { return { k: k }; }), clenove: clen.sort(function (a, b) { return a - b; }), hledana: true };
    popisMyslenku(A, m);
    if (m.nKl < PRAH.kluby || m.lide < PRAH.lide) return { prazdna: true, nazev: dotaz };
    m.nazev = sl.map(function (k) { return slovo(A, k); }).join(' · ');
    m.klic = 'q:' + sl.join('+');
    return m;
  }

  /* profil klubu (slova typická pro klub) → kluby, které píšou o podobném */
  function profilyKlubu(A, slugy) {
    var D = A.D, prof = {}, N = A.nW + D.pozadi.length;
    slugy.forEach(function (s) { prof[s] = new Map(); });
    function pridej(s, t) { var m = prof[s]; if (!m) return; for (var j = 0; j < t.length; j++) m.set(t[j], (m.get(t[j]) || 0) + 1); }
    D.okno.forEach(function (p, ix) { pridej(p.k, A.termy[ix]); });
    D.pozadi.forEach(function (p, ix) { pridej(p.k, A.pozT[ix] || []); });
    var out = {};
    slugy.forEach(function (s) {
      var arr = [];
      prof[s].forEach(function (n, k) {
        if (n < 2 || A.J.kmeny.has(k)) return;
        var d = (A.df.get(k) || 0) + (A.dfB.get(k) || 0);
        arr.push([k, n * Math.log(1 + N / Math.max(1, d))]);
      });
      arr.sort(function (a, b) { return b[1] - a[1]; });
      arr = arr.slice(0, 150);
      var norm = Math.sqrt(arr.reduce(function (x, y) { return x + y[1] * y[1]; }, 0)) || 1;
      var m = new Map(); arr.forEach(function (x) { m.set(x[0], x[1] / norm); });
      out[s] = m;
    });
    return out;
  }
  function podobnost(a, b) {
    if (!a || !b) return 0;
    var s = 0; if (a.size > b.size) { var t = a; a = b; b = t; }
    a.forEach(function (v, k) { var w = b.get(k); if (w) s += v * w; });
    return s;
  }

  /* ======================================================================
     MAPA – rozmístění klubů a myšlenek
     ====================================================================== */
  function postavMapu(A, rezim, stred) {
    var D = A.D, uzly = [], hrany = [], poId = {};
    function uzel(u) { poId[u.id] = u; uzly.push(u); return u; }
    var mysl = A.mysl.slice(), memy = (A.memy || []).slice();
    if (A.hledana && !A.hledana.prazdna && !mysl.some(function (m) { return m.klic === A.hledana.klic; })) mysl.unshift(A.hledana);
    if (rezim === 'klub' && stred) {
      mysl = mysl.filter(function (m) { return m.kl[stred]; });
      memy = memy.filter(function (m) { return m.kl.indexOf(stred) >= 0; });
    }
    var aktivita = {};
    D.okno.forEach(function (p) { aktivita[p.k] = (aktivita[p.k] || 0) + 1; });
    var kl = new Set();
    if (stred && D.kluby[stred]) kl.add(stred);
    mysl.forEach(function (m) { Object.keys(m.kl).sort(function (a, b) { return m.kl[b].n - m.kl[a].n; }).slice(0, 14).forEach(function (s) { kl.add(s); }); });
    memy.forEach(function (m) { m.kl.forEach(function (s) { if (kl.has(s) || aktivita[s]) kl.add(s); }); });
    if (rezim !== 'klub') {
      Object.keys(aktivita).sort(function (a, b) { return aktivita[b] - aktivita[a]; }).forEach(function (s) { if (kl.size < 36) kl.add(s); });
    }
    var slugy = Array.from(kl).slice(0, 64);
    var prof = profilyKlubu(A, slugy);
    slugy.forEach(function (s, i) {
      var k = D.kluby[s] || {};
      var a = i / slugy.length * Math.PI * 2;
      uzel({ id: 'k:' + s, typ: 'klub', slug: s, nazev: k.nazev || hezkyNazev(s), n: aktivita[s] || 0, x: Math.cos(a) * 260, y: Math.sin(a) * 200, stred: s === stred });
    });
    // kluby, které píšou o podobném (nejbližší sousedé)
    var sousede = {};
    slugy.forEach(function (a) {
      var nej = [];
      slugy.forEach(function (b) { if (a !== b) { var p = podobnost(prof[a], prof[b]); if (p > 0.06) nej.push([b, p]); } });
      nej.sort(function (x, y) { return y[1] - x[1]; });
      sousede[a] = nej.slice(0, 3);
      nej.slice(0, 3).forEach(function (x) {
        if (a < x[0] || !sousede[x[0]] || !sousede[x[0]].some(function (y) { return y[0] === a; })) hrany.push({ a: poId['k:' + a], b: poId['k:' + x[0]], typ: 'podobne', w: x[1] });
      });
    });
    // kraje: kluby propojené podobností
    var kraj = {};
    slugy.forEach(function (s) { kraj[s] = s; });
    for (var it = 0; it < 6; it++) slugy.forEach(function (s) {
      var hl = {}; hl[kraj[s]] = 0.2;
      (sousede[s] || []).forEach(function (x) { if (x[1] > 0.12) hl[kraj[x[0]]] = (hl[kraj[x[0]]] || 0) + x[1]; });
      kraj[s] = Object.keys(hl).sort(function (a, b) { return hl[b] - hl[a] || (a < b ? -1 : 1); })[0];
    });
    var kraje = {};
    slugy.forEach(function (s) { (kraje[kraj[s]] || (kraje[kraj[s]] = [])).push(s); });
    var seznamKraju = Object.keys(kraje).filter(function (k) { return kraje[k].length >= 3; }).map(function (k) {
      var souc = new Map();
      kraje[k].forEach(function (s) { prof[s].forEach(function (v, t) { souc.set(t, (souc.get(t) || 0) + v); }); });
      var sl = Array.from(souc.entries()).filter(function (x) { return !CITLIVE[x[0]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 2).map(function (x) { return slovo(A, x[0]); });
      return { kluby: kraje[k], nazev: sl.join(' a ') };
    });
    // myšlenky a memy
    mysl.forEach(function (m) {
      var u = uzel({ id: 'm:' + m.klic, typ: m.osobni ? 'osobni' : 'mysl', m: m, x: 0, y: 0 });
      var sx = 0, sy = 0, n = 0;
      Object.keys(m.kl).forEach(function (s) {
        var k = poId['k:' + s]; if (!k) return;
        hrany.push({ a: u, b: k, typ: 'mysl', w: m.kl[s].n });
        sx += k.x; sy += k.y; n++;
      });
      u.x = n ? sx / n + (Math.random() - .5) * 20 : 0; u.y = n ? sy / n + (Math.random() - .5) * 20 : 0;
    });
    memy.forEach(function (m) {
      var u = uzel({ id: 'e:' + m.klic, typ: 'mem', m: m, x: 0, y: 0 });
      var n = 0, sx = 0, sy = 0;
      m.kl.forEach(function (s) { var k = poId['k:' + s]; if (!k) return; hrany.push({ a: u, b: k, typ: 'mem', w: 1 }); sx += k.x; sy += k.y; n++; });
      if (n < 2) { uzly.pop(); hrany = hrany.filter(function (h) { return h.a !== u; }); return; }
      u.x = sx / n; u.y = sy / n;
    });
    rozmisti(uzly, hrany, rezim === 'klub' ? poId['k:' + stred] : null);
    return { uzly: uzly, hrany: hrany, poId: poId, kraje: seznamKraju, mysl: mysl, memy: memy, slugy: slugy };
  }
  function rozmisti(uzly, hrany, pevny) {
    if (pevny) { pevny.x = 0; pevny.y = 0; }
    var n = uzly.length;
    // přibližný „osobní prostor“ uzlu včetně popisku
    uzly.forEach(function (u) {
      u.rr = u.typ === 'klub' ? 26 + Math.min(40, (u.nazev || '').length * 2.2) : u.typ === 'mysl' ? 48 + Math.min(60, ((u.m && u.m.nazev) || '').length * 2.4) : 44;
    });
    for (var krok = 0; krok < 500; krok++) {
      var t = 1 - krok / 500, fx = new Float32Array(n), fy = new Float32Array(n);
      for (var i = 0; i < n; i++) {
        var a = uzly[i]; a._i = i;
        for (var j = i + 1; j < n; j++) {
          var b = uzly[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy + 30;
          var d = Math.sqrt(d2), sila = 16000 / d2;
          var min = (a.rr + b.rr) * 0.8;
          if (d < min) sila += (min - d) * 0.35;
          fx[i] += dx / d * sila; fy[i] += dy / d * sila; fx[j] -= dx / d * sila; fy[j] -= dy / d * sila;
        }
        fx[i] -= a.x * 0.008; fy[i] -= a.y * 0.011;
      }
      hrany.forEach(function (h) {
        var a = h.a, b = h.b, dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
        var delka = h.typ === 'podobne' ? 210 - h.w * 120 : h.typ === 'mysl' ? 150 : 190;
        var k = h.typ === 'podobne' ? 0.015 + h.w * 0.05 : h.typ === 'mysl' ? 0.015 + Math.min(0.04, h.w * 0.006) : 0.008;
        var s = (d - delka) * k;
        fx[a._i] += dx / d * s; fy[a._i] += dy / d * s; fx[b._i] -= dx / d * s; fy[b._i] -= dy / d * s;
      });
      for (i = 0; i < n; i++) {
        if (uzly[i] === pevny) continue;
        var mx = Math.max(-40, Math.min(40, fx[i])), my = Math.max(-40, Math.min(40, fy[i]));
        uzly[i].x += mx * (0.2 + t * 0.8); uzly[i].y += my * (0.2 + t * 0.8);
      }
    }
  }

  /* ======================================================================
     VZHLED (proměnné --hb-* z okoun-kapybara.css, s náhradními hodnotami)
     oranžová = kluby (Síť), tyrkysová = myšlenky (Paměť), jantarová = vrací se
     ====================================================================== */
  var CSS = [
    '.hbh{--hbh-m:#11806e;--hbh-m2:rgba(17,128,110,.16);--hbh-o:#b77908;--hbh-k:#d9661c;--hbh-reg:rgba(0,0,0,.035);--hbh-ink:var(--hb-ink,#1b2530);--hbh-ink3:var(--hb-ink-3,#6b7785);--hbh-line:var(--hb-line,rgba(0,0,0,.12));--hbh-bg:var(--hb-surface,#fff);',
    'position:relative;display:flex;flex-direction:column;min-height:0;height:100%;color:var(--hbh-ink);font:14px/1.45 var(--hb-font-ui,system-ui,sans-serif);background:var(--hbh-bg)}',
    'html[data-theme="dark"] .hbh,html.dark .hbh{--hbh-k:#ff8a3d;--hbh-m:#3fc1a8;--hbh-m2:rgba(63,193,168,.18);--hbh-o:#f2b84b;--hbh-reg:rgba(255,255,255,.035)}',
    '@media (prefers-color-scheme:dark){html:not([data-theme="light"]) .hbh{--hbh-k:#ff8a3d;--hbh-m:#3fc1a8;--hbh-m2:rgba(63,193,168,.18);--hbh-o:#f2b84b;--hbh-reg:rgba(255,255,255,.035)}}',
    '.hbh [hidden]{display:none!important}',
    '.hbh__hlava{flex:none;display:flex;align-items:center;gap:10px;padding:8px 14px;border-bottom:1px solid var(--hbh-line)}',
    '.hbh__veta{flex:1;min-width:0;color:var(--hbh-ink3);font-size:.9rem}.hbh__veta b{color:var(--hbh-ink)}.hbh__veta q{color:var(--hbh-m);font-weight:650;quotes:"„" "“"}',
    '.hbh__seg{flex:none;display:flex;border:1px solid var(--hbh-line);border-radius:999px;overflow:hidden}',
    '.hbh__seg button{border:0;background:none;padding:4px 11px;color:var(--hbh-ink3);font:500 .8rem/1.2 inherit;cursor:pointer}',
    '.hbh__seg button[aria-pressed="true"]{background:var(--hbh-m2);color:var(--hbh-ink)}',
    '.hbh__ikona{flex:none;border:0;background:none;color:var(--hbh-ink3);font-size:1rem;cursor:pointer;padding:2px 6px;border-radius:8px}.hbh__ikona:hover{background:var(--hbh-m2)}',
    '.hbh__plocha{position:relative;flex:1;min-height:0;overflow:hidden}',
    '.hbh__svg{display:block;width:100%;height:100%;cursor:grab;touch-action:none;user-select:none}',
    '.hbh__svg.hbh--tah{cursor:grabbing}',
    '.hbh__svg text{paint-order:stroke;stroke:var(--hbh-bg);stroke-width:4px;stroke-linejoin:round;font-family:inherit}',
    '.hbh__kraj{fill:var(--hbh-reg)}.hbh__kraj-t{fill:var(--hbh-ink3);opacity:.7;font-size:10.5px;letter-spacing:.12em;text-transform:uppercase}',
    '.hbh__h{fill:none;stroke-linecap:round}',
    '.hbh__h--podobne{stroke:var(--hbh-ink3);stroke-dasharray:2 5;opacity:.28}',
    '.hbh__h--mysl{stroke:var(--hbh-m);opacity:.26}.hbh__h--osobni{stroke:var(--hbh-ink3);opacity:.18}',
    '.hbh__h--mem{stroke:var(--hbh-m);stroke-dasharray:2 5;opacity:.3}',
    '.hbh--vyber .hbh__h{opacity:.08}.hbh--vyber .hbh__h.hbh-on{opacity:.85}',
    '.hbh__k circle{fill:var(--hbh-line);stroke:var(--hbh-ink3);stroke-width:1;transition:fill .25s}',
    '.hbh__k text{fill:var(--hbh-ink3);font-size:12px;text-anchor:middle}',
    '.hbh__k.hbh__k--stred circle{stroke:var(--hbh-k);stroke-width:3}',
    '.hbh__k.hbh-on circle{fill:var(--hbh-k);stroke:var(--hbh-k)}.hbh__k.hbh-on text{fill:var(--hbh-ink);font-weight:600}',
    '.hbh--vyber .hbh__k:not(.hbh-on){opacity:.55}',
    '.hbh__u{cursor:pointer}.hbh__u:focus{outline:none}.hbh__u:focus-visible .hbh__jadro{stroke:var(--hbh-ink);stroke-width:2}',
    '.hbh__zare{fill:var(--hbh-m);opacity:.14}.hbh__jadro{fill:var(--hbh-m)}.hbh__znak{fill:var(--hbh-bg);stroke:none!important;text-anchor:middle;font-weight:700}',
    '.hbh__oz{fill:none;stroke:var(--hbh-o);stroke-width:2.5;stroke-dasharray:6 4}',
    '.hbh__nazev{fill:var(--hbh-m);font-weight:700;font-size:13.5px;text-anchor:middle}.hbh__pod{fill:var(--hbh-ink3);font-size:11px;text-anchor:middle}',
    '.hbh__u--mem .hbh__jadro{fill:var(--hbh-bg);stroke:var(--hbh-m);stroke-width:2.2;stroke-dasharray:3 3}.hbh__u--mem .hbh__znak{fill:var(--hbh-m)}',
    '.hbh__u--osobni .hbh__jadro{fill:none;stroke:var(--hbh-ink3);stroke-width:1.5;stroke-dasharray:2 3}.hbh__u--osobni .hbh__nazev{fill:var(--hbh-ink3);font-weight:400}',
    '.hbh--vyber .hbh__u:not(.hbh-on){opacity:.4}',
    '.hbh__u.hbh-on .hbh__zare{opacity:.24}',
    '.hbh__poradi circle{fill:var(--hbh-m)}.hbh__poradi text{fill:var(--hbh-bg);stroke:none!important;font-size:11px;font-weight:700;text-anchor:middle}.hbh__poradi .hbh__den{fill:var(--hbh-m);stroke:var(--hbh-bg)!important;font-weight:500}',
    '.hbh__karta{position:absolute;right:12px;top:12px;bottom:12px;width:min(370px,44%);overflow:auto;padding:14px 16px;border:1px solid var(--hbh-line);border-left:3px solid var(--hbh-m);border-radius:12px;background:var(--hbh-bg);box-shadow:0 14px 40px -18px rgba(0,0,0,.45);font-size:.86rem}',
    '.hbh__karta--mem{border-left-style:dashed}.hbh__karta--osobni{border-left-color:var(--hbh-ink3)}',
    '.hbh__typ{color:var(--hbh-m);font-size:.7rem;letter-spacing:.08em;font-weight:700;text-transform:uppercase}',
    '.hbh__karta h3{margin:3px 0 4px;font-size:1.2rem;line-height:1.25}',
    '.hbh__meta{color:var(--hbh-ink3)}',
    '.hbh__sekce{margin-top:10px;padding-top:9px;border-top:1px solid var(--hbh-line)}',
    '.hbh__sekce>b{display:block;margin-bottom:4px;color:var(--hbh-ink3);font-size:.7rem;letter-spacing:.05em;text-transform:uppercase}',
    '.hbh__cip{display:inline-block;margin:2px 4px 2px 0;padding:1px 8px;border:1px solid var(--hbh-line);border-radius:999px;font-size:.8rem}',
    '.hbh__klub{display:flex;justify-content:space-between;gap:8px;padding:1px 0;color:inherit;text-decoration:none}.hbh__klub:hover span:first-child{text-decoration:underline}.hbh__klub span:last-child{color:var(--hbh-ink3)}',
    '.hbh__citat{display:block;margin:6px 0;padding:1px 0 1px 9px;border-left:2px solid var(--hbh-line);color:inherit;font-family:var(--hb-font-read,inherit);font-style:italic;text-decoration:none}',
    '.hbh__citat small{display:block;font-style:normal;color:var(--hbh-ink3);font-size:.74rem}a.hbh__citat:hover{border-left-color:var(--hbh-m)}',
    '.hbh__oz-t{color:var(--hbh-o);font-weight:600}',
    '.hbh__akce{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}',
    '.hbh__tl{border:1px solid var(--hbh-line);border-radius:8px;background:none;padding:4px 10px;color:inherit;font:500 .8rem/1.3 inherit;cursor:pointer}.hbh__tl:hover{border-color:var(--hbh-m)}.hbh__tl--hl{border-color:var(--hbh-m);background:var(--hbh-m2)}',
    '.hbh__zavrit{position:absolute;right:8px;top:6px;border:0;background:none;color:var(--hbh-ink3);cursor:pointer;font-size:1rem}',
    '.hbh__pata{flex:none;border-top:1px solid var(--hbh-line);padding:8px 14px 9px}',
    '.hbh__osa{display:flex;align-items:center;gap:12px}',
    '.hbh__hraj{flex:none;width:32px;height:32px;border-radius:50%;border:1.5px solid var(--hbh-m);background:none;color:var(--hbh-m);cursor:pointer;font-size:.8rem}',
    '.hbh__hraj:disabled{opacity:.35;cursor:default}',
    '.hbh__krivka{flex:1;min-width:0;height:40px}',
    '.hbh__radek{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:6px;font-size:.74rem;color:var(--hbh-ink3)}',
    '.hbh__radek button{border:0;background:none;color:var(--hbh-m);font:inherit;cursor:pointer;padding:0}',
    '.hbh__leg{display:flex;gap:14px;flex-wrap:wrap}.hbh__leg span{white-space:nowrap}.hbh__leg .m{color:var(--hbh-m)}.hbh__leg .o{color:var(--hbh-o)}',
    '.hbh__zprava{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:30px;text-align:center;color:var(--hbh-ink3)}',
    '.hbh__zprava p{max-width:480px;margin:0}',
    '.hbh__info{position:absolute;left:12px;top:12px;max-width:440px;padding:14px 16px;border:1px solid var(--hbh-line);border-radius:12px;background:var(--hbh-bg);box-shadow:0 14px 40px -18px rgba(0,0,0,.45);font-size:.84rem}',
    '.hbh__info ul{margin:6px 0 0;padding-left:18px}.hbh__info li{margin:3px 0}',
    /* vrstva v okně Sítě (kapybara+) */
    '.hbx-sit.hbh-sit-on .hbx-sit__plocha>:not(.hbh-vrstva){visibility:hidden!important}',
    '.hbh-vrstva{position:absolute;inset:0;z-index:5}',
    '.hbx-sit__lista .hbh-prepinac[aria-pressed="true"]{border-color:#3fc1a8!important;box-shadow:inset 0 -2px 0 #3fc1a8}',
    /* samostatné okno */
    '.hbh-okno{position:fixed;z-index:1402;display:flex;flex-direction:column;min-width:420px;min-height:320px;max-width:calc(100vw - 16px);max-height:calc(100vh - 16px);overflow:hidden;resize:both;border:1px solid var(--hb-line-strong,rgba(0,0,0,.18));border-radius:16px;background:var(--hb-surface,#fff);box-shadow:0 30px 60px -20px rgba(0,0,0,.45)}',
    '.hbh-okno[hidden]{display:none!important}',
    '.hbh-okno__lista{flex:none;display:flex;align-items:center;gap:6px;padding:6px 8px 6px 14px;border-top:3px solid #3fc1a8;border-bottom:1px solid var(--hb-line,rgba(0,0,0,.1));cursor:grab;user-select:none;touch-action:none;color:var(--hb-ink,#1b2530);font:700 .92rem/1.2 var(--hb-font-ui,system-ui,sans-serif)}',
    '.hbh-okno__lista span{flex:1}.hbh-okno__lista button{border:0;background:none;color:inherit;cursor:pointer;font-size:1rem;padding:2px 8px;border-radius:8px}',
    '.hbh-okno__telo{flex:1;min-height:0}',
    '.hbh-btn{display:flex;align-items:center;justify-content:center;border:1px solid var(--hb-line,rgba(0,0,0,.12));background:var(--hb-surface,#fff);color:var(--hb-ink,#1b1d22);font:600 18px/1 system-ui,sans-serif;cursor:pointer}',
    '.hbh-btn[hidden]{display:none!important}',
    '@media print{.hbh-okno,.hbh-btn,.hbh-vrstva{display:none!important}}',
    '@media (prefers-reduced-motion:reduce){.hbh__k circle{transition:none}}'
  ].join('\n');
  function pridejStyl() {
    if (document.getElementById('hbh-styl')) return;
    var s = el('style'); s.id = 'hbh-styl'; s.textContent = CSS;
    (document.head || html).appendChild(s);
  }

  /* ======================================================================
     POHLED – jedna mapa (ve vrstvě Sítě, nebo v samostatném okně)
     ====================================================================== */
  var analyzy = {};
  function ziskejAnalyzu(obdobi, prubeh) {
    var c = analyzy[obdobi];
    if (c && Date.now() - c.cas < 10 * 60000) return c.slib;
    var slib = nactiData(obdobi, prubeh).then(function (D) { return D ? analyzuj(D, prubeh) : null; });
    analyzy[obdobi] = { cas: Date.now(), slib: slib };
    slib.catch(function () { delete analyzy[obdobi]; });
    return slib;
  }

  var V = null;
  /* Když je ve zvoleném období v Paměti málo dat, mapa sama sáhne po delším
     období a poctivě řekne proč. */
  function ziskejSRozsirenim(obdobi) {
    var poradi = OBDOBI.map(function (o) { return o[0]; }), i = Math.max(0, poradi.indexOf(obdobi)), malo = null;
    function zkus(j) {
      return ziskejAnalyzu(poradi[j], function () {}).then(function (A) {
        if (!A) return null;
        var n = A.mysl.filter(function (m) { return !m.osobni; }).length;
        if (j === i) malo = { n: A.nW, kluby: A.klubuW };
        if (n || j >= poradi.length - 1) {
          A.obdobiSkutecne = poradi[j];
          A.rozsireni = j > i ? { z: poradi[i], malo: malo } : null;
          return A;
        }
        return zkus(j + 1);
      });
    }
    return zkus(i);
  }
  function vytvorPohled(kontejner, vSiti) {
    var root = el('div', 'hbh');
    var hlava = el('div', 'hbh__hlava');
    var veta = el('div', 'hbh__veta', '');
    hlava.appendChild(veta);
    var segPohled = el('div', 'hbh__seg');
    segPohled.setAttribute('role', 'group'); segPohled.setAttribute('aria-label', 'Rozsah mapy');
    [['klub', 'kolem klubu'], ['vse', 'celý Okoun']].forEach(function (x) {
      var b = tlac('', x[1], x[0] === 'klub' ? 'Myšlenky, které se týkají klubu, ve kterém jsi' : 'Všechny kluby z tvé Paměti, podobné kluby blízko sebe', function () {
        nast.pohled = x[0]; ulozNast(); obnovTlacitka(); kresliMapu();
      });
      b.setAttribute('data-h', x[0]);
      segPohled.appendChild(b);
    });
    hlava.appendChild(segPohled);
    hlava.appendChild(tlac('hbh__ikona', 'ⓘ', 'Jak číst mapu a co ukazuje', function () { V.info.hidden = !V.info.hidden; }));
    root.appendChild(hlava);

    var plocha = el('div', 'hbh__plocha');
    var svg = sv('svg', { 'class': 'hbh__svg', role: 'img', 'aria-label': 'Mapa myšlenek napříč kluby' }, plocha);
    var svet = sv('g', null, svg);
    var karta = el('div', 'hbh__karta'); karta.hidden = true; karta.setAttribute('aria-live', 'polite');
    var zpr = el('div', 'hbh__zprava'); zpr.hidden = true;
    var info = el('div', 'hbh__info'); info.hidden = true;
    kresliInfo(info);
    plocha.appendChild(karta); plocha.appendChild(zpr); plocha.appendChild(info);
    root.appendChild(plocha);

    var pata = el('div', 'hbh__pata');
    var osa = el('div', 'hbh__osa');
    var hraj = tlac('hbh__hraj', '▶', 'Přehrát, v jakém pořadí se myšlenka objevovala v klubech', function () { prehraj(); });
    var krivka = sv('svg', { 'class': 'hbh__krivka', preserveAspectRatio: 'none' });
    var segObd = el('div', 'hbh__seg');
    segObd.setAttribute('role', 'group'); segObd.setAttribute('aria-label', 'Období');
    OBDOBI.forEach(function (o) {
      var b = tlac('', o[1], 'Období: ' + o[1], function () { nast.obdobi = o[0]; ulozNast(); obnovTlacitka(); obnov(); });
      b.setAttribute('data-o', o[0]);
      segObd.appendChild(b);
    });
    osa.appendChild(hraj); osa.appendChild(krivka); osa.appendChild(segObd);
    var radek = el('div', 'hbh__radek');
    var pokryti = el('span', null, '');
    var leg = el('span', 'hbh__leg');
    [['', '● klub'], ['m', '✦ myšlenka'], ['m', '∞ mem'], ['o', '◌ vrací se po letech'], ['', '┄ píšou o podobném']].forEach(function (x) { leg.appendChild(el('span', x[0], x[1])); });
    radek.appendChild(pokryti); radek.appendChild(leg);
    pata.appendChild(osa); pata.appendChild(radek);
    root.appendChild(pata);
    kontejner.appendChild(root);

    V = { root: root, kontejner: kontejner, vSiti: vSiti, veta: veta, segPohled: segPohled, segObd: segObd, svg: svg, svet: svet, karta: karta, zpr: zpr, info: info,
      hraj: hraj, krivka: krivka, pokryti: pokryti, v: { k: 1, x: 0, y: 0 }, beh: 0, A: null, mapa: null, vybrany: null, dotaz: V && V.dotaz || null };
    ovladaniMysi(V);
    obnovTlacitka();
    obnov();
    return V;
  }
  function obnovTlacitka() {
    if (!V) return;
    var klub = !!slugKlubu();
    V.segPohled.hidden = !klub;
    $$('button', V.segPohled).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-h') === (klub ? nast.pohled : 'vse'))); });
    var obd = V.A && V.A.obdobiSkutecne || nast.obdobi;
    $$('button', V.segObd).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-o') === obd)); });
  }
  function zprava(radky, akce) {
    var z = V.zpr;
    z.textContent = '';
    radky.forEach(function (r) { z.appendChild(el('p', null, r)); });
    if (akce) z.appendChild(akce);
    z.hidden = false;
  }
  function obnov() {
    if (!V) return;
    var muj = ++V.beh, pohled = V;
    V.svet.textContent = ''; V.karta.hidden = true;
    zprava(['Skládám mapu…']);
    ziskejSRozsirenim(nast.obdobi).then(function (A) {
      if (pohled !== V || muj !== V.beh) return;
      V.A = A;
      if (!A) return bezPameti();
      kresliMapu();
    }, function () {
      if (pohled !== V || muj !== V.beh) return;
      zprava(['Mapu se teď nepodařilo složit. Zkus to za chvíli znovu.'], tlac('hbh__tl', 'Zkusit znovu', '', function () { analyzy = {}; obnov(); }));
    });
  }
  function bezPameti() {
    V.pokryti.textContent = '';
    zprava(['Hejna vycházejí z Paměti: z veřejných klubů, které čteš a které si v ní necháš uložit. Zatím v ní nic není.'],
      tlac('hbh__tl hbh__tl--hl', '🧠 Otevřít Paměť', 'Otevře doplněk Paměť', function () { window.dispatchEvent(new CustomEvent('hbx-pamet', { detail: { akce: 'otevri' } })); }));
  }
  var JAK = { den: 'Dnes', tyden: 'Tento týden', mesic: 'Tento měsíc', rok: 'Za poslední rok', vse: 'Za celou dobu' };
  var ZA = { den: 'Za dnešek', tyden: 'Za poslední týden', mesic: 'Za poslední měsíc', rok: 'Za poslední rok' };
  var NA = { tyden: 'poslední týden', mesic: 'poslední měsíc', rok: 'poslední rok', vse: 'celou dobu' };

  function kresliMapu() {
    var A = V.A; if (!A) return;
    if (V.dotaz) { A.hledana = myslenkaZDotazu(A, V.dotaz); }
    var stred = slugKlubu();
    var rezim = stred && nast.pohled === 'klub' ? 'klub' : 'vse';
    var mapa = postavMapu(A, rezim, stred);
    V.mapa = mapa;
    V.svet.textContent = '';
    V.zpr.hidden = true;
    var nKl = Object.keys(A.D.kluby).length;
    V.pokryti.textContent = '';
    V.pokryti.appendChild(document.createTextNode('Z tvé Paměti: ' + pocetSlovem(nKl, 'veřejný klub', 'veřejné kluby', 'veřejných klubů') + ' · uzavřené kluby vynechány · bez jmen · nic se neodesílá'));
    if (A.skryto) {
      V.pokryti.appendChild(document.createTextNode(' · skryto ' + A.skryto + ' '));
      V.pokryti.appendChild(tlac('', 'ukázat', 'Znovu ukázat myšlenky, které jsi skryl', function () { nast.skryte = []; ulozNast(); analyzy = {}; obnov(); }));
    }
    // věta nahoře
    var hlavni = mapa.mysl.filter(function (m) { return !m.osobni && !m.hledana; });
    var vsechKl = new Set(); mapa.mysl.forEach(function (m) { Object.keys(m.kl).forEach(function (k) { vsechKl.add(k); }); });
    V.veta.textContent = '';
    var obd = A.obdobiSkutecne || nast.obdobi;
    obnovTlacitka();
    if (A.rozsireni) {
      var ml = A.rozsireni.malo || { n: 0, kluby: 0 };
      V.veta.appendChild(document.createTextNode(ZA[A.rozsireni.z] + ' je v tvé Paměti ' + (ml.n ? 'jen ' + pocetSlovem(ml.n, 'příspěvek', 'příspěvky', 'příspěvků') + ' z ' + pocetSlovem(ml.kluby, 'klubu', 'klubů', 'klubů') : 'málo příspěvků') + ', proto mapa ukazuje ' + NA[obd] + '. '));
    }
    if (A.hledana && A.hledana.prazdna) {
      V.veta.appendChild(document.createTextNode('„' + V.dotaz + '“ se v tomhle období neobjevuje aspoň ve třech klubech u tří lidí. '));
    }
    if (hlavni.length) {
      var top = hlavni[0];
      V.veta.appendChild(document.createTextNode(JAK[obd] + ' se ' + (rezim === 'klub' ? 's tímhle klubem a dalšími' : 'napříč') + ' '));
      V.veta.appendChild(el('b', null, pocetSlovem(vsechKl.size, 'klubem', 'kluby', 'kluby')));
      V.veta.appendChild(document.createTextNode(' drží '));
      V.veta.appendChild(el('b', null, pocetSlovem(hlavni.length, 'myšlenka', 'myšlenky', 'myšlenek')));
      V.veta.appendChild(document.createTextNode('. Nejsilnější: '));
      V.veta.appendChild(el('q', null, top.nazev));
      V.veta.appendChild(document.createTextNode(' – ' + pocetSlovem(top.nKl, 'klub', 'kluby', 'klubů') + ', ' + pocetSlovem(top.lide, 'hlas', 'hlasy', 'hlasů') + ', ' + top.trend + '.'));
    } else if (!(A.hledana && A.hledana.prazdna)) {
      V.veta.appendChild(document.createTextNode(JAK[obd] + ' se žádná myšlenka neobjevila aspoň ve třech klubech u tří různých lidí' + (rezim === 'klub' ? ' s účastí tohoto klubu.' : '.')));
      if (obd === 'vse') V.veta.appendChild(document.createTextNode(' V Paměti je ' + pocetSlovem(A.nW, 'příspěvek', 'příspěvky', 'příspěvků') + ' z ' + pocetSlovem(A.klubuW, 'klubu', 'klubů', 'klubů') + '; mapa se zaplní, až v ní bude víc klubů, které čteš.'));
    }
    if (!mapa.uzly.length) {
      zprava(['V tvé Paměti je ' + pocetSlovem(A.nW, 'příspěvek', 'příspěvky', 'příspěvků') + ' z ' + pocetSlovem(A.klubuW, 'veřejného klubu', 'veřejných klubů', 'veřejných klubů') + ', ale žádná myšlenka ani mem zatím nemá aspoň tři kluby a tři různé lidi.',
        'Mapa se zaplní, až si v Paměti necháš uložit víc klubů, které čteš.'],
        tlac('hbh__tl hbh__tl--hl', '🧠 Otevřít Paměť', 'Otevře doplněk Paměť', function () { window.dispatchEvent(new CustomEvent('hbx-pamet', { detail: { akce: 'otevri' } })); }));
      kresliKrivku(null);
      return;
    }
    kresliSvet(mapa);
    vejdiSe();
    var vyber = null;
    if (A.hledana && !A.hledana.prazdna) vyber = mapa.poId['m:' + A.hledana.klic];
    if (!vyber && V.vybranyKlic) vyber = mapa.poId[V.vybranyKlic];
    if (!vyber) vyber = mapa.uzly.filter(function (u) { return u.typ === 'mysl'; })[0] || null;
    vyber ? vyberUzel(vyber) : (vyberUzel(null));
  }

  function kresliSvet(mapa) {
    var g = V.svet;
    var gK = sv('g', null, g), gH = sv('g', null, g), gU = sv('g', null, g), gP = sv('g', { 'class': 'hbh__poradi' }, g);
    V.gP = gP;
    mapa.kraje.forEach(function (k) {
      var u = k.kluby.map(function (s) { return mapa.poId['k:' + s]; }).filter(Boolean);
      var cx = 0, cy = 0; u.forEach(function (x) { cx += x.x; cy += x.y; }); cx /= u.length; cy /= u.length;
      var r = 0; u.forEach(function (x) { r = Math.max(r, Math.hypot(x.x - cx, x.y - cy)); });
      r += 46;
      sv('circle', { cx: cx, cy: cy, r: r, 'class': 'hbh__kraj' }, gK);
      if (k.nazev) { var t = sv('text', { x: cx, y: cy - r + 18, 'text-anchor': 'middle', 'class': 'hbh__kraj-t' }, gK); t.textContent = k.nazev; }
    });
    mapa.hrany.forEach(function (h) {
      var cls = 'hbh__h hbh__h--' + (h.typ === 'mysl' && h.a.typ === 'osobni' ? 'osobni' : h.typ);
      var w = h.typ === 'mysl' ? 1 + Math.log2(1 + h.w) * 1.3 : h.typ === 'mem' ? 1.4 : 1;
      h.el = sv('line', { x1: h.a.x, y1: h.a.y, x2: h.b.x, y2: h.b.y, 'class': cls, 'stroke-width': w.toFixed(1) }, gH);
    });
    mapa.uzly.forEach(function (u) {
      if (u.typ === 'klub') {
        u.r = Math.min(20, 6 + Math.sqrt(u.n) * 1.1);
        var a = sv('g', { 'class': 'hbh__k' + (u.stred ? ' hbh__k--stred' : ''), transform: 'translate(' + u.x.toFixed(1) + ',' + u.y.toFixed(1) + ')' }, gU);
        sv('circle', { r: u.r }, a);
        var t = sv('text', { y: u.r + 14 }, a); t.textContent = zkrat(u.nazev, 26);
        var tt = sv('title', null, a); tt.textContent = u.nazev + ' – klepnutím otevřeš klub';
        a.style.cursor = 'pointer';
        a.addEventListener('click', function () { if (!V.pohnul) location.href = '/boards/' + encodeURIComponent(u.slug); });
        u.el = a;
        return;
      }
      var m = u.m;
      u.r = u.typ === 'mem' ? 14 : u.typ === 'osobni' ? 10 : Math.min(30, 11 + Math.sqrt(m.n) * 1.6);
      var b = sv('g', { 'class': 'hbh__u hbh__u--' + u.typ, transform: 'translate(' + u.x.toFixed(1) + ',' + u.y.toFixed(1) + ')', tabindex: '0', role: 'button' }, gU);
      b.setAttribute('aria-label', u.typ === 'osobni' ? 'osobní téma' : (u.typ === 'mem' ? 'mem ' : 'myšlenka ') + m.nazev);
      if (u.typ === 'mysl') sv('circle', { r: u.r + 12, 'class': 'hbh__zare' }, b);
      if (u.typ === 'mysl' && m.ozvena) sv('circle', { r: u.r + 6, 'class': 'hbh__oz' }, b);
      sv('circle', { r: u.r, 'class': 'hbh__jadro' }, b);
      if (u.typ !== 'osobni') { var z = sv('text', { y: u.typ === 'mem' ? 6 : u.r * 0.33, 'class': 'hbh__znak', 'font-size': u.typ === 'mem' ? 17 : Math.round(u.r * 0.95) }, b); z.textContent = u.typ === 'mem' ? '∞' : '✦'; }
      var n = sv('text', { y: -u.r - (u.typ === 'mysl' ? 16 : 8), 'class': 'hbh__nazev' }, b);
      n.textContent = u.typ === 'osobni' ? 'osobní téma · jen počet' : zkrat(m.nazev, 40);
      var pod = u.typ === 'mysl' ? (m.ozvena ? 'vrací se · ' : '') + m.trend : u.typ === 'mem' ? 'žije od ' + new Date(m.od).getFullYear() : '';
      if (pod) { var p = sv('text', { y: u.r + (u.typ === 'mysl' ? 24 : 16), 'class': 'hbh__pod' }, b); p.textContent = pod; }
      b.addEventListener('click', function () { if (!V.pohnul) vyberUzel(u); });
      b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); vyberUzel(u); } });
      u.el = b;
    });
  }

  function vejdiSe() {
    var u = V.mapa.uzly; if (!u.length) return;
    var r = V.svg.getBoundingClientRect();
    var sirka = r.width - (r.width > 760 ? Math.min(370, r.width * 0.44) + 24 : 0), vyska = r.height;
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    u.forEach(function (n) { x0 = Math.min(x0, n.x - 60); x1 = Math.max(x1, n.x + 60); y0 = Math.min(y0, n.y - 50); y1 = Math.max(y1, n.y + 40); });
    var k = Math.min(1.6, Math.min(sirka / (x1 - x0), vyska / (y1 - y0)));
    V.v = { k: k, x: sirka / 2 - (x0 + x1) / 2 * k, y: vyska / 2 - (y0 + y1) / 2 * k };
    pohled();
  }
  function pohled() { V.svet.setAttribute('transform', 'translate(' + V.v.x.toFixed(1) + ',' + V.v.y.toFixed(1) + ') scale(' + V.v.k.toFixed(3) + ')'); }
  function ovladaniMysi(P) {
    var svg = P.svg, tah = null;
    svg.addEventListener('wheel', function (e) {
      e.preventDefault();
      var r = svg.getBoundingClientRect(), v = P.v, px = e.clientX - r.left, py = e.clientY - r.top;
      var k2 = Math.max(0.25, Math.min(4, v.k * Math.exp(-e.deltaY * 0.0015)));
      v.x = px - (px - v.x) * (k2 / v.k); v.y = py - (py - v.y) * (k2 / v.k); v.k = k2;
      pohled();
    }, { passive: false });
    svg.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      tah = { x: e.clientX, y: e.clientY, vx: P.v.x, vy: P.v.y };
      P.pohnul = false;
    });
    svg.addEventListener('pointermove', function (e) {
      if (!tah) return;
      var dx = e.clientX - tah.x, dy = e.clientY - tah.y;
      if (!P.pohnul && Math.abs(dx) + Math.abs(dy) < 5) return;
      if (!P.pohnul) { P.pohnul = true; svg.classList.add('hbh--tah'); try { svg.setPointerCapture(e.pointerId); } catch (err) { /* nic */ } }
      P.v.x = tah.vx + dx; P.v.y = tah.vy + dy; pohled();
    });
    function konec() { tah = null; svg.classList.remove('hbh--tah'); setTimeout(function () { P.pohnul = false; }, 0); }
    svg.addEventListener('pointerup', konec);
    svg.addEventListener('pointercancel', konec);
    svg.addEventListener('click', function (e) { if (!P.pohnul && e.target === svg) vyberUzel(null); });
  }

  /* ----------------------------- výběr --------------------------------- */
  var prehravani = [];
  function vyberUzel(u) {
    prehravani.forEach(clearTimeout); prehravani = [];
    var mapa = V.mapa;
    V.vybrany = u; V.vybranyKlic = u ? u.id : null;
    V.svg.classList.toggle('hbh--vyber', !!u);
    $$('.hbh-on', V.svg).forEach(function (x) { x.classList.remove('hbh-on'); });
    V.gP.textContent = '';
    if (!u) { V.karta.hidden = true; kresliKrivku(null); V.hraj.disabled = true; return; }
    u.el.classList.add('hbh-on');
    mapa.hrany.forEach(function (h) { if (h.a === u) { h.el.classList.add('hbh-on'); h.b.el.classList.add('hbh-on'); } });
    if (u.typ === 'mysl') kresliPoradi(u, false);
    V.hraj.disabled = u.typ !== 'mysl';
    kresliKartu(u);
    kresliKrivku(u);
  }
  function kresliPoradi(u, skryte) {
    var m = u.m, mapa = V.mapa, i = 0, out = [];
    m.poradi.forEach(function (s) {
      var k = mapa.poId['k:' + s]; if (!k || i >= 9) return;
      i++;
      var g = sv('g', null, V.gP);
      sv('circle', { cx: k.x + k.r + 3, cy: k.y - k.r - 3, r: 8.5 }, g);
      var t = sv('text', { x: k.x + k.r + 3, y: k.y - k.r + 0.8 }, g); t.textContent = String(i);
      var d = sv('text', { x: k.x, y: k.y + k.r + 27, 'class': 'hbh__den' }, g); d.textContent = den(m.kl[s].prvni);
      if (skryte) g.style.display = 'none';
      out.push({ g: g, k: k });
    });
    return out;
  }
  function prehraj() {
    var u = V.vybrany; if (!u || u.typ !== 'mysl') return;
    prehravani.forEach(clearTimeout); prehravani = [];
    V.gP.textContent = '';
    V.mapa.hrany.forEach(function (h) { if (h.a === u) { h.el.classList.remove('hbh-on'); h.b.el.classList.remove('hbh-on'); } });
    var kroky = kresliPoradi(u, true);
    var klid = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    kroky.forEach(function (x, i) {
      prehravani.push(setTimeout(function () {
        x.g.style.display = '';
        x.k.el.classList.add('hbh-on');
        V.mapa.hrany.forEach(function (h) { if (h.a === u && h.b === x.k) h.el.classList.add('hbh-on'); });
      }, klid ? 0 : 250 + i * 650));
    });
    prehravani.push(setTimeout(function () {
      V.mapa.hrany.forEach(function (h) { if (h.a === u) { h.el.classList.add('hbh-on'); h.b.el.classList.add('hbh-on'); } });
    }, klid ? 0 : 250 + kroky.length * 650));
  }

  /* ----------------------------- karta --------------------------------- */
  function kresliKartu(u) {
    var k = V.karta, m = u.m;
    k.textContent = '';
    k.className = 'hbh__karta' + (u.typ === 'mem' ? ' hbh__karta--mem' : u.typ === 'osobni' ? ' hbh__karta--osobni' : '');
    k.appendChild(tlac('hbh__zavrit', '✕', 'Zavřít kartu', function () { vyberUzel(null); }));
    function sekce(nadpis) { var s = el('div', 'hbh__sekce'); s.appendChild(el('b', null, nadpis)); k.appendChild(s); return s; }
    function klubyOdkud(kl, pocty) {
      var s = sekce('Odkud to je');
      kl.slice(0, 7).forEach(function (slug) {
        var a = el('a', 'hbh__klub'); a.href = '/boards/' + encodeURIComponent(slug);
        var kd = V.A.D.kluby[slug] || {};
        a.appendChild(el('span', null, kd.nazev || hezkyNazev(slug)));
        if (pocty) a.appendChild(el('span', null, pocetSlovem(pocty[slug], 'příspěvek', 'příspěvky', 'příspěvků')));
        s.appendChild(a);
      });
      if (kl.length > 7) s.appendChild(el('div', 'hbh__meta', '… a ' + pocetSlovem(kl.length - 7, 'další klub', 'další kluby', 'dalších klubů')));
    }
    function ukazky(seznam) {
      if (!seznam || !seznam.length) return;
      var s = sekce('Ukázky');
      seznam.forEach(function (x) {
        var a = el('a', 'hbh__citat', '„' + x.text + '“'); a.href = odkaz(x.k, x.id);
        var kd = V.A.D.kluby[x.k] || {};
        a.appendChild(el('small', null, (kd.nazev || hezkyNazev(x.k)) + ' · ' + datum(x.t) + ' ↗'));
        s.appendChild(a);
      });
    }
    var akce = el('div', 'hbh__akce');
    if (u.typ === 'osobni') {
      k.appendChild(el('div', 'hbh__typ', 'Osobní téma'));
      k.appendChild(el('h3', null, 'Bez popisku'));
      k.appendChild(el('div', 'hbh__meta', pocetSlovem(m.nKl, 'veřejný klub', 'veřejné kluby', 'veřejných klubů') + ' · ' + pocetSlovem(m.n, 'příspěvek', 'příspěvky', 'příspěvků') + ' · ' + pocetSlovem(m.lide, 'hlas', 'hlasy', 'hlasů')));
      k.appendChild(el('p', 'hbh__meta', 'Lidé tu píšou o něčem osobním (zdraví, ztráty, peníze, rodina). Mapa proto ukazuje jen počet, bez slov, ukázek a klubů.'));
    } else if (u.typ === 'mem') {
      k.appendChild(el('div', 'hbh__typ', '∞ Mem'));
      k.appendChild(el('h3', null, '„' + m.f + '“'));
      k.appendChild(el('div', 'hbh__meta', 'Obrat, který žije od roku ' + new Date(m.od).getFullYear() + ' · ' + pocetSlovem(m.n, 'výskyt', 'výskyty', 'výskytů') + ' · ' + pocetSlovem(m.kl.length, 'klub', 'kluby', 'klubů') + ' · bez jmen'));
      klubyOdkud(m.kl, null);
      var souv = (m.souvisi || []).map(function (x) { return V.mapa.poId['m:' + x]; }).filter(Boolean);
      if (souv.length) {
        var s0 = sekce('Ozývá se i u myšlenek');
        souv.slice(0, 3).forEach(function (x) { s0.appendChild(tlac('hbh__cip', '✦ ' + x.m.nazev, 'Ukázat myšlenku', function () { vyberUzel(x); })); });
      }
      ukazky(m.ukazky);
      akce.appendChild(tlac('hbh__tl hbh__tl--hl', '🧠 v Paměti', 'Najít obrat v Paměti', function () { window.dispatchEvent(new CustomEvent('hbx-pamet', { detail: { akce: 'hledej', dotaz: m.f } })); }));
    } else {
      k.appendChild(el('div', 'hbh__typ', (m.hledana ? '✦ hledaná myšlenka · ' : '✦ myšlenka · ') + m.trend));
      k.appendChild(el('h3', null, m.nazev));
      var prvniKl = V.A.D.kluby[m.poradi[0]] || {};
      k.appendChild(el('div', 'hbh__meta', pocetSlovem(m.nKl, 'veřejný klub', 'veřejné kluby', 'veřejných klubů') + ' · ' + pocetSlovem(m.n, 'příspěvek', 'příspěvky', 'příspěvků') + ' · ' + pocetSlovem(m.lide, 'hlas', 'hlasy', 'hlasů') + ' (bez jmen)'));
      k.appendChild(el('div', 'hbh__meta', 'v tvé paměti poprvé ' + datum(m.prvni) + ' v klubu ' + (prvniKl.nazev || hezkyNazev(m.poradi[0]))));
      var pocty = {}; Object.keys(m.kl).forEach(function (s) { pocty[s] = m.kl[s].n; });
      klubyOdkud(m.poradi.slice().sort(function (a, b) { return pocty[b] - pocty[a]; }), pocty);
      var s1 = sekce('Pozná se podle slov');
      m.slova.forEach(function (x) { s1.appendChild(el('span', 'hbh__cip', slovo(V.A, x))); });
      var memy = V.mapa.uzly.filter(function (x) { return x.typ === 'mem' && (x.m.souvisi || []).indexOf(m.klic) >= 0; });
      if (m.ozvena || memy.length) {
        var s2 = sekce('Souvisí s');
        if (m.ozvena) {
          var p = el('div');
          p.appendChild(el('span', 'hbh__oz-t', '◌ vrací se po letech: '));
          p.appendChild(document.createTextNode(m.ozvena.join(' · ') + ' · teď'));
          s2.appendChild(p);
        }
        memy.forEach(function (x) { s2.appendChild(tlac('hbh__cip', '∞ ' + x.m.nazev, 'Ukázat mem', function () { vyberUzel(x); })); });
      }
      ukazky(m.ukazky);
      var dotaz = m.slova.slice(0, 4).map(function (x) { return slovo(V.A, x); }).join(' ');
      akce.appendChild(tlac('hbh__tl hbh__tl--hl', '🧠 v Paměti', 'Otevřít myšlenku v Paměti', function () { window.dispatchEvent(new CustomEvent('hbx-pamet', { detail: { akce: 'hledej', dotaz: dotaz } })); }));
      if (m.ozvena) akce.appendChild(tlac('hbh__tl', '〰 Ozvěny', 'Jak to proběhlo v minulých letech', function () { window.dispatchEvent(new CustomEvent('hbx-ozveny', { detail: { akce: 'hledej', dotaz: dotaz } })); }));
      akce.appendChild(tlac('hbh__tl', '▶ šíření', 'Přehrát, v jakém pořadí se objevovala v klubech', prehraj));
      if (!m.hledana) akce.appendChild(tlac('hbh__tl', '🙈 skrýt', 'Tuhle myšlenku už neukazovat', function () {
        nast.skryte = (nast.skryte || []).concat([m.klic]).slice(-200); ulozNast(); analyzy = {}; V.vybranyKlic = null; obnov();
      }));
    }
    if (akce.children.length) k.appendChild(akce);
    k.hidden = false;
    k.scrollTop = 0;
  }

  /* ----------------------- křivka v čase dole -------------------------- */
  function kresliKrivku(u) {
    var s = V.krivka; s.textContent = '';
    var r = s.getBoundingClientRect(), W = Math.max(100, r.width), H = 40;
    s.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var A = V.A; if (!A) return;
    var rada, popisy;
    if (u && u.typ === 'mem') {
      var y0 = new Date(u.m.od).getFullYear(), y1 = new Date().getFullYear();
      rada = []; for (var y = y0; y <= y1; y++) rada.push((u.m.y && u.m.y[y]) || 0);
      popisy = [String(y0), String(y1)];
    } else {
      var m = u && u.m && u.m.rada ? u.m : A.mysl[0];
      if (!m) { var t = sv('text', { x: 4, y: 24, 'font-size': 11, fill: 'currentColor', opacity: .6 }, s); t.textContent = 'Vyber myšlenku a uvidíš, jak sílila.'; return; }
      rada = u && u.m && u.m.rada ? m.rada : m.radaCelk;
      popisy = [datum(m.t0), datum(m.t1)];
    }
    var max = Math.max.apply(null, rada.concat([1])), n = rada.length;
    var d = 'M0,' + H;
    rada.forEach(function (v, i) { d += ' L' + (n > 1 ? i / (n - 1) * W : W / 2).toFixed(1) + ',' + (H - 3 - v / max * (H - 14)).toFixed(1); });
    d += ' L' + W + ',' + H + ' Z';
    sv('path', { d: d, fill: 'var(--hbh-m2)', stroke: 'none' }, s);
    var l = '';
    rada.forEach(function (v, i) { l += (i ? ' L' : 'M') + (n > 1 ? i / (n - 1) * W : W / 2).toFixed(1) + ',' + (H - 3 - v / max * (H - 14)).toFixed(1); });
    sv('path', { d: l, fill: 'none', stroke: 'var(--hbh-m)', 'stroke-width': 1.8 }, s);
    var a = sv('text', { x: 2, y: 10, 'font-size': 10, fill: 'var(--hbh-ink3)' }, s); a.textContent = popisy[0];
    var b = sv('text', { x: W - 2, y: 10, 'font-size': 10, fill: 'var(--hbh-ink3)', 'text-anchor': 'end' }, s); b.textContent = popisy[1];
  }

  function kresliInfo(box) {
    box.appendChild(tlac('hbh__zavrit', '✕', 'Zavřít', function () { box.hidden = true; }));
    box.appendChild(el('b', null, 'Jak číst mapu'));
    var u1 = el('ul');
    ['● Klub. Čím větší, tím živěji se v něm v období píše. Kluby, které píšou o podobném, leží blízko sebe a tvoří kraje.',
     '✦ Myšlenka: o čem se teď píše ve více klubech zároveň. Čáry vedou do klubů, kde se objevila; čím silnější, tím víc příspěvků.',
     '∞ Mem: obrat, který na Okounu žije roky a putuje mezi kluby.',
     '◌ Jantarový kroužek: myšlenka se vrací po letech. Celý příběh ukážou Ozvěny.',
     '▶ přehraje pořadí, v jakém se myšlenka objevovala v klubech.'].forEach(function (t) { u1.appendChild(el('li', null, t)); });
    box.appendChild(u1);
    box.appendChild(el('b', null, 'Soukromí'));
    var u2 = el('ul');
    ['Mapa ukazuje, co se říká a kde. Nikdy kdo: žádná jména, jen počty hlasů.',
     'Myšlenka se ukáže až od tří klubů a tří různých lidí.',
     'Osobní témata (zdraví, ztráty, peníze, rodina) jen jako šedý bod bez popisku.',
     'Jen veřejné kluby, které máš v Paměti. Klub se značkou #nemapovat v záhlaví se vynechá.',
     'Vše zůstává v tvém prohlížeči, nic se neodesílá.'].forEach(function (t) { u2.appendChild(el('li', null, t)); });
    box.appendChild(u2);
  }

  /* ======================================================================
     VRSTVA V OKNĚ SÍTĚ (kapybara+) A SAMOSTATNÉ OKNO
     ====================================================================== */
  function hlidejSit() {
    var o = $('.hbx-sit');
    if (!o) { if (V && V.vSiti) V = null; return; }
    var lista = $('.hbx-sit__lista', o), plocha = $('.hbx-sit__plocha', o);
    if (!lista || !plocha) return;
    var b = $('.hbh-prepinac', lista);
    if (!b) {
      b = tlac('hbx-sit__prepinac hbh-prepinac', '💭 myšlenky', 'Myšlenky, memy a vracející se témata napříč kluby (zapnout / vypnout)', function () {
        nast.vSiti = !nast.vSiti; ulozNast(); hlidejSit();
      });
      var prvni = $('.hbx-okno__btn', lista);
      lista.insertBefore(b, prvni || null);
    }
    b.setAttribute('aria-pressed', String(!!nast.vSiti));
    o.classList.toggle('hbh-sit-on', !!nast.vSiti);
    pocetNaPrepinaci(b);
    var vr = $('.hbh-vrstva', plocha);
    if (nast.vSiti && !vr) {
      zavriOkno();
      vr = el('div', 'hbh-vrstva'); plocha.appendChild(vr);
      vytvorPohled(vr, true);
    } else if (!nast.vSiti && vr) {
      vr.remove();
      if (V && V.vSiti) V = null;
    }
  }

  /* na přepínači 💭 v okně Sítě je vidět, kolik myšlenek čeká (spočítá se
     v klidu na pozadí, jen když je okno Sítě otevřené) */
  var pocitam = false, posledniPocet = 0;
  function pocetNaPrepinaci(b) {
    if (pocitam || Date.now() - posledniPocet < 10 * 60000) return;
    pocitam = true;
    setTimeout(function () {
      ziskejSRozsirenim(nast.obdobi).then(function (A) {
        pocitam = false; posledniPocet = Date.now();
        var n = A ? A.mysl.filter(function (m) { return !m.osobni; }).length + (A.memy || []).length : 0;
        var t = $('.hbh-prepinac');
        if (t) t.textContent = '💭 myšlenky' + (n ? ' · ' + n : '');
      }, function () { pocitam = false; posledniPocet = Date.now(); });
    }, 1200);
  }
  var okno = null, tlacitko = null;
  function otevriOkno() {
    var o = $('.hbx-sit');
    if (o) { nast.vSiti = true; ulozNast(); hlidejSit(); return; }
    if (!okno) {
      okno = el('section', 'hbh-okno');
      okno.setAttribute('role', 'dialog'); okno.setAttribute('aria-label', 'Hejna myšlenek');
      var lista = el('div', 'hbh-okno__lista');
      lista.appendChild(el('span', null, '🐟 Hejna myšlenek'));
      lista.appendChild(tlac('', '✕', 'Zavřít (Shift+J)', zavriOkno));
      okno.appendChild(lista);
      var telo = el('div', 'hbh-okno__telo');
      okno.appendChild(telo);
      document.body.appendChild(okno);
      tahani(okno, lista);
      new ResizeObserver(function () {
        if (okno.hidden) return;
        var r = okno.getBoundingClientRect();
        if (Math.abs(r.width - geo.w) > 2 || Math.abs(r.height - geo.h) > 2) { geo.w = Math.round(r.width); geo.h = Math.round(r.height); uloz('okno', geo); }
      }).observe(okno);
    }
    okno.hidden = false;
    umisti();
    var telo2 = $('.hbh-okno__telo', okno);
    telo2.textContent = '';
    vytvorPohled(telo2, false);
    if (tlacitko) tlacitko.setAttribute('aria-pressed', 'true');
  }
  function zavriOkno() {
    if (okno) { okno.hidden = true; $('.hbh-okno__telo', okno).textContent = ''; }
    if (V && !V.vSiti) V = null;
    if (tlacitko) tlacitko.setAttribute('aria-pressed', 'false');
  }
  function prepni() {
    var o = $('.hbx-sit');
    if (o) { nast.vSiti = !nast.vSiti; ulozNast(); hlidejSit(); return; }
    if (okno && !okno.hidden) zavriOkno(); else otevriOkno();
  }
  function umisti() {
    var w = Math.min(geo.w || 1100, window.innerWidth - 16), h = Math.min(geo.h || 720, window.innerHeight - 16);
    var x = geo.x == null ? Math.round((window.innerWidth - w) / 2) : geo.x;
    var y = geo.y == null ? Math.max(8, Math.round((window.innerHeight - h) / 2)) : geo.y;
    x = Math.min(Math.max(x, 8 - w + 120), window.innerWidth - 120);
    y = Math.min(Math.max(y, 8), window.innerHeight - 40);
    okno.style.width = w + 'px'; okno.style.height = h + 'px'; okno.style.left = x + 'px'; okno.style.top = y + 'px';
  }
  function tahani(o, lista) {
    lista.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || e.target.closest('button')) return;
      e.preventDefault();
      var r = o.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
      try { lista.setPointerCapture(e.pointerId); } catch (err) { /* starší prohlížeč */ }
      function pohyb(ev) { o.style.left = Math.round(ev.clientX - dx) + 'px'; o.style.top = Math.round(ev.clientY - dy) + 'px'; }
      function konec() {
        lista.removeEventListener('pointermove', pohyb); lista.removeEventListener('pointerup', konec); lista.removeEventListener('pointercancel', konec);
        var r2 = o.getBoundingClientRect(); geo.x = Math.round(r2.left); geo.y = Math.round(r2.top); umisti(); uloz('okno', geo);
      }
      lista.addEventListener('pointermove', pohyb); lista.addEventListener('pointerup', konec); lista.addEventListener('pointercancel', konec);
    });
  }

  /* ------------------------- 🐟 v doku doplňků ------------------------- */
  function postavTlacitko() {
    tlacitko = el('button', 'hbh-btn', '🐟');
    tlacitko.type = 'button';
    tlacitko.title = 'Hejna myšlenek – o čem se teď mluví napříč kluby (Shift+J)';
    tlacitko.setAttribute('aria-label', 'Hejna myšlenek');
    tlacitko.setAttribute('aria-pressed', 'false');
    tlacitko.addEventListener('click', prepni);
    tlacitko.hidden = !nast.tlacitko;
    doLisy(tlacitko, 55);
  }
  function doLisy(b, poradi) {
    if (!b) return;
    var siroke = window.matchMedia('(min-width: 1200px) and (hover: hover) and (pointer: fine)').matches;
    var tb = siroke && (document.querySelector('.chrome-desktop .board-toolbar') || document.querySelector('.board-toolbar'));
    var cil = tb;
    if (!cil) {
      cil = document.getElementById('hbx-dok-doplnku');
      if (!cil) {
        cil = document.createElement('div');
        cil.id = 'hbx-dok-doplnku';
        cil.setAttribute('role', 'toolbar');
        cil.setAttribute('aria-label', 'Doplňky');
      }
      if (!cil.isConnected) document.body.appendChild(cil);
    }
    if (b.classList.contains('hbx-cas-btn') !== !!tb) b.classList.toggle('hbx-cas-btn', !!tb);
    b.classList.add('hbx-dok-btn');
    b.style.order = String(poradi);
    if (!cil.contains(b)) cil.appendChild(b);
    var dok = document.getElementById('hbx-dok-doplnku');
    var plny = !!(dok && dok.isConnected && dok.querySelector('.hbx-dok-btn:not([hidden])'));
    if (html.classList.contains('hbx-ma-dok') !== plny) html.classList.toggle('hbx-ma-dok', plny);
  }

  /* ------------------------------ klávesy ------------------------------ */
  window.addEventListener('keydown', function (e) {
    if (!bezi || zamceno) return;               // jen pro přihlášené
    var t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if ((e.key === 'J' || e.key === 'j') && e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) { e.preventDefault(); e.stopImmediatePropagation(); prepni(); }
    else if (e.key === 'Escape' && V && V.info && !V.info.hidden) { V.info.hidden = true; e.stopImmediatePropagation(); }
  }, true);
  window.addEventListener('resize', function () { if (okno && !okno.hidden) umisti(); });
  window.addEventListener('hbx-hejna', function (e) {
    if (!bezi || zamceno) return;               // jen pro přihlášené
    var d = (e && e.detail) || {};
    if (d.akce === 'zavri') { if ($('.hbx-sit')) { nast.vSiti = false; ulozNast(); hlidejSit(); } return zavriOkno(); }
    if (d.akce === 'prepni') return prepni();
    var dotaz = d.akce === 'ukaz' ? String(d.dotaz || '').slice(0, 120).trim() : '';
    if (V) { V.dotaz = dotaz || null; if (V.A) kresliMapu(); else obnov(); return; }
    V = { dotaz: dotaz || null };
    otevriOkno();
  });

  /* ------------------------------- start ------------------------------- */
  var posledniCesta = location.pathname;
  function hlidej() {
    doLisy(tlacitko, 55);
    if (okno && !okno.isConnected) document.body.appendChild(okno);
    if (!document.getElementById('hbh-styl')) pridejStyl();
    hlidejSit();
    if (location.pathname !== posledniCesta) {
      posledniCesta = location.pathname;
      zkontrolujZahlavi();
      if (V && V.A) { obnovTlacitka(); kresliMapu(); }
    }
  }
  function start() {
    pridejStyl();
    postavTlacitko();
    html.setAttribute('data-hbx-hejna', VERZE);
    zkontrolujZahlavi();
    new MutationObserver(function () { hlidejSit(); }).observe(document.body, { childList: true });
    setInterval(hlidej, 1500);
  }

  /* ======================================================================
     JEN PRO PŘIHLÁŠENÉ
     Nepřihlášenému se doplněk vůbec nespustí: žádné tlačítko, panel,
     výstřižky ani nic z paměti prohlížeče (na sdíleném počítači by jinak
     mohl vidět, co si uložil někdo jiný). Když se někdo za běhu odhlásí,
     všechno se hned skryje a zastaví; znovu až po přihlášení.
     Přihlášený = v hlavičce je tlačítko s avatarem účtu (stejně jako
     kapybara+), nebo data stránky říkají přihlášený účet
     (initialAuthUser s loginem). Odkaz Přihlásit = nepřihlášený.
     Nejisté = nepřihlášený.
     ====================================================================== */
  function jePrihlasen() {
    if (/^(localhost|127\.)/.test(location.hostname)) return localStorage.getItem('hbx-test-odhlasen') !== '1';
    if (document.querySelector('.🐟-header .avatar-button, header .avatar-button')) return true;
    if (document.querySelector('.🐟-header a[href^="/login"], header a[href^="/login"], .🐟-header a[href*="prihlas"], header a[href*="prihlas"]')) return false;
    try {
      var sk = document.querySelectorAll('script:not([src])');
      for (var i = 0; i < sk.length; i++) {
        var t = sk[i].textContent, j = t.indexOf('initialAuthUser:{');
        if (j >= 0 && /\blogin:"[^"]+"/.test(t.slice(j, j + 800))) return true;
      }
    } catch (e) { /* nic */ }
    return false;
  }
  var bezi = false, zamceno = false;
  function brana() {
    var ok = false;
    try { ok = jePrihlasen(); } catch (e) { ok = false; }
    if (ok) {
      if (zamceno) { zamceno = false; html.removeAttribute('data-hbx-odhlaseno-hbh'); }
      if (!bezi) { bezi = true; start(); }
    } else if (bezi && !zamceno) {
      zamceno = true;
      html.setAttribute('data-hbx-odhlaseno-hbh', '');
      /* jen skrýt */
    }
  }
  (function () {
    var st = document.createElement('style');
    st.textContent = 'html[data-hbx-odhlaseno-hbh] [class^="hbh"],html[data-hbx-odhlaseno-hbh] [class*=" hbh"]{display:none!important}';
    (document.head || document.documentElement).appendChild(st);
  })();
  function spustBranu() { brana(); setInterval(brana, 3000); }
  if (document.body) spustBranu();
  else document.addEventListener('DOMContentLoaded', spustBranu);
})();
