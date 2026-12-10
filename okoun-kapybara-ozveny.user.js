// ==UserScript==
// @name         Okoun kapybara · Ozvěny (dlouhá paměť sporů)
// @namespace    okoun-kapybara-ozveny
// @version      0.1.3
// @description  Když se rozjede debata, Ozvěny na požádání ukážou, jak stejný spor proběhl v klubu před lety: jak dlouho trval, jak se vyvíjela jeho teplota, co ho obrátilo ke klidu, jak skončil a které myšlenky z něj přežily. Staví na Paměti (okoun-kapybara-pamet), bez jmen, nic neodesílá.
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

  var VERZE = '0.1.3';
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
    rozsah: 'klub',       // 'klub' | 'vse'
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
     p: {id, k, r, a, t, x}  k: {slug, nazev, nejstarsi, nejnovejsi, hotovo, n}
     v: {id, k, m, q: Int8Array}  (otisky z modelu, jsou-li)
     ====================================================================== */
  var dbSlib = null;
  function otevriPamet() {
    if (dbSlib) return dbSlib;
    dbSlib = new Promise(function (ok) {
      var hotovo = false;
      function nic() { if (!hotovo) { hotovo = true; ok(null); } }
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

  /* ======================================================================
     KORPUS – připravený archiv (jeden klub nebo celá Paměť)
     ====================================================================== */
  var korpusy = {};       // klíč: slug nebo '*'
  function nactiKorpus(rozsah, slug, prubeh) {
    var klic = rozsah === 'vse' ? '*' : slug;
    if (korpusy[klic] && Date.now() - korpusy[klic].cas < 10 * 60000) return Promise.resolve(korpusy[klic]);
    var om = omezene();
    var db;
    return otevriPamet().then(function (d) {
      db = d;
      if (!db) return null;
      prubeh('čtu Paměť…');
      return Promise.all([
        rozsah === 'vse' ? vsechnoZ(db, 'p') : vsechnoZ(db, 'p', 'k', slug),
        vsechnoZ(db, 'k'),
        db.objectStoreNames.contains('v') ? (rozsah === 'vse' ? vsechnoZ(db, 'v') : vsechnoZ(db, 'v', 'k', slug)).catch(function () { return []; }) : Promise.resolve([])
      ]);
    }).then(function (r) {
      if (!r) return null;
      var posty = r[0].filter(function (p) { return p && p.k && !om[p.k] && p.t && Date.parse(p.t) > 0; });
      var kluby = {};
      r[1].forEach(function (k) { if (!om[k.slug]) kluby[k.slug] = k; });
      var otisky = new Map(), model = '';
      r[2].forEach(function (o) {
        if (!o || !o.q || om[o.k]) return;
        if (!model) model = o.m || '?';
        if ((o.m || '?') === model) otisky.set(String(o.id), o.q);
      });
      return postavKorpus(posty, kluby, otisky, prubeh).then(function (K) {
        K.klic = klic; K.cas = Date.now();
        korpusy[klic] = K;
        return K;
      });
    });
  }
  function postavKorpus(posty, kluby, otisky, prubeh) {
    posty.sort(function (a, b) { return Date.parse(a.t) - Date.parse(b.t); });
    var N = posty.length;
    var K = {
      N: N, posty: posty, kluby: kluby, otisky: otisky,
      t: new Float64Array(N), h: new Float32Array(N), tf: new Array(N), len: new Uint16Array(N),
      znaky: new Array(N), df: Object.create(null), povrch: Object.create(null), poId: new Map(),
      podleR: new Map(), prumLen: 1, hMed: 0.1, hP80: 0.3
    };
    var i = 0, sumLen = 0, hs = [];
    function davka() {
      var konec = Math.min(N, i + 1500);
      for (; i < konec; i++) {
        var p = posty[i];
        K.t[i] = Date.parse(p.t);
        K.poId.set(String(p.id), i);
        var rk = p.k + ':' + (p.r || p.id);
        var sk = K.podleR.get(rk); if (!sk) K.podleR.set(rk, sk = []); sk.push(i);
        var tok = tokeny(p.x, K.povrch);
        var tf = Object.create(null), n = 0;
        for (var j = 0; j < tok.length; j++) { if (!tf[tok[j]]) { tf[tok[j]] = 0; n++; K.df[tok[j]] = (K.df[tok[j]] || 0) + 1; } tf[tok[j]]++; }
        K.tf[i] = tf; K.len[i] = Math.min(65000, tok.length); sumLen += tok.length;
        var te = teplota(p.x);
        K.h[i] = te.h; K.znaky[i] = te;
        if (i % 7 === 0) hs.push(te.h);
      }
      if (i < N) { prubeh('připravuji archiv… ' + Math.round(i / N * 100) + ' %'); return chvilka().then(davka); }
      K.prumLen = Math.max(1, sumLen / Math.max(1, N));
      hs.sort(function (a, b) { return a - b; });
      K.hMed = hs.length ? hs[hs.length >> 1] : 0.1;
      K.hP80 = hs.length ? hs[Math.floor(hs.length * 0.8)] : 0.3;
      return K;
    }
    return chvilka().then(davka);
  }
  function idf(K, k) { var d = K.df[k] || 0; return Math.log(1 + (K.N - d + 0.5) / (d + 0.5)); }
  function slovoKmene(K, k) { var p = K.povrch[k]; return p ? p[0] : k; }

  /* ======================================================================
     DOTAZ – „otisk“ dnešní debaty: nejvýraznější slova a (jsou-li)
     otisky z modelu u příspěvků, které už Paměť zná
     ====================================================================== */
  /* slovo, které nese tón, ne téma (nesmysl, díky, souhlas…) */
  var tonCache = Object.create(null);
  function jeTon(slovo) {
    if (tonCache[slovo] !== undefined) return tonCache[slovo];
    var s = ' ' + bezDiakritiky(String(slovo).toLowerCase()) + ' ';
    var v = pocet(RE_HORKO, s) + pocet(RE_KLID, s) > 0;
    tonCache[slovo] = v;
    return v;
  }
  function dotazZKontextu(K, kontext) {
    var tf = Object.create(null), povrch = Object.create(null);
    kontext.forEach(function (p) {
      tokeny(p.x, povrch).forEach(function (k) { tf[k] = (tf[k] || 0) + 1; });
    });
    var slova = Object.keys(tf).filter(function (k) { return (K.df[k] || 0) >= 2 && (K.df[k] || 0) < K.N * 0.08 && !jeTon(povrch[k] ? povrch[k][0] : k); })
      .map(function (k) { return { k: k, w: (1 + Math.log(tf[k])) * idf(K, k), s: povrch[k] ? povrch[k][0] : slovoKmene(K, k) }; })
      .sort(function (a, b) { return b.w - a.w; }).slice(0, 18);
    var vek = null, n = 0;
    kontext.forEach(function (p) {
      var q = K.otisky.get(String(p.id));
      if (!q) return;
      if (!vek) vek = new Float32Array(q.length);
      if (q.length !== vek.length) return;
      for (var j = 0; j < q.length; j++) vek[j] += q[j];
      n++;
    });
    var casy = kontext.map(function (p) { return Date.parse(p.t); }).filter(function (x) { return x > 0; });
    return {
      slova: slova,
      vek: n ? normuj(vek) : null,
      od: casy.length ? Math.min.apply(null, casy) : Date.now(),
      idcka: new Set(kontext.map(function (p) { return String(p.id); })),
      teplota: kontext.length ? kontext.reduce(function (s, p) { return s + teplota(p.x).h; }, 0) / kontext.length : 0
    };
  }
  function dotazZeSlov(K, text) {
    var povrch = Object.create(null), vidim = Object.create(null);
    var slova = tokeny(text, povrch).filter(function (k) { if (vidim[k]) return false; vidim[k] = 1; return (K.df[k] || 0) >= 1; })
      .map(function (k) { return { k: k, w: idf(K, k) * 1.5, s: povrch[k][0] }; });
    return { slova: slova, vek: null, od: Date.now(), idcka: new Set(), teplota: 0, rucne: true };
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
     1) každý příspěvek archivu dostane „shodu“ s dnešní debatou
        (BM25 přes výrazná slova; s modelem i podle významu),
     2) shodné příspěvky, které jdou v čase hustě za sebou, tvoří vlnu,
     3) vlna se doplní o vlákna (odpovědi), změří se teplota, zlom,
        konec a myšlenky, které přežily.
     ====================================================================== */
  function najdiOzveny(K, Q, prubeh) {
    var N = K.N, i, j;
    var shoda = new Float32Array(N);
    var k1 = 1.2, b = 0.75;
    var vahy = Q.slova;
    if (!vahy.length && !Q.vek) return Promise.resolve({ vlny: [], duvod: 'slova' });
    var sumW = vahy.reduce(function (s, x) { return s + x.w; }, 0) || 1;
    var mezCas = Q.rucne ? Infinity : Q.od - 7 * DEN;   // ozvěny jen z minulosti, ne z dnešní debaty
    for (i = 0; i < N; i++) {
      if (K.t[i] >= mezCas || Q.idcka.has(String(K.posty[i].id))) continue;
      var tf = K.tf[i], s = 0, zasahy = 0;
      for (j = 0; j < vahy.length; j++) {
        var f = tf[vahy[j].k];
        if (!f) continue;
        zasahy++;
        s += vahy[j].w * (f * (k1 + 1)) / (f + k1 * (1 - b + b * K.len[i] / K.prumLen));
      }
      if (zasahy < 2 && vahy.length > 3) s *= 0.35;      // jedno slovo spor nedělá
      shoda[i] = s / sumW;
    }
    // význam z modelu (jen kde jsou otisky)
    if (Q.vek && K.otisky.size) {
      var cos = new Float32Array(N), ma = [];
      for (i = 0; i < N; i++) {
        if (K.t[i] >= mezCas) continue;
        var q = K.otisky.get(String(K.posty[i].id));
        var c = q ? kosinus(Q.vek, q) : null;
        if (c != null) { cos[i] = c; if (i % 3 === 0) ma.push(c); } else cos[i] = NaN;
      }
      ma.sort(function (x, y) { return x - y; });
      var c50 = ma[Math.floor(ma.length * 0.5)] || 0, c99 = ma[Math.floor(ma.length * 0.995)] || 1;
      var maxLex = 0;
      for (i = 0; i < N; i++) if (shoda[i] > maxLex) maxLex = shoda[i];
      for (i = 0; i < N; i++) {
        if (isNaN(cos[i]) || K.t[i] >= mezCas) continue;
        var vyz = Math.max(0, Math.min(1, (cos[i] - c50) / Math.max(1e-4, c99 - c50)));
        var lex = maxLex ? shoda[i] / maxLex : 0;
        shoda[i] = (0.55 * vyz + 0.45 * lex) * maxLex;
      }
    }
    // práh: nejlepší ~1,2 % archivu, ale ne méně než rozumná shoda
    var vzorek = [];
    for (i = 0; i < N; i++) if (shoda[i] > 0) vzorek.push(shoda[i]);
    if (vzorek.length < 4) return Promise.resolve({ vlny: [], duvod: 'nic' });
    vzorek.sort(function (x, y) { return y - x; });
    var prah = Math.max(vzorek[Math.min(vzorek.length - 1, Math.max(24, Math.floor(N * 0.012)))], vzorek[0] * 0.22);
    var shodne = [];
    for (i = 0; i < N; i++) if (shoda[i] >= prah) shodne.push(i);

    // vlny: shodné příspěvky, mezi nimiž není delší ticho než nast.mezera dní (ve stejném klubu)
    var mezera = Math.max(1, +nast.mezera || 3) * DEN;
    var poKlubu = {};
    shodne.forEach(function (ix) { var k = K.posty[ix].k; (poKlubu[k] = poKlubu[k] || []).push(ix); });
    var vlny = [];
    Object.keys(poKlubu).forEach(function (k) {
      var a = poKlubu[k], akt = null;
      a.forEach(function (ix) {
        if (akt && K.t[ix] - K.t[akt[akt.length - 1]] <= mezera) akt.push(ix);
        else { if (akt) vlny.push(akt); akt = [ix]; }
      });
      if (akt) vlny.push(akt);
    });
    vlny = vlny.filter(function (v) { return v.length >= 3; });
    prubeh('měřím ' + pocetSlovem(vlny.length, 'vlnu', 'vlny', 'vln') + '…');
    var vysledky = vlny.map(function (v) { return popisVlny(K, Q, v, shoda); });
    // skóre: síla shody × váha sporu (teplota) × velikost
    vysledky.forEach(function (o) {
      o.skore = o.shodaSum * (0.55 + Math.min(1.2, o.tPrumer / Math.max(0.05, K.hP80))) * Math.log(2 + o.n);
    });
    vysledky.sort(function (a, c) { return c.skore - a.skore; });
    // rozprostřít v čase: z každého roku nejvýš dvě, celkem nejvýš 9
    var vybrane = [], poRoce = {};
    vysledky.forEach(function (o) {
      if (vybrane.length >= 9) return;
      var y = rok(o.od);
      if ((poRoce[y] || 0) >= 2) return;
      if (vybrane.length >= 3 && o.skore < vybrane[0].skore * 0.12) return;
      poRoce[y] = (poRoce[y] || 0) + 1;
      vybrane.push(o);
    });
    vybrane.sort(function (a, c) { return a.od - c.od; });
    prezivani(K, vybrane);
    return Promise.resolve({ vlny: vybrane, vsech: vysledky.length });
  }

  function popisVlny(K, Q, jadro, shoda) {
    var od = K.t[jadro[0]], doCas = K.t[jadro[jadro.length - 1]];
    var klub = K.posty[jadro[0]].k;
    // doplnit o odpovědi ve stejných vláknech, které spadají do doby vlny
    var mnozina = new Set(jadro);
    jadro.forEach(function (ix) {
      var p = K.posty[ix];
      var sk = K.podleR.get(p.k + ':' + (p.r || p.id));
      if (!sk || sk.length > 400) return;
      sk.forEach(function (jx) { if (K.t[jx] >= od - DEN && K.t[jx] <= doCas + DEN) mnozina.add(jx); });
    });
    var ix = Array.from(mnozina).sort(function (a, b) { return K.t[a] - K.t[b]; });
    var hlasy = new Set();
    ix.forEach(function (x) { if (K.posty[x].a) hlasy.add(K.posty[x].a.toLowerCase()); });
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
    var slovaDoby = Object.keys(tfV).filter(function (k) { return !vDotazu[k] && tfV[k] >= 2 && (K.df[k] || 0) < K.N * 0.05 && !jeTon(slovoKmene(K, k)); })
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
        tok.forEach(function (k) { if (vDotazu[k]) tema++; else if ((K.df[k] || 0) < K.N * 0.03) vlastni[k] = 1; });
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
  function moudrost(K, vlny) {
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
      vety.push('Tahle debata tu už proběhla ' + vlny.length + '×, poprvé ' + roky[0] + ', naposledy ' + roky[roky.length - 1] + '.');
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
  function almanach(K, prubeh) {
    var dny = new Map(), i;
    for (i = 0; i < K.N; i++) {
      var d = Math.floor(K.t[i] / DEN) + ':' + K.posty[i].k;
      var o = dny.get(d); if (!o) dny.set(d, o = { ix: [], h: 0 }); o.ix.push(i); o.h += K.h[i];
    }
    var seznam = [];
    dny.forEach(function (o) { if (o.ix.length >= 5) { o.hp = o.h / o.ix.length; o.sk = o.hp * Math.log(1 + o.ix.length); seznam.push(o); } });
    if (seznam.length < 10) return Promise.resolve([]);
    seznam.sort(function (a, b) { return b.sk - a.sk; });
    var mez = Math.max(K.hP80, 0.1);
    var horke = seznam.filter(function (o) { return o.hp >= mez; }).slice(0, 400);
    if (horke.length < 12) horke = seznam.slice(0, Math.max(12, Math.min(400, Math.round(seznam.length * 0.08))));
    prubeh('hledám, co se vrací…');
    horke.forEach(function (o) {
      var tf = Object.create(null);
      o.ix.forEach(function (x) { for (var k in K.tf[x]) tf[k] = (tf[k] || 0) + K.tf[x][k]; });
      var v = Object.keys(tf).filter(function (k) { return (K.df[k] || 0) >= 3 && (K.df[k] || 0) < K.N * 0.04; })
        .map(function (k) { return [k, (1 + Math.log(tf[k])) * idf(K, k)]; })
        .sort(function (a, b) { return b[1] - a[1]; }).slice(0, 24);
      var n = 0; v.forEach(function (x) { n += x[1] * x[1]; }); n = Math.sqrt(n) || 1;
      o.v = new Map(v.map(function (x) { return [x[0], x[1] / n]; }));
      o.t = K.t[o.ix[0]];
    });
    function cos(a, b) { var s = 0; a.forEach(function (w, k) { var u = b.get(k); if (u) s += w * u; }); return s; }
    var shluky = [];
    horke.forEach(function (o) {
      var nej = null, nejS = 0.22;
      shluky.forEach(function (s) { var c = cos(o.v, s.v); if (c > nejS) { nejS = c; nej = s; } });
      if (!nej) { shluky.push({ dny: [o], v: new Map(o.v) }); return; }
      nej.dny.push(o);
      o.v.forEach(function (w, k) { nej.v.set(k, (nej.v.get(k) || 0) + w); });
      var n = 0; nej.v.forEach(function (w) { n += w * w; }); n = Math.sqrt(n) || 1;
      nej.v.forEach(function (w, k) { nej.v.set(k, w / n); });
    });
    var out = shluky.map(function (s) {
      var roky = {};
      s.dny.forEach(function (o) { roky[rok(o.t)] = 1; });
      var slova = Array.from(s.v.entries()).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 5).map(function (x) { return slovoKmene(K, x[0]); });
      return { roky: Object.keys(roky).map(Number).sort(), slova: slova, dny: s.dny.length, klub: K.posty[s.dny[0].ix[0]].k, h: s.dny.reduce(function (a, o) { return a + o.hp; }, 0) / s.dny.length };
    }).filter(function (s) { return s.roky.length >= 3; })
      .sort(function (a, b) { return b.roky.length - a.roky.length || b.dny - a.dny; }).slice(0, 14);
    return Promise.resolve(out);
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
    posledni.kontext = slugKlubu() ? kontextZObrazovky() : null;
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

  function kresli() {
    if (!okno) return;
    bSpor.setAttribute('aria-pressed', String(stav.pohled === 'spor'));
    bAlm.setAttribute('aria-pressed', String(stav.pohled === 'almanach'));
    bNast.setAttribute('aria-pressed', String(stav.pohled === 'nast'));
    if (stav.pohled === 'nast') return kresliNastaveni();
    var slug = slugKlubu();
    if (soukromaStranka()) return zprava(['Tady Ozvěny nic nečtou.']);
    if (slug && omezene()[slug]) return zprava(['🔒 Klub s omezeným vstupem – Ozvěny ho nečtou.']);
    if (!slug && nast.rozsah !== 'vse') return zprava(['Otevři veřejný klub a klepni na 〰 – u příspěvku nebo v liště.', 'Nebo v ⚙ přepni rozsah na celou Paměť.']);
    var muj = ++beh;
    var prubeh = function (t) { if (muj === beh) zprava([t]); };
    zprava(['čtu Paměť…']);
    nactiKorpus(nast.rozsah === 'vse' ? 'vse' : 'klub', slug, prubeh).then(function (K) {
      if (muj !== beh) return;
      if (!K) return zprava(['Ozvěny stojí na doplňku Paměť, který si archiv klubů drží v tvém prohlížeči. Paměť tu zatím nic nemá.', 'Nainstaluj okoun-kapybara-pamet.user.js a nech v ní nasát klub do historie.'], tlacitkoPamet());
      kresliPatu(K, slug);
      if (K.N < 200) return zprava(['V Paměti je z tohohle klubu jen ' + pocetSlovem(K.N, 'příspěvek', 'příspěvky', 'příspěvků') + '. Na ozvěny je potřeba delší historie.', 'V Paměti klepni na „Nasát tento klub“ – projde ho stránku po stránce až do začátku.'], tlacitkoPamet());
      if (stav.pohled === 'almanach') return almanach(K, prubeh).then(function (a) { if (muj === beh) kresliAlmanach(K, a); });
      var Q;
      if (posledni.text) Q = dotazZeSlov(K, posledni.text);
      else if (posledni.kontext && posledni.kontext.length) Q = dotazZKontextu(K, posledni.kontext);
      else return kresliBezKontextu(K);
      posledni.dotaz = Q;
      return najdiOzveny(K, Q, prubeh).then(function (r) { if (muj === beh) kresliOzveny(K, Q, r); });
    }).catch(function (e) {
      if (muj === beh) zprava(['Něco se nepovedlo: ' + (e && e.message || e)]);
    });
  }
  function kresliPatu(K, slug) {
    pataEl.textContent = '';
    var kl = slug && K.kluby[slug];
    var od = K.N ? K.t[0] : 0;
    var t = (nast.rozsah === 'vse' ? 'Celá Paměť' : (kl && kl.nazev) || slug || '') + ' · ' + pocetSlovem(K.N, 'příspěvek', 'příspěvky', 'příspěvků') +
      (od ? ' · od ' + datum(od) : '') + (kl ? (kl.hotovo ? ' · celý' : ' · jen část historie') : '') + (K.otisky.size ? ' · s významem (model)' : '');
    pataEl.appendChild(el('span', null, t));
    if (kl && !kl.hotovo) pataEl.appendChild(tlac('', 'nasát celý →', 'Otevře Paměť, kde se dá klub nasát až do začátku', function () { window.dispatchEvent(new CustomEvent('hbx-pamet', { detail: { akce: 'otevri' } })); }));
  }
  function kresliPoleDotazu(K, Q) {
    var box = el('div');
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
  function kresliBezKontextu(K) {
    teloEl.textContent = '';
    teloEl.appendChild(kresliPoleDotazu(K, null));
    var z = el('div', 'hbo__zprava');
    z.appendChild(el('p', null, 'Klepni na 〰 u příspěvku, ke kterému chceš ozvěny, nebo napiš téma.'));
    z.appendChild(tlac('hbo__tl', '📖 Co se v klubu vrací', 'Almanach opakujících se sporů', function () { stav.pohled = 'almanach'; kresli(); }));
    teloEl.appendChild(z);
  }

  function kresliOzveny(K, Q, r) {
    teloEl.textContent = '';
    teloEl.appendChild(kresliPoleDotazu(K, Q));
    var vlny = r.vlny;
    if (!vlny.length) {
      var z = el('div', 'hbo__zprava');
      z.appendChild(el('p', null, r.duvod === 'slova' ? 'Z textu se nedalo vyčíst, o čem debata je. Zkus napsat téma vlastními slovy.' : 'Tahle debata v archivu nemá ozvěnu. Buď je opravdu nová, nebo Paměť ještě nezná dost historie klubu.'));
      z.appendChild(tlac('hbo__tl', '📖 Co se v klubu vrací', 'Almanach opakujících se sporů', function () { stav.pohled = 'almanach'; kresli(); }));
      teloEl.appendChild(z);
      return;
    }
    teloEl.appendChild(kresliOsu(K, vlny));
    var m = moudrost(K, vlny);
    if (m.length) {
      var mb = el('div', 'hbo__moudrost');
      m.forEach(function (v) { mb.appendChild(el('p', null, v)); });
      teloEl.appendChild(mb);
    }
    var ja = nast.zrcadlo && nast.prezdivka ? nast.prezdivka.trim().toLowerCase() : '';
    vlny.slice().reverse().forEach(function (o, i) { teloEl.appendChild(kresliKartu(K, o, ja)); });
    var et = el('p', 'hbo__eticka', 'Ozvěny ukazují spory jako celek, bez jmen, a nehodnotí, kdo měl pravdu. Teplota je odhad tónu z textu. Vše se počítá jen v tvém prohlížeči z Paměti.');
    teloEl.appendChild(et);
  }
  function kresliOsu(K, vlny) {
    var osa = el('div', 'hbo__osa');
    var od = K.t[0], dnes = Date.now();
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
    var klubText = nast.rozsah === 'vse' && K.kluby[o.klub] ? ' · ' + (K.kluby[o.klub].nazev || o.klub) : '';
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
  function kresliAlmanach(K, a) {
    teloEl.textContent = '';
    var uvod = el('p', 'hbo__meta', 'Spory, které se v ' + (nast.rozsah === 'vse' ? 'Paměti' : 'klubu') + ' vracejí aspoň ve třech různých letech. Klepni a uvidíš jejich ozvěny.');
    uvod.style.margin = '0 0 10px';
    teloEl.appendChild(uvod);
    if (!a.length) { teloEl.appendChild(el('div', 'hbo__zprava', 'Zatím nic. Na almanach je potřeba víc let historie (v Paměti „Nasát tento klub“).')); return; }
    var box = el('div', 'hbo__alm');
    a.forEach(function (s) {
      var b = el('button', 'hbo__alm-radek');
      b.type = 'button';
      b.appendChild(el('span', 'hbo__alm-slova', s.slova.slice(0, 4).join(' · ')));
      var t = el('span', 'hbo__stitek', slovemTeplota(s.h, K));
      t.style.boxShadow = 'inset 3px 0 0 ' + barvaTeploty(s.h, K);
      b.appendChild(t);
      b.appendChild(el('span', 'hbo__alm-roky', s.roky.join(' · ') + ' · ' + pocetSlovem(s.dny, 'horký den', 'horké dny', 'horkých dní') +
        (nast.rozsah === 'vse' && K.kluby[s.klub] ? ' · ' + (K.kluby[s.klub].nazev || s.klub) : '')));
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
    var lr = el('label');
    var sel = el('select');
    [['klub', 'jen tento klub'], ['vse', 'celá Paměť (všechny uložené veřejné kluby)']].forEach(function (o) {
      var op = el('option', null, o[1]); op.value = o[0]; if (nast.rozsah === o[0]) op.selected = true; sel.appendChild(op);
    });
    sel.addEventListener('change', function () { nast.rozsah = sel.value; ulozNast(); });
    lr.appendChild(el('span', null, 'Kde hledat ozvěny')); lr.appendChild(sel);
    f.appendChild(lr);
    var lm = el('label');
    var m = el('input'); m.type = 'number'; m.min = '1'; m.max = '30'; m.value = String(nast.mezera); m.style.width = '64px';
    m.addEventListener('change', function () { nast.mezera = Math.max(1, Math.min(30, +m.value || 3)); ulozNast(); korpusy = {}; });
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
  var znamKlub = {};      // slug → je v Paměti (ověřený veřejný)
  function cipy() {
    var slug = slugKlubu();
    if (!nast.cipy || !slug || omezene()[slug] || soukromaStranka()) { $$('.hbo-cip').forEach(function (c) { c.remove(); }); return; }
    if (znamKlub[slug] === undefined) {
      znamKlub[slug] = null;
      pametKluby().then(function (kl) {
        kl.forEach(function (k) { znamKlub[k.slug] = (k.n || 0) >= 200; });
        if (!znamKlub[slug]) znamKlub[slug] = false;
        cipy();
      }, function () { znamKlub[slug] = false; });
      return;
    }
    if (!znamKlub[slug]) return;
    clankyNaStrance().forEach(function (a) {
      var akce = $('.actions', a);
      if (!akce || $('.hbo-cip', akce)) return;
      akce.appendChild(tlac('hbo-cip', '〰', 'Ozvěny: jak tahle debata proběhla v klubu dřív', function () {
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
