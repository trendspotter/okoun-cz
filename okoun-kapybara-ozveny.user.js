// ==UserScript==
// @name         Okoun kapybara · Ozvěny (dlouhá paměť sporů)
// @namespace    okoun-kapybara-ozveny
// @version      0.2.0
// @description  Když se rozjede debata, Ozvěny na požádání ukážou, jak stejný spor proběhl kdekoli na Okounu před lety: jak dlouho trval, jak se vyvíjela jeho teplota, co ho obrátilo ke klidu, jak skončil a které myšlenky z něj přežily. Staví na Paměti (okoun-kapybara-pamet), bez jmen, nic neodesílá.
// @match        https://kapybara.okoun.cz/*
// @match        https://www.okoun.cz/*
// @match        https://okoun.cz/*
// @run-at       document-idle
// @grant        none
// @noframes
// @homepageURL  https://github.com/trendspotter/okoun-cz
// @updateURL    https://raw.githubusercontent.com/trendspotter/okoun-cz/main/okoun-kapybara-ozveny.user.js
// @downloadURL  https://raw.githubusercontent.com/trendspotter/okoun-cz/main/okoun-kapybara-ozveny.user.js
// ==/UserScript==

/*
  CO TO JE
  Samostatný doplněk k okoun-kapybara.css. Okoun má za sebou čtvrt
  století a stejné spory, radosti i krize se v něm vracejí v jiných
  kulisách. Žádný člověk si to celé nepamatuje – archiv ano.
  Ozvěny čtou archiv klubu, který si v prohlížeči drží doplněk Paměť
  (IndexedDB „hbx-pamet“, jen veřejné kluby), a k debatě, kterou máš
  před sebou, najdou její dřívější podoby.

  CO UKÁŽE U KAŽDÉ OZVĚNY
  - kdy to bylo, jak dlouho to trvalo, kolik hlasů se ozvalo (jen počet),
  - křivku teploty (jak se debata zahřívala a chladla),
  - zlom: příspěvek, po kterém teplota trvale klesla, a čím byl
    (uznání, omluva, humor, zkušenost, fakta, otázka, přestávka),
  - jak to skončilo: smír / vyhaslo / utnuto / odbočilo jinam,
  - co přežilo: klidné myšlenky z tehdejšího sporu, které se vrátily
    i v pozdějších letech,
  - slova té doby (čím se tehdejší podoba sporu lišila).
  Nahoře souhrn „co obvykle pomohlo“ a časová osa přes celou historii.
  📖 Almanach: spory, které se v klubu vracejí aspoň ve třech různých letech.
  🪞 Zrcadlo (volitelné): jen tvoje vlastní příspěvky v těchto sporech
  (podle přezdívky, kterou sám zadáš) – jak jsi to viděl tehdy a dnes.

  ETIKA (pevná pravidla)
  - Jen na požádání (〰 v liště, 〰 u příspěvku, Shift+O). Nikdy se
    neukáže samo uprostřed hádky.
  - Žádná jména. Ozvěny pracují se spory jako celkem, ne s lidmi.
    Jediná výjimka je Zrcadlo, a to jen pro tvoje vlastní příspěvky.
  - Nehodnotí, kdo měl pravdu. Teplota je odhad tónu z textu, ne soud.
  - Jen veřejné kluby, které Paměť ověřila. Kluby s omezeným vstupem
    (sdílený seznam hbx2-omezene) nečte vůbec.
  - Nic neodesílá a nic neukládá kromě vlastního nastavení. Do Paměti
    jen čte.

  KLÁVESY
  - Shift+O  otevřít / zavřít Ozvěny pro to, co je na stránce
  - Esc      zavřít nastavení

  Pro ostatní doplňky:
  window.dispatchEvent(new CustomEvent('hbx-ozveny', { detail: { akce: 'hledej', dotaz: '…' } }))
  akce: 'otevri' | 'zavri' | 'prepni' | 'hledej' | 'almanach'
*/

(function () {
  'use strict';

  if (window.__hbxOzveny) return;
  // www.okoun.cz je zatím ještě starý Okoun; Ozvěny patří jen nové aplikaci (SvelteKit)
  // (stejná stráž jako kapybara+ a ostatní doplňky: nový Okoun má html[data-ui-mode])
  if (!/^(localhost$|127\.)/.test(location.hostname) && !document.documentElement.hasAttribute('data-ui-mode')) return;
  window.__hbxOzveny = true;

  var VERZE = '0.2.0';
  var KLIC = 'hbx-ozveny-';
  var html = document.documentElement;
  var DEN = 86400000;

  /* ---------------------------- nastavení ------------------------------ */
  function nacti(k, vychozi) {
    try { var v = localStorage.getItem(KLIC + k); return v == null ? vychozi : JSON.parse(v); }
    catch (e) { return vychozi; }
  }
  function uloz(k, v) {
    try { localStorage.setItem(KLIC + k, JSON.stringify(v)); } catch (e) { /* plné úložiště */ }
  }
  var nast = Object.assign({
    tlacitko: true,       // 〰 v liště
    cipy: true,           // 〰 u příspěvků
    kde: 'vse',           // 'vse' = celá Paměť (výchozí), 'klub' = jen klub, ve kterém jsem
    mezera: 3,            // dny ticha, které oddělí dvě vlny sporu
    zrcadlo: false,       // 🪞 jen vlastní příspěvky
    prezdivka: ''         // pro zrcadlo; zadává uživatel
  }, nacti('nastaveni', {}));
  var stav = Object.assign({ x: null, y: null, w: 620, h: 700, pohled: 'spor' }, nacti('okno', {}));
  function ulozNast() { uloz('nastaveni', nast); }
  function ulozOkno() { uloz('okno', stav); }

  /* ----------------------------- pomocníci ----------------------------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function tlac(cls, ikona, popis, fn) {
    var b = el('button', cls, ikona);
    b.type = 'button';
    if (popis) { b.title = popis; b.setAttribute('aria-label', popis); }
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); fn(e, b); });
    return b;
  }
  function datum(t) {
    var d = new Date(t);
    if (isNaN(d)) return '';
    return d.getDate() + '. ' + (d.getMonth() + 1) + '. ' + d.getFullYear();
  }
  function rok(t) { return new Date(t).getFullYear(); }
  function cislo(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function pocetSlovem(n, jedna, dve, pet) { return cislo(n) + ' ' + (n === 1 ? jedna : n >= 2 && n <= 4 ? dve : pet); }
  function chvilka() { return new Promise(function (ok) { setTimeout(ok, 0); }); }
  function median(a) {
    if (!a.length) return 0;
    var s = a.slice().sort(function (x, y) { return x - y; });
    var m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }
  function trvani(ms) {
    var d = ms / DEN;
    if (d < 1) { var h = Math.max(1, Math.round(ms / 3600000)); return pocetSlovem(h, 'hodina', 'hodiny', 'hodin'); }
    if (d < 14) { var dd = Math.round(d); return pocetSlovem(dd, 'den', 'dny', 'dní'); }
    if (d < 70) { var t = Math.round(d / 7); return pocetSlovem(t, 'týden', 'týdny', 'týdnů'); }
    var m = Math.round(d / 30); return pocetSlovem(m, 'měsíc', 'měsíce', 'měsíců');
  }
  function zkrat(s, n) {
    s = String(s || '').replace(/\s+/g, ' ').trim();
    if (s.length <= n) return s;
    var c = s.slice(0, n), m = c.lastIndexOf(' ');
    return (m > n * 0.6 ? c.slice(0, m) : c) + '…';
  }
  function odkaz(slug, id) { return '/boards/' + encodeURIComponent(slug) + '/c/' + encodeURIComponent(id) + '#p' + encodeURIComponent(id); }

  /* ======================================================================
     ČEŠTINA: tokeny, stop-slova, stemmer (stejné jako v Paměti, aby
     slova v obou doplňcích znamenala totéž)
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
     TEPLOTA – odhad tónu příspěvku z textu (0 = klid, 1 = výheň).
     Nikdy se nepřipisuje člověku, jen příspěvku a sporu jako celku.
     Vzorce hledáme v textu bez diakritiky a malými písmeny.
     ====================================================================== */
  function vzory(seznam) {
    return new RegExp('(?:^|[^a-z0-9])(?:' + seznam.join('|') + ')', 'g');
  }
  var RE_HORKO = vzory([
    'debil', 'idiot', 'kreten', 'blbec', 'blbc', 'blbost', 'kravin', 'nesmysl', 'hovadin', 'pitomost', 'pitomec', 'pitomc',
    'trapn', 'lzes', 'lzete', 'lhar', 'hnus', 'sracka', 'srack', 'kurv', 'prdel', 'drz hubu', 'drzte hubu', 'nekecej', 'kecy', 'kecas',
    'zmrd', 'dement', 'hlupak', 'hloupost', 'ubozak', 'uboh', 'smesn', 'nechapes', 'nerozumis', 'precti si', 'nauc se', 'naucte se',
    'zase ty', 'fasis', 'komous', 'bolsevi', 'trol', 'demagog', 'hysteri', 'urazk', 'urazis', 'urazet', 'sprost', 'hulvat', 'kokot',
    'pica', 'vymlacen', 'mozek', 'mozku', 'ignorant', 'arogan', 'nazor si strc', 'to je tvuj problem', 'nezajima me', 'bez do',
    'jdi do', 'zabanuj', 'ban ', 'blok', 'ignor', 'lzi', 'lez', 'podvod', 'manipul', 'propagand', 'dezinfo'
  ]);
  var RE_KLID = vzory([
    'mas pravdu', 'mate pravdu', 'mas asi pravdu', 'asi mas pravdu', 'v tom mas', 'v tom s tebou', 'souhlas', 'beru', 'omlouv',
    'promin', 'prominte', 'sorry', 'sorki', 'dekuj', 'dik', 'zajimav', 'dobry postreh', 'chapu', 'rozumim', 'to je fer', 'fer ',
    'pravda je', 'mozna mas', 'nechme', 'smir', 'klid', 'pohoda', 'pekne', 'krasne', 'diky za', 'vazim si', 'nemyslel jsem to zle',
    'nechtel jsem', 'nebylo to mysleno', 'oba', 'kazdy trochu', 'zkusme', 'shodneme'
  ]);
  var RE_SMICH = /(?::-?\)|:-?d\b|;-?\)|\bhaha|\bhehe|\blol\b|\bxd\b|😀|😃|😄|😁|😆|😂|🤣|😊|🙂|😉)/g;
  var RE_ZKUSENOST = vzory(['u nas', 'z praxe', 'zazil', 'zazila', 'zkusenost', 'sam jsem', 'sama jsem', 'mne se stalo', 'me se stalo', 'kdyz jsem', 'pracuju', 'pracuji', 'delal jsem', 'delala jsem', 'mam doma', 'mame doma', 'osobne']);
  var RE_FAKTA = vzory(['podle', 'zdroj', 'studie', 'vyzkum', 'statistik', 'data', 'clanek', 'cisla', 'procent', 'zakon', 'paragraf', 'wikipedi', 'oficialn']);
  var RE_ARGUMENT = vzory(['protoze', 'napriklad', 'treba', 'tedy', 'proto', 'jenze', 'zalezi', 'na druhou stranu', 'pokud', 'kdyby', 'pricina', 'duvod', 'dusledek']);
  var RE_TY = vzory(['ty jsi', 'ty ses', 'tobe', 'tvuj', 'tvoje', 'tvoj', 'vy jste', 'vy ste', 'tvym', 'tebe']);
  function pocet(re, s) { re.lastIndex = 0; var n = 0; while (re.exec(s)) n++; return n; }

  /* → { h: 0..1, klid, smich, zkusenost, fakta, argument, otazka } */
  function teplota(text) {
    var puv = String(text || '');
    var s = bezDiakritiky(puv.toLowerCase());
    var slov = Math.max(1, (s.match(/\S+/g) || []).length);
    var horko = pocet(RE_HORKO, s);
    var klid = pocet(RE_KLID, s);
    var smich = pocet(RE_SMICH, s);
    var ty = pocet(RE_TY, s);
    var vykr = (puv.match(/!/g) || []).length;
    var otaz = (puv.match(/\?/g) || []).length;
    var retez = (puv.match(/[!?]{2,}/g) || []).length;
    var velka = (puv.match(/\b[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]{4,}\b/g) || []).length;
    var x = horko * 1.1 + Math.min(vykr, 6) * 0.22 + retez * 0.45 + Math.min(velka, 6) * 0.35 + Math.min(ty, 4) * 0.25;
    x -= klid * 0.7 + smich * 0.45;
    x = x / Math.pow(slov, 0.28);                    // dlouhý příspěvek tolik nehoří
    var h = x <= 0 ? 0 : 1 - Math.exp(-x * 0.9);
    return {
      h: h,
      klid: klid,
      smich: smich,
      zkusenost: pocet(RE_ZKUSENOST, s),
      fakta: pocet(RE_FAKTA, s) + (/https?:\/\//.test(puv) ? 1 : 0),
      argument: pocet(RE_ARGUMENT, s),
      otazka: otaz > 0 && /\?\s*$/.test(puv.trim()) ? 1 : 0
    };
  }

  /* ======================================================================
     STRÁNKA – co je teď před očima
     ====================================================================== */
  function slugKlubu() {
    var m = /^\/boards\/([^/?#]+)/.exec(location.pathname);
    if (!m || m[1] === 'new') return null;
    try { return decodeURIComponent(m[1]).toLowerCase(); } catch (e) { return m[1].toLowerCase(); }
  }
  function omezene() { try { return JSON.parse(localStorage.getItem('hbx2-omezene')) || {}; } catch (e) { return {}; } }
  function soukromaStranka() {
    return /^\/(messages|zpravy|posta|mail|inbox|conversations|settings|nastaveni|profile\/edit|account)/i.test(location.pathname);
  }
  function textZTela(telo) {
    if (!telo) return '';
    var k = telo.cloneNode(true);
    $$('blockquote, script, style, button, [class^="hbx"], [class^="hbp"], [class^="hbo"], [class^="hbm"], [class^="hbs"], .reply-ref', k).forEach(function (x) { x.remove(); });
    $$('br, p, div, li, h1, h2, h3, h4, tr', k).forEach(function (x) { x.appendChild(document.createTextNode(' ')); });
    return (k.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 6000);
  }
  function prispevekZClanku(a) {
    var id = a.getAttribute('data-post-id') || (a.id || '').replace(/^p/, '');
    if (!/^\d+$/.test(id)) return null;
    var telo = $('.body', a) || $('[class*="content"]', a);
    var cas = $('time[datetime]', a);
    var au = $('.post-header .author, .author', a);
    return { id: id, r: a.getAttribute('data-thread-id') || id, t: cas ? cas.getAttribute('datetime') : '', x: textZTela(telo), a: au ? au.textContent.trim() : '' };
  }
  function clankyNaStrance() {
    return $$('article.post').filter(function (a) { return !a.closest('.hbo, .hbp, .hbm, .hbs, .hbx-ai, .hbx-okno-obsah'); });
  }
  /* Kontext debaty: buď okolí jednoho příspěvku (〰 u příspěvku),
     nebo to, co je právě vidět na obrazovce (〰 v liště). */
  function kontextZPrispevku(a) {
    var vse = clankyNaStrance();
    var i = vse.indexOf(a);
    var p = prispevekZClanku(a);
    var out = [];
    vse.forEach(function (b, j) {
      var q = prispevekZClanku(b);
      if (!q) return;
      if (b === a || (p && q.r === p.r) || Math.abs(j - i) <= 3) out.push(q);
    });
    return out;
  }
  function kontextZObrazovky() {
    var vse = clankyNaStrance(), vidim = [];
    vse.forEach(function (a) {
      var r = a.getBoundingClientRect();
      if (r.bottom > 0 && r.top < window.innerHeight) vidim.push(a);
    });
    var zdroj = vidim.length >= 3 ? vidim : vse.slice(0, 30);
    return zdroj.map(prispevekZClanku).filter(Boolean);
  }

  /* ======================================================================
     PAMĚŤ – jen čtení z databáze doplňku Paměť
     p: {id, k, r, a, t, x}  (Paměť 0.4.7: úsporný formát, x do 1000 znaků)
     k: {slug, nazev, nejstarsi, nejnovejsi, hotovo, n}
     v: {id, k, m, q: Int8Array} nebo {id, k, q4: Uint8Array (4 bity), m4: 1}
     Celá Paměť může mít miliony příspěvků (celý Okoun ≈ 4 GB), proto se
     neprochází do RAM najednou: čte se po dávkách a v paměti zůstává jen
     to, co se týká hledané debaty.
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
        r.onupgradeneeded = function () {
          // Paměť tu ještě nikdy nebyla: nic nezakládáme (schéma patří Paměti)
          try { r.transaction.abort(); } catch (e) { /* nic */ }
        };
        r.onsuccess = function () {
          var d = r.result;
          if (!d.objectStoreNames.contains('p') || !d.objectStoreNames.contains('k')) { d.close(); return nic(); }
          d.onversionchange = function () { d.close(); dbSlib = null; };   // Paměť povyšuje schéma – pustíme ji
          if (hotovo) { d.close(); return; }
          hotovo = true; ok(d);
        };
        r.onerror = function (e) { if (e && e.preventDefault) e.preventDefault(); nic(); };
        r.onblocked = nic;
        setTimeout(nic, 8000);
      } catch (e) { nic(); }
    });
    return dbSlib;
  }
  function vsechnoZ(db, store, index, klic) {
    return new Promise(function (ok, chyba) {
      var t = db.transaction(store, 'readonly');
      var s = t.objectStore(store);
      var zdroj = index ? s.index(index) : s;
      var out = [];
      var rq = klic != null ? zdroj.openCursor(IDBKeyRange.only(klic)) : zdroj.openCursor();
      rq.onsuccess = function (e) { var c = e.target.result; if (c) { out.push(c.value); c.continue(); } };
      t.oncomplete = function () { ok(out); };
      t.onerror = function () { chyba(t.error); };
    });
  }
  function pametKluby() {
    return otevriPamet().then(function (db) { return db ? vsechnoZ(db, 'k') : []; });
  }
  function pametPocet() {
    return otevriPamet().then(function (db) {
      if (!db) return 0;
      return new Promise(function (ok) {
        try {
          var rq = db.transaction('p', 'readonly').objectStore('p').count();
          rq.onsuccess = function () { ok(rq.result || 0); };
          rq.onerror = function () { ok(0); };
        } catch (e) { ok(0); }
      });
    });
  }
  /* Projde příspěvky po dávkách (2000), každá dávka ve vlastní krátké
     transakci, mezi dávkami pustí prohlížeč k dechu. fn(dávka) může vrátit
     false = stop. rozsah 'klub' = jen jeden klub (index k). */
  function projdi(db, rozsah, slug, fn) {
    var posledni = null;
    function davka() {
      return new Promise(function (ok, chyba) {
        var t = db.transaction('p', 'readonly'), s = t.objectStore('p'), out = [];
        var rq, prvni = true;
        if (rozsah === 'klub') rq = s.index('k').openCursor(IDBKeyRange.only(slug));
        else rq = s.openCursor(posledni == null ? null : IDBKeyRange.lowerBound(posledni, true));
        rq.onsuccess = function (e) {
          var c = e.target.result;
          if (!c) return;
          if (rozsah === 'klub' && prvni && posledni != null) {
            prvni = false;
            if (c.primaryKey < posledni) { try { c.continuePrimaryKey(slug, posledni); return; } catch (er) { /* starší prohlížeč: projdeme ručně */ } }
          }
          prvni = false;
          if (rozsah === 'klub' && posledni != null && c.primaryKey <= posledni) { c.continue(); return; }
          out.push(c.value);
          if (out.length < 2000) c.continue();
        };
        t.oncomplete = function () { ok(out); };
        t.onerror = function () { chyba(t.error); };
      });
    }
    function dalsi() {
      return davka().then(function (out) {
        if (!out.length) return;
        posledni = out[out.length - 1].id;
        if (fn(out) === false) return;
        if (out.length < 2000) return;
        return chvilka().then(dalsi);
      });
    }
    return dalsi();
  }
  /* příspěvky z časového úseku (index t), volitelně jen jeden klub */
  function vUseku(db, od, doCas, klub) {
    return new Promise(function (ok, chyba) {
      var t = db.transaction('p', 'readonly'), s = t.objectStore('p'), out = [];
      var maT = s.indexNames.contains('t');
      var rq;
      if (maT) rq = s.index('t').openCursor(IDBKeyRange.bound(new Date(od - 2 * DEN).toISOString(), new Date(doCas + 2 * DEN).toISOString()));
      else if (klub) rq = s.index('k').openCursor(IDBKeyRange.only(klub));
      else rq = s.openCursor();
      rq.onsuccess = function (e) {
        var c = e.target.result;
        if (!c) return;
        var p = c.value, tt = Date.parse(p.t);
        if ((!klub || p.k === klub) && tt >= od && tt <= doCas) out.push(p);
        if (out.length < 20000) c.continue();
      };
      t.oncomplete = function () { ok(out); };
      t.onerror = function () { chyba(t.error); };
    });
  }
  function rozbal4(b, n) {
    var q = new Int8Array(n || b.length * 2);
    for (var j = 0; j < q.length; j++) q[j] = (((j & 1) ? b[j >> 1] >> 4 : b[j >> 1] & 15) - 8) * 18;
    return q;
  }
  function otiskZeZaznamu(r) {
    if (!r) return null;
    if (r.q && r.q.length) return r.q;
    if (r.q4 && r.q4.length) return rozbal4(r.q4, r.q4.length * 2);
    return null;
  }
  /* otisky z modelu pro vybraná id (jen když je Paměť má) */
  function otiskyPro(db, idcka) {
    if (!db.objectStoreNames.contains('v') || !idcka.length) return Promise.resolve(new Map());
    return new Promise(function (ok) {
      var out = new Map();
      try {
        var t = db.transaction('v', 'readonly'), s = t.objectStore('v');
        idcka.forEach(function (id) {
          s.get(String(id)).onsuccess = function (e) { var q = otiskZeZaznamu(e.target.result); if (q) out.set(String(id), q); };
        });
        t.oncomplete = function () { ok(out); };
        t.onerror = function () { ok(out); };
      } catch (e) { ok(out); }
    });
  }

  /* ======================================================================
     PŘEHLED ARCHIVU – co se o Paměti dozvíme při průchodu:
     počet, průměrná délka, odhad četnosti slov (každý 16. příspěvek),
     rozložení teploty (každý 9.), nejstarší datum, počet klubů
     ====================================================================== */
  var VZOREK = 16;
  function novyPrehled() {
    return { N: 0, sumLen: 0, dfS: new Map(), heats: [], nejstarsi: Infinity, kluby: new Set(), hMed: 0.1, hP80: 0.3, prumLen: 1, maOtisky: false, nazvy: {} };
  }
  function prehledPrispevek(S, p, tok, tms) {
    S.N++;
    S.sumLen += tok.length;
    if (tms < S.nejstarsi) S.nejstarsi = tms;
    S.kluby.add(p.k);
    if (S.N % VZOREK === 0) {
      var videno = Object.create(null);
      for (var j = 0; j < tok.length; j++) { var k = tok[j]; if (!videno[k]) { videno[k] = 1; S.dfS.set(k, (S.dfS.get(k) || 0) + 1); } }
    }
    if (S.N % 9 === 0 && S.heats.length < 60000) S.heats.push(teplota(p.x).h);
  }
  function dokonciPrehled(S) {
    S.prumLen = Math.max(1, S.sumLen / Math.max(1, S.N));
    var hs = S.heats.sort(function (a, b) { return a - b; });
    S.hMed = hs.length ? hs[hs.length >> 1] : 0.1;
    S.hP80 = hs.length ? hs[Math.floor(hs.length * 0.8)] : 0.3;
    S.heats = [];
    if (!isFinite(S.nejstarsi)) S.nejstarsi = Date.now();
    return S;
  }
  /* četnost slova: přesná, když ji známe, jinak odhad ze vzorku */
  function dfOdhad(K, k) {
    var S = K.S;
    if (S.dfEx && S.dfEx[k] != null) return S.dfEx[k];
    return (S.dfS.get(k) || 0) * VZOREK;
  }
  function idf(K, k) { var d = dfOdhad(K, k); return Math.log(1 + (K.S.N - d + 0.5) / (d + 0.5)); }
  function slovoKmene(K, k) { var p = K.povrch[k]; return p ? p[0] : k; }

  /* Místní korpus: jen příspěvky z vybraných vln (desítky až tisíce),
     nad nimi se počítá teplota, zlom, konec a myšlenky. */
  function mistniKorpus(S, posty) {
    posty.sort(function (a, b) { return Date.parse(a.t) - Date.parse(b.t); });
    var N = posty.length;
    var K = { S: S, N: S.N, hMed: S.hMed, hP80: S.hP80, kluby: S.nazvy, od: S.nejstarsi,
      posty: posty, t: new Float64Array(N), h: new Float32Array(N), tf: new Array(N), len: new Uint16Array(N), znaky: new Array(N),
      povrch: Object.create(null), poId: new Map() };
    for (var i = 0; i < N; i++) {
      var p = posty[i];
      K.t[i] = Date.parse(p.t);
      K.poId.set(String(p.id), i);
      var tok = tokeny(p.x, K.povrch), tf = Object.create(null);
      for (var j = 0; j < tok.length; j++) tf[tok[j]] = (tf[tok[j]] || 0) + 1;
      K.tf[i] = tf; K.len[i] = Math.min(65000, tok.length);
      var te = teplota(p.x);
      K.h[i] = te.h; K.znaky[i] = te;
    }
    return K;
  }

  /* ======================================================================
     DOTAZ – „otisk“ dnešní debaty: slova, která ji nesou (bez slov tónu),
     a otisky z modelu u příspěvků, které už Paměť zná
     ====================================================================== */
  var tonCache = Object.create(null);
  function jeTon(slovo) {
    if (tonCache[slovo] !== undefined) return tonCache[slovo];
    var s = ' ' + bezDiakritiky(String(slovo).toLowerCase()) + ' ';
    var v = pocet(RE_HORKO, s) + pocet(RE_KLID, s) > 0;
    tonCache[slovo] = v;
    return v;
  }
  /* kandidátní slova: z debaty na stránce, nebo napsaná ručně */
  function navrhDotazu(kontext, text) {
    var tf = Object.create(null), povrch = Object.create(null);
    if (text) {
      tokeny(text, povrch).forEach(function (k) { tf[k] = (tf[k] || 0) + 3; });
    } else {
      kontext.forEach(function (p) { tokeny(p.x, povrch).forEach(function (k) { tf[k] = (tf[k] || 0) + 1; }); });
    }
    var slova = Object.keys(tf).filter(function (k) { return !jeTon(povrch[k] ? povrch[k][0] : k); })
      .sort(function (a, b) { return tf[b] - tf[a]; }).slice(0, text ? 12 : 48)
      .map(function (k) { return { k: k, ctf: tf[k], s: povrch[k] ? povrch[k][0] : k }; });
    var casy = (kontext || []).map(function (p) { return Date.parse(p.t); }).filter(function (x) { return x > 0; });
    return {
      kandidati: slova,
      rucne: !!text,
      od: casy.length ? Math.min.apply(null, casy) : Date.now(),
      idcka: new Set((kontext || []).map(function (p) { return String(p.id); })),
      teplota: kontext && kontext.length ? kontext.reduce(function (s, p) { return s + teplota(p.x).h; }, 0) / kontext.length : 0
    };
  }
  function normuj(v) {
    var s = 0, j;
    for (j = 0; j < v.length; j++) s += v[j] * v[j];
    s = Math.sqrt(s) || 1;
    var out = new Float32Array(v.length);
    for (j = 0; j < v.length; j++) out[j] = v[j] / s;
    return out;
  }
  function kosinus(vek, q) {
    if (!q || q.length !== vek.length) return null;
    var s = 0, n = 0;
    for (var j = 0; j < q.length; j++) { s += vek[j] * q[j]; n += q[j] * q[j]; }
    return n ? s / Math.sqrt(n) : 0;
  }

  /* ======================================================================
     OZVĚNY
     1) jeden průchod Pamětí: u každého příspěvku jen počty slov debaty;
        příspěvky, které jich mají aspoň pár, jsou kandidáti,
     2) slova dotazu se vyberou podle skutečné vzácnosti v archivu,
        kandidáti dostanou shodu (BM25; s modelem i podle významu),
     3) shodné příspěvky, které jdou v čase hustě za sebou (ve stejném
        klubu), tvoří vlnu; nejsilnější vlny se rozprostřou v čase,
     4) u vybraných vln se dočtou celá vlákna z té doby a změří se
        teplota, zlom, konec a myšlenky, které přežily.
     ====================================================================== */
  function najdiOzveny(rozsah, slug, D, prubeh, zrusene) {
    var db, S = novyPrehled();
    var C = D.kandidati, Cidx = Object.create(null);
    C.forEach(function (c, i) { Cidx[c.k] = i; });
    var dfC = new Int32Array(C.length);
    var minZasahu = D.rucne ? Math.min(2, C.length) : (C.length > 3 ? 2 : 1);
    var mezCas = D.rucne ? Infinity : D.od - 7 * DEN;   // ozvěny jen z minulosti, ne z dnešní debaty
    var om = omezene();
    var kand = [];
    if (!C.length) return Promise.resolve({ vlny: [], duvod: 'slova', S: dokonciPrehled(S) });
    return otevriPamet().then(function (d) {
      db = d;
      if (!db) return null;
      return pametKluby().then(function (kl) { kl.forEach(function (k) { S.nazvy[k.slug] = k.nazev || k.slug; }); });
    }).then(function () {
      if (!db) return null;
      var dalsiHlaseni = 0;
      return projdi(db, rozsah, slug, function (davka) {
        if (zrusene()) return false;
        for (var i = 0; i < davka.length; i++) {
          var p = davka[i];
          if (!p || !p.k || om[p.k] || !p.x) continue;
          var tms = Date.parse(p.t);
          if (!(tms > 0)) continue;
          var tok = tokeny(p.x);
          prehledPrispevek(S, p, tok, tms);
          var zas = null, nz = 0;
          for (var j = 0; j < tok.length; j++) {
            var ci = Cidx[tok[j]];
            if (ci === undefined) continue;
            if (!zas) zas = Object.create(null);
            if (!zas[ci]) { zas[ci] = 0; nz++; dfC[ci]++; }
            zas[ci]++;
          }
          if (nz >= minZasahu && tms < mezCas && !D.idcka.has(String(p.id))) {
            kand.push({ id: String(p.id), k: p.k, r: p.r || p.id, t: tms, len: tok.length, zas: zas, h: teplota(p.x).h });
          }
        }
        if (S.N >= dalsiHlaseni) { dalsiHlaseni = S.N + 40000; prubeh('procházím Paměť… ' + cislo(S.N) + ' příspěvků'); }
      });
    }).then(function () {
      if (!db) return null;
      if (zrusene()) return { zruseno: true };
      dokonciPrehled(S);
      S.dfEx = Object.create(null);
      C.forEach(function (c, i) { S.dfEx[c.k] = dfC[i]; });
      var Kg = { S: S };
      // slova dotazu: výrazná v debatě a vzácná v archivu
      var slova = C.map(function (c, i) {
        var df = dfC[i];
        return { k: c.k, s: c.s, i: i, df: df, w: (1 + Math.log(c.ctf)) * idf(Kg, c.k) };
      }).filter(function (x) { return x.df >= (D.rucne ? 1 : 2) && x.df < S.N * 0.08; })
        .sort(function (a, b) { return b.w - a.w; }).slice(0, 18);
      var Q = { slova: slova, rucne: D.rucne, od: D.od };
      if (!slova.length || kand.length < 3) return { vlny: [], duvod: slova.length ? 'nic' : 'slova', S: S, Q: Q };
      var vaha = new Float32Array(C.length);
      slova.forEach(function (x) { vaha[x.i] = x.w; });
      var sumW = slova.reduce(function (s, x) { return s + x.w; }, 0) || 1;
      var k1 = 1.2, b = 0.75;
      kand.forEach(function (c) {
        var s = 0, zasahy = 0;
        for (var ci in c.zas) {
          var w = vaha[ci];
          if (!w) continue;
          var f = c.zas[ci];
          zasahy++;
          s += w * (f * (k1 + 1)) / (f + k1 * (1 - b + b * c.len / S.prumLen));
        }
        if (zasahy < 2 && slova.length > 3) s *= 0.35;      // jedno slovo spor nedělá
        c.s = s / sumW;
      });
      kand = kand.filter(function (c) { return c.s > 0; });
      if (kand.length < 3) return { vlny: [], duvod: 'nic', S: S, Q: Q };
      // význam z modelu: otisk debaty a nejsilnějších kandidátů
      var nejlepsi = kand.slice().sort(function (a, c) { return c.s - a.s; }).slice(0, 5000);
      prubeh('porovnávám význam…');
      return otiskyPro(db, Array.from(D.idcka)).then(function (dq) {
        var vek = null, n = 0;
        dq.forEach(function (q) {
          if (!vek) vek = new Float32Array(q.length);
          if (q.length !== vek.length) return;
          for (var j = 0; j < q.length; j++) vek[j] += q[j];
          n++;
        });
        if (!n) return null;
        vek = normuj(vek);
        return otiskyPro(db, nejlepsi.map(function (c) { return c.id; })).then(function (ot) { return { vek: vek, ot: ot }; });
      }).then(function (vyz) {
        if (vyz && vyz.ot.size > 20) {
          S.maOtisky = true;
          var cos = [], maxLex = 0;
          nejlepsi.forEach(function (c) {
            var q = vyz.ot.get(c.id), v = q ? kosinus(vyz.vek, q) : null;
            c.cos = v;
            if (v != null) cos.push(v);
            if (c.s > maxLex) maxLex = c.s;
          });
          cos.sort(function (a, c) { return a - c; });
          var c10 = cos[Math.floor(cos.length * 0.1)] || 0, c99 = cos[Math.floor(cos.length * 0.995)] || 1;
          nejlepsi.forEach(function (c) {
            if (c.cos == null) return;
            var v = Math.max(0, Math.min(1, (c.cos - c10) / Math.max(1e-4, c99 - c10)));
            c.s = (0.55 * v + 0.45 * (c.s / maxLex)) * maxLex;
          });
        }
        return vlnyZKandidatu(db, S, Q, kand, prubeh, zrusene);
      });
    });
  }

  function vlnyZKandidatu(db, S, Q, kand, prubeh, zrusene) {
    // práh: nejlepší ~1,2 % archivu, ale ne méně než rozumná shoda
    var sk = kand.map(function (c) { return c.s; }).sort(function (a, b) { return b - a; });
    var prah = Math.max(sk[Math.min(sk.length - 1, Math.max(24, Math.floor(S.N * 0.012)))], sk[0] * 0.22);
    var shodne = kand.filter(function (c) { return c.s >= prah; }).sort(function (a, b) { return a.t - b.t; });
    // vlny: shodné příspěvky ve stejném klubu, mezi nimiž není delší ticho než nast.mezera dní
    var mezera = Math.max(1, +nast.mezera || 3) * DEN;
    var poKlubu = {};
    shodne.forEach(function (c) { (poKlubu[c.k] = poKlubu[c.k] || []).push(c); });
    var vlny = [];
    Object.keys(poKlubu).forEach(function (k) {
      var akt = null;
      poKlubu[k].forEach(function (c) {
        if (akt && c.t - akt[akt.length - 1].t <= mezera) akt.push(c);
        else { if (akt) vlny.push(akt); akt = [c]; }
      });
      if (akt) vlny.push(akt);
    });
    vlny = vlny.filter(function (v) { return v.length >= 3; });
    if (!vlny.length) return { vlny: [], duvod: 'nic', S: S, Q: Q };
    // předběžné skóre: síla shody × váha sporu (teplota) × velikost
    vlny.forEach(function (v) {
      var s = 0, h = 0;
      v.forEach(function (c) { s += c.s; h += c.h; });
      v.skore = s * (0.55 + Math.min(1.2, (h / v.length) / Math.max(0.05, S.hP80))) * Math.log(2 + v.length);
    });
    vlny.sort(function (a, c) { return c.skore - a.skore; });
    // rozprostřít v čase: z každého roku nejvýš dvě, celkem nejvýš 9
    var vybrane = [], poRoce = {};
    vlny.forEach(function (v) {
      if (vybrane.length >= 9) return;
      var y = rok(v[0].t);
      if ((poRoce[y] || 0) >= 2) return;
      if (vybrane.length >= 3 && v.skore < vybrane[0].skore * 0.12) return;
      poRoce[y] = (poRoce[y] || 0) + 1;
      vybrane.push(v);
    });
    prubeh('čtu ' + pocetSlovem(vybrane.length, 'vlnu', 'vlny', 'vln') + ' sporu…');
    // dočíst vlákna z doby každé vlny
    var posty = new Map(), skupiny = [];
    var retez = Promise.resolve();
    vybrane.forEach(function (v) {
      retez = retez.then(function () {
        if (zrusene()) return;
        var od = v[0].t, doCas = v[v.length - 1].t;
        var rs = new Set(v.map(function (c) { return String(c.r); }));
        var ids = new Set(v.map(function (c) { return c.id; }));
        return vUseku(db, od - DEN, doCas + DEN, v[0].k).then(function (vse) {
          var moje = [];
          vse.forEach(function (p) {
            var id = String(p.id);
            if (!ids.has(id) && !rs.has(String(p.r || p.id))) return;
            if (!posty.has(id)) posty.set(id, p);
            moje.push(id);
          });
          ids.forEach(function (id) { if (moje.indexOf(id) < 0 && posty.has(id)) moje.push(id); });
          skupiny.push({ v: v, ids: moje });
        });
      });
    });
    return retez.then(function () {
      if (zrusene()) return { zruseno: true };
      var K = mistniKorpus(S, Array.from(posty.values()));
      var shodaL = new Float32Array(K.posty.length);
      kand.forEach(function (c) { var i = K.poId.get(c.id); if (i != null) shodaL[i] = c.s; });
      var vysledky = skupiny.map(function (g) {
        var ix = g.ids.map(function (id) { return K.poId.get(id); }).filter(function (x) { return x != null; })
          .sort(function (a, b) { return K.t[a] - K.t[b]; });
        var jadro = g.v.map(function (c) { return K.poId.get(c.id); }).filter(function (x) { return x != null; })
          .sort(function (a, b) { return K.t[a] - K.t[b]; });
        if (jadro.length < 3) return null;
        return popisVlny(K, Q, ix, jadro, shodaL);
      }).filter(Boolean);
      vysledky.sort(function (a, c) { return a.od - c.od; });
      prezivani(K, vysledky);
      return { vlny: vysledky, K: K, S: S, Q: Q };
    });
  }

  function popisVlny(K, Q, ix, jadro, shoda) {
    var od = K.t[jadro[0]], doCas = K.t[jadro[jadro.length - 1]];
    var klub = K.posty[jadro[0]].k;
    var hlasy = new Set();
    ix.forEach(function (x) { if (K.posty[x].a) hlasy.add(String(K.posty[x].a).toLowerCase()); });
    // teplota v čase: klouzavý průměr
    var syrova = ix.map(function (x) { return K.h[x]; });
    var okno = Math.max(2, Math.round(ix.length / 12));
    var hladka = syrova.map(function (_, i) {
      var s = 0, n = 0;
      for (var j = Math.max(0, i - okno); j <= Math.min(syrova.length - 1, i + okno); j++) { s += syrova[j]; n++; }
      return s / n;
    });
    var vrchol = 0;
    hladka.forEach(function (v, i) { if (v > hladka[vrchol]) vrchol = i; });
    var tPrumer = syrova.reduce(function (s, v) { return s + v; }, 0) / Math.max(1, syrova.length);
    var tVrchol = hladka[vrchol] || 0;

    // zlom: první místo po vrcholu, odkud teplota trvale pod polovinou vrcholu
    var zlom = -1;
    if (tVrchol > Math.max(0.08, K.hMed * 1.3)) {
      for (var i = vrchol + 1; i < hladka.length; i++) {
        var drzi = true;
        for (var j = i; j < Math.min(hladka.length, i + Math.max(3, okno)); j++) if (hladka[j] > tVrchol * 0.55) { drzi = false; break; }
        if (drzi) { zlom = i; break; }
      }
    }
    var zlomInfo = null;
    if (zlom >= 0) {
      // příspěvek, který obrat nejspíš nesl: v okolí zlomu ten s největším „klidem“
      var nej = -1, nejS = -1;
      for (var z = Math.max(vrchol, zlom - okno - 1); z <= Math.min(ix.length - 1, zlom + 1); z++) {
        var zn = K.znaky[ix[z]];
        var s = zn.klid * 2 + zn.smich * 1.2 + zn.zkusenost * 1.3 + zn.fakta * 1 + zn.argument * 0.4 + zn.otazka * 0.6 - K.h[ix[z]] * 3;
        if (s > nejS) { nejS = s; nej = z; }
      }
      var pz = ix[nej];
      var pauza = nej > 0 ? K.t[pz] - K.t[ix[nej - 1]] : 0;
      zlomInfo = { ix: pz, druhy: druhyObratu(K.znaky[pz], pauza) };
    }

    // konec
    var konec;
    var posl = hladka.slice(-Math.max(3, Math.round(hladka.length * 0.2)));
    var tKonec = posl.reduce(function (s, v) { return s + v; }, 0) / posl.length;
    var klidKonec = ix.slice(-Math.max(3, Math.round(ix.length * 0.2))).reduce(function (s, x) { return s + K.znaky[x].klid + K.znaky[x].smich; }, 0);
    var shodaKonec = ix.slice(-Math.max(3, Math.round(ix.length * 0.25))).reduce(function (s, x) { return s + (shoda[x] > 0 ? 1 : 0); }, 0) / Math.max(3, Math.round(ix.length * 0.25));
    if (tKonec > Math.max(tPrumer * 1.05, K.hP80)) konec = { druh: 'utnuto', text: 'utnuto v plném žáru' };
    else if (klidKonec >= 2 && tKonec < tPrumer) konec = { druh: 'smir', text: 'skončilo smírem' };
    else if (shodaKonec < 0.35) konec = { druh: 'odbocilo', text: 'odbočilo k jinému tématu' };
    else konec = { druh: 'vyhaslo', text: 'vyhaslo samo' };

    // slova té doby: výrazná ve vlně, ale ne v dotazu
    var vDotazu = {};
    Q.slova.forEach(function (x) { vDotazu[x.k] = 1; });
    var tfV = Object.create(null);
    ix.forEach(function (x) { var tf = K.tf[x]; for (var k in tf) tfV[k] = (tfV[k] || 0) + 1; });
    var slovaDoby = Object.keys(tfV).filter(function (k) { return !vDotazu[k] && tfV[k] >= 2 && dfOdhad(K, k) < K.N * 0.05 && !jeTon(slovoKmene(K, k)); })
      .map(function (k) { return { k: k, w: tfV[k] * idf(K, k) }; })
      .sort(function (a, b) { return b.w - a.w; }).slice(0, 6)
      .map(function (x) { return slovoKmene(K, x.k); });

    // kandidáti na myšlenky, které přežily: klidné, věcné věty s tématem
    var myslenky = [];
    ix.forEach(function (x) {
      if (K.h[x] > Math.max(0.15, K.hMed * 1.5)) return;
      var p = K.posty[x];
      vety(p.x).forEach(function (v) {
        if (v.length < 50 || v.length > 320) return;
        var tok = tokeny(v), tema = 0, vlastni = Object.create(null);
        tok.forEach(function (k) { if (vDotazu[k]) tema++; else if (dfOdhad(K, k) < K.N * 0.03) vlastni[k] = 1; });
        if (!tema) return;
        var zn = teplota(v);
        var sk = tema * 1.2 + zn.argument * 0.8 + zn.zkusenost * 1 + zn.fakta * 0.6 - zn.h * 4;
        if (sk < 1.5) return;
        myslenky.push({ ix: x, v: v, sk: sk, klice: Object.keys(vlastni).slice(0, 12) });
      });
    });
    myslenky.sort(function (a, b) { return b.sk - a.sk; });
    myslenky = myslenky.slice(0, 6);

    var shodaSum = 0;
    jadro.forEach(function (x) { shodaSum += shoda[x]; });
    return {
      klub: klub, od: od, do: doCas, n: ix.length, hlasy: hlasy.size, ix: ix, jadro: jadro,
      krivka: hladka, vrchol: vrchol, zlom: zlom, zlomInfo: zlomInfo, tPrumer: tPrumer, tVrchol: tVrchol,
      konec: konec, slovaDoby: slovaDoby, myslenky: myslenky, shodaSum: shodaSum,
      ukazka: jadro.slice().sort(function (a, b) { return shoda[b] * (1 - 0.6 * K.h[b]) - shoda[a] * (1 - 0.6 * K.h[a]); })[0]
    };
  }
  function vety(text) {
    return String(text || '').split(/(?<=[.!?…])\s+(?=[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ0-9„"])/).map(function (s) { return s.trim(); }).filter(Boolean);
  }
  function druhyObratu(zn, pauza) {
    var d = [];
    if (zn.klid) d.push('uznání');
    if (zn.smich) d.push('humor');
    if (zn.zkusenost) d.push('zkušenost');
    if (zn.fakta) d.push('fakta');
    if (zn.otazka) d.push('otázka');
    if (pauza > 12 * 3600000) d.push('přestávka');
    if (!d.length) d.push('klidný tón');
    return d;
  }
  /* Myšlenka přežila, když se její výrazná slova (aspoň polovina, aspoň 2)
     objevila i v některé z pozdějších ozvěn. */
  function prezivani(K, vlny) {
    vlny.forEach(function (o, i) {
      o.prezilo = [];
      o.myslenky.forEach(function (m) {
        if (m.klice.length < 2) return;
        var roky = [];
        for (var j = i + 1; j < vlny.length; j++) {
          var w = vlny[j], potreba = Math.max(2, Math.ceil(m.klice.length * 0.4)), nalez = 0;
          var slovaW = Object.create(null);
          w.ix.forEach(function (x) { for (var k in K.tf[x]) slovaW[k] = 1; });
          m.klice.forEach(function (k) { if (slovaW[k]) nalez++; });
          if (nalez >= potreba && roky.indexOf(rok(w.od)) < 0) roky.push(rok(w.od));
        }
        o.prezilo.push({ m: m, roky: roky });
      });
      o.prezilo.sort(function (a, b) { return b.roky.length - a.roky.length || b.m.sk - a.m.sk; });
      var videne = {};
      o.prezilo = o.prezilo.filter(function (x) { var k = x.m.v.slice(0, 60); if (videne[k]) return false; videne[k] = 1; return true; }).slice(0, 2);
    });
  }

  /* Co obvykle pomohlo – souhrn napříč ozvěnami */
  function moudrost(K, vlny, rozsah) {
    var obraty = {}, konce = {}, delky = [];
    vlny.forEach(function (o) {
      delky.push(o.do - o.od);
      konce[o.konec.druh] = (konce[o.konec.druh] || 0) + 1;
      if (o.zlomInfo) o.zlomInfo.druhy.forEach(function (d) { obraty[d] = (obraty[d] || 0) + 1; });
    });
    var nejObrat = Object.keys(obraty).sort(function (a, b) { return obraty[b] - obraty[a]; });
    var nejKonec = Object.keys(konce).sort(function (a, b) { return konce[b] - konce[a]; })[0];
    var vety = [];
    if (vlny.length >= 2) {
      var roky = vlny.map(function (o) { return rok(o.od); });
      var kluby = {};
      vlny.forEach(function (o) { kluby[o.klub] = 1; });
      var nk = Object.keys(kluby).length;
      vety.push('Tahle debata tu už proběhla ' + vlny.length + '×' + (rozsah !== 'klub' && nk > 1 ? ' ' + ({ 2: 've dvou', 3: 've třech', 4: 've čtyřech' }[nk] || 'v ' + nk) + ' klubech' : '') + ', poprvé ' + roky[0] + ', naposledy ' + roky[roky.length - 1] + '.');
      vety.push('Obvykle trvala ' + trvani(median(delky)) + '.');
    }
    var KONCE = { smir: 'nejčastěji skončila smírem', vyhaslo: 'nejčastěji vyhasla sama', utnuto: 'nejčastěji byla utnuta v plném žáru', odbocilo: 'nejčastěji odbočila k jinému tématu' };
    if (nejKonec && vlny.length >= 2) vety.push('A ' + KONCE[nejKonec] + '.');
    var POPIS = { 'uznání': 'když někdo uznal kus pravdy té druhé strany', 'humor': 'když to někdo odlehčil', 'zkušenost': 'když někdo přinesl vlastní zkušenost', 'fakta': 'když přišla fakta nebo zdroj', 'otázka': 'když někdo položil otázku místo tvrzení', 'přestávka': 'po pauze, kdy se půl dne nepsalo', 'klidný tón': 'když někdo prostě odpověděl klidně' };
    var s = nejObrat.filter(function (d) { return d !== 'klidný tón'; }).slice(0, 2);
    if (!s.length && nejObrat.length) s = nejObrat.slice(0, 1);
    if (s.length) vety.push('Ke klidu se debata nejčastěji obrátila, ' + s.map(function (d) { return POPIS[d]; }).join(', nebo ') + '.');
    return vety;
  }

  /* ======================================================================
     ALMANACH – spory, které se v klubu vracejí (bez dotazu)
     dny s nejvyšší teplotou → výrazná slova dne → shluky → aspoň 3 roky
     ====================================================================== */
  var almCache = {};
  function almanach(rozsah, slug, prubeh, zrusene) {
    var klic = rozsah === 'klub' ? slug : '*';
    if (almCache[klic] && Date.now() - almCache[klic].cas < 30 * 60000) return Promise.resolve(almCache[klic].v);
    var db, S = novyPrehled(), dny = new Map(), om = omezene();
    return otevriPamet().then(function (d) {
      db = d;
      if (!db) return null;
      return pametKluby().then(function (kl) { kl.forEach(function (k) { S.nazvy[k.slug] = k.nazev || k.slug; }); });
    }).then(function () {
      if (!db) return null;
      var dalsiHlaseni = 0;
      return projdi(db, rozsah, slug, function (davka) {
        if (zrusene()) return false;
        for (var i = 0; i < davka.length; i++) {
          var p = davka[i];
          if (!p || !p.k || om[p.k] || !p.x) continue;
          var tms = Date.parse(p.t);
          if (!(tms > 0)) continue;
          var tok = tokeny(p.x);
          prehledPrispevek(S, p, tok, tms);
          var key = Math.floor(tms / DEN) + ':' + p.k;
          var o = dny.get(key);
          if (!o) dny.set(key, o = { den: Math.floor(tms / DEN), k: p.k, n: 0, h: 0 });
          o.n++; o.h += teplota(p.x).h;
        }
        if (S.N >= dalsiHlaseni) { dalsiHlaseni = S.N + 40000; prubeh('procházím Paměť… ' + cislo(S.N) + ' příspěvků'); }
      });
    }).then(function () {
      if (!db) return null;
      if (zrusene()) return null;
      dokonciPrehled(S);
      var K = { S: S, N: S.N };
      var seznam = [];
      dny.forEach(function (o) { if (o.n >= 5) { o.hp = o.h / o.n; o.sk = o.hp * Math.log(1 + o.n); seznam.push(o); } });
      dny = null;
      if (seznam.length < 10) return { S: S, a: [] };
      seznam.sort(function (a, b) { return b.sk - a.sk; });
      var mez = Math.max(S.hP80, 0.1);
      var horke = seznam.filter(function (o) { return o.hp >= mez; }).slice(0, 400);
      if (horke.length < 12) horke = seznam.slice(0, Math.max(12, Math.min(400, Math.round(seznam.length * 0.08))));
      prubeh('čtu ' + pocetSlovem(horke.length, 'horký den', 'horké dny', 'horkých dní') + '…');
      // dočíst texty horkých dnů (po dnech, jen dotčené kluby)
      var poDnech = new Map();
      horke.forEach(function (o) { var a = poDnech.get(o.den); if (!a) poDnech.set(o.den, a = []); a.push(o); });
      var povrch = Object.create(null);
      var retez = Promise.resolve();
      poDnech.forEach(function (sk, den) {
        retez = retez.then(function () {
          if (zrusene()) return;
          return vUseku(db, den * DEN, den * DEN + DEN - 1, sk.length === 1 ? sk[0].k : null).then(function (vse) {
            sk.forEach(function (o) {
              var tf = Object.create(null);
              vse.forEach(function (p) {
                if (p.k !== o.k || !p.x) return;
                tokeny(p.x, povrch).forEach(function (k) { tf[k] = (tf[k] || 0) + 1; });
              });
              var v = Object.keys(tf).filter(function (k) { var d = dfOdhad(K, k); return d >= 3 * VZOREK && d < S.N * 0.04 && !jeTon(povrch[k] ? povrch[k][0] : k); })
                .map(function (k) { return [k, (1 + Math.log(tf[k])) * idf(K, k)]; })
                .sort(function (a, b) { return b[1] - a[1]; }).slice(0, 24);
              var n = 0; v.forEach(function (x) { n += x[1] * x[1]; }); n = Math.sqrt(n) || 1;
              o.v = new Map(v.map(function (x) { return [x[0], x[1] / n]; }));
              o.t = den * DEN;
            });
          });
        });
      });
      return retez.then(function () {
        if (zrusene()) return null;
        function cos(a, b) { var s = 0; a.forEach(function (w, k) { var u = b.get(k); if (u) s += w * u; }); return s; }
        var shluky = [];
        horke.forEach(function (o) {
          if (!o.v || !o.v.size) return;
          var nej = null, nejS = 0.22;
          shluky.forEach(function (s) { var c = cos(o.v, s.v); if (c > nejS) { nejS = c; nej = s; } });
          if (!nej) { shluky.push({ dny: [o], v: new Map(o.v) }); return; }
          nej.dny.push(o);
          o.v.forEach(function (w, k) { nej.v.set(k, (nej.v.get(k) || 0) + w); });
          var n = 0; nej.v.forEach(function (w) { n += w * w; }); n = Math.sqrt(n) || 1;
          nej.v.forEach(function (w, k) { nej.v.set(k, w / n); });
        });
        var out = shluky.map(function (s) {
          var roky = {}, kluby = {};
          s.dny.forEach(function (o) { roky[rok(o.t)] = 1; kluby[o.k] = (kluby[o.k] || 0) + 1; });
          var slova = Array.from(s.v.entries()).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 5).map(function (x) { var p = povrch[x[0]]; return p ? p[0] : x[0]; });
          var hlavni = Object.keys(kluby).sort(function (a, b) { return kluby[b] - kluby[a]; });
          return { roky: Object.keys(roky).map(Number).sort(), slova: slova, dny: s.dny.length, kluby: hlavni, h: s.dny.reduce(function (a, o) { return a + o.hp; }, 0) / s.dny.length };
        }).filter(function (s) { return s.roky.length >= 3; })
          .sort(function (a, b) { return b.roky.length - a.roky.length || b.dny - a.dny; }).slice(0, 14);
        var vysl = { S: S, a: out };
        almCache[klic] = { cas: Date.now(), v: vysl };
        return vysl;
      });
    });
  }

  /* ======================================================================
     VZHLED (proměnné --hb-* z okoun-kapybara.css, s náhradními hodnotami)
     ====================================================================== */
  var CSS = [
    '#hbx-dok-doplnku{position:fixed;z-index:1255;display:flex;align-items:center;gap:8px}',
    'html:not(.hbx-ma-dok) #hbx-dok-doplnku{display:none}',
    '@media (min-width:1200px) and (hover:hover) and (pointer:fine){#hbx-dok-doplnku{left:90px;top:14px;flex-direction:column;width:52px;padding:10px 0;border:1px solid var(--hb-line,rgba(0,0,0,.12));border-radius:20px;background:var(--hb-surface,#fff);box-shadow:var(--hb-shadow,0 10px 30px -12px rgba(0,0,0,.35))}html.hbx-ma-dok[data-ui-mode="standard"] body{padding-left:156px}}',
    '@media (max-width:1199.98px),(hover:none),(pointer:coarse){#hbx-dok-doplnku{right:12px;bottom:12px;flex-direction:row}}',
    '.hbx-dok-btn{position:relative!important;inset:auto!important;width:40px;height:40px;padding:0!important;justify-content:center;border-radius:14px!important;box-shadow:none!important;font-size:1.15rem!important}',
    '#hbx-dok-doplnku .hbx-dok-btn{border:1px solid var(--hb-line,rgba(0,0,0,.12));background:var(--hb-surface,#fff);color:var(--hb-ink,#1b1d22);cursor:pointer}',
    '.hbx-dok-btn:hover{border-color:var(--hb-primary,#3b6fd8)}',
    '.hbo-btn{display:flex;align-items:center;justify-content:center;border:1px solid var(--hb-line,rgba(0,0,0,.12));background:var(--hb-surface,#fff);color:var(--hb-ink,#1b1d22);font:600 18px/1 system-ui,sans-serif;cursor:pointer}',
    '.hbo-btn[hidden]{display:none!important}',
    '.hbo{position:fixed;z-index:1401;display:flex;flex-direction:column;min-width:340px;min-height:240px;max-width:calc(100vw - 16px);max-height:calc(100vh - 16px);overflow:hidden;resize:both;border:1px solid var(--hb-line-strong,rgba(0,0,0,.18));border-radius:16px;background:var(--hb-surface,#fff);color:var(--hb-ink,#1b1d22);font:14px/1.5 var(--hb-font-ui,system-ui,sans-serif);box-shadow:0 30px 60px -20px rgba(0,0,0,.45)}',
    '.hbo[hidden],.hbo [hidden]{display:none!important}',
    '.hbo__lista{flex:none;display:flex;align-items:center;gap:4px;padding:6px 6px 6px 12px;border-top:3px solid var(--hb-primary,#3b6fd8);border-bottom:1px solid var(--hb-line,rgba(0,0,0,.1));cursor:grab;user-select:none;touch-action:none}',
    '.hbo-tah .hbo__lista{cursor:grabbing}',
    '.hbo__titul{flex:1;min-width:0;font-weight:700;font-size:.92rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.hbo__titul small{margin-left:6px;font-weight:500;color:var(--hb-ink-3,#6b7280);font-size:.72rem}',
    '.hbo__b{flex:none;display:grid;place-items:center;min-width:30px;height:30px;padding:0 8px;border:0;border-radius:8px;background:transparent;color:var(--hb-ink-2,#444);font:600 13px/1 var(--hb-font-ui,system-ui,sans-serif);cursor:pointer}',
    '.hbo__b:hover,.hbo__b:focus-visible{background:var(--hb-surface-2,rgba(0,0,0,.06));color:var(--hb-ink,#111)}',
    '.hbo__b[aria-pressed="true"]{background:var(--hb-surface-2,rgba(0,0,0,.08));color:var(--hb-ink,#111);box-shadow:inset 0 -2px 0 var(--hb-primary,#3b6fd8)}',
    '.hbo__telo{flex:1;min-height:0;overflow:auto;padding:12px 16px 16px;overscroll-behavior:contain}',
    '.hbo__pata{flex:none;padding:7px 14px;border-top:1px solid var(--hb-line,rgba(0,0,0,.1));color:var(--hb-ink-3,#6b7280);font-size:.74rem;display:flex;gap:10px;align-items:center;flex-wrap:wrap}',
    '.hbo__pata button{border:0;background:none;color:var(--hb-link,var(--hb-primary,#3b6fd8));font:inherit;cursor:pointer;padding:0}',
    '.hbo__rozsah{display:inline-flex;gap:2px;margin:0 0 10px;padding:2px;border:1px solid var(--hb-line,rgba(0,0,0,.12));border-radius:10px}',
    '.hbo__seg{height:26px;padding:0 10px;border:0;border-radius:8px;background:transparent;color:var(--hb-ink-2,#555);font:600 .76rem/1 var(--hb-font-ui,system-ui,sans-serif);cursor:pointer}',
    '.hbo__seg[aria-pressed="true"]{background:var(--hb-surface-2,rgba(0,0,0,.08));color:var(--hb-ink,#111);box-shadow:inset 0 -2px 0 var(--hb-primary,#3b6fd8)}',
    '.hbo__klub{font-size:.8rem;font-weight:600;color:var(--hb-link,var(--hb-primary,#3b6fd8));text-decoration:none}',
    '.hbo__klub:hover{text-decoration:underline}',
    '.hbo__tema{display:flex;flex-wrap:wrap;gap:5px;align-items:center;margin:0 0 10px}',
    '.hbo__tema b{font-size:.74rem;color:var(--hb-ink-3,#6b7280);font-weight:600;margin-right:2px}',
    '.hbo__slovo{display:inline-flex;align-items:center;gap:3px;padding:2px 8px;border:1px solid var(--hb-line,rgba(0,0,0,.12));border-radius:999px;font-size:.78rem;background:var(--hb-bg,transparent);color:var(--hb-ink-2,#444)}',
    '.hbo__slovo button{border:0;background:none;padding:0 0 0 2px;color:var(--hb-ink-3,#888);cursor:pointer;font:inherit}',
    '.hbo__pole{display:flex;gap:6px;margin:0 0 12px}',
    '.hbo__pole input{flex:1;min-width:0;height:34px;padding:0 10px;border:1px solid var(--hb-line-strong,rgba(0,0,0,.18));border-radius:10px;background:var(--hb-bg,#fff);color:inherit;font:inherit}',
    '.hbo__pole button,.hbo__tl{height:34px;padding:0 12px;border:1px solid var(--hb-line-strong,rgba(0,0,0,.18));border-radius:10px;background:var(--hb-surface,#fff);color:inherit;font:600 .8rem/1 var(--hb-font-ui,system-ui,sans-serif);cursor:pointer}',
    '.hbo__pole button:hover,.hbo__tl:hover{border-color:var(--hb-primary,#3b6fd8)}',
    '.hbo__osa{position:relative;height:46px;margin:4px 4px 14px}',
    '.hbo__osa::before{content:"";position:absolute;left:0;right:0;top:22px;height:1px;background:var(--hb-line-strong,rgba(0,0,0,.2))}',
    '.hbo__osa-rok{position:absolute;top:30px;transform:translateX(-50%);font-size:.66rem;color:var(--hb-ink-3,#888);white-space:nowrap}',
    '.hbo__osa-tecka{position:absolute;top:22px;transform:translate(-50%,-50%);border-radius:50%;border:2px solid var(--hb-surface,#fff);cursor:pointer;padding:0}',
    '.hbo__osa-tecka:hover,.hbo__osa-tecka:focus-visible{outline:2px solid var(--hb-primary,#3b6fd8);outline-offset:1px}',
    '.hbo__osa-dnes{position:absolute;top:10px;width:2px;height:24px;background:var(--hb-primary,#3b6fd8);border-radius:2px}',
    '.hbo__moudrost{margin:0 0 14px;padding:10px 14px;border-left:3px solid var(--hb-primary,#3b6fd8);border-radius:0 10px 10px 0;background:var(--hb-surface-2,rgba(0,0,0,.035));font-family:var(--hb-font-read,inherit);font-size:.9rem}',
    '.hbo__moudrost p{margin:0 0 4px}.hbo__moudrost p:last-child{margin:0}',
    '.hbo__karta{margin:0 0 12px;padding:12px 14px;border:1px solid var(--hb-line,rgba(0,0,0,.1));border-radius:12px;background:var(--hb-bg,transparent);scroll-margin-top:8px}',
    '.hbo__karta--zvyraznena{border-color:var(--hb-primary,#3b6fd8)}',
    '.hbo__hlava{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;margin-bottom:6px}',
    '.hbo__rok{font:700 1.15rem/1 var(--hb-font-display,inherit)}',
    '.hbo__meta{font-size:.76rem;color:var(--hb-ink-3,#6b7280)}',
    '.hbo__konec{margin-left:auto;font-size:.72rem;padding:2px 8px;border-radius:999px;background:var(--hb-surface-2,rgba(0,0,0,.06));color:var(--hb-ink-2,#444)}',
    '.hbo__krivka{display:block;width:100%;height:46px;margin:2px 0 8px}',
    '.hbo__radek{margin:6px 0 0;font-size:.84rem}',
    '.hbo__radek>b{display:block;font-size:.7rem;letter-spacing:.04em;text-transform:uppercase;color:var(--hb-ink-3,#6b7280);font-weight:600;margin-bottom:1px}',
    '.hbo__citat{display:block;margin:2px 0 0;padding:2px 0 2px 10px;border-left:2px solid var(--hb-line-strong,rgba(0,0,0,.2));font-family:var(--hb-font-read,inherit);color:var(--hb-ink,#222);text-decoration:none}',
    'a.hbo__citat:hover{border-left-color:var(--hb-primary,#3b6fd8)}',
    '.hbo__stitek{display:inline-block;margin:0 4px 0 0;padding:0 6px;border-radius:6px;font-size:.72rem;background:var(--hb-surface-2,rgba(0,0,0,.06));color:var(--hb-ink-2,#444)}',
    '.hbo__navrat{font-size:.72rem;color:var(--hb-ink-3,#6b7280)}',
    '.hbo__zrcadlo{margin-top:8px;padding:6px 10px;border-radius:8px;border:1px dashed var(--hb-line-strong,rgba(0,0,0,.2));font-size:.8rem}',
    '.hbo__zprava{margin:24px 8px;color:var(--hb-ink-2,#555);font-size:.9rem;text-align:center}',
    '.hbo__zprava p{margin:0 0 8px}',
    '.hbo__alm{display:grid;gap:8px}',
    '.hbo__alm-radek{display:grid;grid-template-columns:1fr auto;gap:2px 10px;align-items:center;padding:8px 12px;border:1px solid var(--hb-line,rgba(0,0,0,.1));border-radius:10px;background:var(--hb-bg,transparent);text-align:left;color:inherit;font:inherit;cursor:pointer}',
    '.hbo__alm-radek:hover{border-color:var(--hb-primary,#3b6fd8)}',
    '.hbo__alm-slova{font-weight:600}',
    '.hbo__alm-roky{grid-column:1/-1;font-size:.74rem;color:var(--hb-ink-3,#6b7280)}',
    '.hbo__nast label{display:flex;gap:8px;align-items:flex-start;margin:0 0 10px;font-size:.86rem}',
    '.hbo__nast input[type="text"],.hbo__nast input[type="number"]{height:30px;padding:0 8px;border:1px solid var(--hb-line-strong,rgba(0,0,0,.18));border-radius:8px;background:var(--hb-bg,#fff);color:inherit;font:inherit}',
    '.hbo__nast small{display:block;color:var(--hb-ink-3,#6b7280);font-size:.74rem}',
    '.hbo__eticka{margin-top:14px;font-size:.74rem;color:var(--hb-ink-3,#6b7280)}',
    '.hbo-cip{height:28px;min-width:28px;margin-left:2px;padding:0 7px;border:0;border-radius:8px;background:transparent;color:var(--hb-ink-3,#6b7280);font:600 15px/1 system-ui,sans-serif;cursor:pointer}',
    '.hbo-cip:hover,.hbo-cip:focus-visible{background:var(--hb-surface-2,rgba(0,0,0,.06));color:var(--hb-ink,#111)}',
    '@media print{.hbo,.hbo-btn,.hbo-cip{display:none!important}}',
    '@media (prefers-reduced-motion:no-preference){.hbo__karta{transition:border-color .2s}}'
  ].join('\n');
  function pridejStyl() {
    if (document.getElementById('hbo-styl')) return;
    var s = el('style'); s.id = 'hbo-styl'; s.textContent = CSS;
    (document.head || html).appendChild(s);
  }

  /* barva teploty: studená modrošedá → teplá cihlová, střídmě */
  function barvaTeploty(h, K) {
    var r = Math.max(0, Math.min(1, h / Math.max(0.45, (K ? K.hP80 : 0.3) * 1.6)));
    var hue = 210 - r * 195;                // 210 (modrá) → 15 (cihlová)
    var sat = 22 + r * 38;
    return 'hsl(' + Math.round(hue) + ' ' + Math.round(sat) + '% 52%)';
  }
  function slovemTeplota(h, K) {
    if (h < Math.max(K.hMed * 1.2, 0.08)) return 'klidná';
    if (h < Math.max(K.hP80 * 1.15, 0.22)) return 'živá';
    if (h < Math.max(K.hP80 * 1.9, 0.42)) return 'vyhrocená';
    return 'výheň';
  }

  /* ======================================================================
     OKNO
     ====================================================================== */
  var okno = null, teloEl, pataEl, titulEl, bSpor, bAlm, bNast, tlacitko = null;
  var posledni = { kontext: null, dotaz: null, text: '' };
  var beh = 0;

  function postavOkno() {
    okno = el('section', 'hbo');
    okno.setAttribute('role', 'dialog');
    okno.setAttribute('aria-label', 'Ozvěny');
    okno.hidden = true;
    var lista = el('div', 'hbo__lista');
    titulEl = el('div', 'hbo__titul', '〰 Ozvěny');
    var maly = el('small', null, 'dlouhá paměť sporů');
    titulEl.appendChild(maly);
    bSpor = tlac('hbo__b', 'Tento spor', 'Ozvěny debaty, kterou máš před sebou', function () { stav.pohled = 'spor'; ulozOkno(); kresli(); });
    bAlm = tlac('hbo__b', '📖', 'Almanach: spory, které se v klubu vracejí', function () { stav.pohled = 'almanach'; ulozOkno(); kresli(); });
    bNast = tlac('hbo__b', '⚙', 'Nastavení', function () { stav.pohled = stav.pohled === 'nast' ? 'spor' : 'nast'; ulozOkno(); kresli(); });
    var bZav = tlac('hbo__b', '✕', 'Zavřít (Shift+O)', zavri);
    [titulEl, bSpor, bAlm, bNast, bZav].forEach(function (x) { lista.appendChild(x); });
    teloEl = el('div', 'hbo__telo');
    teloEl.setAttribute('aria-live', 'polite');
    pataEl = el('div', 'hbo__pata');
    okno.appendChild(lista); okno.appendChild(teloEl); okno.appendChild(pataEl);
    document.body.appendChild(okno);
    tahani(okno, lista);
    new ResizeObserver(function () {
      if (okno.hidden) return;
      var r = okno.getBoundingClientRect();
      if (Math.abs(r.width - stav.w) > 2 || Math.abs(r.height - stav.h) > 2) { stav.w = Math.round(r.width); stav.h = Math.round(r.height); ulozOkno(); }
    }).observe(okno);
  }
  function pravyPruh() { var v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hb-pravy-pruh')); return isFinite(v) ? v : 0; }
  function umisti() {
    var w = Math.min(stav.w || 620, window.innerWidth - 16);
    var h = Math.min(stav.h || 700, window.innerHeight - 16);
    var pruh = pravyPruh();   // pruh nástrojů u pravé hrany – okno se otevírá vlevo od něj
    var x = stav.x == null ? window.innerWidth - w - 16 - pruh : stav.x;
    var y = stav.y == null ? Math.max(8, Math.round((window.innerHeight - h) / 2)) : stav.y;
    x = Math.max(Math.min(x, window.innerWidth - pruh - 8 - w), 8 - w + 120);
    y = Math.min(Math.max(y, 8), window.innerHeight - 40);
    okno.style.width = w + 'px'; okno.style.height = h + 'px';
    okno.style.left = x + 'px'; okno.style.top = y + 'px';
  }
  function tahani(o, lista) {
    lista.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || e.target.closest('button, a, input, select')) return;
      e.preventDefault();
      var r = o.getBoundingClientRect();
      var dx = e.clientX - r.left, dy = e.clientY - r.top;
      html.classList.add('hbo-tah');
      try { lista.setPointerCapture(e.pointerId); } catch (err) { /* starší prohlížeč */ }
      function pohyb(ev) { o.style.left = Math.round(ev.clientX - dx) + 'px'; o.style.top = Math.round(ev.clientY - dy) + 'px'; }
      function konec() {
        lista.removeEventListener('pointermove', pohyb);
        lista.removeEventListener('pointerup', konec);
        lista.removeEventListener('pointercancel', konec);
        html.classList.remove('hbo-tah');
        var r2 = o.getBoundingClientRect();
        stav.x = Math.round(r2.left); stav.y = Math.round(r2.top);
        umisti(); ulozOkno();
      }
      lista.addEventListener('pointermove', pohyb);
      lista.addEventListener('pointerup', konec);
      lista.addEventListener('pointercancel', konec);
    });
  }
  function otevri() {
    if (!okno) postavOkno();
    okno.hidden = false;
    umisti();
    if (tlacitko) tlacitko.setAttribute('aria-pressed', 'true');
  }
  function zavri() {
    if (okno) okno.hidden = true;
    if (tlacitko) tlacitko.setAttribute('aria-pressed', 'false');
  }
  function prepni() {
    if (okno && !okno.hidden) return zavri();
    otevri();
    posledni.kontext = kontextZObrazovky();
    posledni.text = '';
    stav.pohled = stav.pohled === 'nast' ? 'spor' : stav.pohled;
    kresli();
  }
  function zprava(radky, akce) {
    teloEl.textContent = '';
    var z = el('div', 'hbo__zprava');
    radky.forEach(function (r) { z.appendChild(el('p', null, r)); });
    if (akce) z.appendChild(akce);
    teloEl.appendChild(z);
  }
  function tlacitkoPamet(text) {
    return tlac('hbo__tl', text || '🧠 Otevřít Paměť', 'Otevře doplněk Paměť, kde se dá klub nasát do historie', function () {
      window.dispatchEvent(new CustomEvent('hbx-pamet', { detail: { akce: 'otevri' } }));
    });
  }

  function rozsahTed() {
    var slug = slugKlubu();
    return slug && nast.kde === 'klub' ? 'klub' : 'vse';
  }
  function kresli() {
    if (!okno) return;
    bSpor.setAttribute('aria-pressed', String(stav.pohled === 'spor'));
    bAlm.setAttribute('aria-pressed', String(stav.pohled === 'almanach'));
    bNast.setAttribute('aria-pressed', String(stav.pohled === 'nast'));
    var muj = ++beh;
    if (stav.pohled === 'nast') return kresliNastaveni();
    var slug = slugKlubu();
    if (soukromaStranka()) return zprava(['Tady Ozvěny nic nečtou.']);
    if (slug && omezene()[slug]) return zprava(['🔒 Klub s omezeným vstupem – Ozvěny ho nečtou.']);
    var rozsah = rozsahTed();
    var zrusene = function () { return muj !== beh || !okno || okno.hidden; };
    var prubeh = function (t) { if (muj === beh) { zprava([t]); pataEl.textContent = ''; } };
    var D = null;
    if (stav.pohled !== 'almanach') {
      if (posledni.text) D = navrhDotazu([], posledni.text);
      else if (posledni.kontext && posledni.kontext.length) D = navrhDotazu(posledni.kontext, '');
      else return kresliBezKontextu();
    }
    zprava(['čtu Paměť…']);
    otevriPamet().then(function (db) {
      if (muj !== beh) return;
      if (!db) return zprava(['Ozvěny stojí na doplňku Paměť, který si archiv klubů drží v tvém prohlížeči. Paměť tu zatím nic nemá.', 'Nainstaluj okoun-kapybara-pamet.user.js a čti kluby (nebo je v Paměti nech nasát).'], tlacitkoPamet());
      if (stav.pohled === 'almanach') {
        return almanach(rozsah, slug, prubeh, zrusene).then(function (r) {
          if (muj !== beh || !r) return;
          kresliPatu(r.S, rozsah, slug);
          if (r.S.N < 200) return malo(r.S, rozsah);
          kresliAlmanach(r.S, r.a, rozsah);
        });
      }
      return najdiOzveny(rozsah, slug, D, prubeh, zrusene).then(function (r) {
        if (muj !== beh || !r || r.zruseno) return;
        kresliPatu(r.S, rozsah, slug);
        if (r.S.N < 200) return malo(r.S, rozsah);
        kresliOzveny(r, D, rozsah);
      });
    }).catch(function (e) {
      if (muj === beh) zprava(['Něco se nepovedlo: ' + (e && e.message || e)]);
    });
  }
  function malo(S, rozsah) {
    zprava([(rozsah === 'klub' ? 'Z tohohle klubu je v Paměti jen ' : 'V Paměti je zatím jen ') + pocetSlovem(S.N, 'příspěvek', 'příspěvky', 'příspěvků') + '. Na ozvěny je potřeba delší historie.',
      'Paměť si pamatuje, co čteš; v ní se dají kluby i nasát do historie.'], tlacitkoPamet());
  }
  function kresliPatu(S, rozsah, slug) {
    pataEl.textContent = '';
    var t = (rozsah === 'klub' ? (S.nazvy[slug] || slug) : 'Celá Paměť') + ' · ' + pocetSlovem(S.N, 'příspěvek', 'příspěvky', 'příspěvků') +
      (rozsah === 'vse' ? ' z ' + pocetSlovem(S.kluby.size, 'klubu', 'klubů', 'klubů') : '') +
      (S.N ? ' · od ' + datum(S.nejstarsi) : '') + (S.maOtisky ? ' · i podle významu (model)' : '');
    pataEl.appendChild(el('span', null, t));
  }
  /* přepínač Všude / Jen tento klub – jen když jsem v klubu */
  function kresliRozsah() {
    var slug = slugKlubu();
    if (!slug) return null;
    var box = el('div', 'hbo__rozsah');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', 'Kde hledat');
    [['vse', 'Všude'], ['klub', 'Jen v tomto klubu']].forEach(function (o) {
      var b = tlac('hbo__seg', o[1], o[0] === 'vse' ? 'Ozvěny z celé Paměti – kdekoli na Okounu' : 'Jen z klubu, ve kterém právě jsem', function () {
        if (nast.kde === o[0]) return;
        nast.kde = o[0]; ulozNast(); kresli();
      });
      b.setAttribute('aria-pressed', String((nast.kde === 'klub' ? 'klub' : 'vse') === o[0]));
      box.appendChild(b);
    });
    return box;
  }
  function kresliPoleDotazu(Q) {
    var box = el('div');
    var r = kresliRozsah();
    if (r) box.appendChild(r);
    if (Q && Q.slova.length) {
      var t = el('div', 'hbo__tema');
      t.appendChild(el('b', null, Q.rucne ? 'Hledám:' : 'Tvoje debata je o:'));
      Q.slova.slice(0, 10).forEach(function (s) {
        var c = el('span', 'hbo__slovo', s.s);
        c.appendChild(tlac('', '×', 'Bez tohoto slova', function () {
          var zbyle = Q.slova.filter(function (x) { return x !== s; }).map(function (x) { return x.s; });
          posledni.text = zbyle.join(' ');
          kresli();
        }));
        t.appendChild(c);
      });
      box.appendChild(t);
    }
    var f = el('form', 'hbo__pole');
    var inp = el('input');
    inp.type = 'text';
    inp.placeholder = 'nebo napiš, o čem spor je (třeba: očkování povinné děti)';
    inp.value = posledni.text || '';
    f.appendChild(inp);
    var b = el('button', null, 'Hledat ozvěny'); b.type = 'submit';
    f.appendChild(b);
    f.addEventListener('submit', function (e) { e.preventDefault(); posledni.text = inp.value.trim(); if (!posledni.text) posledni.kontext = kontextZObrazovky(); kresli(); });
    box.appendChild(f);
    return box;
  }
  function kresliBezKontextu() {
    teloEl.textContent = '';
    pataEl.textContent = '';
    teloEl.appendChild(kresliPoleDotazu(null));
    var z = el('div', 'hbo__zprava');
    z.appendChild(el('p', null, 'Napiš, o čem spor byl – Ozvěny ho najdou kdekoli v Paměti, i když si nepamatuješ, ve kterém klubu to bylo.'));
    z.appendChild(el('p', null, 'Nebo klepni na 〰 u příspěvku, ke kterému chceš ozvěny.'));
    z.appendChild(tlac('hbo__tl', '📖 Co se vrací', 'Almanach opakujících se sporů', function () { stav.pohled = 'almanach'; kresli(); }));
    teloEl.appendChild(z);
  }

  function kresliOzveny(r, D, rozsah) {
    var K = r.K, Q = r.Q || { slova: [], rucne: D.rucne };
    teloEl.textContent = '';
    teloEl.appendChild(kresliPoleDotazu(Q));
    var vlny = r.vlny;
    if (!vlny.length) {
      var z = el('div', 'hbo__zprava');
      z.appendChild(el('p', null, r.duvod === 'slova' ? 'Z textu se nedalo vyčíst, o čem debata je. Zkus napsat téma vlastními slovy.' :
        'Tahle debata v ' + (rozsah === 'klub' ? 'klubu' : 'Paměti') + ' nemá ozvěnu. Buď je opravdu nová, nebo Paměť ještě nezná dost historie.'));
      if (rozsah === 'klub') z.appendChild(tlac('hbo__tl', 'Hledat všude', 'Ozvěny z celé Paměti', function () { nast.kde = 'vse'; ulozNast(); kresli(); }));
      z.appendChild(tlac('hbo__tl', '📖 Co se vrací', 'Almanach opakujících se sporů', function () { stav.pohled = 'almanach'; kresli(); }));
      teloEl.appendChild(z);
      return;
    }
    teloEl.appendChild(kresliOsu(K, vlny));
    var m = moudrost(K, vlny, rozsah);
    if (m.length) {
      var mb = el('div', 'hbo__moudrost');
      m.forEach(function (v) { mb.appendChild(el('p', null, v)); });
      teloEl.appendChild(mb);
    }
    var ja = nast.zrcadlo && nast.prezdivka ? nast.prezdivka.trim().toLowerCase() : '';
    vlny.slice().reverse().forEach(function (o) { teloEl.appendChild(kresliKartu(K, o, ja)); });
    var et = el('p', 'hbo__eticka', 'Ozvěny ukazují spory jako celek, bez jmen, a nehodnotí, kdo měl pravdu. Teplota je odhad tónu z textu. Vše se počítá jen v tvém prohlížeči z Paměti.');
    teloEl.appendChild(et);
  }
  function kresliOsu(K, vlny) {
    var osa = el('div', 'hbo__osa');
    var od = K.od, dnes = Date.now();
    var rozpeti = Math.max(DEN, dnes - od);
    function x(t) { return Math.max(1, Math.min(99, (t - od) / rozpeti * 100)); }
    var r0 = rok(od), r1 = rok(dnes);
    var krok = r1 - r0 > 16 ? 5 : r1 - r0 > 6 ? 2 : 1;
    for (var y = r0 + (r0 % krok ? krok - (r0 % krok) : 0); y <= r1; y += krok) {
      var t = Date.UTC(y, 0, 1);
      if (t < od) continue;
      var rl = el('span', 'hbo__osa-rok', String(y));
      rl.style.left = x(t) + '%';
      osa.appendChild(rl);
    }
    var maxN = Math.max.apply(null, vlny.map(function (o) { return o.n; }));
    vlny.forEach(function (o, i) {
      var vel = 9 + Math.round(13 * Math.sqrt(o.n / maxN));
      var b = tlac('hbo__osa-tecka', '', rok(o.od) + ': ' + trvani(o.do - o.od) + ', teplota ' + slovemTeplota(o.tPrumer, K) + ', ' + o.konec.text, function () {
        var k = teloEl.querySelector('[data-vlna="' + o.od + '"]');
        if (!k) return;
        $$('.hbo__karta--zvyraznena', teloEl).forEach(function (z) { z.classList.remove('hbo__karta--zvyraznena'); });
        k.classList.add('hbo__karta--zvyraznena');
        k.scrollIntoView({ block: 'start', behavior: 'smooth' });
      });
      b.style.left = x((o.od + o.do) / 2) + '%';
      b.style.width = b.style.height = vel + 'px';
      b.style.background = barvaTeploty(o.tPrumer, K);
      osa.appendChild(b);
    });
    var d = el('span', 'hbo__osa-dnes'); d.style.left = 'calc(' + x(dnes) + '% - 1px)'; d.title = 'dnes';
    osa.appendChild(d);
    return osa;
  }
  function svgKrivka(K, o) {
    var NS = 'http://www.w3.org/2000/svg';
    var w = 300, h = 46, pad = 3;
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('class', 'hbo__krivka');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Teplota debaty v čase: vrchol ' + slovemTeplota(o.tVrchol, K) + (o.zlom >= 0 ? ', pak zlom ke klidu' : ''));
    var data = o.krivka, n = data.length;
    var strop = Math.max(0.12, K.hP80 * 1.8, o.tVrchol * 1.05);
    function X(i) { return n < 2 ? w / 2 : pad + i / (n - 1) * (w - 2 * pad); }
    function Y(v) { return h - pad - Math.min(1, v / strop) * (h - 2 * pad); }
    var gid = 'hbo-g' + Math.round(o.od / 1000);
    var defs = document.createElementNS(NS, 'defs');
    var lg = document.createElementNS(NS, 'linearGradient');
    lg.setAttribute('id', gid); lg.setAttribute('x1', '0'); lg.setAttribute('x2', '0'); lg.setAttribute('y1', '1'); lg.setAttribute('y2', '0');
    [[0, barvaTeploty(0, K)], [0.5, barvaTeploty(K.hP80 * 0.8, K)], [1, barvaTeploty(strop, K)]].forEach(function (s) {
      var st = document.createElementNS(NS, 'stop'); st.setAttribute('offset', String(s[0])); st.setAttribute('stop-color', s[1]); lg.appendChild(st);
    });
    defs.appendChild(lg); svg.appendChild(defs);
    var body = data.map(function (v, i) { return X(i).toFixed(1) + ',' + Y(v).toFixed(1); });
    var plocha = document.createElementNS(NS, 'path');
    plocha.setAttribute('d', 'M' + X(0).toFixed(1) + ',' + (h - pad) + ' L' + body.join(' L') + ' L' + X(n - 1).toFixed(1) + ',' + (h - pad) + ' Z');
    plocha.setAttribute('fill', 'url(#' + gid + ')'); plocha.setAttribute('opacity', '.28');
    svg.appendChild(plocha);
    var cara = document.createElementNS(NS, 'polyline');
    cara.setAttribute('points', body.join(' '));
    cara.setAttribute('fill', 'none'); cara.setAttribute('stroke', 'url(#' + gid + ')'); cara.setAttribute('stroke-width', '1.6');
    cara.setAttribute('vector-effect', 'non-scaling-stroke');
    svg.appendChild(cara);
    if (o.zlom >= 0) {
      var zl = document.createElementNS(NS, 'line');
      zl.setAttribute('x1', X(o.zlom)); zl.setAttribute('x2', X(o.zlom)); zl.setAttribute('y1', '2'); zl.setAttribute('y2', String(h - 2));
      zl.setAttribute('stroke', 'currentColor'); zl.setAttribute('stroke-dasharray', '2 3'); zl.setAttribute('opacity', '.45');
      zl.setAttribute('vector-effect', 'non-scaling-stroke');
      svg.appendChild(zl);
    }
    return svg;
  }
  function citat(K, ix, n) {
    var p = K.posty[ix];
    var a = el('a', 'hbo__citat', '„' + zkrat(p.x, n || 220) + '“');
    a.href = odkaz(p.k, p.id);
    a.title = datum(K.t[ix]) + ' – otevřít příspěvek';
    return a;
  }
  function kresliKartu(K, o, ja) {
    var k = el('article', 'hbo__karta');
    k.setAttribute('data-vlna', String(o.od));
    var hl = el('div', 'hbo__hlava');
    hl.appendChild(el('span', 'hbo__rok', String(rok(o.od))));
    var klubText = '';
    if (o.klub !== slugKlubu()) {
      var ka = el('a', 'hbo__klub', K.kluby[o.klub] || o.klub);
      ka.href = '/boards/' + encodeURIComponent(o.klub);
      ka.title = 'Klub, kde se to odehrálo';
      hl.appendChild(ka);
    }
    hl.appendChild(el('span', 'hbo__meta', datum(o.od) + (rok(o.do) !== rok(o.od) || o.do - o.od > DEN ? ' – ' + datum(o.do) : '') + ' · ' + trvani(Math.max(3600000, o.do - o.od)) + ' · ' +
      pocetSlovem(o.n, 'příspěvek', 'příspěvky', 'příspěvků') + ' · ' + pocetSlovem(o.hlasy, 'hlas', 'hlasy', 'hlasů') + ' · ' + slovemTeplota(o.tPrumer, K) + klubText));
    hl.appendChild(el('span', 'hbo__konec', o.konec.text));
    k.appendChild(hl);
    k.appendChild(svgKrivka(K, o));
    if (o.ukazka != null) {
      var r0 = el('div', 'hbo__radek'); r0.appendChild(el('b', null, 'Jak to tehdy znělo'));
      r0.appendChild(citat(K, o.ukazka, 200)); k.appendChild(r0);
    }
    if (o.zlomInfo) {
      var r1 = el('div', 'hbo__radek'); r1.appendChild(el('b', null, 'Zlom ke klidu'));
      var st = el('div');
      o.zlomInfo.druhy.forEach(function (d) { st.appendChild(el('span', 'hbo__stitek', d)); });
      r1.appendChild(st);
      r1.appendChild(citat(K, o.zlomInfo.ix, 220)); k.appendChild(r1);
    }
    if (o.prezilo && o.prezilo.length) {
      var r2 = el('div', 'hbo__radek'); r2.appendChild(el('b', null, 'Co z toho zůstalo'));
      o.prezilo.forEach(function (pz) {
        var p = K.posty[pz.m.ix];
        var a = el('a', 'hbo__citat', '„' + zkrat(pz.m.v, 240) + '“');
        a.href = odkaz(p.k, p.id);
        r2.appendChild(a);
        if (pz.roky.length) r2.appendChild(el('div', 'hbo__navrat', '↻ vrátilo se ' + pz.roky.join(', ')));
      });
      k.appendChild(r2);
    }
    if (o.slovaDoby.length) {
      var r3 = el('div', 'hbo__radek'); r3.appendChild(el('b', null, 'Slova té doby'));
      r3.appendChild(el('span', null, o.slovaDoby.join(' · ')));
      k.appendChild(r3);
    }
    if (ja) {
      var moje = o.ix.filter(function (x) { return (K.posty[x].a || '').toLowerCase() === ja; });
      if (moje.length) {
        var zr = el('div', 'hbo__zrcadlo');
        var mt = moje.reduce(function (s, x) { return s + K.h[x]; }, 0) / moje.length;
        zr.appendChild(el('div', null, '🪞 Ty tehdy: ' + pocetSlovem(moje.length, 'příspěvek', 'příspěvky', 'příspěvků') + ', tvoje teplota ' + slovemTeplota(mt, K) + ' (celá debata ' + slovemTeplota(o.tPrumer, K) + ').'));
        var nej = moje.slice().sort(function (a, b) { return (K.len[b] - K.len[a]); })[0];
        zr.appendChild(citat(K, nej, 200));
        k.appendChild(zr);
      }
    }
    return k;
  }
  function kresliAlmanach(K, a, rozsah) {
    teloEl.textContent = '';
    var r = kresliRozsah();
    if (r) teloEl.appendChild(r);
    var uvod = el('p', 'hbo__meta', 'Spory, které se ' + (rozsah === 'klub' ? 'v tomto klubu' : 'na Okounu (v celé Paměti)') + ' vracejí aspoň ve třech různých letech. Klepni a uvidíš jejich ozvěny.');
    uvod.style.margin = '0 0 10px';
    teloEl.appendChild(uvod);
    if (!a.length) { teloEl.appendChild(el('div', 'hbo__zprava', 'Zatím nic. Na almanach je potřeba víc let historie (v Paměti se dají kluby nasát).')); return; }
    var box = el('div', 'hbo__alm');
    a.forEach(function (s) {
      var b = el('button', 'hbo__alm-radek');
      b.type = 'button';
      b.appendChild(el('span', 'hbo__alm-slova', s.slova.slice(0, 4).join(' · ')));
      var t = el('span', 'hbo__stitek', slovemTeplota(s.h, K));
      t.style.boxShadow = 'inset 3px 0 0 ' + barvaTeploty(s.h, K);
      b.appendChild(t);
      b.appendChild(el('span', 'hbo__alm-roky', s.roky.join(' · ') + ' · ' + pocetSlovem(s.dny, 'horký den', 'horké dny', 'horkých dní') +
        (rozsah !== 'klub' ? ' · ' + s.kluby.slice(0, 3).map(function (k) { return K.nazvy[k] || k; }).join(', ') + (s.kluby.length > 3 ? ' a další' : '') : '')));
      b.addEventListener('click', function () { posledni.text = s.slova.join(' '); stav.pohled = 'spor'; kresli(); });
      box.appendChild(b);
    });
    teloEl.appendChild(box);
  }
  function kresliNastaveni() {
    teloEl.textContent = '';
    pataEl.textContent = 'Ozvěny ' + VERZE;
    var f = el('div', 'hbo__nast');
    function zaskrt(klic, text, pozn, poZmene) {
      var l = el('label');
      var i = el('input'); i.type = 'checkbox'; i.checked = !!nast[klic];
      i.addEventListener('change', function () { nast[klic] = i.checked; ulozNast(); if (poZmene) poZmene(); });
      l.appendChild(i);
      var s = el('span', null, text); if (pozn) s.appendChild(el('small', null, pozn));
      l.appendChild(s); f.appendChild(l);
    }
    var lm = el('label');
    var m = el('input'); m.type = 'number'; m.min = '1'; m.max = '30'; m.value = String(nast.mezera); m.style.width = '64px';
    m.addEventListener('change', function () { nast.mezera = Math.max(1, Math.min(30, +m.value || 3)); ulozNast(); });
    var sm = el('span', null, 'Dny ticha, které oddělí dvě vlny sporu'); sm.appendChild(el('small', null, 'Menší číslo = víc kratších ozvěn.'));
    lm.appendChild(m); lm.appendChild(sm); f.appendChild(lm);
    zaskrt('cipy', '〰 u příspěvků', 'Ozvěny k jednomu příspěvku a jeho okolí.', cipy);
    zaskrt('tlacitko', '〰 v liště', 'Ozvěny k tomu, co je právě vidět.', function () { if (tlacitko) tlacitko.hidden = !nast.tlacitko; });
    zaskrt('zrcadlo', '🪞 Zrcadlo', 'U každé ozvěny ukáže jen TVOJE vlastní příspěvky: jak jsi to viděl tehdy. Nikoho jiného nesleduje.');
    var lp = el('label');
    var p = el('input'); p.type = 'text'; p.value = nast.prezdivka || ''; p.placeholder = 'tvoje přezdívka';
    p.addEventListener('change', function () { nast.prezdivka = p.value.trim().slice(0, 60); ulozNast(); });
    var sp = el('span', null, 'Přezdívka pro zrcadlo'); sp.appendChild(el('small', null, 'Zůstane jen v tomto prohlížeči.'));
    lp.appendChild(p); lp.appendChild(sp); f.appendChild(lp);
    teloEl.appendChild(f);
    teloEl.appendChild(el('p', 'hbo__eticka', 'Ozvěny jen čtou Paměť. Neukazují jména, nehodnotí, kdo měl pravdu, neotevírají se samy a nic neodesílají. Kluby s omezeným vstupem nečtou.'));
  }

  /* ------------------------- 〰 u příspěvků --------------------------- */
  var pametMa = null, pametOvereno = 0;      // má Paměť dost příspěvků na ozvěny?
  function klubClanku(a) {
    var l = a.querySelector('a[href^="/boards/"]');
    var m = l && /^\/boards\/([^/?#]+)/.exec(l.getAttribute('href'));
    if (!m) return slugKlubu();
    try { return decodeURIComponent(m[1]).toLowerCase(); } catch (e) { return m[1].toLowerCase(); }
  }
  function odeberCipy() { $$('.hbo-cip').forEach(function (c) { c.parentNode.removeChild(c); }); }
  function cipy() {
    var slug = slugKlubu();
    if (!nast.cipy || (slug && omezene()[slug]) || soukromaStranka()) { odeberCipy(); return; }
    if (pametMa === null || pametMa === false && Date.now() - pametOvereno > 10 * 60000) {
      pametMa = 'overuji';
      pametPocet().then(function (n) { pametMa = n >= 200; pametOvereno = Date.now(); cipy(); }, function () { pametMa = false; pametOvereno = Date.now(); });
      return;
    }
    if (pametMa !== true) return;
    var om = omezene();
    clankyNaStrance().forEach(function (a) {
      var akce = $('.actions', a);
      if (!akce || $('.hbo-cip', akce)) return;
      var k = klubClanku(a);
      if (k && om[k]) return;
      akce.appendChild(tlac('hbo-cip', '〰', 'Ozvěny: jak tahle debata proběhla na Okounu dřív', function () {
        otevri();
        posledni.kontext = kontextZPrispevku(a);
        posledni.text = '';
        stav.pohled = 'spor';
        kresli();
      }));
    });
  }

  /* ------------------------- 〰 v liště (dok) ------------------------- */
  function postavTlacitko() {
    tlacitko = el('button', 'hbo-btn', '〰');
    tlacitko.type = 'button';
    tlacitko.title = 'Ozvěny – jak tahle debata proběhla dřív (Shift+O)';
    tlacitko.setAttribute('aria-label', 'Ozvěny');
    tlacitko.setAttribute('aria-pressed', 'false');
    tlacitko.addEventListener('click', prepni);
    tlacitko.hidden = !nast.tlacitko;
    doLisy(tlacitko, 54);
  }
  /* Dohoda doplňků okoun-kapybara: v klubu na širokém okně do .board-toolbar,
     jinde do společného doku #hbx-dok-doplnku. */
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
    var piseSe = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    if (e.key === 'Escape' && okno && !okno.hidden && stav.pohled === 'nast' && (!piseSe || okno.contains(t))) {
      e.stopImmediatePropagation(); stav.pohled = 'spor'; kresli(); return;
    }
    if (piseSe) return;
    if ((e.key === 'O' || e.key === 'o') && e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) { e.preventDefault(); e.stopImmediatePropagation(); prepni(); }
  }, true);
  window.addEventListener('resize', function () { if (okno && !okno.hidden) umisti(); });
  window.addEventListener('hbx-ozveny', function (e) {
    if (!bezi || zamceno) return;               // jen pro přihlášené
    var d = (e && e.detail) || {};
    if (d.akce === 'zavri') return zavri();
    if (d.akce === 'prepni') return prepni();
    otevri();
    if (d.akce === 'hledej') { posledni.text = String(d.dotaz || '').slice(0, 300); stav.pohled = 'spor'; }
    else if (d.akce === 'almanach') stav.pohled = 'almanach';
    else { posledni.kontext = kontextZObrazovky(); posledni.text = ''; }
    kresli();
  });

  /* ------------------------------- start ------------------------------- */
  var casCipu = null, posledniCesta = location.pathname;
  function hlidej() {
    doLisy(tlacitko, 54);
    if (okno && !okno.isConnected) document.body.appendChild(okno);
    if (!document.getElementById('hbo-styl')) pridejStyl();
    if (location.pathname !== posledniCesta) {
      posledniCesta = location.pathname;
      cipy();
    }
  }
  function start() {
    pridejStyl();
    postavTlacitko();
    html.setAttribute('data-hbx-ozveny', VERZE);
    cipy();
    new MutationObserver(function (zaznamy) {
      for (var i = 0; i < zaznamy.length; i++) {
        var c = zaznamy[i].target;
        if (c.nodeType === 1 && c.closest && c.closest('.hbo, .hbo-btn, .hbo-cip, #hbx-dok-doplnku')) continue;
        clearTimeout(casCipu); casCipu = setTimeout(cipy, 900); return;
      }
    }).observe(document.body, { childList: true, subtree: true });
    setInterval(hlidej, 2000);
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
      if (zamceno) { zamceno = false; html.removeAttribute('data-hbx-odhlaseno-hbo'); }
      if (!bezi) { bezi = true; start(); }
    } else if (bezi && !zamceno) {
      zamceno = true;
      html.setAttribute('data-hbx-odhlaseno-hbo', '');
      try { if (typeof zavri === 'function') zavri(); } catch (e) { /* nic */ }
    }
  }
  (function () {
    var st = document.createElement('style');
    st.textContent = 'html[data-hbx-odhlaseno-hbo] [class^="hbo"],html[data-hbx-odhlaseno-hbo] [class*=" hbo"]{display:none!important}';
    (document.head || document.documentElement).appendChild(st);
  })();
  function spustBranu() { brana(); setInterval(brana, 3000); }
  if (document.body) spustBranu();
  else document.addEventListener('DOMContentLoaded', spustBranu);
})();
