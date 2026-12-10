// ==UserScript==
// @name         Okoun kapybara · Mapa (místa z diskusí na OpenStreetMap)
// @namespace    okoun-kapybara-mapa
// @version      0.1.5
// @description  Plovoucí mapa přímo v Okounovi: ukáže místa, která okouni sami vložili do příspěvků (📍 značky, souřadnice, odkazy na Mapy.com, OpenStreetMap, Google…), i s fotkou z příspěvku. Místo do svého příspěvku označíš klepnutím do mapy. Nikdy nezjišťuje polohu sám, kluby s omezeným přístupem nezobrazuje.
// @match        https://kapybara.okoun.cz/*
// @match        https://www.okoun.cz/*
// @match        https://okoun.cz/*
// @run-at       document-idle
// @require      https://unpkg.com/leaflet@1.9.4/dist/leaflet.js
// @grant        GM_xmlhttpRequest
// @grant        GM.xmlHttpRequest
// @connect      nominatim.openstreetmap.org
// @connect      tile.openstreetmap.org
// @connect      tile.openstreetmap.fr
// @connect      tile-cyclosm.openstreetmap.fr
// @connect      tile.opentopomap.org
// @connect      server.arcgisonline.com
// @connect      ags.cuzk.gov.cz
// @connect      api.mapy.com
// @connect      tile.waymarkedtrails.org
// @connect      tiles.openrailwaymap.org
// @connect      maps.app.goo.gl
// @connect      goo.gl
// @connect      mapy.cz
// @connect      mapy.com
// @connect      *
// @noframes
// @homepageURL  https://github.com/trendspotter/okoun-cz
// @updateURL    https://raw.githubusercontent.com/trendspotter/okoun-cz/main/okoun-kapybara-mapa.user.js
// @downloadURL  https://raw.githubusercontent.com/trendspotter/okoun-cz/main/okoun-kapybara-mapa.user.js
// ==/UserScript==

/*
  CO TO JE
  Samostatný doplněk k okoun-kapybara.css (nezávislý na kapybara+, Sítích
  i AI agentovi). Princip: „neodcházejme z Okouna, když můžeme zůstat na něm“.
  Mapa (OpenStreetMap a další vrstvy) se otevře v plovoucím okně přímo
  v Okounovi a ukáže místa, která okouni ZÁMĚRNĚ vložili do příspěvků:
  - značku 📍 vloženou tímto doplňkem (je to obyčejný odkaz na OpenStreetMap,
    takže funguje i pro lidi bez doplňku),
  - souřadnice napsané v textu (50.08648, 14.41140 · 50°5'11"N 14°24'41"E ·
    N 50° 05.189' E 014° 24.684'),
  - odkazy na Mapy.com / Mapy.cz, OpenStreetMap, Google Maps, Waze, Bing,
    Apple Mapy, geo: … (zkrácené odkazy rozbalí až na klepnutí).
  Když je v příspěvku fotka, místo ji převezme – na mapě je pak fotka.

  CO NIKDY NEDĚLÁ
  - Nezjišťuje polohu okounů. Nečte polohu (EXIF) z cizích fotek.
  - „⌖ Moje poloha“ a „📷 Poloha z fotky“ fungují jen na tvé klepnutí
    a jen ve tvém prohlížeči; do příspěvku jde až to, co sám vložíš.
  - Kluby s omezeným přístupem (stejné pravidlo jako kapybara+ a AI agent)
    nezobrazuje ani si z nich nic nepamatuje. Soukromé zprávy taky ne.
  - Do Okouna nic neodesílá – značku jen vloží do editoru, odešleš sám.

  KLÁVESY
  - Shift+M  otevřít / zavřít mapu
  - Esc      zrušit označování místa / zavřít nastavení
*/

(function () {
  'use strict';
  // Jen nový Okoun (dnes kapybara.okoun.cz, od přechodu www.okoun.cz).
  // Starý Okoun nemá na <html> atribut data-ui-mode → skript nic nedělá.
  if (!document.documentElement.hasAttribute('data-ui-mode')) return;

  if (window.__hbxMapa) return;
  window.__hbxMapa = true;

  var VERZE = '0.1';
  var KLIC = 'hbx-mapa-';
  var html = document.documentElement;
  var MAX_SBIRKA = 3000;
  var Lf = (typeof L !== 'undefined' && L && L.map) ? L : null;

  /* ----------------------------------------------------------------------
     Vrstvy (ověřeno 9. 12. 2026). Mapy.com potřebuje vlastní klíč (zdarma
     na developer.mapy.com), ostatní jdou bez registrace.
     ---------------------------------------------------------------------- */
  var OSM = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">přispěvatelé OpenStreetMap</a>';
  var VRSTVY = [
    { id: 'osm',   nazev: 'OpenStreetMap',          url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', max: 19, attr: OSM },
    { id: 'hot',   nazev: 'OSM · humanitární (čitelná)', url: 'https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png', max: 19, sub: 'abc', attr: OSM + ', styl <a href="https://www.hotosm.org/" target="_blank" rel="noopener noreferrer">HOT</a>' },
    { id: 'topo',  nazev: 'OpenTopoMap (vrstevnice)', url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', max: 17, sub: 'abc', attr: OSM + ', <a href="https://opentopomap.org" target="_blank" rel="noopener noreferrer">OpenTopoMap</a> (CC-BY-SA)' },
    { id: 'cyklo', nazev: 'CyclOSM (kolo)',          url: 'https://{s}.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png', max: 20, sub: 'abc', attr: OSM + ', <a href="https://www.cyclosm.org" target="_blank" rel="noopener noreferrer">CyclOSM</a>' },
    { id: 'ztm',   nazev: 'Základní mapa ČR (ČÚZK)', url: 'https://ags.cuzk.gov.cz/arcgis1/rest/services/ZTM_WM/MapServer/tile/{z}/{y}/{x}', max: 19, attr: '&copy; <a href="https://cuzk.gov.cz" target="_blank" rel="noopener noreferrer">ČÚZK</a>', jenCR: true },
    { id: 'orto',  nazev: 'Letecká ČR (ČÚZK ortofoto)', url: 'https://ags.cuzk.gov.cz/arcgis1/rest/services/ORTOFOTO_WM/MapServer/tile/{z}/{y}/{x}', max: 20, attr: '&copy; <a href="https://cuzk.gov.cz" target="_blank" rel="noopener noreferrer">ČÚZK</a>', foto: true, jenCR: true },
    { id: 'esri',  nazev: 'Letecká svět (Esri)',     url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', max: 19, attr: 'Snímky &copy; Esri, Maxar, Earthstar Geographics', foto: true },
    { id: 'mapy-zakl',  nazev: 'Mapy.com · základní', url: 'https://api.mapy.com/v1/maptiles/basic/256/{z}/{x}/{y}?apikey={klic}', max: 19, attr: '<a href="https://api.mapy.com/copyright" target="_blank" rel="noopener noreferrer">&copy; Seznam.cz a.s. a další</a>', mapy: true },
    { id: 'mapy-tur',   nazev: 'Mapy.com · turistická', url: 'https://api.mapy.com/v1/maptiles/outdoor/256/{z}/{x}/{y}?apikey={klic}', max: 19, attr: '<a href="https://api.mapy.com/copyright" target="_blank" rel="noopener noreferrer">&copy; Seznam.cz a.s. a další</a>', mapy: true },
    { id: 'mapy-zima',  nazev: 'Mapy.com · zimní', url: 'https://api.mapy.com/v1/maptiles/winter/256/{z}/{x}/{y}?apikey={klic}', max: 19, attr: '<a href="https://api.mapy.com/copyright" target="_blank" rel="noopener noreferrer">&copy; Seznam.cz a.s. a další</a>', mapy: true },
    { id: 'mapy-letec', nazev: 'Mapy.com · letecká', url: 'https://api.mapy.com/v1/maptiles/aerial/256/{z}/{x}/{y}?apikey={klic}', max: 20, attr: '<a href="https://api.mapy.com/copyright" target="_blank" rel="noopener noreferrer">&copy; Seznam.cz a.s. a další</a>', mapy: true, foto: true }
  ];
  var PREKRYVY = [
    { id: 'pesi',  nazev: '🥾 Turistické trasy', url: 'https://tile.waymarkedtrails.org/hiking/{z}/{x}/{y}.png', max: 18, attr: 'trasy &copy; <a href="https://waymarkedtrails.org" target="_blank" rel="noopener noreferrer">waymarkedtrails.org</a>' },
    { id: 'kolo',  nazev: '🚲 Cyklotrasy', url: 'https://tile.waymarkedtrails.org/cycling/{z}/{x}/{y}.png', max: 18, attr: 'trasy &copy; <a href="https://waymarkedtrails.org" target="_blank" rel="noopener noreferrer">waymarkedtrails.org</a>' },
    { id: 'zeleznice', nazev: '🚆 Železnice', url: 'https://{s}.tiles.openrailwaymap.org/standard/{z}/{x}/{y}.png', max: 19, sub: 'abc', attr: '<a href="https://www.openrailwaymap.org/" target="_blank" rel="noopener noreferrer">OpenRailwayMap</a>' },
    { id: 'popisky', nazev: '🏷 Popisky (Mapy.com, k letecké)', url: 'https://api.mapy.com/v1/maptiles/names-overlay/256/{z}/{x}/{y}?apikey={klic}', max: 20, attr: '', mapy: true }
  ];

  /* ---------------------------- úložiště ------------------------------- */
  function nacti(k, vychozi) {
    try { var v = localStorage.getItem(KLIC + k); return v == null ? vychozi : JSON.parse(v); }
    catch (e) { return vychozi; }
  }
  function uloz(k, v) {
    if (ANONYM && (k === 'sbirka' || k === 'kratke')) return;   // nepřihlášený: nic z Okouna na disk
    try { localStorage.setItem(KLIC + k, JSON.stringify(v)); } catch (e) { /* plné úložiště */ }
  }
  var nast = Object.assign({
    vrstva: 'osm', prekryvy: [], noc: 'auto', mapyKlic: '', tlacitko: true,
    odkazy: true, cipy: true, exif: true, pamatovat: true
  }, nacti('nastaveni', {}));
  var stav = Object.assign({ otevreno: false, pripnuto: false, rozsah: 'stranka', x: null, y: null, w: 620, h: 560, pas: true }, nacti('okno', {}));
  /* Nepřihlášený (0.1.3): mapa ukáže jen místa z právě otevřené stránky.
     Zapamatovaná místa z dřívějška (i z klubů jen pro přihlášené) se
     nenačtou ani neuloží. Přihlášení = tvoje ikona v hlavičce nebo
     údaje přihlášeného ve stránce; když to nejde poznat, platí „nepřihlášený“. */
  var ANONYM = (function () {
    if (document.querySelector('.🐟-header .avatar-button, .avatar-button.ea-desktop-avatar, .ea-phone-avatar')) return false;
    var t = '';
    try { t = Array.prototype.map.call(document.querySelectorAll('script:not([src])'), function (x) { var c = x.textContent || ''; return /__sveltekit|kit\.start/.test(c) && c.indexOf('hbx') < 0 ? c : ''; }).join('\n'); } catch (e) { t = ''; }   // jen data aplikace, ne kód doplňků
    if (/initialAuthUser:\s*\{/.test(t)) return false;
    return !Array.prototype.some.call(document.querySelectorAll('a, button'), function (x) { return /^\s*Odhlásit( se)?\s*$/i.test(x.textContent || ''); });
  })();
  var sbirka = ANONYM ? {} : nacti('sbirka', {});           // id → místo (jen veřejné kluby)
  var kratke = nacti('kratke', {});           // zkrácený odkaz → {lat, lon} | {chyba}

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
  function bezpecnaUrl(u) {
    try { var x = new URL(u, location.href); return /^https?:$/.test(x.protocol) ? x.href : null; }
    catch (e) { return null; }
  }
  function zaokr(x) { return Math.round(x * 100000) / 100000; }
  function platne(lat, lon) {
    return typeof lat === 'number' && typeof lon === 'number' && isFinite(lat) && isFinite(lon) &&
      Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && !(Math.abs(lat) < 0.0001 && Math.abs(lon) < 0.0001);
  }
  function cislo(s) { return parseFloat(String(s).replace(',', '.')); }
  function souradniceText(lat, lon) { return zaokr(lat).toFixed(5) + ', ' + zaokr(lon).toFixed(5); }
  function osmOdkaz(lat, lon, z) {
    var a = zaokr(lat), o = zaokr(lon);
    return 'https://www.openstreetmap.org/?mlat=' + a + '&mlon=' + o + '#map=' + (z || 17) + '/' + a + '/' + o;
  }
  function mapyOdkaz(lat, lon, z) {
    return 'https://mapy.com/fnc/v1/showmap?mapset=outdoor&center=' + zaokr(lon) + ',' + zaokr(lat) + '&zoom=' + (z || 17) + '&marker=true';
  }
  function datum(iso) {
    var t = Date.parse(iso || '');
    return isNaN(t) ? '' : new Date(t).toLocaleDateString('cs-CZ');
  }
  function tmave() {
    var t = html.getAttribute('data-theme') || '';
    return /dark/i.test(t);
  }
  var toastEl = null, toastT = null;
  function oznam(text, akce) {
    if (!toastEl) { toastEl = el('div', 'hbm-toast'); toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.textContent = '';
    toastEl.appendChild(el('span', null, text));
    (akce || []).forEach(function (a) {
      toastEl.appendChild(tlac('hbm-toast__b' + (a.hlavni ? ' hbm-toast__b--hlavni' : ''), a.text, null, function () { toastEl.hidden = true; a.fn(); }));
    });
    toastEl.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.hidden = true; }, akce && akce.length ? 20000 : 4500);
  }

  /* ------------------------------- síť --------------------------------- */
  var gmx = (typeof GM_xmlhttpRequest === 'function') ? GM_xmlhttpRequest
    : (typeof GM !== 'undefined' && GM && typeof GM.xmlHttpRequest === 'function') ? GM.xmlHttpRequest : null;

  function stahniJson(url) {
    return fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', headers: { Accept: 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .catch(function (e) {
        if (!gmx) throw e;
        return new Promise(function (ok, chyba) {
          gmx({
            method: 'GET', url: url, anonymous: true, timeout: 15000, headers: { Accept: 'application/json' },
            onload: function (r) { if (r.status >= 200 && r.status < 300) { try { ok(JSON.parse(r.responseText)); } catch (x) { chyba(x); } } else chyba(new Error('HTTP ' + r.status)); },
            onerror: function () { chyba(new Error('síť nedostupná')); },
            ontimeout: function () { chyba(new Error('vypršel čas')); }
          });
        });
      });
  }
  // Zkrácený odkaz (maps.app.goo.gl, mapy.cz/s/…) – kam vede. Jen na klepnutí.
  function rozbalOdkaz(url) {
    if (!gmx) return Promise.reject(new Error('správce skriptů nepovolil GM_xmlhttpRequest'));
    return new Promise(function (ok, chyba) {
      gmx({
        method: 'GET', url: url, anonymous: true, timeout: 15000,
        onload: function (r) {
          var cil = r.finalUrl || url;
          var m = /<meta[^>]+http-equiv=["']?refresh[^>]+url=([^"'>]+)/i.exec(r.responseText || '');
          var kandidati = [cil];
          if (m) kandidati.push(m[1].replace(/&amp;/g, '&'));
          var cs = /["'](https:\/\/(?:www\.)?google\.[^"']+\/maps[^"']+)["']/.exec(r.responseText || '');
          if (cs) kandidati.push(cs[1].replace(/\\u0026/g, '&').replace(/&amp;/g, '&'));
          for (var i = 0; i < kandidati.length; i++) {
            var u = kandidati[i];
            try { var x = new URL(u); var cont = x.searchParams.get('continue'); if (cont) u = cont; } catch (e) { /* nic */ }
            var p = zOdkazu(u);
            if (p && !p.kratky) { ok(p); return; }
          }
          chyba(new Error('v cílové adrese nejsou souřadnice'));
        },
        onerror: function () { chyba(new Error('síť nedostupná')); },
        ontimeout: function () { chyba(new Error('vypršel čas')); }
      });
    });
  }

  /* ======================================================================
     ROZPOZNÁNÍ MÍST
     ====================================================================== */
  function dvojice(s) {
    var m = /^\s*(-?\d{1,3}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)/.exec(s || '');
    return m ? [parseFloat(m[1]), parseFloat(m[2])] : null;
  }
  function geohack(params) {
    // 50_5_11_N_14_24_41_E_… nebo 50.0864_N_14.4114_E
    var c = String(params).split('_'), cisla = [], lat = null, lon = null;
    for (var i = 0; i < c.length; i++) {
      var s = c[i].toUpperCase();
      if (/^[NSEW]$/.test(s)) {
        var v = (cisla[0] || 0) + (cisla[1] || 0) / 60 + (cisla[2] || 0) / 3600;
        if (s === 'S' || s === 'W') v = -v;
        if (s === 'N' || s === 'S') lat = v; else lon = v;
        cisla = [];
      } else if (/^-?\d+(\.\d+)?$/.test(s)) cisla.push(parseFloat(s));
      else if (lat != null && lon != null) break;
    }
    return lat != null && lon != null ? [lat, lon] : null;
  }

  // Odkaz → { lat, lon, z, sluzba } | { kratky: true, sluzba } | null
  function zOdkazu(href) {
    var m;
    if ((m = /^geo:(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/i.exec(href || ''))) {
      var g = { lat: +m[1], lon: +m[2], sluzba: 'geo' };
      return platne(g.lat, g.lon) ? g : null;
    }
    var u; try { u = new URL(href, location.href); } catch (e) { return null; }
    if (!/^https?:$/.test(u.protocol)) return null;
    var h = u.hostname.toLowerCase().replace(/^www\./, '');
    var p = u.searchParams, cesta = u.pathname, hash = u.hash || '';
    var lat = null, lon = null, z = null, sluzba = '';
    function zoom(s) { var n = parseFloat(s); return isFinite(n) ? Math.round(n) : null; }

    if (/(^|\.)(openstreetmap\.(org|cz|de|fr)|osm\.org)$/.test(h)) {
      sluzba = 'OpenStreetMap';
      if (p.get('mlat') && p.get('mlon')) { lat = cislo(p.get('mlat')); lon = cislo(p.get('mlon')); }
      m = /map=(\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)/.exec(hash);
      if (m) { z = zoom(m[1]); if (lat == null) { lat = +m[2]; lon = +m[3]; } }
      if (lat == null && p.get('lat') && p.get('lon')) { lat = cislo(p.get('lat')); lon = cislo(p.get('lon')); z = zoom(p.get('zoom')); }
    } else if (/(^|\.)mapy\.(cz|com)$/.test(h)) {
      sluzba = 'Mapy.com';
      if (/^\/s\//.test(cesta)) return { kratky: true, sluzba: sluzba };
      var c = p.get('center');
      if (c && (m = dvojice(c))) { lon = m[0]; lat = m[1]; z = zoom(p.get('zoom')); }
      else if (p.get('source') === 'coor' && p.get('id') && (m = dvojice(p.get('id')))) { lon = m[0]; lat = m[1]; z = zoom(p.get('z')); }
      else if (p.get('ma_x') && p.get('ma_y')) { lon = cislo(p.get('ma_x')); lat = cislo(p.get('ma_y')); z = zoom(p.get('z')); }
      else if (p.get('x') && p.get('y')) { lon = cislo(p.get('x')); lat = cislo(p.get('y')); z = zoom(p.get('z')); }
    } else if (/^(maps\.app\.goo\.gl|goo\.gl)$/.test(h)) {
      if (h === 'goo.gl' && !/^\/maps/.test(cesta)) return null;
      return { kratky: true, sluzba: 'Google Mapy' };
    } else if (/(^|\.)google\.[a-z.]+$/.test(h) && (/^\/maps/.test(cesta) || /^maps\./.test(h))) {
      sluzba = 'Google Mapy';
      var d = /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/.exec(cesta + hash);
      var q = p.get('q') || p.get('query') || p.get('ll') || p.get('center') || p.get('destination') || p.get('daddr');
      if (d) { lat = +d[1]; lon = +d[2]; }
      else if (q && (m = dvojice(q.replace(/^loc:/, '')))) { lat = m[0]; lon = m[1]; }
      else if ((m = /\/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?),(\d+(?:\.\d+)?)z/.exec(cesta))) { lat = +m[1]; lon = +m[2]; z = zoom(m[3]); }
      else if ((m = /\/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/.exec(cesta))) { lat = +m[1]; lon = +m[2]; }
      else if ((m = /\/(?:place|search|dir)\/(-?\d+\.\d+),\s*\+?(-?\d+\.\d+)/.exec(decodeURIComponent(cesta)))) { lat = +m[1]; lon = +m[2]; }
      if (z == null && (m = /,(\d+(?:\.\d+)?)z/.exec(cesta))) z = zoom(m[1]);
    } else if (/(^|\.)waze\.com$/.test(h)) {
      sluzba = 'Waze';
      if ((m = dvojice(p.get('ll') || p.get('latlng') || ''))) { lat = m[0]; lon = m[1]; z = zoom(p.get('zoom') || p.get('z')); }
    } else if (/(^|\.)bing\.com$/.test(h) && /^\/maps/.test(cesta)) {
      sluzba = 'Bing';
      var cp = p.get('cp') || '';
      if ((m = /^(-?\d+(?:\.\d+)?)~(-?\d+(?:\.\d+)?)/.exec(cp))) { lat = +m[1]; lon = +m[2]; z = zoom(p.get('lvl')); }
    } else if (h === 'maps.apple.com' || h === 'maps.apple') {
      sluzba = 'Apple Mapy';
      if ((m = dvojice(p.get('ll') || p.get('coordinate') || p.get('q') || p.get('center') || ''))) { lat = m[0]; lon = m[1]; }
    } else if (/geohack/.test(h) && p.get('params')) {
      sluzba = 'GeoHack';
      if ((m = geohack(p.get('params')))) { lat = m[0]; lon = m[1]; }
    } else if (/(^|\.)here\.com$/.test(h)) {
      sluzba = 'HERE';
      if ((m = dvojice(p.get('map') || ''))) { lat = m[0]; lon = m[1]; }
    } else return null;

    if (!platne(lat, lon)) return null;
    return { lat: lat, lon: lon, z: z, sluzba: sluzba };
  }

  // Souřadnice napsané v textu
  var DES = '(\\d{1,3}(?:[.,]\\d+)?)';
  var VZORY = [
    // 50°5'11.3"N 14°24'41.0"E  ·  50°5′11″ s. š. …
    { re: /(\d{1,2})\s*°\s*(\d{1,2})\s*['′’]\s*(?:(\d{1,2}(?:[.,]\d+)?)\s*(?:["″”]|''|′′))?\s*([NSJ])\b[\s,;]*(\d{1,3})\s*°\s*(\d{1,2})\s*['′’]\s*(?:(\d{1,2}(?:[.,]\d+)?)\s*(?:["″”]|''|′′))?\s*([EWVZ])\b/gi, fn: function (m) {
      return znam(m[4], +m[1] + cislo(m[2]) / 60 + (m[3] ? cislo(m[3]) / 3600 : 0), m[8], +m[5] + cislo(m[6]) / 60 + (m[7] ? cislo(m[7]) / 3600 : 0));
    } },
    // N 50° 05.189' E 014° 24.684' (geocaching)
    { re: /\b([NSJ])\s*(\d{1,2})\s*°\s*(\d{1,2}[.,]\d+)\s*['′]?[\s,;]*([EWVZ])\s*(\d{1,3})\s*°\s*(\d{1,2}[.,]\d+)\s*['′]?/gi, fn: function (m) {
      return znam(m[1], +m[2] + cislo(m[3]) / 60, m[4], +m[5] + cislo(m[6]) / 60);
    } },
    // N 50.08648 E 14.41140  ·  50.08648N, 14.41140E  ·  50.08648 s.š., 14.41140 v.d.
    { re: new RegExp('\\b([NSJ])\\s*' + DES + '\\s*°?[\\s,;]*([EWVZ])\\s*' + DES + '\\s*°?', 'gi'), fn: function (m) {
      return znam(m[1], cislo(m[2]), m[3], cislo(m[4]));
    } },
    { re: new RegExp(DES + '\\s*°?\\s*([NSJ])\\b\\.?[\\s,;]*' + DES + '\\s*°?\\s*([EWVZ])\\b', 'gi'), fn: function (m) {
      return znam(m[2], cislo(m[1]), m[4], cislo(m[3]));
    } },
    // 50.08648, 14.41140  (aspoň 4 desetinná místa u obou, nebo 📍 / GPS před)
    { re: /(^|[^\d.,\-\w])(-?\d{1,2}\.\d{3,})\s*°?\s*[,;]\s*(-?\d{1,3}\.\d{3,})\s*°?(?![\d.])/g, fn: function (m, text) {
      var a = m[2], b = m[3];
      var da = a.split('.')[1].length, db = b.split('.')[1].length;
      // verze programů („1.2345, 2.3456“) nechceme: 5+ míst, nebo 4 místa a šířka aspoň 10°
      var dlouhe = (da >= 5 && db >= 5) || (da >= 4 && db >= 4 && Math.abs(parseFloat(a)) >= 10);
      var pred = text.slice(Math.max(0, m.index - 24), m.index + m[1].length);
      if (!dlouhe && !/📍|gps|souřadnic|poloh|coord/i.test(pred)) return null;
      return { lat: parseFloat(a), lon: parseFloat(b), posun: m[1].length };
    } }
  ];
  function znam(p1, a, p2, b) {
    p1 = String(p1).toUpperCase(); p2 = String(p2).toUpperCase();
    // česky: S = sever, J = jih, V = východ, Z = západ; anglicky S = south
    var cesky = p1 === 'J' || p2 === 'V' || p2 === 'Z';
    var lat = (p1 === 'J' || (p1 === 'S' && !cesky)) ? -a : a;
    var lon = (p2 === 'W' || p2 === 'Z') ? -b : b;
    return { lat: lat, lon: lon };
  }
  function zTextu(text) {
    var nalezy = [], obsazeno = [];
    VZORY.forEach(function (v) {
      v.re.lastIndex = 0;
      var m;
      while ((m = v.re.exec(text))) {
        var r = v.fn(m, text);
        if (!r || !platne(r.lat, r.lon)) continue;
        var od = m.index + (r.posun || 0), d = m[0].length - (r.posun || 0);
        if (obsazeno.some(function (o) { return od < o[1] && od + d > o[0]; })) continue;
        obsazeno.push([od, od + d]);
        nalezy.push({ lat: r.lat, lon: r.lon, od: od, do: od + d, sluzba: 'souřadnice' });
      }
    });
    return nalezy.sort(function (a, b) { return a.od - b.od; });
  }

  /* ======================================================================
     SOUKROMÍ: který klub se smí ukázat
     Stejné pravidlo jako kapybara+ a AI agent: klub s omezeným vstupem
     (accessMode jiný než OPEN / jen ke čtení, nebo canRead:false) = nic.
     Seznam takových klubů sdílíme (localStorage hbx2-omezene).
     ====================================================================== */
  var stranyFetch = (function () {
    var obycejny = window.fetch.bind(window);
    var stranky = null;
    try { if (typeof content !== 'undefined' && content && content !== window && typeof content.fetch === 'function') stranky = content; } catch (e) { stranky = null; }
    if (!stranky) return obycejny;
    return function (url, volby) {
      try {
        var v = typeof cloneInto === 'function' ? cloneInto(volby, stranky) : volby;
        return stranky.fetch(new URL(url, location.href).href, v).catch(function () { return obycejny(url, volby); });
      } catch (e) { return obycejny(url, volby); }
    };
  })();
  function slugKlubu() {
    var m = /^\/boards\/([^/?#]+)/.exec(location.pathname);
    if (!m || m[1] === 'new') return null;
    try { return decodeURIComponent(m[1]).toLowerCase(); } catch (e) { return m[1].toLowerCase(); }
  }
  function verdiktZTextu(text, slug) {
    text = String(text || '');
    var b = text.indexOf('board:{board:{');
    if (b < 0) b = text.indexOf('board:{');
    if (b < 0) return null;
    var konec = text.indexOf('postsPage:', b);
    var usek = text.slice(b, konec > b && konec - b < 60000 ? konec : b + 15000);
    if (slug && usek.slice(0, 5000).toLowerCase().indexOf('slug:"' + slug + '"') < 0) return null;
    var m = /[{,]accessMode:"([A-Za-z_]+)"/.exec(usek);
    if (/[{,]canRead:false/.test(usek)) return 'omezeny';
    if (m) return (/^(OPEN|PUBLIC|READ_?ONLY|READONLY|READ)$/i.test(m[1]) || /READ.?ONLY/i.test(m[1])) ? 'verejny' : 'omezeny';
    return null;
  }
  var verdikty = {};
  function omezene() { try { return JSON.parse(localStorage.getItem('hbx2-omezene')) || {}; } catch (e) { return {}; } }
  function oznacOmezeny(slug) {
    var o = omezene();
    if (!o[slug]) { o[slug] = Date.now(); try { localStorage.setItem('hbx2-omezene', JSON.stringify(o)); } catch (e) { /* nic */ } }
    zapomenKlub(slug);
  }
  function soukromaStranka() {
    return /^\/(messages|zpravy|posta|mail|inbox|conversations|settings|nastaveni|profile\/edit|account)/i.test(location.pathname);
  }
  var overovani = {};
  function verdiktKlubu(slug) {
    if (omezene()[slug]) return Promise.resolve('omezeny');
    if (verdikty[slug]) return Promise.resolve(verdikty[slug]);
    var v = verdiktZTextu($$('script').map(function (s) { var t = s.textContent; return t.indexOf('verdiktZTextu') >= 0 ? '' : t; }).join('\n'), slug);   // vlastní kód doplňků (vložený jako <script>) přeskočit
    if (v) { verdikty[slug] = v; if (v === 'omezeny') oznacOmezeny(slug); return Promise.resolve(v); }
    if (overovani[slug]) return overovani[slug];
    overovani[slug] = stranyFetch('/boards/' + encodeURIComponent(slug), { credentials: 'include', cache: 'no-store', headers: { Accept: 'text/html' } })
      .then(function (r) { return r.ok ? r.text() : ''; })
      .then(function (t) {
        var v2 = verdiktZTextu(t, slug);
        if (v2) { verdikty[slug] = v2; if (v2 === 'omezeny') oznacOmezeny(slug); }
        delete overovani[slug];
        return v2;
      }, function () { delete overovani[slug]; return null; });
    return overovani[slug];
  }
  function zapomenKlub(slug) {
    var zmena = false;
    Object.keys(sbirka).forEach(function (id) { if (sbirka[id].klub === slug) { delete sbirka[id]; zmena = true; } });
    if (zmena) uloz('sbirka', sbirka);
  }

  /* ======================================================================
     ČTENÍ PŘÍSPĚVKŮ NA STRÁNCE
     ====================================================================== */
  var naStrance = [];            // místa nalezená na aktuální stránce
  var stavStranky = 'nic';       // 'nic' | 'overuji' | 'omezeny' | 'verejny' | 'nevim' | 'soukrome'

  function teloPrispevku(a) { return $('.body', a) || $('[class*="content"]', a); }
  function nazevKlubu() {
    var h = $('.board-header h1') || $('main h1');
    return h ? h.textContent.replace(/\s+/g, ' ').trim() : '';
  }
  function obrazkyVTele(telo) {
    return $$('img', telo).filter(function (i) {
      return !i.closest('.avatar, .hbm-cip') && !/^okoun-/.test(i.getAttribute('alt') || '') && (i.naturalWidth === 0 || i.naturalWidth > 40 || i.width > 40);
    });
  }
  function fotkaU(uzel, obrazky) {
    if (!obrazky.length) return null;
    var pred = null;
    for (var i = 0; i < obrazky.length; i++) {
      if (obrazky[i].compareDocumentPosition(uzel) & Node.DOCUMENT_POSITION_FOLLOWING) pred = obrazky[i];
    }
    var img = pred || obrazky[0];
    return bezpecnaUrl(img.currentSrc || img.src);
  }
  function popisekZOdkazu(a, href) {
    var t = (a.textContent || '').replace(/\s+/g, ' ').trim();
    if (!t || t === href || /^https?:\/\//i.test(t) || /^(odkaz|mapa|map|tady|zde|here|link)$/i.test(t)) return '';
    return t.replace(/^📍\s*/, '').slice(0, 80);
  }
  function popisekZRadku(text, od, d) {
    function cisti(t) {
      return t.replace(/📍|GPS:?|souřadnice:?|poloha:?/gi, ' ').replace(/\s+/g, ' ')
        .replace(/^[\s\-–—:,;()]+/, '').replace(/[\s\-–—:,;(]+$/, '').trim();
    }
    var pred = cisti(text.slice(0, od).split(/[.!?\n]\s/).pop());
    if (pred.length >= 3) return pred.slice(-60).replace(/^\S{0,12}\s/, function (x) { return pred.length > 60 ? '' : x; });
    var po = cisti(text.slice(od + d).split(/[.!?\n]/)[0]);
    return po.slice(0, 60);
  }
  function uryvek(telo) {
    var t = (telo.textContent || '').replace(/\s+/g, ' ').trim();
    return t.length > 90 ? t.slice(0, 88).replace(/\s+\S*$/, '') + ' …' : t;
  }

  function cip(misto, kratky, href) {
    var b = el('button', 'hbm-cip', kratky ? '🗺?' : '🗺');
    b.type = 'button';
    b.title = kratky ? 'Zkrácený odkaz na mapu – klepni a zjistím místo (ukážu ho tady v Okounovi)' : 'Ukázat na mapě tady v Okounovi' + (misto && misto.nazev ? ': ' + misto.nazev : '');
    b.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (kratky) otevriKratky(href, b);
      else ukazMisto(misto);
    });
    return b;
  }

  function skenujPrispevek(a, slug, klubNazev) {
    var telo = teloPrispevku(a);
    if (!telo) return [];
    var podpis = String(telo.textContent.length) + ':' + $$('a[href]', telo).length + ':' + $$('img', telo).length;
    if (telo.getAttribute('data-hbm') === podpis && telo.__hbmMista) return telo.__hbmMista;
    $$('.hbm-cip', telo).forEach(function (c) { c.remove(); });
    var postId = a.getAttribute('data-post-id') || (a.id || '').replace(/^p/, '');
    var autorEl = $('.post-header .author, .author', a);
    var cas = $('time[datetime]', a);
    var spolecne = {
      klub: slug, klubNazev: klubNazev, post: postId,
      autor: autorEl ? autorEl.textContent.trim() : '',
      cas: cas ? cas.getAttribute('datetime') : '',
      uryvek: uryvek(telo)
    };
    var obrazky = obrazkyVTele(telo);
    var mista = [];
    function pridej(n, uzel, popisek) {
      var m = Object.assign({}, spolecne, {
        id: postId + ':' + mista.length,
        lat: zaokr(n.lat), lon: zaokr(n.lon), z: n.z || null, sluzba: n.sluzba,
        nazev: popisek || '', foto: fotkaU(uzel, obrazky), videno: Date.now()
      });
      mista.push(m);
      return m;
    }
    // 1) odkazy
    $$('a[href]', telo).forEach(function (odk) {
      if (odk.closest('.hbm-cip')) return;
      var href = odk.getAttribute('href');
      var n = zOdkazu(odk.href || href);
      if (!n) return;
      odk.setAttribute('data-hbm-odkaz', '1');
      if (n.kratky) {
        var k = kratke[odk.href];
        if (k && k.lat != null) n = { lat: k.lat, lon: k.lon, sluzba: n.sluzba };
        else { if (nast.cipy) odk.after(cip(null, true, odk.href)); return; }
      }
      var m = pridej(n, odk, popisekZOdkazu(odk, odk.href));
      if (nast.cipy) odk.after(cip(m));
    });
    // 2) souřadnice v textu (mimo odkazy)
    var chodec = document.createTreeWalker(telo, NodeFilter.SHOW_TEXT, {
      acceptNode: function (t) { return t.parentNode.closest('a, code, pre, .hbm-cip, script, style') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; }
    });
    var uzly = [];
    while (chodec.nextNode()) uzly.push(chodec.currentNode);
    uzly.forEach(function (t) {
      var text = t.nodeValue;
      if (!/\d/.test(text)) return;
      var nalezy = zTextu(text);
      if (!nalezy.length) return;
      // od konce, ať se nerozbijí pozice
      var prvky = nalezy.map(function (n) {
        var radek = (t.parentNode && t.parentNode.textContent) || text;
        var popisek = popisekZRadku(text, n.od, n.do - n.od) || popisekZRadku(radek, radek.indexOf(text.slice(n.od, n.do)), n.do - n.od);
        return { n: n, m: pridej(n, t, popisek) };
      });
      if (!nast.cipy) return;
      for (var i = prvky.length - 1; i >= 0; i--) {
        var zbytek = t.splitText(prvky[i].n.do);
        zbytek.parentNode.insertBefore(cip(prvky[i].m), zbytek);
      }
    });
    // místa bez názvu dostanou úryvek příspěvku
    mista.forEach(function (m) { if (!m.nazev) m.nazev = ''; });
    telo.setAttribute('data-hbm', String(telo.textContent.length) + ':' + $$('a[href]', telo).length + ':' + $$('img', telo).length);
    telo.__hbmMista = mista;
    return mista;
  }

  var cestaSkenu = '';
  function skenuj() {
    if (!prihlasenBezi()) return;               // po odhlášení nic nečíst
    if (location.pathname !== cestaSkenu) { cestaSkenu = location.pathname; naStrance = []; stavStranky = 'nic'; }
    if (soukromaStranka()) { stavStranky = 'soukrome'; naStrance = []; return prekresli(); }
    var slug = slugKlubu();
    if (!slug) { stavStranky = 'nic'; naStrance = []; return prekresli(); }
    var clanky = $$('article.post');
    if (!clanky.length) return prekresli();
    if (stavStranky === 'overuji') return;
    if (stavStranky !== 'verejny') {
      stavStranky = 'overuji';
      verdiktKlubu(slug).then(function (v) {
        if (slug !== slugKlubu()) return;
        stavStranky = v === 'verejny' ? 'verejny' : v === 'omezeny' ? 'omezeny' : 'nevim';
        if (stavStranky === 'verejny') skenuj();
        else { naStrance = []; $$('.hbm-cip').forEach(function (c) { c.remove(); }); prekresli(); }
      });
      return;
    }
    var klubNazev = nazevKlubu();
    var vse = [];
    clanky.forEach(function (a) {
      if (a.closest('.hbm, .hbx-ai, .hbs')) return;
      vse = vse.concat(skenujPrispevek(a, slug, klubNazev));
    });
    naStrance = vse;
    if (nast.pamatovat && vse.length) {
      vse.forEach(function (m) {
        var s = sbirka[m.id];
        sbirka[m.id] = Object.assign({}, m, { videno: s ? s.videno : m.videno });
      });
      orezSbirku();
      uloz('sbirka', sbirka);
    }
    prekresli();
  }
  function orezSbirku() {
    var ids = Object.keys(sbirka);
    if (ids.length <= MAX_SBIRKA) return;
    ids.sort(function (a, b) { return (sbirka[a].videno || 0) - (sbirka[b].videno || 0); });
    ids.slice(0, ids.length - MAX_SBIRKA).forEach(function (id) { delete sbirka[id]; });
  }

  /* ======================================================================
     VZHLED
     ====================================================================== */
  var LEAFLET_CSS = /* Leaflet 1.9.4 CSS (BSD-2, © Volodymyr Agafonkin) */ ".leaflet-pane,.leaflet-tile,.leaflet-marker-icon,.leaflet-marker-shadow,.leaflet-tile-container,.leaflet-pane>svg,.leaflet-pane>canvas,.leaflet-zoom-box,.leaflet-image-layer,.leaflet-layer{position:absolute;left:0;top:0;}.leaflet-container{overflow:hidden;}.leaflet-tile,.leaflet-marker-icon,.leaflet-marker-shadow{-webkit-user-select:none;-moz-user-select:none;user-select:none;-webkit-user-drag:none;}.leaflet-tile::selection{background:transparent;}.leaflet-safari .leaflet-tile{image-rendering:-webkit-optimize-contrast;}.leaflet-safari .leaflet-tile-container{width:1600px;height:1600px;-webkit-transform-origin:0 0;}.leaflet-marker-icon,.leaflet-marker-shadow{display:block;}.leaflet-container .leaflet-overlay-pane svg{max-width:none !important;max-height:none !important;}.leaflet-container .leaflet-marker-pane img,.leaflet-container .leaflet-shadow-pane img,.leaflet-container .leaflet-tile-pane img,.leaflet-container img.leaflet-image-layer,.leaflet-container .leaflet-tile{max-width:none !important;max-height:none !important;width:auto;padding:0;}.leaflet-container img.leaflet-tile{mix-blend-mode:plus-lighter;}.leaflet-container.leaflet-touch-zoom{-ms-touch-action:pan-x pan-y;touch-action:pan-x pan-y;}.leaflet-container.leaflet-touch-drag{-ms-touch-action:pinch-zoom;touch-action:none;touch-action:pinch-zoom;}.leaflet-container.leaflet-touch-drag.leaflet-touch-zoom{-ms-touch-action:none;touch-action:none;}.leaflet-container{-webkit-tap-highlight-color:transparent;}.leaflet-container a{-webkit-tap-highlight-color:rgba(51,181,229,0.4);}.leaflet-tile{filter:inherit;visibility:hidden;}.leaflet-tile-loaded{visibility:inherit;}.leaflet-zoom-box{width:0;height:0;-moz-box-sizing:border-box;box-sizing:border-box;z-index:800;}.leaflet-overlay-pane svg{-moz-user-select:none;}.leaflet-pane{z-index:400;}.leaflet-tile-pane{z-index:200;}.leaflet-overlay-pane{z-index:400;}.leaflet-shadow-pane{z-index:500;}.leaflet-marker-pane{z-index:600;}.leaflet-tooltip-pane{z-index:650;}.leaflet-popup-pane{z-index:700;}.leaflet-map-pane canvas{z-index:100;}.leaflet-map-pane svg{z-index:200;}.leaflet-vml-shape{width:1px;height:1px;}.leaflet-control{position:relative;z-index:800;pointer-events:visiblePainted;pointer-events:auto;}.leaflet-top,.leaflet-bottom{position:absolute;z-index:1000;pointer-events:none;}.leaflet-top{top:0;}.leaflet-right{right:0;}.leaflet-bottom{bottom:0;}.leaflet-left{left:0;}.leaflet-control{float:left;clear:both;}.leaflet-right .leaflet-control{float:right;}.leaflet-top .leaflet-control{margin-top:10px;}.leaflet-bottom .leaflet-control{margin-bottom:10px;}.leaflet-left .leaflet-control{margin-left:10px;}.leaflet-right .leaflet-control{margin-right:10px;}.leaflet-fade-anim .leaflet-popup{opacity:0;-webkit-transition:opacity 0.2s linear;-moz-transition:opacity 0.2s linear;transition:opacity 0.2s linear;}.leaflet-fade-anim .leaflet-map-pane .leaflet-popup{opacity:1;}.leaflet-zoom-animated{-webkit-transform-origin:0 0;-ms-transform-origin:0 0;transform-origin:0 0;}svg.leaflet-zoom-animated{will-change:transform;}.leaflet-zoom-anim .leaflet-zoom-animated{-webkit-transition:-webkit-transform 0.25s cubic-bezier(0,0,0.25,1);-moz-transition:-moz-transform 0.25s cubic-bezier(0,0,0.25,1);transition:transform 0.25s cubic-bezier(0,0,0.25,1);}.leaflet-zoom-anim .leaflet-tile,.leaflet-pan-anim .leaflet-tile{-webkit-transition:none;-moz-transition:none;transition:none;}.leaflet-zoom-anim .leaflet-zoom-hide{visibility:hidden;}.leaflet-interactive{cursor:pointer;}.leaflet-grab{cursor:-webkit-grab;cursor:-moz-grab;cursor:grab;}.leaflet-crosshair,.leaflet-crosshair .leaflet-interactive{cursor:crosshair;}.leaflet-popup-pane,.leaflet-control{cursor:auto;}.leaflet-dragging .leaflet-grab,.leaflet-dragging .leaflet-grab .leaflet-interactive,.leaflet-dragging .leaflet-marker-draggable{cursor:move;cursor:-webkit-grabbing;cursor:-moz-grabbing;cursor:grabbing;}.leaflet-marker-icon,.leaflet-marker-shadow,.leaflet-image-layer,.leaflet-pane>svg path,.leaflet-tile-container{pointer-events:none;}.leaflet-marker-icon.leaflet-interactive,.leaflet-image-layer.leaflet-interactive,.leaflet-pane>svg path.leaflet-interactive,svg.leaflet-image-layer.leaflet-interactive path{pointer-events:visiblePainted;pointer-events:auto;}.leaflet-container{background:#ddd;outline-offset:1px;}.leaflet-container a{color:#0078A8;}.leaflet-zoom-box{border:2px dotted #38f;background:rgba(255,255,255,0.5);}.leaflet-container{font-family:\"Helvetica Neue\",Arial,Helvetica,sans-serif;font-size:12px;font-size:0.75rem;line-height:1.5;}.leaflet-bar{box-shadow:0 1px 5px rgba(0,0,0,0.65);border-radius:4px;}.leaflet-bar a{background-color:#fff;border-bottom:1px solid #ccc;width:26px;height:26px;line-height:26px;display:block;text-align:center;text-decoration:none;color:black;}.leaflet-bar a,.leaflet-control-layers-toggle{background-position:50% 50%;background-repeat:no-repeat;display:block;}.leaflet-bar a:hover,.leaflet-bar a:focus{background-color:#f4f4f4;}.leaflet-bar a:first-child{border-top-left-radius:4px;border-top-right-radius:4px;}.leaflet-bar a:last-child{border-bottom-left-radius:4px;border-bottom-right-radius:4px;border-bottom:none;}.leaflet-bar a.leaflet-disabled{cursor:default;background-color:#f4f4f4;color:#bbb;}.leaflet-touch .leaflet-bar a{width:30px;height:30px;line-height:30px;}.leaflet-touch .leaflet-bar a:first-child{border-top-left-radius:2px;border-top-right-radius:2px;}.leaflet-touch .leaflet-bar a:last-child{border-bottom-left-radius:2px;border-bottom-right-radius:2px;}.leaflet-control-zoom-in,.leaflet-control-zoom-out{font:bold 18px 'Lucida Console',Monaco,monospace;text-indent:1px;}.leaflet-touch .leaflet-control-zoom-in,.leaflet-touch .leaflet-control-zoom-out{font-size:22px;}.leaflet-control-layers{box-shadow:0 1px 5px rgba(0,0,0,0.4);background:#fff;border-radius:5px;}.leaflet-touch .leaflet-control-layers-toggle{width:44px;height:44px;}.leaflet-control-layers .leaflet-control-layers-list,.leaflet-control-layers-expanded .leaflet-control-layers-toggle{display:none;}.leaflet-control-layers-expanded .leaflet-control-layers-list{display:block;position:relative;}.leaflet-control-layers-expanded{padding:6px 10px 6px 6px;color:#333;background:#fff;}.leaflet-control-layers-scrollbar{overflow-y:scroll;overflow-x:hidden;padding-right:5px;}.leaflet-control-layers-selector{margin-top:2px;position:relative;top:1px;}.leaflet-control-layers label{display:block;font-size:13px;font-size:1.08333em;}.leaflet-control-layers-separator{height:0;border-top:1px solid #ddd;margin:5px -10px 5px -6px;}.leaflet-container .leaflet-control-attribution{background:#fff;background:rgba(255,255,255,0.8);margin:0;}.leaflet-control-attribution,.leaflet-control-scale-line{padding:0 5px;color:#333;line-height:1.4;}.leaflet-control-attribution a{text-decoration:none;}.leaflet-control-attribution a:hover,.leaflet-control-attribution a:focus{text-decoration:underline;}.leaflet-attribution-flag{display:inline !important;vertical-align:baseline !important;width:1em;height:0.6669em;}.leaflet-left .leaflet-control-scale{margin-left:5px;}.leaflet-bottom .leaflet-control-scale{margin-bottom:5px;}.leaflet-control-scale-line{border:2px solid #777;border-top:none;line-height:1.1;padding:2px 5px 1px;white-space:nowrap;-moz-box-sizing:border-box;box-sizing:border-box;background:rgba(255,255,255,0.8);text-shadow:1px 1px #fff;}.leaflet-control-scale-line:not(:first-child){border-top:2px solid #777;border-bottom:none;margin-top:-2px;}.leaflet-control-scale-line:not(:first-child):not(:last-child){border-bottom:2px solid #777;}.leaflet-touch .leaflet-control-attribution,.leaflet-touch .leaflet-control-layers,.leaflet-touch .leaflet-bar{box-shadow:none;}.leaflet-touch .leaflet-control-layers,.leaflet-touch .leaflet-bar{border:2px solid rgba(0,0,0,0.2);background-clip:padding-box;}.leaflet-popup{position:absolute;text-align:center;margin-bottom:20px;}.leaflet-popup-content-wrapper{padding:1px;text-align:left;border-radius:12px;}.leaflet-popup-content{margin:13px 24px 13px 20px;line-height:1.3;font-size:13px;font-size:1.08333em;min-height:1px;}.leaflet-popup-content p{margin:17px 0;margin:1.3em 0;}.leaflet-popup-tip-container{width:40px;height:20px;position:absolute;left:50%;margin-top:-1px;margin-left:-20px;overflow:hidden;pointer-events:none;}.leaflet-popup-tip{width:17px;height:17px;padding:1px;margin:-10px auto 0;pointer-events:auto;-webkit-transform:rotate(45deg);-moz-transform:rotate(45deg);-ms-transform:rotate(45deg);transform:rotate(45deg);}.leaflet-popup-content-wrapper,.leaflet-popup-tip{background:white;color:#333;box-shadow:0 3px 14px rgba(0,0,0,0.4);}.leaflet-container a.leaflet-popup-close-button{position:absolute;top:0;right:0;border:none;text-align:center;width:24px;height:24px;font:16px/24px Tahoma,Verdana,sans-serif;color:#757575;text-decoration:none;background:transparent;}.leaflet-container a.leaflet-popup-close-button:hover,.leaflet-container a.leaflet-popup-close-button:focus{color:#585858;}.leaflet-popup-scrolled{overflow:auto;}.leaflet-oldie .leaflet-popup-content-wrapper{-ms-zoom:1;}.leaflet-oldie .leaflet-popup-tip{width:24px;margin:0 auto;-ms-filter:\"progid:DXImageTransform.Microsoft.Matrix(M11=0.70710678,M12=0.70710678,M21=-0.70710678,M22=0.70710678)\";filter:progid:DXImageTransform.Microsoft.Matrix(M11=0.70710678,M12=0.70710678,M21=-0.70710678,M22=0.70710678);}.leaflet-oldie .leaflet-control-zoom,.leaflet-oldie .leaflet-control-layers,.leaflet-oldie .leaflet-popup-content-wrapper,.leaflet-oldie .leaflet-popup-tip{border:1px solid #999;}.leaflet-div-icon{background:#fff;border:1px solid #666;}.leaflet-tooltip{position:absolute;padding:6px;background-color:#fff;border:1px solid #fff;border-radius:3px;color:#222;white-space:nowrap;-webkit-user-select:none;-moz-user-select:none;-ms-user-select:none;user-select:none;pointer-events:none;box-shadow:0 1px 3px rgba(0,0,0,0.4);}.leaflet-tooltip.leaflet-interactive{cursor:pointer;pointer-events:auto;}.leaflet-tooltip-top:before,.leaflet-tooltip-bottom:before,.leaflet-tooltip-left:before,.leaflet-tooltip-right:before{position:absolute;pointer-events:none;border:6px solid transparent;background:transparent;content:\"\";}.leaflet-tooltip-bottom{margin-top:6px;}.leaflet-tooltip-top{margin-top:-6px;}.leaflet-tooltip-bottom:before,.leaflet-tooltip-top:before{left:50%;margin-left:-6px;}.leaflet-tooltip-top:before{bottom:0;margin-bottom:-12px;border-top-color:#fff;}.leaflet-tooltip-bottom:before{top:0;margin-top:-12px;margin-left:-6px;border-bottom-color:#fff;}.leaflet-tooltip-left{margin-left:-6px;}.leaflet-tooltip-right{margin-left:6px;}.leaflet-tooltip-left:before,.leaflet-tooltip-right:before{top:50%;margin-top:-6px;}.leaflet-tooltip-left:before{right:0;margin-right:-12px;border-left-color:#fff;}.leaflet-tooltip-right:before{left:0;margin-left:-12px;border-right-color:#fff;}@media print{.leaflet-control{-webkit-print-color-adjust:exact;print-color-adjust:exact;}}";
  var CSS = [
    '#hbx-dok-doplnku{position:fixed;z-index:1255;display:flex;align-items:center;gap:8px}',
    'html:not(.hbx-ma-dok) #hbx-dok-doplnku{display:none}',
    '@media (min-width:1200px) and (hover:hover) and (pointer:fine){#hbx-dok-doplnku{left:90px;top:14px;flex-direction:column;width:52px;padding:10px 0;border:1px solid var(--hb-line,rgba(0,0,0,.12));border-radius:20px;background:var(--hb-surface,#fff);box-shadow:var(--hb-shadow,0 10px 30px -12px rgba(0,0,0,.35))}html.hbx-ma-dok[data-ui-mode="standard"] body{padding-left:156px}}',
    '@media (max-width:1199.98px),(hover:none),(pointer:coarse){#hbx-dok-doplnku{right:12px;bottom:12px;flex-direction:row}}',
    '.hbx-dok-btn{position:relative!important;inset:auto!important;width:40px;height:40px;padding:0!important;justify-content:center;border-radius:14px!important;box-shadow:none!important;font-size:1.15rem!important}',
    '#hbx-dok-doplnku .hbx-dok-btn{border:1px solid var(--hb-line,rgba(0,0,0,.12));background:var(--hb-surface,#fff);color:var(--hb-ink,#1b1d22);cursor:pointer}',
    '.hbx-dok-btn:hover{border-color:var(--hb-primary,#3b6fd8)}',
    '.hbx-dok-btn > b{position:absolute;top:-5px;right:-7px;z-index:1}',
    '.hbx-dok-btn [class$="__popis"]{display:none}',
    '.hbm-btn{position:fixed;right:16px;bottom:68px;z-index:1500;display:flex;align-items:center;gap:5px;height:40px;padding:0 12px 0 11px;border:1px solid var(--hb-line-strong,rgba(0,0,0,.18));border-radius:999px;background:var(--hb-surface,#fff);color:var(--hb-ink,#1b1d22);font:600 .82rem/1 var(--hb-font-ui,system-ui,sans-serif);box-shadow:0 10px 30px -12px rgba(0,0,0,.45);cursor:pointer}',
    '.hbm-btn:hover,.hbm-btn:focus-visible{border-color:var(--hb-primary,#3b6fd8)}',
    '.hbm-btn:focus-visible{outline:2px solid var(--hb-primary,#3b6fd8);outline-offset:2px}',
    '.hbm-btn b{min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:var(--hb-primary,#3b6fd8);color:#fff;font:700 .7rem/18px var(--hb-font-ui,system-ui,sans-serif);text-align:center}',
    '.hbm-btn b:empty{display:none}',
    '.hbm-btn[hidden]{display:none}',
    '.hbm{position:fixed;z-index:1400;display:flex;flex-direction:column;min-width:320px;min-height:260px;max-width:calc(100vw - 16px);max-height:calc(100vh - 16px);overflow:hidden;resize:both;border:1px solid var(--hb-line-strong,rgba(0,0,0,.18));border-radius:16px;background:var(--hb-surface,#fff);color:var(--hb-ink,#1b1d22);font-family:var(--hb-font-ui,system-ui,sans-serif);box-shadow:0 30px 80px -30px rgba(0,0,0,.55),0 0 0 1px rgba(0,0,0,.04)}',
    '.hbm[hidden],.hbm [hidden]{display:none!important}',
    '.hbm--sbalene{height:auto!important;min-height:0;resize:none}',
    '.hbm--sbalene>:not(.hbm__lista){display:none!important}',
    '.hbm__lista{flex:none;display:flex;align-items:center;gap:4px;padding:6px 6px 6px 12px;border-top:3px solid var(--hb-primary,#3b6fd8);border-bottom:1px solid var(--hb-line,rgba(0,0,0,.1));cursor:grab;user-select:none;touch-action:none}',
    '.hbm-tah .hbm__lista{cursor:grabbing}',
    '.hbm__titul{flex:1;min-width:0;font-weight:700;font-size:.9rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.hbm__titul small{margin-left:6px;font-weight:500;color:var(--hb-ink-3,#6b7280);font-size:.72rem}',
    '.hbm__b{flex:none;display:grid;place-items:center;min-width:30px;height:30px;padding:0 6px;border:0;border-radius:8px;background:transparent;color:var(--hb-ink-2,#444);font:15px/1 system-ui,sans-serif;cursor:pointer}',
    '.hbm__b:hover,.hbm__b:focus-visible{background:var(--hb-surface-2,rgba(0,0,0,.06));color:var(--hb-ink,#111)}',
    '.hbm__b:focus-visible{outline:2px solid var(--hb-primary,#3b6fd8);outline-offset:1px}',
    '.hbm__b[aria-pressed="true"]{background:var(--hb-primary,#3b6fd8);color:#fff}',
    '.hbm__b--text{font:600 .76rem/1 var(--hb-font-ui,system-ui,sans-serif)}',
    '.hbm__nastroje{flex:none;display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:6px 10px;border-bottom:1px solid var(--hb-line,rgba(0,0,0,.1));font-size:.76rem}',
    '.hbm__seg{display:inline-flex;border:1px solid var(--hb-line-strong,rgba(0,0,0,.16));border-radius:999px;overflow:hidden}',
    '.hbm__seg button{height:26px;padding:0 10px;border:0;background:transparent;color:var(--hb-ink-2,#444);font:600 .72rem/1 inherit;cursor:pointer}',
    '.hbm__seg button[aria-pressed="true"]{background:var(--hb-primary,#3b6fd8);color:#fff}',
    '.hbm__nastroje select{height:26px;max-width:220px;padding:0 6px;border:1px solid var(--hb-line-strong,rgba(0,0,0,.16));border-radius:8px;background:var(--hb-surface,#fff);color:inherit;font:inherit}',
    '.hbm__pocet{margin-left:auto;color:var(--hb-ink-3,#666);white-space:nowrap}',
    '.hbm__mapa{position:relative;flex:1;min-height:120px;background:var(--hb-surface-2,#e8ecef)}',
    '.hbm__mapa .leaflet-container{width:100%;height:100%;font:inherit;background:var(--hb-surface-2,#e8ecef)}',
    '.hbm--noc .leaflet-tile-pane .hbm-zakl{filter:invert(1) hue-rotate(180deg) brightness(.95) contrast(.9) saturate(.6)}',
    '.hbm__mapa .leaflet-popup-content-wrapper,.hbm__mapa .leaflet-popup-tip{background:var(--hb-surface,#fff);color:var(--hb-ink,#111)}',
    '.hbm__mapa .leaflet-popup-content{margin:10px 12px;font-size:.8rem;line-height:1.4;max-height:340px;overflow-y:auto}',
    '.hbm__mapa .leaflet-control-attribution{font-size:9px}',
    '.hbm__hlaska{position:absolute;left:50%;top:10px;z-index:1001;transform:translateX(-50%);max-width:90%;padding:6px 12px;border-radius:999px;background:var(--hb-surface,#fff);color:var(--hb-ink-2,#444);font-size:.75rem;box-shadow:0 6px 20px -8px rgba(0,0,0,.4);text-align:center;pointer-events:none}',
    '.hbm-pin{display:grid;place-items:center;width:30px;height:30px;border:2px solid #fff;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:var(--hb-primary,#3b6fd8);box-shadow:0 3px 10px rgba(0,0,0,.45)}',
    '.hbm-pin span{transform:rotate(45deg);color:#fff;font:700 12px/1 system-ui,sans-serif}',
    '.hbm-pin--foto{width:44px;height:44px;border-radius:12px;transform:none;overflow:hidden;background:#222}',
    '.hbm-pin--foto img{width:100%;height:100%;object-fit:cover;display:block}',
    '.hbm-pin--foto span{position:absolute;right:-6px;top:-6px;transform:none;min-width:18px;height:18px;padding:0 4px;border-radius:9px;background:var(--hb-primary,#3b6fd8);font-size:10px;line-height:18px;text-align:center}',
    '.hbm-pin--aktivni{outline:3px solid #ffb703;outline-offset:2px}',
    '.hbm-pin--vyber{background:#e63946}',
    '.hbm-pop{display:block;margin:0 0 10px;padding:0 0 10px;border-bottom:1px solid var(--hb-line,rgba(0,0,0,.1))}',
    '.hbm-pop:last-child{margin:0;padding:0;border:0}',
    '.hbm-pop img{display:block;max-width:240px;max-height:180px;margin:0 0 6px;border-radius:8px;object-fit:cover;cursor:zoom-in}',
    '.hbm-pop img.hbm-velka{max-width:min(520px,70vw);max-height:60vh;cursor:zoom-out}',
    '.hbm-pop strong{display:block;font-size:.86rem}',
    '.hbm-pop small{display:block;color:var(--hb-ink-3,#666)}',
    '.hbm-pop p{margin:4px 0;color:var(--hb-ink-2,#444)}',
    '.hbm-pop__akce{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}',
    '.hbm-pop__akce a,.hbm-pop__akce button{padding:4px 8px;border:1px solid var(--hb-line-strong,rgba(0,0,0,.16));border-radius:8px;background:transparent;color:var(--hb-link,var(--hb-primary,#3b6fd8));font:600 .72rem/1.2 inherit;text-decoration:none;cursor:pointer}',
    '.hbm-pop__akce .hbm-hlavni{border-color:var(--hb-primary,#3b6fd8);background:var(--hb-primary,#3b6fd8);color:#fff}',
    '.hbm__pas{flex:none;display:flex;gap:8px;padding:8px 10px;overflow-x:auto;scrollbar-width:thin;border-top:1px solid var(--hb-line,rgba(0,0,0,.1))}',
    '.hbm__pas:empty{display:none}',
    '.hbm-karta{flex:none;display:flex;flex-direction:column;width:112px;padding:0;border:1px solid var(--hb-line,rgba(0,0,0,.12));border-radius:10px;overflow:hidden;background:var(--hb-surface,#fff);color:inherit;font:inherit;text-align:left;cursor:pointer}',
    '.hbm-karta:hover,.hbm-karta:focus-visible,.hbm-karta--aktivni{border-color:var(--hb-primary,#3b6fd8);box-shadow:0 0 0 1px var(--hb-primary,#3b6fd8)}',
    '.hbm-karta i{flex:none;display:grid;place-items:center;height:64px;overflow:hidden;background:var(--hb-surface-2,#eef1f4);font-style:normal;font-size:22px}',
    '.hbm-karta i img{width:100%;height:100%;object-fit:cover}',
    '.hbm-karta b{display:block;padding:5px 7px 0;font-size:.72rem;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.hbm-karta small{display:block;padding:1px 7px 6px;font-size:.66rem;color:var(--hb-ink-3,#777);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.hbm__vyber{flex:none;display:flex;flex-direction:column;gap:6px;padding:8px 10px;border-bottom:1px solid var(--hb-line,rgba(0,0,0,.1));background:var(--hb-surface-2,rgba(0,0,0,.03));font-size:.78rem}',
    '.hbm__radek{display:flex;flex-wrap:wrap;align-items:center;gap:6px}',
    '.hbm__radek input[type=text],.hbm__radek input[type=search],.hbm__radek input[type=password]{flex:1;min-width:120px;height:30px;padding:0 10px;border:1px solid var(--hb-line-strong,rgba(0,0,0,.2));border-radius:8px;background:var(--hb-surface,#fff);color:inherit;font:inherit}',
    '.hbm__tl{height:30px;padding:0 10px;border:1px solid var(--hb-line-strong,rgba(0,0,0,.2));border-radius:8px;background:var(--hb-surface,#fff);color:inherit;font:600 .74rem/1 inherit;white-space:nowrap;cursor:pointer}',
    '.hbm__tl:disabled{opacity:.5;cursor:default}',
    '.hbm__tl--hlavni{border-color:var(--hb-primary,#3b6fd8);background:var(--hb-primary,#3b6fd8);color:#fff}',
    '.hbm__souradnice{font-variant-numeric:tabular-nums;color:var(--hb-ink-2,#444)}',
    '.hbm__vysledky{display:flex;flex-direction:column;gap:2px;max-height:130px;overflow-y:auto}',
    '.hbm__vysledky button{padding:5px 8px;border:0;border-radius:6px;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}',
    '.hbm__vysledky button:hover,.hbm__vysledky button:focus-visible{background:var(--hb-surface,#fff)}',
    '.hbm__pozn{margin:0;color:var(--hb-ink-3,#666);font-size:.72rem;line-height:1.4}',
    '.hbm__nast{flex:1;min-height:0;overflow-y:auto;padding:10px 12px 14px;font-size:.8rem}',
    '.hbm__nast h3{margin:12px 0 6px;font-size:.76rem;text-transform:uppercase;letter-spacing:.06em;color:var(--hb-ink-3,#666)}',
    '.hbm__nast label{display:flex;align-items:center;gap:8px;padding:4px 0}',
    '.hbm__nast p{margin:4px 0;color:var(--hb-ink-3,#666);line-height:1.45}',
    '.hbm-cip{display:inline-grid;place-items:center;height:20px;min-width:22px;margin:0 2px 0 4px;padding:0 4px;vertical-align:1px;border:1px solid var(--hb-line-strong,rgba(0,0,0,.18));border-radius:6px;background:var(--hb-surface,#fff);color:inherit;font:12px/1 system-ui,sans-serif;cursor:pointer}',
    '.hbm-cip:hover,.hbm-cip:focus-visible{border-color:var(--hb-primary,#3b6fd8);background:var(--hb-primary,#3b6fd8);color:#fff}',
    '.hbm-ed{position:fixed;z-index:1450;height:28px;padding:0 10px;border:1px solid var(--hb-primary,#3b6fd8);border-radius:999px;background:var(--hb-surface,#fff);color:var(--hb-primary,#3b6fd8);font:600 .74rem/1 var(--hb-font-ui,system-ui,sans-serif);box-shadow:0 6px 18px -8px rgba(0,0,0,.4);cursor:pointer}',
    '.hbm-ed[hidden]{display:none}',
    '.hbm-ed:hover{background:var(--hb-primary,#3b6fd8);color:#fff}',
    '.hbm-toast{position:fixed;left:50%;bottom:24px;z-index:1600;display:flex;flex-wrap:wrap;align-items:center;gap:8px;max-width:min(560px,calc(100vw - 24px));padding:10px 14px;transform:translateX(-50%);border-radius:14px;background:var(--hb-ink,#1b1d22);color:var(--hb-surface,#fff);font:500 .8rem/1.4 var(--hb-font-ui,system-ui,sans-serif);box-shadow:0 16px 40px -16px rgba(0,0,0,.6)}',
    '.hbm-toast[hidden]{display:none}',
    '.hbm-toast span{flex:1 1 220px}',
    '.hbm-toast__b{height:28px;padding:0 10px;border:1px solid currentColor;border-radius:8px;background:transparent;color:inherit;font:600 .74rem/1 inherit;cursor:pointer}',
    '.hbm-toast__b--hlavni{border-color:var(--hb-primary,#3b6fd8);background:var(--hb-primary,#3b6fd8);color:#fff}',
    'article.post.hbm-zablesk{outline:3px solid var(--hb-primary,#3b6fd8);outline-offset:4px;border-radius:12px;transition:outline-color 1.2s}',
    '@media (max-width:600px){.hbm{left:6px!important;right:6px!important;top:auto!important;bottom:6px!important;width:auto!important;height:78vh!important;resize:none}.hbm-btn{right:10px;bottom:62px}}',
    '@media print{.hbm,.hbm-btn,.hbm-cip,.hbm-ed,.hbm-toast{display:none!important}}'
  ].join('\n');

  function pridejStyl() {
    if (document.getElementById('hbm-styl')) return;
    var s = el('style'); s.id = 'hbm-styl'; s.textContent = LEAFLET_CSS + '\n' + CSS;
    (document.head || html).appendChild(s);
  }

  /* ======================================================================
     OKNO S MAPOU
     ====================================================================== */
  var okno, mapaEl, pas, vyberPanel, nastPanel, nastroje, tlacitko, bVyber, bNast, bPin, pocetEl, hlaskaEl;
  var mapa = null, zakladni = null, prekryvy = {}, vrstvaZnacek = null, znackyPodleId = {};
  var cekaFokus = null, aktivniId = null;

  function postavOkno() {
    okno = el('section', 'hbm');
    okno.setAttribute('role', 'dialog');
    okno.setAttribute('aria-label', 'Mapa – místa z diskusí');
    okno.hidden = true;

    var lista = el('div', 'hbm__lista');
    var tit = el('div', 'hbm__titul', '🗺 Mapa');
    tit.appendChild(el('small', null, 'místa z diskusí'));
    bVyber = tlac('hbm__b hbm__b--text', '📍 Označit místo', 'Označit místo a vložit ho do příspěvku', function () { prepniVyber(); });
    bNast = tlac('hbm__b', '⚙', 'Vrstvy a nastavení', function () { prepniNastaveni(); });
    bPin = tlac('hbm__b', '📌', 'Připnout (mapa zůstane otevřená i po obnovení stránky)', function () {
      stav.pripnuto = !stav.pripnuto; ulozOkno(); bPin.setAttribute('aria-pressed', String(stav.pripnuto));
    });
    bPin.setAttribute('aria-pressed', String(!!stav.pripnuto));
    var bSbal = tlac('hbm__b', '▁', 'Sbalit do lišty', function () { okno.classList.toggle('hbm--sbalene'); if (!okno.classList.contains('hbm--sbalene') && mapa) mapa.invalidateSize(); });
    var bZav = tlac('hbm__b', '×', 'Zavřít (Shift+M)', function () { zavri(); });
    lista.append(tit, bVyber, bNast, bPin, bSbal, bZav);
    lista.addEventListener('dblclick', function (e) { if (!e.target.closest('button')) okno.classList.toggle('hbm--sbalene'); });

    nastroje = el('div', 'hbm__nastroje');
    var seg = el('div', 'hbm__seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Která místa ukázat');
    [['stranka', 'Tato stránka'], ['klub', 'Tento klub'], ['vse', 'Všechna viděná']].forEach(function (r) {
      var b = el('button', null, r[1]); b.type = 'button'; b.setAttribute('data-r', r[0]);
      b.title = r[0] === 'stranka' ? 'Místa z příspěvků, které máš teď na obrazovce'
        : r[0] === 'klub' ? 'Místa z tohoto klubu, která jsi kdy viděl/a (pamatuje si je jen tvůj prohlížeč)'
          : 'Všechna místa z veřejných klubů, která jsi kdy viděl/a';
      b.addEventListener('click', function () { stav.rozsah = r[0]; ulozOkno(); kresliZnacky(true); });
      seg.appendChild(b);
    });
    var sel = el('select'); sel.className = 'hbm__vrstva'; sel.title = 'Podkladová mapa';
    sel.addEventListener('change', function () { nast.vrstva = sel.value; ulozNast(); nastavVrstvy(); });
    pocetEl = el('span', 'hbm__pocet');
    nastroje.append(seg, sel, pocetEl);

    vyberPanel = el('div', 'hbm__vyber'); vyberPanel.hidden = true;
    mapaEl = el('div', 'hbm__mapa');
    hlaskaEl = el('div', 'hbm__hlaska'); hlaskaEl.hidden = true;
    mapaEl.appendChild(hlaskaEl);
    pas = el('div', 'hbm__pas');
    nastPanel = el('div', 'hbm__nast'); nastPanel.hidden = true;

    okno.append(lista, nastroje, vyberPanel, mapaEl, pas, nastPanel);
    document.body.appendChild(okno);
    tahani(okno, lista);
    if (window.ResizeObserver) {
      var t = null;
      new ResizeObserver(function () {
        if (okno.hidden || okno.classList.contains('hbm--sbalene')) return;
        if (mapa) mapa.invalidateSize();
        clearTimeout(t);
        t = setTimeout(function () {
          var r = okno.getBoundingClientRect();
          if (r.width > 100 && r.height > 100 && window.innerWidth > 600) { stav.w = Math.round(r.width); stav.h = Math.round(r.height); ulozOkno(); }
        }, 300);
      }).observe(okno);
    }
  }

  function pravyPruh() { var v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hb-pravy-pruh')); return isFinite(v) ? v : 0; }
  function umisti() {
    var w = Math.min(stav.w || 620, window.innerWidth - 16);
    var h = Math.min(stav.h || 560, window.innerHeight - 16);
    var pruh = pravyPruh();   // pruh nástrojů u pravé hrany – okno se otevírá vlevo od něj
    var x = stav.x == null ? window.innerWidth - w - 16 - pruh : stav.x;
    var y = stav.y == null ? Math.max(8, window.innerHeight - h - 120) : stav.y;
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
      html.classList.add('hbm-tah');
      try { lista.setPointerCapture(e.pointerId); } catch (err) { /* starší prohlížeč */ }
      function pohyb(ev) {
        o.style.left = Math.round(ev.clientX - dx) + 'px';
        o.style.top = Math.round(ev.clientY - dy) + 'px';
      }
      function konec() {
        lista.removeEventListener('pointermove', pohyb);
        lista.removeEventListener('pointerup', konec);
        lista.removeEventListener('pointercancel', konec);
        html.classList.remove('hbm-tah');
        var r2 = o.getBoundingClientRect();
        stav.x = Math.round(r2.left); stav.y = Math.round(r2.top);
        umisti(); ulozOkno();
      }
      lista.addEventListener('pointermove', pohyb);
      lista.addEventListener('pointerup', konec);
      lista.addEventListener('pointercancel', konec);
    });
  }

  function ulozOkno() { uloz('okno', stav); }
  function ulozNast() { uloz('nastaveni', nast); }

  function hlaska(text) {
    if (!hlaskaEl) return;
    hlaskaEl.textContent = text || '';
    hlaskaEl.hidden = !text;
  }

  /* ---------------------------- Leaflet -------------------------------- */
  // Dlaždice: obyčejně jako <img>. Kdyby je stránka (CSP) nepustila,
  // stáhne je správce skriptů a vloží jako data: obrázek.
  var dlazdiceGm = {};
  function vyrobVrstvu(v, jePrekryv) {
    var url = v.url.replace('{klic}', encodeURIComponent(nast.mapyKlic || ''));
    var Vrstva = Lf.TileLayer.extend({
      createTile: function (coords, done) {
        var img = document.createElement('img');
        img.alt = ''; img.setAttribute('role', 'presentation');
        if (!jePrekryv) img.className = 'hbm-zakl';
        var adresa = this.getTileUrl(coords);
        function prezGm() {
          gmx({
            method: 'GET', url: adresa, responseType: 'blob', anonymous: true, timeout: 20000,
            onload: function (r) {
              if (r.status < 200 || r.status >= 300 || !r.response) { done(new Error('HTTP ' + r.status), img); return; }
              var fr = new FileReader();
              fr.onload = function () { img.onload = function () { done(null, img); }; img.onerror = function () { done(new Error('obrázek'), img); }; img.src = fr.result; };
              fr.onerror = function () { done(new Error('čtení'), img); };
              fr.readAsDataURL(r.response);
            },
            onerror: function () { done(new Error('síť'), img); },
            ontimeout: function () { done(new Error('čas'), img); }
          });
        }
        if (dlazdiceGm[v.id] && gmx) { prezGm(); return img; }
        img.onload = function () { done(null, img); };
        img.onerror = function () {
          if (gmx && !img.__gm) { img.__gm = true; dlazdiceGm[v.id] = (dlazdiceGm[v.id] || 0) + 1; prezGm(); }
          else done(new Error('dlaždice'), img);
        };
        img.src = adresa;
        return img;
      }
    });
    return new Vrstva(url, {
      maxZoom: 20, maxNativeZoom: v.max, subdomains: v.sub || 'abc',
      attribution: v.attr, zIndex: jePrekryv ? 5 : 1, opacity: jePrekryv && v.id !== 'popisky' ? 0.85 : 1
    });
  }
  function nazevSouboru(jmeno) {
    var n = String(jmeno || '').replace(/\.[^.]+$/, '');
    return /^(img|dsc|dscn|pxl|dcim|photo|image|p\d|\d|whatsapp|signal|screenshot)/i.test(n) ? '' : n.replace(/[_-]+/g, ' ').slice(0, 80);
  }
  function vrstvaPodleId(id) {
    var v = VRSTVY.filter(function (x) { return x.id === id; })[0];
    if (!v || (v.mapy && !nast.mapyKlic)) v = VRSTVY[0];
    return v;
  }
  var logoMapy = null;
  function nastavVrstvy() {
    if (!mapa) return;
    var v = vrstvaPodleId(nast.vrstva);
    if (zakladni) mapa.removeLayer(zakladni);
    zakladni = vyrobVrstvu(v, false).addTo(mapa);
    mapaEl.classList.toggle('hbm--noc', !v.foto && (nast.noc === 'vzdy' || (nast.noc === 'auto' && tmave())));
    Object.keys(prekryvy).forEach(function (id) { mapa.removeLayer(prekryvy[id]); });
    prekryvy = {};
    PREKRYVY.forEach(function (p) {
      if (nast.prekryvy.indexOf(p.id) < 0 || (p.mapy && !nast.mapyKlic)) return;
      prekryvy[p.id] = vyrobVrstvu(p, true).addTo(mapa);
    });
    var mapyVidet = v.mapy || Object.keys(prekryvy).some(function (id) { return id === 'popisky'; });
    if (logoMapy) { logoMapy.remove(); logoMapy = null; }
    if (mapyVidet) {
      logoMapy = Lf.control({ position: 'bottomleft' });
      logoMapy.onAdd = function () {
        var a = el('a'); a.href = 'https://mapy.com/'; a.target = '_blank'; a.rel = 'noopener noreferrer';
        var i = el('img'); i.src = 'https://api.mapy.com/img/api/logo.svg'; i.alt = 'Mapy.com'; i.style.cssText = 'display:block;width:90px;height:auto';
        i.addEventListener('error', function () { a.textContent = 'Mapy.com'; });
        a.appendChild(i);
        return a;
      };
      logoMapy.addTo(mapa);
    }
    var sel = $('.hbm__vrstva', okno);
    if (sel) {
      sel.textContent = '';
      VRSTVY.forEach(function (x) {
        var o = el('option', null, x.nazev + (x.mapy && !nast.mapyKlic ? ' (potřebuje klíč v ⚙)' : '') + (x.jenCR ? ' · jen ČR' : ''));
        o.value = x.id; o.disabled = !!(x.mapy && !nast.mapyKlic); o.selected = x.id === v.id;
        sel.appendChild(o);
      });
    }
  }
  function postavMapu() {
    if (mapa || !Lf) return;
    var vnitrek = el('div');
    vnitrek.style.cssText = 'position:absolute;inset:0';
    mapaEl.appendChild(vnitrek);
    mapa = Lf.map(vnitrek, { zoomControl: true, worldCopyJump: true, attributionControl: true }).setView([49.8, 15.5], 7);
    mapa.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener noreferrer">Leaflet</a>');
    vrstvaZnacek = Lf.layerGroup().addTo(mapa);
    nastavVrstvy();
    mapa.on('click', function (e) { if (vyberAktivni) nastavVyber(e.latlng.lat, e.latlng.lng, true); });
  }

  /* ------------------------------ značky ------------------------------- */
  function vRozsahu() {
    var slug = slugKlubu();
    var seznam;
    if (stav.rozsah === 'stranka') seznam = naStrance.slice();
    else {
      var om = omezene();
      var ids = {};
      seznam = [];
      naStrance.forEach(function (m) { ids[m.id] = true; seznam.push(m); });
      Object.keys(sbirka).forEach(function (id) {
        var m = sbirka[id];
        if (ids[id] || om[m.klub]) return;
        if (stav.rozsah === 'klub' && m.klub !== slug) return;
        seznam.push(m);
      });
    }
    return seznam.sort(function (a, b) { return Date.parse(b.cas || 0) - Date.parse(a.cas || 0) || 0; });
  }
  function skupiny(seznam) {
    var g = {}, poradi = [];
    seznam.forEach(function (m) {
      var k = m.lat.toFixed(4) + ',' + m.lon.toFixed(4);
      if (!g[k]) { g[k] = []; poradi.push(k); }
      g[k].push(m);
    });
    return poradi.map(function (k) { return g[k]; });
  }
  function ikonaSkupiny(sk, aktivni) {
    var foto = sk.filter(function (m) { return m.foto; })[0];
    var d = el('div', 'hbm-pin' + (foto ? ' hbm-pin--foto' : '') + (aktivni ? ' hbm-pin--aktivni' : ''));
    if (foto) {
      var i = el('img'); i.alt = ''; i.loading = 'lazy'; i.referrerPolicy = 'no-referrer'; i.src = foto.foto;
      d.appendChild(i);
      if (sk.length > 1) d.appendChild(el('span', null, String(sk.length)));
    } else d.appendChild(el('span', null, sk.length > 1 ? String(sk.length) : '●'));
    return Lf.divIcon({ html: d, className: 'hbm-ikona', iconSize: foto ? [44, 44] : [30, 30], iconAnchor: foto ? [22, 22] : [15, 30], popupAnchor: foto ? [0, -20] : [0, -28] });
  }
  function obsahPopupu(sk) {
    var box = el('div');
    sk.forEach(function (m) {
      var p = el('div', 'hbm-pop');
      if (m.foto) {
        var i = el('img'); i.alt = m.nazev || ''; i.referrerPolicy = 'no-referrer'; i.src = m.foto;
        i.title = 'Klepni pro větší';
        i.addEventListener('click', function () { i.classList.toggle('hbm-velka'); });
        p.appendChild(i);
      }
      p.appendChild(el('strong', null, m.nazev || m.uryvek || souradniceText(m.lat, m.lon)));
      p.appendChild(el('small', null, [m.autor, m.klubNazev || m.klub, datum(m.cas)].filter(Boolean).join(' · ')));
      if (m.nazev && m.uryvek) p.appendChild(el('p', null, m.uryvek));
      var ak = el('div', 'hbm-pop__akce');
      if (m.post && m.klub) ak.appendChild(tlac('hbm-hlavni', '↩ K příspěvku', 'Přejít na příspěvek v Okounu', function () { naPrispevek(m); }));
      ak.appendChild(tlac('', '⧉ ' + souradniceText(m.lat, m.lon), 'Zkopírovat souřadnice', function () { kopiruj(souradniceText(m.lat, m.lon)); }));
      [['Mapy.com ↗', mapyOdkaz(m.lat, m.lon, m.z)], ['OSM ↗', osmOdkaz(m.lat, m.lon, m.z)]].forEach(function (x) {
        var a = el('a', null, x[0]); a.href = x[1]; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.title = 'Otevřít mimo Okoun v nové kartě';
        ak.appendChild(a);
      });
      p.appendChild(ak);
      box.appendChild(p);
    });
    return box;
  }

  function kresliZnacky(prizpusobit) {
    if (!okno) return;
    $$('.hbm__seg button', okno).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-r') === stav.rozsah)); });
    var seznam = vRozsahu();
    var duvod = stavStranky === 'omezeny' ? '🔒 Klub má omezený přístup – jeho místa mapa neukazuje.'
      : stavStranky === 'soukrome' ? 'Soukromé stránky mapa nečte.'
        : stavStranky === 'overuji' ? 'Ověřuji, jestli je klub veřejný…'
          : stavStranky === 'nevim' ? 'Nepodařilo se ověřit, že je klub veřejný, místa z něj neukazuji (zkus F5).' : '';
    pocetEl.textContent = seznam.length ? seznam.length + ' ' + (seznam.length === 1 ? 'místo' : seznam.length < 5 ? 'místa' : 'míst') : '';
    if (!vyberAktivni) hlaska(duvod || (!seznam.length ? (stav.rozsah === 'stranka' ? 'Na této stránce nikdo nic na mapě neoznačil. Zkus „Všechna viděná“ nebo 📍 Označit místo.' : 'Zatím žádná místa. Přibývají, jak čteš kluby.') : ''));
    kresliPas(seznam);
    if (!mapa) return;
    vrstvaZnacek.clearLayers();
    znackyPodleId = {};
    var meze = [];
    skupiny(seznam).forEach(function (sk) {
      var aktivni = sk.some(function (m) { return m.id === aktivniId; });
      var mk = Lf.marker([sk[0].lat, sk[0].lon], { icon: ikonaSkupiny(sk, aktivni), title: sk.map(function (m) { return m.nazev || m.autor; }).join(', '), riseOnHover: true });
      mk.bindPopup(function () { return obsahPopupu(sk); }, { maxWidth: 560, minWidth: 200, autoPanPadding: [20, 20] });
      mk.addTo(vrstvaZnacek);
      sk.forEach(function (m) { znackyPodleId[m.id] = mk; });
      meze.push([sk[0].lat, sk[0].lon]);
    });
    if (cekaFokus) { var f = cekaFokus; cekaFokus = null; letNa(f); return; }
    if (prizpusobit && meze.length) {
      if (meze.length === 1) mapa.setView(meze[0], Math.max(mapa.getZoom(), 14));
      else mapa.fitBounds(meze, { padding: [40, 40], maxZoom: 15 });
    }
  }
  function kresliPas(seznam) {
    pas.textContent = '';
    if (!stav.pas) return;
    seznam.slice(0, 200).forEach(function (m) {
      var k = el('button', 'hbm-karta' + (m.id === aktivniId ? ' hbm-karta--aktivni' : ''));
      k.type = 'button';
      var i = el('i');
      if (m.foto) { var img = el('img'); img.alt = ''; img.loading = 'lazy'; img.referrerPolicy = 'no-referrer'; img.src = m.foto; i.appendChild(img); }
      else i.textContent = '📍';
      k.append(i, el('b', null, m.nazev || m.uryvek || souradniceText(m.lat, m.lon)), el('small', null, [m.autor, datum(m.cas)].filter(Boolean).join(' · ')));
      k.title = (m.nazev || '') + (m.klubNazev ? ' · ' + m.klubNazev : '');
      k.addEventListener('click', function () { letNa(m); });
      pas.appendChild(k);
    });
  }
  function letNa(m) {
    aktivniId = m.id;
    $$('.hbm-karta', pas).forEach(function (k, i) { k.classList.remove('hbm-karta--aktivni'); });
    if (!mapa) return;
    var mk = znackyPodleId[m.id];
    mapa.flyTo([m.lat, m.lon], Math.max(m.z || 16, Math.min(mapa.getZoom(), 18)), { duration: 0.6 });
    if (mk) setTimeout(function () { mk.openPopup(); }, 650);
  }

  /* -------------------------- akce s místy ----------------------------- */
  function ukazMisto(m) {
    if (!okno || okno.hidden) otevri();
    if (m.id && !naStrance.some(function (x) { return x.id === m.id; }) && !sbirka[m.id]) {
      naStrance.push(m);                     // dočasné (např. rozbalený odkaz)
    }
    if (stav.rozsah !== 'stranka' && m.klub && m.klub !== slugKlubu()) { stav.rozsah = 'vse'; ulozOkno(); }
    cekaFokus = m;
    kresliZnacky(false);
  }
  function otevriKratky(href, cipEl) {
    var k = kratke[href];
    if (k && k.lat != null) { ukazMisto({ id: 'k:' + href, lat: k.lat, lon: k.lon, nazev: '', sluzba: 'odkaz' }); return; }
    if (cipEl) { cipEl.textContent = '…'; cipEl.disabled = true; }
    rozbalOdkaz(href).then(function (p) {
      kratke[href] = { lat: zaokr(p.lat), lon: zaokr(p.lon) };
      uloz('kratke', kratke);
      var a = cipEl && cipEl.closest('article.post');
      var telo = a && teloPrispevku(a);
      if (telo) telo.removeAttribute('data-hbm');
      skenuj();
      var nove = naStrance.filter(function (m) { return Math.abs(m.lat - zaokr(p.lat)) < 1e-6 && Math.abs(m.lon - zaokr(p.lon)) < 1e-6; })[0];
      ukazMisto(nove || { id: 'k:' + href, lat: p.lat, lon: p.lon, z: p.z, nazev: '', sluzba: p.sluzba });
    }, function (e) {
      if (cipEl) { cipEl.textContent = '🗺?'; cipEl.disabled = false; }
      oznam('Zkrácený odkaz se nepodařilo rozbalit (' + e.message + ').', [{ text: 'Otevřít odkaz ↗', fn: function () { window.open(href, '_blank', 'noopener,noreferrer'); } }]);
    });
  }
  function naPrispevek(m) {
    var cil = document.getElementById('p' + m.post) || $('article.post[data-post-id="' + m.post + '"]');
    if (cil && m.klub === slugKlubu()) {
      cil.scrollIntoView({ behavior: 'smooth', block: 'center' });
      cil.classList.add('hbm-zablesk');
      setTimeout(function () { cil.classList.remove('hbm-zablesk'); }, 2200);
      return;
    }
    // odkaz uvnitř Okouna – SvelteKit ho otevře bez opuštění aplikace
    var a = el('a'); a.href = '/boards/' + encodeURIComponent(m.klub) + '/c/' + encodeURIComponent(m.post) + '#p' + encodeURIComponent(m.post);
    a.style.display = 'none';
    document.body.appendChild(a); a.click(); a.remove();
  }
  function kopiruj(text, hl) {
    function ok() { oznam(hl || 'Zkopírováno: ' + text); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, function () { oznam('Kopírování se nepovedlo – označ text ručně: ' + text); });
    else oznam('Kopírování se nepovedlo – označ text ručně: ' + text);
  }

  /* ======================================================================
     OZNAČIT MÍSTO (výběr a vložení do příspěvku)
     ====================================================================== */
  var vyberAktivni = false, vyber = null, vyberZnacka = null, vyberEditor = null;
  var uiNazev, uiHledat, uiVysledky, uiSour, uiVlozit, uiKopir, uiStav;

  function postavVyber() {
    var p = vyberPanel;
    p.textContent = '';
    var r1 = el('div', 'hbm__radek');
    uiHledat = el('input'); uiHledat.type = 'search'; uiHledat.placeholder = 'Najít místo (Enter) – např. Karlův most, Sněžka…';
    uiHledat.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); hledej(uiHledat.value); } });
    r1.append(uiHledat,
      tlac('hbm__tl', '🔍', 'Hledat (OpenStreetMap Nominatim)', function () { hledej(uiHledat.value); }),
      tlac('hbm__tl', '⌖ Moje poloha', 'Zjistit, kde teď jsem – jen na tvé klepnutí, jen pro tento výběr; nic se neodesílá', mojePoloha),
      tlacFotka());
    uiVysledky = el('div', 'hbm__vysledky');
    var r2 = el('div', 'hbm__radek');
    uiNazev = el('input'); uiNazev.type = 'text'; uiNazev.placeholder = 'Název místa (uvidí ostatní)'; uiNazev.maxLength = 80;
    uiNazev.addEventListener('input', function () { if (vyber) vyber.nazev = uiNazev.value; });
    uiSour = el('span', 'hbm__souradnice', 'Klepni do mapy…');
    r2.append(uiNazev, tlac('hbm__tl', '🏷', 'Zjistit název místa podle polohy (OpenStreetMap)', zjistiNazev), uiSour);
    var r3 = el('div', 'hbm__radek');
    uiVlozit = tlac('hbm__tl hbm__tl--hlavni', '✎ Vložit do příspěvku', 'Vloží značku 📍 do editoru Okouna. Neodešle – to uděláš sám.', vlozVyber);
    uiKopir = tlac('hbm__tl', '⧉ Kopírovat', 'Zkopírovat značku do schránky', function () { if (vyber) kopiruj(znacka(vyber).text, 'Značka je ve schránce.'); });
    r3.append(uiVlozit, uiKopir, tlac('hbm__tl', 'Zrušit', 'Zrušit označování (Esc)', function () { prepniVyber(false); }));
    uiStav = el('p', 'hbm__pozn', 'Klepni do mapy, kde místo je (značku jde potom posunout tažením). Do příspěvku se vloží obyčejný odkaz na OpenStreetMap – uvidí ho i lidé bez doplňku. Poloha se nikam neposílá, dokud příspěvek sám neodešleš.');
    p.append(r1, uiVysledky, r2, r3, uiStav);
    aktualizujVyber();
  }
  function tlacFotka() {
    var lbl = el('label', 'hbm__tl');
    lbl.style.display = 'inline-flex'; lbl.style.alignItems = 'center';
    lbl.title = 'Vzít polohu z fotky ve tvém počítači (EXIF). Soubor se nikam neposílá, čte se jen tady.';
    lbl.textContent = '📷 Z fotky';
    var f = el('input'); f.type = 'file'; f.accept = 'image/jpeg,image/heic,image/heif,image/webp,image/png,image/tiff'; f.hidden = true;
    f.setAttribute('data-hbm', '1');
    f.addEventListener('change', function () {
      var soubor = f.files && f.files[0];
      f.value = '';
      if (!soubor) return;
      polohaZFotky(soubor).then(function (g) {
        if (!g) { uiStav.textContent = 'Fotka „' + soubor.name + '“ polohu (GPS) nemá. Klepni do mapy ručně.'; return; }
        nastavVyber(g.lat, g.lon, true, nazevSouboru(soubor.name));
        uiStav.textContent = 'Poloha z fotky „' + soubor.name + '“. Zkontroluj, jestli opravdu chceš ukázat právě tohle místo.';
      });
    });
    lbl.appendChild(f);
    return lbl;
  }
  function prepniVyber(zap) {
    var ukaz = zap == null ? !vyberAktivni : zap;
    if (ukaz && (!okno || okno.hidden)) otevri();
    vyberAktivni = ukaz;
    if (ukaz && !vyberPanel.firstChild) postavVyber();
    vyberPanel.hidden = !ukaz;
    bVyber.setAttribute('aria-pressed', String(ukaz));
    if (mapa) mapa.getContainer().style.cursor = ukaz ? 'crosshair' : '';
    if (!ukaz) {
      if (vyberZnacka && mapa) mapa.removeLayer(vyberZnacka);
      vyberZnacka = null; vyber = null;
      kresliZnacky(false);
    } else {
      if (nastPanel && !nastPanel.hidden) prepniNastaveni(false);
      if (mapa) mapa.closePopup();
      hlaska('📍 Klepni do mapy, kde místo je.');
      setTimeout(function () { if (uiHledat) uiHledat.focus(); }, 50);
    }
    if (mapa) mapa.invalidateSize();
    aktualizujVyber();
  }
  function nastavVyber(lat, lon, priblizit, nazev) {
    if (!platne(lat, lon) || !mapa) return;
    vyber = { lat: zaokr(lat), lon: zaokr(lon), nazev: nazev != null ? nazev : (uiNazev && uiNazev.value) || '' };
    if (nazev != null && uiNazev) uiNazev.value = nazev;
    if (!vyberZnacka) {
      var d = el('div', 'hbm-pin hbm-pin--vyber'); d.appendChild(el('span', null, '📍'));
      vyberZnacka = Lf.marker([lat, lon], { draggable: true, autoPan: true, zIndexOffset: 1000,
        icon: Lf.divIcon({ html: d, className: 'hbm-ikona', iconSize: [30, 30], iconAnchor: [15, 30] }) }).addTo(mapa);
      vyberZnacka.on('dragend', function () { var ll = vyberZnacka.getLatLng(); vyber.lat = zaokr(ll.lat); vyber.lon = zaokr(ll.lng); aktualizujVyber(); });
    } else vyberZnacka.setLatLng([lat, lon]);
    if (priblizit) mapa.setView([lat, lon], Math.max(mapa.getZoom(), 16));
    hlaska('');
    aktualizujVyber();
  }
  function aktualizujVyber() {
    if (!uiSour) return;
    uiSour.textContent = vyber ? souradniceText(vyber.lat, vyber.lon) : 'Klepni do mapy…';
    uiVlozit.disabled = !vyber; uiKopir.disabled = !vyber;
  }
  function hledej(dotaz) {
    dotaz = String(dotaz || '').trim();
    if (!dotaz) return;
    var sour = zTextu(dotaz)[0] || zOdkazu(dotaz);
    if (sour && !sour.kratky) { nastavVyber(sour.lat, sour.lon, true); return; }
    uiVysledky.textContent = '';
    uiVysledky.appendChild(el('span', 'hbm__pozn', 'Hledám…'));
    var stred = mapa ? mapa.getCenter() : null;
    stahniJson('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=cs&q=' + encodeURIComponent(dotaz) +
      (stred ? '&viewbox=' + [stred.lng - 3, stred.lat + 2, stred.lng + 3, stred.lat - 2].map(function (x) { return x.toFixed(3); }).join(',') : ''))
      .then(function (r) {
        uiVysledky.textContent = '';
        if (!r || !r.length) { uiVysledky.appendChild(el('span', 'hbm__pozn', 'Nic jsem nenašel. Zkus jinak, nebo klepni do mapy.')); return; }
        r.forEach(function (x) {
          var b = el('button', null, x.display_name); b.type = 'button';
          b.addEventListener('click', function () {
            nastavVyber(+x.lat, +x.lon, true, (x.name || String(x.display_name).split(',')[0]).slice(0, 80));
            uiVysledky.textContent = '';
          });
          uiVysledky.appendChild(b);
        });
      }, function (e) { uiVysledky.textContent = ''; uiVysledky.appendChild(el('span', 'hbm__pozn', 'Hledání nejde (' + e.message + ').')); });
  }
  function zjistiNazev() {
    if (!vyber) return;
    uiStav.textContent = 'Zjišťuji název…';
    stahniJson('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&accept-language=cs&lat=' + vyber.lat + '&lon=' + vyber.lon)
      .then(function (r) {
        var a = (r && r.address) || {};
        var n = (r && r.name) || [a.road, a.house_number].filter(Boolean).join(' ') || '';
        var obec = a.village || a.town || a.city || a.municipality || '';
        var t = [n, obec].filter(Boolean).join(', ') || (r && r.display_name ? String(r.display_name).split(',').slice(0, 2).join(',') : '');
        if (t) { uiNazev.value = t.slice(0, 80); vyber.nazev = uiNazev.value; }
        uiStav.textContent = t ? 'Název podle OpenStreetMap – uprav ho, jak chceš.' : 'Název jsem nezjistil, napiš ho sám.';
      }, function (e) { uiStav.textContent = 'Název nejde zjistit (' + e.message + ').'; });
  }
  function mojePoloha() {
    if (!navigator.geolocation) { uiStav.textContent = 'Prohlížeč polohu nezná.'; return; }
    uiStav.textContent = 'Prohlížeč se teď zeptá, jestli smí zjistit tvou polohu. Použije se jen pro tento výběr.';
    navigator.geolocation.getCurrentPosition(function (p) {
      nastavVyber(p.coords.latitude, p.coords.longitude, true);
      uiStav.textContent = 'Tvoje poloha (přesnost asi ' + Math.round(p.coords.accuracy) + ' m). Do příspěvku jde, jen když klepneš na Vložit.';
    }, function (e) { uiStav.textContent = 'Polohu se nepodařilo zjistit (' + (e.message || 'odmítnuto') + ').'; }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  }

  function znacka(v) {
    var nazev = (v.nazev || '').replace(/[\[\]\n\r]/g, ' ').trim() || souradniceText(v.lat, v.lon);
    var url = osmOdkaz(v.lat, v.lon, 17);
    function h(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
    return {
      md: '[📍 ' + nazev + '](' + url + ')',
      html: '<a href="' + h(url) + '">📍 ' + h(nazev) + '</a>',
      text: '📍 ' + nazev + ' – ' + url
    };
  }

  // editor Okouna (stejné hledání jako kapybara+ a AI agent)
  var posledniEditor = null;
  function jeEditor(x) {
    return x && x.nodeType === 1 && (x.matches('textarea') || x.isContentEditable) &&
      !x.closest('.hbm, .hbs, .hbx-ai, .hbx-koncept, .hbx-opu, .hbx-opu-pruh, .hbx-paleta, .hbx-sit, .hbx-akv') &&
      !x.closest('form[role="search"], .search, header');
  }
  function editorOkouna() {
    if (posledniEditor && posledniEditor.isConnected && posledniEditor.getClientRects().length) return posledniEditor;
    var k = $$('textarea, [contenteditable="true"]').filter(function (x) { return jeEditor(x) && x.getClientRects().length > 0; });
    return k[k.length - 1] || null;
  }
  function rezimEditoru(ed) {
    if (!ed.matches('textarea')) return 'bohaty';
    var blok = ed.closest('.hbx-ed-blok') || (ed.parentElement && ed.parentElement.parentElement) || ed;
    var popis = ((blok && blok.textContent) || '') + ' ' + (ed.getAttribute('aria-label') || '') + ' ' + (ed.getAttribute('placeholder') || '');
    if (/html/i.test(popis)) return 'html';
    if (/markdown|\bmd\b/i.test(popis)) return 'md';
    return 'md';                                     // Okoun příspěvky ukládá jako Markdown
  }
  function vlozDoEditoru(ed, z) {
    var rez = rezimEditoru(ed);
    ed.focus();
    if (rez === 'bohaty') {
      if (!document.execCommand('insertHTML', false, z.html + '&nbsp;')) document.execCommand('insertText', false, z.text + ' ');
      return;
    }
    var kus = rez === 'html' ? z.html : z.md;
    var start = ed.selectionStart != null ? ed.selectionStart : ed.value.length;
    var konec = ed.selectionEnd != null ? ed.selectionEnd : ed.value.length;
    var pred = ed.value.slice(0, start), po = ed.value.slice(konec);
    var mezera = pred && !/\s$/.test(pred) ? ' ' : '';
    var nova = pred + mezera + kus + (po && !/^\s/.test(po) ? ' ' : '') + po;
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(ed, nova);
    var poz = (pred + mezera + kus).length;
    try { ed.setSelectionRange(poz, poz); } catch (e) { /* nic */ }
    ed.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function vlozVyber() {
    if (!vyber) return;
    var z = znacka(vyber);
    var ed = vyberEditor && vyberEditor.isConnected ? vyberEditor : editorOkouna();
    if (ed) { vlozDoEditoru(ed, z); hotovo(); return; }
    var sp = $('.entry-prispet, .entry-placeholder');
    if (!sp) { kopiruj(z.text, 'Editor jsem nenašel – značka je ve schránce (Ctrl+V do příspěvku).'); return; }
    sp.click();
    var pokus = 0;
    (function cekej() {
      var e2 = editorOkouna();
      if (e2) { vlozDoEditoru(e2, z); hotovo(); return; }
      if (++pokus < 30) setTimeout(cekej, 150);
      else kopiruj(z.text, 'Editor se neotevřel – značka je ve schránce (Ctrl+V).');
    })();
    function hotovo() {
      oznam('📍 Místo je v příspěvku. Zkontroluj ho a odešli sám.');
      prepniVyber(false);
    }
  }

  // Tlačítko 📍 u rozepsaného příspěvku
  var edTl = null, edCil = null, edSkryt = null;
  function postavEdTl() {
    edTl = el('button', 'hbm-ed', '📍 Místo');
    edTl.type = 'button'; edTl.hidden = true;
    edTl.title = 'Označit místo na mapě a vložit ho do příspěvku (Shift+M otevře mapu)';
    edTl.addEventListener('pointerdown', function (e) { e.preventDefault(); });   // editor neztratí kurzor
    edTl.addEventListener('click', function () { vyberEditor = edCil; prepniVyber(true); });
    document.body.appendChild(edTl);
  }
  function umistiEdTl() {
    if (!edTl || !edCil || !edCil.isConnected) { if (edTl) edTl.hidden = true; return; }
    var r = edCil.getBoundingClientRect();
    if (r.width < 120 || r.bottom < 0 || r.top > window.innerHeight) { edTl.hidden = true; return; }
    edTl.hidden = false;
    edTl.style.left = Math.round(Math.min(r.right - edTl.offsetWidth - 6, window.innerWidth - edTl.offsetWidth - 6)) + 'px';
    edTl.style.top = Math.round(Math.min(Math.max(r.bottom - 34, r.top + 4), window.innerHeight - 34)) + 'px';
  }
  document.addEventListener('focusin', function (e) {
    var t = e.target;
    if (!jeEditor(t)) return;
    posledniEditor = t;
    if (!nast.tlacitko && !nast.cipy) return;
    clearTimeout(edSkryt);
    edCil = t;
    if (!edTl) postavEdTl();
    umistiEdTl();
  }, true);
  document.addEventListener('focusout', function (e) {
    if (e.target !== edCil) return;
    clearTimeout(edSkryt);
    edSkryt = setTimeout(function () { if (edTl && document.activeElement !== edCil) edTl.hidden = true; }, 250);
  }, true);
  window.addEventListener('scroll', function () { if (edTl && !edTl.hidden) umistiEdTl(); }, true);

  /* ------------------------ poloha z vlastní fotky --------------------- */
  // Čte EXIF jen ze souboru, který si sám vybereš. Nic se nikam neposílá.
  function polohaZFotky(soubor) {
    return new Promise(function (ok) {
      var fr = new FileReader();
      fr.onload = function () { try { ok(exifGps(fr.result)); } catch (e) { ok(null); } };
      fr.onerror = function () { ok(null); };
      fr.readAsArrayBuffer(soubor.slice(0, 512 * 1024));
    });
  }
  function exifGps(buf) {
    var dv = new DataView(buf), tiff = -1, i;
    if (dv.byteLength > 4 && dv.getUint16(0) === 0xFFD8) {
      var o = 2;
      while (o + 4 < dv.byteLength) {
        var mk = dv.getUint16(o), d = dv.getUint16(o + 2);
        if (mk === 0xFFE1 && dv.getUint32(o + 4) === 0x45786966) { tiff = o + 10; break; }
        if ((mk & 0xFF00) !== 0xFF00 || mk === 0xFFDA) break;
        o += 2 + d;
      }
    }
    if (tiff < 0) {
      for (i = 0; i + 8 < dv.byteLength; i++) {
        var a = dv.getUint32(i);
        if ((a === 0x49492A00 || a === 0x4D4D002A) && (i < 16 || dv.getUint32(i - 6) === 0x45786966 || dv.getUint16(i - 2) === 0)) { tiff = i; break; }
      }
    }
    if (tiff < 0) return null;
    var le = dv.getUint16(tiff) === 0x4949;
    function u16(x) { return dv.getUint16(x, le); }
    function u32(x) { return dv.getUint32(x, le); }
    function ifd(start) {
      var n = u16(start), z = {};
      for (var k = 0; k < n; k++) {
        var e = start + 2 + k * 12;
        z[u16(e)] = { typ: u16(e + 2), pocet: u32(e + 4), hodnota: e + 8 };
      }
      return z;
    }
    var ifd0 = ifd(tiff + u32(tiff + 4));
    if (!ifd0[0x8825]) return null;
    var gps = ifd(tiff + u32(ifd0[0x8825].hodnota));
    function ref(t) { return t ? String.fromCharCode(dv.getUint8(t.hodnota)) : ''; }
    function stupne(t) {
      if (!t || t.typ !== 5 || t.pocet < 3) return null;
      var p = tiff + u32(t.hodnota), v = [];
      for (var k = 0; k < 3; k++) { var den = u32(p + k * 8 + 4); v.push(den ? u32(p + k * 8) / den : 0); }
      return v[0] + v[1] / 60 + v[2] / 3600;
    }
    var lat = stupne(gps[2]), lon = stupne(gps[4]);
    if (lat == null || lon == null) return null;
    if (ref(gps[1]) === 'S') lat = -lat;
    if (ref(gps[3]) === 'W') lon = -lon;
    return platne(lat, lon) ? { lat: lat, lon: lon } : null;
  }
  // Nahráváš do Okouna fotku s polohou? Nabídneme (jen nabídneme) značku.
  document.addEventListener('change', function (e) {
    var f = e.target;
    if (!nast.exif || !f || f.tagName !== 'INPUT' || f.type !== 'file' || f.getAttribute('data-hbm') || f.closest('.hbm')) return;
    if (!slugKlubu() || soukromaStranka()) return;
    var soubory = Array.prototype.slice.call(f.files || []).filter(function (s) { return /^image\//.test(s.type) || /\.(jpe?g|heic|heif|webp|tiff?)$/i.test(s.name); });
    if (!soubory.length) return;
    var s = soubory[0];
    var ed = editorOkouna();
    polohaZFotky(s).then(function (g) {
      if (!g) return;
      oznam('Fotka „' + s.name + '“ má v sobě polohu, kde vznikla. Chceš místo ukázat ostatním na mapě? (Jinak se nic nestane.)', [
        { text: '📍 Ukázat místo', hlavni: true, fn: function () { vyberEditor = ed; prepniVyber(true); nastavVyber(g.lat, g.lon, true, nazevSouboru(s.name)); } },
        { text: 'Ne', fn: function () { /* nic */ } }
      ]);
    });
  }, true);

  /* ======================================================================
     NASTAVENÍ
     ====================================================================== */
  function prepniNastaveni(zap) {
    var ukaz = zap == null ? nastPanel.hidden : zap;
    nastPanel.hidden = !ukaz;
    mapaEl.hidden = ukaz; pas.hidden = ukaz; nastroje.hidden = ukaz;
    if (ukaz && vyberAktivni) prepniVyber(false);
    bNast.setAttribute('aria-pressed', String(ukaz));
    if (ukaz) kresliNastaveni();
    else { if (mapa) mapa.invalidateSize(); nastavVrstvy(); kresliZnacky(false); }
  }
  function kresliNastaveni() {
    var n = nastPanel;
    n.textContent = '';
    n.appendChild(el('h3', null, 'Podkladová mapa'));
    var sel = el('select');
    VRSTVY.forEach(function (x) {
      var o = el('option', null, x.nazev + (x.jenCR ? ' · jen ČR' : '') + (x.mapy && !nast.mapyKlic ? ' (potřebuje klíč)' : ''));
      o.value = x.id; o.disabled = !!(x.mapy && !nast.mapyKlic); o.selected = x.id === nast.vrstva;
      sel.appendChild(o);
    });
    sel.addEventListener('change', function () { nast.vrstva = sel.value; ulozNast(); });
    n.appendChild(sel);
    n.appendChild(el('h3', null, 'Přidat přes mapu'));
    PREKRYVY.forEach(function (p) {
      var l = el('label');
      var cb = el('input'); cb.type = 'checkbox'; cb.checked = nast.prekryvy.indexOf(p.id) >= 0; cb.disabled = !!(p.mapy && !nast.mapyKlic);
      cb.addEventListener('change', function () {
        nast.prekryvy = nast.prekryvy.filter(function (x) { return x !== p.id; });
        if (cb.checked) nast.prekryvy.push(p.id);
        ulozNast();
      });
      l.append(cb, el('span', null, p.nazev + (p.mapy && !nast.mapyKlic ? ' (potřebuje klíč)' : '')));
      n.appendChild(l);
    });
    n.appendChild(el('h3', null, 'Noční mapa'));
    [['auto', 'Podle tématu Okouna (tmavé téma = tmavá mapa)'], ['vzdy', 'Vždy tmavá'], ['nikdy', 'Nikdy']].forEach(function (x) {
      var l = el('label'); var r = el('input'); r.type = 'radio'; r.name = 'hbm-noc'; r.checked = nast.noc === x[0];
      r.addEventListener('change', function () { nast.noc = x[0]; ulozNast(); });
      l.append(r, el('span', null, x[1])); n.appendChild(l);
    });
    n.appendChild(el('p', null, 'Letecké snímky se nikdy neztmavují.'));

    n.appendChild(el('h3', null, 'Mapy.com (volitelné)'));
    var r = el('div', 'hbm__radek');
    var k = el('input'); k.type = 'password'; k.placeholder = 'API klíč z developer.mapy.com'; k.value = nast.mapyKlic || ''; k.autocomplete = 'off';
    k.addEventListener('change', function () { nast.mapyKlic = k.value.trim(); ulozNast(); kresliNastaveni(); });
    r.appendChild(k);
    n.appendChild(r);
    n.appendChild(el('p', null, 'Turistická, zimní a letecká mapa od Seznamu. Klíč je zdarma po registraci na developer.mapy.com (projekt → API klíč). Ukládá se jen v tomto prohlížeči.'));

    n.appendChild(el('h3', null, 'Chování'));
    function prepinac(klic, text) {
      var l = el('label'); var cb = el('input'); cb.type = 'checkbox'; cb.checked = !!nast[klic];
      cb.addEventListener('change', function () { nast[klic] = cb.checked; ulozNast(); if (klic === 'cipy') { $$('[data-hbm]').forEach(function (t) { if (t.tagName !== 'INPUT') t.removeAttribute('data-hbm'); }); skenuj(); } prekresli(); });
      l.append(cb, el('span', null, text)); n.appendChild(l);
    }
    prepinac('odkazy', 'Odkazy na mapy v příspěvcích otevírat tady v Okounovi (Ctrl/prostřední tlačítko = mimo Okoun)');
    prepinac('cipy', 'Za místa v příspěvcích přidat 🗺 a k editoru tlačítko 📍 Místo');
    prepinac('exif', 'Když nahraješ fotku s polohou, nabídnout „ukázat místo“ (jen nabídka)');
    prepinac('pamatovat', 'Pamatovat si místa z přečtených veřejných klubů (pro „Tento klub“ a „Všechna viděná“)');
    prepinac('tlacitko', 'Tlačítko 🗺 vpravo dole (bez něj Shift+M)');
    var rad = el('div', 'hbm__radek');
    rad.style.marginTop = '8px';
    rad.appendChild(tlac('hbm__tl', '🗑 Zapomenout zapamatovaná místa (' + Object.keys(sbirka).length + ')', null, function () {
      sbirka = {}; uloz('sbirka', sbirka); kratke = {}; uloz('kratke', kratke); kresliNastaveni();
    }));
    rad.appendChild(tlac('hbm__tl hbm__tl--hlavni', 'Hotovo', null, function () { prepniNastaveni(false); }));
    n.appendChild(rad);
    n.appendChild(el('p', null, 'Mapa ukazuje jen místa, která někdo do příspěvku sám vložil. Polohu nikoho nezjišťuje, z cizích fotek polohu nečte, kluby s omezeným přístupem ani soukromé zprávy nezobrazuje. Hledání a „🏷 název“ se ptají OpenStreetMap (Nominatim), jen když na ně klepneš. Verze ' + VERZE +
      (Lf ? '' : ' · ⚠ Knihovna mapy (Leaflet) se nenačetla – přeinstaluj skript ze správce skriptů.')));
  }

  /* ======================================================================
     OTEVŘENÍ, ZAVŘENÍ, PŘEKRESLENÍ
     ====================================================================== */
  function otevri() {
    if (!okno) postavOkno();
    okno.hidden = false;
    okno.classList.remove('hbm--sbalene');
    stav.otevreno = true; ulozOkno();
    umisti();
    if (!Lf) hlaska('⚠ Knihovna mapy (Leaflet) se nenačetla. Ve správci skriptů skript aktualizuj nebo přeinstaluj.');
    postavMapu();
    if (mapa) { mapa.invalidateSize(); nastavVrstvy(); }
    kresliZnacky(!cekaFokus);
  }
  function zavri() {
    if (!okno) return;
    if (vyberAktivni) prepniVyber(false);
    okno.hidden = true;
    stav.otevreno = false; ulozOkno();
  }
  function prepni() { (okno && !okno.hidden) ? zavri() : otevri(); }

  var posledniPocet = -1;
  function prekresli() {
    var n = naStrance.length;
    if (tlacitko) {
      tlacitko.querySelector('b').textContent = n ? String(n > 99 ? '99+' : n) : '';
      tlacitko.title = n ? 'Mapa: ' + n + ' míst na této stránce (Shift+M)' : 'Mapa (Shift+M)';
      tlacitko.hidden = !nast.tlacitko;
    }
    if (okno && !okno.hidden && n !== posledniPocet) kresliZnacky(posledniPocet <= 0 && n > 0);
    posledniPocet = n;
  }

  /* ----------------- odkazy na mapy otevírat v Okounovi ---------------- */
  document.addEventListener('click', function (e) {
    if (!nast.odkazy || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[data-hbm-odkaz]');
    if (!a || stavStranky !== 'verejny') return;
    var telo = a.closest('[data-hbm]');
    var n = zOdkazu(a.href);
    if (!n) return;
    e.preventDefault(); e.stopPropagation();
    if (n.kratky) { otevriKratky(a.href, a.nextElementSibling && a.nextElementSibling.classList.contains('hbm-cip') ? a.nextElementSibling : null); return; }
    var mista = (telo && telo.__hbmMista) || [];
    var presne = mista.filter(function (x) { return Math.abs(x.lat - zaokr(n.lat)) < 1e-6 && Math.abs(x.lon - zaokr(n.lon)) < 1e-6; })[0];
    ukazMisto(presne || { id: 'o:' + a.href, lat: n.lat, lon: n.lon, z: n.z, nazev: popisekZOdkazu(a, a.href), sluzba: n.sluzba });
  }, true);

  /* ------------------------------ klávesy ------------------------------ */
  window.addEventListener('keydown', function (e) {
    if (!prihlasenBezi()) return;               // jen pro přihlášené
    var t = e.target;
    var piseSe = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    if (e.key === 'Escape' && okno && !okno.hidden && (vyberAktivni || !nastPanel.hidden) && (!piseSe || okno.contains(t))) {
      e.stopImmediatePropagation();
      if (vyberAktivni) prepniVyber(false); else prepniNastaveni(false);
      return;
    }
    if (piseSe) return;
    if (e.key === 'M' && e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) { e.preventDefault(); e.stopImmediatePropagation(); prepni(); }
  }, true);
  window.addEventListener('resize', function () { if (okno && !okno.hidden) umisti(); if (edTl && !edTl.hidden) umistiEdTl(); });

  // Pro ostatní doplňky: window.dispatchEvent(new CustomEvent('hbx-mapa', { detail: { akce: 'ukaz', lat, lon, nazev } }))
  window.addEventListener('hbx-mapa', function (e) {
    if (!prihlasenBezi()) return;
    var d = (e && e.detail) || {};
    if (d.akce === 'otevri') otevri();
    else if (d.akce === 'zavri') zavri();
    else if (d.akce === 'oznacit') prepniVyber(true);
    else if (d.akce === 'ukaz' && platne(+d.lat, +d.lon)) ukazMisto({ id: 'e:' + d.lat + ',' + d.lon, lat: +d.lat, lon: +d.lon, nazev: String(d.nazev || '').slice(0, 80) });
    else prepni();
  });

  /* ------------------------------- start ------------------------------- */
  function postavTlacitko() {
    tlacitko = el('button', 'hbm-btn');
    tlacitko.type = 'button';
    tlacitko.append(el('span', 'hbm-btn__ikona', '🗺'), el('b'));
    tlacitko.addEventListener('click', prepni);
    doLisy(tlacitko, 51);
  }
  /* Zařazení tlačítka do svislé lišty – dohoda doplňků okoun-kapybara:
     v klubu (širší okno s myší) do pruhu .board-toolbar jako hbx-cas-btn,
     jinde do společného doku #hbx-dok-doplnku (svislý sloupec vedle levého
     panelu, na úzkém okně řada vpravo dole). Pořadí určuje style.order. */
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
    if (document.documentElement.classList.contains('hbx-ma-dok') !== plny) document.documentElement.classList.toggle('hbx-ma-dok', plny);
  }

  function hlidej() {
    doLisy(tlacitko, 51);
    if (okno && !okno.isConnected) document.body.appendChild(okno);
    if (edTl && !edTl.isConnected) document.body.appendChild(edTl);
    if (!document.getElementById('hbm-styl')) pridejStyl();
    if (location.pathname !== cestaSkenu) skenuj();
  }
  var casSkenu = null;
  function naplanujSken() {
    clearTimeout(casSkenu);
    casSkenu = setTimeout(skenuj, 500);
  }
  function start() {
    pridejStyl();
    postavTlacitko();
    html.setAttribute('data-hbx-mapa', VERZE);
    // vyčistit sbírku od klubů, které mezitím někdo označil za omezené
    var om = omezene();
    Object.keys(om).forEach(zapomenKlub);
    skenuj();
    new MutationObserver(function (zaznamy) {
      for (var i = 0; i < zaznamy.length; i++) {
        var c = zaznamy[i].target;
        if (c.nodeType === 1 && c.closest && c.closest('.hbm, .hbm-btn, .hbm-toast, .hbm-ed, .hbm-cip')) continue;
        naplanujSken(); return;
      }
    }).observe(document.body, { childList: true, subtree: true });
    new MutationObserver(function () { if (mapa && okno && !okno.hidden) nastavVrstvy(); })
      .observe(html, { attributes: true, attributeFilter: ['data-theme'] });
    if (stav.otevreno && stav.pripnuto) otevri();
    setInterval(hlidej, 2000);
  }

  /* ======================================================================
     JEN PRO PŘIHLÁŠENÉ (stejně jako Paměť): nepřihlášenému se doplněk
     nespustí – žádné tlačítko, okno ani práce na pozadí. Po odhlášení
     se zavře a skryje. Nejisté = nepřihlášený.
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
  var branaBezi = false, branaZamceno = false;
  function brana() {
    var ok = false;
    try { ok = jePrihlasen(); } catch (e) { ok = false; }
    if (ok) {
      if (branaZamceno) { branaZamceno = false; html.removeAttribute('data-hbx-odhlaseno-hbm'); }
      if (!branaBezi) { branaBezi = true; start(); }
    } else if (branaBezi && !branaZamceno) {
      branaZamceno = true;
      html.setAttribute('data-hbx-odhlaseno-hbm', '');
      try { if (okno && !okno.hidden) zavri(); if (edTl) edTl.hidden = true; } catch (e) { /* nic */ }
    }
  }
  (function () {
    var st = document.createElement('style');
    st.textContent = 'html[data-hbx-odhlaseno-hbm] [class^="hbm"],html[data-hbx-odhlaseno-hbm] [class*=" hbm"]{display:none!important}';
    (document.head || document.documentElement).appendChild(st);
  })();
  function prihlasenBezi() { return branaBezi && !branaZamceno; }
  function spustBranu() { brana(); setInterval(brana, 3000); }
  if (document.body) spustBranu();
  else document.addEventListener('DOMContentLoaded', spustBranu);
})();
