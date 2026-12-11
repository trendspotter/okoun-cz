// ==UserScript==
// @name         Okoun kapybara+ (doplněk ke stylu okoun-kapybara.css)
// @namespace    okoun-kapybara-plus
// @version      0.66
// @description  Plovoucí okna vláken se špendlíkem, plovoucí video, rozepsané odpovědi v oknech, paleta příkazů, stroj času, plovoucí levý panel, tisk a čistý režim, nahrávání obrázků na opu.peklo.biz, vlastní rozložení oblíbených, režim zen, klávesové zkratky.
// @match        https://kapybara.okoun.cz/*
// @match        https://www.okoun.cz/*
// @match        https://okoun.cz/*
// @run-at       document-idle
// @grant        GM_xmlhttpRequest
// @grant        GM.xmlHttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @connect      opu.peklo.biz
// @connect      *
// @noframes
// @homepageURL  https://github.com/trendspotter/okoun-cz
// @updateURL    https://raw.githubusercontent.com/trendspotter/okoun-cz/main/okoun-kapybara-plus.user.js
// @downloadURL  https://raw.githubusercontent.com/trendspotter/okoun-cz/main/okoun-kapybara-plus.user.js
// ==/UserScript==

/*
  JAK TO FUNGUJE
  - Skript nic nemaže, nic neodesílá do Okouna a nemění tam data. Jediné
    spojení ven: na tvůj pokyn (🖼) nahraje obrázek na opu.peklo.biz.
    Na titulní straně si (kvůli „tvářím klubu“) jednou za pár minut
    přečte první stránku hlavního klubu – stejnou, jakou vidíš sám.
    Jinak jen přidává
    vlastní ovládací prvky (třídy „hbx-…“) a mění polohu existujících
    prvků na stránce. Vzhled řeší okoun-kapybara.css (části 36 a 44).
    Návod k instalaci je v README.md (kapitola „Doplněk se skriptem“).
  - Na <html> nastaví data-hbx="0.2", takže CSS ví, že skript běží.
  - Okoun je jednostránková aplikace: při proklikávání se stránka znovu
    nenačítá. Skript hlídá změny stránky a moduly spouští znovu.
  - Co si pamatuje (polohy oken, rozepsané odpovědi, navštívené kluby),
    ukládá jen do tvého prohlížeče (localStorage). Nikam to neposílá.

  MODULY (každý jde vypnout v objektu NASTAVENI níže)
  - okna:     📌 u každého vlákna – vlákno se vytáhne do plovoucího okna,
              jde přesunout za záhlaví, zvětšit za roh, sbalit do lišty
              a zavřít (vrátit na místo). Připnutá vlákna si skript pamatuje.
  - video:    ⧉ u každého videa – video se odpojí do plovoucího okénka.
              Když rozehrané video odroluje z obrazovky, samo se zmenší
              do rohu (vypni autoVideo) a po návratu se zase vrátí.
  - koncepty: ✎ u každého příspěvku – rozepsaná odpověď v plovoucím okně.
              Může jich být víc najednou, přežijí přechod mezi stránkami
              i zavření prohlížeče. „Vložit do Okouna“ otevře oficiální
              odpověď a text do ní vloží; odesíláš ty sám.
  - paleta:   Ctrl+K (nebo G) – rychlý skok do klubu, na stránku nebo příkaz.
  - zen:      Z – ztlumí vše kromě vlákna, se kterým pracuješ.
  - cas:      ⏳ v pruhu klubu (nebo T) – stroj času: posuvník do historie
              klubu, rychlé skoky, datum; ↩ zpět, kde jsi byl, ⏭ do přítomnosti.
  - panel:    ‹ a ⧉ na horní hraně levého panelu (nebo B) – panel sbalit
              k okraji, nebo uvolnit jako plovoucí (přesun, výška).
  - tisk:     🖨 v pruhu klubu – vytisknout nebo uložit jako PDF (úpravu
              pro papír dělá CSS, funguje i obyčejné Ctrl+P). Klávesa C
              zapne „čistý režim“ = tiskový vzhled přímo na obrazovce.
  - poradi:   „⇅ Uspořádat“ v Oblíbených – dlaždice klubů si poskládáš
              přetažením (nebo Alt+šipkami), pořadí se pamatuje.
  - klavesy:  J/K další/předchozí, Enter otevřít, N napsat, / hledat,
              P připnout vlákno, V video do okna, R odpověď v okně,
              M sbalit všechna okna, ? nápověda, Esc zavřít.
  - tvare:    titulní strana – v hlavní dlaždici ikony lidí, kteří v klubu
              psali naposledy (1 velká, 2 menší, 4 nejmenší); po najetí
              se ikona otočí a ukáže útržek posledního příspěvku.
  - sit:      🕸 v pruhu klubu (nebo S) – síť příbuzných klubů: odkazy ze
              záhlaví klubů a témata (Diskuze › Cestování › …) jako živý graf.
              Klik na uzel = přechod do klubu, síť se přestaví kolem něj.
  - pritomni: stránka Přítomní jako jeden kompaktní blok čtverců: naposledy
              aktivní uprostřed největší, kolem patra 2, 4, 8, 16… menších.
  - nastaveni: předá CSS tvoje nastavení z Okouna (počet příspěvků na
              stránku, zobrazení obrázků, omezení šířky) jako atributy.
*/

(function () {
  'use strict';
  // Jen nový Okoun (dnes kapybara.okoun.cz, od přechodu www.okoun.cz).
  // Starý Okoun nemá na <html> atribut data-ui-mode → skript nic nedělá.
  if (!document.documentElement.hasAttribute('data-ui-mode')) return;

  var NASTAVENI = {
    navigace: true,         // levý panel: KAM (Aktivní, Nové, Témata, Přítomní, Novinky) + MOJE (☰ Moje kluby, ✍ Moje příspěvky); skupiny KLUB / ČTENÍ / DOPLŇKY v pruhu
    okna: true,
    video: true,
    autoVideo: true,        // rozehrané video se při odrolování samo zmenší do rohu
    koncepty: true,
    paleta: true,
    cas: true,              // stroj času: posuvník do historie klubu, návrat zpět
    tisk: true,             // tlačítko 🖨 v pruhu klubu
    panel: true,            // levý panel: připnutý / sbalený / plovoucí
    poradi: true,           // vlastní rozložení dlaždic v Oblíbených
    zen: true,
    opu: true,              // plovoucí okno pro nahrávání obrázků na opu.peklo.biz (🖼, U)
    sbalovani: true,        // sbalení vláken do lišt (▁ u vlákna, ▤ v pruhu, klávesa L)
    oknoPsani: true,        // okno psaní příspěvku: přesun za lištu, změna velikosti, 📌
    opuPruh: true,          // pruh opu pod polem pro psaní příspěvku (nahrát, nedávné, moje galerie)
    hledani: true,          // hledání: připnuté nahoře / plovoucí (úchyt ⠿, 📌)
    datumyStran: true,      // stránkování bez čísel (hluboká historie) dostane krátká data
    rozbiteObrazky: true,   // obrázek, který se nenačte ani na druhý pokus, zmizí i s prázdným rámečkem; zůstane jen tichá poznámka s odkazem
    tvare: true,            // titulní strana: ikony naposledy aktivních v hlavní dlaždici
    sit: true,              // 🕸 síť příbuzných klubů (odkazy ze záhlaví + témata), klávesa S
    pritomni: true,         // 👁 Magické oko Okouna: Přítomní jako blok (naposledy aktivní uprostřed)
    akvarium: true,         // 🐟 akvárium: živé diskuse (fishbowl) přes Jitsi z odkazu v příspěvku, klávesa A
    akvariumServer: 'meet.jit.si',   // výchozí server Jitsi pro nová akvária (jde změnit i v panelu 🐟)
    emoce: true,            // emoce v příspěvcích (emotikony, srdíčka, !!!, slova) u jména autora, klávesa E
    klavesy: true,
    nastaveni: true,
    ladeni: false,          // technické výpisy (cesta stahování, chyby) v síti, Magickém oku a tvářích; jinak jen 🩺 v paletě Ctrl+K
    minSirka: 900           // plovoucí okna jen na dost širokém okně prohlížeče (px)
  };
  try { if (localStorage.getItem('hbx2-ladeni')) NASTAVENI.ladeni = true; } catch (e) { /* nic */ }
  /* Diskrétní režim (Ctrl+K → „diskrétní“): skript nepracuje s konkrétními
     lidmi – žádné tváře, žádná emoční paměť lidí, žádné výstřižky na rubu
     Magického oka, v síti jen kluby, témata a weby. Údaje o lidech se
     neukládají a po zapnutí se smažou. */
  var OSOBNI_KLICE = ['hbx2-emo-pamet', 'hbx2-prit-vys', 'hbx2-tvare4', 'hbx2-sit-hl'];
  var DISKRETNI = false;
  try { DISKRETNI = localStorage.getItem('hbx2-diskretni') === '1'; } catch (e) { /* nic */ }
  if (DISKRETNI) {
    NASTAVENI.tvare = false;
    try { OSOBNI_KLICE.forEach(function (k) { localStorage.removeItem(k); }); } catch (e) { /* nic */ }
  }
  try { localStorage.removeItem('hbx2-emo-denik'); } catch (e) { /* starý deník po lidech (0.47–0.50) */ }

  /* NEPŘIHLÁŠENÝ (1.50): skript nesmí ukázat nic, co vidí jen přihlášení.
     Bez přihlášení proto nestahuje žádné stránky klubů (tváře, výstřižky
     a záře Magického oka, síť klubů, hledání posledního příspěvku), nic
     o lidech si nepamatuje a smaže mezipaměti s obsahem z Okouna, které
     tu zůstaly z dřívějška (třeba po odhlášení na sdíleném počítači).
     Okna, rozepsané odpovědi a kolečka v doku se neukazují (zůstanou
     uložené pro tvé další přihlášení). Přihlášení se pozná podle tvé
     ikony v hlavičce nebo údajů přihlášeného ve stránce; když to nejde
     poznat, platí „nepřihlášený“. */
  function jePrihlasen() {
    if (document.querySelector('.🐟-header .avatar-button, .avatar-button.ea-desktop-avatar, .ea-phone-avatar')) return true;
    var t = '';
    try { t = Array.prototype.map.call(document.querySelectorAll('script:not([src])'), function (x) { var c = x.textContent || ''; return /__sveltekit|kit\.start/.test(c) && c.indexOf('hbx') < 0 ? c : ''; }).join('\n'); } catch (e) { t = ''; }   // jen data aplikace, ne kód doplňků
    if (/initialAuthUser:\s*\{/.test(t)) return true;
    return Array.prototype.some.call(document.querySelectorAll('a, button'), function (x) { return /^\s*Odhlásit( se)?\s*$/i.test(x.textContent || ''); });
  }
  var ANONYM = !jePrihlasen();
  var MEZIPAMETI_OBSAHU = OSOBNI_KLICE.concat(['hbx2-emo-denik2', 'hbx2-sit', 'hbx2-tvare', 'hbx2-tvare2', 'hbx2-tvare3']);
  if (ANONYM) {
    NASTAVENI.tvare = false;
    NASTAVENI.sit = false;
    NASTAVENI.koncepty = false;
    try { MEZIPAMETI_OBSAHU.forEach(function (k) { localStorage.removeItem(k); }); } catch (e) { /* nic */ }
  }
  var BEZ_LIDI = DISKRETNI || ANONYM;   // nic o konkrétních lidech

  var VERZE = '0.66';
  var html = document.documentElement;
  html.setAttribute('data-hbx', VERZE);
  if (DISKRETNI) html.setAttribute('data-hbx-diskretni', '');
  if (ANONYM) html.setAttribute('data-hbx-anonym', '');

  /* Přechod adresy (kapybara.okoun.cz → www.okoun.cz): nastavení doplňků
     v prohlížeči (localStorage) patří jen jedné adrese. Skript si proto
     průběžně ukládá kopii nastavení do vlastního úložiště Violentmonkey /
     Tampermonkey (to je pro všechny adresy společné) a na nové adrese
     poprvé doplní, co tam chybí. Nic se neodesílá ven. Bez údajů o lidech
     (tváře, Magické oko, emoce, hlubina sítě) a bez velkých mezipamětí. */
  (function prenosNastaveni() {
    if (typeof GM_getValue !== 'function' || typeof GM_setValue !== 'function') return;
    var VZOR = /^hbx(2|-site|-mapa)-/;
    var VYNECH = OSOBNI_KLICE.concat(['hbx2-emo-denik2', 'hbx2-prenos-z']);
    try {
      var balik = GM_getValue('hbx-prenos', null);
      var dovezeno = 0;
      if (balik && balik.host && balik.host !== location.host && !localStorage.getItem('hbx2-prenos-z')) {
        Object.keys(balik.data || {}).forEach(function (k) {
          if (VZOR.test(k) && VYNECH.indexOf(k) < 0 && localStorage.getItem(k) === null) { localStorage.setItem(k, balik.data[k]); dovezeno++; }
        });
        localStorage.setItem('hbx2-prenos-z', balik.host);
        if (dovezeno) setTimeout(function () { oznam('Nastavení doplňků jsem přenesl z ' + balik.host + '.'); }, 2500);
      }
      if (!dovezeno && balik && balik.host === location.host && Date.now() - (balik.t || 0) < 10 * 60000) return;
      var data = {}, velikost = 0;
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!VZOR.test(k) || VYNECH.indexOf(k) >= 0) continue;
        var v = localStorage.getItem(k);
        if (v == null || v.length > 200000) continue;
        data[k] = v; velikost += v.length;
      }
      if (velikost < 3000000) GM_setValue('hbx-prenos', { host: location.host, t: Date.now(), data: data });
    } catch (e) { /* úložiště zakázané nebo plné */ }
  })();

  /* ======================================================================
     POMOCNÍCI
     ====================================================================== */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  /* Prvky, které vyrobil tento skript – hlídač změn stránky na jejich
     vnitřní změny nereaguje (jinak se sám roztáčí dokola). */
  var naseUzly = typeof WeakSet === 'function' ? new WeakSet() : null;
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (naseUzly) naseUzly.add(e);
    if (cls) e.className = cls;
    if (text === '📌') e.appendChild(ikonaPin());   // jeden špendlík všude – stejný jako u Okouna
    else if (text != null) e.textContent = text;   // vždy jen text, nikdy HTML z cizích příspěvků
    return e;
  }
  /* Špendlík ve stejné kresbě jako připnuté kluby v seznamu Okouna (barva = barva textu) */
  function ikonaPin() {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', 'hbx-ikona-pin');
    var c = document.createElementNS(ns, 'path');
    c.setAttribute('fill', 'currentColor');
    c.setAttribute('d', 'M16 9V4h1c.55 0 1-.45 1-1s-.45-1-1-1H7c-.55 0-1 .45-1 1s.45 1 1 1h1v5c0 1.66-1.34 3-3 3v2h5.97v7l1 1 1-1v-7H19v-2c-1.66 0-3-1.34-3-3z');
    svg.appendChild(c);
    return svg;
  }
  /* Moje kluby = seznam (★ je jen pro oblíbené) */
  function ikonaSeznam() {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', 'hbx-ikona-seznam');
    var c = document.createElementNS(ns, 'path');
    c.setAttribute('fill', 'currentColor');
    c.setAttribute('d', 'M4 10.5c-.83 0-1.5.67-1.5 1.5s.67 1.5 1.5 1.5 1.5-.67 1.5-1.5-.67-1.5-1.5-1.5m0-6c-.83 0-1.5.67-1.5 1.5S3.17 7.5 4 7.5 5.5 6.83 5.5 6 4.83 4.5 4 4.5m0 12c-.83 0-1.5.68-1.5 1.5s.68 1.5 1.5 1.5 1.5-.68 1.5-1.5-.67-1.5-1.5-1.5M7 19h14v-2H7zm0-6h14v-2H7zm0-8v2h14V5z');
    svg.appendChild(c);
    return svg;
  }
  /* Šířka pruhu nástrojů u pravé hrany (CSS proměnná --hb-pravy-pruh), 0 když tam není */
  function pravyPruh() {
    var v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hb-pravy-pruh'));
    return isFinite(v) ? v : 0;
  }
  /* Výchozí x plovoucího okna u pravé strany: vlevo od pruhu, celé v okně */
  function xVpravo(w, okraj) {
    return Math.max(8, Math.round(window.innerWidth - w - (okraj || 22) - pravyPruh()));
  }
  /* Malý panel u tlačítka: otevře se na tu stranu, kde je místo (u pruhu vpravo
     tedy doleva), celý v okně; jde přetáhnout za prázdné místo. */
  function umistiUTlacitka(p, b) {
    var r = b.getBoundingClientRect();
    var w = p.offsetWidth, h = p.offsetHeight;
    var x = r.left + r.width / 2 > window.innerWidth / 2 ? r.left - w - 10 : r.right + 10;
    x = Math.max(8, Math.min(x, window.innerWidth - w - 8));
    var y = Math.max(10, Math.min(r.top, window.innerHeight - h - 10));
    p.style.left = Math.round(x) + 'px';
    p.style.top = Math.round(y) + 'px';
    tahatelnyPanel(p);
  }
  function tahatelnyPanel(p) {
    if (p._hbxTah) return;
    p._hbxTah = true;
    p.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || (e.target.closest && e.target.closest('button, a, input, select, textarea, label, [contenteditable="true"], [role="button"]'))) return;
      var r = p.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top, hnul = false;
      function pohyb(ev) {
        if (!hnul && Math.abs(ev.clientX - e.clientX) + Math.abs(ev.clientY - e.clientY) < 4) return;
        hnul = true;
        p.classList.add('hbx-panel-tah');
        p.style.left = Math.round(Math.max(8 - r.width + 80, Math.min(ev.clientX - dx, window.innerWidth - 80))) + 'px';
        p.style.top = Math.round(Math.max(0, Math.min(ev.clientY - dy, window.innerHeight - 40))) + 'px';
      }
      function konec() {
        p.classList.remove('hbx-panel-tah');
        document.removeEventListener('pointermove', pohyb, true);
        document.removeEventListener('pointerup', konec, true);
      }
      document.addEventListener('pointermove', pohyb, true);
      document.addEventListener('pointerup', konec, true);
    });
  }
  function tlacitko(cls, znak, popis, fn) {
    var b = el('button', cls, znak);
    b.type = 'button';
    b.title = popis;
    b.setAttribute('aria-label', popis);
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); fn(e); });
    return b;
  }
  /* Zapisuje jen při skutečné změně – zbytečný zápis = přepočet stylů
     a nové kolo hlídače změn. */
  function nastavText(e, t) { if (e.textContent !== t) e.textContent = t; }
  function nastavPopis(e, t) {
    if (e.title !== t) e.title = t;
    if (e.getAttribute('aria-label') !== t) e.setAttribute('aria-label', t);
  }
  function zkrat(t, n) {
    t = (t || '').replace(/\s+/g, ' ').trim();
    return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t;
  }
  function bezDiakritiky(t) {
    return (t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  }
  function piseSe(e) {
    var t = e && e.target;
    if (!t) return false;
    var tag = (t.tagName || '').toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select' || t.isContentEditable;
  }
  function stranka() { return location.pathname + location.search; }
  function siroke() { return window.innerWidth >= NASTAVENI.minSirka; }
  function odstin(text) {            // stálá barva podle jména (0–359)
    var h = 0, s = bezDiakritiky(text);
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
    return h;
  }

  // Úložiště: vše jen v tomto prohlížeči
  function nacti(klic, vychozi) {
    try { var v = JSON.parse(localStorage.getItem(klic)); return v == null ? vychozi : v; }
    catch (e) { return vychozi; }
  }
  function uloz(klic, hodnota) {
    if (DISKRETNI && OSOBNI_KLICE.indexOf(klic) >= 0) return;   // o lidech nic na disk
    if (ANONYM && MEZIPAMETI_OBSAHU.indexOf(klic) >= 0) return;   // nepřihlášený: žádný obsah z Okouna na disk
    try { localStorage.setItem(klic, JSON.stringify(hodnota)); } catch (e) { /* plné nebo zakázané úložiště */ }
  }
  /* Stažení stránky Okouna (tváře, Magické oko, síť).
     Skript má GM_xmlhttpRequest, takže ve Firefoxu / Tor Browseru běží
     v izolovaném světě rozšíření a jeho fetch() nejde „za stránku“: Tor
     (izolace podle první strany) k němu nepřibalí cookie, kterou Cloudflare
     vydal při ověření prohlížeče → HTTP 403. Proto:
     1) fetch v kontextu stránky (content.fetch ve Firefoxu, jinak window.fetch),
     2) když přesto přijde 403 / 503 / ověření Cloudflare, stránka se načte
        ve skrytém rámu (jako běžné otevření stránky, se všemi cookies)
        a přečte se z něj; od té chvíle skript používá rovnou rám. */
  var strankaDiag = { ok: 0, chyby: 0, posledni: '', cesta: 'fetch' };
  var strankaFetch = (function () {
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
  var strankaRezim = 'fetch', strankaFronta = Promise.resolve();
  function strankaJeOvereni(text) { return /<title>\s*(Just a moment|Attention Required|Ověřování|One moment)/i.test(text.slice(0, 3000)) || /cf-chl-|challenge-platform|cf_chl_opt/i.test(text.slice(0, 30000)); }
  function strankaRamem(url) {
    var p = strankaFronta.then(function () {
      return new Promise(function (ok, chyba) {
        var r = document.createElement('iframe');
        r.className = 'hbx-ram';
        r.setAttribute('aria-hidden', 'true');
        r.tabIndex = -1;
        r.style.cssText = 'position:fixed;left:-9999px;top:0;width:1200px;height:800px;opacity:0;pointer-events:none;border:0;';
        var hotovo = false;
        var stop = setTimeout(function () { konec(null, new Error('rám neodpověděl')); }, 25000);
        function konec(text, err) {
          if (hotovo) return;
          hotovo = true; clearTimeout(stop);
          try { r.src = 'about:blank'; } catch (e) { /* nic */ }
          setTimeout(function () { r.remove(); }, 50);
          if (err) chyba(err); else ok(text);
        }
        r.addEventListener('load', function () {
          var d;
          try { d = r.contentDocument; } catch (e) { d = null; }
          if (!d || !d.documentElement) { konec(null, new Error('rám nejde přečíst')); return; }
          var text = '<!doctype html>' + d.documentElement.outerHTML;
          if (strankaJeOvereni(text)) { konec(null, new Error('ochrana Cloudflare – otevři Okoun v této kartě znovu a potvrď ověření')); return; }
          konec(text);
        });
        r.src = url;
        document.body.appendChild(r);
      });
    });
    strankaFronta = p.catch(function () { /* další v řadě */ });
    return p;
  }
  /* 3) Datová cesta – stejná, jakou používá Okoun sám při přechodu mezi
     stránkami: /boards/SLUG/__data.json (SvelteKit). Když Cloudflare / Tor
     odmítne stažení celé stránky (403) a rám nejde, data téhož klubu
     projdou, protože je aplikace stahuje pořád. Z dat se složí malá
     „stránka“ se stejnými značkami (article.post, avatar, čas, tělo,
     Reakce na…, téma, záhlaví), takže zbytek skriptu nic nepozná. */
  function strankaDataUrl(url) {
    var u = new URL(url, location.href);
    if (!/^\/(boards|topics)\//.test(u.pathname)) return null;
    u.pathname = u.pathname.replace(/\/$/, '') + '/__data.json';
    u.hash = '';
    return u.href;
  }
  function devalueRozbal(hodnoty) {
    var hotove = {};
    function h(i) {
      if (i === -1 || i === -2) return undefined;
      if (i === -3) return NaN;
      if (i === -4) return Infinity;
      if (i === -5) return -Infinity;
      if (i === -6) return 0;
      if (typeof i !== 'number') return null;
      if (i in hotove) return hotove[i];
      var v = hodnoty[i];
      if (!v || typeof v !== 'object') { hotove[i] = v; return v; }
      if (Array.isArray(v)) {
        if (typeof v[0] === 'string') {
          var typ = v[0], j;
          if (typ === 'Date') return (hotove[i] = String(v[1]));
          if (typ === 'Set') { var a = []; hotove[i] = a; for (j = 1; j < v.length; j++) a.push(h(v[j])); return a; }
          if (typ === 'Map' || typ === 'null') { var o = {}; hotove[i] = o; for (j = 1; j < v.length; j += 2) o[String(h(v[j]))] = h(v[j + 1]); return o; }
          if (typ === 'Object') return (hotove[i] = v[1]);
          if (typ === 'BigInt') return (hotove[i] = Number(v[1]));
          if (typ === 'RegExp' || typ === 'URL') return (hotove[i] = String(v[1]));
          if (typ === 'Promise') return (hotove[i] = { __hbxSlib: h(v[1]) });   // data dorazí později (streamování)
          return (hotove[i] = null);              // jiné zvláštnosti
        }
        var pole = []; hotove[i] = pole;
        for (var k = 0; k < v.length; k++) if (v[k] !== -2) pole[k] = h(v[k]);
        return pole;
      }
      var obj = {}; hotove[i] = obj;
      Object.keys(v).forEach(function (kl) { obj[kl] = h(v[kl]); });
      return obj;
    }
    return h(0);
  }
  function jsLiteral(v, hloubka) {
    hloubka = hloubka || 0;
    if (hloubka > 40) return 'null';
    if (v === null || v === undefined || (typeof v === 'number' && !isFinite(v))) return 'null';
    if (typeof v === 'string') return JSON.stringify(v).replace(/</g, '\\u003C').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
    if (typeof v !== 'object') return String(v);
    if (Array.isArray(v)) return '[' + v.map(function (x) { return jsLiteral(x, hloubka + 1); }).join(',') + ']';
    return '{' + Object.keys(v).map(function (k) {
      return (/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k)) + ':' + jsLiteral(v[k], hloubka + 1);
    }).join(',') + '}';
  }
  function hx(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function dataProjdi(v, fn, hloubka, klic) {
    if (!v || typeof v !== 'object' || (hloubka || 0) > 30) return;
    fn(v, klic);
    if (Array.isArray(v)) v.forEach(function (x) { dataProjdi(x, fn, (hloubka || 0) + 1, klic); });
    else Object.keys(v).forEach(function (k) { dataProjdi(v[k], fn, (hloubka || 0) + 1, k); });
  }
  function dataDosadSliby(v, sliby, hl) {
    if (!v || typeof v !== 'object' || hl > 40) return v;
    if ('__hbxSlib' in v) return v.__hbxSlib in sliby ? dataDosadSliby(sliby[v.__hbxSlib], sliby, hl + 1) : null;
    if (Array.isArray(v)) { for (var i = 0; i < v.length; i++) v[i] = dataDosadSliby(v[i], sliby, hl + 1); return v; }
    Object.keys(v).forEach(function (k) { v[k] = dataDosadSliby(v[k], sliby, hl + 1); });
    return v;
  }
  /* Čtečka zápisu dat, jak je Okoun (SvelteKit) vkládá do stránky:
     {a:1,b:"x",c:[…],d:new Date(…)} i s parametry obalové funkce
     (function(a,b){return {…}}(…)). Nic se nespouští, jen se čte. */
  function jsCti(s, i) {
    function ws() { while (i < s.length && /[\s]/.test(s.charAt(i))) i++; }
    function retezec() {
      var q = s.charAt(i++), out = '';
      while (i < s.length) {
        var c = s.charAt(i++);
        if (c === q) return out;
        if (c !== '\\') { out += c; continue; }
        var e = s.charAt(i++);
        if (e === 'n') out += '\n'; else if (e === 't') out += '\t'; else if (e === 'r') out += '\r';
        else if (e === 'b') out += '\b'; else if (e === 'f') out += '\f'; else if (e === 'v') out += '\v'; else if (e === '0') out += '\0';
        else if (e === 'u') {
          if (s.charAt(i) === '{') { var z = s.indexOf('}', i); out += String.fromCodePoint(parseInt(s.slice(i + 1, z), 16)); i = z + 1; }
          else { out += String.fromCharCode(parseInt(s.substr(i, 4), 16)); i += 4; }
        } else if (e === 'x') { out += String.fromCharCode(parseInt(s.substr(i, 2), 16)); i += 2; }
        else if (e === '\n') { /* pokračování řádku */ } else out += e;
      }
      throw new Error('neukončený řetězec');
    }
    function hodnota() {
      ws();
      var c = s.charAt(i);
      if (c === '"' || c === "'") return retezec();
      if (c === '{') {
        i++; var o = {};
        for (;;) {
          ws();
          if (s.charAt(i) === '}') { i++; return o; }
          var k;
          if (s.charAt(i) === '"' || s.charAt(i) === "'") k = retezec();
          else { var mk = /^[\w$]+/.exec(s.slice(i, i + 200)); if (!mk) throw new Error('klíč'); k = mk[0]; i += k.length; }
          ws();
          if (s.charAt(i) !== ':') throw new Error('čekám :');
          i++;
          o[k] = hodnota();
          ws();
          if (s.charAt(i) === ',') i++;
        }
      }
      if (c === '[') {
        i++; var a = [];
        for (;;) {
          ws();
          if (s.charAt(i) === ']') { i++; return a; }
          if (s.charAt(i) === ',') { i++; a.push(undefined); continue; }
          a.push(hodnota());
          ws();
          if (s.charAt(i) === ',') i++;
        }
      }
      var mn = /^-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(s.slice(i, i + 40));
      if (mn) { i += mn[0].length; return Number(mn[0]); }
      var mi = /^[A-Za-z_$][\w$]*/.exec(s.slice(i, i + 60));
      if (!mi) throw new Error('neznámý znak ' + c);
      var slovo = mi[0];
      i += slovo.length;
      if (slovo === 'true') return true;
      if (slovo === 'false') return false;
      if (slovo === 'null') return null;
      if (slovo === 'undefined') return undefined;
      if (slovo === 'NaN' || slovo === 'Infinity') return null;
      if (slovo === 'void') { hodnota(); return undefined; }
      if (slovo === 'new') {
        ws();
        var mt = /^[\w$]+/.exec(s.slice(i, i + 40)); i += mt ? mt[0].length : 0; ws();
        if (s.charAt(i) !== '(') return null;
        i++; ws();
        var arg = s.charAt(i) === ')' ? undefined : hodnota(); ws();
        if (s.charAt(i) === ')') i++;
        return mt && mt[0] === 'Date' ? (typeof arg === 'number' ? new Date(arg).toISOString() : String(arg)) : (mt && /^(Set|Map)$/.test(mt[0]) ? arg || [] : null);
      }
      return { __hbxRef: slovo };
    }
    var v = hodnota();
    return { v: v, i: i };
  }
  function jsDosad(v, env, hl) {
    if (!v || typeof v !== 'object' || hl > 60) return v;
    if ('__hbxRef' in v) return env && v.__hbxRef in env ? env[v.__hbxRef] : null;
    if (Array.isArray(v)) { for (var i = 0; i < v.length; i++) v[i] = jsDosad(v[i], env, hl + 1); return v; }
    Object.keys(v).forEach(function (k) { v[k] = jsDosad(v[k], env, hl + 1); });
    return v;
  }
  /* Data uzlu, ve kterém leží postsPage (i streamovaná __sveltekit_….resolve). */
  function stranaDataZeSkriptu(text) {
    var idx = text.indexOf('postsPage:');
    if (idx < 0) return null;
    var f = text.lastIndexOf('(function(', idx);
    if (f >= 0 && idx - f < 3000000) {
      try {
        var mp = /^\(function\(([^)]*)\)\s*\{\s*return\s*/.exec(text.slice(f, f + 400));
        if (mp) {
          var r = jsCti(text, f + mp[0].length);
          if (r.i > idx) {
            var j = r.i;
            while (/[\s;}]/.test(text.charAt(j)) && text.charAt(j) !== '(') j++;
            var env = {}, jmena = mp[1].split(',').map(function (x) { return x.trim(); }).filter(Boolean);
            if (text.charAt(j) === '(') {
              j++;
              for (var n = 0; n < jmena.length; n++) {
                var a = jsCti(text, j); env[jmena[n]] = jsDosad(a.v, {}, 0); j = a.i;
                while (/[\s,]/.test(text.charAt(j))) j++;
              }
            }
            var v = jsDosad(r.v, env, 0);
            return v && v.data ? v.data : v;
          }
        }
      } catch (e) { /* zkusit jen příspěvky */ }
    }
    try { return { postsPage: jsDosad(jsCti(text, idx + 'postsPage:'.length).v, {}, 0) }; } catch (e2) { return null; }
  }
  /* Stránka bez <article class="post">, ale s daty v skriptu (Okoun
     dosílá příspěvky až skriptem) → doplnit příspěvky z dat. */
  function strankaDoplnZDat(text) {
    if (/<article[^>]*class="[^"]*\bpost\b/.test(text) || text.indexOf('postsPage:') < 0) return text;
    var d = stranaDataZeSkriptu(text);
    if (!d) return text;
    var umele = dataNaHtml([d], '');
    var telo = umele.slice(umele.indexOf('<body'), umele.lastIndexOf('</body>'));
    telo = telo.slice(telo.indexOf('>') + 1);
    var k = text.lastIndexOf('</body>');
    return k > 0 ? text.slice(0, k) + '<div class="hbx-z-dat" hidden>' + telo + '</div>' + text.slice(k) : text + telo;
  }
  function dataNaHtml(uzly, url) {
    var skript = uzly.map(function (d) { return '{type:"data",data:' + jsLiteral(d) + '}'; }).join(',\n');
    var telo = [], klub = null, tema = null, kluby = [], podtemata = [], posty = [];
    uzly.forEach(function (d) {
      dataProjdi(d, function (o, klic) {
        if (Array.isArray(o)) return;
        if (!klub && klic === 'board' && o.slug && o.name && ('articlesCount' in o || 'htmlWelcomeMsg' in o || 'accessMode' in o)) klub = o;
        if (klic === 'postsPage' && Array.isArray(o.posts)) posty = posty.concat(o.posts);
        if (o.slug && o.name && ('articlesCount' in o || 'lastPosted' in o) && klic !== 'board') kluby.push(o);
        if (!tema && klic === 'topic' && o.id != null && o.name && !klub) tema = o;
        if (/^(children|subtopics|subTopics|childTopics|topics)$/.test(klic || '') && o.id != null && o.name && !o.slug) podtemata.push(o);
      });
    });
    if (klub) {
      var cesta = [], t = klub.topic;
      for (var n = 0; t && n < 8; n++) { cesta.unshift(t); t = t.parent; }
      telo.push('<div class="board-header"><h1>' + hx(klub.name) + '</h1>' +
        (cesta.length ? '<nav class="topic-path">' + cesta.map(function (x) { return '<a href="/topics/' + hx(x.id) + '">' + hx(x.name) + '</a>'; }).join('') + '</nav>' : '') +
        '<div class="welcome-section">' + (klub.htmlWelcomeMsg || '') + '</div></div>');
    } else if (tema) telo.push('<div class="topic-boards"><h1>' + hx(tema.name) + '</h1></div>');
    if (kluby.length) {
      telo.push('<div class="topic-boards">' + kluby.map(function (b) {
        return '<a class="row" href="/boards/' + hx(b.slug) + '"><span class="name">' + hx(b.name) + '</span>' +
          (b.lastPosted ? '<time datetime="' + hx(b.lastPosted) + '"></time>' : '') +
          (b.articlesCount != null ? '<span class="posts-count">' + hx(b.articlesCount) + '</span>' : '') + '</a>';
      }).join('') + '</div>');
    }
    if (podtemata.length) telo.push('<aside class="topic-sidebar">' + podtemata.map(function (x) { return '<a href="/topics/' + hx(x.id) + '">' + hx(x.name) + '</a>'; }).join('') + '</aside>');
    posty.forEach(function (q) {
      if (!q || q.isDeleted || q.hiddenByBlock || q.ignoredByMe) return;
      var au = q.author || {}, login = au.login || '';
      var rodic = q.parent && q.parent.author && q.parent.author.login;
      var obr = (q.images || []).concat(q.hotlinkedImages || []).map(function (i) { return i && (i.src || i.url) ? '<img src="' + hx(i.src || i.url) + '"' + (i.width ? ' width="' + hx(i.width) + '"' : '') + '>' : ''; }).join('');
      telo.push('<article class="post" id="p' + hx(q.id) + '" data-post-id="' + hx(q.id) + '" data-thread-id="' + hx(q.rootId || q.id) + '">' +
        '<header class="post-header"><span class="avatar-trigger" aria-label="Profil uživatele ' + hx(login) + '"><span class="avatar">' +
        (au.iconUrl ? '<img src="' + hx(au.iconUrl) + '">' : '') + '</span></span><span class="author">' + hx(login) + '</span>' +
        (rodic ? '<span class="reply-ref"><a class="reply-link" href="#p' + hx(q.parent.id) + '">Reakce na <strong>' + hx(rodic) + '</strong></a></span>' : '') +
        '<time datetime="' + hx(q.posted) + '"></time></header>' +
        '<div class="body">' + (q.htmlBody || ('<div class="html-body">' + hx(q.body || '') + '</div>')) + obr + '</div></article>');
    });
    return '<!doctype html><html><head><title>okoun data</title><script>window.__hbxData=[' + skript + '];</script></head><body data-hbx-zdroj="data">' + telo.join('\n') + '</body></html>';
  }
  function strankaData(url) {
    var adresa = strankaDataUrl(url);
    if (!adresa) return Promise.reject(new Error('bez datové cesty'));
    return strankaFetch(adresa, { credentials: 'include', cache: 'no-store', headers: { 'Accept': 'application/json, application/x-ndjson, */*' } }).then(function (r) {
      if (!r.ok) throw new Error('data HTTP ' + r.status);
      return r.text();
    }).then(function (t) {
      var radky = String(t || '').split('\n').filter(function (x) { return x.trim(); });
      var hlava = JSON.parse(radky[0]);
      if (hlava.type === 'redirect') throw new Error('přesměrování');
      if (hlava.type !== 'data' || !Array.isArray(hlava.nodes)) throw new Error('data: ' + (hlava.type || '?'));
      var uzly = hlava.nodes.filter(function (n) { return n && n.type === 'data' && Array.isArray(n.data); }).map(function (n) { return devalueRozbal(n.data); });
      // streamovaná data (příspěvky posílá Okoun až za hlavičkou jako „chunk“)
      var sliby = {};
      radky.slice(1).forEach(function (r) {
        try { var c = JSON.parse(r); if (c && c.type === 'chunk' && c.data) sliby[c.id] = devalueRozbal(c.data); } catch (e) { /* nic */ }
      });
      uzly = uzly.map(function (u) { return dataDosadSliby(u, sliby, 0); });
      return dataNaHtml(uzly, url);
    });
  }
  /* 🩺 Test stahování: vyzkouší všechny cesty na aktuálním klubu a ukáže
     jeden řádek, který jde zkopírovat a poslat. Nic neukládá. */
  function testStahovani() {
    var stare = document.querySelector('.hbx-diag');
    if (stare) stare.remove();
    var m = /^\/boards\/([^/?#]+)/.exec(location.pathname);
    var url = m ? '/boards/' + m[1] : '/';
    var karta = el('section', 'hbx-diag hbx-plovouci');
    karta.setAttribute('role', 'dialog');
    karta.appendChild(el('b', 'hbx-diag__titul', '🩺 Test stahování · skript ' + VERZE));
    var seznam = el('ol', 'hbx-diag__seznam');
    karta.appendChild(seznam);
    var radek = el('p', 'hbx-diag__radek', '');
    karta.appendChild(radek);
    var dole = el('div', 'hbx-diag__dole');
    var kopie = tlacitko('hbx-diag__btn', '⧉ Zkopírovat výsledek', 'Zkopírovat jako text a poslat', function () {
      var t = radek.textContent;
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { kopie.textContent = '✓ zkopírováno'; }, function () {
        var r = document.createRange(); r.selectNodeContents(radek); var sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
      });
    });
    dole.appendChild(kopie);
    dole.appendChild(tlacitko('hbx-diag__btn', '× Zavřít', 'Zavřít', function () { karta.remove(); }));
    karta.appendChild(dole);
    document.body.appendChild(karta);
    var vysledky = [];
    function zapis(nazev, text, ok) {
      var li = el('li', 'hbx-diag__bod' + (ok ? ' hbx-diag__bod--ok' : ' hbx-diag__bod--chyba'), (ok ? '✓ ' : '✗ ') + nazev + ': ' + text);
      seznam.appendChild(li);
      vysledky.push(nazev + '=' + (ok ? 'OK' : 'X') + '(' + text + ')');
      radek.textContent = 'okoun-kapybara ' + VERZE + ' · ' + (/(Firefox|Chrome)\/\d+/.exec(navigator.userAgent) || ['jiný prohlížeč'])[0] + ' · ' + url.replace(/^\/boards\//, '') + ' · ' + vysledky.join(' · ');
    }
    function pokus(nazev, fn) {
      return function () {
        var t0 = Date.now();
        return Promise.resolve().then(fn).then(function (x) { zapis(nazev, x + ', ' + (Date.now() - t0) + ' ms', true); }, function (e) { zapis(nazev, String(e && e.message || e).slice(0, 90), false); });
      };
    }
    function html(r) {
      return r.text().then(function (t) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        if (strankaJeOvereni(t)) throw new Error('ověření Cloudflare');
        var hned = (t.match(/<article[^>]*class="[^"]*\bpost\b/g) || []).length;
        var d = new DOMParser().parseFromString(strankaDoplnZDat(t), 'text/html');
        return 'HTTP ' + r.status + ', ' + $$('article.post', d).length + ' příspěvků' + (hned ? '' : ' (z dat)') + (t.indexOf('postsPage:') < 0 ? ', bez dat' : '');
      });
    }
    var hlavicky = { credentials: 'include', cache: 'no-store', headers: { 'Accept': 'text/html,application/xhtml+xml' } };
    var kroky = [
      pokus('stránka', function () { return strankaFetch(url, hlavicky).then(html); }),
      pokus('stránka bez přenosu', function () { return window.fetch(url, hlavicky).then(html); }),
      pokus('data aplikace', function () {
        if (!strankaDataUrl(url)) return 'nejde mimo klub';
        return strankaData(url).then(function (t) { return $$('article.post', new DOMParser().parseFromString(t, 'text/html')).length + ' příspěvků'; });
      }),
      pokus('skrytý rám', function () { return strankaRamem(url).then(function (t) { return $$('article.post', new DOMParser().parseFromString(t, 'text/html')).length + ' příspěvků'; }); })
    ];
    kroky.reduce(function (p, k) { return p.then(k); }, Promise.resolve()).then(function () {
      zapis('režim teď', strankaCesta(), true);
    });
  }
  function strankaCesta() { return strankaRezim === 'ram' ? 'skrytým rámem' : strankaRezim === 'data' ? 'daty aplikace' : 'přímo'; }
  function stahniStranku(url, volby) {
    // nepřihlášený: žádné jiné stránky Okouna (jen obnova té, na které právě je)
    if (ANONYM && url !== location.pathname + location.search) {
      return Promise.resolve({ ok: false, status: 0, chyba: 'nepřihlášený', text: function () { return Promise.resolve(''); } });
    }
    return Promise.resolve().then(function () { return strankaJadro(url, volby); }).then(function (r) {
      if (r && r.ok) strankaDiag.ok++; else { strankaDiag.chyby++; strankaDiag.posledni = url.replace(/^\/boards\//, '') + ': HTTP ' + (r ? r.status : '?') + (r && r.chyba ? ' · ' + r.chyba : ''); }
      strankaDiag.cesta = strankaRezim;
      return r;
    }, function (e) { strankaDiag.chyby++; strankaDiag.posledni = url.replace(/^\/boards\//, '') + ': ' + (e && e.message || e); throw e; });
  }
  function strankaJadro(url, volby) {
    function obal(text) {
      try { text = strankaDoplnZDat(text); } catch (e) { /* nic */ }
      return { ok: true, status: 200, cesta: strankaRezim, text: function () { return Promise.resolve(text); } };
    }
    function zaloha(status, jinak) {
      // nejdřív datová cesta (jako aplikace), pak skrytý rám
      return strankaData(url).then(function (t) { strankaRezim = 'data'; return obal(t); }, function (e1) {
        return strankaRamem(url).then(function (t) { strankaRezim = 'ram'; return obal(t); }, function (e2) {
          return jinak || { ok: false, status: status, chyba: (e1 && e1.message ? e1.message + ' · ' : '') + (e2 && e2.message || ''), text: function () { return Promise.resolve(''); } };
        });
      });
    }
    if (strankaRezim === 'data' && strankaDataUrl(url)) return strankaData(url).then(obal, function () { return zaloha(403); });
    if (strankaRezim === 'ram') return strankaRamem(url).then(obal, function () { return zaloha(403); });
    return strankaFetch(url, { credentials: 'include', cache: (volby && volby.cache) || 'default', headers: { 'Accept': 'text/html,application/xhtml+xml' } })
      .then(function (r) {
        if (r.ok) return r.text().then(function (t) {
          if (!strankaJeOvereni(t)) return obal(t);
          return zaloha(403);
        });
        if (r.status === 403 || r.status === 503 || r.status === 429) return zaloha(r.status);
        return r;
      });
  }

  /* SOUKROMÍ: klub s omezeným vstupem (accessMode jiný než OPEN, nebo bez
     práva číst) se nikde neukazuje obsahem – žádné výstřižky, tváře, emoce
     ani okouni a odkazy v síti; nanejvýš název s 🔒. Jeho data se neukládají
     a co už uložené bylo, se smaže. Seznam takových klubů: hbx2-omezene. */
  function klubOmezenyText(text, slug) {
    text = String(text || '');
    var b = text.indexOf('board:{board:{');
    if (b < 0) b = text.indexOf('board:{');
    if (b < 0) return false;
    var konec = text.indexOf('postsPage:', b);
    var usek = text.slice(b, konec > b && konec - b < 60000 ? konec : b + 15000);
    if (slug && usek.slice(0, 5000).toLowerCase().indexOf('slug:"' + String(slug).toLowerCase() + '"') < 0) return false;   // data jiného klubu (navigace v aplikaci)
    var m = /[{,]accessMode:"([A-Za-z_]+)"/.exec(usek);
    if (!m && !/[{,]canRead:/.test(usek)) return false;
    // jen ke čtení (nelze psát, číst lze) NENÍ omezený vstup
    if (m && !/^(OPEN|PUBLIC|READ_?ONLY|READONLY|READ)$/i.test(m[1]) && !/READ.?ONLY/i.test(m[1])) return true;
    return /[{,]canRead:false/.test(usek);
  }
  function klubOmezenyDok(d, slug) {
    if (!d) return false;
    return klubOmezenyText($$('script', d).map(function (s) { return s.textContent; }).join('\n'), slug);
  }
  var omezenyTadyCache = { cesta: '', v: false };
  function omezenyTady() {
    if (!jeKlub()) return false;
    var c = location.pathname.split('/').slice(0, 3).join('/');
    if (omezenyTadyCache.cesta !== c) {
      omezenyTadyCache = { cesta: c, v: klubOmezenyDok(document, sitSlug()) || jeOmezeny(sitSlug()) };
      if (omezenyTadyCache.v) omezeneOznac(sitSlug());
    }
    return omezenyTadyCache.v;
  }
  try { if (localStorage.getItem('hbx2-omezene-v') !== '2') { localStorage.removeItem('hbx2-omezene'); localStorage.setItem('hbx2-omezene-v', '2'); } } catch (e) { /* nic */ }   // 0.35 mohla omylem zařadit kluby jen ke čtení
  function omezene() { return nacti('hbx2-omezene', {}) || {}; }
  function jeOmezeny(slug) { return !!(slug && omezene()[String(slug).toLowerCase()]); }
  function omezeneOznac(slug) {
    if (!slug) return;
    slug = String(slug).toLowerCase();
    var o = omezene();
    var novy = !o[slug];
    o[slug] = Date.now();
    uloz('hbx2-omezene', o);
    if (!novy) return;
    // co už bylo uložené, pryč
    try {
      var v = nacti('hbx2-prit-vys', {}) || {}; if (v[slug]) { delete v[slug]; uloz('hbx2-prit-vys', v); }
      if (typeof pritVys === 'object' && pritVys && pritVys[slug]) delete pritVys[slug];
      var hl = nacti('hbx2-sit-hl', {}) || {}; if (hl[slug]) { delete hl[slug]; uloz('hbx2-sit-hl', hl); }
      var tv = nacti('hbx2-tvare4', {}) || {}; if (tv[slug]) { delete tv[slug]; uloz('hbx2-tvare4', tv); }
      var sc = nacti('hbx2-sit', {}) || {}; var sk = sc['k:' + slug];
      if (sk) { sc['k:' + slug] = { t: sk.t, n: sk.n, c: sk.c, p: sk.p, tema: sk.tema || [], l: [], omezeny: 1 }; uloz('hbx2-sit', sc); }
      var em = nacti('hbx2-emo-pamet', {}) || {}, zmena = false;
      Object.keys(em).forEach(function (n) { if (em[n].s2 === slug) { delete em[n]; zmena = true; } });
      if (zmena) { uloz('hbx2-emo-pamet', em); if (typeof emoPametData === 'object') emoPametData = null; }
    } catch (e) { /* nic */ }
  }

  var odlozene = {};
  function prepniDiskretni() {
    DISKRETNI = !DISKRETNI;
    try {
      if (DISKRETNI) {
        localStorage.setItem('hbx2-diskretni', '1');
        OSOBNI_KLICE.forEach(function (k) { localStorage.removeItem(k); });
      } else localStorage.removeItem('hbx2-diskretni');
    } catch (e) { /* nic */ }
    oznam(DISKRETNI ? '🕶 Diskrétní režim zapnut – údaje o lidech smazány, stránka se načte znovu.' : 'Diskrétní režim vypnut – stránka se načte znovu.');
    setTimeout(function () { location.reload(); }, 900);
  }
  function ulozPozdeji(klic, fn) {      // nezapisovat při každém pohybu myši
    clearTimeout(odlozene[klic]);
    odlozene[klic] = setTimeout(fn, 300);
  }

  // Přechod na jinou stránku tak, jak to dělá sama aplikace (bez načtení celé stránky)
  function jdiNa(href) {
    var a = el('a');
    a.href = href;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  // Krátké oznámení dole
  var toastCas = null;
  function oznam(text) {
    var t = $('.hbx-toast');
    if (!t) { t = el('div', 'hbx-toast'); t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = text;
    t.classList.add('hbx-toast--on');
    clearTimeout(toastCas);
    toastCas = setTimeout(function () { t.classList.remove('hbx-toast--on'); }, 3200);
  }

  /* ======================================================================
     ZÁKLAD PLOVOUCÍHO OKNA (vlákna, videa, koncepty)
     - přesun za lištu (myš, pero i prst)
     - vpředu je vždy okno, se kterým jsi naposledy pracoval
       (CSS mu dá výraznější stín, ostatní jsou o kousek „vzadu“)
     ====================================================================== */
  var vrchol = 1300;
  function dopredu(okno) {
    $$('.hbx-vpredu').forEach(function (x) { if (x !== okno) x.classList.remove('hbx-vpredu'); });
    okno.classList.add('hbx-vpredu');
    okno.style.zIndex = String(++vrchol);
  }
  function omez(okno) {                   // okno nesmí utéct z obrazovky
    var r = okno.getBoundingClientRect();
    var x = Math.min(Math.max(r.left, 8 - r.width + 120), window.innerWidth - 120);
    var y = Math.min(Math.max(r.top, 8), window.innerHeight - 40);
    if (x !== r.left) okno.style.left = x + 'px';
    if (y !== r.top) okno.style.top = y + 'px';
  }
  // Předci s transform/filter/contain by „chytili“ position:fixed –
  // dokud okno visí, CSS jim tyto vlastnosti vypne (třída hbx-odblok).
  function odblokujPredky(prvek) {
    for (var p = prvek.parentElement; p && p !== html; p = p.parentElement) {
      var cs = getComputedStyle(p);
      if (cs.transform !== 'none' || cs.filter !== 'none' ||
          (cs.backdropFilter && cs.backdropFilter !== 'none') ||
          (cs.contain && cs.contain !== 'none') ||
          (cs.containerType && cs.containerType !== 'normal') ||
          (cs.perspective && cs.perspective !== 'none') ||
          (cs.contentVisibility && cs.contentVisibility === 'auto') ||
          /transform|filter|perspective/.test(cs.willChange || '')) {
        p.classList.add('hbx-odblok');
      }
    }
  }
  function uklidOdblokovani() {
    if ($('.hbx-plovouci')) return;
    $$('.hbx-odblok').forEach(function (p) { p.classList.remove('hbx-odblok'); });
  }

  function udelejTahatelne(okno, lista, poPresunu) {
    lista.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || e.target.closest('button, a, input, textarea')) return;
      e.preventDefault();
      dopredu(okno);
      var r = okno.getBoundingClientRect();
      var dx = e.clientX - r.left, dy = e.clientY - r.top;
      html.classList.add('hbx-tahani');            // iframy po dobu tahu nesmí brát myš
      try { lista.setPointerCapture(e.pointerId); } catch (err) { /* starší prohlížeč */ }
      function pohyb(ev) {
        okno.style.left = Math.round(ev.clientX - dx) + 'px';
        okno.style.top = Math.round(ev.clientY - dy) + 'px';
      }
      function konec() {
        lista.removeEventListener('pointermove', pohyb);
        lista.removeEventListener('pointerup', konec);
        lista.removeEventListener('pointercancel', konec);
        html.classList.remove('hbx-tahani');
        omez(okno);
        if (poPresunu) poPresunu();
      }
      lista.addEventListener('pointermove', pohyb);
      lista.addEventListener('pointerup', konec);
      lista.addEventListener('pointercancel', konec);
    });
    okno.addEventListener('pointerdown', function () { dopredu(okno); }, true);
    okno.addEventListener('focusin', function () { dopredu(okno); });
  }

  // Vlastní úchyt pro změnu velikosti (u videí; přes iframe nativní úchyt nefunguje)
  function pridejUchyt(okno, pomer, poZmene) {
    var u = el('span', 'hbx-uchyt');
    u.setAttribute('aria-hidden', 'true');
    u.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      e.preventDefault(); e.stopPropagation();
      dopredu(okno);
      var r = okno.getBoundingClientRect();
      var sx = e.clientX, sw = r.width, sy = e.clientY, sh = r.height;
      html.classList.add('hbx-tahani');
      try { u.setPointerCapture(e.pointerId); } catch (err) { /* nic */ }
      function pohyb(ev) {
        var w = Math.max(220, sw + ev.clientX - sx);
        okno.style.width = Math.round(w) + 'px';
        if (!pomer) okno.style.height = Math.round(Math.max(120, sh + ev.clientY - sy)) + 'px';
      }
      function konec() {
        u.removeEventListener('pointermove', pohyb);
        u.removeEventListener('pointerup', konec);
        html.classList.remove('hbx-tahani');
        if (poZmene) poZmene();
      }
      u.addEventListener('pointermove', pohyb);
      u.addEventListener('pointerup', konec);
    });
    okno.appendChild(u);
    return u;
  }

  /* ======================================================================
     LIŠTA (dok) – sbalená okna, připnutá vlákna z jiných stránek, koncepty
     Pevně u pravé hrany okna vpravo dole (od 1200 px), jinak dole.
     ====================================================================== */
  function vykresliDok() {
    if (ANONYM) { var d0 = $('.hbx-dok'); if (d0) d0.remove(); return; }   // nepřihlášený: kolečka (názvy vláken) neukazovat
    var polozky = [];
    var okna = nacti('hbx2-okna', {});
    var zmena = false;
    Object.keys(okna).forEach(function (k) {
      var o = okna[k];
      // oprava: skripty 0.34–0.49 omylem ukládaly místo adresy prázdný objekt
      if (typeof o.stranka !== 'string') { o.stranka = k.split('|')[0]; zmena = true; }
      var tady = o.stranka.split('?')[0] === location.pathname && document.getElementById(o.id);
      // příznaky kolečka: počet reakcí, nové od posledního rozbalení, nálada vlákna
      var sec = tady && tady.closest('section.thread');
      if (sec) {
        var f = dokFakta(sec);
        if (f.n !== o.n || f.emo !== o.emo || f.posl !== o.posl) { o.n = f.n; o.emo = f.emo; o.posl = f.posl; zmena = true; }
        if (o.videno == null || !o.sbalene && o.videno !== o.n) { o.videno = o.n; zmena = true; }
      }
      if (tady && !o.sbalene) return;              // visí na obrazovce, do lišty nepatří
      var reakce = o.n ? o.n - 1 : null, nove = o.n && o.videno != null ? Math.max(0, o.n - o.videno) : 0;
      var emoN = o.emo && typeof EMO_MAPA !== 'undefined' && EMO_MAPA && EMO_MAPA[o.emo];
      var radky = [
        (o.autor ? o.autor + ': ' : '') + (o.titul || 'vlákno'),
        'Klub: ' + (o.klub || o.stranka) + (tady ? '' : ' (jiná stránka)'),
        reakce == null ? 'Počet reakcí zjistím, až vlákno uvidím.' :
          ((reakce ? reakce + ' ' + (reakce <= 4 ? 'reakce' : 'reakcí') : 'zatím bez reakcí') +
           (nove ? ' · ' + nove + ' ' + (nove === 1 ? 'nová' : nove <= 4 ? 'nové' : 'nových') + ' od sbalení' : '') +
           (o.posl ? ' · poslední ' + o.posl : '')),
        emoN ? 'Nálada vlákna: ' + emoN.z + ' ' + emoN.n + ' (barva prstenu)' : '',
        tady ? 'Klik = rozbalit · × = odepnout' : 'Klik = přejít do klubu a otevřít · × = odepnout'
      ];
      polozky.push({
        druh: 'vlakno', ikona: '📌', klic: k,
        text: (o.autor ? o.autor + ': ' : '') + (o.titul || 'vlákno'),
        popis: radky.filter(Boolean).join('\n'),
        jinde: !tady, autor: o.autor, cislo: reakce, nove: nove, emo: emoN ? o.emo : null,
        info: [o.klub || '', !reakce ? '' : reakce + ' ↩' + (nove ? ' (+' + nove + ')' : ''), emoN ? emoN.z + ' ' + emoN.n : ''].filter(Boolean).join(' · ')
      });
    });
    if (zmena) uloz('hbx2-okna', okna);
    var konc = nacti('hbx2-koncepty', {}), zmenaK = false;
    Object.keys(konc).forEach(function (k) {
      var c = konc[k];
      if (typeof c.stranka !== 'string') { c.stranka = c.postId && document.getElementById(c.postId) ? stranka() : '/'; zmenaK = true; }
      if (!c.sbalene && $('.hbx-koncept[data-hbx-id="' + k + '"]')) return;
      polozky.push({
        druh: 'koncept', ikona: '✎', klic: k,
        text: (c.autor ? 'pro ' + c.autor + ': ' : 'nový: ') + (zkrat(c.text, 40) || 'prázdný koncept'),
        popis: ['✎ Rozepsaná odpověď' + (c.autor ? ' pro ' + c.autor : ''),
          (c.text || '').length + ' znaků' + (c.text ? ': „' + zkrat(c.text, 60) + '“' : ''),
          'Klik = otevřít · × = zahodit'].join('\n'),
        autor: c.autor || '✎'
      });
    });

    if (zmenaK) uloz('hbx2-koncepty', konc);
    var dok = $('.hbx-dok');
    if (!dok) {
      dok = el('nav', 'hbx-dok');
      dok.setAttribute('aria-label', 'Sbalená a připnutá okna');
      document.body.appendChild(dok);
    }
    var podpis = JSON.stringify(polozky);
    if (dok.getAttribute('data-podpis') === podpis) { omezDok(); return; }
    dok.setAttribute('data-podpis', podpis);
    dok.textContent = '';
    dok.hidden = !polozky.length;
    polozky.forEach(function (p) {
      var b = el('button', 'hbx-dok__polozka hbx-dok__polozka--' + p.druh + (p.jinde ? ' hbx-dok__polozka--jinde' : ''));
      b.type = 'button';
      b.title = p.popis;
      b.setAttribute('aria-label', p.popis.replace(/\n/g, '. '));
      b.style.setProperty('--hbx-h', odstin(p.autor || p.text));
      var eo = p.emo && typeof EMO_ODSTIN !== 'undefined' && EMO_ODSTIN && EMO_ODSTIN[p.emo];
      if (eo) { b.style.setProperty('--hbx-dok-eh', eo[0]); b.style.setProperty('--hbx-dok-es', eo[1] + '%'); b.setAttribute('data-hbx-dok-emo', p.emo); }
      b.appendChild(el('span', 'hbx-dok__ikona', p.ikona));
      b.appendChild(el('span', 'hbx-dok__pismeno', (p.autor || '?').charAt(0).toUpperCase()));
      if (p.cislo || p.nove) {
        var c = el('span', 'hbx-dok__cislo' + (p.nove ? ' hbx-dok__cislo--nove' : ''), p.nove ? '+' + p.nove : String(p.cislo));
        c.setAttribute('aria-hidden', 'true');
        b.appendChild(c);
      }
      var tx = el('span', 'hbx-dok__text', p.text);
      if (p.info) tx.appendChild(el('small', 'hbx-dok__info', p.info));
      b.appendChild(tx);
      b.addEventListener('click', function () {
        if (p.druh === 'vlakno') obnovVlakno(p.klic); else otevriKoncept(p.klic);
      });
      var x = tlacitko('hbx-dok__zrus', '×', p.druh === 'vlakno' ? 'Odepnout vlákno' : 'Zahodit koncept', function () {
        if (p.druh === 'vlakno') odepniVlakno(p.klic);
        else zahodKoncept(p.klic);
      });
      var obal = el('span', 'hbx-dok__obal');
      obal.appendChild(b);
      obal.appendChild(x);
      dok.appendChild(obal);
    });
    omezDok();
  }

  // Kolečka se zalamují jen v prostoru obsahu (mezi levým panelem / seznamem
  // klubů a pravým pruhem) a zaberou nejvýš dva řádky; zbytek schová „+N“.
  function omezDok() {
    var dok = $('.hbx-dok');
    if (!dok || dok.hidden) return;
    var sh = $('.🐟-main > .🐟-shell') || $('.🐟-main');
    if (sh && html.getAttribute('data-ui-mode') !== 'legacy') {
      var l = Math.max(12, Math.round(sh.getBoundingClientRect().left)) + 'px';
      if (dok.style.getPropertyValue('--hbx-dok-l') !== l) dok.style.setProperty('--hbx-dok-l', l);
    }
    // spodní lišta Okounu (úzké okno): kolečka nad ní
    var nav = $('.mobile-bottom-nav'), nb = '';
    if (nav) { var nr = nav.getBoundingClientRect(); if (nr.height && nr.top < innerHeight) nb = Math.round(innerHeight - nr.top + 8) + 'px'; }
    if (dok.style.getPropertyValue('--hbx-dok-b') !== nb) { if (nb) dok.style.setProperty('--hbx-dok-b', nb); else dok.style.removeProperty('--hbx-dok-b'); }
    var obaly = $$(':scope > .hbx-dok__obal', dok);
    var dalsi = $(':scope > .hbx-dok__dalsi', dok);
    var prvni = obaly[0] && obaly[0].getBoundingClientRect().width || 44;
    var naRadek = Math.max(1, Math.floor((dok.getBoundingClientRect().width + 8) / (prvni + 8)));
    var max = naRadek * 2;
    var vse = dok.classList.contains('hbx-dok--vse');
    var skryto = obaly.length > max ? obaly.length - (max - 1) : 0;
    obaly.forEach(function (o, i) {
      var h = !vse && skryto > 0 && i >= max - 1;
      if (o.hidden !== h) o.hidden = h;
    });
    if (!skryto) { if (dalsi) dalsi.remove(); return; }
    if (!dalsi) {
      dalsi = tlacitko('hbx-dok__dalsi', '', '', function () { dok.classList.toggle('hbx-dok--vse'); omezDok(); });
      dok.appendChild(dalsi);
    } else if (dalsi.nextSibling) dok.appendChild(dalsi);
    nastavText(dalsi, vse ? '−' : '+' + skryto);
    nastavPopis(dalsi, vse ? 'Sbalit odložená vlákna do dvou řad' : 'Ukázat další odložená vlákna (' + skryto + ')');
  }

  // Fakta pro kolečko v liště: počet příspěvků, nálada (z tónů), čas poslední reakce
  function dokFakta(sec) {
    var posty = $$('article.post', sec), posl = 0;
    $$('time[datetime]', sec).forEach(function (t) {
      if (t.closest('.reply-ref')) return;
      var d = Date.parse(t.getAttribute('datetime')); if (d > posl) posl = d;
    });
    var emo = sec.getAttribute('data-hbx-vlakno-emo');
    if (!emo && typeof EMO_ODSTIN !== 'undefined' && EMO_ODSTIN) {
      var pr = emoPrevlada(posty); emo = pr ? pr.k : null;
    }
    var dt = posl ? new Date(posl) : null;
    var dnes = dt && dt.toDateString() === new Date().toDateString();
    return {
      n: posty.length, emo: emo || null,
      posl: dt ? (dnes ? '' : dt.getDate() + '. ' + (dt.getMonth() + 1) + '. ') + dt.getHours() + ':' + ('0' + dt.getMinutes()).slice(-2) : null
    };
  }

  /* ======================================================================
     MODUL: VLÁKNA JAKO PLOVOUCÍ OKNA
     ====================================================================== */
  function idVlakna(sec) {
    var a = $('article.post[id]', sec);
    return a ? a.id : null;
  }
  function popisVlakna(sec) {
    var prvni = $('article.post', sec);
    var av = prvni && $('.avatar-trigger[aria-label]', prvni);
    var autor = av ? av.getAttribute('aria-label').replace(/^Profil uživatele\s*/, '') : '';
    var h2 = prvni && $('.post-main > h2', prvni);
    var telo = prvni && $('.body', prvni);
    var titul = zkrat(h2 ? h2.textContent : (telo ? telo.textContent : ''), 60) || (telo && $('img', telo) ? '🖼 obrázek' : 'vlákno');
    var klub = $('.board-header h1');
    return { autor: autor, titul: titul, klub: klub ? zkrat(klub.textContent, 40) : '' };
  }
  function klicVlakna(id) { return location.pathname + '|' + id; }

  function vytahniVlakno(sec, stav) {
    if (sec.classList.contains('hbx-okno')) return;
    var id = idVlakna(sec);
    if (!id) return;
    var klic = klicVlakna(id);
    var okna = nacti('hbx2-okna', {});
    var p = popisVlakna(sec);
    var pocet = $$('.hbx-okno').length;
    var w = Math.min(560, Math.round(window.innerWidth * 0.36));
    var h = Math.min(680, Math.round(window.innerHeight * 0.72));
    stav = stav || okna[klic] || {};
    stav = {
      id: id, stranka: stranka(), klub: p.klub, autor: p.autor, titul: p.titul,
      x: stav.x != null ? stav.x : xVpravo(w, 28) - pocet * 30,
      y: stav.y != null ? stav.y : 70 + pocet * 30,
      w: stav.w || w, h: stav.h || h, sbalene: !!stav.sbalene, cas: Date.now(),
      n: stav.n, videno: stav.videno, emo: stav.emo, posl: stav.posl
    };
    okna[klic] = stav;
    uloz('hbx2-okna', okna);

    // Na původním místě zůstane tenký „stín“ s možností vlákno vrátit
    var misto = el('div', 'hbx-misto');
    misto.setAttribute('data-hbx-pro', id);
    misto.appendChild(el('span', 'hbx-misto__text', (p.autor ? p.autor + ': ' : '') + p.titul + ' – visí v okně'));
    misto.appendChild(tlacitko('hbx-misto__zpet', 'vrátit sem', 'Vrátit vlákno na místo', function () { vratVlakno(klic); }));
    sec.parentNode.insertBefore(misto, sec);

    odblokujPredky(sec);
    sec.classList.add('hbx-okno', 'hbx-plovouci');
    sec.setAttribute('data-hbx-id', id);
    sec.setAttribute('role', 'dialog');
    sec.setAttribute('aria-label', 'Vlákno v okně: ' + p.titul);
    sec.style.left = stav.x + 'px';
    sec.style.top = stav.y + 'px';
    sec.style.width = stav.w + 'px';
    sec.style.height = stav.h + 'px';

    var lista = el('div', 'hbx-okno__lista');
    lista.appendChild(el('span', 'hbx-okno__titul', (p.autor ? p.autor + ' · ' : '') + p.titul));
    lista.appendChild(tlacitko('hbx-okno__btn', '–', 'Sbalit do lišty', function () { sbalVlakno(klic, true); }));
    lista.appendChild(tlacitko('hbx-okno__btn', '×', 'Vrátit vlákno na místo', function () { vratVlakno(klic); }));
    sec.insertBefore(lista, sec.firstChild);
    udelejTahatelne(sec, lista, function () { ulozGeometrii(sec, klic); });

    // Velikost mění nativní úchyt v rohu (CSS resize); ukládáme ji průběžně
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(function () { ulozPozdeji(klic, function () { ulozGeometrii(sec, klic); }); });
      ro.observe(sec);
      sec._hbxRo = ro;
    }
    if (stav.sbalene) sec.classList.add('hbx-okno--sbalene'); else dopredu(sec);
    omez(sec);
    vykresliDok();
  }

  function ulozGeometrii(sec, klic) {
    if (!sec.classList.contains('hbx-okno') || sec.classList.contains('hbx-okno--sbalene')) return;
    var okna = nacti('hbx2-okna', {});
    if (!okna[klic]) return;
    var r = sec.getBoundingClientRect();
    okna[klic].x = Math.round(r.left); okna[klic].y = Math.round(r.top);
    okna[klic].w = Math.round(r.width); okna[klic].h = Math.round(r.height);
    uloz('hbx2-okna', okna);
  }

  function najdiOkno(klic) {
    var id = klic.split('|')[1];
    var a = document.getElementById(id);
    return a ? a.closest('section.thread') : null;
  }

  function vratVlakno(klic, nechatVPameti) {
    var sec = najdiOkno(klic);
    if (sec) {
      sec.classList.remove('hbx-okno', 'hbx-plovouci', 'hbx-okno--sbalene', 'hbx-vpredu');
      sec.removeAttribute('role'); sec.removeAttribute('aria-label'); sec.removeAttribute('data-hbx-id');
      ['left', 'top', 'width', 'height', 'zIndex'].forEach(function (v) { sec.style[v] = ''; });
      if (!sec.getAttribute('style')) sec.removeAttribute('style');
      var l = $('.hbx-okno__lista', sec); if (l) l.remove();
      if (sec._hbxRo) { sec._hbxRo.disconnect(); sec._hbxRo = null; }
      var m = $('.hbx-misto[data-hbx-pro="' + klic.split('|')[1] + '"]'); if (m) m.remove();
    }
    if (!nechatVPameti) {
      var okna = nacti('hbx2-okna', {});
      delete okna[klic];
      uloz('hbx2-okna', okna);
    }
    uklidOdblokovani();
    vykresliDok();
  }
  function odepniVlakno(klic) { vratVlakno(klic); oznam('Vlákno odepnuto.'); }

  function sbalVlakno(klic, sbalit) {
    var okna = nacti('hbx2-okna', {});
    if (!okna[klic]) return;
    okna[klic].sbalene = sbalit;
    uloz('hbx2-okna', okna);
    var sec = najdiOkno(klic);
    if (sec) {
      sec.classList.toggle('hbx-okno--sbalene', sbalit);
      if (!sbalit) { dopredu(sec); omez(sec); }
    }
    vykresliDok();
  }

  function obnovVlakno(klic) {
    var o = nacti('hbx2-okna', {})[klic];
    if (!o) return;
    var sec = najdiOkno(klic);
    if (sec) { sbalVlakno(klic, false); return; }
    // vlákno je na jiné stránce: přejdi tam, modul ho po načtení vytáhne
    o.sbalene = false;
    var okna = nacti('hbx2-okna', {}); okna[klic] = o; uloz('hbx2-okna', okna);
    jdiNa(o.stranka + '#' + o.id);
  }

  function prepniVlakno(sec) {
    if (!sec || !siroke()) return;
    var id = idVlakna(sec);
    if (!id) return;
    if (sec.classList.contains('hbx-okno')) vratVlakno(klicVlakna(id));
    else vytahniVlakno(sec);
  }

  /* ======================================================================
     SBALENÍ VLÁKEN DO LIŠT: ▁ v rohu vlákna (jednotlivě), ▤ v pruhu klubu
     nebo klávesa L (všechna najednou). Lišta = autor, čas, první řádek
     a počet příspěvků; klik na lištu vlákno rozbalí. Není to skrytí (×)
     Okouna – vlákno zůstává na místě, jen zabírá jeden řádek.
     ====================================================================== */
  function stavSbaleni() { return nacti('hbx2-sbaleni', { vse: false, vlakna: {} }); }
  function jeSbalene(id) {
    var st = stavSbaleni();
    return Object.prototype.hasOwnProperty.call(st.vlakna, id) ? !!st.vlakna[id] : !!st.vse;
  }
  function nastavSbaleni(id, hodnota) {
    var st = stavSbaleni();
    st.vlakna[id] = hodnota ? 1 : 0;
    var klice = Object.keys(st.vlakna);
    if (klice.length > 600) klice.slice(0, klice.length - 600).forEach(function (k) { delete st.vlakna[k]; });
    uloz('hbx2-sbaleni', st);
  }
  function pouzijSbaleni(sec, id) {
    var ano = jeSbalene(id) && !sec.classList.contains('hbx-okno');
    if (sec.classList.contains('hbx-sbaleno') !== ano) sec.classList.toggle('hbx-sbaleno', ano);
    var b = $(':scope > .hbx-sbal', sec);
    if (b) {
      nastavText(b, ano ? '▣' : '▁');
      nastavPopis(b, ano ? 'Rozbalit vlákno' : 'Sbalit vlákno do lišty (L = všechna)');
      if (b.getAttribute('aria-expanded') !== String(!ano)) b.setAttribute('aria-expanded', String(!ano));
    }
  }
  function pripravSbaleni(sec, id) {
    var pocet = $$(':scope > article.post', sec).length;
    if (sec.getAttribute('data-hbx-pocet') !== String(pocet)) sec.setAttribute('data-hbx-pocet', String(pocet));
    var znak = $(':scope > .hbx-sbal-pocet', sec);
    if (!znak) { znak = el('span', 'hbx-sbal-pocet'); znak.setAttribute('aria-hidden', 'true'); sec.insertBefore(znak, sec.firstChild); }
    var txt = pocet + (pocet === 1 ? ' příspěvek' : pocet < 5 ? ' příspěvky' : ' příspěvků');
    if (znak.textContent !== txt) znak.textContent = txt;
    if (!$(':scope > .hbx-sbal', sec)) {
      var b = tlacitko('hbx-sbal', '▁', 'Sbalit vlákno do lišty', function (e) {
        e.stopPropagation();
        nastavSbaleni(id, !sec.classList.contains('hbx-sbaleno'));
        pouzijSbaleni(sec, id);
      });
      sec.insertBefore(b, sec.firstChild);
      sec.addEventListener('click', function (e) {
        if (e.target.closest('a, button, input, textarea, select, label, [contenteditable="true"], video, iframe, .hbx-okno__lista')) return;
        if (sec.classList.contains('hbx-sbaleno')) {           // klik na lištu = rozbalit
          nastavSbaleni(id, false);
          pouzijSbaleni(sec, id);
          return;
        }
        if (!sec.classList.contains('hbx-rozlozeno') && $$(':scope > article.post', sec).length >= 3) sec.classList.add('hbx-rozlozeno');
      });
    }
    pouzijSbaleni(sec, id);
  }
  function prepniSbaleniVse(stav) {
    var vlakna = $$('.threads > section.thread');
    if (stav == null) stav = vlakna.some(function (sec) { return !sec.classList.contains('hbx-sbaleno') && !sec.classList.contains('hbx-okno'); });
    uloz('hbx2-sbaleni', { vse: !!stav, vlakna: {} });
    vlakna.forEach(function (sec) { var id = idVlakna(sec); if (id) pouzijSbaleni(sec, id); });
    var b = $('.hbx-sbal-vse'); if (b) b.setAttribute('aria-pressed', String(!!stav));
    oznam(stav ? 'Všechna vlákna jsou sbalená do lišt. Klik na lištu vlákno rozbalí.' : 'Všechna vlákna jsou rozbalená.');
  }
  function modulSbaleniPruh() {
    var lista = $('.chrome-desktop .board-toolbar') || $('.board-toolbar');
    if (!lista || !$('.threads > section.thread') || $('.hbx-sbal-vse', lista)) return;
    var b = tlacitko('hbx-cas-btn hbx-sbal-vse', '▤', 'Sbalit / rozbalit všechna vlákna (L)', function () { prepniSbaleniVse(); });
    b.setAttribute('aria-pressed', String(!!stavSbaleni().vse));
    lista.appendChild(b);
  }

  function modulOkna() {
    var sirka = siroke();
    var okna = nacti('hbx2-okna', {});
    $$('.threads > section.thread').forEach(function (sec) {
      var id = idVlakna(sec);
      if (!id) return;
      // tlačítko 📌 (jen jednou)
      if (!$(':scope > .hbx-pin', sec)) {
        var b = tlacitko('hbx-pin', '📌', 'Vytáhnout vlákno do plovoucího okna (P)', function () { prepniVlakno(sec); });
        sec.insertBefore(b, sec.firstChild);
      }
      // sbalení do lišty (jednotlivě i všechna) + balíček karet se rozkládá klikem
      if (NASTAVENI.sbalovani && html.getAttribute("data-ui-mode") !== "legacy") pripravSbaleni(sec, id);
      // připnuté vlákno z dřívějška → zase vytáhnout
      var stav = okna[klicVlakna(id)];
      if (stav && sirka && !sec.classList.contains('hbx-okno')) {
        // Svelte mohl vlákno překreslit: starý „stín“ pryč
        var stary = $('.hbx-misto[data-hbx-pro="' + id + '"]'); if (stary) stary.remove();
        vytahniVlakno(sec, stav);
      }
    });
    // „stíny“, ke kterým už není okno (stránka se změnila)
    $$('.hbx-misto').forEach(function (m) {
      var a = document.getElementById(m.getAttribute('data-hbx-pro'));
      var sec = a && a.closest('section.thread');
      if (!sec || !sec.classList.contains('hbx-okno')) m.remove();
    });
    // na úzkém okně prohlížeče okna vrátit (pamatují se dál)
    if (!sirka) $$('.hbx-okno').forEach(function (sec) { vratVlakno(klicVlakna(sec.getAttribute('data-hbx-id')), true); });
    vykresliDok();
  }

  /* ======================================================================
     MODUL: PLOVOUCÍ VIDEO
     ====================================================================== */
  var videoPozorovatel = null;
  function hraje(emb) {
    if (emb.classList.contains('okoun-embed--active')) return true;
    if ($('iframe', emb)) return true;                     // přehrávač už je spuštěný
    var v = emb.matches('video') ? emb : $('video', emb);
    return !!(v && !v.paused);
  }
  function popisVidea(emb) {
    var post = emb.closest('article.post');
    var av = post && $('.avatar-trigger[aria-label]', post);
    var t = $('.okoun-embed__title', emb);
    return (t ? zkrat(t.textContent, 50) : 'video') + (av ? ' · ' + av.getAttribute('aria-label').replace(/^Profil uživatele\s*/, '') : '');
  }

  function odpojVideo(emb, auto) {
    if (emb.classList.contains('hbx-video-okno') || !siroke()) return;
    var r = emb.getBoundingClientRect();
    var misto = el('div', 'hbx-misto hbx-misto--video');
    misto.style.height = Math.round(r.height) + 'px';      // stránka pod tím neposkočí
    misto.appendChild(el('span', 'hbx-misto__text', '▶ video hraje v okénku'));
    misto.appendChild(tlacitko('hbx-misto__zpet', 'vrátit sem', 'Vrátit video na místo', function () { vratVideo(emb); }));
    emb.parentNode.insertBefore(misto, emb);
    emb._hbxMisto = misto;
    emb._hbxAuto = !!auto;

    var ulozene = nacti('hbx2-video', {});
    var w = ulozene.w || Math.min(480, Math.round(window.innerWidth * 0.32));
    odblokujPredky(emb);
    emb.classList.add('hbx-video-okno', 'hbx-plovouci');
    emb.style.width = w + 'px';
    emb.style.left = (ulozene.x != null ? ulozene.x : xVpravo(w, 22)) + 'px';
    emb.style.top = (ulozene.y != null ? ulozene.y : window.innerHeight - Math.round(w * 9 / 16) - 60) + 'px';

    var lista = el('div', 'hbx-okno__lista hbx-okno__lista--video');
    lista.appendChild(el('span', 'hbx-okno__titul', '▶ ' + popisVidea(emb)));
    lista.appendChild(tlacitko('hbx-okno__btn', '↩', 'Vrátit video na místo', function () { vratVideo(emb); }));
    emb.insertBefore(lista, emb.firstChild);
    emb._hbxLista = lista;
    function ulozVideo() {
      emb._hbxAuto = false;                                 // ručně posunuté video zůstává, dokud ho nevrátíš
      var rr = emb.getBoundingClientRect();
      uloz('hbx2-video', { x: Math.round(rr.left), y: Math.round(rr.top), w: Math.round(rr.width) });
    }
    udelejTahatelne(emb, lista, ulozVideo);
    emb._hbxUchyt = pridejUchyt(emb, true, ulozVideo);
    dopredu(emb);
    omez(emb);
    if (videoPozorovatel) videoPozorovatel.observe(misto);
  }

  function vratVideo(emb) {
    if (!emb.classList.contains('hbx-video-okno')) return;
    emb.classList.remove('hbx-video-okno', 'hbx-plovouci', 'hbx-vpredu');
    ['left', 'top', 'width', 'zIndex'].forEach(function (v) { emb.style[v] = ''; });
    if (emb._hbxLista) emb._hbxLista.remove();
    if (emb._hbxUchyt) emb._hbxUchyt.remove();
    if (emb._hbxMisto) { if (videoPozorovatel) videoPozorovatel.unobserve(emb._hbxMisto); emb._hbxMisto.remove(); }
    emb._hbxLista = emb._hbxUchyt = emb._hbxMisto = null;
    uklidOdblokovani();
  }

  function videaNaStrance() {
    var v = $$('.body .okoun-embed');
    $$('.body video').forEach(function (x) { if (!x.closest('.okoun-embed')) v.push(x); });
    return v;
  }

  function modulVideo() {
    if (!videoPozorovatel && window.IntersectionObserver) {
      videoPozorovatel = new IntersectionObserver(function (zaznamy) {
        if (!NASTAVENI.autoVideo) return;
        zaznamy.forEach(function (z) {
          var cil = z.target;
          if (cil.classList.contains('hbx-misto--video')) {
            // místo, kde video bylo, je zase vidět → automatické okénko vrátit
            var emb = cil.nextElementSibling;
            if (z.isIntersecting && emb && emb._hbxAuto) vratVideo(emb);
          } else if (!z.isIntersecting && hraje(cil) && z.boundingClientRect.bottom < 0) {
            odpojVideo(cil, true);                          // odrolovalo nahoru, hraje → do rohu
          }
        });
      }, { threshold: 0 });
    }
    videaNaStrance().forEach(function (emb) {
      if (emb._hbxVideo) return;
      emb._hbxVideo = true;
      if (!emb.matches('video')) {
        emb.appendChild(tlacitko('hbx-video-btn', '⧉', 'Pustit video v plovoucím okénku (V)', function () {
          if (emb.classList.contains('hbx-video-okno')) vratVideo(emb); else odpojVideo(emb, false);
        }));
      } else if (document.pictureInPictureEnabled) {
        // obyčejné <video>: umí i obraz v obraze přímo v prohlížeči
        var obal = emb.parentElement;
        if (obal && !$(':scope > .hbx-video-btn', obal)) {
          obal.classList.add('hbx-video-obal');
          obal.appendChild(tlacitko('hbx-video-btn', '⧉', 'Obraz v obraze', function () {
            (document.pictureInPictureElement === emb ? document.exitPictureInPicture() : emb.requestPictureInPicture())
              .catch(function () { oznam('Prohlížeč obraz v obraze nepovolil.'); });
          }));
        }
      }
      if (videoPozorovatel) videoPozorovatel.observe(emb);
    });
  }

  /* ======================================================================
     MODUL: ROZEPSANÉ ODPOVĚDI (koncepty) V PLOVOUCÍCH OKNECH
     ====================================================================== */
  function autorPostu(post) {
    var av = post && $('.avatar-trigger[aria-label]', post);
    return av ? av.getAttribute('aria-label').replace(/^Profil uživatele\s*/, '') : '';
  }

  function novyKoncept(post) {
    var konc = nacti('hbx2-koncepty', {});
    var postId = post ? post.id : null;
    // ke stejnému příspěvku jen jeden koncept
    var existujici = Object.keys(konc).filter(function (k) { return postId && konc[k].postId === postId; })[0];
    if (existujici) { otevriKoncept(existujici); return; }
    var k = 'k' + Date.now().toString(36);
    var pocet = $$('.hbx-koncept').length;
    var klub = $('.board-header h1');
    konc[k] = {
      postId: postId, stranka: stranka(), autor: autorPostu(post),
      klub: klub ? zkrat(klub.textContent, 40) : '',
      text: '', x: 180 + pocet * 30, y: Math.max(60, window.innerHeight - 380 - pocet * 30),
      w: 440, h: 280, sbalene: false, cas: Date.now()
    };
    uloz('hbx2-koncepty', konc);
    otevriKoncept(k, true);
  }

  function otevriKoncept(k, zamerit) {
    var konc = nacti('hbx2-koncepty', {});
    var c = konc[k];
    if (!c) return;
    if (c.sbalene) { c.sbalene = false; uloz('hbx2-koncepty', konc); }
    var okno = $('.hbx-koncept[data-hbx-id="' + k + '"]');
    if (okno) { okno.hidden = false; dopredu(okno); vykresliDok(); $('textarea', okno).focus(); return; }

    okno = el('section', 'hbx-koncept hbx-plovouci');
    okno.setAttribute('data-hbx-id', k);
    okno.setAttribute('role', 'dialog');
    okno.setAttribute('aria-label', 'Rozepsaná odpověď');
    okno.style.left = c.x + 'px'; okno.style.top = c.y + 'px';
    okno.style.width = c.w + 'px'; okno.style.height = c.h + 'px';
    okno.style.setProperty('--hbx-h', odstin(c.autor || 'nový'));

    var lista = el('div', 'hbx-okno__lista');
    lista.appendChild(el('span', 'hbx-okno__titul', '✎ ' + (c.autor ? 'Odpověď pro ' + c.autor : 'Nový příspěvek') + (c.klub ? ' · ' + c.klub : '')));
    lista.appendChild(tlacitko('hbx-okno__btn', '–', 'Sbalit do lišty', function () {
      var kk = nacti('hbx2-koncepty', {}); if (kk[k]) { kk[k].sbalene = true; uloz('hbx2-koncepty', kk); }
      okno.hidden = true; vykresliDok();
    }));
    lista.appendChild(tlacitko('hbx-okno__btn', '×', 'Zahodit koncept', function () {
      var text = $('textarea', okno).value.trim();
      if (!text || window.confirm('Zahodit rozepsaný text?')) zahodKoncept(k);
    }));
    okno.appendChild(lista);

    var ta = el('textarea', 'hbx-koncept__text');
    ta.value = c.text || '';
    ta.placeholder = 'Piš v klidu, text se průběžně ukládá do prohlížeče…';
    ta.setAttribute('aria-label', 'Text odpovědi');
    ta.addEventListener('input', function () {
      ulozPozdeji(k, function () {
        var kk = nacti('hbx2-koncepty', {});
        if (kk[k]) { kk[k].text = ta.value; kk[k].cas = Date.now(); uloz('hbx2-koncepty', kk); }
        vykresliDok();
      });
    });
    okno.appendChild(ta);

    var pata = el('div', 'hbx-koncept__pata');
    var stav = el('span', 'hbx-koncept__stav', c.stranka === stranka() ? '' : 'z jiné stránky');
    pata.appendChild(stav);
    var vlozit = el('button', 'hbx-koncept__vlozit', 'Vložit do Okouna');
    vlozit.type = 'button';
    vlozit.title = 'Otevře odpověď v Okounu a vloží do ní text. Odesíláš sám.';
    vlozit.addEventListener('click', function () { vlozDoOkouna(k); });
    pata.appendChild(vlozit);
    okno.appendChild(pata);

    function ulozOkno() {
      var r = okno.getBoundingClientRect();
      var kk = nacti('hbx2-koncepty', {});
      if (kk[k]) { kk[k].x = Math.round(r.left); kk[k].y = Math.round(r.top); kk[k].w = Math.round(r.width); kk[k].h = Math.round(r.height); uloz('hbx2-koncepty', kk); }
    }
    udelejTahatelne(okno, lista, ulozOkno);
    if (window.ResizeObserver) new ResizeObserver(function () { ulozPozdeji('o' + k, ulozOkno); }).observe(okno);
    document.body.appendChild(okno);
    omez(okno);
    dopredu(okno);
    if (zamerit !== false) ta.focus();
    vykresliDok();
  }

  function zahodKoncept(k) {
    var konc = nacti('hbx2-koncepty', {});
    delete konc[k];
    uloz('hbx2-koncepty', konc);
    var okno = $('.hbx-koncept[data-hbx-id="' + k + '"]');
    if (okno) okno.remove();
    vykresliDok();
  }

  // Najde editor, který Okoun právě otevřel (ne náš koncept)
  function editorOkouna() {
    var kandidati = $$('textarea, [contenteditable="true"]').filter(function (x) {
      return !x.closest('.hbx-koncept, .hbx-opu, .hbx-opu-pruh, .hbx-paleta') && x.getClientRects().length > 0;
    });
    var aktivni = document.activeElement;
    if (aktivni && kandidati.indexOf(aktivni) >= 0) return aktivni;
    return kandidati[kandidati.length - 1] || null;
  }
  function vlozText(ed, text) {
    ed.focus();
    if (ed.matches('textarea')) {
      var nastav = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
      nastav.call(ed, ed.value ? ed.value.replace(/\s*$/, '') + '\n\n' + text : text);
      ed.dispatchEvent(new Event('input', { bubbles: true }));
    } else {
      document.execCommand('insertText', false, text);   // editory s formátováním
    }
  }

  function vlozDoOkouna(k) {
    var c = nacti('hbx2-koncepty', {})[k];
    if (!c) return;
    var okno = $('.hbx-koncept[data-hbx-id="' + k + '"]');
    var text = okno ? $('textarea', okno).value : c.text;
    if (!text.trim()) { oznam('Koncept je prázdný.'); return; }
    var post = c.postId && document.getElementById(c.postId);
    if (c.postId && !post) {
      // příspěvek je na jiné stránce: přejdi tam a vlož po načtení
      sessionStorage.setItem('hbx2-vlozit', k);
      oznam('Otevírám stránku s příspěvkem…');
      jdiNa(c.stranka + '#' + c.postId);
      return;
    }
    var spoust = post ? $('.reply-action', post) : $('.entry-prispet, .entry-placeholder');
    if (!spoust) { oznam('Tlačítko pro odpověď jsem nenašel.'); return; }
    spoust.click();
    var pokus = 0;
    (function cekej() {
      var ed = editorOkouna();
      if (ed) {
        vlozText(ed, text);
        oznam('Vloženo. Zkontroluj a odešli v Okounu; koncept zahoď, až bude odeslaný.');
        if (okno) { var s = $('.hbx-koncept__stav', okno); s.textContent = 'vloženo ✓'; }
        return;
      }
      if (++pokus < 30) setTimeout(cekej, 100);
      else oznam('Okno pro odpověď se neotevřelo. Text zůstal v konceptu.');
    })();
  }

  function modulKoncepty() {
    // ✎ do lišty akcí každého příspěvku
    $$('article.post .actions').forEach(function (akce) {
      if ($(':scope > .hbx-akce', akce)) return;
      var post = akce.closest('article.post');
      akce.appendChild(tlacitko('hbx-akce', '✎', 'Rozepsat odpověď v plovoucím okně (R)', function () { novyKoncept(post); }));
    });
    // otevřená okna konceptů zůstávají i po přechodu jinam (jsou mimo aplikaci)
    var konc = nacti('hbx2-koncepty', {});
    Object.keys(konc).forEach(function (k) {
      if (!konc[k].sbalene && !$('.hbx-koncept[data-hbx-id="' + k + '"]')) otevriKoncept(k, false);
    });
    // čeká se na vložení po přechodu na stránku?
    var cekajici = sessionStorage.getItem('hbx2-vlozit');
    if (cekajici && konc[cekajici] && document.getElementById(konc[cekajici].postId)) {
      sessionStorage.removeItem('hbx2-vlozit');
      setTimeout(function () { vlozDoOkouna(cekajici); }, 300);
    }
  }

  /* ======================================================================
     MODUL: PALETA PŘÍKAZŮ (Ctrl+K)
     ====================================================================== */
  function zapamatujKluby() {
    if (ANONYM) return;   // nepřihlášený: nic si nezapisovat
    var kluby = nacti('hbx2-kluby', {});
    var zmena = false;
    $$('a[href^="/boards/"]').forEach(function (a) {
      var slug = a.getAttribute('href').replace(/[?#].*$/, '').split('/')[2];
      if (!slug || a.closest('.hbx-paleta, .hbx-dok')) return;
      var jmeno = $('.name', a) || $('.title-link', a);
      var t = zkrat((jmeno || a).textContent, 70);
      if (!t || t.length < 2) return;
      if (!kluby[slug]) { kluby[slug] = { n: t, v: 0 }; zmena = true; }
      else if (jmeno && kluby[slug].n !== t) { kluby[slug].n = t; zmena = true; }
    });
    var m = location.pathname.match(/^\/boards\/([^/]+)/);
    if (m && zapamatujKluby.posledni !== m[1]) {
      zapamatujKluby.posledni = m[1];
      var h1 = $('.board-header h1');
      kluby[m[1]] = kluby[m[1]] || { n: m[1], v: 0 };
      if (h1) kluby[m[1]].n = zkrat(h1.textContent, 70);
      kluby[m[1]].v++; kluby[m[1]].t = Date.now();
      zmena = true;
    }
    if (zmena) {
      var klice = Object.keys(kluby);
      if (klice.length > 800) {                           // drž úložiště malé
        klice.sort(function (a, b) { return (kluby[a].v || 0) - (kluby[b].v || 0); });
        klice.slice(0, klice.length - 800).forEach(function (s) { delete kluby[s]; });
      }
      uloz('hbx2-kluby', kluby);
    }
  }

  function prikazy() {
    var seznam = [];
    var videno = {};
    // stránky z navigace aplikace
    $$('.🐟-docked-nav a[href], .🐟-tabs__strip a[href], .mobile-bottom-nav a[href], .🐟-header a[href]').forEach(function (a) {
      var href = a.getAttribute('href');
      var t = zkrat((a.querySelector('.long') || a).textContent || a.getAttribute('aria-label') || '', 40);
      if (!t || !href || href.charAt(0) !== '/' || videno[href]) return;
      videno[href] = 1;
      seznam.push({ ikona: '→', text: t, popis: 'stránka', akce: function () { jdiNa(href); } });
    });
    var kluby = ANONYM ? {} : nacti('hbx2-kluby', {});   // nepřihlášený: žádné tvé kluby, okna ani koncepty
    Object.keys(kluby).forEach(function (s) {
      seznam.push({ ikona: '#', text: kluby[s].n, popis: 'klub', vaha: Math.min(kluby[s].v || 0, 30), akce: function () { jdiNa('/boards/' + s); } });
    });
    var okna = ANONYM ? {} : nacti('hbx2-okna', {});
    Object.keys(okna).forEach(function (k) {
      seznam.push({ ikona: '📌', text: (okna[k].autor ? okna[k].autor + ': ' : '') + okna[k].titul, popis: 'připnuté vlákno', vaha: 20, akce: function () { obnovVlakno(k); } });
    });
    var konc = ANONYM ? {} : nacti('hbx2-koncepty', {});
    Object.keys(konc).forEach(function (k) {
      seznam.push({ ikona: '✎', text: (konc[k].autor ? 'pro ' + konc[k].autor + ': ' : '') + (zkrat(konc[k].text, 50) || 'prázdný koncept'), popis: 'koncept', vaha: 20, akce: function () { otevriKoncept(k); } });
    });
    if (NASTAVENI.koncepty) seznam.push({ ikona: '✎', text: 'Nový koncept příspěvku', popis: 'příkaz', vaha: 5, akce: function () { novyKoncept(null); } });
    if (NASTAVENI.emoce) seznam.push({ ikona: '🌦', text: 'Nálady klubů – předpověď za 24 h', popis: 'příkaz · emoce', vaha: 2, akce: emoOtevriPocasi });
    seznam.push({ ikona: '🕶', text: 'Diskrétní režim ' + (DISKRETNI ? 'vypnout' : 'zapnout') + ' (nic o konkrétních lidech)', popis: 'příkaz · soukromí', vaha: 3, akce: prepniDiskretni });
    seznam.push({ ikona: '🩺', text: 'Test stahování (síť, tváře, Magické oko)', popis: 'příkaz · diagnostika', vaha: 2, akce: testStahovani });
    if (NASTAVENI.zen) seznam.push({ ikona: '◐', text: 'Režim zen zapnout / vypnout', popis: 'příkaz · Z', vaha: 5, akce: prepniZen });
    if (NASTAVENI.okna) {
      seznam.push({ ikona: '–', text: 'Sbalit všechna okna', popis: 'příkaz · M', vaha: 4, akce: sbalVse });
      seznam.push({ ikona: '↩', text: 'Vrátit všechna vlákna na místo', popis: 'příkaz', vaha: 3, akce: function () {
        $$('.hbx-okno').forEach(function (s) { vratVlakno(klicVlakna(s.getAttribute('data-hbx-id'))); });
      } });
    }
    if (NASTAVENI.panel && mqPanel.matches && html.getAttribute("data-ui-mode") !== "legacy") {
      seznam.push({ ikona: '‹', text: 'Levý panel: sbalit / rozbalit', popis: 'příkaz · B', vaha: 3, akce: prepniSbaleni });
      seznam.push({ ikona: '⧉', text: 'Levý panel: plovoucí / připnutý', popis: 'příkaz', vaha: 3, akce: prepniPlovouci });
    }
    if (NASTAVENI.cas && jeKlub()) {
      seznam.push({ ikona: '⏳', text: 'Stroj času', popis: 'příkaz · T', vaha: 6, akce: otevriCas });
      [['Před týdnem', 7], ['Před měsícem', 30], ['Před rokem', 365], ['Před 5 lety', 1826]].forEach(function (x) {
        seznam.push({ ikona: '⏳', text: 'Klub ' + x[0].toLowerCase(), popis: 'skok v čase', vaha: 3, akce: function () { skokPredDny(x[1]); } });
      });
      if (vMinulosti()) seznam.push({ ikona: '⏭', text: 'Zpět do přítomnosti', popis: 'příkaz · Shift+T', vaha: 8, akce: function () { skokNa(''); } });
    }
    if (NASTAVENI.emoce && $('article.post')) seznam.push({ ikona: '😄', text: 'Nálada stránky (emoce)', popis: 'příkaz · E skrýt', vaha: 5, akce: function () { prepniEmoPanel(); } });
    if (NASTAVENI.akvarium && jeKlub()) seznam.push({ ikona: '🐟', text: 'Akvárium – videokonference okounů', popis: 'příkaz · A', vaha: 5, akce: function () { prepniAkvPanel(); } });
    if (NASTAVENI.pritomni) seznam.push({ ikona: '👁', text: 'Magické oko Okouna', popis: 'stránka Přítomní', vaha: 4, akce: function () { jdiNa('/active-users'); } });
    if (NASTAVENI.sit && jeKlub()) seznam.push({ ikona: '🕸', text: 'Síť příbuzných klubů', popis: 'příkaz · S', vaha: 6, akce: function () { otevriSit(); } });
    if (NASTAVENI.poradi && seznamOblibenych()) seznam.push({ ikona: '⇅', text: 'Uspořádat oblíbené kluby', popis: 'příkaz', vaha: 6, akce: function () { prepniUsporadani(true); } });
    if (NASTAVENI.tisk) {
      seznam.push({ ikona: '🖨', text: 'Vytisknout / uložit jako PDF', popis: 'příkaz · Ctrl+P', vaha: 3, akce: tiskni });
      seznam.push({ ikona: '▤', text: 'Čistý režim: jen text bez ovládání', popis: 'příkaz · C', vaha: 3, akce: function () { prepniCisty(); } });
      seznam.push({ ikona: '🖼', text: 'Nahrát obrázek na opu.peklo.biz', popis: 'příkaz · U', vaha: 2, akce: function () { otevriOpu(); } });
      seznam.push({ ikona: '⧉', text: 'Zkopírovat stránku jako text', popis: 'příkaz', vaha: 2, akce: function () { kopirujJakoText(); } });
    }
    seznam.push({ ikona: '?', text: 'Klávesové zkratky', popis: 'příkaz · ?', vaha: 2, akce: function () { napoveda(true); } });
    return seznam;
  }

  // Volné hledání: písmena musí jít po sobě, bonus za začátky slov a souvislé úseky
  function skore(dotaz, text) {
    if (!dotaz) return 1;
    var t = bezDiakritiky(text), s = 0, j = 0, rada = 0;
    for (var i = 0; i < dotaz.length; i++) {
      var c = dotaz.charAt(i);
      if (c === ' ') continue;
      var n = t.indexOf(c, j);
      if (n < 0) return 0;
      rada = n === j ? rada + 1 : 0;
      s += 1 + rada * 2 + (n === 0 || /[\s\-_./]/.test(t.charAt(n - 1)) ? 4 : 0);
      j = n + 1;
    }
    return s - t.length * 0.02;
  }

  var paleta = null;
  function otevriPaletu() {
    if (paleta) { zavriPaletu(); return; }
    var vse = prikazy();
    paleta = el('div', 'hbx-paleta');
    paleta.setAttribute('role', 'dialog');
    paleta.setAttribute('aria-label', 'Paleta příkazů');
    var vstup = el('input', 'hbx-paleta__vstup');
    vstup.type = 'text';
    vstup.placeholder = 'Klub, stránka nebo příkaz…';
    vstup.setAttribute('aria-label', 'Hledat klub, stránku nebo příkaz');
    var seznam = el('ul', 'hbx-paleta__seznam');
    seznam.setAttribute('role', 'listbox');
    paleta.appendChild(vstup);
    paleta.appendChild(seznam);
    var zastena = el('div', 'hbx-paleta-zastena');
    zastena.addEventListener('click', zavriPaletu);
    document.body.appendChild(zastena);
    document.body.appendChild(paleta);
    var vybrany = 0, vysledky = [];
    function prekresli() {
      var d = bezDiakritiky(vstup.value.trim());
      vysledky = vse.map(function (p) { var s = skore(d, p.text); return { p: p, s: s ? s + (p.vaha || 0) * (d ? 0.3 : 1) : 0 }; })
        .filter(function (x) { return x.s > 0; })
        .sort(function (a, b) { return b.s - a.s; })
        .slice(0, 12);
      vybrany = Math.min(vybrany, Math.max(0, vysledky.length - 1));
      seznam.textContent = '';
      if (!vysledky.length) seznam.appendChild(el('li', 'hbx-paleta__nic', 'Nic nenalezeno.'));
      vysledky.forEach(function (x, i) {
        var li = el('li', 'hbx-paleta__polozka' + (i === vybrany ? ' hbx-paleta__polozka--vybrana' : ''));
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', i === vybrany ? 'true' : 'false');
        li.appendChild(el('span', 'hbx-paleta__ikona', x.p.ikona));
        li.appendChild(el('span', 'hbx-paleta__text', x.p.text));
        li.appendChild(el('span', 'hbx-paleta__popis', x.p.popis));
        li.addEventListener('mousedown', function (e) { e.preventDefault(); spust(x.p); });
        seznam.appendChild(li);
      });
    }
    function spust(p) { zavriPaletu(); p.akce(); }
    vstup.addEventListener('input', function () { vybrany = 0; prekresli(); });
    vstup.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { vybrany = Math.min(vybrany + 1, vysledky.length - 1); prekresli(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { vybrany = Math.max(vybrany - 1, 0); prekresli(); e.preventDefault(); }
      else if (e.key === 'Enter') { if (vysledky[vybrany]) spust(vysledky[vybrany].p); e.preventDefault(); }
      else if (e.key === 'Escape') { zavriPaletu(); e.preventDefault(); }
    });
    prekresli();
    vstup.focus();
  }
  function zavriPaletu() {
    if (!paleta) return;
    paleta.remove();
    var z = $('.hbx-paleta-zastena'); if (z) z.remove();
    paleta = null;
  }


  /* ======================================================================
     MODUL: VLASTNÍ ROZLOŽENÍ OBLÍBENÝCH KLUBŮ
     Na úvodní straně řadí kluby aplikace podle aktivity – to je jejich
     smysl, tam se nic nepřesouvá. V Oblíbených (zobrazení „Podle
     aktivity“) si dlaždice můžeš poskládat podle sebe: „⇅ Uspořádat“,
     přetáhnout, hotovo. Skript nemění pořadí v HTML (aplikace by ho
     přepsala), jen dlaždicím nastaví CSS „order“. Nový oblíbený klub,
     který v tvém rozložení ještě není, se zařadí za ně podle aktivity.
     ====================================================================== */
  function slugDlazdice(li) {
    var a = $('a.row[href^="/boards/"]', li);
    return a ? a.getAttribute('href').replace(/[?#].*$/, '').split('/')[2] : null;
  }
  function seznamOblibenych() { return $('.favorites-page .legacy-fav-board-list > ul.list'); }
  function pouzijPoradi(ul) {
    var poradi = nacti('hbx2-poradi', []);
    var lis = $$(':scope > li', ul);
    lis.forEach(function (li, i) {
      var n = poradi.indexOf(slugDlazdice(li));
      li.style.order = n >= 0 ? n : 1000 + i;
    });
    ul.classList.toggle('hbx-vlastni-poradi', poradi.length > 0);
  }
  function viditelnePoradi(ul) {
    return $$(':scope > li', ul)
      .map(function (li, i) { return { li: li, o: parseInt(li.style.order || i, 10) }; })
      .sort(function (a, b) { return a.o - b.o; })
      .map(function (x) { return slugDlazdice(x.li); })
      .filter(Boolean);
  }
  function presun(ul, slug, cilSlug, za) {
    var p = viditelnePoradi(ul).filter(function (s) { return s !== slug; });
    var i = p.indexOf(cilSlug);
    if (i < 0) return;
    p.splice(za ? i + 1 : i, 0, slug);
    uloz('hbx2-poradi', p);
    pouzijPoradi(ul);
  }
  function prepniUsporadani(zap) {
    var ul = seznamOblibenych();
    if (!ul) return;
    zap = zap == null ? !html.classList.contains('hbx-usporadat') : zap;
    html.classList.toggle('hbx-usporadat', zap);
    $$(':scope > li', ul).forEach(function (li) { li.draggable = zap; });
    var b = $('.hbx-usporadat-btn');
    if (b) { b.textContent = zap ? '✓ Hotovo' : '⇅ Uspořádat'; b.setAttribute('aria-pressed', zap ? 'true' : 'false'); }
    if (zap) oznam('Přetáhni dlaždice, kam chceš (nebo Alt+šipky). Klik na „Hotovo“ uloží.');
  }
  function modulPoradi() {
    var ul = seznamOblibenych();
    if (!ul) { html.classList.remove('hbx-usporadat'); return; }
    pouzijPoradi(ul);
    if (html.classList.contains('hbx-usporadat')) $$(':scope > li', ul).forEach(function (li) { li.draggable = true; });
    var radek = $('.favorites-page .controls-row');
    if (radek && !$('.hbx-usporadat-btn', radek)) {
      var b = tlacitko('hbx-usporadat-btn', '⇅ Uspořádat', 'Poskládat oblíbené kluby podle sebe', function () { prepniUsporadani(); });
      b.setAttribute('aria-pressed', 'false');
      radek.appendChild(b);
      var z = tlacitko('hbx-usporadat-zrus', '↺', 'Zrušit vlastní pořadí (zpět podle aktivity)', function () {
        uloz('hbx2-poradi', []); pouzijPoradi(seznamOblibenych()); oznam('Pořadí je zase podle aktivity.');
      });
      radek.appendChild(z);
    }
    if (ul._hbxPoradi) return;
    ul._hbxPoradi = true;
    var tazeny = null;
    ul.addEventListener('dragstart', function (e) {
      var li = e.target.closest && e.target.closest('li');
      if (!li || !html.classList.contains('hbx-usporadat')) return;
      tazeny = slugDlazdice(li);
      li.classList.add('hbx-tazena');
      e.dataTransfer.effectAllowed = 'move';
      try { e.dataTransfer.setData('text/plain', tazeny); } catch (err) { /* nic */ }
    });
    ul.addEventListener('dragend', function () {
      tazeny = null;
      $$('.hbx-tazena, .hbx-cil-pred, .hbx-cil-za', ul).forEach(function (x) { x.classList.remove('hbx-tazena', 'hbx-cil-pred', 'hbx-cil-za'); });
    });
    ul.addEventListener('dragover', function (e) {
      if (!tazeny) return;
      var li = e.target.closest && e.target.closest('li');
      if (!li) return;
      e.preventDefault();
      var r = li.getBoundingClientRect();
      var za = e.clientX > r.left + r.width / 2;
      $$('.hbx-cil-pred, .hbx-cil-za', ul).forEach(function (x) { x.classList.remove('hbx-cil-pred', 'hbx-cil-za'); });
      li.classList.add(za ? 'hbx-cil-za' : 'hbx-cil-pred');
    });
    ul.addEventListener('drop', function (e) {
      var li = e.target.closest && e.target.closest('li');
      if (!tazeny || !li) return;
      e.preventDefault();
      var cil = slugDlazdice(li);
      if (cil && cil !== tazeny) presun(ul, tazeny, cil, li.classList.contains('hbx-cil-za'));
    });
    // při uspořádávání klik dlaždici neotevře
    ul.addEventListener('click', function (e) {
      if (html.classList.contains('hbx-usporadat') && e.target.closest('a.row')) e.preventDefault();
    }, true);
    // klávesnice: Alt+šipka posune dlaždici o místo
    ul.addEventListener('keydown', function (e) {
      if (!html.classList.contains('hbx-usporadat') || !e.altKey) return;
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      var li = e.target.closest('li');
      var slug = li && slugDlazdice(li);
      if (!slug) return;
      e.preventDefault();
      var p = viditelnePoradi(ul);
      var i = p.indexOf(slug);
      var j = i + (e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1);
      if (j < 0 || j >= p.length) return;
      p.splice(i, 1); p.splice(j, 0, slug);
      uloz('hbx2-poradi', p);
      pouzijPoradi(ul);
      e.target.focus();
    });
  }


  /* ======================================================================
     MODUL: STROJ ČASU – rychlé cestování v historii klubu
     Okoun umí otevřít klub od libovolného okamžiku: adresa ?f=RRRRMMDD-HHMMSS
     (český čas) ukáže příspěvky starší než ten okamžik. Skript nad tím
     staví ovladač:
     - posuvník s logaritmickou osou (teď · den · týden · měsíc · rok ·
       5 let · 20 let) – blízká minulost jemně, dávná hrubě
     - rychlé skoky a výběr data
     - „↩ Zpět“ vrátí tam, kde jsi byl před skokem (i na stejné místo
       na stránce), „⏭ Teď“ do přítomnosti
     - když nejsi v přítomnosti, nahoře visí pruh „jsi v minulosti“
       a okraje obrazovky dostanou jemnou patinu podle stáří
     ====================================================================== */
  var DEN = 86400000;
  var MAX_DNI = 25 * 365;                  // osa sahá 25 let do minulosti
  function jeKlub() { return /^\/boards\/[^/]+\/?$/.test(location.pathname); }
  function razitko(datum) {               // Date → RRRRMMDD-HHMMSS v českém čase
    var c = {};
    new Intl.DateTimeFormat('cs-CZ', { timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
      .formatToParts(datum).forEach(function (x) { c[x.type] = x.value; });
    return c.year + c.month + c.day + '-' + c.hour + c.minute + c.second;
  }
  function zRazitka(r) {                  // přibližně, na popisky stačí
    var m = /^(\d{4})(\d\d)(\d\d)-(\d\d)(\d\d)/.exec(r || '');
    return m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) : null;
  }
  function datumText(d) { return d.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric', year: 'numeric' }); }
  function stariText(dni) {
    if (dni < 1) return 'dnes';
    if (dni < 2) return 'včera';
    if (dni < 14) return 'před ' + Math.round(dni) + ' dny';
    if (dni < 60) return 'před ' + Math.round(dni / 7) + ' týdny';
    if (dni < 730) return 'před ' + Math.round(dni / 30.4) + ' měsíci';
    return 'před ' + Math.round(dni / 365) + ' lety';
  }
  function poziceZDni(dni) { return Math.log(1 + Math.max(0, dni)) / Math.log(1 + MAX_DNI); }   // 0–1
  function dniZPozice(t) { return Math.exp(t * Math.log(1 + MAX_DNI)) - 1; }
  function casyStranky() {
    return $$('article.post .post-header time[datetime], article.post time[datetime]')
      .map(function (t) { return new Date(t.getAttribute('datetime')); })
      .filter(function (d) { return !isNaN(d); });
  }
  function rozsahStranky() {
    var c = casyStranky();
    if (!c.length) return null;
    var min = c[0], max = c[0];
    c.forEach(function (d) { if (d < min) min = d; if (d > max) max = d; });
    return { od: min, do: max };
  }
  function vMinulosti() { return /[?&]f=/.test(location.search); }

  function skokNa(dotaz) {                 // dotaz: '' = teď, '0' = začátek, jinak razítko
    var zpet = nacti('hbx2-cas-zpet', []);
    zpet.push({ href: location.pathname + location.search, y: Math.round(window.scrollY) });
    uloz('hbx2-cas-zpet', zpet.slice(-20));
    zavriCas();
    jdiNa(location.pathname + (dotaz === '' ? '' : '?f=' + dotaz));
    window.scrollTo(0, 0);
  }
  function skokPredDny(dni) { skokNa(dni <= 0.01 ? '' : razitko(new Date(Date.now() - dni * DEN))); }
  function navrat() {
    var zpet = nacti('hbx2-cas-zpet', []);
    var kam = zpet.pop();
    uloz('hbx2-cas-zpet', zpet);
    zavriCas();
    if (!kam) { skokNa(''); return; }
    sessionStorage.setItem('hbx2-cas-scroll', JSON.stringify(kam));
    jdiNa(kam.href);
  }
  function obnovScroll() {
    var s = sessionStorage.getItem('hbx2-cas-scroll');
    if (!s) return;
    var kam = JSON.parse(s);
    if (kam.href !== location.pathname + location.search || !casyStranky().length) return;
    sessionStorage.removeItem('hbx2-cas-scroll');
    window.scrollTo(0, kam.y);
  }

  var casPanel = null;
  function zavriCas() {
    if (casPanel) { casPanel.remove(); casPanel = null; }
    var b = $('.hbx-cas-btn:not(.hbx-tisk-btn):not(.hbx-opu-btn):not(.hbx-sbal-vse):not(.hbx-sit-btn):not(.hbx-emo-btn):not(.hbx-akv-btn)'); if (b) b.setAttribute('aria-expanded', 'false');
  }
  function otevriCas() {
    if (!jeKlub()) { oznam('Stroj času funguje na stránce klubu.'); return; }
    if (casPanel) { zavriCas(); return; }
    var b = $('.hbx-cas-btn:not(.hbx-tisk-btn):not(.hbx-opu-btn):not(.hbx-sbal-vse):not(.hbx-sit-btn):not(.hbx-emo-btn):not(.hbx-akv-btn)'); if (b) b.setAttribute('aria-expanded', 'true');
    casPanel = el('section', 'hbx-cas');
    casPanel.setAttribute('role', 'dialog');
    casPanel.setAttribute('aria-label', 'Stroj času');

    var hlava = el('div', 'hbx-cas__hlava');
    hlava.appendChild(el('strong', 'hbx-cas__nadpis', '⏳ Stroj času'));
    var r = rozsahStranky();
    var kde = el('span', 'hbx-cas__kde', r ? 'Tahle stránka: ' + datumText(r.od) + (datumText(r.od) !== datumText(r.do) ? ' – ' + datumText(r.do) : '') + ' · ' + stariText((Date.now() - r.do) / DEN) : '');
    hlava.appendChild(kde);
    var pin = tlacitko('hbx-okno__btn hbx-cas__pin', '📌', 'Připnout zpět na výchozí místo (okno jde přetáhnout za lištu)', function () {
      uloz('hbx2-cas-okno', null);
      casPanel.classList.remove('hbx-cas--volne');
      casPanel.style.left = ''; casPanel.style.top = '';
      oznam('Stroj času je zase na svém místě.');
    });
    hlava.appendChild(pin);
    hlava.appendChild(tlacitko('hbx-okno__btn', '×', 'Zavřít (Esc)', zavriCas));
    hlava.title = 'Přetáhni za lištu kamkoli · 📌 vrátí na místo';
    casPanel.appendChild(hlava);
    var poloha = nacti('hbx2-cas-okno', null);
    if (poloha && typeof poloha.x === 'number') {
      casPanel.classList.add('hbx-cas--volne');
      casPanel.style.left = poloha.x + 'px';
      casPanel.style.top = poloha.y + 'px';
    }
    udelejTahatelne(casPanel, hlava, function () {
      var rr = casPanel.getBoundingClientRect();
      casPanel.classList.add('hbx-cas--volne');
      uloz('hbx2-cas-okno', { x: Math.round(rr.left), y: Math.round(rr.top) });
    });

    // posuvník s osou
    var osa = el('div', 'hbx-cas__osa');
    var popis = el('output', 'hbx-cas__popis', 'teď');
    var range = el('input', 'hbx-cas__posuvnik');
    range.type = 'range'; range.min = '0'; range.max = '1000'; range.step = '1';
    range.setAttribute('aria-label', 'Jak daleko do minulosti');
    var vychozi = r ? poziceZDni((Date.now() - r.do) / DEN) : 0;
    range.value = String(Math.round(vychozi * 1000));
    osa.style.setProperty('--hbx-tady', vychozi);
    function popisuj() {
      var dni = dniZPozice(range.value / 1000);
      popis.textContent = dni < 0.02 ? 'teď' : stariText(dni) + ' · ' + datumText(new Date(Date.now() - dni * DEN));
      osa.style.setProperty('--hbx-p', range.value / 1000);
    }
    range.addEventListener('input', popisuj);
    range.addEventListener('change', function () { skokPredDny(dniZPozice(range.value / 1000)); });
    range.addEventListener('keydown', function (e) { if (e.key === 'Enter') skokPredDny(dniZPozice(range.value / 1000)); });
    osa.appendChild(popis);
    osa.appendChild(range);
    var ryska = el('div', 'hbx-cas__rysky');
    [['teď', 0], ['den', 1], ['týden', 7], ['měsíc', 30], ['rok', 365], ['5 let', 1826], ['20 let', 7300]].forEach(function (x) {
      var t = el('button', 'hbx-cas__ryska', x[0]);
      t.type = 'button';
      t.style.setProperty('--hbx-x', poziceZDni(x[1]));
      t.title = x[1] ? 'Skočit ' + stariText(x[1]) : 'Do přítomnosti';
      t.addEventListener('click', function () { skokPredDny(x[1]); });
      ryska.appendChild(t);
    });
    osa.appendChild(ryska);
    casPanel.appendChild(osa);
    popisuj();

    // rychlé skoky
    var skoky = el('div', 'hbx-cas__skoky');
    var zpet = nacti('hbx2-cas-zpet', []);
    if (zpet.length) skoky.appendChild(tlacitko('hbx-cas__skok hbx-cas__skok--hlavni', '↩ Zpět, kde jsem byl', 'Vrátit se na místo před posledním skokem (Backspace)', navrat));
    if (vMinulosti()) skoky.appendChild(tlacitko('hbx-cas__skok hbx-cas__skok--hlavni', '⏭ Teď', 'Do přítomnosti (Shift+T)', function () { skokNa(''); }));
    var nejstarsi = $('.pager a[aria-label="Nejstarší příspěvky"]');
    skoky.appendChild(tlacitko('hbx-cas__skok', '⏮ Úplný začátek', 'Nejstarší příspěvky klubu', function () {
      var h = nejstarsi && nejstarsi.getAttribute('href');
      var m = h && /[?&]f=([^&#]+)/.exec(h);
      skokNa(m ? m[1] : '0');
    }));
    var den = el('input', 'hbx-cas__datum');
    den.type = 'date';
    den.max = new Date().toISOString().slice(0, 10);
    den.setAttribute('aria-label', 'Skočit na datum');
    den.title = 'Skočit na konkrétní den';
    den.addEventListener('change', function () {
      if (!den.value) return;
      var d = new Date(den.value + 'T23:59:59');
      skokNa(razitko(d));
    });
    skoky.appendChild(den);
    casPanel.appendChild(skoky);
    casPanel.appendChild(el('p', 'hbx-cas__tip', 'Tip: T otevře stroj času, [ a ] listují starší / novější, Shift+T vrátí do přítomnosti, Backspace zpět na místo před skokem.'));

    document.body.appendChild(casPanel);
    if (casPanel.classList.contains('hbx-cas--volne')) omez(casPanel);
    range.focus();
  }

  function napsatPrispevek() {
    var p = $$('.entry-prispet, .entry-placeholder').filter(function (x) { return x.getClientRects().length; })[0] ||
      $('.entry-prispet, .entry-placeholder') || $('.board-sticky-name button[aria-label="Přispět"]');
    if (p) p.click();
  }
  function modulCas() {
    var klub = jeKlub();
    html.classList.toggle('hbx-klub', klub);
    // tlačítko ⏳ do pruhu ovládání klubu
    var lista = $('.chrome-desktop .board-toolbar') || $('.board-toolbar');
    if (klub && lista && !$('.hbx-cas-btn:not(.hbx-tisk-btn):not(.hbx-opu-btn):not(.hbx-sbal-vse):not(.hbx-sit-btn):not(.hbx-emo-btn):not(.hbx-akv-btn):not(.hbx-psat-btn)', lista)) {
      var b = tlacitko('hbx-cas-btn', '⏳', 'Stroj času (T)', otevriCas);
      b.setAttribute('aria-expanded', 'false');
      lista.appendChild(b);
    }
    // ✎ napsat příspěvek – patří k nástrojům klubu (pruh vpravo), ne do levého panelu
    if (klub && lista && !ANONYM && !$('.hbx-psat-btn', lista) && $('.entry-prispet, .entry-placeholder, .board-sticky-name button[aria-label="Přispět"]')) {
      var bp = tlacitko('hbx-cas-btn hbx-psat-btn', '✎', 'Napsat příspěvek (N)', napsatPrispevek);
      lista.insertBefore(bp, lista.firstChild);
    }
    // 🖨 tisk (vzhled tisku řeší CSS, část 45)
    if (NASTAVENI.tisk && lista && !$('.hbx-tisk-btn', lista)) {
      lista.appendChild(tlacitko('hbx-cas-btn hbx-tisk-btn', '🖨', 'Vytisknout / uložit jako PDF', tiskni));
    }
    // jsme v minulosti? → pruh nahoře a patina
    var pruh = $('.hbx-cas-pruh');
    var r = klub && vMinulosti() ? rozsahStranky() : null;
    if (!r) {
      if (pruh) pruh.remove();
      html.removeAttribute('data-hbx-minulost');
      html.style.removeProperty('--hbx-stari');
    } else {
      var dni = (Date.now() - r.do) / DEN;
      html.setAttribute('data-hbx-minulost', '');
      html.style.setProperty('--hbx-stari', poziceZDni(dni).toFixed(3));
      var text = '⏳ ' + datumText(r.do) + ' · ' + stariText(dni);
      if (!pruh) {
        pruh = el('div', 'hbx-cas-pruh');
        pruh.setAttribute('role', 'status');
        var t = el('button', 'hbx-cas-pruh__text', text);
        t.type = 'button';
        t.title = 'Otevřít stroj času (T)';
        t.addEventListener('click', otevriCas);
        pruh.appendChild(t);
        if (nacti('hbx2-cas-zpet', []).length) pruh.appendChild(tlacitko('hbx-cas-pruh__btn', '↩ zpět', 'Zpět, kde jsem byl (Backspace)', navrat));
        pruh.appendChild(tlacitko('hbx-cas-pruh__btn', '⏭ teď', 'Do přítomnosti (Shift+T)', function () { skokNa(''); }));
        document.body.appendChild(pruh);
      } else if ($('.hbx-cas-pruh__text', pruh).textContent !== text) {
        $('.hbx-cas-pruh__text', pruh).textContent = text;
      }
    }
    if (casPanel && !klub) zavriCas();
    obnovScroll();
  }
  function tiskni() {
    zavriCas(); zavriPaletu(); napoveda(false);
    if (html.classList.contains('hbx-cisty')) prepniCisty(false);
    window.print();
  }
  function listuj(smer) {                  // smer 1 = starší, -1 = novější
    var a = $('.pager a[aria-label^="' + (smer > 0 ? 'Starší' : 'Novější') + ' příspěvky"]');
    if (!a) { oznam(smer > 0 ? 'Starší stránka není.' : 'Novější stránka není – jsi v přítomnosti.'); return; }
    a.click();
  }


  /* ======================================================================
     MODUL: LEVÝ PANEL – připnutý, sbalený, nebo plovoucí
     (jen počítač od 1200 px s myší, kde je panel svislý)
     - 📌 připnutý: jako dosud, pevně u levého okraje
     - ‹ sbalený: panel zajede za okraj, zůstane tenký jazýček. Najetím
       na jazýček panel vyjede přes obsah, kliknutím se zase připne.
     - ⧉ plovoucí: celý sloupec (panel, pruh klubu, stránkování) jde chytit
       za úchyt nahoře a přesunout; úchytem dole se mění výška.
     Ovládání je na horní hraně panelu, vždy na stejném místě vůči panelu.
     ====================================================================== */
  var mqPanel = window.matchMedia('(min-width: 1200px) and (hover: hover) and (pointer: fine)');
  function stavPanelu() { return nacti('hbx2-panel', { rezim: 'pripnuty', x: 40, y: 40, h: 720 }); }
  function pouzijPanel() {
    var st = stavPanelu();
    if (!mqPanel.matches) { html.removeAttribute('data-hbx-panel-rezim'); return st; }
    if (html.getAttribute('data-hbx-panel-rezim') !== st.rezim) html.setAttribute('data-hbx-panel-rezim', st.rezim);
    var h = Math.max(520, Math.min(st.h, window.innerHeight - 28));
    var x = Math.max(4, Math.min(st.x, window.innerWidth - 160));
    var y = Math.max(14, Math.min(st.y, window.innerHeight - h - 8));
    [['--hbx-px', x], ['--hbx-py', y], ['--hbx-ph', h]].forEach(function (p) {
      if (html.style.getPropertyValue(p[0]) !== p[1] + 'px') html.style.setProperty(p[0], p[1] + 'px');
    });
    var b = $('.hbx-panel-ovl__rezim');
    if (b) {
      if (st.rezim === 'plovouci') { if (!$('.hbx-ikona-pin', b)) { b.textContent = ''; b.appendChild(ikonaPin()); } }
      else nastavText(b, '⧉');
      nastavPopis(b, st.rezim === 'plovouci' ? 'Připnout panel k okraji' : 'Uvolnit panel (plovoucí, jde přesouvat)');
    }
    var c = $('.hbx-panel-ovl__sbal');
    if (c) {
      nastavText(c, st.rezim === 'sbaleny' ? '›' : '‹');
      nastavPopis(c, st.rezim === 'sbaleny' ? 'Rozbalit panel (B)' : 'Sbalit panel k okraji (B)');
    }
    return st;
  }
  function nastavPanel(zmena) {
    var st = stavPanelu();
    for (var k in zmena) st[k] = zmena[k];
    uloz('hbx2-panel', st);
    html.classList.remove('hbx-panel-nahled');
    pouzijPanel();
  }
  function prepniSbaleni() { nastavPanel({ rezim: stavPanelu().rezim === 'sbaleny' ? 'pripnuty' : 'sbaleny' }); }
  function prepniPlovouci() {
    var st = stavPanelu();
    nastavPanel({ rezim: st.rezim === 'plovouci' ? 'pripnuty' : 'plovouci', x: st.rezim === 'plovouci' ? st.x : 40, y: st.rezim === 'plovouci' ? st.y : 40 });
  }

  function modulPanel() {
    pouzijPanel();
    if ($('.hbx-panel-ovl') || !$('.🐟-header')) return;
    var ovl = el('div', 'hbx-panel-ovl');
    ovl.setAttribute('role', 'toolbar');
    ovl.setAttribute('aria-label', 'Levý panel');
    ovl.appendChild(tlacitko('hbx-panel-ovl__sbal', '‹', 'Sbalit panel k okraji (B)', prepniSbaleni));
    ovl.appendChild(tlacitko('hbx-panel-ovl__rezim', '⧉', 'Uvolnit panel', prepniPlovouci));
    document.body.appendChild(ovl);

    var vyska = el('div', 'hbx-panel-vyska');
    vyska.setAttribute('aria-hidden', 'true');
    vyska.title = 'Táhni pro změnu výšky panelu';
    document.body.appendChild(vyska);

    var jazyk = tlacitko('hbx-panel-jazyk', '', 'Rozbalit panel (B)', prepniSbaleni);
    jazyk.addEventListener('pointerenter', function () {
      if (stavPanelu().rezim === 'sbaleny') html.classList.add('hbx-panel-nahled');
    });
    document.body.appendChild(jazyk);
    // náhled sbaleného panelu zmizí, když myš odjede doprava od panelu
    var cas = null;
    document.addEventListener('pointermove', function (e) {
      if (!html.classList.contains('hbx-panel-nahled')) return;
      clearTimeout(cas);
      if (e.clientX > 170) cas = setTimeout(function () { html.classList.remove('hbx-panel-nahled'); }, 350);
    });

    // přesun plovoucího panelu za úchyt nahoře
    ovl.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || e.target.closest('button') || stavPanelu().rezim !== 'plovouci') return;
      e.preventDefault();
      var st = stavPanelu(), sx = e.clientX - st.x, sy = e.clientY - st.y;
      html.classList.add('hbx-tahani');
      try { ovl.setPointerCapture(e.pointerId); } catch (err) { /* nic */ }
      function pohyb(ev) { st.x = Math.round(ev.clientX - sx); st.y = Math.round(ev.clientY - sy); uloz('hbx2-panel', st); pouzijPanel(); }
      function konec() { ovl.removeEventListener('pointermove', pohyb); ovl.removeEventListener('pointerup', konec); html.classList.remove('hbx-tahani'); }
      ovl.addEventListener('pointermove', pohyb);
      ovl.addEventListener('pointerup', konec);
    });
    // výška plovoucího panelu za úchyt dole
    vyska.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      e.preventDefault();
      var st = stavPanelu(), sy = e.clientY, sh = Math.min(st.h, window.innerHeight - 28);
      html.classList.add('hbx-tahani');
      try { vyska.setPointerCapture(e.pointerId); } catch (err) { /* nic */ }
      function pohyb(ev) { st.h = Math.round(sh + ev.clientY - sy); uloz('hbx2-panel', st); pouzijPanel(); }
      function konec() { vyska.removeEventListener('pointermove', pohyb); vyska.removeEventListener('pointerup', konec); html.classList.remove('hbx-tahani'); }
      vyska.addEventListener('pointermove', pohyb);
      vyska.addEventListener('pointerup', konec);
    });
    if (mqPanel.addEventListener) mqPanel.addEventListener('change', pouzijPanel);
  }


  /* ======================================================================
     ČISTÝ REŽIM (C): tisková úprava z CSS (část 45) i na obrazovce –
     černobílý text bez panelů a tlačítek, vhodný ke čtení a kopírování.
     Skript jen přepne tiskové pravidlo stylu z „print“ na „all“.
     ====================================================================== */
  function tiskovaPravidla() {
    var vysledek = [];
    var listy = Array.prototype.slice.call(document.styleSheets);
    if (document.adoptedStyleSheets) listy = listy.concat(Array.prototype.slice.call(document.adoptedStyleSheets));
    listy.forEach(function (list) {
      var pravidla;
      try { pravidla = list.cssRules; } catch (e) { return; }   // cizí soubory nejdou číst
      if (!pravidla) return;
      Array.prototype.forEach.call(pravidla, function (r) {
        if (r.media && r.cssText.indexOf('hbx-tisk-btn') >= 0) vysledek.push(r);   // jen naše část 45
      });
    });
    return vysledek;
  }
  var PAPIRY = [['bila', 'bílý papír'], ['sepie', 'sépiový papír'], ['noc', 'noční papír']];
  function nastavPapir(id) {
    html.setAttribute('data-hbx-papir', id);
    try { localStorage.setItem('hbx2-papir', id); } catch (e) { /* nic */ }
  }
  function dalsiPapir() {
    var ted = html.getAttribute('data-hbx-papir') || 'bila';
    var i = PAPIRY.findIndex(function (p) { return p[0] === ted; });
    var dalsi = PAPIRY[(i + 1) % PAPIRY.length];
    nastavPapir(dalsi[0]);
    oznam('Čistý režim: ' + dalsi[1] + '.');
  }
  function prepniCisty(zap) {
    zap = zap == null ? !html.classList.contains('hbx-cisty') : zap;
    var pravidla = tiskovaPravidla();
    if (!pravidla.length) { oznam('Čistý režim potřebuje styl okoun-kapybara.css verze 1.2 a novější.'); return; }
    pravidla.forEach(function (r) { r.media.mediaText = zap ? 'all' : 'print'; });
    html.classList.toggle('hbx-cisty', zap);
    if (zap && !html.getAttribute('data-hbx-papir')) {
      var ulozeny = 'bila';
      try { ulozeny = localStorage.getItem('hbx2-papir') || 'bila'; } catch (e) { /* nic */ }
      nastavPapir(ulozeny);
    }
    if (zap && !$('.hbx-cisty-lista')) {
      var lista = el('div', 'hbx-cisty-lista');
      lista.appendChild(tlacitko('hbx-cisty-papir', '◐ Papír (O)', 'Přepnout papír: bílý / sépiový / noční', dalsiPapir));
      lista.appendChild(tlacitko('hbx-cisty-kopie', '⧉ Zkopírovat jako text', 'Zkopírovat celou stránku jako čistý text', kopirujJakoText));
      lista.appendChild(tlacitko('hbx-cisty-zpet', '✕ Zpět (C)', 'Vypnout čistý režim', function () { prepniCisty(false); }));
      document.body.appendChild(lista);
    }
    if (zap) oznam('Čistý režim: jen text. O přepne papír, C nebo Esc vypne.');
  }

  /* --- Zkopírovat stránku jako čistý text ------------------------------ */
  function textPrispevku(telo) {
    if (!telo) return '';
    var k = telo.cloneNode(true);
    $$('.okoun-embed', k).forEach(function (v) {
      var a = $('a[href]', v);
      v.replaceWith(document.createTextNode(' [video: ' + (a ? a.href : '') + '] '));
    });
    $$('img', k).forEach(function (i) {
      var src = i.currentSrc || i.src || '';
      i.replaceWith(document.createTextNode(src && !/^data:/.test(src) ? ' [obrázek: ' + src + '] ' : ' [obrázek] '));
    });
    $$('a[href]', k).forEach(function (a) {
      var t = a.textContent.trim(), h = a.href;
      if (h && t && t !== h && /^https?:/.test(h) && h.indexOf(location.host) < 0) a.textContent = t + ' (' + h + ')';
    });
    $$('br', k).forEach(function (b) { b.replaceWith('\n'); });
    $$('blockquote', k).forEach(function (b) {
      b.textContent = '\n' + b.textContent.trim().split('\n').map(function (r) { return '> ' + r; }).join('\n') + '\n';
    });
    $$('p, div, li', k).forEach(function (b) { b.appendChild(document.createTextNode('\n')); });
    return k.textContent.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  function radekPrispevku(a) {
    var jm = $('.post-header .author', a);
    var dt = $('button.date', a);
    var kdy = dt ? (dt.getAttribute('title') || dt.getAttribute('aria-label') || '') : '';
    var rr = $('.reply-ref strong', a);
    var nadpis = $('.post-main > h2', a);
    var hlava = (jm ? jm.textContent.trim() : '?') + (kdy ? ' (' + kdy + ')' : '') +
      (rr ? ' ↳ reakce na ' + rr.textContent.trim() : '');
    var t = textPrispevku($('.html-body', a) || $('.body', a));
    return hlava + ':\n' + (nadpis ? nadpis.textContent.trim() + '\n' : '') + t;
  }
  function kopirujJakoText() {
    var nazev = $('.board-header h1') || $('h1');
    var out = [(nazev ? nazev.textContent.trim() : document.title) + '\n' + location.href + '\n'];
    var vlakna = $$('.threads > section.thread');
    if (vlakna.length) {
      out.push('(novější vlákna nahoře, uvnitř vlákna se čte shora dolů)\n');
      vlakna.forEach(function (v) {
        out.push('──────────\n' + $$(':scope > article.post', v).map(radekPrispevku).join('\n\n'));
      });
    } else {
      out.push('(nejnovější příspěvky nahoře)\n');
      out.push($$('article.post').map(radekPrispevku).join('\n\n──────────\n'));
    }
    var text = out.join('\n') + '\n';
    function hotovo() { oznam('Zkopírováno ' + text.length + ' znaků – vložte Ctrl+V.'); }
    function zaloha() {
      var ta = el('textarea', 'hbx-odblok');
      ta.value = text;
      ta.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); hotovo(); } catch (e) { oznam('Kopírování se nepovedlo.'); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(hotovo, zaloha);
    else zaloha();
  }

  /* ======================================================================
     REŽIM ZEN, SBALENÍ VŠEHO
     ====================================================================== */
  function prepniZen() {
    var zap = !html.classList.contains('hbx-zen');
    html.classList.toggle('hbx-zen', zap);
    try { localStorage.setItem('hbx2-zen', zap ? '1' : ''); } catch (e) { /* nic */ }
    oznam(zap ? 'Zen: vše kromě vlákna pod myší je ztlumené (Z vypne).' : 'Zen vypnutý.');
  }
  function sbalVse() {
    $$('.hbx-okno:not(.hbx-okno--sbalene)').forEach(function (s) { sbalVlakno(klicVlakna(s.getAttribute('data-hbx-id')), true); });
    var kk = nacti('hbx2-koncepty', {});
    $$('.hbx-koncept:not([hidden])').forEach(function (o) {
      var k = o.getAttribute('data-hbx-id'); if (kk[k]) kk[k].sbalene = true; o.hidden = true;
    });
    uloz('hbx2-koncepty', kk);
    $$('.hbx-video-okno').forEach(vratVideo);
    vykresliDok();
  }

  /* ======================================================================
     MODUL: NASTAVENÍ Z OKOUNA → ATRIBUTY PRO CSS
     ====================================================================== */
  function modulNastaveni() {
    var txt = $$('script').map(function (s) { return s.textContent; }).join('\n');
    function najdi(re) { var m = txt.match(re); return m ? m[1] : null; }
    var ppp = najdi(/postsPerPage:(\d+)/);
    var img = najdi(/imageDisplayMode:"(\w+)"/);
    var wl = najdi(/widthLimit:(true|false)/);
    var dock = najdi(/drawerDocked:(true|false)/);
    if (ppp) html.setAttribute('data-hbx-na-strance', ppp);
    if (img) html.setAttribute('data-hbx-obrazky', img.toLowerCase());
    if (wl) html.setAttribute('data-hbx-sirka', wl === 'true' ? 'omezena' : 'plna');
    if (dock) html.setAttribute('data-hbx-panel', dock === 'true' ? 'ukotveny' : 'volny');
  }

  /* ======================================================================
     MODUL: KLÁVESY
     ====================================================================== */
  var podMysi = null;                      // vlákno nebo příspěvek pod myší
  document.addEventListener('pointerover', function (e) {
    var t = e.target.closest && e.target.closest('.threads > section.thread, .posts > article.post');
    if (t) podMysi = t;
  });
  function aktualni(typ) {                 // zvýrazněné (J/K), jinak pod myší
    var f = $('.hbx-focus') || podMysi;
    if (!f || !document.contains(f)) return null;
    if (typ === 'vlakno') return f.closest('section.thread');
    if (typ === 'post') return f.matches('article.post') ? f : $$('article.post', f).pop();
    return f;
  }
  /* Vlákno otevřené v panelu Okouna (odkaz „Vlákno“) nebo jiný jeho dialog
     s příspěvky: J/K chodí po příspěvcích v něm, ne po stránce pod ním. */
  function panelOkouna() {
    return $$('[role="dialog"], [aria-modal="true"], dialog[open]').filter(function (d) {
      for (var x = d; x && x !== document.body && x !== html; x = x.parentElement) { if (/(^|\s)hbx-/.test(typeof x.className === 'string' ? x.className : '')) return false; }
      return d.getClientRects().length > 0 && !!$('article.post', d);
    }).pop() || null;
  }
  function cile() {
    var panel = panelOkouna();
    if (panel) return $$('article.post', panel);
    var chrono = $$('.posts > article.post');
    if (chrono.length) return chrono;
    var vlakna = $$('.threads > section.thread:not(.hbx-okno)');
    if (vlakna.length) return vlakna;
    return $$('.boards-section .list > li a.row');
  }
  var index = -1;
  function skoc(smer) {
    var c = cile();
    if (!c.length) return;
    if (index < 0 || index >= c.length || !c[index].classList.contains('hbx-focus')) {
      index = -1;
      for (var i = 0; i < c.length; i++) { if (c[i].getBoundingClientRect().top > 70) { index = i - (smer > 0 ? 1 : 0); break; } }
    }
    $$('.hbx-focus').forEach(function (x) { x.classList.remove('hbx-focus'); });
    index = Math.max(0, Math.min(c.length - 1, index + smer));
    var cil = c[index];
    cil.classList.add('hbx-focus');
    cil.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
  function napoveda(stav) {
    var ted = html.classList.toggle('hbx-help', stav == null ? !html.classList.contains('hbx-help') : stav);
    if (ted) vyplnNapovedu();
  }
  var ZKRATKY = [
    ['Ctrl+K', 'paleta: kluby, stránky, příkazy'], ['J / K', 'další / předchozí'], ['Enter', 'otevřít'],
    ['N', 'napsat příspěvek'], ['/', 'hledat'], ['P', 'vlákno do okna / zpět'], ['L', 'sbalit / rozbalit všechna vlákna'],
    ['V', 'video do okénka'], ['R', 'odpověď v okně'], ['M', 'sbalit všechna okna'],
    ['Z', 'režim zen'], ['T', 'stroj času'], ['S', 'síť příbuzných klubů'], ['E', 'emoce v příspěvcích skrýt / ukázat'], ['A', '🐟 akvárium – videokonference okounů'], ['B', 'sbalit / rozbalit levý panel'], ['C', 'čistý režim (jen text)'], ['[ / ]', 'starší / novější stránka'],
    ['Shift+T', 'zpět do přítomnosti'], ['W', '🌦 nálady klubů (předpověď)'], ['👁', 'Magické oko Okouna = stránka Přítomní (Ctrl+K → „oko“)'], ['Backspace', 'zpět, kde jsem byl'], ['?', 'tato nápověda'], ['Esc', 'zavřít']
  ];
  /* Kontextová nápověda: nahoře „Tady“ (co platí pro tuto stránku), pod tím
     „Co je co“ (vysvětlení prvků, které vzhled a skript přidávají),
     dole všechny klávesy. Klávesy fungují, jen když se nepíše do pole. */
  var NAPOVEDA_TADY = [
    { kde: function () { return jeKlub(); }, titul: 'V klubu', body: [
      ['J / K', 'skok na další / předchozí příspěvek'], ['N', 'napsat příspěvek (okno jde přetáhnout, 📌 ho vrátí)'],
      ['T', 'stroj času – posuvník do historie klubu; Shift+T zpět do přítomnosti'], ['[ / ]', 'starší / novější stránka'],
      ['L', 'sbalit všechna vlákna do lišt'], ['P', 'vlákno do plovoucího okna'], ['S', 'síť příbuzných klubů'],
      ['E', 'emoce u jmen skrýt / ukázat; 🙂 v pruhu = nálada stránky'], ['A', '🐟 akvárium – videohovor okounů'], ['C', 'čistý režim (jen text, O = papír)']] },
    { kde: function () { return !!$('.boards-section'); }, titul: 'Na titulce', body: [
      ['J / K', 'pohyb po dlaždicích klubů, Enter otevře'], ['Ctrl+K', 'najít klub nebo příkaz psaním'],
      ['W', 'předpověď nálad – které kluby se smějí, které se hádají']] },
    { kde: function () { return !!$('.active-users'); }, titul: 'Magické oko (Přítomní)', body: [
      ['klik', 'na tvář = jeho poslední příspěvek; Shift+klik = profil'], ['čipy', 'filtr podle místa; dvojklik = jen toto'],
      ['záře', 'barva emoce z jeho posledního příspěvku (6 h)']] },
    { kde: function () { return !!$('.favorites-page'); }, titul: 'Oblíbené', body: [
      ['⇅', 'vlastní pořadí dlaždic (tlačítko Uspořádat)'], ['J / K', 'pohyb po dlaždicích, Enter otevře']] }
  ];
  var NAPOVEDA_CO = [
    ['tón plochy', 'jemný podklad v barvě emoce; odpověď navazuje barvou rodiče, vlákno s převládající emocí má opar (styl přepneš v panelu nálady)'],
    ['kolečka vpravo dole', 'sbalená okna a koncepty: písmeno autora, prsten = nálada vlákna, číslo = reakce, oranžové +N = nové od sbalení; najetím popis'],
    ['záře u jména', 'emoce příspěvku ze smajlíků, emoji, srdíček, vykřičníků a slov. Série (😂😂😂) přidá, co autor píše pořád, ubere'],
    ['☀ ⛈ 🌧 u klubu', 'nálada klubu za 24 h s nadsázkou jako počasí; víc v předpovědi (W)'],
    ['tečka u data', 'najetím myší přesný čas; v chronologickém čtení brány po hodinách a dnech'],
    ['levý panel', 'zleva: KAM jdu (Aktivní, Nové, Témata, Přítomní, Novinky) · MOJE (☰ Moje kluby otevře seznam vedle, ✍ Moje příspěvky, ✉ Vzkazník) · STRANA; ‹ sbalí (B), ⧉ uvolní jako plovoucí'], ['pruh vpravo', 'nástroje KLUB · ČTENÍ · DOPLŇKY u pravé hrany; nahoře ⠿ = přetáhnout kamkoli, ⧉ uvolnit / špendlík připnout zpět; odložená vlákna (kolečka) dole vlevo od něj'],
    ['🩺', 'když se něco nenačítá: Ctrl+K → „test“ a výsledek pošli']
  ];
  var NAPOVEDA_SOUKROMI = [
    ['💻', 'vše se počítá jen v tvém prohlížeči; skript jen načítá stránky Okouna jako ty při čtení. Ven jde něco jen tím, co sám spustíš: 🐟 akvárium (Jitsi), 🖼 nahrání na opu, doplněk ✦ AI'],
    ['😄', 'emoce patří příspěvku, ne člověku; nálady klubů = součty za 24 h po klubech, bez jmen'],
    ['👁', 'Magické oko ukazuje, kdo je právě na Okounu (to ukazuje i Okoun); emoce lidí si pamatuje nejvýš 6 h'],
    ['🔓', 'nepřihlášenému skript nestahuje žádné jiné stránky Okouna (tváře, výstřižky, síť) a smaže, co v prohlížeči zůstalo; okna, koncepty a kolečka ukáže až po přihlášení'],
    ['🔒', 'kluby s omezeným vstupem: jen název, žádný obsah, nic se neukládá']
  ];
  function vyplnNapovedu() {
    var karta = $('.hbx-help-card');
    if (!karta) return;
    karta.textContent = '';
    function radek(r, cil) {
      var d = el('div', 'hbx-help-card__row');
      d.appendChild(el('kbd', null, r[0]));
      d.appendChild(el('span', null, r[1]));
      cil.appendChild(d);
    }
    function sekce(titul, radky, tr) {
      var s2 = el('section', 'hbx-help-card__sekce' + (tr ? ' ' + tr : ''));
      s2.appendChild(el('b', 'hbx-help-card__titul', titul));
      radky.forEach(function (r) { radek(r, s2); });
      karta.appendChild(s2);
    }
    NAPOVEDA_TADY.forEach(function (c) { try { if (c.kde()) sekce('Tady: ' + c.titul, c.body, 'hbx-help-card__sekce--tady'); } catch (e) { /* nic */ } });
    var stary = html.getAttribute('data-ui-mode') === 'legacy';
    sekce('Co je co', NAPOVEDA_CO.filter(function (r) { return !stary || (r[0] !== 'levý panel' && r[0] !== 'pruh vpravo'); }), 'hbx-help-card__sekce--co');
    sekce('Všechny klávesy (když nepíšeš do pole)', ZKRATKY, 'hbx-help-card__sekce--klavesy');
    sekce('Soukromí – co se kde počítá', NAPOVEDA_SOUKROMI.concat([['🕶', DISKRETNI ? 'diskrétní režim je ZAPNUTÝ: žádné tváře, emoce lidí ani výstřižky; v síti jen kluby, témata a weby (vypnout: Ctrl+K → „diskrétní“)' : 'diskrétní režim vypne vše, co pracuje s konkrétními lidmi, a smaže, co o nich skript má (Ctrl+K → „diskrétní“)']]), 'hbx-help-card__sekce--soukromi');
    karta.appendChild(el('p', 'hbx-help-card__pata', 'okoun-kapybara · skript ' + VERZE + ' · klik kamkoli = zavřít'));
  }
  function modulKlavesy() {
    if (modulKlavesy.hotovo) return;
    modulKlavesy.hotovo = true;
    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'k' || e.key === 'K') && NASTAVENI.paleta) {
        e.preventDefault(); otevriPaletu(); return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape') {
        if (paleta) { zavriPaletu(); return; }
        if (html.classList.contains('hbx-usporadat')) { prepniUsporadani(false); return; }
        if (casPanel) { zavriCas(); return; }
        if (emoPanel) { zavriEmoPanel(); return; }
        if (emoPocasiOkno) { emoOtevriPocasi(); return; }
        if (akvPanel) { zavriAkvPanel(); return; }
        if (sitOkno) { zavriSit(); return; }
        if (html.classList.contains('hbx-cisty')) { prepniCisty(false); return; }
        napoveda(false); $$('.hbx-focus').forEach(function (x) { x.classList.remove('hbx-focus'); }); return;
      }
      if (piseSe(e)) return;
      var k = e.key.toLowerCase();
      var hotovo = true;
      if (k === 'j') skoc(1);
      else if (k === 'k') skoc(-1);
      else if (k === 'g' && NASTAVENI.paleta) otevriPaletu();
      else if (k === 'n') napsatPrispevek();
      else if (k === '/') { var s = $('.board-toolbar .bsf-pill input, .🐟-search-field input, input[type="search"]'); if (s) s.focus(); else hotovo = false; }
      else if (k === '?') napoveda();
      else if (k === 'p' && NASTAVENI.okna) prepniVlakno(aktualni('vlakno'));
      else if (k === 'v' && NASTAVENI.video) {
        var kde = aktualni() || document;
        var emb = videaNaStrance().filter(function (x) { return kde === document || kde.contains(x); })[0];
        if (emb && !emb.matches('video')) { if (emb.classList.contains('hbx-video-okno')) vratVideo(emb); else odpojVideo(emb, false); }
      }
      else if (k === 'r' && NASTAVENI.koncepty) { var post = aktualni('post'); if (post) novyKoncept(post); }
      else if (k === 'm' && NASTAVENI.okna) sbalVse();
      else if (k === 'l' && NASTAVENI.sbalovani && $('.threads > section.thread')) prepniSbaleniVse();
      else if (k === 'z' && NASTAVENI.zen) prepniZen();
      else if (k === 'b' && NASTAVENI.panel && mqPanel.matches) prepniSbaleni();
      else if (k === 'c' && NASTAVENI.tisk) prepniCisty();
      else if (k === 'o' && html.classList.contains('hbx-cisty')) dalsiPapir();
      else if (k === 'u' && NASTAVENI.opu) prepniOpu();
      else if (k === 's' && NASTAVENI.sit) prepniSit();
      else if (k === 'e' && NASTAVENI.emoce) emoPrepniViditelnost();
      else if (k === 'w' && NASTAVENI.emoce) emoOtevriPocasi();
      else if (k === 'a' && NASTAVENI.akvarium && jeKlub()) prepniAkvPanel();
      else if (k === 't' && NASTAVENI.cas && e.shiftKey) { if (jeKlub()) skokNa(''); }
      else if (k === 't' && NASTAVENI.cas) otevriCas();
      else if (k === '[' && NASTAVENI.cas && jeKlub()) listuj(1);
      else if (k === ']' && NASTAVENI.cas && jeKlub()) listuj(-1);
      else if (e.key === 'Backspace' && NASTAVENI.cas && jeKlub() && nacti('hbx2-cas-zpet', []).length) navrat();
      else if (e.key === 'Enter') {
        var f = $('.hbx-focus');
        var odkaz = f && (f.matches('a') ? f : $('a.row, a.thread-link', f));
        if (odkaz) odkaz.click(); else hotovo = false;
      } else hotovo = false;
      if (hotovo) e.preventDefault();
    });
    var karta = el('div', 'hbx-help-card');
    karta.setAttribute('role', 'dialog');
    karta.setAttribute('aria-label', 'Nápověda a klávesové zkratky');
    karta.addEventListener('click', function () { napoveda(false); });
    document.body.appendChild(karta);
  }

  /* ======================================================================
     MODUL: NAHRÁVÁNÍ OBRÁZKŮ NA OPU.PEKLO.BIZ (plovoucí okno)
     Karta „Nahrát“: soubor (výběr, přetažení, Ctrl+V) nebo adresa
     obrázku z internetu; volitelně zmenšit (480–1200 px) a převést
     na JPG/PNG – to dělá prohlížeč před odesláním. Pošle se na opu stejně
     jako z jejich stránky. Karta „Moje galerie“: obrázky z účtu na opu
     (jen když jsi tam přihlášený). Vkládá se jako obrázek, náhled
     s odkazem na plnou velikost, nebo odkaz. Nic se neodesílá do Okouna.
     Potřebuje GM_xmlhttpRequest (opu nepovoluje požadavky z cizí stránky).
     ====================================================================== */
  var OPU = 'https://opu.peklo.biz';
  var opuOkno = null;

  function gmPozadavek() {
    if (typeof GM_xmlhttpRequest === 'function') return GM_xmlhttpRequest;
    if (typeof GM !== 'undefined' && GM && typeof GM.xmlHttpRequest === 'function') return GM.xmlHttpRequest;
    return null;
  }
  function gm(nastaveni) {
    return new Promise(function (hotovo, chyba) {
      var f = gmPozadavek();
      if (!f) { chyba(new Error('bez-gm')); return; }
      nastaveni.onload = function (r) { hotovo(r); };
      nastaveni.onerror = function () { chyba(new Error('síť')); };
      nastaveni.ontimeout = function () { chyba(new Error('vypršel čas')); };
      f(nastaveni);
    });
  }
  function platnyOpu(u) {
    try { var x = new URL(u, OPU); return x.protocol === 'https:' && x.hostname === 'opu.peklo.biz' && /^\/p\//.test(x.pathname) ? x.href : null; }
    catch (e) { return null; }
  }
  function plnyOpu(u) { return u.replace(/\/thumbs\/([^/]+)$/, '/$1'); }
  function nahledOpu(u) { return /\/thumbs\//.test(u) ? u : u.replace(/\/([^/]+)$/, '/thumbs/$1'); }
  function odkazZOdpovedi(text, finalUrl) {
    try {
      var d = new DOMParser().parseFromString(text, 'text/html');
      var kand = $$('input[id^="link_"], input[name^="link"], input[value*="opu.peklo.biz/p/"]', d).map(function (i) { return i.value; })
        .concat($$('a[href*="opu.peklo.biz/p/"], a[href^="/p/"]', d).map(function (a) { return a.getAttribute('href'); }))
        .concat($$('img[src*="opu.peklo.biz/p/"], img[src^="/p/"]', d).map(function (i) { return i.getAttribute('src'); }));
      for (var i = 0; i < kand.length; i++) { var ok = platnyOpu(kand[i]); if (ok) return plnyOpu(ok); }
    } catch (e) { /* nic */ }
    var m = String(text).replace(/\\\//g, '/').match(/(?:https:\/\/opu\.peklo\.biz)?\/p\/[^\s"'<>\\]+/);
    if (m) { var ok2 = platnyOpu(m[0]); if (ok2) return plnyOpu(ok2); }
    var ok3 = platnyOpu(finalUrl || '');
    return ok3 ? plnyOpu(ok3) : null;
  }

  /* --- úprava před odesláním: zmenšení a formát (canvas) --- */
  function upravObrazek(soubor, sirka, format) {
    var jeGif = /gif$/i.test(soubor.type);
    if ((!sirka && format === 'auto') || jeGif) return Promise.resolve(soubor);   // GIF by přišel o animaci
    return new Promise(function (hotovo) {
      var url = URL.createObjectURL(soubor);
      var img = new Image();
      img.onload = function () {
        var w = img.naturalWidth, h = img.naturalHeight;
        if (sirka && w > sirka) { h = Math.round(h * sirka / w); w = sirka; }
        var c = document.createElement('canvas');
        c.width = w; c.height = h;
        var ctx = c.getContext('2d');
        var typ = format === 'png' ? 'image/png' : format === 'jpg' ? 'image/jpeg' : (/png|webp|avif/i.test(soubor.type) ? 'image/png' : 'image/jpeg');
        if (typ === 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); }
        ctx.drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) {
          if (!b) { hotovo(soubor); return; }
          var jmeno = (soubor.name || 'obrazek').replace(/\.[^.]+$/, '') + (typ === 'image/png' ? '.png' : '.jpg');
          try { hotovo(new File([b], jmeno, { type: typ })); } catch (e) { b.name = jmeno; hotovo(b); }
        }, typ, 0.9);
      };
      img.onerror = function () { URL.revokeObjectURL(url); hotovo(soubor); };
      img.src = url;
    });
  }
  function nahrajNaOpu(soubor, prubeh) {
    return new Promise(function (hotovo, chyba) {
      var f = gmPozadavek();
      if (!f) { chyba(new Error('bez-gm')); return; }
      var fd = new FormData();
      fd.append('obrazek[0]', soubor, soubor.name || 'obrazek.png');
      fd.append('sizep', '0');
      fd.append('outputf', 'auto');
      fd.append('tl_odeslat', 'Odeslat');
      f({
        method: 'POST',
        url: OPU + '/opupload.php',
        data: fd,
        timeout: 120000,
        upload: { onprogress: function (e) { if (e.lengthComputable && prubeh) prubeh(e.loaded / e.total); } },
        onload: function (r) {
          if (r.status !== 200) { chyba(new Error('HTTP ' + r.status)); return; }
          var u = odkazZOdpovedi(r.responseText || '', r.finalUrl);
          if (u) hotovo(u); else chyba(new Error('odkaz nenalezen'));
        },
        onerror: function () { chyba(new Error('síť')); },
        ontimeout: function () { chyba(new Error('vypršel čas')); }
      });
    });
  }
  function stahniZAdresy(adresa) {
    return gm({ method: 'GET', url: adresa, responseType: 'blob', timeout: 60000 }).then(function (r) {
      if (r.status !== 200 || !r.response) throw new Error('obrázek se nepodařilo stáhnout');
      var b = r.response;
      var typ = b.type || (/\.png(\?|$)/i.test(adresa) ? 'image/png' : /\.gif(\?|$)/i.test(adresa) ? 'image/gif' : 'image/jpeg');
      if (!/^image\//.test(typ)) throw new Error('na adrese není obrázek');
      var jmeno = (adresa.split('?')[0].split('/').pop() || 'obrazek').slice(0, 80);
      try { return new File([b], jmeno, { type: typ }); } catch (e) { b.name = jmeno; return b; }
    });
  }

  /* --- vkládání a kopírování --- */
  var OPU_TVARY = [
    ['img', 'obrázek'],
    ['nahled', 'náhled → plný'],
    ['odkaz', 'odkaz']
  ];
  function tvarOpu(url, tvar) {
    url = plnyOpu(url);
    if (tvar === 'odkaz') return url;
    if (tvar === 'nahled') return '<a href="' + url + '"><img src="' + nahledOpu(url) + '"></a>';
    return '<img src="' + url + '">';
  }
  function kopiruj(text, hlaska) {
    function ok() { oznam(hlaska || 'Zkopírováno.'); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, function () { oznam('Kopírování se nepovedlo – označ text ručně.'); });
    else oznam('Kopírování se nepovedlo – označ text ručně.');
  }
  function vlozObrazek(urls) {
    urls = [].concat(urls);
    var ed = editorOkouna();
    if (ed) { vlozObrazekDo(ed, urls); return; }
    var spoust = $('.entry-prispet, .entry-placeholder');
    var text = urls.map(function (u) { return tvarOpu(u, nacti('hbx2-opu-jako', 'img')); }).join('\n');
    if (spoust) {
      spoust.click();
      setTimeout(function () { var e2 = editorOkouna(); if (e2) vlozObrazekDo(e2, urls); else kopiruj(text, 'Editor nenalezen – je to ve schránce.'); }, 400);
      return;
    }
    kopiruj(text, 'Žádný rozepsaný příspěvek – je to ve schránce.');
  }
  function vlozObrazekDo(ed, urls) {
    var tvar = nacti('hbx2-opu-jako', 'img');
    ed.focus();
    if (ed.matches('textarea')) {
      var kus = urls.map(function (u) { return tvarOpu(u, tvar); }).join('\n');
      var start = ed.selectionStart != null ? ed.selectionStart : ed.value.length;
      var konec = ed.selectionEnd != null ? ed.selectionEnd : ed.value.length;
      var pred = ed.value.slice(0, start), po = ed.value.slice(konec);
      var nova = pred + (pred && !/\n$/.test(pred) ? '\n' : '') + kus + '\n' + po;
      var nastav = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
      nastav.call(ed, nova);
      ed.dispatchEvent(new Event('input', { bubbles: true }));
    } else {
      urls.forEach(function (u) {
        if (tvar === 'odkaz') document.execCommand('insertText', false, plnyOpu(u) + '\n');
        else if (tvar === 'nahled') document.execCommand('insertHTML', false, tvarOpu(u, 'nahled'));
        else if (!document.execCommand('insertImage', false, plnyOpu(u))) document.execCommand('insertText', false, plnyOpu(u) + '\n');
      });
    }
    oznam(urls.length > 1 ? urls.length + ' obrázky vloženy do příspěvku. Odesíláš sám.' : 'Obrázek vložen do příspěvku. Odesíláš sám.');
  }

  /* --- historie a lístky --- */
  function historieOpu() { return nacti('hbx2-opu', []); }
  function pridejDoHistorie(url) {
    var h = historieOpu().filter(function (u) { return u !== url; });
    h.unshift(url);
    uloz('hbx2-opu', h.slice(0, 40));
  }
  function odeberZHistorie(url) { uloz('hbx2-opu', historieOpu().filter(function (u) { return u !== url; })); }
  function polozkaOpu(url, seznam, nahoru) {
    var li = el('li', 'hbx-opu__polozka');
    var vyber = el('input', 'hbx-opu__vyber');
    vyber.type = 'checkbox';
    vyber.title = 'Označit pro hromadné vložení';
    vyber.setAttribute('aria-label', 'Označit obrázek');
    li.appendChild(vyber);
    var img = el('img', 'hbx-opu__nahled');
    img.alt = '';
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    if (url) img.src = nahledOpu(url);
    img.addEventListener('error', function () { if (url && img.src !== plnyOpu(adresa.value)) img.src = plnyOpu(adresa.value); }, { once: true });
    li.appendChild(img);
    var telo = el('div', 'hbx-opu__telo');
    var adresa = el('input', 'hbx-opu__adresa');
    adresa.readOnly = true;
    adresa.value = url || '';
    adresa.setAttribute('aria-label', 'Adresa obrázku');
    adresa.addEventListener('focus', function () { adresa.select(); });
    telo.appendChild(adresa);
    var akce = el('div', 'hbx-opu__akce');
    akce.appendChild(tlacitko('hbx-opu__btn hbx-opu__btn--hlavni', 'Vložit', 'Vloží obrázek do rozepsaného příspěvku', function () { vlozObrazek(adresa.value); }));
    akce.appendChild(tlacitko('hbx-opu__btn', 'Odkaz', 'Zkopírovat adresu obrázku', function () { kopiruj(plnyOpu(adresa.value), 'Adresa obrázku je ve schránce.'); }));
    akce.appendChild(tlacitko('hbx-opu__btn', 'HTML', 'Zkopírovat jako HTML značku obrázku', function () { kopiruj(tvarOpu(adresa.value, 'img'), 'HTML obrázku je ve schránce.'); }));
    akce.appendChild(tlacitko('hbx-opu__btn', 'Náhled', 'Zkopírovat malý náhled s odkazem na plnou velikost', function () { kopiruj(tvarOpu(adresa.value, 'nahled'), 'Náhled s odkazem je ve schránce.'); }));
    akce.appendChild(tlacitko('hbx-opu__btn hbx-opu__btn--pryc', '×', 'Odebrat z historie (na opu zůstane)', function () { odeberZHistorie(adresa.value); li.remove(); }));
    telo.appendChild(akce);
    var stav = el('div', 'hbx-opu__stav');
    telo.appendChild(stav);
    li.appendChild(telo);
    if (nahoru && seznam.firstChild) seznam.insertBefore(li, seznam.firstChild); else seznam.appendChild(li);
    return { li: li, img: img, adresa: adresa, stav: stav };
  }
  function volbaOpu(klic, vychozi) { return nacti(klic, vychozi); }
  function zpracuj(polozka, ziskejSoubor, popis) {
    polozka.li.classList.add('hbx-opu__polozka--nahrava');
    polozka.stav.textContent = popis;
    polozka.li.style.setProperty('--hbx-prubeh', '4%');
    var sirka = parseInt(volbaOpu('hbx2-opu-sirka', '0'), 10) || 0;
    var format = volbaOpu('hbx2-opu-format', 'auto');
    ziskejSoubor()
      .then(function (f) {
        try { if (!polozka.img.getAttribute('src')) polozka.img.src = URL.createObjectURL(f); } catch (e) { /* nic */ }
        return upravObrazek(f, sirka, format);
      })
      .then(function (f) {
        polozka.stav.textContent = popis.replace('Připravuji', 'Nahrávám');
        return nahrajNaOpu(f, function (x) { polozka.li.style.setProperty('--hbx-prubeh', Math.max(4, Math.round(x * 100)) + '%'); });
      })
      .then(function (url) {
        polozka.li.classList.remove('hbx-opu__polozka--nahrava');
        polozka.adresa.value = url;
        polozka.img.src = url;
        polozka.stav.textContent = '';
        pridejDoHistorie(url);
      }, function (err) {
        polozka.li.classList.remove('hbx-opu__polozka--nahrava');
        polozka.li.classList.add('hbx-opu__polozka--chyba');
        polozka.stav.textContent = err && err.message === 'bez-gm'
          ? 'Správce skriptů nepovolil spojení (přeinstaluj skript z GitHubu a potvrď povolení).'
          : 'Nepovedlo se (' + (err && err.message) + '). Zkus to znovu nebo přímo na opu.peklo.biz.';
      });
  }
  function nahrajSoubory(soubory) {
    if (!opuOkno) otevriOpu();
    prepniKartuOpu('nahrat');
    var seznam = $('.hbx-opu__seznam', opuOkno);
    Array.prototype.slice.call(soubory).filter(function (f) { return /^image\//.test(f.type) || /\.(jpe?g|png|gif|webp|avif|bmp)$/i.test(f.name || ''); })
      .forEach(function (f) {
        var p = polozkaOpu('', seznam, true);
        zpracuj(p, function () { return Promise.resolve(f); }, 'Připravuji ' + zkrat(f.name || 'obrázek', 30) + '…');
      });
  }
  function nahrajZAdresy(adresa) {
    adresa = (adresa || '').trim();
    if (!/^https?:\/\//i.test(adresa)) { oznam('Vlož celou adresu obrázku (https://…).'); return; }
    var seznam = $('.hbx-opu__seznam', opuOkno);
    var p = polozkaOpu('', seznam, true);
    zpracuj(p, function () { return stahniZAdresy(adresa); }, 'Připravuji obrázek z adresy…');
  }

  /* --- moje galerie na opu (přihlášený účet) --- */
  function nactiGalerii() {
    var mrizka = $('.hbx-opu__galerie', opuOkno);
    mrizka.textContent = '';
    mrizka.appendChild(el('p', 'hbx-opu__info', 'Načítám galerii z opu.peklo.biz…'));
    gm({ method: 'GET', url: OPU + '/?page=userpanel', timeout: 30000 }).then(function (r) {
      mrizka.textContent = '';
      if (/page=prihlaseni/.test(r.finalUrl || '') || /name=["']?heslo|type=["']?password/i.test(r.responseText || '')) {
        var p = el('p', 'hbx-opu__info', 'Na opu.peklo.biz nejsi přihlášený. ');
        var a = el('a', null, 'Přihlásit se na opu ↗');
        a.href = OPU + '/?page=prihlaseni'; a.target = '_blank'; a.rel = 'noopener noreferrer';
        p.appendChild(a);
        p.appendChild(document.createTextNode(' (pak galerii obnov). Galerie je jen pro registrované; anonymní nahrávání funguje i bez ní.'));
        mrizka.appendChild(p);
        return;
      }
      var d = new DOMParser().parseFromString(r.responseText || '', 'text/html');
      var odkazy = $$('a.swipebox, div.box a[href*="/p/"]', d);
      var videne = {};
      odkazy.forEach(function (a) {
        var plny = platnyOpu(a.getAttribute('href') || '');
        if (!plny || videne[plny]) return;
        videne[plny] = 1;
        var im = $('img', a);
        var nahled = im ? platnyOpu(im.getAttribute('src') || '') : null;
        var b = el('button', 'hbx-opu__dlazdice');
        b.type = 'button';
        b.title = 'Vložit do příspěvku (Shift = jen zkopírovat odkaz)';
        var obr = el('img');
        obr.alt = '';
        obr.loading = 'lazy';
        obr.referrerPolicy = 'no-referrer';
        obr.src = nahled || nahledOpu(plny);
        b.appendChild(obr);
        b.addEventListener('click', function (e) {
          if (e.shiftKey) kopiruj(plnyOpu(plny), 'Adresa obrázku je ve schránce.');
          else vlozObrazek(plny);
        });
        mrizka.appendChild(b);
      });
      if (!mrizka.children.length) mrizka.appendChild(el('p', 'hbx-opu__info', 'V galerii jsem nenašel žádné obrázky.'));
    }, function (err) {
      mrizka.textContent = '';
      mrizka.appendChild(el('p', 'hbx-opu__info', err && err.message === 'bez-gm' ? 'Správce skriptů nepovolil spojení s opu.peklo.biz.' : 'Galerii se nepodařilo načíst (' + (err && err.message) + ').'));
    });
  }
  function prepniKartuOpu(karta) {
    if (!opuOkno) return;
    opuOkno.setAttribute('data-karta', karta);
    $$('.hbx-opu__karta', opuOkno).forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-karta') === karta)); });
    if (karta === 'galerie' && !opuOkno.hasAttribute('data-galerie-nactena')) { opuOkno.setAttribute('data-galerie-nactena', ''); nactiGalerii(); }
  }
  function vyberOpu(popis, klic, moznosti, vychozi) {
    var l = el('label', 'hbx-opu__vyber-pole');
    l.appendChild(el('span', null, popis));
    var s = el('select');
    moznosti.forEach(function (m) { var o = el('option', null, m[1]); o.value = m[0]; s.appendChild(o); });
    s.value = nacti(klic, vychozi);
    s.addEventListener('change', function () { uloz(klic, s.value); });
    l.appendChild(s);
    return l;
  }

  /* --- galerie na opu jako data (sdílí okno i pruh u editoru) --- */
  var galeriePrisliba = null;
  function ziskejGalerii(znovu) {
    if (galeriePrisliba && !znovu) return galeriePrisliba;
    galeriePrisliba = gm({ method: 'GET', url: OPU + '/?page=userpanel', timeout: 30000 }).then(function (r) {
      if (/page=prihlaseni/.test(r.finalUrl || '') || /name=["']?heslo|type=["']?password/i.test(r.responseText || '')) throw new Error('neprihlasen');
      var d = new DOMParser().parseFromString(r.responseText || '', 'text/html');
      var videne = {}, vysledek = [];
      $$('a.swipebox, div.box a[href*="/p/"]', d).forEach(function (a) {
        var plny = platnyOpu(a.getAttribute('href') || '');
        if (!plny || videne[plny]) return;
        videne[plny] = 1;
        var im = $('img', a);
        vysledek.push({ plny: plny, nahled: (im && platnyOpu(im.getAttribute('src') || '')) || nahledOpu(plny) });
      });
      return vysledek;
    });
    galeriePrisliba.catch(function () { galeriePrisliba = null; });   // chybu příště zkusit znovu
    return galeriePrisliba;
  }

  /* ======================================================================
     OPU PŘÍMO U EDITORU: pruh pod polem pro psaní příspěvku
     ⬆ Nahrát (i přetažením souborů na pruh) → nahraje a vloží na místo
     kurzoru; Nedávné / Moje galerie = řada náhledů, klik = vložit,
     Shift+klik = zkopírovat odkaz; ⧉ = celé okno opu.
     ====================================================================== */
  function jeEditorPrispevku(ed) {
    if (ed.closest('.hbx-koncept, .hbx-opu, .hbx-paleta, .hbx-opu-pruh')) return false;
    if (ed.getClientRects().length === 0) return false;
    return !!ed.closest('.board-toolbar, [class*="composer"], [class*="Composer"], article.post, .reply-form, .post-form');
  }
  // Pruh patří pod celý blok editoru (s nástroji, zdrojem i náhledem), ne do
  // úzkého sloupce „Zdroj HTML“: stoupáme od pole, dokud blok nemá skoro
  // plnou šířku okna psaní.
  function obalEditoru(ed) {
    // 1) podle stavby: první předek, který obsahuje i lištu formátování
    //    (B, I, citace…) – to je celý blok editoru se zdrojem i náhledem.
    //    Platí pro okno psaní i pro odpověď přímo ve vlákně.
    var hranice = ed.closest('.composer-slot, .board-toolbar, form, section.thread, article.post, .reply-form, .post-form, .hbx-okno, main, body');
    var y = ed;
    while (y.parentElement && y.parentElement !== hranice && y.parentElement !== document.body) {
      var rodic = y.parentElement;
      var tlacitek = $$('button, [role="button"]', rodic).filter(function (b) { return !b.closest('.hbx-opu-pruh') && !b.contains(ed); }).length;
      y = rodic;
      if (tlacitek >= 3) return y;
    }
    // 2) záloha: stoupat, dokud blok nemá skoro plnou šířku okna psaní
    var kont = ed.closest('.composer-slot') || ed.closest('.board-toolbar') || ed.closest('article.post') || ed.parentElement;
    if (!kont) return ed;
    var sirka = kont.getBoundingClientRect().width;
    var x = ed;
    while (x.parentElement && x.parentElement !== kont && x.getBoundingClientRect().width < sirka * 0.85) x = x.parentElement;
    return x;
  }
  function dlazdicePruhu(url, nahled, ed) {
    var b = el('button', 'hbx-opu-pruh__dlazdice');
    b.type = 'button';
    b.title = 'Vložit do příspěvku (Shift = zkopírovat odkaz)';
    var im = el('img');
    im.alt = '';
    im.loading = 'lazy';
    im.referrerPolicy = 'no-referrer';
    im.src = nahled || nahledOpu(url);
    im.addEventListener('error', function () { if (im.src !== plnyOpu(url)) im.src = plnyOpu(url); }, { once: true });
    b.appendChild(im);
    b.addEventListener('mousedown', function (e) { e.preventDefault(); });   // editor si nechá kurzor
    b.addEventListener('click', function (e) {
      if (e.shiftKey) kopiruj(plnyOpu(url), 'Adresa obrázku je ve schránce.');
      else vlozObrazekDo(ed, [url]);
    });
    return b;
  }
  function naplnPruh(pruh, ed) {
    var rada = $('.hbx-opu-pruh__rada', pruh);
    var karta = pruh.getAttribute('data-karta') || 'nedavne';
    rada.textContent = '';
    if (karta === 'nedavne') {
      var h = historieOpu();
      if (!h.length) { rada.appendChild(el('span', 'hbx-opu-pruh__info', 'Zatím nic nahraného. Klikni na „⬆ Nahrát“, nebo sem obrázky přetáhni myší.')); return; }
      h.forEach(function (u) { rada.appendChild(dlazdicePruhu(u, null, ed)); });
      return;
    }
    rada.appendChild(el('span', 'hbx-opu-pruh__info', 'Načítám galerii z opu…'));
    ziskejGalerii().then(function (seznam) {
      rada.textContent = '';
      if (!seznam.length) { rada.appendChild(el('span', 'hbx-opu-pruh__info', 'V galerii na opu nic není.')); return; }
      seznam.forEach(function (o) { rada.appendChild(dlazdicePruhu(o.plny, o.nahled, ed)); });
    }, function (err) {
      rada.textContent = '';
      var p = el('span', 'hbx-opu-pruh__info');
      if (err && err.message === 'neprihlasen') {
        p.appendChild(document.createTextNode('Na opu nejsi přihlášený. '));
        var a = el('a', null, 'Přihlásit se na opu ↗');
        a.href = OPU + '/?page=prihlaseni'; a.target = '_blank'; a.rel = 'noopener noreferrer';
        p.appendChild(a);
      } else {
        p.textContent = err && err.message === 'bez-gm' ? 'Správce skriptů nepovolil spojení s opu.peklo.biz.' : 'Galerii se nepodařilo načíst.';
      }
      rada.appendChild(p);
    });
  }
  function nahrajDoEditoru(pruh, ed, soubory) {
    soubory = Array.prototype.slice.call(soubory || []).filter(function (f) { return /^image\//.test(f.type) || /\.(jpe?g|png|gif|webp|avif|bmp)$/i.test(f.name || ''); });
    if (!soubory.length) return;
    var stav = $('.hbx-opu-pruh__stav', pruh);
    var sirka = parseInt(nacti('hbx2-opu-sirka', '0'), 10) || 0;
    var format = nacti('hbx2-opu-format', 'auto');
    var zbyva = soubory.length, chyby = 0;
    function ukaz() {
      pruh.classList.toggle('hbx-opu-pruh--nahrava', zbyva > 0);
      stav.textContent = zbyva > 0 ? 'Nahrávám ' + zbyva + '…' : (chyby ? 'Nepovedlo se: ' + chyby : '');
    }
    ukaz();
    soubory.forEach(function (f) {
      upravObrazek(f, sirka, format)
        .then(function (g) { return nahrajNaOpu(g); })
        .then(function (url) {
          pridejDoHistorie(url);
          vlozObrazekDo(ed, [url]);
        }, function (err) {
          chyby++;
          oznam(err && err.message === 'bez-gm' ? 'Správce skriptů nepovolil spojení s opu (přeinstaluj skript a potvrď povolení).' : 'Obrázek se nenahrál (' + (err && err.message) + ').');
        })
        .then(function () {
          zbyva--;
          ukaz();
          if (pruh.getAttribute('data-karta') !== 'galerie') naplnPruh(pruh, ed);
        });
    });
  }
  function vytvorPruh(ed) {
    var pruh = el('div', 'hbx-opu-pruh');
    pruh.setAttribute('data-karta', nacti('hbx2-opu-pruh-karta', 'nedavne'));
    if (nacti('hbx2-opu-pruh-zavreny', false)) pruh.classList.add('hbx-opu-pruh--zavreny');
    var hlava = el('div', 'hbx-opu-pruh__hlava');
    var soubor = el('input');
    soubor.type = 'file';
    soubor.accept = 'image/*';
    soubor.multiple = true;
    soubor.hidden = true;
    soubor.addEventListener('change', function () { nahrajDoEditoru(pruh, ed, soubor.files); soubor.value = ''; });
    hlava.appendChild(soubor);
    hlava.appendChild(el('span', 'hbx-opu-pruh__nazev', 'opu'));
    hlava.appendChild(tlacitko('hbx-opu-pruh__btn hbx-opu-pruh__btn--hlavni', '⬆ Nahrát', 'Nahrát z počítače na opu.peklo.biz a vložit sem (nebo přetáhni soubory na tento pruh)', function () { soubor.click(); }));
    [['nedavne', '🕘 Nedávné'], ['galerie', '🖼 Galerie']].forEach(function (k) {
      var b = tlacitko('hbx-opu-pruh__karta', k[1], k[0] === 'galerie' ? 'Tvoje obrázky na opu (musíš být na opu přihlášený)' : 'Naposledy nahrané obrázky', function () {
        pruh.classList.remove('hbx-opu-pruh--zavreny');
        uloz('hbx2-opu-pruh-zavreny', false);
        pruh.setAttribute('data-karta', k[0]);
        uloz('hbx2-opu-pruh-karta', k[0]);
        $$('.hbx-opu-pruh__karta', pruh).forEach(function (x) { x.setAttribute('aria-selected', String(x === b)); });
        naplnPruh(pruh, ed);
      });
      b.setAttribute('aria-selected', String(pruh.getAttribute('data-karta') === k[0]));
      hlava.appendChild(b);
    });
    hlava.appendChild(el('span', 'hbx-opu-pruh__stav'));
    var jakoObal = el('label', 'hbx-opu-pruh__jako-obal');
    jakoObal.appendChild(el('span', 'hbx-opu-pruh__jako-popis', 'jako'));
    var jako = el('select', 'hbx-opu-pruh__jako');
    jako.title = 'Vkládat jako';
    OPU_TVARY.forEach(function (m) { var o = el('option', null, m[1]); o.value = m[0]; jako.appendChild(o); });
    jako.value = nacti('hbx2-opu-jako', 'img');
    jako.addEventListener('change', function () { uloz('hbx2-opu-jako', jako.value); });
    jakoObal.appendChild(jako);
    hlava.appendChild(jakoObal);
    hlava.appendChild(tlacitko('hbx-opu-pruh__btn hbx-opu-pruh__velke', '⧉', 'Otevřít celé okno opu (U)', function () { otevriOpu(); }));
    hlava.appendChild(tlacitko('hbx-opu-pruh__btn hbx-opu-pruh__sbal', '▾', 'Skrýt / ukázat náhledy', function () {
      var z = pruh.classList.toggle('hbx-opu-pruh--zavreny');
      uloz('hbx2-opu-pruh-zavreny', z);
    }));
    $$('button', hlava).forEach(function (b) { b.addEventListener('mousedown', function (e) { e.preventDefault(); }); });
    pruh.appendChild(hlava);
    pruh.appendChild(el('div', 'hbx-opu-pruh__rada'));
    ['dragenter', 'dragover'].forEach(function (t) {
      pruh.addEventListener(t, function (e) {
        if (e.dataTransfer && [].indexOf.call(e.dataTransfer.types || [], 'Files') >= 0) { e.preventDefault(); pruh.classList.add('hbx-opu-pruh--cil'); }
      });
    });
    pruh.addEventListener('dragleave', function () { pruh.classList.remove('hbx-opu-pruh--cil'); });
    pruh.addEventListener('drop', function (e) {
      pruh.classList.remove('hbx-opu-pruh--cil');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) { e.preventDefault(); nahrajDoEditoru(pruh, ed, e.dataTransfer.files); }
    });
    pruh.hbxEditor = ed;
    naplnPruh(pruh, ed);
    return pruh;
  }
  /* Zdroj a náhled vedle sebe: kontejner označit, aby je CSS v úzkém
     editoru (odpověď ve vlákně) mohlo dát pod sebe. */
  function oznacRozdeleni(ed, blok) {
    blok.classList.add('hbx-ed-blok');
    var y = ed;
    while (y.parentElement && y !== blok && y.parentElement !== blok.parentElement) {
      var p = y.parentElement;
      var cs = getComputedStyle(p);
      var radou = (/grid/.test(cs.display) && cs.gridTemplateColumns.split(' ').filter(Boolean).length > 1) || (/flex/.test(cs.display) && /^row/.test(cs.flexDirection) && cs.flexWrap === 'nowrap');
      if (radou && p.children.length >= 2 && [].some.call(p.children, function (c) { return !c.contains(ed) && c.getBoundingClientRect().width > 40; })) { p.classList.add('hbx-ed-split'); return; }
      if (p === blok) return;
      y = p;
    }
  }
  function umistiPruh(ed, pruh) {
    var blok = obalEditoru(ed);
    if (blok.nextElementSibling !== pruh) blok.insertAdjacentElement('afterend', pruh);
    try { oznacRozdeleni(ed, blok); } catch (e) { /* nic */ }
  }
  function modulOpuPruh() {
    // úklid: pruhy, jejichž editor Okoun zavřel
    $$('.hbx-opu-pruh').forEach(function (p) {
      if (!p.hbxEditor || !p.hbxEditor.isConnected || p.hbxEditor.getClientRects().length === 0) { if (p.hbxEditor) delete p.hbxEditor.hbxPruh; p.remove(); }
    });
    $$('textarea, [contenteditable="true"]').forEach(function (ed) {
      if (ed.hbxPruh && ed.hbxPruh.isConnected) {
        // pruh nesmí zůstat uvnitř sloupce „Zdroj HTML“ (aplikace mohla editor dostavět později)
        if (ed.hbxPruh.parentElement && ed.hbxPruh.parentElement.contains(ed) && ed.hbxPruh.parentElement.getBoundingClientRect().width < 360) umistiPruh(ed, ed.hbxPruh);
        else if (!ed.hbxPruh.previousElementSibling || !ed.hbxPruh.previousElementSibling.contains(ed)) umistiPruh(ed, ed.hbxPruh);
        return;
      }
      if (!jeEditorPrispevku(ed)) return;
      if (ed.matches('[contenteditable="true"]') && ed.parentElement && ed.parentElement.closest('[contenteditable="true"]')) return;
      var pruh = vytvorPruh(ed);
      ed.hbxPruh = pruh;
      umistiPruh(ed, pruh);
    });
  }

  function otevriOpu() {
    if (opuOkno) { opuOkno.hidden = false; dopredu(opuOkno); return; }
    var st = nacti('hbx2-opu-okno', {});
    var w = st.w || 420, h = st.h || 520;
    opuOkno = el('section', 'hbx-opu hbx-plovouci');
    opuOkno.setAttribute('role', 'dialog');
    opuOkno.setAttribute('aria-label', 'Nahrát obrázek na opu.peklo.biz');
    opuOkno.setAttribute('data-karta', 'nahrat');
    opuOkno.style.left = (st.x != null ? st.x : xVpravo(w, 30)) + 'px';
    opuOkno.style.top = (st.y != null ? st.y : 70) + 'px';
    opuOkno.style.width = w + 'px';
    opuOkno.style.height = h + 'px';

    var lista = el('div', 'hbx-okno__lista');
    lista.appendChild(el('span', 'hbx-okno__titul', '🖼 Obrázky · opu.peklo.biz'));
    lista.appendChild(tlacitko('hbx-okno__btn', '×', 'Zavřít (obrázky zůstanou v historii)', function () { opuOkno.hidden = true; }));
    opuOkno.appendChild(lista);

    var karty = el('div', 'hbx-opu__karty');
    karty.setAttribute('role', 'tablist');
    [['nahrat', 'Nahrát'], ['galerie', 'Moje galerie']].forEach(function (k) {
      var b = tlacitko('hbx-opu__karta', k[1], k[1], function () { prepniKartuOpu(k[0]); });
      b.setAttribute('role', 'tab');
      b.setAttribute('data-karta', k[0]);
      karty.appendChild(b);
    });
    var web = el('a', 'hbx-opu__web', 'opu ↗');
    web.href = OPU + '/'; web.target = '_blank'; web.rel = 'noopener noreferrer'; web.title = 'Otevřít opu.peklo.biz';
    karty.appendChild(web);
    opuOkno.appendChild(karty);

    /* karta Nahrát */
    var nahrat = el('div', 'hbx-opu__panel hbx-opu__panel--nahrat');
    var zona = el('label', 'hbx-opu__zona');
    var vstup = el('input');
    vstup.type = 'file'; vstup.accept = 'image/*'; vstup.multiple = true; vstup.className = 'hbx-opu__soubor';
    vstup.addEventListener('change', function () { if (vstup.files.length) nahrajSoubory(vstup.files); vstup.value = ''; });
    zona.appendChild(vstup);
    zona.appendChild(el('span', 'hbx-opu__ikona', '⇪'));
    zona.appendChild(el('span', 'hbx-opu__vyzva', 'Přetáhni sem obrázky, klikni pro výběr, nebo vlož Ctrl+V'));
    ['dragenter', 'dragover'].forEach(function (t) { zona.addEventListener(t, function (e) { e.preventDefault(); zona.classList.add('hbx-opu__zona--nad'); }); });
    ['dragleave', 'drop'].forEach(function (t) { zona.addEventListener(t, function () { zona.classList.remove('hbx-opu__zona--nad'); }); });
    zona.addEventListener('drop', function (e) {
      e.preventDefault();
      if (e.dataTransfer && e.dataTransfer.files.length) { nahrajSoubory(e.dataTransfer.files); return; }
      var u = e.dataTransfer && (e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain'));
      if (u) nahrajZAdresy(u.split('\n')[0]);
    });
    nahrat.appendChild(zona);

    var zAdresy = el('form', 'hbx-opu__adresa-radek');
    var adr = el('input', 'hbx-opu__z-adresy');
    adr.type = 'url'; adr.placeholder = 'nebo adresa obrázku z internetu…'; adr.setAttribute('aria-label', 'Adresa obrázku z internetu');
    zAdresy.appendChild(adr);
    var poslat = el('button', 'hbx-opu__btn', 'Nahrát');
    poslat.type = 'submit';
    zAdresy.appendChild(poslat);
    zAdresy.addEventListener('submit', function (e) { e.preventDefault(); nahrajZAdresy(adr.value); adr.value = ''; });
    nahrat.appendChild(zAdresy);

    var volby = el('div', 'hbx-opu__volby');
    volby.appendChild(vyberOpu('Velikost', 'hbx2-opu-sirka', [['0', 'původní'], ['480', '480 px'], ['640', '640 px'], ['960', '960 px'], ['1200', '1200 px']], '0'));
    volby.appendChild(vyberOpu('Formát', 'hbx2-opu-format', [['auto', 'automaticky'], ['jpg', 'JPG'], ['png', 'PNG']], 'auto'));
    volby.appendChild(vyberOpu('Vkládat jako', 'hbx2-opu-jako', OPU_TVARY, 'img'));
    nahrat.appendChild(volby);

    var hromadne = el('div', 'hbx-opu__hromadne');
    hromadne.appendChild(tlacitko('hbx-opu__btn', 'Vložit označené', 'Vloží všechny označené obrázky najednou', function () {
      var urls = $$('.hbx-opu__polozka', opuOkno).filter(function (li) { return $('.hbx-opu__vyber', li).checked && $('.hbx-opu__adresa', li).value; })
        .map(function (li) { return $('.hbx-opu__adresa', li).value; });
      if (!urls.length) { oznam('Nejdřív zaškrtni obrázky.'); return; }
      vlozObrazek(urls);
    }));
    hromadne.appendChild(tlacitko('hbx-opu__btn', 'Zkopírovat označené', 'Zkopíruje označené obrázky ve zvoleném tvaru', function () {
      var tvar = nacti('hbx2-opu-jako', 'img');
      var t = $$('.hbx-opu__polozka', opuOkno).filter(function (li) { return $('.hbx-opu__vyber', li).checked && $('.hbx-opu__adresa', li).value; })
        .map(function (li) { return tvarOpu($('.hbx-opu__adresa', li).value, tvar); }).join('\n');
      if (!t) { oznam('Nejdřív zaškrtni obrázky.'); return; }
      kopiruj(t, 'Označené obrázky jsou ve schránce.');
    }));
    nahrat.appendChild(hromadne);

    var seznam = el('ul', 'hbx-opu__seznam');
    historieOpu().forEach(function (u) { polozkaOpu(u, seznam, false); });
    nahrat.appendChild(seznam);
    opuOkno.appendChild(nahrat);

    /* karta Moje galerie */
    var galerie = el('div', 'hbx-opu__panel hbx-opu__panel--galerie');
    var gHlava = el('div', 'hbx-opu__hromadne');
    gHlava.appendChild(el('span', 'hbx-opu__info', 'Klik = vložit do příspěvku, Shift+klik = zkopírovat odkaz.'));
    gHlava.appendChild(tlacitko('hbx-opu__btn', '↻', 'Znovu načíst galerii', nactiGalerii));
    galerie.appendChild(gHlava);
    galerie.appendChild(el('div', 'hbx-opu__galerie'));
    opuOkno.appendChild(galerie);

    // Ctrl+V s obrázkem, když je okno vpředu nebo myš nad ním
    document.addEventListener('paste', function (e) {
      if (!opuOkno || opuOkno.hidden) return;
      if (!opuOkno.matches(':hover') && !opuOkno.contains(document.activeElement)) return;
      if (document.activeElement === adr) return;
      var f = e.clipboardData && Array.prototype.slice.call(e.clipboardData.files || []);
      if (f && f.length) { e.preventDefault(); nahrajSoubory(f); }
    });

    function ulozOkno() {
      var r = opuOkno.getBoundingClientRect();
      uloz('hbx2-opu-okno', { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) });
    }
    udelejTahatelne(opuOkno, lista, ulozOkno);
    if (window.ResizeObserver) new ResizeObserver(function () { ulozPozdeji('opu', ulozOkno); }).observe(opuOkno);
    document.body.appendChild(opuOkno);
    prepniKartuOpu('nahrat');
    omez(opuOkno);
    dopredu(opuOkno);
    if (!gmPozadavek()) oznam('Nahrávání potřebuje novou verzi skriptu (povolení pro opu.peklo.biz).');
  }
  function prepniOpu() {
    if (opuOkno && !opuOkno.hidden) opuOkno.hidden = true; else otevriOpu();
  }
  /* ======================================================================
     OKNO PSANÍ: přesun za lištu, změna velikosti (roh), 📌 zpět na místo.
     Poloha a velikost se pamatují; po zavření psaní se pruh vrátí.
     ====================================================================== */
  /* Editor ve výsledcích hledání (Okoun: „Odpovědět“ přímo z výsledku)
     není psaní nového příspěvku → panel nástrojů se kvůli němu nemění v okno. */
  function editorPsani(x, tb) { var c = x.closest && x.closest('[class*="result"], [class*="search"]'); return !(c && tb.contains(c)); }
  function psaniOtevrene(tb) {
    return $$('textarea, [contenteditable="true"]', tb).some(function (x) { return editorPsani(x, tb) && x.getClientRects().length > 0; });
  }
  function modulPsani() {
    var tb = $('.chrome-desktop .board-toolbar') || $('.board-toolbar');
    if (!tb) return;
    var lista = $('.hbx-psani-lista', tb);
    if (!psaniOtevrene(tb)) {
      if (lista) {
        lista.remove();
        if (tb.hbxRO) { tb.hbxRO.disconnect(); tb.hbxRO = null; }
        ['left', 'top', 'width', 'height', '--hbx-psani-h'].forEach(function (k) { tb.style.removeProperty(k); });
        tb.classList.remove('hbx-psani--volne');
      }
      return;
    }
    if (lista) return;
    lista = el('div', 'hbx-psani-lista');
    lista.appendChild(el('span', 'hbx-psani-lista__nadpis', '✎ Nový příspěvek'));
    lista.appendChild(el('span', 'hbx-psani-lista__tip', 'přetáhni za lištu · roh vpravo dole = velikost'));
    lista.appendChild(tlacitko('hbx-okno__btn hbx-psani-lista__pin', '📌', 'Vrátit okno na výchozí místo a velikost', function () {
      uloz('hbx2-psani', null);
      ['left', 'top', 'width', 'height'].forEach(function (k) { tb.style.removeProperty(k); });
      tb.classList.remove('hbx-psani--volne');
      oznam('Okno psaní je zase na svém místě.');
    }));
    // × = Okounovo „Zrušit“ (případné potvrzení rozepsaného textu řeší Okoun sám)
    lista.appendChild(tlacitko('hbx-okno__btn hbx-psani-lista__x', '×', 'Zavřít (jako Zrušit)', function () {
      var zrusit = $$('button', tb).filter(function (b) {
        return !b.closest('.hbx-psani-lista, .hbx-opu-pruh') && /zrušit|zavřít|cancel/i.test((b.textContent || '') + ' ' + (b.getAttribute('aria-label') || '') + ' ' + (b.title || ''));
      })[0];
      if (zrusit) zrusit.click();
      else oznam('Tlačítko Zrušit jsem nenašel – zavři psaní tlačítkem Okouna.');
    }));
    tb.insertBefore(lista, tb.firstChild);
    var st = nacti('hbx2-psani', null);
    if (st) {
      if (typeof st.x === 'number') { tb.style.left = st.x + 'px'; tb.style.top = st.y + 'px'; tb.classList.add('hbx-psani--volne'); }
      if (st.w) { tb.style.width = st.w + 'px'; tb.style.height = st.h + 'px'; tb.classList.add('hbx-psani--volne'); }
      omez(tb);
    }
    function ulozPsani() {
      if (!psaniOtevrene(tb)) return;
      var r = tb.getBoundingClientRect();
      var z = nacti('hbx2-psani', null) || {};
      if (tb.style.left) { z.x = parseInt(tb.style.left, 10) || Math.round(r.left); z.y = parseInt(tb.style.top, 10) || Math.round(r.top); }
      if (tb.style.width) { z.w = Math.round(r.width); z.h = Math.round(r.height); }
      uloz('hbx2-psani', z);
      tb.classList.add('hbx-psani--volne');
    }
    udelejTahatelne(tb, lista, ulozPsani);
    // výška okna pro CSS: editor a galerie se natáhnou do celého okna
    tb.style.setProperty('--hbx-psani-h', Math.round(tb.getBoundingClientRect().height) + 'px');
    if (window.ResizeObserver) {
      var prvni = true;
      tb.hbxRO = new ResizeObserver(function () {
        tb.style.setProperty('--hbx-psani-h', Math.round(tb.getBoundingClientRect().height) + 'px');
        if (prvni) { prvni = false; return; }
        if (tb.style.width) ulozPozdeji('psani', ulozPsani);   // jen když táhl za roh
      });
      tb.hbxRO.observe(tb);
    }
  }

  function modulOpu() {
    var lista = $('.chrome-desktop .board-toolbar') || $('.board-toolbar');
    if (lista && !$('.hbx-opu-btn', lista)) {
      lista.appendChild(tlacitko('hbx-cas-btn hbx-opu-btn', '🖼', 'Nahrát obrázek na opu.peklo.biz (U)', prepniOpu));
    }
  }

  /* ======================================================================
     HLEDÁNÍ: připnuté nahoře (výchozí) nebo plovoucí kdekoli
     Úchyt ⠿ = přetáhnout (pilulka se tím uvolní), 📌 = zpět nahoru.
     ====================================================================== */
  function nastavHledani(stav) {
    var h = stav && stav.rezim === 'plovouci' ? stav : { rezim: 'nahore' };
    html.setAttribute('data-hbx-hledani', h.rezim);
    if (h.rezim === 'plovouci') {
      var x = Math.max(8, Math.min(window.innerWidth - 120, h.x || 0));
      var y = Math.max(8, Math.min(window.innerHeight - 50, h.y || 0));
      html.style.setProperty('--hbx-hx', x + 'px');
      html.style.setProperty('--hbx-hy', y + 'px');
    } else {
      html.style.removeProperty('--hbx-hx');
      html.style.removeProperty('--hbx-hy');
    }
  }
  function modulHledani() {
    if (!modulHledani.hotovo) {
      modulHledani.hotovo = true;
      nastavHledani(nacti('hbx2-hledani', null));
    }
    var slot = $('.🐟-header .search-slot:not(.board-sticky-name *)');
    if (!slot || $('.hbx-hledani-ovl', slot)) return;
    var ovl = el('div', 'hbx-hledani-ovl');
    var uchyt = tlacitko('hbx-hledani-uchyt', '⠿', 'Přetáhnout hledání kamkoli', function () {});
    var pin = tlacitko('hbx-hledani-pin', '📌', 'Připnout hledání nahoru', function () {
      uloz('hbx2-hledani', null);
      nastavHledani(null);
      oznam('Hledání je připnuté nahoře.');
    });
    uchyt.style.touchAction = 'none';
    uchyt.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      e.preventDefault();
      var r = slot.getBoundingClientRect();
      var dx = e.clientX - r.left, dy = e.clientY - r.top;
      try { uchyt.setPointerCapture(e.pointerId); } catch (err) { /* nic */ }
      html.classList.add('hbx-hledani-tah');
      var posledni = null;
      function pohyb(ev) {
        posledni = { rezim: 'plovouci', x: Math.round(ev.clientX - dx), y: Math.round(ev.clientY - dy) };
        nastavHledani(posledni);
      }
      function konec() {
        uchyt.removeEventListener('pointermove', pohyb);
        uchyt.removeEventListener('pointerup', konec);
        uchyt.removeEventListener('pointercancel', konec);
        html.classList.remove('hbx-hledani-tah');
        if (posledni) uloz('hbx2-hledani', posledni);
      }
      uchyt.addEventListener('pointermove', pohyb);
      uchyt.addEventListener('pointerup', konec);
      uchyt.addEventListener('pointercancel', konec);
    });
    ovl.appendChild(uchyt);
    ovl.appendChild(pin);
    slot.appendChild(ovl);
  }

  /* ======================================================================
     STRÁNKOVÁNÍ BEZ ČÍSEL: hluboko v historii (?f=…) Okoun nezná čísla
     stran a ukazuje kolečka. Doplníme krátké datum z popisku odkazu.
     ====================================================================== */
  function modulDatumyStran() {
    $$('.pager .button').forEach(function (b) {
      var txt = (b.textContent || '').trim();
      var t = b.getAttribute('title') || b.getAttribute('aria-label') || '';
      // čísla stran a šipky (nejnovější / novější / starší / nejstarší) nechat být
      if (/\d/.test(txt) || /nejnov|nověj|starš|nejstar/i.test(t)) { b.removeAttribute('data-hbx-datum'); return; }
      var m = t.match(/(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})/);
      var kratke = m ? m[1] + '.' + m[2] + '.' + m[3].slice(2) : '';
      if (!kratke) {                       // nová verze Okouna: datum jen v odkazu ?f=RRRRMMDD-…
        var h = /[?&]f=(\d{4})(\d{2})(\d{2})/.exec(b.getAttribute('href') || '');
        if (h) kratke = (+h[3]) + '.' + (+h[2]) + '.' + h[1].slice(2);
      }
      if (!kratke && b.classList.contains('active')) kratke = 'tady';
      if (kratke && b.getAttribute('data-hbx-datum') !== kratke) b.setAttribute('data-hbx-datum', kratke);
    });
  }

  /* ======================================================================
     ROZBITÉ OBRÁZKY: co se nenačte, zmizí i s místem
     ====================================================================== */
  function oznacRozbity(img) {
    if (!img || img.tagName !== 'IMG' || img.classList.contains('hbx-chybi')) return;
    if (img.closest('.hbx-dok, .hbx-paleta, .hbx-koncept, .hbx-opu, .hbx-chybi-pozn')) return;
    // jeden pokus znovu (dočasný výpadek serveru, přerušené spojení)
    var pokus = img.getAttribute('data-hbx-znovu');
    if (!pokus) {
      img.setAttribute('data-hbx-znovu', '1');
      setTimeout(function () {
        if (!img.isConnected || img.complete && img.naturalWidth > 0) return;
        img.setAttribute('data-hbx-znovu', '2');
        var src = img.getAttribute('src');
        if (src) img.setAttribute('src', src);
        // když prohlížeč chybu podruhé neohlásí, rozhodne kontrola po chvíli
        setTimeout(function () { if (img.isConnected && img.complete && img.naturalWidth === 0) oznacRozbity(img); }, 5000);
      }, 4000);
      return;
    }
    if (pokus !== '2' || img.complete && img.naturalWidth > 0) return;
    img.classList.add('hbx-chybi');
    // schovej i obal, který bez obrázku nic nenese (rámeček, odkaz, prázdný čtverec)
    var stop = img.closest('.markdown, .html-body, .body, .🐟-content, article.post') || document.body;
    var kus = img;
    while (kus.parentElement && kus.parentElement !== stop && jenObal(kus.parentElement)) kus = kus.parentElement;
    kus.classList.add('hbx-chybi');
    var sObrazkem = img.closest('.okimg-sized');
    if (sObrazkem) sObrazkem.classList.add('hbx-chybi');
    // nenápadná stopa, že tu obrázek byl (s odkazem na původní adresu)
    if (ANONYM || !img.closest('article.post')) return;
    var odkaz = img.closest('a[href]');
    var adresa = odkaz ? odkaz.getAttribute('href') : img.getAttribute('src');
    if (kus.nextElementSibling && kus.nextElementSibling.classList.contains('hbx-chybi-pozn')) return;
    var pozn = el('a', 'hbx-chybi-pozn', 'obrázek už není dostupný');
    pozn.href = adresa || '#';
    pozn.target = '_blank';
    pozn.rel = 'noopener noreferrer';
    pozn.title = adresa ? 'Původní adresa: ' + adresa : 'Obrázek se nepodařilo načíst';
    kus.parentNode.insertBefore(pozn, kus.nextSibling);
  }
  // obal je „prázdný“, když kromě rozbitých obrázků nenese text (holá adresa
  // se nepočítá) ani jiný obrázek, video či vložený obsah
  function jenObal(n) {
    if (n.querySelector('img:not(.hbx-chybi), video, iframe, audio, canvas, svg:not(.hbx-ikona-pin)')) return false;
    var t = (n.textContent || '').replace(/\s+/g, ' ').trim();
    return !t || /^(https?:\/\/|www\.)\S+$/i.test(t);
  }

  function modulRozbiteObrazky() {
    if (!modulRozbiteObrazky.hotovo) {
      modulRozbiteObrazky.hotovo = true;
      // chyba načtení „neprobublává“, proto zachytávání (true)
      document.addEventListener('error', function (e) { oznacRozbity(e.target); }, true);
    }
    // obrázky, které selhaly ještě před spuštěním skriptu
    document.querySelectorAll('img:not(.hbx-chybi)').forEach(function (img) {
      if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) oznacRozbity(img);
    });
  }

  /* ======================================================================
     SPOUŠTĚNÍ A HLÍDÁNÍ ZMĚN STRÁNKY
     ====================================================================== */
  var bezi = false;
  /* ======================================================================
     TVÁŘE KLUBU – kdo naposledy psal v hlavním klubu titulní strany
     Do hlavní („živě teď“) dlaždice vykreslí ikony lidí, kteří v klubu
     psali naposledy. Patra 1 · 2 · 4: poslední aktivní je největší,
     každé další patro má dvakrát víc ikon o polovinu menších.
     Po najetí myší se ikona otočí a na rubu je útržek jejího
     posledního příspěvku.
     Data: první stránka klubu (stejná, jakou vidíš v prohlížeči),
     když je na ní málo lidí, ještě jedna starší. Šetrně: cache v prohlížeči,
     nová data nejdřív po TVARE_OBNOVA s, jen když je karta vidět,
     dřív jen tehdy, když dlaždice ukáže novější příspěvek, než máme.
     ====================================================================== */
  var TVARE_PATRA = [1, 2, 4];
  var TVARE_UTRZEK = [170, 80, 34];   // kolik znaků textu se vejde na rub v daném patře
  var TVARE_OBNOVA = 120;          // s – nejkratší rozestup běžné obnovy
  var TVARE_MIN = 30;              // s – nejkratší rozestup vůbec
  var tvareBezi = null;            // slug, který se právě stahuje
  var tvarePosledni = 0;           // kdy jsme naposledy stahovali (ms)

  function tvareCache() { return nacti('hbx2-tvare4', {}) || {}; }
  function tvareUloz(slug, data) {
    var c = tvareCache();
    c[slug] = data;
    var klice = Object.keys(c).sort(function (a, b) { return (c[b].t || 0) - (c[a].t || 0); });
    klice.slice(6).forEach(function (k) { delete c[k]; });   // drž jen pár posledních klubů
    uloz('hbx2-tvare4', c);
    try { localStorage.removeItem('hbx2-tvare'); localStorage.removeItem('hbx2-tvare2'); localStorage.removeItem('hbx2-tvare3'); } catch (e) { /* nic */ }
  }
  function tvareLideZDokumentu(d, mapa, slug) {
    if (klubOmezenyDok(d, slug) || (slug && jeOmezeny(slug))) { if (slug) omezeneOznac(slug); return false; }
    $$('article.post', d).forEach(function (a) {
      var trig = $('.avatar-trigger[aria-label]', a);
      var jmeno = trig ? (trig.getAttribute('aria-label') || '').replace(/^Profil uživatele\s+/, '') : '';
      if (!jmeno) { var au = $('.author, .name-trigger', a); jmeno = au ? au.textContent.trim() : ''; }
      if (!jmeno) return;
      var cas = $('time[datetime]', a);
      var t = cas ? Date.parse(cas.getAttribute('datetime')) || 0 : 0;
      var img = $('.avatar img[src]', a);
      var src = '';
      if (img) { try { src = new URL(img.getAttribute('src'), location.origin).href; } catch (e) { src = ''; } }
      if (src && !/^https:/.test(src)) src = '';
      var o = mapa[jmeno] || (mapa[jmeno] = { n: jmeno, a: '', t: 0, c: 0 });
      o.c++;
      if (src && !o.a) o.a = src;
      if (t >= o.t || (!o.x && !o.m)) {
        var telo = $('.html-body', a) || $('.body', a);
        var text = '', media = null;
        if (telo) {
          $$('blockquote, .quote, script, style', telo).forEach(function (q) { q.remove(); });   // citace cizího textu pryč
          media = tvareMedia(telo, a);
          text = (telo.textContent || '').replace(/\s+/g, ' ').trim();
        }
        if (text || media) { o.x = text ? zkrat(text, 200) : ''; o.m = media; }
        if (t >= o.t) { o.p = a.getAttribute('data-post-id') || (a.id || '').replace(/^p/, ''); o.v = a.getAttribute('data-thread-id') || ''; }
        if (t && NASTAVENI.emoce) emoZapamatuj(jmeno, text ? emoAnalyza(text) : null, t, slug);
      }
      if (t > o.t) o.t = t;
    });
  }
  /* Co je v příspěvku kromě textu: video (YouTube → náhled), jinak fotka.
     Video se nikdy nepřehrává, jen se ukáže obrázek se symbolem ▶. */
  function tvareAbs(u) {
    try { u = new URL(u, location.origin).href; } catch (e) { return ''; }
    return /^https:/.test(u) ? u : '';
  }
  function tvareMedia(telo, post) {
    var nsfw = !!(post.matches('[class*="nsfw" i], [data-nsfw]') || $('[class*="nsfw" i], [data-nsfw], [data-content-rating="NSFW"]', post));
    var html = telo.innerHTML || '';
    var yt = /(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?(?:[^"'\s]*&(?:amp;)?)?v=|shorts\/|live\/)|youtu\.be\/|ytimg\.com\/vi(?:_webp)?\/)([\w-]{11})/.exec(html);
    if (yt) return { typ: 'video', src: 'https://img.youtube.com/vi/' + yt[1] + '/hqdefault.jpg', nsfw: nsfw };
    var vid = $('video, .okoun-embed, iframe', telo);
    if (vid) {
      var plakat = vid.getAttribute('poster') || ($('img', vid) && $('img', vid).getAttribute('src')) || '';
      return { typ: 'video', src: plakat ? tvareAbs(plakat) : '', nsfw: nsfw };
    }
    var obr = $$('img', telo).filter(function (i) {
      var w = parseInt(i.getAttribute('width'), 10);
      return !(w && w < 48) && !/smajl|smile|emoji|emot/i.test((i.getAttribute('src') || '') + ' ' + (i.className || ''));
    })[0];
    if (obr) {
      var src = obr.getAttribute('src') || obr.getAttribute('data-src') || '';
      src = src.replace(/_(?:full|v\d+)\.(webp|jpe?g|png)$/i, '_v400.$1');     // media.okoun.cz: menší varianta stačí
      src = tvareAbs(src);
      if (src) return { typ: 'foto', src: src, nsfw: nsfw };
    }
    return null;
  }
  function tvareStarsiOdkaz(d, slug) {
    var odkazy = $$('a[href*="?f="], a[href*="&f="]', d).filter(function (a) {
      var h = a.getAttribute('href') || '';
      return h.indexOf('/boards/' + slug) >= 0 && !/f=0(\D|$)/.test(h);
    });
    var st = odkazy.filter(function (a) { return /starš/i.test((a.title || '') + ' ' + (a.getAttribute('aria-label') || '') + ' ' + a.textContent); })[0];
    return st ? st.getAttribute('href') : null;
  }
  /* Jen čerstvá realita: stáhne se stránka klubu s nejnovějšími příspěvky.
     Okoun může u přihlášených otevřít klub na prvním nepřečteném (tedy staré
     příspěvky) – proto se nejnovější čas stránky porovná s časem v dlaždici
     a když nesedí, zkusí se adresa s ?f= na nejnovější okamžik. Tváře se berou
     jen z příspěvků za posledních 24 h před nejnovějším; žádné starší stránky. */
  var TVARE_CERSTVE = 24 * 3600e3;
  function tvareStahni(slug, nejnovejsi) {
    if (tvareBezi) return;
    tvareBezi = slug;
    tvarePosledni = Date.now();
    function nactiStranku(adresa) {
      return stahniStranku(adresa)
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status + (r.chyba ? ' · ' + r.chyba : '')); return r.text(); })
        .then(function (text) { return new DOMParser().parseFromString(text, 'text/html'); });
    }
    function maxCas(d) {
      var m = 0;
      $$('article.post time[datetime]', d).forEach(function (t) { var x = Date.parse(t.getAttribute('datetime')) || 0; if (x > m) m = x; });
      return m;
    }
    var zaklad = '/boards/' + encodeURIComponent(slug);
    var kandidati = [zaklad];
    if (nejnovejsi) kandidati.push(zaklad + '?f=' + razitko(new Date(nejnovejsi + 1000)));
    kandidati.push(zaklad + '?f=' + razitko(new Date(Date.now() + 60000)));
    var nej = null, nejCas = -1, chyba = null;
    function zkus(i) {
      if (i >= kandidati.length) return Promise.resolve();
      return nactiStranku(kandidati[i]).then(function (d) {
        if (klubOmezenyDok(d, slug)) { omezeneOznac(slug); throw new Error('omezeny'); }
        if (!$('article.post', d)) throw new Error(/cloudflare|challenge|cf-/i.test(d.documentElement.innerHTML.slice(0, 20000)) ? 'ochrana Cloudflare' : 'stránka bez příspěvků');
        var m = maxCas(d);
        if (m > nejCas) { nej = { d: d, adresa: kandidati[i] }; nejCas = m; }
        if (!nejnovejsi || m >= nejnovejsi - 10 * 60000) return null;   // sedí s dlaždicí → hotovo
        return zkus(i + 1);
      }, function (err) { if (!chyba) chyba = err; return zkus(i + 1); });
    }
    zkus(0)
      .then(function () {
        if (!nej) throw chyba || new Error('stránka bez příspěvků');
        var mapa = {};
        tvareLideZDokumentu(nej.d, mapa, slug);
        var hranice = Math.max(nejCas, nejnovejsi || 0) - TVARE_CERSTVE;
        var lide = Object.keys(mapa).map(function (k) { return mapa[k]; })
          .filter(function (o) { return o.t >= hranice; })
          .sort(function (a, b) { return b.t - a.t || b.c - a.c; })
          .slice(0, TVARE_PATRA.reduce(function (s, n) { return s + n; }, 0));
        tvareUloz(slug, { t: Date.now(), lide: lide, zdroj: nej.adresa, nejnovejsi: nejCas });
        tvareBezi = null;
        modulTvare();
      })
      .catch(function (err) {
        if (jeOmezeny(slug)) { tvareBezi = null; modulTvare(); return; }
        console.warn('[okoun-kapybara+] tváře klubu:', err);
        tvareUloz(slug, { t: Date.now(), lide: [], chyba: 1, zprava: String(err && err.message || err).slice(0, 60) });
        tvareBezi = null;
        modulTvare();
      });
  }
  function tvareOdstin(jmeno) {
    var h = 0;
    for (var i = 0; i < jmeno.length; i++) h = (h * 31 + jmeno.charCodeAt(i)) % 360;
    return h;
  }
  function tvarePred(t) {
    if (!t) return '';
    var s = Math.max(0, Math.round((Date.now() - t) / 1000));
    if (s < 90) return 'právě teď';
    var m = Math.round(s / 60);
    if (m < 60) return 'před ' + m + ' min';
    var h = Math.round(m / 60);
    if (h < 24) return 'před ' + h + ' h';
    var dny = Math.round(h / 24);
    return dny === 1 ? 'včera' : 'před ' + dny + ' dny';
  }
  function tvarePrispevky(c) { return c + (c === 1 ? ' příspěvek' : c < 5 ? ' příspěvky' : ' příspěvků'); }
  function tvareIkona(o, patro, poradi, slug) {
    var t = el('span', 'hbx-tvar');
    // klik na tvář = přímo na ten příspěvek (ne jen do klubu); Ctrl/prostřední = nová karta
    if (o.p && slug && !jeOmezeny(slug)) {
      t.classList.add('hbx-tvar--odkaz');
      t.setAttribute('role', 'link');
      t.title = o.n + ' · ' + tvarePred(o.t) + ' · klik = otevřít tento příspěvek';
      var cil = pritOdkaz(slug, o);
      var jdi = function (e) {
        if (e.button > 1) return;
        e.preventDefault(); e.stopPropagation();
        pritJdi(cil, e.ctrlKey || e.metaKey || e.button === 1);
      };
      t.addEventListener('click', jdi, true);
      t.addEventListener('auxclick', jdi, true);
    }
    t.style.setProperty('--hbx-tvar-h', tvareOdstin(o.n));
    t.style.setProperty('--i', poradi);
    var karta = el('span', 'hbx-tvar__karta');
    if (o.x) emoOznac(t, emoAnalyza(o.x));
    var lic = el('span', 'hbx-tvar__lic');
    lic.setAttribute('data-hbx-pismeno', (o.n.replace(/[^0-9A-Za-zÀ-ž]/g, '').charAt(0) || o.n.charAt(0) || '?').toUpperCase());
    var rub = el('span', 'hbx-tvar__rub');
    var m = o.m && (o.m.typ === 'video' || !o.x) ? o.m : null;   // video vždy, fotka jen když chybí text
    if (m) {
      rub.classList.add('hbx-tvar__rub--media', 'hbx-tvar__rub--' + m.typ);
      if (m.nsfw) rub.classList.add('hbx-tvar__rub--nsfw');
      if (m.src) {
        var nahled = document.createElement('img');
        nahled.className = 'hbx-tvar__nahled';
        nahled.alt = '';
        nahled.loading = 'lazy';
        nahled.decoding = 'async';
        nahled.referrerPolicy = 'no-referrer';
        nahled.addEventListener('error', function () { nahled.remove(); });
        nahled.src = m.src;
        rub.appendChild(nahled);
      }
      if (m.typ === 'video') rub.appendChild(el('span', 'hbx-tvar__play', '▶'));
      if (m.nsfw) rub.appendChild(el('span', 'hbx-tvar__18', '18+'));
      var spodek = el('span', 'hbx-tvar__mpopis');
      if (patro <= 1) spodek.appendChild(el('b', null, o.n + (patro === 0 ? ' · ' + tvarePred(o.t) : '')));
      if (patro === 0 && o.x) spodek.appendChild(el('span', null, zkrat(o.x, 60)));
      if (spodek.childNodes.length) rub.appendChild(spodek);
    } else {
      if (patro <= 1) rub.appendChild(el('b', 'hbx-tvar__kdo', o.n + (patro === 0 ? ' · ' + tvarePred(o.t) : '')));
      rub.appendChild(el('span', 'hbx-tvar__text', o.x ? zkrat(o.x, TVARE_UTRZEK[patro] || 30) : '…'));
    }
    if (patro === 2 && !t.title) t.title = o.n + ' · ' + tvarePred(o.t);
    karta.appendChild(lic);
    karta.appendChild(rub);
    t.appendChild(karta);
    if (o.a) {
      var img = document.createElement('img');
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      img.addEventListener('error', function () { img.remove(); t.classList.add('hbx-tvar--bez'); });
      img.src = o.a;
      lic.appendChild(img);
    } else t.classList.add('hbx-tvar--bez');
    if (patro === 0 && o.t && Date.now() - o.t < 600000) t.classList.add('hbx-tvar--zive');
    if (patro <= 1) {
      var pop = el('span', 'hbx-tvar__popis');
      pop.appendChild(el('b', null, o.n));
      if (patro === 0) pop.appendChild(el('span', 'hbx-tvar__kdy', tvarePred(o.t)));
      lic.appendChild(pop);
    }
    return t;
  }
  function tvareVykresli(obsah, slug, lide) {
    var stary = $('.hbx-tvare', obsah);
    var klic = slug + '|' + lide.map(function (o) { return o.n + '@' + o.t + ':' + (o.x || '').length + (o.m ? o.m.typ : ''); }).join(',');
    if (stary && stary.getAttribute('data-hbx-klic') === klic) {
      var kdy = $('.hbx-tvar__kdy', stary);
      if (kdy && lide[0]) kdy.textContent = tvarePred(lide[0].t);   // jen posunout „před X min“
      var kdo = $('.hbx-tvare__patro--0 .hbx-tvar__kdo', stary);
      if (kdo && lide[0]) kdo.textContent = lide[0].n + ' · ' + tvarePred(lide[0].t);
      var prvni = $('.hbx-tvare__patro--0 .hbx-tvar', stary);
      if (prvni && lide[0]) prvni.classList.toggle('hbx-tvar--zive', Date.now() - lide[0].t < 600000);
      return;
    }
    var blok = el('div', 'hbx-tvare');
    blok.setAttribute('data-hbx-klic', klic);
    blok.setAttribute('aria-label', 'Naposledy psali: ' + lide.slice(0, 7).map(function (o) { return o.n; }).join(', '));
    var schod = el('span', 'hbx-tvare__schody');
    schod.setAttribute('aria-hidden', 'true');
    var i = 0;
    TVARE_PATRA.forEach(function (pocet, patro) {
      var cast = lide.slice(i, i + pocet);
      if (!cast.length) return;
      var p = el('span', 'hbx-tvare__patro hbx-tvare__patro--' + patro);
      cast.forEach(function (o, j) { p.appendChild(tvareIkona(o, patro, i + j, slug)); });
      schod.appendChild(p);
      i += pocet;
    });
    blok.appendChild(schod);
    if (stary) stary.replaceWith(blok);
    else obsah.appendChild(blok);   // na konec – Svelte se mezi své prvky nemíchá; pořadí řeší CSS
  }
  /* Když tváře nejsou, dlaždice aspoň řekne proč (načítá se / chyba / prázdno). */
  function tvareStav(obsah, text, chyba) {
    var b = $('.hbx-tvare', obsah);
    if (b && b.getAttribute('data-hbx-klic') === 'stav:' + text) return;
    var n = el('div', 'hbx-tvare hbx-tvare--stav' + (chyba ? ' hbx-tvare--chyba' : ''));
    n.setAttribute('data-hbx-klic', 'stav:' + text);
    n.appendChild(el('span', 'hbx-tvare__stav', text));
    if (b) b.replaceWith(n); else obsah.appendChild(n);
  }
  function modulTvare() {
    var row = $('.boards-section .list > li:first-child a.row[href^="/boards/"]');
    $$('.hbx-tvare').forEach(function (b) { if (!row || !row.contains(b)) b.remove(); });
    if (!row) return;
    var obsah = $('.content', row) || row;
    var slug = (row.getAttribute('href') || '').replace(/^\/boards\//, '').replace(/[?#].*$/, '');
    if (!slug) return;
    if (jeOmezeny(slug)) { tvareStav(obsah, '🔒 Klub s omezeným vstupem – tváře ani výstřižky se z něj neukazují.'); return; }
    var data = tvareCache()[slug];
    if (data && data.lide && data.lide.length) tvareVykresli(obsah, slug, data.lide);
    else if (NASTAVENI.ladeni) tvareStav(obsah, tvareBezi ? 'načítám tváře…' : data && data.chyba ? 'Tváře se nenačetly (' + (data.zprava || 'chyba') + ').' : data ? 'Na první stránce klubu nejsou příspěvky s autory.' : 'načítám tváře…', !!(data && (data.chyba || !tvareBezi)));
    else { var st0 = $('.hbx-tvare--stav', obsah); if (st0) st0.remove(); }
    if (document.hidden || tvareBezi) return;
    var ted = Date.now();
    if (ted - tvarePosledni < TVARE_MIN * 1000) return;
    var cas = $('time[datetime]', row);
    var nejnovejsi = cas ? Date.parse(cas.getAttribute('datetime')) || 0 : 0;
    var mameNejnovejsi = data && data.lide && data.lide[0] ? data.lide[0].t : 0;
    var stare = !data || ted - data.t > (data.chyba || !(data.lide && data.lide.length) ? TVARE_MIN : TVARE_OBNOVA) * 1000;
    var predbehla = data && !data.chyba && nejnovejsi > mameNejnovejsi + 1000 && ted - data.t > TVARE_MIN * 1000;
    if (stare || predbehla) tvareStahni(slug, nejnovejsi);
  }
  if (NASTAVENI.tvare) {
    setInterval(function () { if (!document.hidden && $('.boards-section')) modulTvare(); }, 60000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && $('.boards-section')) modulTvare(); });
  }

  /* ======================================================================
     SÍŤ PŘÍBUZNÝCH KLUBŮ (🕸 v pruhu klubu, klávesa S, Ctrl+K)
     Plovoucí okno s živým grafem kolem klubu, ve kterém jsi:
     - odkazy na jiné kluby ze záhlaví (uvítací zprávy) klubu
       – plná čára = kluby na sebe odkazují navzájem, čárkovaná = jedním směrem;
       odkazy sousedních klubů se ukážou jako druhý kruh,
     - adresářová struktura témat (Diskuze › Cestování › Konkrétní místa):
       téma je čtvereček, kluby k němu visí tečkovanou čarou, sourozenci
       v tématu jsou kolem; nadtémata nahoře,
     - aktivita: velikost = počet příspěvků, prstenec = čerstvost,
       klub nebo téma bez příspěvku přes 90 dní je tlumené.
     Najetí = zvýrazní sousedy a ukáže kartu, klik = přechod do klubu
     (okno zůstane a síť se přestaví kolem nového klubu), kolečko = zoom,
     tažení pozadí = posun, tažení uzlu = přišpendlení.
     Data: stránky klubů (stejné jako v prohlížeči), čte je postupně
     (nejvýš 20 při otevření, s pauzou) a pamatuje si je 24 h.
     ====================================================================== */
  var SIT_TTL = 24 * 3600e3, SIT_TTL_TEMA = 6 * 3600e3, SIT_TTL_CHYBA = 3600e3;
  var SIT_MAX_STAZENI = 24, SIT_MAX_DRUHY = 40, SIT_MAX_SOUROZENCI = 14;
  var SIT_SPI = 90 * 24 * 3600e3;
  var SVGNS = 'http://www.w3.org/2000/svg';
  var sitOkno = null, sitStav = null;

  function sitCache() { return nacti('hbx2-sit', {}) || {}; }
  function sitUloz(klic, data) {
    var c = sitCache();
    data.t = Date.now();
    c[klic] = data;
    var k = Object.keys(c);
    if (k.length > 400) k.sort(function (a, b) { return c[a].t - c[b].t; }).slice(0, k.length - 400).forEach(function (x) { delete c[x]; });
    uloz('hbx2-sit', c);
  }
  function sitCerstve(d, ttl) { return d && Date.now() - d.t < (d.chyba ? SIT_TTL_CHYBA : ttl); }

  /* --- čtení dat stránky (SvelteKit je vkládá do skriptu jako JS literály) --- */
  function sitRetezec(s, i) {
    var j = i + 1;
    while (j < s.length && s.charAt(j) !== '"') j += s.charAt(j) === '\\' ? 2 : 1;
    var v = null;
    try { v = JSON.parse(s.slice(i, j + 1).replace(/\\'/g, "'").replace(/\\x([0-9a-fA-F]{2})/g, '\\u00$1')); } catch (e) { v = null; }
    return { v: v, konec: j + 1 };
  }
  function sitKonecHodnoty(s, p) {          // konec jednoho argumentu (do čárky nebo závorky)
    var d = 0;
    for (; p < s.length; p++) {
      var ch = s.charAt(p);
      if (ch === '"') { p = sitRetezec(s, p).konec - 1; continue; }
      if ('{[('.indexOf(ch) >= 0) d++;
      else if ('}])'.indexOf(ch) >= 0) { if (d === 0) return p; d--; }
      else if (ch === ',' && d === 0) return p;
    }
    return p;
  }
  // Hodnota předaná jako parametr obalující funkce: (function(a,b){return {…}}("text", …))
  function sitArgument(s, pos, ident) {
    var j = s.lastIndexOf('(function(', pos);
    if (j < 0) return null;
    var z = s.indexOf(')', j);
    var idx = s.slice(j + 10, z).split(',').map(function (x) { return x.trim(); }).indexOf(ident);
    if (idx < 0) return null;
    var k = s.indexOf('{', z), d = 0;
    for (; k < s.length; k++) {
      var c = s.charAt(k);
      if (c === '"') { k = sitRetezec(s, k).konec - 1; continue; }
      if ('{[('.indexOf(c) >= 0) d++;
      else if ('}])'.indexOf(c) >= 0) { d--; if (d === 0) break; }
    }
    if (s.charAt(k + 1) !== '(') return null;
    var p = k + 2;
    for (var n = 0; n <= idx; n++) {
      while (/\s/.test(s.charAt(p))) p++;
      var val = null, konec;
      if (s.charAt(p) === '"') { var r = sitRetezec(s, p); val = r.v; konec = r.konec; }
      else { konec = sitKonecHodnoty(s, p); var t = s.slice(p, konec).trim(); if (/^-?\d+(\.\d+)?$/.test(t)) val = Number(t); }
      if (n === idx) return val;
      p = konec;
      while (/\s/.test(s.charAt(p))) p++;
      if (s.charAt(p) !== ',') return null;
      p++;
    }
    return null;
  }
  function sitHodnota(s, i) {
    if (s.charAt(i) === '"') return sitRetezec(s, i).v;
    var m = /^(?:-?\d+(?:\.\d+)?|[A-Za-z_$][\w$]*)/.exec(s.slice(i, i + 40));
    if (!m) return null;
    var t = m[0];
    if (/^-?\d/.test(t)) return Number(t);
    if (/^(null|undefined|void|true|false|new)$/.test(t)) return null;
    return sitArgument(s, i, t);
  }
  function sitKlic(s, klic, od, po) {
    var re = new RegExp('[{,]' + klic + ':', 'g');
    re.lastIndex = od;
    var m = re.exec(s);
    if (!m || m.index > po) return null;
    return sitHodnota(s, m.index + m[0].length);
  }
  function sitTextZHtml(h) {
    try { return (new DOMParser().parseFromString(String(h || ''), 'text/html').body.textContent || '').replace(/\s+/g, ' ').trim(); }
    catch (e) { return ''; }
  }
  function sitSlugZAdresy(href) {
    var m = /^(?:https?:\/\/(?:www\.|kapybara\.)?okoun\.cz)?\/boards\/([^/?#\s"'<>]+)/i.exec(String(href || '').trim());
    if (!m) return null;
    var s;
    try { s = decodeURIComponent(m[1]); } catch (e) { s = m[1]; }
    return s.toLowerCase();
  }
  function sitOdkazy(htmlText, vlastni) {
    var nalez = {}, seznam = [];
    function pridej(href, text) {
      var s = sitSlugZAdresy(href);
      if (!s || s === vlastni || nalez[s]) return;
      nalez[s] = 1;
      text = (text || '').replace(/\s+/g, ' ').trim();
      if (/okoun\.cz|^https?:|\/boards\/|^(zde|tady|sem|odkaz|klub|link)$/i.test(text) || text.length < 2) text = '';
      seznam.push([s, zkrat(text, 50)]);
    }
    try {
      $$('a[href]', new DOMParser().parseFromString(String(htmlText || ''), 'text/html')).forEach(function (a) { pridej(a.getAttribute('href'), a.textContent); });
    } catch (e) { /* nic */ }
    (String(htmlText || '').match(/https?:\/\/(?:www\.|kapybara\.)?okoun\.cz\/boards\/[^\s"'<>]+/gi) || []).forEach(function (u) { pridej(u, ''); });
    return seznam.slice(0, 40);
  }
  function sitTema(s, i) {                  // topic:{id:36,name:"…",parent:{id:21,name:"…",parent:{…}}}
    var re = /(topic|parent):\{id:(\d+),name:/g, cesta = [], posledni = i;
    re.lastIndex = i;
    for (var n = 0; n < 8; n++) {
      var m = re.exec(s);
      if (!m || m.index - posledni > 300) break;
      var jmeno = sitHodnota(s, m.index + m[0].length);
      cesta.push([+m[2], String(jmeno || 'téma ' + m[2])]);
      posledni = m.index + m[0].length;
    }
    return cesta;                             // od nejbližšího tématu ke kořeni
  }
  function sitZKlubu(text, slug) {
    var out = { n: '', c: 0, p: 0, d: '', l: [], tema: [] };
    var zamceno = klubOmezenyText(text, slug);
    if (zamceno) omezeneOznac(slug);
    else if (jeOmezeny(slug) && text.indexOf('board:{') >= 0) { var om = omezene(); delete om[slug]; uloz('hbx2-omezene', om); }
    var b = text.indexOf('board:{board:{');
    if (b < 0) b = text.indexOf('board:{');
    // data jiného klubu (po přechodu v aplikaci zůstávají v stránce staré) se nečtou
    if (b >= 0 && slug && text.slice(b, b + 5000).toLowerCase().indexOf('slug:"' + String(slug).toLowerCase() + '"') < 0) b = -1;
    if (b >= 0) {
      var po = b + 80000;
      out.n = String(sitKlic(text, 'name', b, po) || '');
      out.c = +sitKlic(text, 'articlesCount', b, po) || 0;
      var lp = sitKlic(text, 'lastPosted', b, po);
      out.p = lp ? Date.parse(lp) || 0 : 0;
      out.d = zkrat(sitTextZHtml(sitKlic(text, 'description', b, po)), 160);
      var uv = zamceno ? '' : sitKlic(text, 'htmlWelcomeMsg', b, po) || sitKlic(text, 'welcomeMsg', b, po) || '';
      out.l = sitOdkazy(uv, slug);
      if (zamceno) out.d = '';
      var ti = text.indexOf('topic:{', b);
      if (ti >= 0 && ti < po) out.tema = sitTema(text, ti);
    }
    if (zamceno) { out.omezeny = 1; return out; }
    try {
      var d = new DOMParser().parseFromString(text, 'text/html');
      if (!out.l.length) { var w = $('.welcome-section', d); if (w) out.l = sitOdkazy(w.innerHTML, slug); }
      if (!out.n) { var h = $('.board-header h1, h1', d); if (h) out.n = h.textContent.trim(); }
      if (!out.tema.length) {             // drobečky „Téma: Diskuze / Věda…“ přímo ze stránky
        out.tema = $$('nav.topic-path a[href^="/topics/"], .topic-path a[href^="/topics/"]', d).map(function (a) {
          var m = /\/topics\/(\d+)/.exec(a.getAttribute('href') || '');
          return m ? [+m[1], (a.textContent || '').trim()] : null;
        }).filter(function (x) { return x && x[1]; }).reverse();
      }
      // kdo tu píše (první stránka) – pro vazbu „společní pisatelé“
      var lide = {};
      $$('article.post .avatar-trigger[aria-label]', d).forEach(function (t) {
        var n = (t.getAttribute('aria-label') || '').replace(/^Profil uživatele\s+/, '').trim();
        if (n) lide[n] = (lide[n] || 0) + 1;
      });
      out.a = Object.keys(lide).sort(function (x, y) { return lide[y] - lide[x]; }).slice(0, 60);
      // na které kluby lidé odkazují v příspěvcích – vazba „zmínka“
      var zm = {};
      $$('article.post .html-body a[href], article.post .body a[href]', d).forEach(function (a) {
        var s2 = sitSlugZAdresy(a.getAttribute('href'));
        if (s2 && s2 !== slug) zm[s2] = (zm[s2] || 0) + 1;
      });
      out.z = Object.keys(zm).sort(function (x, y) { return zm[y] - zm[x]; }).slice(0, 12).map(function (k) { return [k, zm[k]]; });
    } catch (e) { /* nic */ }
    return out;
  }
  function sitStahni(adresa) {
    return stahniStranku(adresa).then(function (r) {
      if (r.status === 404) return { nenalezen: true };
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.text().then(function (t) { return { text: t }; });
    });
  }
  function sitZtetoStranky(slug) {
    var m = /^\/boards\/([^/?#]+)/.exec(location.pathname);
    var tady = m ? (function () { try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; } })().toLowerCase() : '';
    if (!tady || tady !== String(slug).toLowerCase() || !document.querySelector('article.post, .board-header, nav.topic-path')) return null;
    var text = '<!doctype html>' + document.documentElement.outerHTML;
    var data = sitZKlubu(text, slug);
    if (!data.n && !data.tema.length) return null;
    data.tady = 1;
    sitUloz('k:' + slug, data);
    if (!data.omezeny) { try { var o = sitVytez(document, slug); if (o.n && !sitHl()[slug]) sitHlSloz(slug, o); } catch (e) { /* nic */ } }
    return data;
  }
  function sitStahniKlub(slug) {
    var tady = sitZtetoStranky(slug);       // aktuální klub: hned ze stránky, stažení jen doplní odkazy ze záhlaví
    return sitStahni('/boards/' + encodeURIComponent(slug)).then(function (r) {
      var data = r.nenalezen ? { nenalezen: 1, l: [], tema: [] } : sitZKlubu(r.text, slug);
      if (tady && !data.omezeny) {
        if (!data.n) data.n = tady.n;
        if (!(data.tema || []).length) data.tema = tady.tema;
        if (!(data.l || []).length) data.l = tady.l;
        if (!(data.a || []).length) data.a = tady.a;
      }
      sitUloz('k:' + slug, data);
      if (!r.nenalezen && !data.omezeny && !sitHl()[slug]) {
        try { var o = sitVytez(new DOMParser().parseFromString(r.text, 'text/html'), slug); if (o.n) sitHlSloz(slug, o); } catch (e) { /* nic */ }
      }
    }, function (e) { if (!tady) sitUloz('k:' + slug, { chyba: 1, l: [], tema: [], zprava: String(e && e.message || e).slice(0, 80) }); });
  }
  function sitStahniTema(id) {
    return sitStahni('/topics/' + id).then(function (r) {
      if (r.nenalezen) { sitUloz('t:' + id, { chyba: 1, b: [] }); return; }
      var d = new DOMParser().parseFromString(r.text, 'text/html');
      var h = $('.topic-boards h1, h1', d);
      var kluby = $$('.topic-boards a.row[href^="/boards/"], a.row[href^="/boards/"]', d).map(function (a) {
        var t = $('time[datetime]', a), pc = $('.posts-count', a), nm = $('.name', a);
        return [sitSlugZAdresy(a.getAttribute('href')), nm ? nm.textContent.trim() : '', t ? Date.parse(t.getAttribute('datetime')) || 0 : 0, pc ? parseInt(pc.textContent.replace(/\D/g, ''), 10) || 0 : 0];
      }).filter(function (x) { return x[0]; });
      var videno = {};
      kluby = kluby.filter(function (x) { if (videno[x[0]]) return false; videno[x[0]] = 1; return true; });
      var pod = $$('.topic-sidebar a[href^="/topics/"]', d).map(function (a) {
        var m = /\/topics\/(\d+)/.exec(a.getAttribute('href') || '');
        return m ? [+m[1], (a.textContent || '').trim()] : null;
      }).filter(function (x) { return x && x[0] !== +id && x[1]; });
      sitUloz('t:' + id, { n: h ? h.textContent.trim() : '', b: kluby, pod: pod.slice(0, 30) });
    }, function () { sitUloz('t:' + id, { chyba: 1, b: [] }); });
  }

  /* --- HLUBINA: odkazy z příspěvků do minulosti ---
     Ze stránek klubu (nejnovější, pak ?f=čas o kus starší…) skript čte
     každý příspěvek: kdo ho napsal, na koho reaguje (Reakce na X), na které
     kluby a na které weby odkazuje. Ukládá jen součty (hbx2-sit-hl), ne texty.
     Čte šetrně: 1 stránka za 1,5 s, 12 stran na jedno otevření sítě
     (tlačítko ⏬ přidá dalších 12), nejvýš 120 stran na klub. Příště
     pokračuje tam, kde skončil. */
  var SIT_HL_KOLO = 30, SIT_HL_MAX = 400, SIT_HL_KLUBU = 40, SIT_HL_SOUSED = 8, SIT_HL_SOUSEDU = 8;
  var SIT_MAX_OKOUNI = 14, SIT_MAX_WEBY = 12;
  function sitHl() { return nacti('hbx2-sit-hl', {}) || {}; }
  function sitDomena(href) {
    var u;
    try { u = new URL(href, location.origin); } catch (e) { return null; }
    if (!/^https?:$/.test(u.protocol)) return null;
    var h = u.hostname.toLowerCase().replace(/^(www\d?|m|mobile|amp)\./, '');
    if (/(^|\.)okoun\.cz$|cloudfront\.net$|^localhost$/.test(h) || !/\./.test(h)) return null;
    if (h === 'youtu.be') h = 'youtube.com';
    if (h === 'x.com') h = 'twitter.com';
    return h;
  }
  function sitVytez(d, slug) {
    var o = { n: 0, od: 0, kl: {}, web: {}, au: {}, re: {}, lk: {}, lp: {} };
    $$('article.post', d).forEach(function (a) {
      var au = emoAutor(a);
      var cas = $('.post-header time[datetime], header time[datetime]', a) || $('time[datetime]', a);
      var t = cas ? Date.parse(cas.getAttribute('datetime')) || 0 : 0;
      o.n++;
      if (t && (!o.od || t < o.od)) o.od = t;
      if (au) {
        o.au[au] = (o.au[au] || 0) + 1;
        var p = a.getAttribute('data-post-id') || (a.id || '').replace(/^p/, '');
        if (p && (!o.lp[au] || t > o.lp[au][2])) o.lp[au] = [p, a.getAttribute('data-thread-id') || '', t];
        var rl = $('.reply-link strong', a);
        var b = rl ? rl.textContent.trim() : '';
        if (b && b !== au) o.re[au + '>' + b] = (o.re[au + '>' + b] || 0) + 1;
      }
      var telo = $('.html-body', a) || $('.body', a);
      var hrefy = $$('.html-body a[href], .body a[href]', a).map(function (x) { return x.getAttribute('href'); });
      if (telo) (telo.textContent.match(/https?:\/\/[^\s<>"')\]]+/g) || []).forEach(function (u) { if (hrefy.indexOf(u) < 0) hrefy.push(u); });
      hrefy.forEach(function (href) {
        var cil = null;
        var s = sitSlugZAdresy(href);
        if (s) { if (s !== slug) { o.kl[s] = (o.kl[s] || 0) + 1; cil = 'k:' + s; } }
        else { var dm = sitDomena(href); if (dm) { o.web[dm] = (o.web[dm] || 0) + 1; cil = 'w:' + dm; } }
        if (cil && au) o.lk[au + '|' + cil] = (o.lk[au + '|' + cil] || 0) + 1;
      });
    });
    return o;
  }
  function sitOrez(m, n) {
    var k = Object.keys(m);
    if (k.length <= n) return m;
    var out = {};
    k.sort(function (a, b) { return m[b] - m[a]; }).slice(0, n).forEach(function (x) { out[x] = m[x]; });
    return out;
  }
  function sitTop(m, n) { return Object.keys(m || {}).sort(function (a, b) { return m[b] - m[a]; }).slice(0, n).map(function (k) { return [k, m[k]]; }); }
  function sitHlSloz(slug, o, znac) {
    var A = sitHl();
    var z = A[slug] || (A[slug] = { t: 0, od: 0, str: 0, n: 0, kl: {}, web: {}, au: {}, re: {}, lk: {}, lp: {} });
    if (o) {
      ['kl', 'web', 'au', 're', 'lk'].forEach(function (k) { Object.keys(o[k]).forEach(function (x) { z[k][x] = (z[k][x] || 0) + o[k][x]; }); });
      Object.keys(o.lp).forEach(function (n) { if (!z.lp[n] || o.lp[n][2] > z.lp[n][2]) z.lp[n] = o.lp[n]; });
      z.n += o.n; z.str++;
      if (o.od && (!z.od || o.od < z.od)) z.od = o.od;
      z.kl = sitOrez(z.kl, 80); z.web = sitOrez(z.web, 80); z.au = sitOrez(z.au, 120); z.re = sitOrez(z.re, 200); z.lk = sitOrez(z.lk, 250);
      var lp = {}; Object.keys(z.au).forEach(function (n) { if (z.lp[n]) lp[n] = z.lp[n]; }); z.lp = lp;
    }
    if (znac) Object.keys(znac).forEach(function (k) { z[k] = znac[k]; });
    z.t = Date.now();
    var k = Object.keys(A);
    if (k.length > SIT_HL_KLUBU) k.sort(function (a, b) { return A[a].t - A[b].t; }).slice(0, k.length - SIT_HL_KLUBU).forEach(function (x) { if (x !== slug) delete A[x]; });
    uloz('hbx2-sit-hl', A);
    return z;
  }
  function sitHlubina(st) {
    if (!st || st.hlBezi || !sitOkno || sitStav !== st) return;
    var slug = sitHlDalsi(st);
    if (!slug) { sitHlStav(st); return; }
    var z = sitHl()[slug];
    st.hlBezi = true;
    sitHlStav(st);
    var url = '/boards/' + encodeURIComponent(slug) + (z && z.str && z.od ? '?f=' + razitko(new Date(z.od - 1000)) : '');
    stahniStranku(url)
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status + (r.chyba ? ' · ' + r.chyba : '')); return r.text(); })
      .then(function (txt) {
        var d = new DOMParser().parseFromString(txt, 'text/html');
        if (klubOmezenyDok(d, slug)) { omezeneOznac(slug); st.hlKolo = (st.hlKolo || 0) + 1; return; }
        var o = sitVytez(d, slug);
        if (!o.n) {
          if (/cloudflare|challenge|cf-/i.test(txt.slice(0, 20000))) throw new Error('ochrana Cloudflare');
          sitHlSloz(slug, null, { konec: 1 });
        } else if (z && z.od && o.od >= z.od) sitHlSloz(slug, null, { konec: 1 });   // starší stránka už není
        else sitHlSloz(slug, o);
        if (slug === st.stred) st.hlKolo = (st.hlKolo || 0) + 1;
        st.hlChyba = '';
      })
      .catch(function (e) { st.hlChyba = e && e.message || 'síť'; st.hlKolo = 1e9; })
      .then(function () {
        st.hlBezi = false;
        if (!sitOkno || sitStav !== st || st.stred !== slug) return;
        if (st.hlKolo % 2 === 0 || st.hlKolo > 1e8 || (sitHl()[slug] || {}).konec) { sitVykresli(); if (!st.nacita) st.stav.textContent = st.souhrn; }
        sitHlStav(st);
        setTimeout(function () { sitHlubina(st); }, 1500);
      });
  }
  function sitHlDalsi(st) {
    var A = sitHl(), s = st.stred;
    if (jeOmezeny(s)) return null;
    var z = A[s];
    var stredHotov = z && (z.konec || z.str >= SIT_HL_MAX);
    if (!stredHotov && (st.hlKolo || 0) < (st.hlLimit || SIT_HL_KOLO)) return s;
    // sousedé: odkazy ze záhlaví a nejčastěji zmiňované kluby
    var c = sitCache(), sd = c['k:' + s] || {}, kandidati = [];
    (sd.l || []).forEach(function (x) { kandidati.push(x[0]); });
    sitTop(z ? z.kl : {}, 20).forEach(function (x) { if (kandidati.indexOf(x[0]) < 0) kandidati.push(x[0]); });
    kandidati = kandidati.filter(function (k) { return !jeOmezeny(k) && !(c['k:' + k] && (c['k:' + k].nenalezen || c['k:' + k].omezeny)); }).slice(0, SIT_HL_SOUSEDU);
    st.hlSousedu = st.hlSousedu || {};
    for (var i = 0; i < kandidati.length; i++) {
      var zz = A[kandidati[i]];
      if (zz && (zz.konec || zz.str >= SIT_HL_SOUSED)) continue;
      if ((st.hlSousedu[kandidati[i]] || 0) >= SIT_HL_SOUSED) continue;
      st.hlSousedu[kandidati[i]] = (st.hlSousedu[kandidati[i]] || 0) + 1;
      st.hlSoused = kandidati[i];
      return kandidati[i];
    }
    st.hlSoused = '';
    return null;
  }
  function sitHlStav(st) {
    sitDiag(st);
    var e = st.hlEl;
    if (!e) return;
    var z = sitHl()[st.stred];
    e.textContent = '';
    // jen to, co je pro čtenáře užitečné: jak daleko do minulosti síť sahá
    // (bez počtů stran, rychlosti čtení a technických chyb)
    var t = '';
    if (z && z.od) t = '📜 historie od ' + new Date(z.od).toLocaleDateString('cs-CZ') + (z.konec ? ' (od začátku klubu)' : '');
    if (st.hlBezi) t += (t ? ' · ' : '📜 ') + 'doplňuji…';
    if (t) e.appendChild(el('span', null, t));
    var bezi = (st.hlKolo || 0) < (st.hlLimit || SIT_HL_KOLO) && !st.hlChyba;
    if (!st.hlBezi && !bezi && !(z && (z.konec || z.str >= SIT_HL_MAX))) {
      e.appendChild(tlacitko('hbx-sit__hl-dal', '⏬ starší', 'Doplnit síť i ze starších příspěvků klubu', function () {
        st.hlLimit = (st.hlKolo > 1e8 ? 0 : (st.hlKolo || 0)) + SIT_HL_KOLO;
        if (st.hlKolo > 1e8) st.hlKolo = 0;
        st.hlChyba = '';
        sitHlubina(st);
      }));
    }
  }

  /* --- model sítě --- */
  function sitHezkyNazev(slug) { var t = slug.replace(/[_-]+/g, ' ').trim(); return t.charAt(0).toUpperCase() + t.slice(1); }
  function sitPostavGraf(stred) {
    var c = sitCache(), uzly = {}, hrany = {};
    var ted = Date.now();
    var HL = sitHl();
    Object.keys(HL).forEach(function (k) { if (jeOmezeny(k)) delete HL[k]; });
    function pisatele(slug, d) {                 // první stránka + přečtená historie
      var a = (d && d.a ? d.a : []).slice(), h = HL[slug];
      if (h && h.au) Object.keys(h.au).forEach(function (n) { if (a.indexOf(n) < 0) a.push(n); });
      return a;
    }
    function klub(slug, hloubka, nazev) {
      var id = 'k:' + slug, d = c[id];
      var u = uzly[id];
      if (!u) u = uzly[id] = { id: id, typ: 'klub', slug: slug, hloubka: hloubka, n: '', c: 0, p: 0, d: '', tema: [] };
      u.hloubka = Math.min(u.hloubka, hloubka);
      if (d && !d.chyba && !d.nenalezen) { u.n = d.n || u.n; u.c = d.c || u.c; u.p = d.p || u.p; u.d = d.d || ''; u.tema = d.tema || []; u.znam = 1; }
      if ((d && d.omezeny) || jeOmezeny(slug)) { u.omezeny = 1; u.d = ''; }
      if (d && d.nenalezen) u.nenalezen = 1;
      if (!u.n && nazev) u.n = nazev;
      return u;
    }
    function tema(t, uroven) {
      var id = 't:' + t[0], u = uzly[id];
      if (!u) u = uzly[id] = { id: id, typ: 'tema', tid: t[0], n: t[1], uroven: uroven, p: 0, kluby: 0 };
      u.uroven = Math.max(u.uroven, uroven);
      var d = c[id];
      if (d && d.b) { d.b.forEach(function (x) { if (x[2] > u.p) u.p = x[2]; }); u.kluby = d.b.length; }
      return u;
    }
    function hrana(a, b, typ, smer) {
      if (a.id === b.id) return;
      var k = a.id < b.id ? a.id + '|' + b.id : b.id + '|' + a.id;
      var h = hrany[k];
      if (!h) h = hrany[k] = { a: a.id, b: b.id, typ: typ, ab: false, ba: false };
      else if (/^(pise|pise2|reakce|web|odkazuje)$/.test(h.typ) || /^(pise|pise2|reakce|web|odkazuje)$/.test(typ)) return h;
      if (typ === 'odkaz') { h.typ = 'odkaz'; if (smer) { if (a.id === h.a) h.ab = true; else h.ba = true; } }
      else if (typ === 'zminka' && h.typ !== 'odkaz') h.typ = 'zminka';
      else if (typ === 'lide' && h.typ !== 'odkaz' && h.typ !== 'zminka') h.typ = 'lide';
      return h;
    }
    function stromTemat(u) {
      var cesta = u.tema || [];
      var pred = u;
      cesta.forEach(function (t, i) {
        var tu = tema(t, i);
        hrana(pred, tu, i === 0 ? 'tema' : 'strom');
        pred = tu;
      });
    }
    var s = klub(stred, 0);
    s.stred = 1;
    var sd = c['k:' + stred] || { l: [] };
    var prvni = [];
    (sd.l || []).forEach(function (x) { var u = klub(x[0], 1, x[1]); hrana(s, u, 'odkaz', true); prvni.push(u); });
    // kdo odkazuje sem (z toho, co už znám)
    Object.keys(c).forEach(function (k) {
      if (k.indexOf('k:') !== 0 || k === 'k:' + stred || !c[k].l) return;
      if (c[k].l.some(function (x) { return x[0] === stred; })) {
        var u = klub(k.slice(2), 1);
        hrana(u, s, 'odkaz', true);
        if (prvni.indexOf(u) < 0) prvni.push(u);
      }
    });
    if (sitStav.temata) {
      stromTemat(s);
      // sourozenci v tématu
      var list = (s.tema || [])[0];
      var td = list && c['t:' + list[0]];
      if (td && td.b) {
        td.b.slice().sort(function (a, b) { return b[2] - a[2]; }).slice(0, SIT_MAX_SOUROZENCI).forEach(function (x) {
          var u = klub(x[0], 1.5, x[1]);
          if (!u.znam) { u.p = u.p || x[2]; u.c = u.c || x[3]; u.n = u.n || x[1]; }
          u.tema = u.tema && u.tema.length ? u.tema : s.tema;
          hrana(u, tema(list, 0), 'tema');
        });
      }
    }
    if (sitStav.odkazy) {
      var druhych = 0;
      prvni.forEach(function (u) {
        var d = c[u.id];
        if (!d || !d.l) return;
        d.l.forEach(function (x) {
          if (uzly['k:' + x[0]] || druhych < SIT_MAX_DRUHY) {
            if (!uzly['k:' + x[0]]) druhych++;
            hrana(u, klub(x[0], 2, x[1]), 'odkaz', true);
          }
        });
      });
    } else {
      Object.keys(hrany).forEach(function (k) { if (hrany[k].typ === 'odkaz') delete hrany[k]; });
    }
    // zmínky: kluby, na které lidé odkazují přímo v příspěvcích středu
    if (sitStav.odkazy && sd.z) sd.z.slice(0, 8).forEach(function (x) {
      var u = klub(x[0], 1.2);
      var h = hrana(s, u, 'zminka');
      h.zminek = x[1];
    });
    // sousední témata: podtémata nadtématu, z každého pár nejživějších klubů
    if (sitStav.temata && s.tema && s.tema.length) {
      var list0 = s.tema[0], nad = s.tema[1];
      var pd = nad ? c['t:' + nad[0]] : c['t:' + list0[0]];
      var rodic = nad ? tema(nad, 1) : tema(list0, 0);
      if (pd && pd.pod) pd.pod.slice(0, 9).forEach(function (t) {
        if (t[0] === list0[0]) return;
        var tu = tema([t[0], t[1]], 0);
        tu.soused = 1;
        hrana(tu, rodic, 'strom');
        var dd = c['t:' + t[0]];
        if (dd && dd.b) dd.b.slice().sort(function (a, b) { return b[2] - a[2]; }).slice(0, 3).forEach(function (x) {
          var u = klub(x[0], 2, x[1]);
          if (!u.znam) { u.p = u.p || x[2]; u.c = u.c || x[3]; }
          if (!u.tema || !u.tema.length) u.tema = [[t[0], t[1]]].concat(nad ? s.tema.slice(1) : s.tema);
          hrana(u, tu, 'tema');
        });
      });
    }
    // společní pisatelé: kluby, kde píšou stejní lidé (ze všech přečtených klubů)
    var pisS = pisatele(stred, sd);
    if (sitStav.lide && pisS.length) {
      var moji = {};
      pisS.forEach(function (n) { moji[n] = 1; });
      var kandidati = [];
      Object.keys(c).forEach(function (k) {
        if (k.indexOf('k:') !== 0 || k === 'k:' + stred) return;
        var spol = pisatele(k.slice(2), c[k]).filter(function (n) { return moji[n]; });
        if (spol.length >= 2) kandidati.push([k.slice(2), spol]);
      });
      kandidati.sort(function (a, b) { return b[1].length - a[1].length; }).slice(0, 12).forEach(function (x) {
        var u = klub(x[0], uzly['k:' + x[0]] ? 1 : 1.4);
        var h = hrana(s, u, 'lide');
        h.lide = x[1].length;
        h.jmena = x[1].slice(0, 8);
      });
      // i mezi sousedy navzájem (jen silné vazby, ať je síť čitelná)
      var znami = Object.keys(uzly).filter(function (k) { return uzly[k].typ === 'klub' && !uzly[k].stred && pisatele(k.slice(2), c[k]).length; });
      for (var i = 0; i < znami.length; i++) for (var j = i + 1; j < znami.length; j++) {
        var A = pisatele(znami[i].slice(2), c[znami[i]]), B = {};
        pisatele(znami[j].slice(2), c[znami[j]]).forEach(function (n) { B[n] = 1; });
        var sp = A.filter(function (n) { return B[n]; });
        if (sp.length >= 3) { var hh = hrana(uzly[znami[i]], uzly[znami[j]], 'lide'); hh.lide = Math.max(hh.lide || 0, sp.length); hh.jmena = hh.jmena || sp.slice(0, 8); }
      }
    }
    // HLUBINA: zmínky klubů z celé přečtené historie, okouni, reakce, weby
    var hl = HL[stred];
    if (hl) {
      if (sitStav.odkazy) sitTop(hl.kl, 14).forEach(function (x) {
        var u = klub(x[0], uzly['k:' + x[0]] ? uzly['k:' + x[0]].hloubka : 1.2);
        var h = hrana(s, u, 'zminka');
        if (h) h.zminek = Math.max(h.zminek || 0, x[1]);
      });
      var okn = {};
      if (sitStav.okouni) {
        sitTop(hl.au, SIT_MAX_OKOUNI).forEach(function (x) {
          var lp = hl.lp && hl.lp[x[0]];
          var u = uzly['o:' + x[0]] = { id: 'o:' + x[0], typ: 'okoun', nick: x[0], n: x[0], c: x[1], hloubka: 1, lp: lp || null, p: lp ? lp[2] : 0, slug: stred };
          okn[x[0]] = u;
          var h = hrana(u, s, 'pise');
          if (h) h.pocet = x[1];
        });
        sitTop(hl.re, 400).filter(function (x) { var ab = x[0].split('>'); return okn[ab[0]] && okn[ab[1]]; }).slice(0, 30).forEach(function (x) {
          var ab = x[0].split('>');
          var h = hrana(okn[ab[0]], okn[ab[1]], 'reakce');
          if (h) { h.reakci = (h.reakci || 0) + x[1]; (h.smery || (h.smery = {}))[ab[0]] = x[1]; }
        });
        Object.keys(uzly).forEach(function (k) {                    // kde jinde píšou
          if (k.indexOf('k:') !== 0 || uzly[k].stred) return;
          pisatele(k.slice(2), c[k]).forEach(function (n) {
            var o = okn[n];
            if (o && (o.jinde || 0) < 3) { o.jinde = (o.jinde || 0) + 1; hrana(o, uzly[k], 'pise2'); }
          });
        });
      }
      if (sitStav.odkazy) Object.keys(uzly).forEach(function (k) {     // zmínky mezi sousedy navzájem
        if (k.indexOf('k:') !== 0 || uzly[k].stred) return;
        var hs = HL[k.slice(2)];
        if (!hs) return;
        sitTop(hs.kl, 12).forEach(function (x) {
          var cil = uzly['k:' + x[0]];
          if (!cil || cil.id === k || x[1] < 2) return;
          var h = hrana(uzly[k], cil, 'zminka');
          if (h && h.typ === 'zminka') h.zminek = Math.max(h.zminek || 0, x[1]);
        });
      });
      if (sitStav.weby) sitTop(hl.web, SIT_MAX_WEBY).forEach(function (x) {
        var u = uzly['w:' + x[0]] = { id: 'w:' + x[0], typ: 'web', dom: x[0], n: x[0], c: x[1], hloubka: 1.3 };
        var h = hrana(s, u, 'web');
        if (h) h.pocet = x[1];
      });
      if (sitStav.okouni) {
        var naOkouna = {};
        sitTop(hl.lk, 250).forEach(function (x) {
          var i = x[0].indexOf('|'), n = x[0].slice(0, i), cil = x[0].slice(i + 1);
          var o = okn[n], cu = uzly[cil];
          if (!o || !cu || cu.stred || (naOkouna[n] || 0) >= 3) return;
          naOkouna[n] = (naOkouna[n] || 0) + 1;
          var h = hrana(o, cu, 'odkazuje');
          if (h) h.pocet = (h.pocet || 0) + x[1];
        });
      }
    }
    if (sitStav.temata) Object.keys(uzly).forEach(function (k) { var u = uzly[k]; if (u.typ === 'klub' && !u.stred && u.hloubka <= 1.5) stromTemat(u); });
    // uzly bez hrany (vypnuté odkazy) pryč, kromě středu
    var pouzite = {};
    pouzite['k:' + stred] = 1;
    Object.keys(hrany).forEach(function (k) { pouzite[hrany[k].a] = 1; pouzite[hrany[k].b] = 1; });
    Object.keys(uzly).forEach(function (k) { if (!pouzite[k]) delete uzly[k]; });
    // aktivita témat: nejčerstvější známý klub uvnitř, nadtéma = nejčerstvější podtéma
    Object.keys(uzly).forEach(function (k) {
      var u = uzly[k];
      if (u.typ !== 'klub' || !u.p) return;
      (u.tema || []).forEach(function (t) { var tu = uzly['t:' + t[0]]; if (tu && u.p > tu.p) tu.p = u.p; });
    });
    Object.keys(uzly).forEach(function (k) {
      var u = uzly[k];
      var stari = u.p ? ted - u.p : null;
      u.svezest = stari == null ? 'neznamo' : stari < 3600e3 ? 'zive' : stari < 864e5 ? 'tepla' : stari < 7 * 864e5 ? 'tyden' : stari < SIT_SPI ? 'klid' : 'spi';
    });
    return { uzly: uzly, hrany: Object.keys(hrany).map(function (k) { return hrany[k]; }) };
  }
  function sitCoChybi(stred) {
    var c = sitCache(), fronta = [];
    function chce(k) { if (!sitCerstve(c[k], k.charAt(0) === 't' ? SIT_TTL_TEMA : SIT_TTL) && fronta.indexOf(k) < 0) fronta.push(k); }
    chce('k:' + stred);
    var sd = c['k:' + stred];
    if (!sd) return fronta;
    var list = sd.tema && sd.tema[0], nad = sd.tema && sd.tema[1];
    if (list) chce('t:' + list[0]);
    if (nad) chce('t:' + nad[0]);
    if (sd.l) sd.l.slice(0, 8).forEach(function (x) { chce('k:' + x[0]); });
    if (sitStav.temata) {
      var pd = nad ? c['t:' + nad[0]] : null;
      if (pd && pd.pod) pd.pod.slice(0, 6).forEach(function (t) { if (!list || t[0] !== list[0]) chce('t:' + t[0]); });
    }
    if (sitStav.lide) {
      var td = list && c['t:' + list[0]];
      if (td && td.b) td.b.slice().sort(function (a, b) { return b[2] - a[2]; }).slice(0, 6).forEach(function (x) { if (x[0] !== stred) chce('k:' + x[0]); });
      if (sd.z) sd.z.slice(0, 3).forEach(function (x) { chce('k:' + x[0]); });
    }
    return fronta;
  }

  /* --- vykreslení --- */
  function svgEl(tag, attrs, rodic) {
    var e = document.createElementNS(SVGNS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (rodic) rodic.appendChild(e);
    return e;
  }
  var sitSonda = null, sitIkony = {};
  function sitIkonaKlubu(slug) {
    if (sitIkony[slug] != null) return sitIkony[slug];   // čtení stylu je drahé – jednou na klub
    if (!sitSonda) {
      sitSonda = el('div', 'hbx-sit-sonda');
      sitSonda.setAttribute('aria-hidden', 'true');
      sitSonda.style.display = 'none';
      document.body.appendChild(sitSonda);
    }
    var a = el('a', 'title-link');
    a.setAttribute('href', '/boards/' + slug);
    sitSonda.appendChild(a);
    var cs = getComputedStyle(a);
    var v = (cs.getPropertyValue('--club-emoji') || '').trim() || (cs.getPropertyValue('--club-zaloha') || '').trim();
    a.remove();
    v = v.replace(/^["']|["']$/g, '').trim();
    return (sitIkony[slug] = v && v !== 'none' ? v : '');
  }
  function sitPolomer(u) {
    if (u.typ === 'tema') return 13 + Math.max(0, 3 - u.uroven) * 2;
    if (u.typ === 'okoun') return Math.min(17, 6 + 2.4 * Math.log2(u.c + 1));
    if (u.typ === 'web') return Math.min(17, 7 + 2.2 * Math.log2(u.c + 1));
    var r = u.c ? 8 + 3.2 * Math.log10(u.c + 1) : 10;
    return Math.min(28, r) + (u.stred ? 6 : 0);
  }
  function sitOdstin(t) { var h = 0; for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 360; return h; }
  function sitStaviUzel(u) {
    var cil = u.typ === 'klub' ? '/boards/' + u.slug : u.typ === 'tema' ? '/topics/' + u.tid
      : u.typ === 'web' ? 'https://' + u.dom + '/'
      : (u.lp ? '/boards/' + encodeURIComponent(u.slug) + (u.lp[1] ? '/t/' + u.lp[1] + '?p=' + u.lp[0] : '') + '#article-' + u.lp[0] : '/boards/' + encodeURIComponent(u.slug));
    var a = svgEl('a', { 'class': 'hbx-sit__uzel hbx-sit__uzel--' + u.typ + ' hbx-sit--' + u.svezest + (u.stred ? ' hbx-sit__uzel--stred' : '') + (u.nenalezen ? ' hbx-sit__uzel--nenalezen' : '') + (u.hloubka >= 2 ? ' hbx-sit__uzel--daleko' : ''), href: cil });
    a.setAttribute('data-id', u.id);
    a.style.setProperty('--h', sitOdstin(u.slug || u.n));
    var r = sitPolomer(u);
    if (u.typ === 'okoun') {
      a.style.setProperty('--h', tvareOdstin(u.nick));
      svgEl('circle', { r: r, 'class': 'hbx-sit__kruh hbx-sit__kruh--okoun' }, a);
      var to = svgEl('text', { 'class': 'hbx-sit__ikona hbx-sit__ikona--okoun', 'font-size': Math.round(r * 1.05), dy: '.35em' }, a);
      to.textContent = (u.nick.replace(/[^0-9A-Za-zÀ-ž]/g, '').charAt(0) || u.nick.charAt(0) || '?').toUpperCase();
    } else if (u.typ === 'web') {
      svgEl('rect', { x: -r * .82, y: -r * .82, width: r * 1.64, height: r * 1.64, rx: 3, transform: 'rotate(45)', 'class': 'hbx-sit__web' }, a);
      var tw = svgEl('text', { 'class': 'hbx-sit__ikona hbx-sit__ikona--web', 'font-size': Math.round(r * .95), dy: '.35em' }, a);
      tw.textContent = u.dom.charAt(0).toUpperCase();
    } else if (u.typ === 'klub') {
      if (u.stred) svgEl('circle', { r: r + 12, 'class': 'hbx-sit__zare' }, a);
      svgEl('circle', { r: r + 4, 'class': 'hbx-sit__prsten' }, a);
      svgEl('circle', { r: r, 'class': 'hbx-sit__kruh' }, a);
      var ik = u.omezeny ? '🔒' : sitIkonaKlubu(u.slug) || (u.n || u.slug).charAt(0).toUpperCase();
      var t = svgEl('text', { 'class': 'hbx-sit__ikona', 'font-size': Math.round(r * 1.05), dy: '.35em' }, a);
      t.textContent = ik;
    } else {
      svgEl('rect', { x: -r, y: -r, width: 2 * r, height: 2 * r, rx: 5, 'class': 'hbx-sit__ctverec' }, a);
      var ti = svgEl('text', { 'class': 'hbx-sit__ikona hbx-sit__ikona--tema', 'font-size': Math.round(r * .95), dy: '.35em' }, a);
      ti.textContent = u.uroven >= 2 ? '◆' : u.uroven === 1 ? '▤' : '▢';
    }
    var popis = svgEl('text', { 'class': 'hbx-sit__popis', y: r + 15 }, a);
    popis.textContent = zkrat(u.n || sitHezkyNazev(u.slug || ''), u.stred ? 34 : 24);
    var titul = svgEl('title', null, a);
    titul.textContent = (u.n || u.slug) + (u.typ === 'tema' ? ' (téma)' : u.typ === 'okoun' ? ' (okoun)' : u.typ === 'web' ? ' (web)' : '');
    u.el = a;
    u.r = r;
    return a;
  }
  function sitPred(ms) {
    if (!ms) return 'nevím kdy';
    var d = (Date.now() - ms) / 864e5;
    if (d < 1 / 24) return 'před ' + Math.max(1, Math.round(d * 1440)) + ' min';
    if (d < 1) return 'před ' + Math.round(d * 24) + ' h';
    return typeof stariText === 'function' ? stariText(d) : 'před ' + Math.round(d) + ' dny';
  }
  function sitKarta(u) {
    var k = sitStav.karta;
    k.textContent = '';
    k.hidden = !u;
    if (!u) return;
    if (u.typ === 'okoun' || u.typ === 'web') { sitKartaHl(k, u); return; }
    k.appendChild(el('span', 'hbx-sit__karta-typ', u.typ === 'tema' ? 'téma' + (u.kluby ? ' · ' + u.kluby + ' klubů' : '') : (u.stred ? 'tady jsi' : u.hloubka === 1.5 ? 'stejné téma' : 'klub')));
    k.appendChild(el('b', 'hbx-sit__karta-nazev', u.n || sitHezkyNazev(u.slug || '')));
    if (u.typ === 'klub' && u.tema && u.tema.length) k.appendChild(el('span', 'hbx-sit__karta-cesta', u.tema.slice().reverse().map(function (t) { return t[1]; }).join(' › ')));
    var cisla = [];
    if (u.c) cisla.push(u.c.toLocaleString('cs-CZ') + ' příspěvků');
    cisla.push(u.nenalezen ? 'klub neexistuje' : (u.svezest === 'spi' ? 'spí · ' : '') + 'naposledy ' + sitPred(u.p));
    k.appendChild(el('span', 'hbx-sit__karta-cisla', cisla.join(' · ')));
    if (u.omezeny) k.appendChild(el('span', 'hbx-sit__karta-popis', '🔒 Klub s omezeným vstupem – jeho obsah, pisatelé ani odkazy se v síti neukazují.'));
    if (u.d) k.appendChild(el('span', 'hbx-sit__karta-popis', u.d));
    var ven = 0, dovnitr = 0;
    sitStav.graf.hrany.forEach(function (h) {
      if (h.typ !== 'odkaz') return;
      if (h.a === u.id) { if (h.ab) ven++; if (h.ba) dovnitr++; }
      if (h.b === u.id) { if (h.ba) ven++; if (h.ab) dovnitr++; }
    });
    if (ven || dovnitr) k.appendChild(el('span', 'hbx-sit__karta-odkazy', 'odkazuje na ' + ven + ' · odkazují sem ' + dovnitr));
    sitStav.graf.hrany.forEach(function (h) {
      if (!((h.a === u.id || h.b === u.id) && (h.a === 'k:' + sitStav.stred || h.b === 'k:' + sitStav.stred)) || u.stred) return;
      if (h.lide) k.appendChild(el('span', 'hbx-sit__karta-lide', '👥 ' + h.lide + (h.lide < 5 ? ' společní pisatelé: ' : ' společných pisatelů: ') + (h.jmena || []).join(', ') + (h.lide > (h.jmena || []).length ? '…' : '')));
      if (h.zminek) k.appendChild(el('span', 'hbx-sit__karta-zminka', '💬 zmíněn v příspěvcích ' + h.zminek + '×'));
    });
  }
  function sitKartaHl(k, u) {
    var g = sitStav.graf, jm = function (id) { var x = g.uzly[id]; return x ? (x.n || x.slug || x.dom) : id.slice(2); };
    var reakce = [], odkazy = [], jinde = [], kdo = [];
    g.hrany.forEach(function (h) {
      if (h.a !== u.id && h.b !== u.id) return;
      var druhy = h.a === u.id ? h.b : h.a;
      if (h.typ === 'reakce') reakce.push([jm(druhy), h.reakci || 1]);
      else if (h.typ === 'odkazuje') (u.typ === 'web' ? kdo : odkazy).push([jm(druhy), h.pocet || 1]);
      else if (h.typ === 'pise2') jinde.push(jm(druhy));
    });
    function seznam(x) { return x.sort(function (a, b) { return b[1] - a[1]; }).map(function (y) { return y[0] + ' ' + y[1] + '×'; }).join(', '); }
    if (u.typ === 'okoun') {
      k.appendChild(el('span', 'hbx-sit__karta-typ', 'okoun · píše v tomto klubu'));
      k.appendChild(el('b', 'hbx-sit__karta-nazev', u.nick));
      k.appendChild(el('span', 'hbx-sit__karta-cisla', u.c + ' příspěvků · naposledy ' + sitPred(u.p)));
      if (reakce.length) k.appendChild(el('span', 'hbx-sit__karta-lide', '↩ reaguje s: ' + seznam(reakce)));
      if (odkazy.length) k.appendChild(el('span', 'hbx-sit__karta-zminka', '🔗 odkazuje na: ' + seznam(odkazy)));
      if (jinde.length) k.appendChild(el('span', 'hbx-sit__karta-odkazy', '✎ píše i v: ' + jinde.join(', ')));
      k.appendChild(el('span', 'hbx-sit__karta-popis', 'klik = jeho poslední příspěvek tady'));
    } else {
      k.appendChild(el('span', 'hbx-sit__karta-typ', 'další místo · web'));
      k.appendChild(el('b', 'hbx-sit__karta-nazev', u.dom));
      k.appendChild(el('span', 'hbx-sit__karta-cisla', 'odkazováno ' + u.c + '× v klubu'));
      if (kdo.length) k.appendChild(el('span', 'hbx-sit__karta-lide', '👤 odkazují: ' + seznam(kdo)));
      k.appendChild(el('span', 'hbx-sit__karta-popis', 'klik = otevřít web v nové kartě'));
    }
  }
  function sitZvyrazni(u) {
    var svg = sitStav.svg;
    svg.classList.toggle('hbx-sit--vyber', !!u);
    $$('.hbx-sit-on', svg).forEach(function (x) { x.classList.remove('hbx-sit-on'); });
    if (u) {
      u.el.classList.add('hbx-sit-on');
      sitStav.graf.hrany.forEach(function (h) {
        if (h.a !== u.id && h.b !== u.id) return;
        h.el.classList.add('hbx-sit-on');
        var druhy = sitStav.graf.uzly[h.a === u.id ? h.b : h.a];
        if (druhy) druhy.el.classList.add('hbx-sit-on');
      });
    }
    sitKarta(u);
  }
  function sitVykresli() {
    var st = sitStav, stary = st.graf;
    var graf = sitPostavGraf(st.stred);
    var ids = Object.keys(graf.uzly);
    // zachovat polohy
    ids.forEach(function (k, i) {
      var u = graf.uzly[k], o = stary && stary.uzly[k];
      if (o) { u.x = o.x; u.y = o.y; u.vx = o.vx; u.vy = o.vy; u.pevny = o.pevny; return; }
      if (u.stred) { u.x = 0; u.y = 0; }
      else if (u.typ === 'tema') { u.x = (Math.random() - .5) * 80; u.y = -110 - u.uroven * 90; }
      else if (u.typ === 'okoun') { var ua = Math.PI * (.15 + .7 * Math.random()); u.x = Math.cos(ua) * 170; u.y = Math.sin(ua) * 150 + 60; }
      else if (u.typ === 'web') { u.x = 260 + Math.random() * 60; u.y = (Math.random() - .5) * 220; }
      else { var uh = (i / ids.length) * Math.PI * 2; var d = u.hloubka >= 2 ? 280 : 150; u.x = Math.cos(uh) * d; u.y = Math.sin(uh) * d * .8 + 40; }
      u.vx = 0; u.vy = 0;
    });
    graf.uzly['k:' + st.stred].pevny = true;
    st.graf = graf;
    var svet = st.svet;
    svet.textContent = '';
    var vrstvaH = svgEl('g', { 'class': 'hbx-sit__hrany' }, svet);
    var vrstvaU = svgEl('g', { 'class': 'hbx-sit__uzly' }, svet);
    graf.hrany.forEach(function (h) {
      var cls = 'hbx-sit__hrana hbx-sit__hrana--' + h.typ + (h.typ === 'odkaz' ? (h.ab && h.ba ? ' hbx-sit__hrana--oboustranna' : ' hbx-sit__hrana--jednosmerna') : '');
      h.el = svgEl('line', { 'class': cls }, vrstvaH);
      if (h.typ === 'lide') h.el.style.strokeWidth = Math.min(7, 1 + (h.lide || 2) * .55).toFixed(1);
      if (h.typ === 'reakce') h.el.style.strokeWidth = Math.min(6, .8 + (h.reakci || 1) * .45).toFixed(1);
      if (h.typ === 'pise' || h.typ === 'web') h.el.style.strokeWidth = Math.min(5, .8 + Math.log2((h.pocet || 1) + 1) * .7).toFixed(1);
      if (h.typ === 'odkazuje') h.el.setAttribute('marker-end', 'url(#hbx-sit-sipka2)');
      if (h.typ === 'zminka') h.el.setAttribute('marker-end', 'url(#hbx-sit-sipka2)');
      if (h.typ === 'odkaz' && !(h.ab && h.ba)) h.el.setAttribute('marker-end', 'url(#hbx-sit-sipka)');
      if (h.typ === 'odkaz' && h.ba && !h.ab) { var x = h.a; h.a = h.b; h.b = x; h.ab = true; h.ba = false; }   // šipka vždy od zdroje k cíli
    });
    // nejdřív témata a vzdálené, navrch blízké kluby
    ids.sort(function (a, b) {
      var A = graf.uzly[a], B = graf.uzly[b];
      return (B.typ === 'tema' ? 3 : B.hloubka) - (A.typ === 'tema' ? 3 : A.hloubka);
    }).forEach(function (k) { vrstvaU.appendChild(sitStaviUzel(graf.uzly[k])); });
    var pocK = 0, pocT = 0, pocO = 0, pocW = 0;
    ids.forEach(function (k) { var ty = graf.uzly[k].typ; if (ty === 'tema') pocT++; else if (ty === 'okoun') pocO++; else if (ty === 'web') pocW++; else pocK++; });
    function tvar(n, a, b, c) { return n + ' ' + (n === 1 ? a : n > 1 && n < 5 ? b : c); }
    st.souhrn = tvar(pocK, 'klub', 'kluby', 'klubů') + ' · ' + tvar(pocT, 'téma', 'témata', 'témat') + (pocO ? ' · ' + tvar(pocO, 'okoun', 'okouni', 'okounů') : '') + (pocW ? ' · ' + tvar(pocW, 'web', 'weby', 'webů') : '');
    var s = graf.uzly['k:' + st.stred];
    $('.hbx-okno__titul', sitOkno).textContent = '🕸 Síť klubů · ' + (s.n || sitHezkyNazev(st.stred));
    var prazdno = !graf.hrany.some(function (h) { return h.typ !== 'tema' && h.typ !== 'strom'; });
    st.prazdno.hidden = !(prazdno && !st.nacita);
    sitKarta(null);
    st.teplota = Math.max(st.teplota, stary ? .5 : 1);
    sitPozicuj();
    sitSpust();
  }
  function sitKrok() {
    var g = sitStav.graf, ids = Object.keys(g.uzly), a = sitStav.teplota;
    var U = ids.map(function (k) { return g.uzly[k]; });
    for (var i = 0; i < U.length; i++) {
      var p = U[i];
      for (var j = i + 1; j < U.length; j++) {
        var q = U[j];
        var dx = q.x - p.x, dy = q.y - p.y, d2 = dx * dx + dy * dy || 1, d = Math.sqrt(d2);
        var f = 7000 / d2;
        var min = p.r + q.r + 46;
        if (d < min) f += (min - d) * .25;
        var fx = dx / d * f, fy = dy / d * f;
        p.vx -= fx; p.vy -= fy; q.vx += fx; q.vy += fy;
      }
    }
    g.hrany.forEach(function (h) {
      var p = g.uzly[h.a], q = g.uzly[h.b];
      if (!p || !q) return;
      var delka = h.typ === 'odkaz' ? (p.hloubka >= 2 || q.hloubka >= 2 ? 130 : 200) : h.typ === 'tema' ? 105 : h.typ === 'lide' ? Math.max(120, 230 - (h.lide || 2) * 12) : h.typ === 'zminka' ? 180
        : h.typ === 'pise' ? Math.max(95, 175 - (h.pocet || 1) * 2) : h.typ === 'pise2' ? 230 : h.typ === 'reakce' ? 85 : h.typ === 'web' ? 210 : h.typ === 'odkazuje' ? 190 : 120;
      var dx = q.x - p.x, dy = q.y - p.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      var f = (d - delka) * (h.typ === 'tema' || h.typ === 'strom' ? .05 : h.typ === 'pise2' || h.typ === 'odkazuje' ? .012 : .03);
      var fx = dx / d * f, fy = dy / d * f;
      p.vx += fx; p.vy += fy; q.vx -= fx; q.vy -= fy;
    });
    U.forEach(function (u) {
      if (u.typ === 'tema') u.vy += ((-170 - u.uroven * 110 - (u.soused ? 40 : 0)) - u.y) * .05;   // témata nahoře, nadtémata ještě výš
      else if (u.hloubka === 1.5) u.vy += (-140 - u.y) * .01;   // sourozenci v tématu kolem svého tématu nahoře
      else if (u.typ === 'okoun') u.vy += (200 - u.y) * .006;   // okouni pod klubem
      else if (u.typ === 'web') u.vx += (300 - u.x) * .006;     // weby vpravo
      else u.vy += (90 - u.y) * .004;                            // odkazy spíš pod středem
      u.vx -= u.x * .004; u.vy -= u.y * .002;
      if (u.pevny) { u.vx = 0; u.vy = 0; return; }
      u.vx *= .78; u.vy *= .78;
      u.x += Math.max(-30, Math.min(30, u.vx * a));
      u.y += Math.max(-30, Math.min(30, u.vy * a));
    });
    sitStav.teplota = a * .985;
  }
  function sitPozicuj() {
    var g = sitStav.graf;
    Object.keys(g.uzly).forEach(function (k) { var u = g.uzly[k]; u.el.setAttribute('transform', 'translate(' + u.x.toFixed(1) + ',' + u.y.toFixed(1) + ')'); });
    g.hrany.forEach(function (h) {
      var p = g.uzly[h.a], q = g.uzly[h.b];
      if (!p || !q) return;
      var dx = q.x - p.x, dy = q.y - p.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      var k1 = (p.r + 2) / d, k2 = (q.r + 6) / d;           // čára od okraje k okraji (šipka nezajede do kruhu)
      h.el.setAttribute('x1', (p.x + dx * k1).toFixed(1)); h.el.setAttribute('y1', (p.y + dy * k1).toFixed(1));
      h.el.setAttribute('x2', (q.x - dx * k2).toFixed(1)); h.el.setAttribute('y2', (q.y - dy * k2).toFixed(1));
    });
    if (!sitStav.hybal) sitVejdiSe(.18);
    sitPohled();
  }
  function sitPohled() {
    var v = sitStav.v;
    sitStav.svet.setAttribute('transform', 'translate(' + v.x.toFixed(1) + ',' + v.y.toFixed(1) + ') scale(' + v.k.toFixed(3) + ')');
    sitStav.svg.classList.toggle('hbx-sit--blizko', v.k > 1.15);
  }
  function sitVejdiSe(plynule) {
    var g = sitStav.graf, ids = Object.keys(g.uzly);
    if (!ids.length) return;
    var r = sitStav.svg.getBoundingClientRect();
    if (!r.width) return;
    r = { width: r.width, height: r.height - 30 };   // dole legenda
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    ids.forEach(function (k) { var u = g.uzly[k]; x0 = Math.min(x0, u.x - u.r - 60); x1 = Math.max(x1, u.x + u.r + 60); y0 = Math.min(y0, u.y - u.r - 20); y1 = Math.max(y1, u.y + u.r + 34); });
    var k = Math.min(r.width / (x1 - x0), r.height / (y1 - y0), 1.5);
    var cil = { k: k, x: r.width / 2 - (x0 + x1) / 2 * k, y: r.height / 2 - (y0 + y1) / 2 * k };
    var v = sitStav.v, f = plynule || 1;
    v.k += (cil.k - v.k) * f; v.x += (cil.x - v.x) * f; v.y += (cil.y - v.y) * f;
  }
  function sitSpust() {
    if (sitStav.bezi) return;
    var klid = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (klid) {
      for (var i = 0; i < 400 && sitStav.teplota > .02; i++) sitKrok();
      sitPozicuj(); if (!sitStav.hybal) { sitVejdiSe(1); sitPohled(); }
      return;
    }
    sitStav.bezi = true;
    (function snimek() {
      if (!sitOkno || !sitStav) return;
      for (var i = 0; i < 2; i++) sitKrok();
      sitPozicuj();
      if (sitStav.teplota > .02 || sitStav.tah) requestAnimationFrame(snimek);
      else sitStav.bezi = false;
    })();
  }
  /* Diagnostika v okně sítě: verze, cesta stahování, kolik stránek prošlo
     a kolik ne (s poslední chybou), kolik klubů má data, kolik je 🔒. */
  function sitDiag(st) {
    var e = st && st.diagEl;
    if (!e || !NASTAVENI.ladeni) return;
    var c = sitCache(), s = c['k:' + st.stred], hl = sitHl()[st.stred];
    var znam = 0, chyb = 0, zamc = 0;
    Object.keys(c).forEach(function (k) { if (k.indexOf('k:') !== 0) return; if (c[k].chyba) chyb++; else if (c[k].omezeny) zamc++; else znam++; });
    var t = 'skript ' + VERZE + ' · stahuji ' + strankaCesta() + ' · stránky OK ' + strankaDiag.ok + ' / chyby ' + strankaDiag.chyby +
      ' · klubů s daty ' + znam + (zamc ? ' · 🔒 ' + zamc : '') + (chyb ? ' · nenačteno ' + chyb : '') +
      ' · tento klub: ' + (!s ? 'zatím nenačten' : s.chyba ? 'chyba (' + (s.zprava || '?') + ')' : s.omezeny ? '🔒 omezený vstup' : (s.l || []).length + ' odkazů v záhlaví, ' + (s.a || []).length + ' pisatelů, ' + (s.z || []).length + ' zmínek') +
      (hl ? ' · historie ' + hl.str + ' str.' : '');
    e.textContent = t;
    if (strankaDiag.posledni) e.appendChild(el('b', 'hbx-sit__hl-chyba', ' · poslední chyba: ' + strankaDiag.posledni));
  }
  function sitNacitej() {
    var st = sitStav, stred = st.stred;
    var fronta = sitCoChybi(stred), hotovo = 0, celkem = fronta.length, stazeno = 0;
    function stav() {
      st.nacita = fronta.length > 0 && stazeno < SIT_MAX_STAZENI;
      st.stav.textContent = st.nacita ? 'Skládám síť…' : st.souhrn;
      sitDiag(st);
    }
    function dalsi() {
      if (!sitOkno || sitStav !== st || st.stred !== stred) return;
      stav();
      if (!fronta.length || stazeno >= SIT_MAX_STAZENI) { st.nacita = false; sitVykresli(); stav(); sitHlubina(st); return; }
      var k = fronta.shift();
      stazeno++;
      var p = k.charAt(0) === 't' ? sitStahniTema(k.slice(2)) : sitStahniKlub(k.slice(2));
      p.then(function () {
        hotovo++;
        if (sitCache()[k] && sitCache()[k].chyba) st.chyby = (st.chyby || 0) + 1;
        sitCoChybi(stred).forEach(function (x) { if (x !== k && fronta.indexOf(x) < 0) { fronta.push(x); celkem++; } });
        if (sitOkno && sitStav === st) sitVykresli();
        setTimeout(dalsi, 350);
      });
    }
    st.chyby = 0;
    dalsi();
  }

  /* --- okno --- */
  function sitSlug() { return jeKlub() ? decodeURIComponent(location.pathname.split('/')[2] || '').toLowerCase() : null; }
  function zavriSit() {
    if (sitOkno) { sitOkno.remove(); sitOkno = null; sitStav = null; }
    var b = $('.hbx-sit-btn'); if (b) b.setAttribute('aria-expanded', 'false');
  }
  function prepniSit() { if (sitOkno) zavriSit(); else otevriSit(); }
  function otevriSit(slug) {
    slug = slug || sitSlug();
    if (!slug) { oznam('Síť klubů se otevírá na stránce klubu.'); return; }
    if (sitOkno) { sitPrestav(slug); dopredu(sitOkno); return; }
    var b = $('.hbx-sit-btn'); if (b) b.setAttribute('aria-expanded', 'true');
    var geo = nacti('hbx2-sit-okno', {}) || {};
    var w = Math.min(geo.w || 900, window.innerWidth - 24), h = Math.min(geo.h || 620, window.innerHeight - 24);
    sitOkno = el('section', 'hbx-sit hbx-plovouci');
    sitOkno.setAttribute('role', 'dialog');
    sitOkno.setAttribute('aria-label', 'Síť příbuzných klubů');
    sitOkno.style.width = w + 'px';
    sitOkno.style.height = h + 'px';
    sitOkno.style.left = (geo.x != null ? geo.x : Math.round((window.innerWidth - w) / 2)) + 'px';
    sitOkno.style.top = (geo.y != null ? geo.y : Math.max(12, Math.round((window.innerHeight - h) / 2))) + 'px';

    var stavDat = nacti('hbx2-sit-volby', { odkazy: true, temata: true }) || {};
    sitStav = { stred: slug, odkazy: stavDat.odkazy !== false, temata: stavDat.temata !== false, lide: !BEZ_LIDI && stavDat.lide === true, okouni: !BEZ_LIDI && stavDat.okouni === true, weby: stavDat.weby !== false, v: { k: 1, x: 0, y: 0 }, teplota: 1, hybal: false };

    var lista = el('div', 'hbx-okno__lista hbx-sit__lista');
    lista.appendChild(el('span', 'hbx-okno__titul', '🕸 Síť klubů'));
    function prepinac(znak, popis, klic) {
      var t = tlacitko('hbx-sit__prepinac', znak, popis, function () {
        sitStav[klic] = !sitStav[klic];
        t.setAttribute('aria-pressed', String(sitStav[klic]));
        uloz('hbx2-sit-volby', { odkazy: sitStav.odkazy, temata: sitStav.temata, lide: sitStav.lide, okouni: sitStav.okouni, weby: sitStav.weby });
        sitStav.hybal = false;
        sitVykresli();
        sitNacitej();
      });
      t.setAttribute('aria-pressed', String(sitStav[klic]));
      if (DISKRETNI && (klic === 'lide' || klic === 'okouni')) { t.disabled = true; t.title = '🕶 V diskrétním režimu síť nepracuje s konkrétními lidmi'; }
      return t;
    }
    lista.appendChild(prepinac('🔗 odkazy', 'Odkazy ze záhlaví klubů a zmínky v příspěvcích (zapnout / vypnout)', 'odkazy'));
    lista.appendChild(prepinac('▢ témata', 'Strom témat, kluby ve stejném a v sousedních tématech (zapnout / vypnout)', 'temata'));
    lista.appendChild(prepinac('👥 lidé', 'Společní pisatelé: kluby, kde píšou stejní lidé (zapnout / vypnout)', 'lide'));
    lista.appendChild(prepinac('👤 okouni', 'Okouni tohoto klubu: kdo tu píše, kdo na koho reaguje, kam odkazují a kde jinde píšou (zapnout / vypnout)', 'okouni'));
    lista.appendChild(prepinac('🌐 weby', 'Další místa: weby, na které se v klubu odkazuje (zapnout / vypnout)', 'weby'));
    lista.appendChild(tlacitko('hbx-okno__btn', '⤢', 'Vejít se do okna', function () { sitStav.hybal = false; sitVejdiSe(1); sitPohled(); }));
    lista.appendChild(tlacitko('hbx-okno__btn', '⟳', 'Načíst znovu (zapomene uložená data těchto klubů)', function () {
      var c = sitCache(), sd = c['k:' + sitStav.stred];
      var pryc = ['k:' + sitStav.stred];
      if (sd && sd.l) sd.l.forEach(function (x) { pryc.push('k:' + x[0]); });
      if (sd && sd.tema && sd.tema[0]) pryc.push('t:' + sd.tema[0][0]);
      pryc.forEach(function (k) { delete c[k]; });
      uloz('hbx2-sit', c);
      var A = sitHl(); delete A[sitStav.stred]; uloz('hbx2-sit-hl', A);
      sitStav.hlKolo = 0; sitStav.hlLimit = 0;
      sitStav.graf = null;
      sitVykresli();
      sitNacitej();
    }));
    lista.appendChild(tlacitko('hbx-okno__btn', '📌', 'Vrátit doprostřed v původní velikosti (okno jde přetáhnout za lištu a zvětšit za roh)', function () {
      uloz('hbx2-sit-okno', null);
      var ww = Math.min(900, window.innerWidth - 24), hh = Math.min(620, window.innerHeight - 24);
      sitOkno.style.width = ww + 'px'; sitOkno.style.height = hh + 'px';
      sitOkno.style.left = Math.round((window.innerWidth - ww) / 2) + 'px';
      sitOkno.style.top = Math.max(12, Math.round((window.innerHeight - hh) / 2)) + 'px';
      sitStav.hybal = false;
    }));
    lista.appendChild(tlacitko('hbx-okno__btn hbx-sit__x', '×', 'Zavřít (Esc)', zavriSit));
    lista.title = 'Kruh = klub, malé kolečko = okoun, kosočtverec = web, čtverec = téma · najeď na uzel = sousedé · klik = otevřít · kolečko = zoom · tažení = posun nebo přišpendlení · okno přetáhneš za lištu, zvětšíš za roh';
    sitOkno.appendChild(lista);

    var plocha = el('div', 'hbx-sit__plocha');
    var svg = svgEl('svg', { 'class': 'hbx-sit__svg', width: '100%', height: '100%', role: 'img', 'aria-label': 'Graf příbuzných klubů' }, plocha);
    var defs = svgEl('defs', null, svg);
    var mk = svgEl('marker', { id: 'hbx-sit-sipka', viewBox: '0 0 10 10', refX: '8', refY: '5', markerWidth: '7', markerHeight: '7', orient: 'auto-start-reverse' }, defs);
    svgEl('path', { d: 'M0,1 L9,5 L0,9 z', 'class': 'hbx-sit__sipka' }, mk);
    var mk2 = svgEl('marker', { id: 'hbx-sit-sipka2', viewBox: '0 0 10 10', refX: '8', refY: '5', markerWidth: '6', markerHeight: '6', orient: 'auto-start-reverse' }, defs);
    svgEl('path', { d: 'M0,1 L9,5 L0,9 z', 'class': 'hbx-sit__sipka hbx-sit__sipka--zminka' }, mk2);
    var svet = svgEl('g', { 'class': 'hbx-sit__svet' }, svg);
    var karta = el('div', 'hbx-sit__karta');
    karta.setAttribute('aria-live', 'polite');
    var prazdno = el('div', 'hbx-sit__prazdno', 'Záhlaví tohoto klubu neodkazuje na jiné kluby. Síť proto stojí na tématech a na lidech – a čím víc klubů projdeš, tím víc společných pisatelů najde.');
    prazdno.hidden = true;
    var legenda = el('div', 'hbx-sit__legenda');
    [['hbx-sit__leg--obou', 'odkazují navzájem'], ['hbx-sit__leg--jedno', 'odkaz ze záhlaví'], ['hbx-sit__leg--zminka', 'zmínka v příspěvku'], ['hbx-sit__leg--lide', 'společní pisatelé'], ['hbx-sit__leg--okoun', 'okoun · píše tu'], ['hbx-sit__leg--reakce', 'reagují na sebe'], ['hbx-sit__leg--web', 'web · další místo'], ['hbx-sit__leg--tema', 'téma'], ['hbx-sit__leg--spi', 'spí 90+ dní']].forEach(function (x) {
      var p = el('span', 'hbx-sit__leg ' + x[0]);
      p.appendChild(el('i'));
      p.appendChild(document.createTextNode(x[1]));
      legenda.appendChild(p);
    });
    var stavEl = el('div', 'hbx-sit__stav', '');
    plocha.appendChild(karta);
    plocha.appendChild(prazdno);
    plocha.appendChild(legenda);
    plocha.appendChild(stavEl);
    var hlEl = el('div', 'hbx-sit__hlubina');
    plocha.appendChild(hlEl);
    var diagEl = NASTAVENI.ladeni ? el('div', 'hbx-sit__diag') : null;
    if (diagEl) plocha.appendChild(diagEl);
    sitStav.diagEl = diagEl;
    sitOkno.appendChild(plocha);
    sitStav.hlEl = hlEl;
    sitStav.svg = svg; sitStav.svet = svet; sitStav.karta = karta; sitStav.prazdno = prazdno; sitStav.stav = stavEl;

    /* myš: zoom, posun, tažení uzlů, najetí, klik */
    svg.addEventListener('wheel', function (e) {
      e.preventDefault();
      var r = svg.getBoundingClientRect(), v = sitStav.v;
      var px = e.clientX - r.left, py = e.clientY - r.top;
      var k2 = Math.max(.25, Math.min(4, v.k * Math.exp(-e.deltaY * .0015)));
      v.x = px - (px - v.x) * (k2 / v.k); v.y = py - (py - v.y) * (k2 / v.k); v.k = k2;
      sitStav.hybal = true;
      sitPohled();
    }, { passive: false });
    var tah = null;
    svg.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      var uzelEl = e.target.closest('.hbx-sit__uzel');
      var u = uzelEl && sitStav.graf.uzly[uzelEl.getAttribute('data-id')];
      tah = { x: e.clientX, y: e.clientY, u: u, v0: { x: sitStav.v.x, y: sitStav.v.y }, pohnul: false };
      try { svg.setPointerCapture(e.pointerId); } catch (err) { /* nic */ }
    });
    svg.addEventListener('pointermove', function (e) {
      if (!tah) {
        var uzelEl = e.target.closest && e.target.closest('.hbx-sit__uzel');
        var u = uzelEl && sitStav.graf.uzly[uzelEl.getAttribute('data-id')];
        if (u !== sitStav.najeto) { sitStav.najeto = u; sitZvyrazni(u || null); }
        return;
      }
      var dx = e.clientX - tah.x, dy = e.clientY - tah.y;
      if (!tah.pohnul && Math.abs(dx) + Math.abs(dy) < 5) return;
      tah.pohnul = true;
      sitStav.hybal = true;
      if (tah.u) {
        var r = svg.getBoundingClientRect(), v = sitStav.v;
        tah.u.x = (e.clientX - r.left - v.x) / v.k;
        tah.u.y = (e.clientY - r.top - v.y) / v.k;
        tah.u.pevny = true;
        tah.u.el.classList.add('hbx-sit__uzel--pevny');
        sitStav.teplota = Math.max(sitStav.teplota, .35);
        sitStav.tah = true;
        sitSpust();
      } else {
        svg.classList.add('hbx-sit--posun');
        sitStav.v.x = tah.v0.x + dx; sitStav.v.y = tah.v0.y + dy;
        sitPohled();
      }
    });
    function konecTahu() {
      if (tah && tah.pohnul) sitStav.potlacKlik = Date.now();
      tah = null;
      if (sitStav) sitStav.tah = false;
      svg.classList.remove('hbx-sit--posun');
    }
    svg.addEventListener('pointerup', konecTahu);
    svg.addEventListener('pointercancel', konecTahu);
    svg.addEventListener('pointerleave', function () { if (!tah && sitStav.najeto) { sitStav.najeto = null; sitZvyrazni(null); } });
    svg.addEventListener('click', function (e) {
      var a = e.target.closest('.hbx-sit__uzel');
      if (!a) return;
      e.preventDefault();
      if (sitStav.potlacKlik && Date.now() - sitStav.potlacKlik < 300) return;
      var u = sitStav.graf.uzly[a.getAttribute('data-id')];
      if (!u || u.stred) return;
      if (u.typ === 'web') { window.open(a.getAttribute('href'), '_blank', 'noopener,noreferrer'); return; }
      jdiNa(a.getAttribute('href'));
    });
    svg.addEventListener('dblclick', function (e) {     // dvojklik na přišpendlený uzel ho zase pustí
      var a = e.target.closest('.hbx-sit__uzel');
      var u = a && sitStav.graf.uzly[a.getAttribute('data-id')];
      if (u && !u.stred) { e.preventDefault(); u.pevny = false; a.classList.remove('hbx-sit__uzel--pevny'); sitStav.teplota = .4; sitSpust(); }
    });
    svg.addEventListener('focusin', function (e) {
      var a = e.target.closest && e.target.closest('.hbx-sit__uzel');
      if (a) sitZvyrazni(sitStav.graf.uzly[a.getAttribute('data-id')]);
    });

    udelejTahatelne(sitOkno, lista, ulozSit);
    if (window.ResizeObserver) new ResizeObserver(function () { if (sitOkno) ulozPozdeji('sit', ulozSit); }).observe(sitOkno);
    document.body.appendChild(sitOkno);
    odblokujPredky(sitOkno);
    omez(sitOkno);
    dopredu(sitOkno);
    sitVykresli();
    sitNacitej();
  }
  function ulozSit() {
    if (!sitOkno) return;
    var r = sitOkno.getBoundingClientRect();
    uloz('hbx2-sit-okno', { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) });
  }
  function sitPrestav(slug) {
    if (!sitStav || sitStav.stred === slug) return;
    sitStav.stred = slug;
    sitStav.graf = null;
    sitStav.hlKolo = 0; sitStav.hlLimit = 0; sitStav.hlChyba = '';
    sitStav.hybal = false;
    sitStav.v = { k: 1, x: 0, y: 0 };
    sitVykresli();
    sitNacitej();
  }
  function modulSit() {
    var lista = $('.chrome-desktop .board-toolbar') || $('.board-toolbar');
    if (jeKlub() && lista && !$('.hbx-sit-btn', lista)) {
      var b = tlacitko('hbx-cas-btn hbx-sit-btn', '🕸', 'Síť příbuzných klubů (S)', prepniSit);
      b.setAttribute('aria-expanded', sitOkno ? 'true' : 'false');
      lista.appendChild(b);
    }
    if (sitOkno && sitStav) { var s = sitSlug(); if (s && s !== sitStav.stred) sitPrestav(s); }
  }

  /* ======================================================================
     PŘÍTOMNÍ JAKO FRAKTÁLOVÝ BLOK (stránka /active-users)
     Naposledy aktivní uprostřed s největším čtvercem, kolem něj patra
     1 · 2 · 4 · 8 · 16 · 32 … stále menších čtverců rovnoměrně na všechny
     strany s gravitací ke středu – kompaktní blok bez děr. Rámeček má
     barvu klubu, kde člověk je (stejný odstín jako bez skriptu).
     Legenda pod blokem: najetí na klub zvýrazní jeho lidi.
     Původní seznam Okouna zůstává v pozadí (živé aktualizace, profily):
     klik na tvář otevře okounskou kartu profilu.
     ====================================================================== */
  var PRIT_ZONY = { 'oblíbené kluby': '★', 'soukromé zprávy': '✉', 'příspěvky': '✎', 'moje příspěvky': '✎', 'novinky': '✦', 'témata': '▤', 'hledání': '⌕' };
  function pritMinuty(t) {
    var m = /(\d+)\s*(\S+)/.exec(t || '');
    if (!m) return /teď|právě/i.test(t || '') ? 0 : 999;
    var n = +m[1], j = m[2];
    if (/^sek/i.test(j)) return 0;
    if (/^min/i.test(j)) return n;
    if (/^hod/i.test(j)) return n * 60;
    if (/^d/i.test(j)) return n * 1440;
    return n;
  }
  var pritOdstinKlubu = {};
  function pritCtiSeznam(ul) {
    return $$(':scope > li', ul).map(function (li) {
      var trig = $('.avatar-trigger[aria-label]', li);
      var jmeno = trig ? (trig.getAttribute('aria-label') || '').replace(/^Profil uživatele\s+/, '') : '';
      var img = $('.avatar img[src]', li);
      var akt = $('.activity', li);
      var spany = akt ? $$(':scope > span', akt) : [];
      var cas = spany[0] ? spany[0].textContent.trim() : '';
      var a = akt && $('a[href^="/boards/"]', akt);
      var kde = null;
      if (a) {
        var slug = sitSlugZAdresy(a.getAttribute('href')) || '';
        var hu = li.isConnected ? (getComputedStyle(li).getPropertyValue('--club-h') || '').trim() : '';
        if (hu) pritOdstinKlubu[slug] = hu; else hu = pritOdstinKlubu[slug] || String(tvareOdstin(slug));
        kde = { druh: 'klub', klic: 'k:' + slug, slug: slug, n: a.textContent.trim(), h: hu };
      } else if (spany[2]) {
        var z = spany[2].textContent.trim();
        kde = { druh: 'zona', klic: 'z:' + z.toLowerCase(), n: z };
      } else kde = { druh: 'nikde', klic: 'nikde', n: 'Jen se rozhlíží' };
      return { li: li, trig: trig, n: jmeno, a: img ? img.getAttribute('src') : '', cas: cas, min: pritMinuty(cas), kde: kde };
    }).filter(function (o) { return o.n; });
  }
  /* Klik na tvář = skok na aktuální příspěvek toho člověka v klubu, kde právě je.
     Odkaz je trvalý odkaz Okouna (/boards/KLUB/t/VLÁKNO?p=ID#article-ID).
     Když příspěvek ještě není načtený, skript stáhne nejnovější stránku klubu
     a najde v ní jeho poslední příspěvek. Když tam nepsal, otevře klub na
     nejnovějších příspěvcích. Kdo není v žádném klubu → jeho poslední známý
     příspěvek odjinud, jinak karta profilu. */
  function pritOdkaz(slug, x) {
    if (!x || !x.p) return '';
    return '/boards/' + encodeURIComponent(slug) + (x.v ? '/t/' + encodeURIComponent(x.v) + '?p=' + encodeURIComponent(x.p) : '') + '#article-' + encodeURIComponent(x.p);
  }
  function pritPosledni(o) {
    var vse = pritVysCache(), nej = null;
    if (o.kde.druh === 'klub') {
      var c = vse[o.kde.slug], x = c && c.lide && c.lide[o.n];
      return x && x.p ? { slug: o.kde.slug, x: x } : null;
    }
    Object.keys(vse).forEach(function (k) {
      var x = vse[k].lide && vse[k].lide[o.n];
      if (x && x.p && (!nej || x.t > nej.x.t)) nej = { slug: k, x: x };
    });
    return nej;
  }
  function pritJdi(url, novy) {
    if (novy) window.open(url, '_blank', 'noopener'); else location.href = url;
  }
  function pritNaPrispevek(o, t, novy) {
    if (o.kde.druh === 'klub' && jeOmezeny(o.kde.slug)) { pritJdi('/boards/' + encodeURIComponent(o.kde.slug), novy); return; }
    var zn = pritPosledni(o);
    if (zn) { pritJdi(pritOdkaz(zn.slug, zn.x), novy); return; }
    if (o.kde.druh !== 'klub' || !o.kde.slug) { pritKotva(o, t); return; }
    if (ANONYM) { pritJdi('/boards/' + encodeURIComponent(o.kde.slug), novy); return; }   // nepřihlášený: nic nestahovat
    var slug = o.kde.slug, klub = '/boards/' + encodeURIComponent(slug);
    t.classList.add('hbx-prit--hleda');
    oznam('Hledám poslední příspěvek – ' + o.n + ' v klubu ' + o.kde.n + '…');
    var hotovo = false;
    var pojistka = setTimeout(function () { if (!hotovo) { hotovo = true; t.classList.remove('hbx-prit--hleda'); pritJdi(klub, novy); } }, 6000);
    stahniStranku(klub + '?f=' + razitko(new Date(Date.now() + 60000)))
      .then(function (r) { return r.ok ? r.text() : ''; })
      .then(function (txt) {
        var mapa = {};
        if (txt) tvareLideZDokumentu(new DOMParser().parseFromString(txt, 'text/html'), mapa, slug);
        var lehke = {};
        Object.keys(mapa).forEach(function (n) { lehke[n] = { t: mapa[n].t, x: mapa[n].x || '', m: mapa[n].m || null, p: mapa[n].p || '', v: mapa[n].v || '' }; });
        if (Object.keys(lehke).length) pritVysUloz(slug, lehke);
        if (hotovo) return;
        hotovo = true; clearTimeout(pojistka); t.classList.remove('hbx-prit--hleda');
        var x = lehke[o.n];
        if (x && x.p) pritJdi(pritOdkaz(slug, x), novy);
        else { oznam(o.n + ' v klubu ' + o.kde.n + ' teď jen čte – otevírám nejnovější příspěvky.'); pritJdi(klub, novy); }
      })
      .catch(function () { if (!hotovo) { hotovo = true; clearTimeout(pojistka); t.classList.remove('hbx-prit--hleda'); pritJdi(klub, novy); } });
  }
  function pritCasText(min) { return min <= 1 ? 'teď' : min < 60 ? min + ' min' : Math.round(min / 60) + ' h'; }
  function pritKotva(o, tvar) {
    // Okounova karta profilu se otevře u kliknuté tváře: neviditelný původní řádek
    // se na okamžik postaví přesně pod ni a klikne se na jeho tlačítko.
    $$('.hbx-prit-kotva').forEach(function (x) { x.classList.remove('hbx-prit-kotva'); x.style.removeProperty('--hbx-kx'); });
    if (!o.li || !o.li.isConnected) { oznam(o.n + ' právě přišel(a) – kartu profilu Okoun ukáže po obnovení stránky (F5).'); return; }
    var r = tvar.getBoundingClientRect();
    o.li.classList.add('hbx-prit-kotva');
    o.li.style.left = Math.round(r.left) + 'px';
    o.li.style.top = Math.round(r.top) + 'px';
    o.li.style.width = Math.round(r.width) + 'px';
    o.li.style.height = Math.round(r.height) + 'px';
    if (o.trig) o.trig.click();
  }
  /* Rozložení: čtverce o stranách 16, 8, 4, 2, 1 (× jednotka), každé
     patro má dvakrát víc lidí. Každý další čtverec se položí na volné místo
     zarovnané na svou velikost co nejblíž středu (gravitace); směr se
     otáčí po zlatém úhlu, takže blok roste rovnoměrně na všechny strany
     a čtverce do sebe zapadnou bez děr. */
  /* patra: 2 největší vedle sebe · 6 · 12 · 24 · všichni ostatní (velikosti 16 · 8 · 4 · 2 · 1) */
  function pritPatro(n) { return n < 2 ? 0 : n < 8 ? 1 : n < 20 ? 2 : n < 44 ? 3 : 4; }
  function pritRozloz(pocet, pomer, smery, hranice) {
    hranice = hranice == null ? 44 : hranice;   // kolik lidí ještě dostane úroveň 4 (zbytek = 5)
    pomer = Math.max(.6, Math.min(3, pomer || 1.4));
    var sx = Math.sqrt(pomer), sy = 1 / sx;     // gravitace do obdélníku podle tvaru okna
    var obsazeno = {}, mista = [];
    var x0 = 0, y0 = 0, x1 = 0, y1 = 0;
    function volno(x, y, s) {
      for (var i = x; i < x + s; i++) for (var j = y; j < y + s; j++) if (obsazeno[i + ',' + j]) return false;
      return true;
    }
    function obsad(x, y, s) {
      for (var i = x; i < x + s; i++) for (var j = y; j < y + s; j++) obsazeno[i + ',' + j] = 1;
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + s); y1 = Math.max(y1, y + s);
      mista.push({ x: x, y: y, s: s });
    }
    var zlaty = Math.PI * (3 - Math.sqrt(5));
    for (var n = 0; n < pocet; n++) {
      var patro = pritPatro(n);
      if (patro >= 3) patro = n < hranice ? 3 : 4;
      var s = 16 >> patro;
      if (n === 0) { obsad(-16, -8, 16); continue; }
      if (n === 1) { obsad(0, -8, 16); continue; }
      var smer = smery && smery[n] != null ? smery[n] : n * zlaty, nej = null, nejSkore = Infinity;
      var tah = smery ? .7 : .15;            // v režimu „podle klubů“ silnější tah do výseče
      var krok = Math.max(1, s / 2);          // půlkrok: větší čtverce můžou sedět uprostřed hrany
      var ax = Math.floor((x0 - s) / krok) * krok, bx = x1, ay = Math.floor((y0 - s) / krok) * krok, by = y1;
      for (var x = ax; x <= bx; x += krok) {
        for (var y = ay; y <= by; y += krok) {
          var cx = x + s / 2, cy = y + s / 2;
          var d = Math.sqrt(cx * cx / (sx * sx) + cy * cy / (sy * sy));
          if (d - 2 * s > nejSkore) continue;
          var sum = Math.sin(x * 12.9898 + y * 78.233 + n * 3.7) * 43758.5453;
          sum -= Math.floor(sum);                // trocha neuspořádanosti – okraj není hladký
          var skore = d - tah * (smery ? Math.max(s, 3) : s) * Math.cos(Math.atan2(cy, cx) - smer) + (sum - .5) * Math.min(s, 4) * .9;
          if (skore < nejSkore && volno(x, y, s)) { nejSkore = skore; nej = [x, y]; }
        }
      }
      obsad(nej[0], nej[1], s);
    }
    return { mista: mista, x0: x0, y0: y0, w: x1 - x0, h: y1 - y0 };
  }
  function pritTvar(o, misto, u, poradi) {
    var t = el('button', 'hbx-prit__tvar hbx-prit__tvar--' + o.kde.druh);
    t.type = 'button';
    var px = misto.s * u;
    t.style.left = misto.x * u + 'px';
    t.style.top = misto.y * u + 'px';
    t.style.width = px + 'px';
    t.style.height = px + 'px';
    t.style.setProperty('--s', px + 'px');
    t.style.setProperty('--j', poradi);
    t.style.setProperty('--hbx-tvar-h', tvareOdstin(o.n));
    if (o.kde.druh === 'klub') t.style.setProperty('--club-h', o.kde.h || '190');
    t.setAttribute('data-hbx-kde', o.kde.klic);
    t.title = o.n + ' · ' + (o.cas || '') + ' · ' + (o.kde.druh === 'nikde' ? 'rozhlíží se' : o.kde.n) + ' · klik = jeho poslední příspěvek · Shift+klik = profil';
    t.setAttribute('aria-label', o.n + ', ' + (o.cas || '') + ', ' + o.kde.n);
    t.setAttribute('data-hbx-pismeno', (o.n.replace(/[^0-9A-Za-zÀ-ž]/g, '').charAt(0) || '?').toUpperCase());
    if (o.min <= 1) t.classList.add('hbx-prit__tvar--ted');
    if (o.a) {
      var img = document.createElement('img');
      img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
      img.addEventListener('error', function () { img.remove(); t.classList.add('hbx-prit__tvar--bez'); });
      img.src = o.a;
      t.appendChild(img);
    } else t.classList.add('hbx-prit__tvar--bez');
    if (px >= 90) {
      var pop = el('span', 'hbx-prit__popis');
      pop.appendChild(el('b', null, o.n));
      if (px >= 150) pop.appendChild(el('span', null, (o.kde.druh === 'nikde' ? 'rozhlíží se' : o.kde.n) + ' · ' + pritCasText(o.min)));
      t.appendChild(pop);
    }
    t.addEventListener('click', function (e) {
      e.preventDefault();
      if (e.shiftKey) { pritKotva(o, t); return; }
      pritNaPrispevek(o, t, e.ctrlKey || e.metaKey);
    });
    t.addEventListener('auxclick', function (e) { if (e.button === 1) { e.preventDefault(); pritNaPrispevek(o, t, true); } });
    t.setAttribute('data-hbx-n', o.n);
    if (poradi < 20) { t.setAttribute('data-hbx-jmeno', o.n); pritRub(t, o, poradi); }
    else if (NASTAVENI.emoce) pritEmoTvar(t, o.n);
    return t;
  }
  /* Rub prvních sedmi tváří (patra 1 · 2 · 4): po najetí se čtverec otočí
     a ukáže výstřižek posledního příspěvku v klubu, kde člověk právě je.
     Fotka jen jako náhled, video jen obal se symbolem ▶ (nikdy se nepřehrává). */
  var PRIT_VYS_TTL = 180000;
  var pritVys = null, pritVysBezi = false, pritDiag = { ok: 0, chyba: '', kdy: 0 };
  function pritVysCache() {
    if (!pritVys) { pritVys = nacti('hbx2-prit-vys', {}); if (!pritVys || typeof pritVys !== 'object') pritVys = {}; }
    return pritVys;
  }
  function pritVysUloz(slug, lide) {
    var c = pritVysCache();
    c[slug] = { t: Date.now(), lide: lide };
    Object.keys(c).sort(function (a, b) { return c[b].t - c[a].t; }).slice(8).forEach(function (k) { delete c[k]; });
    uloz('hbx2-prit-vys', c);
  }
  function pritRub(t, o, poradi) {
    var patro = pritPatro(poradi);
    var vse = pritVysCache();
    var zamceno = o.kde.druh === 'klub' && jeOmezeny(o.kde.slug);
    var c = o.kde.druh === 'klub' && !zamceno ? vse[o.kde.slug] : null;
    var v = c && c.lide && c.lide[o.n];
    if (!v) {                                   // jinde nebo tady jen čte → poslední, co napsal kdekoli (z už načtených klubů)
      Object.keys(vse).forEach(function (k) {
        var x = vse[k].lide && vse[k].lide[o.n];
        if (x && (x.x || x.m) && (!v || x.t > v.t)) v = x;
      });
    }
    var stary = $('.hbx-prit__rub', t);
    var klic = v ? v.t + ':' + (v.x || '').length + (v.m ? v.m.typ : '') : (c ? 'nic' : '');
    if (stary && stary.getAttribute('data-hbx-klic') === klic) return;
    var rub = el('span', 'hbx-prit__rub hbx-prit__rub--p' + patro);
    rub.setAttribute('data-hbx-klic', klic);
    rub.setAttribute('aria-hidden', 'true');
    var m = v && v.m && (v.m.typ === 'video' || !v.x) ? v.m : null;   // video vždy, fotka jen když chybí text
    var emV = NASTAVENI.emoce ? (emoZPameti(o.n) || (v && v.x ? emoAnalyza(v.x) : null)) : null;
    emoOznac(t, emV);
    if (emV) t.title = t.title.replace(/ · klik = jeho poslední příspěvek · Shift\+klik = profil$/, '') + ' · prožívá: ' + EMO_MAPA[emV.k].n + ' (' + SILA_SLOVY[emV.sila] + ') · klik = jeho poslední příspěvek · Shift+klik = profil';
    if (m) {
      rub.classList.add('hbx-prit__rub--media');
      if (m.nsfw) rub.classList.add('hbx-prit__rub--nsfw');
      if (m.src) {
        var nahled = document.createElement('img');
        nahled.className = 'hbx-prit__nahled';
        nahled.alt = ''; nahled.loading = 'lazy'; nahled.decoding = 'async'; nahled.referrerPolicy = 'no-referrer';
        nahled.addEventListener('error', function () { nahled.remove(); });
        nahled.src = m.src;
        rub.appendChild(nahled);
      }
      if (m.typ === 'video') rub.appendChild(el('span', 'hbx-prit__play', '▶'));
      if (m.nsfw) rub.appendChild(el('span', 'hbx-prit__18', '18+'));
      var sp = el('span', 'hbx-prit__mpopis');
      sp.appendChild(el('b', null, o.n));
      if (patro === 0 && v.x) sp.appendChild(el('span', null, zkrat(v.x, 70)));
      rub.appendChild(sp);
    } else {
      var kde = o.kde.druh === 'nikde' ? 'rozhlíží se' : (o.kde.druh === 'zona' ? (PRIT_ZONY[o.kde.n.toLowerCase()] || '•') + ' ' : '') + o.kde.n;
      var em = emV;
      rub.appendChild(el('b', 'hbx-prit__kdo', (em ? EMO_MAPA[em.k].z + ' ' : '') + o.n + (patro < 2 ? ' · ' + kde : '')));
      var nic = zamceno ? '🔒 Klub s omezeným vstupem – obsah se neukazuje.' : o.kde.druh === 'klub' ? (c ? 'Tady zatím jen čte.' : '…') : o.kde.druh === 'zona' ? 'Právě je v sekci ' + kde + '.' : 'Rozhlíží se po Okounu.';
      var text = v && v.x ? zkrat(v.x, [320, 150, 70][patro]) : nic;
      rub.appendChild(el('span', 'hbx-prit__vystrizek' + (v && v.x ? '' : ' hbx-prit__vystrizek--nic'), text));
      if (v && v.t && patro < 2) rub.appendChild(el('span', 'hbx-prit__kdy', 'napsal(a) ' + tvarePred(v.t)));
    }
    if (stary) stary.replaceWith(rub); else t.appendChild(rub);
    t.classList.add('hbx-prit__tvar--flip');
  }
  function pritEmoTvar(t, n) {
    var v = emoZPameti(n);
    emoOznac(t, v);
    if (v && t.title.indexOf(' · prožívá: ') < 0) t.title = t.title.replace(/ · klik = jeho poslední příspěvek · Shift\+klik = profil$/, '') + ' · prožívá: ' + EMO_MAPA[v.k].n + ' (' + SILA_SLOVY[v.sila] + ') · klik = jeho poslední příspěvek · Shift+klik = profil';
  }
  function pritEmoStav(box) {
    var s = box && $('.hbx-prit__emo-stav', box);
    if (!s) return;
    var vsech = $$('.hbx-prit__tvar', box).length;
    var zari = $$('.hbx-prit__tvar[data-hbx-emo-sila]', box).length;
    if (ANONYM) { s.textContent = 'Nejsi přihlášený: Oko ukazuje jen to, co je na této stránce, žádné výstřižky ani emoce.'; return; }
    if (DISKRETNI) { s.textContent = '🕶 Diskrétní režim: Oko neukazuje emoce ani příspěvky konkrétních lidí.'; return; }
    var znamo = $$('.hbx-prit__tvar[data-hbx-n]', box).filter(function (t) { return emoPamet()[t.getAttribute('data-hbx-n')]; }).length;
    s.textContent = zari
      ? '✦ Záře u ' + zari + ' z ' + vsech + ' okounů – emoce z jejich posledního příspěvku (za 6 h).'
      : '✦ Záře se objeví, jakmile Oko přečte nové příspěvky okounů.';
    if (NASTAVENI.ladeni) s.textContent += ' · skript ' + VERZE + ' · stahuji ' + strankaCesta() + ' · klubů ' + pritDiag.ok + ' · v paměti ' + Object.keys(emoPamet()).length + (pritDiag.chyba ? ' · ⚠ ' + pritDiag.chyba : '');
  }
  function pritDoplnRuby(lide) {
    if (BEZ_LIDI) return;
    $$('.hbx-prit__tvar[data-hbx-jmeno]').forEach(function (t, i) {
      var o = lide.filter(function (x) { return x.n === t.getAttribute('data-hbx-jmeno'); })[0];
      if (o) pritRub(t, o, i);
    });
    if (NASTAVENI.emoce) {
      $$('.hbx-prit__tvar[data-hbx-n]:not([data-hbx-jmeno])').forEach(function (t) { pritEmoTvar(t, t.getAttribute('data-hbx-n')); });
      var bx = $('.hbx-pritomni');
      if (bx && bx.hbxLide) pritFiltruj(bx); else pritEmoStav(bx);
    }
  }
  function pritNactiVystrizky(lide) {
    if (pritVysBezi || document.hidden) return;
    var c = pritVysCache(), slugy = [];
    lide.slice(0, 44).forEach(function (o) {
      if (o.kde.druh !== 'klub' || !o.kde.slug || slugy.indexOf(o.kde.slug) >= 0 || jeOmezeny(o.kde.slug)) return;
      var z = c[o.kde.slug];
      if (!z || Date.now() - z.t > PRIT_VYS_TTL || (z.lide && !z.lide[o.n] && Date.now() - z.t > 45000)) slugy.push(o.kde.slug);
    });
    // kdo z prvních sedmi není v žádném klubu: zkus nejživější kluby ze seznamu – často tam před chvílí psal
    if (slugy.length < 4 && lide.slice(0, 20).some(function (o) { return o.kde.druh !== 'klub'; })) {
      var pocty = {};
      lide.forEach(function (o) { if (o.kde.druh === 'klub' && o.kde.slug) pocty[o.kde.slug] = (pocty[o.kde.slug] || 0) + 1; });
      Object.keys(pocty).sort(function (a, b) { return pocty[b] - pocty[a]; }).forEach(function (sl) {
        var z = c[sl];
        if (slugy.indexOf(sl) < 0 && !jeOmezeny(sl) && (!z || Date.now() - z.t > PRIT_VYS_TTL)) slugy.push(sl);
      });
    }
    slugy = slugy.slice(0, 6);                 // šetrně: nejvýš 6 stránek klubů za 3 minuty
    if (!slugy.length) return;
    pritVysBezi = true;
    (function dalsi(i) {
      if (i >= slugy.length) { pritVysBezi = false; return; }
      stahniStranku('/boards/' + encodeURIComponent(slugy[i]))
        .then(function (r) {
          if (!r.ok) { pritDiag.chyba = slugy[i] + ': HTTP ' + r.status + (r.chyba ? ' · ' + r.chyba : ''); pritDiag.kdy = Date.now(); }
          return r.ok ? r.text() : '';
        })
        .then(function (txt) {
          var mapa = {};
          var dok = txt ? new DOMParser().parseFromString(txt, 'text/html') : null;
          if (dok && !$('article.post', dok)) {
            pritDiag.chyba = slugy[i] + ': ' + (/cloudflare|challenge|cf-/i.test(txt.slice(0, 20000)) ? 'ochrana Cloudflare' : 'stránka bez příspěvků');
            pritDiag.kdy = Date.now();
          } else if (dok) pritDiag.ok++;
          if (dok && tvareLideZDokumentu(dok, mapa, slugy[i]) === false) { pritDoplnRuby(lide); return; }
          var lehke = {};
          Object.keys(mapa).forEach(function (n) { lehke[n] = { t: mapa[n].t, x: mapa[n].x || '', m: mapa[n].m || null, p: mapa[n].p || '', v: mapa[n].v || '' }; });
          pritVysUloz(slugy[i], lehke);
          pritDoplnRuby(lide);
        })
        .catch(function (e) { pritDiag.chyba = slugy[i] + ': ' + (e && e.message || 'síť'); pritDiag.kdy = Date.now(); pritVysUloz(slugy[i], {}); })
        .then(function () { setTimeout(function () { dalsi(i + 1); }, 400); });
    })(0);
  }
  /* Pult pod blokem: štítky míst jako filtr (klik = vybrat, víc klubů naráz),
     časové okno, hledání přezdívky, režim „podle klubů“ (tváře ve výsečích)
     a karta vybraného klubu. Stav filtru přežije živé překreslení Okouna. */
  var PRIT_OKNA = [[5, '5 min'], [15, '15 min'], [60, '1 h'], [180, '3 h'], [0, 'vše']];
  var pritStav = (function () {
    var z = nacti('hbx2-prit-stav', {}) || {};
    return { vyber: Array.isArray(z.vyber) ? z.vyber : [], okno: [5, 15, 60, 180].indexOf(z.okno) >= 0 ? z.okno : 0, seskupit: z.seskupit == null ? true : !!z.seskupit, hledat: '', emo: z.emo || '' };
  })();
  function pritUlozStav() { uloz('hbx2-prit-stav', { vyber: pritStav.vyber, okno: pritStav.okno, seskupit: pritStav.seskupit, emo: pritStav.emo }); }
  function pritFiltrAktivni() { return !!(pritStav.vyber.length || pritStav.okno || pritStav.hledat || pritStav.emo); }
  function pritProjde(o) {
    if (pritStav.vyber.length && pritStav.vyber.indexOf(o.kde.klic) < 0) return false;
    if (pritStav.okno && o.min > pritStav.okno) return false;
    if (pritStav.hledat && o.n.toLowerCase().indexOf(pritStav.hledat) < 0) return false;
    return true;
  }
  function pritFiltruj(box) {
    if (!box || !box.hbxLide) return;
    var lide = box.hbxLide, videt = 0;
    var tvary = $$('.hbx-prit__tvar', box);
    tvary.forEach(function (t, i) {
      var o = lide[i]; if (!o) return;
      var ok = pritProjde(o) && (!pritStav.emo || emoSedi(pritStav.emo, t.getAttribute('data-hbx-emo')));
      if (ok) videt++;
      t.classList.toggle('hbx-prit--mimo', !ok);
    });
    var akt = pritFiltrAktivni();
    box.classList.toggle('hbx-prit--filtr', akt);
    var poc = $('.hbx-prit__pocitadlo', box);
    if (poc) poc.textContent = akt ? 'zobrazeno ' + videt + ' z ' + lide.length : lide.length + ' přítomných';
    $$('.hbx-prit__stitek', box).forEach(function (c) {
      var on = pritStav.vyber.indexOf(c.getAttribute('data-hbx-kde')) >= 0;
      c.classList.toggle('hbx-prit__stitek--vybran', on);
      c.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    $$('.hbx-prit__okno-btn', box).forEach(function (b) {
      var on = +b.getAttribute('data-min') === pritStav.okno;
      b.classList.toggle('hbx-prit__okno-btn--on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var zr = $('.hbx-prit__zrusit', box); if (zr) zr.hidden = !akt;
    $$('.hbx-prit__emo-legenda .hbx-emo-legenda__polozka', box).forEach(function (b) {
      var k = b.getAttribute('data-hbx-emo');
      var n = tvary.filter(function (t) { return emoSedi(k, t.getAttribute('data-hbx-emo')); }).length;
      var on = pritStav.emo === k;
      b.classList.toggle('hbx-emo-legenda__polozka--on', on);
      b.classList.toggle('hbx-emo-legenda__polozka--nula', !n);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      var c = $('.hbx-emo-legenda__pocet', b); if (c) c.textContent = n ? String(n) : '';
    });
    box.classList.toggle('hbx-prit--emo-filtr', !!pritStav.emo);
    var sk = $('.hbx-prit__rezim', box); if (sk) { sk.setAttribute('aria-pressed', pritStav.seskupit ? 'true' : 'false'); sk.textContent = pritStav.seskupit ? '◔ podle klubů' : '◎ podle času'; }
    pritKartaKlubu(box);
    pritEmoStav(box);
  }
  function pritKartaKlubu(box) {
    var karta = $('.hbx-prit__karta', box);
    if (!karta) return;
    karta.textContent = '';
    var sk = pritStav.vyber.length === 1 && (box.hbxShluky || []).filter(function (s) { return s.kde.klic === pritStav.vyber[0]; })[0];
    karta.hidden = !sk;
    if (!sk) return;
    if (sk.kde.druh === 'klub') karta.style.setProperty('--club-h', sk.kde.h || 190);
    else karta.style.removeProperty('--club-h');
    var hlava = el('div', 'hbx-prit__karta-hlava');
    hlava.appendChild(el('b', null, sk.kde.druh === 'zona' ? (PRIT_ZONY[sk.kde.n.toLowerCase()] || '•') + ' ' + sk.kde.n : sk.kde.n));
    var nej = Math.min.apply(null, sk.lide.map(function (o) { return o.min; }));
    hlava.appendChild(el('span', null, sk.lide.length + ' ' + (sk.lide.length === 1 ? 'člověk' : sk.lide.length < 5 ? 'lidé' : 'lidí') + ' · nejčerstvěji ' + pritCasText(nej)));
    if (sk.kde.druh === 'klub') {
      var a = el('a', 'hbx-prit__karta-jdi', 'Otevřít klub →');
      a.href = '/boards/' + sk.kde.slug;
      hlava.appendChild(a);
    }
    karta.appendChild(hlava);
    var seznam = el('div', 'hbx-prit__karta-lide');
    sk.lide.forEach(function (o) {
      var b = el('button', 'hbx-prit__karta-clovek' + (o.min <= 1 ? ' hbx-prit__karta-clovek--ted' : ''));
      b.type = 'button';
      if (o.a) { var im = document.createElement('img'); im.alt = ''; im.loading = 'lazy'; im.referrerPolicy = 'no-referrer'; im.src = o.a; b.appendChild(im); }
      b.appendChild(el('span', null, o.n));
      b.appendChild(el('small', null, pritCasText(o.min)));
      b.title = 'Profil ' + o.n;
      b.addEventListener('click', function () { pritKotva(o, b); });
      seznam.appendChild(b);
    });
    karta.appendChild(seznam);
  }
  function pritVyber(klic, jen) {
    var i = pritStav.vyber.indexOf(klic);
    if (jen) pritStav.vyber = (i >= 0 && pritStav.vyber.length === 1) ? [] : [klic];
    else if (i >= 0) pritStav.vyber.splice(i, 1);
    else pritStav.vyber.push(klic);
    pritUlozStav();
    pritFiltruj($('.hbx-pritomni'));
  }
  /* Živé oko: Okoun seznam sám obnovuje jen někdy. Skript proto každých
     30 s (jen když je karta vidět) stáhne stránku Přítomní znovu a vezme
     z ní čerstvý seznam. Překreslení je plynulé: kdo zůstal, doplave na nové
     místo a novou velikost, kdo přišel, vyroste s pulzem, kdo odešel,
     rozplyne se. Dole běží záznam příchodů a odchodů. */
  var PRIT_ZIVE_MS = 30000;
  var pritZivy = null, pritAppPodpis = '', pritZiveCasovac = 0, pritZiveBezi = false, pritMinuleU = 0;
  var pritZmeny = [];
  function pritZiveStahni() {
    if (pritZiveBezi || document.hidden || !$('.active-users')) return;
    if (strankaRezim === 'ram' && Date.now() - (pritZiveStahni.posledni || 0) < 120000) return;
    pritZiveStahni.posledni = Date.now();
    pritZiveBezi = true;
    stahniStranku(location.pathname + location.search, { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.text() : ''; })
      .then(function (txt) {
        var d = txt && new DOMParser().parseFromString(txt, 'text/html');
        var ul2 = d && $('.active-users ul', d);
        if (ul2 && $$(':scope > li', ul2).length) { pritZivy = { ul: ul2, t: Date.now() }; modulPritomni(); }
      })
      .catch(function () { /* příště */ })
      .then(function () { pritZiveBezi = false; });
  }
  function pritZiveHlidej() {
    if (pritZiveCasovac) return;
    pritZiveCasovac = setInterval(function () {
      if (!$('.active-users')) { clearInterval(pritZiveCasovac); pritZiveCasovac = 0; pritZivy = null; return; }
      pritZiveStahni();
    }, PRIT_ZIVE_MS);
  }
  function pritZaznamenej(udalosti) {
    var ted = Date.now();
    udalosti.forEach(function (u) { u.t = ted; pritZmeny.unshift(u); });
    pritZmeny = pritZmeny.filter(function (x) { return ted - x.t < 15 * 60000; }).slice(0, 60);
  }
  /* Výpis „živě“: po klubech. Každý řádek = místo (odkaz do klubu),
     kdo tam přišel ＋ (klik = jeho aktuální příspěvek), kdo se tam přesunul →,
     kdo odešel －, a kdy naposledy. Nejčerstvější místo nahoře. */
  function pritVypisZmeny(box) {
    var z = $('.hbx-prit__zmeny', box);
    if (!z) return;
    z.textContent = '';
    var hlava = el('div', 'hbx-prit__zmeny-hlava');
    hlava.appendChild(el('b', 'hbx-prit__zmeny-tit', '◉ živě'));
    hlava.appendChild(el('span', null, pritZmeny.length ? 'příchody do klubů za 15 min · obnova každých 30 s' : 'oko sleduje příchody do klubů · obnova každých 30 s'));
    z.appendChild(hlava);
    if (!pritZmeny.length) return;
    var teď = {};
    (box.hbxLide || []).forEach(function (o) { teď[o.n] = o; });
    var skupiny = {}, poradi = [];
    pritZmeny.forEach(function (x) {
      var k = x.kde ? x.kde.klic : 'nikde';
      var g = skupiny[k];
      if (!g) { g = skupiny[k] = { kde: x.kde || { druh: 'nikde', klic: 'nikde', n: 'Jen se rozhlíží' }, t: x.t, plus: [], sem: [], minus: [] }; poradi.push(g); }
      var cil = x.z === '＋' ? g.plus : x.z === '→' ? g.sem : g.minus;
      if (cil.indexOf(x.n) < 0) cil.push(x.n);
    });
    poradi.sort(function (a, b) { return (a.kde.druh === 'klub' ? 0 : 1) - (b.kde.druh === 'klub' ? 0 : 1) || b.t - a.t; });
    poradi.filter(function (g) { return g.kde.druh === 'klub'; }).slice(0, 10).forEach(function (g) {
      var r = el('div', 'hbx-prit__zmeny-radek');
      if (g.kde.druh === 'klub') {
        r.style.setProperty('--club-h', g.kde.h || '190');
        var a = el('a', 'hbx-prit__zmeny-klub', (jeOmezeny(g.kde.slug) ? '🔒 ' : '') + g.kde.n);
        a.href = '/boards/' + encodeURIComponent(g.kde.slug);
        a.title = 'Otevřít klub ' + g.kde.n + ' na nejnovějších příspěvcích';
        var tady = (box.hbxLide || []).filter(function (o) { return o.kde.klic === g.kde.klic; }).length;
        if (tady) a.appendChild(el('i', null, ' ' + tady));
        r.appendChild(a);
      } else r.appendChild(el('span', 'hbx-prit__zmeny-klub hbx-prit__zmeny-klub--jinde', g.kde.druh === 'zona' ? g.kde.n : 'rozhlíží se'));
      function lidi(seznam, znak, trida, popis) {
        if (!seznam.length) return;
        var s = el('span', 'hbx-prit__zmena hbx-prit__zmena--' + trida);
        s.appendChild(el('b', null, znak));
        seznam.slice(0, 6).forEach(function (n, i) {
          var o = teď[n];
          if (i) s.appendChild(document.createTextNode(', '));
          if (o && trida !== 'odesel') {
            var b = el('button', 'hbx-prit__zmena-jm', n);
            b.type = 'button';
            b.title = n + ' – skočit na aktuální příspěvek' + (o.kde.druh === 'klub' ? ' v klubu ' + o.kde.n : '');
            b.addEventListener('click', function (e) { var t = $('.hbx-prit__tvar[data-hbx-n="' + CSS.escape(n) + '"]', box); pritNaPrispevek(o, t || b, e.ctrlKey || e.metaKey); });
            s.appendChild(b);
          } else s.appendChild(document.createTextNode(n));
        });
        if (seznam.length > 6) s.appendChild(el('i', null, ' +' + (seznam.length - 6)));
        s.title = popis + seznam.join(', ');
        r.appendChild(s);
      }
      lidi(g.plus, '＋', 'prisel', 'Přišli: ');
      lidi(g.sem, '→', 'presun', 'Přesunuli se sem: ');
      r.appendChild(el('span', 'hbx-prit__zmeny-kdy', tvarePred(g.t)));
      z.appendChild(r);
    });
  }
  /* FLIP: kdo zůstal, plynule přejede ze staré pozice a velikosti na novou */
  function pritPlynule(stary, box) {
    var zpusob = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var stare = {}, stareKde = {};
    (stary.hbxLide || []).forEach(function (o) { stareKde[o.n] = o.kde; });
    $$('.hbx-prit__tvar[data-hbx-n]', stary).forEach(function (t) { stare[t.getAttribute('data-hbx-n')] = { r: t.getBoundingClientRect(), t: t }; });
    return function () {
      var nove = {}, udalosti = [], noveKde = {};
      (box.hbxLide || []).forEach(function (o) { noveKde[o.n] = o.kde; });
      $$('.hbx-prit__tvar[data-hbx-n]', box).forEach(function (t) {
        var n = t.getAttribute('data-hbx-n'); nove[n] = 1;
        var s = stare[n];
        if (!s) { if (noveKde[n] && noveKde[n].druh === 'klub') udalosti.push({ z: '＋', n: n, kde: noveKde[n] }); t.classList.add('hbx-prit--prisel'); return; }
        if (stareKde[n] && noveKde[n] && stareKde[n].klic !== noveKde[n].klic && noveKde[n].druh === 'klub') udalosti.push({ z: '→', n: n, kde: noveKde[n] });
        t.classList.add('hbx-prit--zustal');
        if (zpusob) return;
        var r = t.getBoundingClientRect();
        if (!r.width) return;
        var dx = s.r.left - r.left, dy = s.r.top - r.top, k = s.r.width / r.width;
        if (Math.abs(dx) < .5 && Math.abs(dy) < .5 && Math.abs(k - 1) < .01) return;
        t.style.transformOrigin = '0 0';
        t.style.transition = 'none';
        t.style.translate = dx + 'px ' + dy + 'px';
        t.style.scale = String(k);
        void t.offsetWidth;
        t.style.transition = 'translate .8s cubic-bezier(.2,.8,.2,1), scale .8s cubic-bezier(.2,.8,.2,1)';
        t.style.translate = '';
        t.style.scale = '';
        setTimeout(function () { t.style.transition = ''; t.style.transformOrigin = ''; }, 900);
      });
      if (udalosti.length) pritZaznamenej(udalosti);
      pritVypisZmeny(box);
    };
  }
  function modulPritomni() {
    var sekce = $('.active-users');
    var ulApp = sekce && $('ul', sekce);
    var stary = $('.hbx-pritomni');
    if (!ulApp) { if (stary) stary.remove(); html.classList.remove('hbx-prit'); return; }
    pritZiveHlidej();
    // Okoun přinesl nový seznam sám → ten je nejčerstvější; jinak platí poslední stažený
    var appPodpis = $$('.avatar-trigger[aria-label]', ulApp).map(function (b) { return b.getAttribute('aria-label'); }).join('|') + '#' + ulApp.textContent.length;
    if (appPodpis !== pritAppPodpis) { pritAppPodpis = appPodpis; pritZivy = null; }
    var lide = pritCtiSeznam(pritZivy ? pritZivy.ul : ulApp);
    if (pritZivy) {                              // karta profilu se otevírá přes živé řádky Okouna
      var zive = {};
      pritCtiSeznam(ulApp).forEach(function (o) { zive[o.n] = o; });
      lide.forEach(function (o) { var z = zive[o.n]; o.li = z ? z.li : null; o.trig = z ? z.trig : null; });
    }
    pritNactiVystrizky(lide);
    var podpis = Math.round(sekce.getBoundingClientRect().width / 40) + '#' + (pritStav.seskupit ? 'S' : 'C') + '#' + lide.map(function (o) { return o.n + '@' + o.cas + '@' + o.kde.klic; }).join('|');
    if (stary && stary.getAttribute('data-hbx-podpis') === podpis) return;
    if (stary && stary.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;   // nepřekreslovat pod rukama při psaní
    var mapa = {}, shluky = [];
    lide.forEach(function (o) {
      var sk = mapa[o.kde.klic];
      if (!sk) { sk = mapa[o.kde.klic] = { kde: o.kde, lide: [] }; shluky.push(sk); }
      sk.lide.push(o);                         // Okoun řadí od posledně aktivního → první je nejčerstvější
    });
    var vaha = { klub: 0, zona: 1, nikde: 2 };
    shluky.sort(function (a, b) {
      return vaha[a.kde.druh] - vaha[b.kde.druh] || b.lide.length - a.lide.length || a.lide[0].min - b.lide[0].min;
    });
    var vKlubech = 0, klubu = 0, jinde = 0, nikde = 0;
    shluky.forEach(function (sk) {
      if (sk.kde.druh === 'klub') { klubu++; vKlubech += sk.lide.length; }
      else if (sk.kde.druh === 'zona') jinde += sk.lide.length; else nikde += sk.lide.length;
    });
    var box = el('div', 'hbx-pritomni');
    box.setAttribute('data-hbx-podpis', podpis);
    box.hbxLide = lide;
    box.hbxShluky = shluky;
    var klice = shluky.map(function (x) { return x.kde.klic; });
    var platne = pritStav.vyber.filter(function (k) { return klice.indexOf(k) >= 0; });
    if (platne.length !== pritStav.vyber.length) { pritStav.vyber = platne; pritUlozStav(); }
    var titul = el('div', 'hbx-pritomni__titul');
    titul.appendChild(el('b', null, '👁 Magické oko Okouna'));
    titul.appendChild(el('span', null, 'kdo je právě tady a kde'));
    titul.title = 'Magické oko Okouna: uprostřed zornice ti dva naposledy aktivní, kolem nich duhovka dalších přítomných – čím dál od středu, tím déle nebyli aktivní. Barva rámečku = klub, záře = emoce. Najetí otočí tvář, klik skočí na jeho aktuální příspěvek v klubu, Shift+klik otevře profil.';
    box.appendChild(titul);
    var souhrn = el('div', 'hbx-pritomni__souhrn');
    function cislo(n, text, klic) {
      var s = el(klic ? 'button' : 'span', 'hbx-pritomni__cislo');
      if (klic) { s.type = 'button'; s.title = 'Vybrat'; s.addEventListener('click', function () { pritStav.vyber = shluky.filter(function (x) { return x.kde.druh === klic; }).map(function (x) { return x.kde.klic; }); pritUlozStav(); pritFiltruj(box); }); }
      s.appendChild(el('b', null, String(n))); s.appendChild(document.createTextNode(' ' + text)); souhrn.appendChild(s);
    }
    cislo(lide.length, 'přítomných');
    cislo(vKlubech, 'v ' + klubu + (klubu === 1 ? ' klubu' : ' klubech'), 'klub');
    if (jinde) cislo(jinde, 'jinde na Okounu', 'zona');
    if (nikde) cislo(nikde, 'se rozhlíží', 'nikde');
    var top = shluky.filter(function (s) { return s.kde.druh === 'klub'; })[0];
    if (top && top.lide.length > 1) {
      var t = el('a', 'hbx-pritomni__top', '');
      t.href = '/boards/' + top.kde.slug;
      t.style.setProperty('--club-h', top.kde.h || 190);
      t.appendChild(document.createTextNode('nejživější: '));
      t.appendChild(el('b', null, top.kde.n + ' (' + top.lide.length + ')'));
      souhrn.appendChild(t);
    }
    box.appendChild(souhrn);

    // režim „podle klubů“: každé místo dostane výseč úměrnou počtu lidí
    var smery = null;
    if (pritStav.seskupit) {
      smery = [];
      var uhel = -Math.PI / 2, cel = lide.length || 1, poradiV = {};
      shluky.forEach(function (sk) {
        var sirkaV = 2 * Math.PI * sk.lide.length / cel;
        sk.lide.forEach(function (o, j) { poradiV[o.n + '@' + o.kde.klic] = uhel + sirkaV * (j + .5) / sk.lide.length; });
        uhel += sirkaV;
      });
      lide.forEach(function (o, n) { smery[n] = poradiV[o.n + '@' + o.kde.klic]; });
    }
    var sirka = (sekce.getBoundingClientRect().width || 900) - 8;
    // Úrovně pevně: 2 · 6 · 12 · 24 · zbytek (úroveň 5 = nejmenší, 1u). Jednotka u se řídí
    // místem: blok vyplní šířku a ~78 % výšky okna; největší čtverec nejvýš ~224 px.
    // Když je lidí moc, u se zmenšuje (až na 3 px), takže se zmenší všechny poměry.
    var vyska = window.innerHeight * .78;
    var hranice = 44;
    var roz = pritRozloz(lide.length, sirka / vyska, smery, hranice);
    var u = Math.max(3, Math.min(14, Math.floor(Math.min(sirka / roz.w, vyska / roz.h) * 2) / 2));
    if (stary && pritMinuleU && Math.abs(u - pritMinuleU) <= 1 && roz.w * pritMinuleU <= sirka && roz.h * pritMinuleU <= vyska * 1.08) u = pritMinuleU;
    pritMinuleU = u;
    var blok = el('div', 'hbx-prit__blok');
    blok.setAttribute('role', 'group');
    blok.setAttribute('aria-label', 'Magické oko Okouna – přítomní uživatelé');
    blok.title = 'Magické oko Okouna: uprostřed zornice ti dva naposledy aktivní, kolem nich duhovka dalších přítomných – čím dál od středu, tím déle nebyli aktivní. Barva rámečku = klub, záře = emoce. Najetí otočí tvář, klik skočí na jeho aktuální příspěvek v klubu, Shift+klik otevře profil.';
    blok.style.width = roz.w * u + 'px';
    blok.style.height = roz.h * u + 'px';
    var vnitrek = el('div', 'hbx-prit__vnitrek');
    vnitrek.style.left = (-roz.x0 * u) + 'px';
    vnitrek.style.top = (-roz.y0 * u) + 'px';
    lide.forEach(function (o, n) {
      var tv = pritTvar(o, roz.mista[n], u, n);
      tv.addEventListener('pointerenter', function () { var c = $('.hbx-prit__stitek[data-hbx-kde="' + CSS.escape(o.kde.klic) + '"]', box); if (c) c.classList.add('hbx-prit__stitek--svit'); });
      tv.addEventListener('pointerleave', function () { $$('.hbx-prit__stitek--svit', box).forEach(function (c) { c.classList.remove('hbx-prit__stitek--svit'); }); });
      vnitrek.appendChild(tv);
    });
    blok.appendChild(vnitrek);
    box.appendChild(blok);

    // ovládání: čas, hledání, režim, počitadlo
    var ovl = el('div', 'hbx-prit__ovladani');
    var okna = el('div', 'hbx-prit__okna');
    okna.setAttribute('role', 'group');
    okna.setAttribute('aria-label', 'Aktivní za posledních');
    PRIT_OKNA.forEach(function (p) {
      var b = el('button', 'hbx-prit__okno-btn', p[1]);
      b.type = 'button';
      b.setAttribute('data-min', p[0]);
      b.title = p[0] ? 'Jen kdo byl aktivní za posledních ' + p[1] : 'Všichni přítomní';
      b.addEventListener('click', function () { pritStav.okno = p[0]; pritUlozStav(); pritFiltruj(box); });
      okna.appendChild(b);
    });
    ovl.appendChild(okna);
    var hl = document.createElement('input');
    hl.type = 'search';
    hl.className = 'hbx-prit__hledat';
    hl.placeholder = '⌕ přezdívka…';
    hl.value = pritStav.hledat;
    hl.setAttribute('aria-label', 'Hledat přezdívku mezi přítomnými');
    hl.addEventListener('input', function () { pritStav.hledat = hl.value.trim().toLowerCase(); pritFiltruj(box); });
    ovl.appendChild(hl);
    var rez = el('button', 'hbx-prit__rezim');
    rez.type = 'button';
    rez.title = 'Přepnout rozložení: podle času (nejčerstvější uprostřed) / podle klubů (každé místo svou výsečí)';
    rez.addEventListener('click', function () { pritStav.seskupit = !pritStav.seskupit; pritUlozStav(); modulPritomni(); });
    ovl.appendChild(rez);
    ovl.appendChild(el('span', 'hbx-prit__pocitadlo'));
    var zr = el('button', 'hbx-prit__zrusit', '✕ zrušit filtr');
    zr.type = 'button';
    zr.addEventListener('click', function () { pritStav.vyber = []; pritStav.okno = 0; pritStav.hledat = ''; pritStav.emo = ''; hl.value = ''; pritUlozStav(); pritFiltruj(box); });
    ovl.appendChild(zr);
    box.appendChild(ovl);
    if (NASTAVENI.emoce) { box.appendChild(el('div', 'hbx-prit__emo-stav')); box.appendChild(emoLegenda('hbx-prit__emo-legenda', function (k) { pritStav.emo = pritStav.emo === k ? '' : k; pritUlozStav(); pritFiltruj(box); })); }

    // štítky míst: klik = přidat / ubrat z výběru, dvojklik = jen tento, najetí = náhled
    var leg = el('div', 'hbx-prit__legenda');
    var maxPocet = Math.max.apply(null, shluky.map(function (sk) { return sk.lide.length; }).concat([1]));
    shluky.slice(0, 40).forEach(function (sk) {
      var c = el('button', 'hbx-prit__stitek hbx-prit__stitek--' + sk.kde.druh);
      c.type = 'button';
      c.setAttribute('data-hbx-kde', sk.kde.klic);
      if (sk.kde.druh === 'klub') c.style.setProperty('--club-h', sk.kde.h || 190);
      var nejMin = Math.min.apply(null, sk.lide.map(function (o) { return o.min; }));
      if (nejMin <= 1) c.classList.add('hbx-prit__stitek--zive');
      c.style.setProperty('--podil', (sk.lide.length / maxPocet).toFixed(3));
      c.appendChild(el('i'));
      c.appendChild(el('span', 'hbx-prit__stitek-n', (sk.kde.druh === 'zona' ? (PRIT_ZONY[sk.kde.n.toLowerCase()] || '•') + ' ' : '') + sk.kde.n));
      c.appendChild(el('b', null, String(sk.lide.length)));
      c.appendChild(el('small', null, pritCasText(nejMin)));
      c.title = sk.kde.n + ': ' + sk.lide.map(function (o) { return o.n; }).slice(0, 12).join(', ') + (sk.lide.length > 12 ? '…' : '') + '\nklik = přidat do výběru · dvojklik = jen tento';
      function zvyrazni(zap) {
        blok.classList.toggle('hbx-prit--vyber', zap);
        $$('.hbx-prit__tvar', blok).forEach(function (t) { t.classList.toggle('hbx-prit-on', zap && t.getAttribute('data-hbx-kde') === sk.kde.klic); });
      }
      c.addEventListener('pointerenter', function () { zvyrazni(true); });
      c.addEventListener('pointerleave', function () { zvyrazni(false); });
      c.addEventListener('focus', function () { zvyrazni(true); });
      c.addEventListener('blur', function () { zvyrazni(false); });
      c.addEventListener('click', function (e) { pritVyber(sk.kde.klic, e.altKey); });
      c.addEventListener('dblclick', function (e) { e.preventDefault(); pritStav.vyber = [sk.kde.klic]; pritUlozStav(); pritFiltruj(box); });
      leg.appendChild(c);
    });
    box.appendChild(leg);
    var karta = el('div', 'hbx-prit__karta');
    karta.hidden = true;
    box.appendChild(karta);
    var zm = el('div', 'hbx-prit__zmeny');
    zm.setAttribute('aria-live', 'polite');
    box.insertBefore(zm, ovl);

    var dokonci = stary ? pritPlynule(stary, box) : null;
    if (stary) { box.classList.add('hbx-pritomni--zive'); stary.replaceWith(box); } else sekce.parentNode.insertBefore(box, sekce);
    if (dokonci) dokonci(); else pritVypisZmeny(box);
    html.classList.add('hbx-prit');
    pritFiltruj(box);
  }


  /* ======================================================================
     EMOCE V PŘÍSPĚVCÍCH
     Z textu příspěvku (bez citací) se čtou emotikony – obrázkové i psané
     (:-) <3 :( xD …), srdíčka, typická slova (haha, bohužel, fuj, sakra…),
     vykřičníky !! / !!! a psaní VELKÝMI PÍSMENY. Výsledek: jedna hlavní
     emoce se silou 1–3 (a případně druhá), u jména autora jako štítek,
     kolem avataru jako jemná aura. Tlačítko v pruhu ukáže náladu stránky
     a umí zvýraznit jen příspěvky s jednou emocí. Klávesa E = skrýt/ukázat.
     ====================================================================== */
  function slova(vzor) { return new RegExp('(?<![\\p{L}\\d])(?:' + vzor + ')(?![\\p{L}])', 'giu'); }
  var EMO = [
    { k: 'radost', z: '😄', n: 'radost',
      e: /[😀😃😄😁😆😂🤣😊🙂☺😇🥳🎉😎😺😸😹😅😋😌🤭🥲]/gu,
      t: /(?:^|\s)(?::-?\)+|:-?D+|x-?D+|=\)+|\^_?\^+)(?=\s|$|[.,!?])/gi,
      s: slova('(?:(?:c?ha){2,}\\p{L}*|(?:he){2,}\\p{L}*|lol|jupí+|hurá+|paráda|super|skvěl\\p{L}*|bezva|výborn\\p{L}*|radost\\p{L}*|těš[íi]m)') },
    { k: 'laska', z: '❤', n: 'láska',
      e: /[❤♥💕💖💗💘💙💚💛💜🧡🖤🤍💞💓💝💟❣💋😍🥰😘😚😙😻🤗🌹]/gu,
      t: /<3+|(?:^|\s):-?\*+(?=\s|$|[.,!?])/g,
      s: slova('(?:miluj\\p{L}*|miluji|zbožňuj\\p{L}*|lásk\\p{L}*|láska|pusinky|objímám)') },
    { k: 'pratelstvi', z: '🤝', n: 'přátelství',
      e: /[🤝🙏👍👋🍻🫂🫶👌✌🤙💐☕🍺🥂]/gu,
      t: /(?:^|\s)\+1(?=\s|$|[.,!?])/g,
      s: slova('(?:díky|dík\\p{L}*|děkuj\\p{L}*|souhlas\\p{L}*|máš pravdu|přesně tak|držím palce|kamarád\\p{L}*|přátel\\p{L}*|podpor\\p{L}*|jsem s tebou|chápu tě|vítej\\p{L}*|zdravím)') },
    { k: 'udiv', z: '😮', n: 'překvapení',
      e: /[😮😯😲😳🤯😵😦🫢⁉‼]/gu,
      t: /(?:^|\s)(?::-?[oO0]+|[oO]_[oO])(?=\s|$|[.,!?])|\?!|!\?/g,
      s: slova('(?:wow|páni|cože|vážně\\?|fakt\\?|no teda|jéje|ty jo|neuvěřiteln\\p{L}*|šok\\p{L}*)') },
    { k: 'ironie', z: '😏', n: 'ironie',
      e: /[😏🙄😉😜😝😛🤪🤔🙃🤨😑😐🤷🤦🫠]/gu,
      t: /(?:^|\s)(?:;-?\)+|:-?[Pp]+|:-?\/)(?=\s|$|[.,!?])/g,
      s: slova('(?:no jasně|jasně jasně|ehm|aha aha|to určitě|no nazdar)') },
    { k: 'smutek', z: '😢', n: 'smutek',
      e: /[😢😭😞😔☹🙁😿💔🥺😥😪😓😩😫]/gu,
      t: /(?:^|\s)(?::-?\(+|:'-?\(+|;-?\()(?=\s|$|[.,!?])/g,
      s: slova('(?:bohužel|škoda|smut\\p{L}*|chudá\\p{L}*|rip|soustrast\\p{L}*|stýská|brečím|bulím|je mi líto)') },
    { k: 'strach', z: '😨', n: 'strach',
      e: /[😨😰😱😧😟😬😖😣🫣]/gu,
      t: null,
      s: slova('(?:bojím|strach\\p{L}*|děs\\p{L}*|hrůz\\p{L}*|panik\\p{L}*|pomoc\\p{L}*|obáv\\p{L}*|nervóz\\p{L}*)') },
    { k: 'vztek', z: '😠', n: 'hněv',
      e: /[😠😡🤬👿💢🖕😤👊]/gu,
      t: /(?:^|\s)>:-?\(/g,
      s: slova('(?:kurv\\p{L}*|sakra|krucinál|prdel\\p{L}*|hajzl\\p{L}*|debil\\p{L}*|idiot\\p{L}*|kret[ée]n\\p{L}*|zmrd\\p{L}*|štve|naser\\p{L}*|nasr\\p{L}*|vztek\\p{L}*|zuř\\p{L}*|hnusák\\p{L}*)') },
    { k: 'odpor', z: '🤢', n: 'znechucení',
      e: /[🤢🤮💩😒🚽]/gu,
      t: null,
      s: slova('(?:fuj+|bl[eé]+h?|hnus\\p{L}*|nechutn\\p{L}*|odporn\\p{L}*|eklhaft\\p{L}*)') },
    { k: 'nadseni', z: '⚡', n: 'nadšení',
      e: /[🔥🚀💪🤩✨🙌👏🎊🏆💯🥇⭐🌟⚡]/gu,
      t: null,
      s: slova('(?:konečně|jooo+|jedeme|bomba|pecka|nářez|husté|boží)') }
  ];
  var EMO_MAPA = {};
  EMO.forEach(function (e) {
    EMO_MAPA[e.k] = e;
    // série: tři a víc piktogramů téže emoce za sebou (😂😂😂, ❤️❤️❤️)
    e.serie = new RegExp('(?:' + e.e.source + '[\\uFE0F\\u200D\\u{1F3FB}-\\u{1F3FF}\\s]*){3,}', 'gu');
  });
  // série psaných emotikonů a smíchu: :-))))  :((((  xDDD  hahahaha
  var EMO_SERIE_TEXT = { radost: /:-?\){3,}|x-?D{3,}|:-?D{3,}|(?:c?ha){4,}|(?:he){4,}/gi, smutek: /:'?-?\({3,}/g, laska: /<3{3,}/g, ironie: /;-?\){3,}/g };
  function emoPocet(re, text) { if (!re) return 0; re.lastIndex = 0; var m = text.match(re); return m ? m.length : 0; }
  function emoAnalyza(text) {
    text = String(text || '');
    if (!text.trim()) return null;
    var skore = {};
    var serie = {};
    EMO.forEach(function (e) {
      var s = emoPocet(e.e, text) * 1.2 + emoPocet(e.t, text) * 1 + emoPocet(e.s, text) * .6;
      var sr = emoPocet(e.serie, text) + emoPocet(EMO_SERIE_TEXT[e.k], text);
      if (sr) { serie[e.k] = sr; s += sr * .8; }   // série = silnější projev
      if (s) skore[e.k] = s;
    });
    // vykřičníky: zesilují, a když nic jiného, jsou samy nadšením
    var vykr = text.match(/!{2,}/g) || [];
    var silneVykr = vykr.filter(function (v) { return v.length >= 3; }).length;
    var kricet = (text.match(/(?<![\p{L}])[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]{3,}(?![\p{L}])/gu) || []).length;
    var slov = (text.match(/\S+/g) || []).length;
    var caps = kricet >= 2 && kricet / Math.max(slov, 1) > .3;
    var zesileni = vykr.length * .6 + silneVykr * .6;
    if (caps && (vykr.length || skore.vztek)) skore.vztek = (skore.vztek || 0) + 1 + kricet * .1;
    var poradi = Object.keys(skore).sort(function (a, b) { return skore[b] - skore[a]; });
    if (!poradi.length && vykr.length) { skore.nadseni = .4 + zesileni; poradi = ['nadseni']; }
    if (!poradi.length) return null;
    var hlavni = poradi[0], h = skore[hlavni] + (vykr.length && skore[hlavni] === .4 + zesileni ? 0 : zesileni);
    if (h < .8) return null;
    var vysledek = { k: hlavni, sila: h < 1.6 ? 1 : h < 3 ? 2 : 3, skore: h };
    if (serie[hlavni]) vysledek.serie = serie[hlavni];
    if (vykr.some(function (v) { return v.length >= 5; })) vysledek.serie = (vysledek.serie || 0) + 1;
    if (poradi[1] && skore[poradi[1]] >= 1 && skore[poradi[1]] >= skore[hlavni] * .6) vysledek.k2 = poradi[1];
    return vysledek;
  }
  function emoTextPrispevku(a) {
    var telo = $('.html-body', a) || $('.body', a);
    if (!telo) return '';
    var kopie = telo.cloneNode(true);
    $$('blockquote, .quote, script, style, pre, code', kopie).forEach(function (q) { q.remove(); });
    $$('img[alt]', kopie).forEach(function (i) {   // obrázkové smajlíky a emoji
      var alt = i.getAttribute('alt') || '';
      if (alt.length <= 12) i.replaceWith(document.createTextNode(' ' + alt + ' '));
    });
    return (kopie.textContent || '').replace(/\s+/g, ' ').trim();
  }
  var SILA_SLOVY = ['', 'lehce', 'zřetelně', 'silně'];
  var EMO_DOBRA = ['radost', 'laska', 'pratelstvi', 'nadseni'];   // „dobrá nálada“
  function emoLegenda(cls, naKlik) {
    var l = el('div', 'hbx-emo-legenda ' + (cls || '') + (naKlik ? ' hbx-emo-legenda--filtr' : ''));
    l.appendChild(el('span', 'hbx-emo-legenda__titul', naKlik ? 'Záře = emoce · klikni a najdi, kdo ji prožívá:' : 'Záře kolem ikonky = emoce:'));
    function polozka(k, z, n, titulek) {
      var x = el(naKlik ? 'button' : 'span', 'hbx-emo-legenda__polozka');
      x.setAttribute('data-hbx-emo', k);
      x.setAttribute('data-hbx-emo-sila', '2');
      x.appendChild(el('i', null, z));
      x.appendChild(document.createTextNode(n));
      if (naKlik) {
        x.type = 'button';
        x.title = titulek;
        x.setAttribute('aria-pressed', 'false');
        x.appendChild(el('b', 'hbx-emo-legenda__pocet'));
        x.addEventListener('click', function () { naKlik(k); });
      }
      l.appendChild(x);
    }
    if (naKlik) polozka('dobra', '☀', 'dobrá nálada', 'Jen okouni v dobré náladě: radost, láska, přátelství, nadšení');
    EMO.forEach(function (e) { polozka(e.k, e.z, e.n, 'Jen okouni, kteří teď prožívají: ' + e.n + ' (klik znovu = zrušit)'); });
    return l;
  }
  function emoSedi(filtr, k) { return !!k && (filtr === k || (filtr === 'dobra' && EMO_DOBRA.indexOf(k) >= 0)); }
  /* Emoční paměť: poslední příspěvek každého okouna, který skript kdy viděl
     (klub, který čteš, i stránky načtené pro tváře a Magické oko). Novější
     příspěvek bez emoce starou emoci smaže – záře ukazuje jen to, co platí teď. */
  var EMO_PAMET_TTL = 6 * 3600000;
  var emoPametData = null, emoPametCasovac = 0;
  function emoPamet() {
    if (!emoPametData) { emoPametData = nacti('hbx2-emo-pamet', {}); if (!emoPametData || typeof emoPametData !== 'object') emoPametData = {}; }
    return emoPametData;
  }
  function emoZapamatuj(n, v, t, slug) {
    if (!n || (slug && jeOmezeny(slug))) return;
    emoDoDeniku(n, v, t, slug);
    if (BEZ_LIDI) return;
    t = t || Date.now();
    var p = emoPamet(), z = p[n];
    if (z && z.t > t) return;
    p[n] = v ? { t: t, k: v.k, s: v.sila } : { t: t };
    if (slug) p[n].s2 = String(slug).toLowerCase();
    clearTimeout(emoPametCasovac);
    emoPametCasovac = setTimeout(function () {
      var hranice = Date.now() - EMO_PAMET_TTL;
      Object.keys(p).forEach(function (k) { if (p[k].t < hranice) delete p[k]; });
      Object.keys(p).sort(function (a, b) { return p[b].t - p[a].t; }).slice(600).forEach(function (k) { delete p[k]; });
      uloz('hbx2-emo-pamet', p);
    }, 800);
  }
  /* Deník emocí po KLUBECH (24 h, nejvýš 2500 příspěvků): klíč
     „klub|čas|přihrádka“ → [emoce, síla]. Jméno se neukládá – přihrádka je
     jen číslo 0–255 ze jména (dva příspěvky ve stejné vteřině se nepletou
     a dá se odhadnout, kolik lidí se v klubu projevilo). Z deníku se počítá
     nálada klubů. Zvyk autora se počítá jen z toho, co je na otevřené
     stránce, a nikam se neukládá. */
  var EMO_DENIK_TTL = 24 * 3600000;
  var emoDenikData = null, emoDenikCasovac = 0, emoSezeni = {}, emoSezeniVid = {};
  function emoDenik() {
    if (!emoDenikData) { emoDenikData = nacti('hbx2-emo-denik2', {}); if (!emoDenikData || typeof emoDenikData !== 'object') emoDenikData = {}; }
    return emoDenikData;
  }
  function emoPrihradka(n) {
    var h = 0; n = String(n);
    for (var i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) & 255;
    return h;
  }
  function emoDoDeniku(n, v, t, slug) {
    if (!n || !t || !slug || jeOmezeny(slug)) return;
    // zvyk autora jen pro tuto stránku (v paměti, ne na disku)
    var vid = n + '|' + t;
    if (!emoSezeniVid[vid]) {
      emoSezeniVid[vid] = 1;
      var z0 = emoSezeni[n] || (emoSezeni[n] = { c: 0, e: 0, k: {} });
      z0.c++; if (v) { z0.e++; z0.k[v.k] = (z0.k[v.k] || 0) + 1; }
    }
    if (Date.now() - t > EMO_DENIK_TTL) return;
    var d = emoDenik(), klic = String(slug).toLowerCase() + '|' + t + '|' + emoPrihradka(n);
    var z = v ? [v.k, v.sila] : [0, 0];
    if (d[klic] && d[klic][0] === z[0] && d[klic][1] === z[1]) return;
    d[klic] = z;
    clearTimeout(emoDenikCasovac);
    emoDenikCasovac = setTimeout(function () {
      var hranice = Date.now() - EMO_DENIK_TTL;
      var klice = Object.keys(d).filter(function (k) {
        var c = k.split('|');
        if (+c[1] < hranice || jeOmezeny(c[0])) { delete d[k]; return false; }
        return true;
      });
      if (klice.length > 2500) klice.sort(function (a, b) { return +b.split('|')[1] - +a.split('|')[1]; }).slice(2500).forEach(function (k) { delete d[k]; });
      uloz('hbx2-emo-denik2', d);
      emoKlubyCache = null;
    }, 1200);
  }
  /* Povaha okouna jen z otevřené stránky: kolik příspěvků, kolik s emocí. */
  function emoPovaha(n) {
    return emoSezeni[n] || { c: 0, e: 0, k: {} };
  }
  /* Síla podle zvyku autora: běžná emoce (≥ 75 % jeho příspěvků) o stupeň
     slabší, vzácná u jinak věcného okouna (≤ 20 %) o stupeň silnější. */
  function emoPodleZvyku(n, v) {
    if (!v || !n) return v;
    var p = emoPovaha(n);
    if (p.c < 6) return v;
    var podil = (p.k[v.k] || 0) / p.c, s = v.sila;
    if (podil >= .75 && s > 1) s--;
    else if (p.e / p.c <= .2 && s < 3) s++;
    if (s === v.sila) return v;
    var w = {}; Object.keys(v).forEach(function (k) { w[k] = v[k]; });
    w.sila = s; w.zvyk = s < v.sila ? 'bezne' : 'vzacne';
    return w;
  }
  /* Nálada klubů za 24 h – s nadsázkou jako předpověď počasí. */
  var EMO_POCASI = {
    radost: ['☀', 'jasno', 'řehot až do noci'],
    laska: ['🌈', 'duha', 'líbánky'],
    pratelstvi: ['🌤', 'pohoda', 'všichni se objímají'],
    nadseni: ['🔥', 'teplo', 'vře to'],
    udiv: ['⚡', 'blýská se', 'padají čelisti'],
    ironie: ['🌫', 'mlhavo', 'sarkasmus se dá krájet'],
    smutek: ['🌧', 'prší', 'slzavé údolí'],
    strach: ['🌪', 'větrno', 'panika na palubě'],
    vztek: ['⛈', 'bouřky', 'lítají židle'],
    odpor: ['💨', 'nevlídno', 'ohrnuté nosy']
  };
  var emoKlubyCache = null;
  function emoNaladyKlubu() {
    if (emoKlubyCache && Date.now() - emoKlubyCache.t < 60000) return emoKlubyCache.m;
    var d = emoDenik(), hranice = Date.now() - EMO_DENIK_TTL, m = {};
    Object.keys(d).forEach(function (k) {
      var c = k.split('|'), tt = +c[1];
      if (tt < hranice) return;
      var z = d[k], slug = c[0];
      if (!slug || jeOmezeny(slug)) return;
      var o = m[slug] || (m[slug] = { slug: slug, c: 0, e: 0, sila: 0, k: {}, lide: {} });
      o.c++;
      if (z[0]) { o.e++; o.sila += z[1]; o.k[z[0]] = (o.k[z[0]] || 0) + z[1]; o.lide[c[2]] = 1; }
    });
    Object.keys(m).forEach(function (slug) {
      var o = m[slug];
      var k0 = Object.keys(o.k).sort(function (a, b) { return o.k[b] - o.k[a]; })[0];
      if (!k0 || o.e < 3) { delete m[slug]; return; }
      o.hlavni = k0;
      o.lidi = Object.keys(o.lide).length;
      // intenzita: podíl emotivních příspěvků × průměrná síla
      var i = (o.e / o.c) * (o.sila / o.e);
      o.stupen = i >= 1.8 ? 3 : i >= 1 ? 2 : 1;
      var p = EMO_POCASI[k0];
      o.znak = p[0];
      o.slovo = o.stupen === 3 ? p[2] : p[1];
    });
    emoKlubyCache = { t: Date.now(), m: m };
    return m;
  }
  function emoPopisKlubu(o) {
    return o.znak + ' ' + o.slovo + ' – ' + EMO_MAPA[o.hlavni].n + ' (' + SILA_SLOVY[o.stupen] + ') · ' + o.e + ' z ' + o.c + ' příspěvků za 24 h nese emoci · ' +
      (o.lidi === 1 ? 'asi 1 okoun' : 'asi ' + o.lidi + (o.lidi < 5 ? ' okouni' : ' okounů'));
  }
  /* Odznáček nálady u názvu klubu v seznamech (titulka, Oblíbené, panel, témata). */
  function emoOdznakyKlubu() {
    var m = emoNaladyKlubu();
    $$('a.row[href^="/boards/"]').forEach(function (a) {
      var cil = $('.name-block', a) || $('.name', a);
      if (!cil) return;
      var slug = a.getAttribute('href').slice(8).split(/[?#/]/)[0].toLowerCase();
      var o = m[slug];
      var hodnota = o ? o.znak + ' ' + o.slovo : null;
      nastavAtr(cil, 'data-hbx-nalada', hodnota);
      if (o) { nastavAtr(cil, 'data-hbx-nalada-k', o.hlavni); nastavAtr(cil, 'data-hbx-nalada-s', String(o.stupen)); cil.title = emoPopisKlubu(o); }
      else { nastavAtr(cil, 'data-hbx-nalada-k', null); nastavAtr(cil, 'data-hbx-nalada-s', null); }
    });
  }
  /* Okno „Předpověď nálad“: kluby seřazené podle síly nálady. */
  var emoPocasiOkno = null;
  function emoOtevriPocasi() {
    if (emoPocasiOkno) { emoPocasiOkno.remove(); emoPocasiOkno = null; return; }
    var m = emoNaladyKlubu();
    var o = el('section', 'hbx-pocasi hbx-plovouci');
    o.setAttribute('role', 'dialog');
    o.setAttribute('aria-label', 'Předpověď nálad v klubech');
    var hlava = el('div', 'hbx-pocasi__hlava');
    hlava.appendChild(el('b', 'hbx-pocasi__titul', '🌦 Předpověď nálad'));
    hlava.appendChild(tlacitko('hbx-okno__btn', '×', 'Zavřít (Esc)', function () { emoOtevriPocasi(); }));
    o.appendChild(hlava);
    o.appendChild(el('p', 'hbx-pocasi__pod', 'S nadsázkou: jak se v posledních 24 hodinách v klubech projevují emoce – ze smajlíků, emoji, srdíček, vykřičníků a typických slov v příspěvcích, které tvůj prohlížeč viděl. Kluby s omezeným vstupem se nepočítají.'));
    var kluby = Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.stupen - a.stupen || b.e - a.e; });
    if (!kluby.length) o.appendChild(el('p', 'hbx-pocasi__prazdno', 'Zatím málo dat. Předpověď se plní, jak čteš kluby (a jak si Magické oko načítá jejich nové příspěvky).'));
    var sez = el('ol', 'hbx-pocasi__seznam');
    var jmena = {};
    $$('a.row[href^="/boards/"]').forEach(function (a) { var n = $('.name', a); if (n) jmena[a.getAttribute('href').slice(8).split(/[?#/]/)[0].toLowerCase()] = n.textContent.trim(); });
    kluby.slice(0, 30).forEach(function (k) {
      var li = el('li', 'hbx-pocasi__klub hbx-emo--' + k.hlavni);
      li.setAttribute('data-hbx-emo', k.hlavni);
      li.setAttribute('data-hbx-emo-sila', String(k.stupen));
      var a = el('a', 'hbx-pocasi__odkaz');
      a.href = '/boards/' + k.slug;
      a.appendChild(el('i', 'hbx-pocasi__znak', k.znak));
      a.appendChild(el('span', 'hbx-pocasi__jmeno', jmena[k.slug] || k.slug.replace(/_/g, ' ')));
      a.appendChild(el('span', 'hbx-pocasi__slovo', k.slovo));
      var mix = el('span', 'hbx-pocasi__mix');
      Object.keys(k.k).sort(function (x, y) { return k.k[y] - k.k[x]; }).slice(0, 4).forEach(function (e) { mix.appendChild(el('span', null, EMO_MAPA[e].z)); });
      a.appendChild(mix);
      a.title = emoPopisKlubu(k);
      li.appendChild(a);
      sez.appendChild(li);
    });
    o.appendChild(sez);
    document.body.appendChild(o);
    emoPocasiOkno = o;
    if (typeof udelejTahatelne === 'function') udelejTahatelne(o, hlava);
  }
  function emoZPameti(n) {
    if (BEZ_LIDI) return null;
    var z = emoPamet()[n];
    return z && z.k && EMO_MAPA[z.k] && Date.now() - z.t < EMO_PAMET_TTL ? { k: z.k, sila: z.s || 1 } : null;
  }
  function emoOznac(prvek, v) {
    if (!prvek) return;
    if (!v || !NASTAVENI.emoce) { prvek.removeAttribute('data-hbx-emo'); prvek.removeAttribute('data-hbx-emo-sila'); return; }
    prvek.setAttribute('data-hbx-emo', v.k);
    prvek.setAttribute('data-hbx-emo-sila', v.sila);
  }
  function emoAutor(a) {
    var t = $('.avatar-trigger[aria-label]', a);
    return t ? (t.getAttribute('aria-label') || '').replace(/^Profil uživatele\s+/, '') : (($('.author', a) || {}).textContent || '').trim();
  }
  var emoStranka = { podpis: '', pocty: {}, lide: {} };
  function modulEmoce() {
    var posty = $$('article.post');
    if (localStorage.getItem('hbx2-emoce-vyp')) html.classList.add('hbx-emo-vyp');
    var zmena = false;
    posty.forEach(function (a) {
      var text = emoTextPrispevku(a);
      var otisk = String(text.length);
      if (a.getAttribute('data-hbx-emo-otisk') === otisk && (a.getAttribute('data-hbx-emo') === 'nic' || $('.hbx-emo', a))) return;
      zmena = true;
      a.setAttribute('data-hbx-emo-otisk', otisk);
      var st = $('.hbx-emo', a);
      var v = emoAnalyza(text);
      var casP = $('time[datetime]', a);
      if (!omezenyTady()) emoZapamatuj(emoAutor(a), v, casP ? Date.parse(casP.getAttribute('datetime')) || 0 : 0, sitSlug());
      v = emoPodleZvyku(emoAutor(a), v);
      if (!v) { a.setAttribute('data-hbx-emo', 'nic'); a.removeAttribute('data-hbx-emo-sila'); if (st) st.remove(); return; }
      a.setAttribute('data-hbx-emo', v.k);
      a.setAttribute('data-hbx-emo-sila', v.sila);
      a.hbxEmo = v;
      var e = EMO_MAPA[v.k];
      var stitek = el('span', 'hbx-emo hbx-emo--' + v.k);
      stitek.setAttribute('data-sila', v.sila);
      stitek.appendChild(el('i', 'hbx-emo__z', e.z));
      stitek.appendChild(el('span', 'hbx-emo__n', e.n));
      var body = el('span', 'hbx-emo__sila');
      for (var i = 0; i < 3; i++) body.appendChild(el('b', i < v.sila ? 'hbx-emo__on' : null));
      stitek.appendChild(body);
      if (v.k2) stitek.appendChild(el('i', 'hbx-emo__z2', EMO_MAPA[v.k2].z));
      stitek.setAttribute('role', 'button');
      stitek.setAttribute('tabindex', '0');
      stitek.title = (stitek.title ? stitek.title + ' · ' : '') + 'klik = ukázat jen příspěvky s touto emocí';
      stitek.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); emoFiltr(v.k); });
      if (st) st.replaceWith(stitek);
      else {
        var kam = $('.post-header .identity', a) || $('.post-header', a);
        if (kam) kam.appendChild(stitek);
      }
    });
    if (!zmena && emoStranka.podpis === String(posty.length)) return;
    // nálada stránky a lidí
    var pocty = {}, lide = {};
    posty.forEach(function (a) {
      var k = a.getAttribute('data-hbx-emo');
      if (!k || k === 'nic') return;
      pocty[k] = (pocty[k] || 0) + 1;
      var n = emoAutor(a);
      if (n) { var l = lide[n] || (lide[n] = {}); l[k] = (l[k] || 0) + 1; }
    });
    emoStranka = { podpis: String(posty.length), pocty: pocty, lide: lide, celkem: posty.length };
    emoTony(posty);
    posty.forEach(function (a) {
      var st = $('.hbx-emo', a);
      if (!st || !a.hbxEmo) return;
      var v = a.hbxEmo, n = emoAutor(a), l = lide[n] || {};
      var souhrn = Object.keys(l).sort(function (x, y) { return l[y] - l[x]; }).map(function (k) { return EMO_MAPA[k].z + '×' + l[k]; }).join(' ');
      var popis = EMO_MAPA[v.k].n + ' – ' + SILA_SLOVY[v.sila] + (v.k2 ? ', k tomu ' + EMO_MAPA[v.k2].n : '') +
        (v.serie ? ' · série' : '') +
        (v.zvyk === 'bezne' ? ' · u něj běžné, ubráno' : v.zvyk === 'vzacne' ? ' · u něj vzácné, přidáno' : '') +
        (n ? '\n' + n + ' na této stránce: ' + souhrn : '');
      st.title = popis;
      st.setAttribute('aria-label', 'Emoce: ' + popis.replace(/\n/g, '. '));
    });
    emoTlacitko();
  }
  /* ======================================================================
     EMOCE JAKO TÓNY PLOCH (výchozí styl „tóny“)
     Místo kroužků a rámečků se jemně tónuje plocha příspěvku: barva emoce
     se do ní přelévá z příspěvku, na který odpovídá (gradient od barvy
     rodiče k vlastní). Věcná odpověď na emotivní příspěvek nese jen
     doznívající „ozvěnu“. Štítek „Reakce na…“ má tón původního příspěvku.
     Vlákno má v horním rohu slabý nádech převládající nálady, v časové ose
     (Chronologicky) nese brána hodiny barvu a značku nálady té hodiny.
     Vše podle příspěvků na stránce, nic podle profilů lidí.
     ====================================================================== */
  var EMO_ODSTIN = { radost: [50, 75], pratelstvi: [95, 75], laska: [335, 75], nadseni: [28, 75], udiv: [190, 75], ironie: [250, 35], smutek: [220, 75], strach: [150, 75], vztek: [2, 75], odpor: [285, 75] };
  var EMO_ALFA = [0, .075, .115, .16];
  function stylVar(e, k, v) {
    if (v == null) { if (e.style.getPropertyValue(k)) e.style.removeProperty(k); }
    else if (e.style.getPropertyValue(k) !== String(v)) e.style.setProperty(k, String(v));
  }
  function emoPrevlada(seznam) {
    var sum = {}, n = 0;
    seznam.forEach(function (a) {
      var k = a.getAttribute('data-hbx-emo');
      if (!k || k === 'nic' || !EMO_ODSTIN[k]) return;
      n++;
      sum[k] = (sum[k] || 0) + (+a.getAttribute('data-hbx-emo-sila') || 1);
    });
    var k0 = Object.keys(sum).sort(function (x, y) { return sum[y] - sum[x]; })[0];
    return k0 && n >= 2 ? { k: k0, n: n, podil: n / Math.max(seznam.length, 1) } : null;
  }
  function emoTony(posty) {
    var podleId = {};
    posty.forEach(function (a) { var id = a.getAttribute('data-post-id'); if (id) podleId[id] = a; });
    posty.forEach(function (a) {
      var odk = $('.reply-ref a.reply-link[href*="#p"]', a);
      var m = odk && /#p(\d+)/.exec(odk.getAttribute('href'));
      var rod = m && podleId[m[1]];
      var k = rod && rod.getAttribute('data-hbx-emo');
      var o = k && EMO_ODSTIN[k];
      stylVar(a, '--emo-ph', o ? o[0] : null);
      stylVar(a, '--emo-ps', o ? o[1] + '%' : null);
      stylVar(a, '--emo-pa', o ? EMO_ALFA[+rod.getAttribute('data-hbx-emo-sila') || 1] : null);
      nastavAtr(a, 'data-hbx-emo-rodic', o ? k : null);
      var vl = a.getAttribute('data-hbx-emo');
      nastavAtr(a, 'data-hbx-emo-ozvena', o && (!vl || vl === 'nic') ? '1' : null);
    });
    // nálada vlákna
    $$('.threads > section.thread').forEach(function (sec) {
      var p = emoPrevlada($$(':scope > article.post', sec));
      var o = p && EMO_ODSTIN[p.k];
      stylVar(sec, '--emo-vh', o ? o[0] : null);
      stylVar(sec, '--emo-vs', o ? o[1] + '%' : null);
      nastavAtr(sec, 'data-hbx-vlakno-emo', o ? p.k : null);
    });
    // časová osa: nálada hodiny na bráně (první příspěvek hodiny)
    var ch = $$('.posts > article.post'), i = 0;
    while (i < ch.length) {
      var h = ch[i].getAttribute('data-hbx-h'), j = i;
      while (j < ch.length && ch[j].getAttribute('data-hbx-h') === h) j++;
      var skup = ch.slice(i, j), p2 = h != null ? emoPrevlada(skup) : null, o2 = p2 && EMO_ODSTIN[p2.k];
      skup.forEach(function (a, x) {
        var prvni = x === 0 && o2;
        stylVar(a, '--emo-hh', prvni ? o2[0] : null);
        stylVar(a, '--emo-hs', prvni ? o2[1] + '%' : null);
        stylVar(a, '--hbx-hod-nalada', prvni ? JSON.stringify('  ·  ' + EMO_POCASI[p2.k][0] + ' ' + EMO_MAPA[p2.k].n) : null);
        nastavAtr(a, 'data-hbx-hod-emo', prvni ? p2.k : null);
      });
      i = j || i + 1;
    }
    vykresliDok();                       // nálada vláken do koleček v liště
  }
  /* Styl zobrazení emocí: tóny ploch (výchozí) / záře u jmen / obojí */
  var EMO_STYLY = [['tony', 'Tóny ploch'], ['zare', 'Záře u jmen'], ['oboje', 'Obojí']];
  function emoStyl(novy) {
    var st = novy || nacti('hbx2-emo-styl', 'tony');
    if (!EMO_STYLY.some(function (x) { return x[0] === st; })) st = 'tony';
    if (novy) uloz('hbx2-emo-styl', st);
    nastavAtr(html, 'data-hbx-emo-styl', st);
    return st;
  }
  emoStyl();
  function emoTlacitko() {
    var lista = $('.chrome-desktop .board-toolbar') || $('.board-toolbar');
    if (!lista || !$('article.post')) return;
    var b = $('.hbx-emo-btn', lista);
    var nej = Object.keys(emoStranka.pocty).sort(function (x, y) { return emoStranka.pocty[y] - emoStranka.pocty[x]; })[0];
    var znak = nej ? EMO_MAPA[nej].z : '🙂';
    if (!b) {
      b = tlacitko('hbx-cas-btn hbx-emo-btn', znak, 'Nálada stránky (E = skrýt / ukázat emoce)', prepniEmoPanel);
      b.setAttribute('aria-expanded', 'false');
      lista.appendChild(b);
    } else if (b.firstChild && b.firstChild.nodeType === 3) b.firstChild.nodeValue = znak;
    else b.textContent = znak;
    if (emoPanel) emoVyplnPanel();
  }
  var emoPanel = null;
  function emoFiltr(k) {
    var ted = html.getAttribute('data-hbx-emo-filtr');
    if (!k || ted === k) html.removeAttribute('data-hbx-emo-filtr');
    else html.setAttribute('data-hbx-emo-filtr', k);
    if (emoPanel) emoVyplnPanel();
  }
  function emoVyplnPanel() {
    var p = emoPanel;
    p.textContent = '';
    var c = emoStranka.pocty, celkem = 0;
    Object.keys(c).forEach(function (k) { celkem += c[k]; });
    p.appendChild(el('div', 'hbx-emo-panel__titul', 'Nálada stránky'));
    p.appendChild(el('div', 'hbx-emo-panel__pod', celkem + ' z ' + (emoStranka.celkem || 0) + ' příspěvků nese emoci · barva záře kolem ikonky = emoce'));
    var max = 0;
    EMO.forEach(function (e) { max = Math.max(max, c[e.k] || 0); });
    var filtr = html.getAttribute('data-hbx-emo-filtr');
    EMO.forEach(function (e) {
      var n = c[e.k] || 0;
      var r = el('button', 'hbx-emo-panel__radek hbx-emo--' + e.k + (filtr === e.k ? ' hbx-emo-panel__radek--on' : ''));
      r.type = 'button';
      r.disabled = !n;
      r.appendChild(el('i', null, e.z));
      r.appendChild(el('span', 'hbx-emo-panel__n', e.n));
      var pruh = el('span', 'hbx-emo-panel__pruh');
      var v = el('b');
      v.style.width = (max ? Math.round(n / max * 100) : 0) + '%';
      pruh.appendChild(v);
      r.appendChild(pruh);
      r.appendChild(el('span', 'hbx-emo-panel__c', String(n)));
      r.title = n ? 'Ukázat jen příspěvky s emocí ' + e.n + ' (znovu = všechny)' : '';
      r.addEventListener('click', function () { emoFiltr(e.k); });
      p.appendChild(r);
    });
    var lid = Object.keys(emoStranka.lide).map(function (n) {
      var l = emoStranka.lide[n], s = 0, k0 = null;
      Object.keys(l).forEach(function (k) { s += l[k]; if (!k0 || l[k] > l[k0]) k0 = k; });
      return { n: n, s: s, k: k0 };
    }).sort(function (a, b) { return b.s - a.s; }).slice(0, 6);
    if (lid.length) {
      p.appendChild(el('div', 'hbx-emo-panel__pod', 'Nejvíc prožívají'));
      var w = el('div', 'hbx-emo-panel__lide');
      lid.forEach(function (o) { w.appendChild(el('span', 'hbx-emo-panel__clovek hbx-emo--' + o.k, EMO_MAPA[o.k].z + ' ' + o.n + ' ' + o.s + '×')); });
      p.appendChild(w);
    }
    var styly = el('div', 'hbx-emo-panel__styly');
    styly.appendChild(el('span', 'hbx-emo-panel__pod', 'Ukazovat jako:'));
    var ted = html.getAttribute('data-hbx-emo-styl') || 'tony';
    EMO_STYLY.forEach(function (x) {
      var b = tlacitko('hbx-emo-panel__styl' + (ted === x[0] ? ' hbx-emo-panel__styl--on' : ''), x[1], x[0] === 'tony' ? 'Jemná barva plochy příspěvku, přelévá se z příspěvku, na který odpovídá' : x[0] === 'zare' ? 'Barevná záře kolem ikonky a písmen jména' : 'Tóny ploch i záře', function () { emoStyl(x[0]); emoVyplnPanel(); });
      b.setAttribute('aria-pressed', ted === x[0] ? 'true' : 'false');
      styly.appendChild(b);
    });
    p.appendChild(styly);
    var dole = el('div', 'hbx-emo-panel__dole');
    var vyp = tlacitko('hbx-emo-panel__akce', html.classList.contains('hbx-emo-vyp') ? 'Ukázat emoce' : 'Skrýt emoce', 'Klávesa E', function () { emoPrepniViditelnost(); });
    dole.appendChild(vyp);
    if (filtr) dole.appendChild(tlacitko('hbx-emo-panel__akce', 'Zrušit výběr', '', function () { emoFiltr(null); }));
    dole.appendChild(tlacitko('hbx-emo-panel__akce', '🌦 Nálady klubů', 'Předpověď nálad v klubech za 24 h (W)', function () { zavriEmoPanel(); emoOtevriPocasi(); }));
    p.appendChild(dole);
  }
  function emoPrepniViditelnost() {
    var vyp = html.classList.toggle('hbx-emo-vyp');
    try { if (vyp) localStorage.setItem('hbx2-emoce-vyp', '1'); else localStorage.removeItem('hbx2-emoce-vyp'); } catch (e) { /* nic */ }
    if (vyp) html.removeAttribute('data-hbx-emo-filtr');
    if (emoPanel) emoVyplnPanel();
    oznam(vyp ? 'Emoce skryté (E)' : 'Emoce zobrazené (E)');
  }
  function zavriEmoPanel() {
    if (!emoPanel) return;
    emoPanel.remove();
    emoPanel = null;
    var b = $('.hbx-emo-btn'); if (b) b.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', emoMimo, true);
  }
  function emoMimo(e) {
    if (emoPanel && !emoPanel.contains(e.target) && !(e.target.closest && e.target.closest('.hbx-emo-btn'))) zavriEmoPanel();
  }
  function prepniEmoPanel() {
    if (emoPanel) { zavriEmoPanel(); return; }
    var b = $('.hbx-emo-btn');
    emoPanel = el('div', 'hbx-emo-panel');
    emoPanel.setAttribute('role', 'dialog');
    emoPanel.setAttribute('aria-label', 'Nálada stránky');
    emoVyplnPanel();
    document.body.appendChild(emoPanel);
    if (b) {
      umistiUTlacitka(emoPanel, b);
      b.setAttribute('aria-expanded', 'true');
    }
    document.addEventListener('pointerdown', emoMimo, true);
  }


  /* ======================================================================
     🐟 AKVÁRIUM – živé diskuse (fishbowl) přes Jitsi, odkazy na Zoom
     Někdo vloží do příspěvku odkaz na místnost Jitsi (třeba tlačítkem 🐟
     v pruhu klubu → „Založit akvárium“). Skript pod příspěvkem ukáže kartu
     „Připojit se“ a otevře plovoucí okno: vlevo hovor Jitsi, vpravo mísa
     akvária – uvnitř 5 židlí pro mluvčí (jedna má zůstat volná), kolem
     posluchači. Kdo chce mluvit, sedne si na volnou židli; když je plno,
     zvedne ruku ✋ a čeká. Posluchači mají mikrofon vypnutý (skript ho
     hlídá). Kdo sedí na židli, má před jménem 🎙 – podle toho skripty
     všech účastníků kreslí stejnou mísu. Vše běží přes oficiální
     Jitsi IFrame API (external_api.js) ze serveru místnosti.
     Zoom se vložit nedá (vyžaduje vlastní aplikaci a klíče) – jen karta
     s odkazem.
     ====================================================================== */
  var AKV_ZIDLE = 4;                       // 4 židle = 4 okna hovoru (2 × 2), jedna má zůstat volná
  var AKV_SERVERY = ['meet.jit.si', 'meet.ffmuc.net', 'framatalk.org', 'jitsi.member.fsf.org', 'meet.golem.de', 'jitsi.debian.social'];
  var AKV_MIC = '🎙 ';
  var akvOkno = null, akvStav = null;
  function okounLogin() {                   // přezdívka přihlášeného (initialAuthUser v datech stránky)
    if (okounLogin.v != null) return okounLogin.v;
    var v = '';
    try {
      var t = $$('script:not([src])').map(function (s) { var c = s.textContent || ''; return c.indexOf('hbx') < 0 ? c : ''; }).join('\n');   // ne kód doplňků
      var i = t.indexOf('initialAuthUser:{');
      if (i >= 0) { var x = sitKlic(t, 'login', i, i + 800); if (typeof x === 'string') v = x; }
    } catch (e) { v = ''; }
    return (okounLogin.v = v);
  }
  function akvNazevZUrl(u) {
    var h = '';
    try { h = decodeURIComponent((u.hash || '').replace(/^#/, '')); } catch (e) { h = u.hash || ''; }
    var m = /(?:^|&)config\.subject="?([^"&]+)"?/.exec(h) || /(?:^|&)nazev=([^&]+)/.exec(h);
    return m ? m[1].trim().slice(0, 80) : '';
  }
  function akvSlugNazvu(n) {
    return String(n || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32);
  }
  /* meet.jit.si dovolí hovor vložený do jiné stránky jen na 5 minut,
     proto je výchozí VDO.Ninja (vložit jde bez omezení) a Jitsi na
     meet.jit.si se otevírá v samostatném okně prohlížeče. */
  if (localStorage.getItem('hbx2-akv-server-v2') !== '1') {
    try { if (nacti('hbx2-akv-server', '') === 'meet.jit.si') uloz('hbx2-akv-server', 'vdo.ninja'); localStorage.setItem('hbx2-akv-server-v2', '1'); } catch (e) { /* nic */ }
  }
  function akvJenOkno(info) { return info && info.typ === 'jitsi' && /(^|\.)meet\.jit\.si$/i.test(info.server || ''); }
  function akvServer() { return (nacti('hbx2-akv-server', '') || NASTAVENI.akvariumServer || 'vdo.ninja').replace(/^https?:\/\//, '').replace(/\/.*$/, ''); }
  function akvRozpoznej(href) {
    var u;
    try { u = new URL(href, location.origin); } catch (e) { return null; }
    if (u.protocol !== 'https:') return null;
    var h = u.hostname.toLowerCase();
    if (/(^|\.)zoom\.us$/.test(h) && /^\/(j|my|w)\//.test(u.pathname)) return { typ: 'zoom', url: u.href, nazev: 'Zoom ' + u.pathname.split('/')[2] };
    if (/(^|\.)vdo\.ninja$/.test(h)) {          // VDO.Ninja: místnost v parametru ?room=
      var r = (u.searchParams.get('room') || u.searchParams.get('r') || '').replace(/[^A-Za-z0-9_-]/g, '');
      if (r.length < 3) return null;
      return { typ: 'vdo', server: h, mistnost: r, nazev: akvNazevZUrl(u), url: 'https://' + h + '/?room=' + encodeURIComponent(r) };
    }
    var jitsi = AKV_SERVERY.indexOf(h) >= 0 || h === akvServer() || /jitsi|^meet\./.test(h);
    var m = /^\/([A-Za-z0-9_\-.%]{3,80})\/?$/.exec(u.pathname);
    if (!jitsi || !m) return null;
    var mistnost = decodeURIComponent(m[1]);
    if (/\.(html?|php|js|css|png|jpe?g)$/i.test(mistnost) || /^(static|libs|images|sounds|external_api)/.test(mistnost)) return null;
    return { typ: 'jitsi', server: h, mistnost: mistnost, nazev: akvNazevZUrl(u), url: 'https://' + h + '/' + encodeURIComponent(mistnost) };
  }
  function akvSluzba(info) { return info.typ === 'vdo' ? 'VDO.Ninja' : info.server; }
  function akvHezkyNazev(m) { return m.replace(/^okoun-/, '').replace(/-[a-z0-9]{4,6}$/, '').replace(/[-_]+/g, ' '); }
  function akvKarta(info, post) {
    var k = el('div', 'hbx-akv-karta hbx-akv-karta--' + info.typ);
    var t = el('div', 'hbx-akv-karta__text');
    if (info.typ !== 'zoom') {
      k.setAttribute('data-hbx-mistnost', info.mistnost);
      t.appendChild(el('b', 'hbx-akv-karta__nazev', info.nazev ? '„' + info.nazev + '“' : 'Akvárium · ' + akvHezkyNazev(info.mistnost)));
      t.appendChild(el('span', null, '🐟 Akvárium · videokonference okounů · ' + akvSluzba(info)));
      k.appendChild(el('span', 'hbx-akv-karta__ryba', '🐟'));
      k.appendChild(t);
      var b = tlacitko('hbx-akv-karta__pripojit', '▶ Připojit se', 'Otevřít akvárium v plovoucím okně (A)', function () { otevriAkvarium(info, post); });
      k.appendChild(b);
      var a = el('a', 'hbx-akv-karta__venku', 'v novém okně ↗');
      a.href = info.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
      k.appendChild(a);
    } else {
      t.appendChild(el('b', null, 'Zoom schůzka'));
      t.appendChild(el('span', null, 'Zoom nejde vložit do Okouna – otevře se ve své aplikaci.'));
      k.appendChild(el('span', 'hbx-akv-karta__ryba', '🎥'));
      k.appendChild(t);
      var z = el('a', 'hbx-akv-karta__pripojit', 'Otevřít Zoom ↗');
      z.href = info.url; z.target = '_blank'; z.rel = 'noopener noreferrer';
      k.appendChild(z);
    }
    return k;
  }
  function akvMistnostiNaStrance() {
    var out = [], videno = {};
    $$('article.post').forEach(function (post) {
      $$('.html-body a[href], .body a[href]', post).forEach(function (a) {
        var i = akvRozpoznej(a.getAttribute('href'));
        if (!i || videno[i.url]) return;
        videno[i.url] = 1;
        var cas = $('time[datetime]', post);
        i.t = cas ? Date.parse(cas.getAttribute('datetime')) || 0 : 0;
        i.kdo = emoAutor(post);
        i.post = post;
        out.push(i);
      });
    });
    return out.sort(function (a, b) { return b.t - a.t; });
  }
  // Odkazy na akvárium napsané jako prostý text (Okoun je sám neprolinkuje) → klikací
  function akvProlinkuj(post) {
    $$('.html-body, .body', post).forEach(function (telo) {
      if (telo.hbxAkvText === telo.textContent.length) return;
      telo.hbxAkvText = telo.textContent.length;
      if (!/(meet\.|jitsi|vdo\.ninja|ffmuc|zoom\.us)/i.test(telo.textContent)) return;
      var w = document.createTreeWalker(telo, NodeFilter.SHOW_TEXT, null), uzly = [], n;
      while ((n = w.nextNode())) if (!n.parentElement.closest('a, .hbx-akv-karta, code, pre')) uzly.push(n);
      uzly.forEach(function (uzel) {
        var t = uzel.nodeValue, re = /https?:\/\/[^\s<>"']+/g, m, posl = 0, frag = null;
        while ((m = re.exec(t))) {
          var u = m[0].replace(/[),.;:!?]+$/, '');
          var inf = akvRozpoznej(u);
          if (!inf) continue;
          frag = frag || document.createDocumentFragment();
          frag.appendChild(document.createTextNode(t.slice(posl, m.index)));
          var a = document.createElement('a');
          a.href = u; a.textContent = '🔗 ' + akvSluzba(inf) + (inf.nazev ? ' „' + inf.nazev + '“' : ''); a.title = u; a.rel = 'nofollow noopener'; a.className = 'hbx-akv-odkaz';
          frag.appendChild(a);
          posl = m.index + u.length;
        }
        if (!frag) return;
        frag.appendChild(document.createTextNode(t.slice(posl)));
        uzel.parentNode.replaceChild(frag, uzel);
      });
      telo.hbxAkvText = telo.textContent.length;
    });
  }
  /* Cílový příspěvek z odkazu (…?p=ID#article-ID): najít, dojet k němu
     a krátce ho rozsvítit. Okoun to sám někdy nestihne (data přijdou později). */
  var cilStav = { klic: '', od: 0, hotovo: false };
  /* Starší prohlížeče bez CSS :has() (Firefox 115 na Win7) neumí poslat
     tlačítka skriptu do levého pruhu; aby nestála v sloupci pod sebou,
     dají se do jedné řady. */
  var umiHas = (function () { try { return CSS.supports('selector(:has(a))'); } catch (e) { return false; } })();
  if (!umiHas) html.classList.add('hbx-bez-has');
  function modulRadekTlacitek() {
    // starý vzhled („Zapškle konzervativní“): tlačítka skriptu i doplňků v jedné řadě pod stránkováním
    var stary = html.getAttribute('data-ui-mode') === 'legacy';
    if (umiHas && !stary) return;
    $$('.board-toolbar').forEach(function (lista) {
      var tl = $$(stary ? ':scope > .hbx-cas-btn, :scope > .hbx-dok-btn' : ':scope > .hbx-cas-btn', lista);
      if (!tl.length) return;
      var rada = $(':scope > .hbx-tlacitka-rada', lista);
      if (!rada) { rada = el('div', 'hbx-tlacitka-rada'); lista.appendChild(rada); }
      tl.sort(function (a, b) { return (+a.style.order || 0) - (+b.style.order || 0); });
      tl.forEach(function (b) { rada.appendChild(b); });
    });
    var ma = !!$('.hbx-tlacitka-rada');
    if (html.classList.contains('hbx-ma-radu') !== ma) html.classList.toggle('hbx-ma-radu', ma);
  }
  /* Bez :has(): seznamy klubů v Oblíbených (i připnuté) označit třídou,
     aby z nich CSS udělalo dlaždice; u dlaždic poznamenat, jestli mají novinky. */
  function modulFavSeznamy() {
    if (!$('.favorites-page')) return;
    $$('.favorites-page ul, .favorites-page ol').forEach(function (u) {
      if (u.closest('details')) return;
      var ma = [].some.call(u.children, function (li) { return li.tagName === 'LI' && $('a.row[href^="/boards/"]', li); });
      if (ma !== u.classList.contains('hbx-fav-seznam')) u.classList.toggle('hbx-fav-seznam', ma);
    });
    $$('.hbx-fav-seznam > li').forEach(function (li) {
      var nove = !!$('.🐟-new-pill', li);
      if (li.classList.contains('hbx-s-novymi') !== nove) { li.classList.toggle('hbx-s-novymi', nove); li.classList.toggle('hbx-bez-novych', !nove); }
      else if (!nove && !li.classList.contains('hbx-bez-novych')) li.classList.add('hbx-bez-novych');
    });
  }
  /* ======================================================================
     FAKTA PRO CSS MÍSTO :has()
     Vzhled potřebuje vědět pár věcí o stránce (hodina nejnovějšího příspěvku,
     barva a tapeta klubu ze záhlaví, autor a čas příspěvku, otevřené psaní…).
     Samotné CSS to zjišťuje přes :has(), což ale při KAŽDÉ drobné změně
     stránky přepočítá styl skoro všeho (měřeno ~50 ms). Skript proto tyhle
     údaje zapíše jako atributy / třídy (synchronně, ještě před vykreslením)
     a odlehciHas() z pravidel s pomocnou alternativou :has vyškrtne.
     Bez skriptu zůstává čisté CSS s :has, jak bylo.
     ====================================================================== */
  var HBX_POMOC = /\.hbx-f-|\.hbx-psani--otevrene|\.hbx-fav-seznam|\.hbx-s-novymi|\.hbx-bez-novych|\[data-hbx-(?:autor|vzhled|klub|hodina|h|d|m|web)\b/;
  var HODINY_ZDROJ = '.posts > article.post:first-of-type .post-header button.date, .threads > section.thread:first-of-type > article.post:last-of-type .post-header button.date, .boards-section .list > li:first-child a.row time';
  function nastavAtr(e, k, v) {
    if (v == null || v === '') { if (e.hasAttribute(k)) e.removeAttribute(k); }
    else if (e.getAttribute(k) !== v) e.setAttribute(k, v);
  }
  function prepniTridu(e, t, ano) { if (e.classList.contains(t) !== ano) e.classList.toggle(t, ano); }
  function faktaOsoba(e) {
    var a = e.querySelector('.avatar-trigger[aria-label^="Profil uživatele "]');
    var w = e.querySelector('a.homepage-link[href*="#vzhled-" i]');
    var klic = (a ? a.getAttribute('aria-label') : '') + '|' + (w ? w.getAttribute('href') : '');
    if (e.hbxFakta === klic) return;
    e.hbxFakta = klic;
    nastavAtr(e, 'data-hbx-autor', a ? a.getAttribute('aria-label').slice(17) : null);
    var m = w && /#vzhled-(\w+)$/i.exec(w.getAttribute('href'));
    nastavAtr(e, 'data-hbx-web', w ? (m ? m[1].toLowerCase() : '?') : null);
  }
  function faktaCas(e) {
    var b = e.querySelector(':scope > .post-main > .post-header button.date');
    var t = b ? b.getAttribute('title') || '' : '';
    if (e.hbxCas === t) return;
    e.hbxCas = t;
    var m = /^(\d{1,2})\.\s*(\d{1,2})\.\s*\d{4}\s+(\d{1,2}):/.exec(t);
    nastavAtr(e, 'data-hbx-d', m ? m[1] : null);
    nastavAtr(e, 'data-hbx-m', m ? m[2] : null);
    nastavAtr(e, 'data-hbx-h', m ? m[3] : null);
  }
  function fakta() {
    var z = $(HODINY_ZDROJ), t = z && z.getAttribute('title');
    var h = t && /\s(\d{1,2}):\d\d/.exec(t);
    nastavAtr(html, 'data-hbx-hodina', h ? String(+h[1]) : null);
    var vz = [];
    $$('.welcome-section a[href*="#vzhled-"]').forEach(function (a) { var m = /#vzhled-(\w+)$/.exec(a.getAttribute('href')); if (m) vz.push(m[1]); });
    $$('.welcome-section img[alt^="okoun-tapeta"]').forEach(function (i) { vz.push(i.getAttribute('alt')); });
    nastavAtr(html, 'data-hbx-vzhled', vz.join(' '));
    var hl = $('.board-header');
    prepniTridu(html, 'hbx-f-klub', !!hl);
    prepniTridu(html, 'hbx-f-auth', !!$('main.auth-page'));
    var tl = hl && $('a.title-link[href^="/boards/"]', hl);
    nastavAtr(html, 'data-hbx-klub', tl ? tl.getAttribute('href').slice(8) : null);
    $$('article.post, .active-users li').forEach(faktaOsoba);
    $$('.posts > article.post').forEach(faktaCas);
    // vlákna se 3+ / 4+ příspěvky – pomocná třída místo drahého :has() (jen kde :has je; Firefox 115 beze změny)
    if (umiHas) prepniTridu(html, 'hbx-f-posty', !!$('.posts > article.post'));
    if (umiHas) $$('.threads > section.thread').forEach(function (sec) {
      prepniTridu(sec, 'hbx-f-3', !!$(':scope > article.post:nth-of-type(3)', sec));
      prepniTridu(sec, 'hbx-f-4', !!$(':scope > article.post:nth-of-type(4)', sec));
    });
    $$('.board-toolbar').forEach(function (b) { prepniTridu(b, 'hbx-psani--otevrene', $$('textarea, [contenteditable="true"]', b).some(function (x) { return editorPsani(x, b); })); });
    modulFavSeznamy();
  }
  /* Selektor: ze seznamů :is()/:not()/:where(), kde je pomocná alternativa,
     vyškrtne položky s :has(). Ostatní nechá být. */
  function rozdelCarkami(s) {
    var v = [], h = 0, z = 0, u = null;
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (u) { if (c === u) u = null; continue; }
      if (c === '"' || c === "'") u = c;
      else if (c === '(' || c === '[') h++;
      else if (c === ')' || c === ']') h--;
      else if (c === ',' && !h) { v.push(s.slice(z, i)); z = i + 1; }
    }
    v.push(s.slice(z));
    return v;
  }
  function bezHas(sel) {
    var re = /:(?:is|not|where)\(/g, m, out = '', pos = 0;
    while ((m = re.exec(sel))) {
      var zac = m.index + m[0].length, h = 1, i = zac, u = null;
      for (; i < sel.length && h; i++) {
        var c = sel[i];
        if (u) { if (c === u) u = null; } else if (c === '"' || c === "'") u = c; else if (c === '(') h++; else if (c === ')') h--;
      }
      var vnitrek = bezHas(sel.slice(zac, i - 1));
      var pol = rozdelCarkami(vnitrek);
      if (pol.length > 1 && pol.some(function (p) { return HBX_POMOC.test(p); })) {
        var zbyle = pol.filter(function (p) { return p.indexOf(':has(') < 0 || HBX_POMOC.test(p); });
        if (zbyle.length) pol = zbyle;
      }
      out += sel.slice(pos, zac) + pol.map(function (p) { return p.trim(); }).join(', ') + ')';
      pos = i;
      re.lastIndex = i;
    }
    return out + sel.slice(pos);
  }
  var odlehcene = typeof WeakSet === 'function' ? new WeakSet() : null;
  function odlehciPravidla(pravidla) {
    for (var i = 0; i < pravidla.length; i++) {
      var r = pravidla[i];
      if (r.selectorText != null) {
        var st = r.selectorText;
        if (st.indexOf(':has(') >= 0 && HBX_POMOC.test(st)) { var n = bezHas(st); if (n !== st) r.selectorText = n; }
        if (r.cssRules && r.cssRules.length) odlehciPravidla(r.cssRules);
      } else if (r.cssRules) odlehciPravidla(r.cssRules);
    }
  }
  function odlehciHas() {
    if (!odlehcene || !umiHas) return;
    var listy = [].slice.call(document.styleSheets);
    if (document.adoptedStyleSheets) listy = listy.concat([].slice.call(document.adoptedStyleSheets));
    listy.forEach(function (l) {
      if (odlehcene.has(l)) return;
      var pr;
      try { pr = l.cssRules; } catch (e) { odlehcene.add(l); return; }
      odlehcene.add(l);
      try { odlehciPravidla(pr); } catch (e) { console.warn('[okoun-kapybara+] odlehčení :has', e); }
    });
  }
  function modulCilPrispevku() {
    var m = /article-(\d+)/.exec(location.hash) || /[?&]p=(\d+)/.exec(location.search);
    var klic = location.pathname + location.search + location.hash;
    if (!m) { cilStav.klic = klic; return; }
    if (cilStav.klic !== klic) cilStav = { klic: klic, od: Date.now(), hotovo: false };
    if (cilStav.hotovo) return;
    var id = m[1];
    var a = document.getElementById('p' + id) || $('article[data-post-id="' + id + '"]') || document.getElementById('article-' + id);
    if (a) {
      cilStav.hotovo = true;
      var post = a.closest('article') || a;
      setTimeout(function () {
        try { post.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { post.scrollIntoView(); }
        post.classList.remove('hbx-cil-prispevek');
        void post.offsetWidth;
        post.classList.add('hbx-cil-prispevek');
        setTimeout(function () { post.classList.remove('hbx-cil-prispevek'); }, 6000);
      }, 250);
      return;
    }
    if (Date.now() - cilStav.od > 15000) {
      cilStav.hotovo = true;
      if ($('article.post')) oznam('Hledaný příspěvek na této stránce není – možná byl smazán nebo skrytý.');
    } else if (!cilStav.ceka) { cilStav.ceka = true; setTimeout(function () { cilStav.ceka = false; modulCilPrispevku(); }, 700); }
  }
  function modulAkvarium() {
    $$('article.post').forEach(function (post) {
      try { akvProlinkuj(post); } catch (e) { /* nic */ }
      $$('.html-body a[href]:not([data-hbx-akv]), .body a[href]:not([data-hbx-akv])', post).forEach(function (a) {
        a.setAttribute('data-hbx-akv', '1');
        var i = akvRozpoznej(a.getAttribute('href'));
        if (!i) return;
        a.setAttribute('data-hbx-akv', i.typ);
        if (i.typ !== 'zoom') {
          a.title = 'Klik = otevřít akvárium' + (i.nazev ? ' „' + i.nazev + '“' : '') + ' v plovoucím okně · Ctrl+klik = v nové kartě';
          a.addEventListener('click', function (e) {
            if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
            e.preventDefault();
            otevriAkvarium(i, post);
          });
        }
        var telo = a.closest('.html-body') || a.closest('.body');
        if (!telo || $('.hbx-akv-karta[data-hbx-url="' + CSS.escape(i.url) + '"]', post)) return;
        var dvojce = i.typ !== 'zoom' && $('.hbx-akv-karta[data-hbx-mistnost="' + CSS.escape(i.mistnost) + '"]', post);
        if (dvojce) {                              // stejné akvárium přes jinou službu → druhé tlačítko na téže kartě
          dvojce.setAttribute('data-hbx-url2', i.url);
          dvojce.appendChild(tlacitko('hbx-akv-karta__zaloha', 'nebo přes ' + akvSluzba(i), 'Stejné akvárium přes ' + akvSluzba(i) + ' – když první služba nejde', function () { otevriAkvarium(i, post); }));
          return;
        }
        var k = akvKarta(i, post);
        k.setAttribute('data-hbx-url', i.url);
        telo.appendChild(k);
      });
    });
    var lista = $('.chrome-desktop .board-toolbar') || $('.board-toolbar');
    if (jeKlub() && lista && !$('.hbx-akv-btn', lista)) {
      var b = tlacitko('hbx-cas-btn hbx-akv-btn', '🐟', 'Akvárium – videokonference okounů v tomto klubu (A)', prepniAkvPanel);
      b.setAttribute('aria-expanded', 'false');
      lista.appendChild(b);
    }
    // živé akvárium: pozvánka mladší než 3 hodiny → 🐟 v pruhu pulzuje a ukazuje název
    var tl = $('.hbx-akv-btn');
    if (tl) {
      var zvid = {};
      var zive = akvMistnostiNaStrance().filter(function (i) { if (i.typ === 'zoom' || !i.t || Date.now() - i.t > 3 * 3600e3 || zvid[i.mistnost]) return false; zvid[i.mistnost] = 1; return true; })
        .sort(function (a, b) { return b.t - a.t; });
      var stav = zive.length ? zive.length + '|' + zive[0].url : '';
      if (tl.getAttribute('data-hbx-zive') !== stav) {
        if (stav) {
          tl.setAttribute('data-hbx-zive', stav);
          tl.style.setProperty('--hbx-zive-pocet', '"' + zive.length + '"');
          tl.title = '🐟 Živé akvárium' + (zive[0].nazev ? ' „' + zive[0].nazev + '“' : '') + ' – pozvánka ' + tvarePred(zive[0].t) + (zive.length > 1 ? ' (a další: ' + (zive.length - 1) + ')' : '') + ' · klik = seznam a připojení (A)';
        } else {
          tl.removeAttribute('data-hbx-zive');
          tl.title = 'Akvárium – videokonference okounů v tomto klubu (A)';
        }
      }
    }
  }
  /* --- malý panel z pruhu: běžící místnosti na stránce + založení nové --- */
  var akvPanel = null;
  function zavriAkvPanel() {
    if (!akvPanel) return;
    akvPanel.remove(); akvPanel = null;
    var b = $('.hbx-akv-btn'); if (b) b.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', akvMimo, true);
  }
  function akvMimo(e) { if (akvPanel && !akvPanel.contains(e.target) && !(e.target.closest && e.target.closest('.hbx-akv-btn'))) zavriAkvPanel(); }
  function prepniAkvPanel() {
    if (akvPanel) { zavriAkvPanel(); return; }
    var p = akvPanel = el('div', 'hbx-akv-panel hbx-emo-panel');
    p.setAttribute('role', 'dialog');
    p.appendChild(el('div', 'hbx-emo-panel__titul', '🐟 Akvárium'));
    p.appendChild(el('div', 'hbx-emo-panel__pod', 'Videokonference okounů v kulatém akvárku: uvnitř 4 židle pro mluvčí (jedna zůstává volná), ostatní okouni poslouchají kolem.'));
    var mistnosti = akvMistnostiNaStrance();
    if (mistnosti.length) {
      mistnosti.slice(0, 6).forEach(function (i) {
        var r = el('button', 'hbx-akv-panel__mistnost');
        r.type = 'button';
        r.appendChild(el('b', null, (i.typ !== 'zoom' ? '🐟 ' + (i.nazev ? '„' + i.nazev + '“' : akvHezkyNazev(i.mistnost)) + ' · ' + akvSluzba(i) : '🎥 ' + i.nazev)));
        r.appendChild(el('span', null, (i.kdo || '') + (i.t ? ' · ' + tvarePred(i.t) : '')));
        r.addEventListener('click', function () {
          zavriAkvPanel();
          if (i.typ !== 'zoom') otevriAkvarium(i, i.post); else window.open(i.url, '_blank', 'noopener');
        });
        p.appendChild(r);
      });
    } else p.appendChild(el('div', 'hbx-emo-panel__pod', 'Na této stránce zatím žádné akvárium neběží.'));
    var nz = document.createElement('input');
    nz.className = 'hbx-prit__hledat hbx-akv-panel__nazev';
    nz.placeholder = 'Název seance, např. Páteční debata o kapybarách';
    nz.maxLength = 80;
    nz.setAttribute('aria-label', 'Název seance');
    p.appendChild(el('label', 'hbx-akv-panel__popisek', 'Nová seance'));
    p.appendChild(nz);
    setTimeout(function () { nz.focus(); }, 30);
    var srv = document.createElement('input');
    srv.className = 'hbx-prit__hledat hbx-akv-panel__server';
    srv.value = akvServer();
    srv.setAttribute('aria-label', 'Služba pro nová akvária');
    srv.setAttribute('list', 'hbx-akv-sluzby');
    srv.title = 'Kde akvárium poběží: server Jitsi (meet.jit.si, meet.ffmuc.net…) nebo vdo.ninja (bez účtu, přímé spojení mezi okouny – hodí se do 6–8 lidí). Na meet.jit.si se zakladatel musí přihlásit.';
    var dl = document.createElement('datalist');
    dl.id = 'hbx-akv-sluzby';
    AKV_SERVERY.concat(['vdo.ninja']).forEach(function (s) { var op = document.createElement('option'); op.value = s; dl.appendChild(op); });
    var oba = el('label', 'hbx-akv__volba hbx-akv-panel__oba');
    var obaCb = document.createElement('input'); obaCb.type = 'checkbox'; obaCb.checked = nacti('hbx2-akv-oba', true) !== false;
    oba.appendChild(obaCb); oba.appendChild(document.createTextNode(' přidat záložní cestu (Jitsi + VDO.Ninja)'));
    oba.title = 'Pozvánka dostane dva odkazy na stejné akvárium. Kdo se nedostane přes první službu, klikne na „nebo přes…“. Mísa se židlemi se kreslí v obou; okouni v různých službách se ale navzájem neslyší.';
    var radek = el('div', 'hbx-emo-panel__dole');
    radek.appendChild(dl);
    radek.appendChild(srv);
    nz.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); zal.click(); } });
    var zal;
    radek.appendChild(zal = tlacitko('hbx-emo-panel__akce hbx-akv-panel__zalozit', '＋ Založit akvárium', 'Vytvoří místnost s tímto názvem a vloží klikací pozvánku do nového příspěvku', function () {
      var nazev = nz.value.trim().replace(/\s+/g, ' ');
      if (!nazev) { nz.focus(); nz.classList.add('hbx-akv--chybi'); oznam('Napiš název seance – ostatní podle něj poznají, o čem akvárium je.'); return; }
      var s = srv.value.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '') || 'meet.jit.si';
      uloz('hbx2-akv-server', s);
      var slug = sitSlug() || 'klub';
      var nahoda = Math.random().toString(36).slice(2, 7);
      var mistnost = ('okoun-' + slug).replace(/[^A-Za-z0-9_-]/g, '-').slice(0, 30) + (akvSlugNazvu(nazev) ? '-' + akvSlugNazvu(nazev) : '') + '-' + nahoda;
      var hashJ = '#config.subject=%22' + encodeURIComponent(nazev) + '%22', hashV = '#nazev=' + encodeURIComponent(nazev);
      var vdo = /(^|\.)vdo\.ninja$/.test(s);
      var url = vdo ? 'https://vdo.ninja/?room=' + mistnost + hashV : 'https://' + s + '/' + mistnost + hashJ;
      var url2 = obaCb.checked ? (vdo ? 'https://' + (AKV_SERVERY[1]) + '/' + mistnost + hashJ : 'https://vdo.ninja/?room=' + mistnost + hashV) : '';
      uloz('hbx2-akv-oba', obaCb.checked);
      zavriAkvPanel();
      akvVlozDoPrispevku(akvPozvanka(nazev, url, url2), url);
    }));
    p.appendChild(radek);
    p.appendChild(oba);
    document.body.appendChild(p);
    var b = $('.hbx-akv-btn');
    if (b) {
      umistiUTlacitka(p, b);
      b.setAttribute('aria-expanded', 'true');
    }
    document.addEventListener('pointerdown', akvMimo, true);
  }
  /* Pozvánka ve třech podobách – pro editor HTML (Okoun „Zdroj HTML“),
     pro Markdown a jako prostý text (každý odkaz na vlastním řádku). */
  function akvPozvanka(nazev, url, url2) {
    function h(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
    var sl2 = url2 ? akvSluzba(akvRozpoznej(url2) || { typ: 'vdo' }) : '';
    return {
      html: '<p>🐟 <b>Akvárium „' + h(nazev) + '“</b> – videohovor okounů</p>\n' +
        '<p><a href="' + h(url) + '">▶ Připojit se do akvária</a>' + (url2 ? ' · záložně <a href="' + h(url2) + '">přes ' + h(sl2) + '</a>' : '') + '</p>\n' +
        '<p><i>4 židle pro mluvčí, jedna volná · ostatní poslouchají</i></p>',
      md: '🐟 **Akvárium „' + nazev + '“** – videohovor okounů\n\n[▶ Připojit se do akvária](' + url + ')' + (url2 ? ' · záložně [přes ' + sl2 + '](' + url2 + ')' : '') + '\n\n*4 židle pro mluvčí, jedna volná · ostatní poslouchají*',
      text: '🐟 Akvárium „' + nazev + '“ – videohovor okounů\n\n▶ Připojit se: ' + url + '\n' + (url2 ? 'záložně přes ' + sl2 + ': ' + url2 + '\n' : '') + '\n4 židle pro mluvčí, jedna volná · ostatní poslouchají'
    };
  }
  function akvRezimEditoru(ed) {
    if (!ed.matches('textarea')) return 'bohaty';
    var blok = ed.closest('.hbx-ed-blok') || ed.parentElement && ed.parentElement.parentElement || ed;
    var popis = ((blok && blok.textContent) || '') + ' ' + (ed.getAttribute('aria-label') || '') + ' ' + (ed.getAttribute('placeholder') || '');
    if (/html/i.test(popis)) return 'html';
    if (/markdown|\bmd\b/i.test(popis)) return 'md';
    return 'text';
  }
  function akvVlozPozvanku(ed, poz) {
    var rez = akvRezimEditoru(ed);
    if (rez === 'bohaty') {
      ed.focus();
      if (!document.execCommand('insertHTML', false, poz.html)) document.execCommand('insertText', false, poz.text);
      return;
    }
    vlozText(ed, rez === 'html' ? poz.html : rez === 'md' ? poz.md : poz.text);
  }
  function akvVlozDoPrispevku(poz, url) {
    if (typeof poz === 'string') poz = { html: poz, md: poz, text: poz };
    var text = poz.text;
    try { navigator.clipboard.writeText(text).catch(function () { /* nic */ }); } catch (e) { /* nic */ }
    var ed = editorOkouna();
    if (!ed) { var sp = $('.entry-prispet, .entry-placeholder'); if (sp) sp.click(); }
    var pokus = 0;
    (function cekej() {
      var e2 = editorOkouna();
      if (e2) { akvVlozPozvanku(e2, poz); oznam('Pozvánka do akvária je v příspěvku – odešli ho a připoj se.'); return; }
      if (++pokus < 30) setTimeout(cekej, 150);
      else oznam('Pozvánka je ve schránce (Ctrl+V do příspěvku): ' + url);
    })();
  }

  /* --- okno akvária --- */
  function akvNactiApi(server) {
    if (window.JitsiMeetExternalAPI && akvNactiApi.server === server) return Promise.resolve(window.JitsiMeetExternalAPI);
    return new Promise(function (ok, chyba) {
      var s = document.createElement('script');
      s.src = 'https://' + server + '/external_api.js';
      s.async = true;
      var stop = setTimeout(function () { chyba(new Error('server neodpověděl')); }, 10000);
      s.onload = function () { clearTimeout(stop); akvNactiApi.server = server; window.JitsiMeetExternalAPI ? ok(window.JitsiMeetExternalAPI) : chyba(new Error('API chybí')); };
      s.onerror = function () { clearTimeout(stop); chyba(new Error('prohlížeč nebo Okoun nepustil skript Jitsi')); };
      document.head.appendChild(s);
    });
  }
  function zavriAkvarium() {
    if (!akvOkno) return;
    try { if (akvStav && akvStav.zastavNahled) akvStav.zastavNahled(); } catch (e) { /* nic */ }
    try { if (akvStav && akvStav.api) akvStav.api.dispose(); } catch (e) { /* nic */ }
    var r = akvOkno.getBoundingClientRect();
    uloz('hbx2-akv-okno', { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) });
    akvOkno.remove(); akvOkno = null; akvStav = null;
    uklidOdblokovani();
  }
  function otevriAkvarium(info, post) {
    if (akvOkno) {
      if (akvStav && akvStav.info.url === info.url) { dopredu(akvOkno); return; }
      zavriAkvarium();
    }
    var geo = nacti('hbx2-akv-okno', {}) || {};
    var w = Math.min(geo.w || 1080, window.innerWidth - 24), h = Math.min(geo.h || 640, window.innerHeight - 24);
    var o = akvOkno = el('section', 'hbx-akv hbx-plovouci');
    o.setAttribute('role', 'dialog');
    o.setAttribute('aria-label', 'Akvárium – živá diskuse');
    o.style.width = w + 'px'; o.style.height = h + 'px';
    o.style.left = (geo.x != null ? geo.x : Math.round((window.innerWidth - w) / 2)) + 'px';
    o.style.top = (geo.y != null ? geo.y : Math.max(12, Math.round((window.innerHeight - h) / 2))) + 'px';
    var lista = el('div', 'hbx-okno__lista hbx-akv__lista');
    lista.appendChild(el('span', 'hbx-okno__titul', '🐟 ' + (info.nazev ? '„' + info.nazev + '“' : 'Akvárium · ' + akvHezkyNazev(info.mistnost))));
    lista.appendChild(el('span', 'hbx-akv__server', akvSluzba(info)));
    var venku = el('a', 'hbx-okno__btn hbx-akv__venku', '↗');
    venku.href = info.url; venku.target = '_blank'; venku.rel = 'noopener noreferrer'; venku.title = 'Otevřít hovor v novém okně prohlížeče';
    lista.appendChild(venku);
    lista.appendChild(tlacitko('hbx-okno__btn', '⤢', 'Na celou obrazovku / zpět', function () { o.classList.toggle('hbx-akv--velke'); }));
    lista.appendChild(tlacitko('hbx-okno__btn hbx-sit__x', '×', 'Odejít z akvária a zavřít (Esc)', zavriAkvarium));
    o.appendChild(lista);
    var telo = el('div', 'hbx-akv__telo');
    var scena = el('div', 'hbx-akv__scena');
    var misa = el('div', 'hbx-akv__misa');
    telo.appendChild(scena); telo.appendChild(misa);
    o.appendChild(telo);
    document.body.appendChild(o);
    odblokujPredky(o);
    dopredu(o);
    udelejTahatelne(o, lista, function () {});
    akvStav = { info: info, api: null, ja: null, lide: {}, ruce: {}, zidleOd: {}, mluvi: null, ztlumeny: true, naZidli: false, jmeno: '' };
    akvPredsin(scena, misa);
  }
  function akvPredsin(scena, misa) {
    var info = akvStav.info;
    var f = el('form', 'hbx-akv__predsin');
    f.appendChild(el('span', 'hbx-akv__predsin-akv', '🐟 Akvárium · ' + akvSluzba(info)));
    f.appendChild(el('b', 'hbx-akv__predsin-nazev', info.nazev ? '„' + info.nazev + '“' : akvHezkyNazev(info.mistnost)));
    // náhled kamery a mikrofonu
    var nahled = el('div', 'hbx-akv__nahled');
    var video = document.createElement('video');
    video.muted = true; video.autoplay = true; video.playsInline = true;
    video.className = 'hbx-akv__nahled-video';
    nahled.appendChild(video);
    var tma = el('span', 'hbx-akv__nahled-tma', '📷 kamera vypnutá');
    nahled.appendChild(tma);
    var mer = el('span', 'hbx-akv__mer'); var merB = el('i'); mer.appendChild(merB);
    nahled.appendChild(mer);
    f.appendChild(nahled);
    var proud = null, ac = null, smycka = 0;
    var kamZap = !!nacti('hbx2-akv-kamera', false);
    function zastav() {
      cancelAnimationFrame(smycka);
      if (proud) proud.getTracks().forEach(function (t) { t.stop(); });
      proud = null;
      if (ac) { try { ac.close(); } catch (e) { /* nic */ } ac = null; }
    }
    akvStav.zastavNahled = zastav;
    function zkus() {
      zastav();
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { tma.textContent = 'prohlížeč náhled neumí – v hovoru to půjde'; return; }
      tma.textContent = 'povol prohlížeči kameru a mikrofon…';
      navigator.mediaDevices.getUserMedia({ audio: true, video: kamZap }).then(function (s) {
        proud = s;
        video.srcObject = s;
        nahled.classList.toggle('hbx-akv__nahled--video', kamZap);
        tma.textContent = kamZap ? '' : '📷 kamera vypnutá · mikrofon funguje';
        try {
          ac = new (window.AudioContext || window.webkitAudioContext)();
          var an = ac.createAnalyser(); an.fftSize = 256;
          ac.createMediaStreamSource(s).connect(an);
          var data = new Uint8Array(an.frequencyBinCount);
          (function kresli() {
            an.getByteTimeDomainData(data);
            var m = 0; for (var i = 0; i < data.length; i++) m = Math.max(m, Math.abs(data[i] - 128));
            merB.style.width = Math.min(100, m * 1.6) + '%';
            smycka = requestAnimationFrame(kresli);
          })();
        } catch (e) { /* bez měřáku */ }
      }, function () { tma.textContent = '⚠ kamera / mikrofon nepovoleny – povol je v adresním řádku (ikona zámku)'; });
    }
    var ovl = el('div', 'hbx-akv__nahled-ovl');
    var tKam = tlacitko('hbx-akv__prep', kamZap ? '📷 kamera zapnutá' : '📷 kamera vypnutá', 'Zapnout / vypnout kameru (do hovoru vstoupíš s tímto nastavením)', function () {
      kamZap = !kamZap; tKam.textContent = kamZap ? '📷 kamera zapnutá' : '📷 kamera vypnutá'; tKam.setAttribute('aria-pressed', String(kamZap));
      if (proud) zkus(); else nahled.classList.toggle('hbx-akv__nahled--video', false);
    });
    tKam.setAttribute('aria-pressed', String(kamZap));
    ovl.appendChild(tKam);
    ovl.appendChild(tlacitko('hbx-akv__prep', '🎤 vyzkoušet', 'Zapne náhled kamery a měřák mikrofonu – nic se neodesílá', zkus));
    f.appendChild(ovl);
    // přezdívka: okounská
    var login = okounLogin();
    var jm = document.createElement('input');
    jm.className = 'hbx-prit__hledat';
    jm.placeholder = 'tvoje přezdívka';
    jm.value = login || nacti('hbx2-akv-jmeno', '') || '';
    jm.required = true;
    jm.maxLength = 40;
    jm.setAttribute('aria-label', 'Přezdívka v akváriu');
    var kdo = el('div', 'hbx-akv__kdo');
    if (login) {
      kdo.appendChild(document.createTextNode('Vstoupíš jako '));
      kdo.appendChild(el('b', null, login));
      kdo.appendChild(el('span', null, ' (tvoje okounská přezdívka)'));
      jm.hidden = true;
      var zm = el('button', 'hbx-akv__zmenit', 'změnit');
      zm.type = 'button';
      zm.addEventListener('click', function () { jm.hidden = false; zm.remove(); jm.focus(); jm.select(); });
      kdo.appendChild(zm);
    } else kdo.appendChild(document.createTextNode('Jak se ti v akváriu bude říkat:'));
    f.appendChild(kdo);
    f.appendChild(jm);
    // role
    var role = el('div', 'hbx-akv__role');
    role.setAttribute('role', 'radiogroup');
    var chciMluvit = false;
    function volba(text, pod, hodnota) {
      var b = el('button', 'hbx-akv__role-btn');
      b.type = 'button';
      b.appendChild(el('b', null, text));
      b.appendChild(el('span', null, pod));
      b.setAttribute('role', 'radio');
      b.addEventListener('click', function () {
        chciMluvit = hodnota;
        $$('.hbx-akv__role-btn', role).forEach(function (x) { x.setAttribute('aria-checked', 'false'); });
        b.setAttribute('aria-checked', 'true');
      });
      b.setAttribute('aria-checked', String(hodnota === chciMluvit));
      role.appendChild(b);
    }
    volba('👂 Poslouchat', 'mikrofon vypnutý, plavu kolem', false);
    volba('🎙 Mluvit', 'sednu si na volnou židli (1 ze 4 oken)', true);
    f.appendChild(role);
    var go = el('button', 'hbx-akv-karta__pripojit hbx-akv__vstup', '▶ Vstoupit do akvária');
    go.type = 'submit';
    f.appendChild(go);
    f.appendChild(el('p', 'hbx-akv__pravidla', '4 okna = 4 židle pro mluvčí, jedna zůstává volná. Kdo chce mluvit, sedne si; když je plno, zvedne ruku ✋.'));
    if (info.typ === 'vdo') f.appendChild(el('p', 'hbx-akv__pozor', 'VDO.Ninja: bez účtu, obraz jde přímo mezi okouny – dobré do 6–8 lidí.'));
    if (info.server === 'meet.jit.si') f.appendChild(el('p', 'hbx-akv__pozor', 'meet.jit.si: kdo místnost otevře první, se musí přihlásit (Google, GitHub…). Pro dlouhé diskuse zvol při zakládání jiný server.'));
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var j = jm.value.trim().slice(0, 40);
      if (!j) { jm.hidden = false; jm.focus(); return; }
      if (j !== login) uloz('hbx2-akv-jmeno', j);
      uloz('hbx2-akv-kamera', kamZap);
      zastav();
      akvStav.jmeno = j;
      akvStav.chciMluvit = chciMluvit;
      scena.textContent = '';
      scena.appendChild(el('div', 'hbx-akv__nacitam', 'Připojuji k ' + akvSluzba(info) + '…'));
      if (info.typ === 'vdo') akvSpustVdo(scena, misa, kamZap); else if (akvJenOkno(info)) akvSpustOkno(scena, misa, kamZap); else akvSpust(scena, misa, kamZap);
    });
    scena.appendChild(f);
    go.focus();
    akvKresliMisu(misa);
  }
  /* Hovor v samostatném okně prohlížeče (meet.jit.si): v Okounu zůstane
     menší plovoucí okno s mísou – kulaté akvárko, 4 židle, ty sám, časomíra
     a tlačítka. Kdo další je v hovoru, skript z cizího okna nevidí (mísa to
     poctivě říká); židli si bereš a pouštíš sám, mikrofon v okně hovoru. */
  function akvSpustOkno(scena, misa, kamera) {
    var st = akvStav, info = st.info;
    var hash = '#config.startWithAudioMuted=true&config.startWithVideoMuted=' + (!kamera) +
      '&config.prejoinConfig.enabled=false&config.disableDeepLinking=true' +
      '&userInfo.displayName=%22' + encodeURIComponent((st.chciMluvit ? AKV_MIC : '') + st.jmeno) + '%22' +
      (info.nazev ? '&config.subject=%22' + encodeURIComponent(info.nazev) + '%22' : '');
    var adresa = info.url.replace(/#.*$/, '') + hash;
    var w = Math.min(1180, screen.availWidth - 480), h = Math.min(820, screen.availHeight - 80);
    var okno = null;
    function otevri() {
      okno = window.open(adresa, 'okoun-akv-' + info.mistnost, 'popup=yes,width=' + w + ',height=' + h + ',left=' + Math.max(0, screen.availWidth - w - 20) + ',top=40');
      if (!okno) oznam('Prohlížeč zablokoval nové okno – povol vyskakovací okna pro ' + location.host + ', nebo klikni na „↗ Otevřít hovor“.');
      return okno;
    }
    otevri();
    st.venku = true;
    st.oknoHovoru = function () { return okno; };
    akvOkno.classList.add('hbx-akv--venku');
    st.lide = {}; st.ja = 'ja';
    st.lide.ja = { id: 'ja', n: st.jmeno, zidle: !!st.chciMluvit };
    st.naZidli = !!st.chciMluvit;
    if (st.naZidli) st.zidleOd.ja = Date.now();
    st.api = {                                   // místní náhrada API: židle a ruka jen v míse
      executeCommand: function (c, v) {
        if (c === 'displayName') { st.lide.ja.zidle = String(v || '').indexOf(AKV_MIC) === 0; if (st.lide.ja.zidle) st.zidleOd.ja = Date.now(); else delete st.zidleOd.ja; }
        if (c === 'toggleRaiseHand') { if (st.ruce.ja) delete st.ruce.ja; else st.ruce.ja = Date.now(); }
        if (c === 'toggleAudio') { st.ztlumeny = !st.ztlumeny; if (!st.ztlumeny) oznam('Mikrofon zapni v okně hovoru (tlačítko 🎤 dole).'); }
        akvKresliMisu(misa);
      },
      dispose: function () { try { if (okno && !okno.closed) okno.close(); } catch (e) { /* nic */ } }
    };
    scena.textContent = '';
    var k = el('div', 'hbx-akv__venku-karta');
    k.appendChild(el('div', 'hbx-akv__venku-ikona', '🪟'));
    k.appendChild(el('b', null, 'Hovor běží v samostatném okně'));
    k.appendChild(el('p', null, 'meet.jit.si nedovolí vložit hovor do jiné stránky na déle než 5 minut, proto má vlastní okno. Tady zůstává mísa: kdo sedí na židli, mluví. Ostatní okouny z cizího okna skript nevidí – v míse jsi jen ty.'));
    var cas = el('div', 'hbx-akv__venku-cas', '0:00');
    k.appendChild(cas);
    var dole = el('div', 'hbx-akv__venku-dole');
    dole.appendChild(tlacitko('hbx-akv-karta__pripojit', '↗ Přepnout do hovoru', 'Ukázat okno s hovorem', function () {
      if (!okno || okno.closed) otevri(); else try { okno.focus(); } catch (e) { otevri(); }
    }));
    dole.appendChild(tlacitko('hbx-akv__venku-konec', 'Odejít', 'Zavřít okno hovoru i mísu', zavriAkvarium));
    k.appendChild(dole);
    scena.appendChild(k);
    var start = Date.now();
    var tik = setInterval(function () {
      if (akvStav !== st) { clearInterval(tik); return; }
      var sec = Math.floor((Date.now() - start) / 1000);
      cas.textContent = Math.floor(sec / 60) + ':' + ('0' + (sec % 60)).slice(-2);
      if (okno && okno.closed && !st.zavrenoHlaseno) { st.zavrenoHlaseno = true; cas.textContent += ' · okno hovoru je zavřené'; }
    }, 1000);
    akvKresliMisu(misa);
  }
  function akvSpust(scena, misa, kamera) {
    var st = akvStav, info = st.info;
    akvNactiApi(info.server).then(function (Api) {
      if (akvStav !== st) return;
      scena.textContent = '';
      var api = st.api = new Api(info.server, {
        roomName: info.mistnost,
        parentNode: scena,
        width: '100%',
        height: '100%',
        userInfo: { displayName: st.jmeno },
        configOverwrite: {
          startWithAudioMuted: true,
          startWithVideoMuted: !kamera,
          prejoinPageEnabled: false,
          prejoinConfig: { enabled: false },
          disableDeepLinking: true,
          startAudioOnly: false,
          toolbarButtons: ['microphone', 'camera', 'raisehand', 'tileview', 'chat', 'settings', 'hangup'],
          tileView: { numberOfVisibleTiles: 4 },
          subject: info.nazev || undefined,
          hideConferenceSubject: !info.nazev
        },
        interfaceConfigOverwrite: { SHOW_JITSI_WATERMARK: false, SHOW_PROMOTIONAL_CLOSE_PAGE: false }
      });
      function jmenoBez(n) { return String(n || '').replace(AKV_MIC, '').trim(); }
      function nastav(id, jm) {
        var o = st.lide[id] || (st.lide[id] = { id: id });
        o.zidle = String(jm || '').indexOf(AKV_MIC) === 0;
        o.n = jmenoBez(jm) || o.n || '?';
        if (o.zidle && !st.zidleOd[id]) st.zidleOd[id] = Date.now();
        if (!o.zidle) delete st.zidleOd[id];
      }
      api.addListener('videoConferenceJoined', function (e) {
        st.ja = e.id;
        try { api.executeCommand('setTileView', true); } catch (err) { /* nic */ }
        if (info.nazev) try { api.executeCommand('subject', info.nazev); } catch (err) { /* nic */ }
        if (st.chciMluvit) setTimeout(akvSednout, 800);
        nastav(e.id, e.displayName || st.jmeno);
        try {
          api.getRoomsInfo().then(function (r) {
            (r && r.rooms || []).forEach(function (room) { (room.participants || []).forEach(function (p) { if (p.id !== st.ja) nastav(p.id, p.displayName); }); });
            akvKresliMisu(misa);
          }).catch(function () {});
        } catch (err) { /* starší server */ }
        akvKresliMisu(misa);
      });
      api.addListener('participantJoined', function (e) { nastav(e.id, e.displayName); akvKresliMisu(misa); });
      api.addListener('participantLeft', function (e) { delete st.lide[e.id]; delete st.ruce[e.id]; delete st.zidleOd[e.id]; akvKresliMisu(misa); });
      api.addListener('displayNameChange', function (e) { nastav(e.id, e.displayname || e.displayName); akvHlidejPlno(); akvKresliMisu(misa); });
      api.addListener('dominantSpeakerChanged', function (e) { st.mluvi = e.id; akvKresliMisu(misa); });
      api.addListener('raiseHandUpdated', function (e) { if (e.handRaised) st.ruce[e.id] = e.handRaised; else delete st.ruce[e.id]; akvKresliMisu(misa); });
      api.addListener('audioMuteStatusChanged', function (e) {
        st.ztlumeny = e.muted;
        if (!e.muted && !st.naZidli) {               // pravidlo akvária: mluví jen židle
          api.executeCommand('toggleAudio');
          oznam('V akváriu mluví jen ti na židlích. Sedni si na volnou židli, nebo zvedni ruku ✋.');
        }
        akvKresliMisu(misa);
      });
      api.addListener('videoConferenceLeft', function () { zavriAkvarium(); });
      api.addListener('readyToClose', function () { zavriAkvarium(); });
    }).catch(function (err) {
      if (akvStav !== st) return;
      scena.textContent = '';
      var x = el('div', 'hbx-akv__chyba');
      x.appendChild(el('b', null, 'Hovor se do Okouna vložit nepodařilo'));
      x.appendChild(el('p', null, String(err && err.message || err) + '. Akvárium jde otevřít v samostatném okně – mísu se židlemi tam ale skript neuvidí, pravidla se drží dohodou.'));
      var a = el('a', 'hbx-akv-karta__pripojit', 'Otevřít v novém okně ↗');
      a.href = info.url + '#config.startWithAudioMuted=true&userInfo.displayName=%22' + encodeURIComponent(st.jmeno) + '%22';
      a.target = '_blank'; a.rel = 'noopener noreferrer';
      x.appendChild(a);
      scena.appendChild(x);
    });
  }
  /* VDO.Ninja přes IFRAME API (postMessage). Přezdívka jde do &label,
     mikrofon startuje vypnutý (&mute). Stav mísy (kdo sedí, kdo zvedl ruku)
     si skripty posílají datovým kanálem VDO.Ninja (sendData → dataReceived),
     takže mísa vypadá u všech stejně jako u Jitsi. Pro zbytek skriptu se
     tváří jako Jitsi API (executeCommand, dispose). */
  function akvSpustVdo(scena, misa, kamera) {
    var st = akvStav, info = st.info;
    var puvod = 'https://' + info.server;
    var src = puvod + '/?room=' + encodeURIComponent(info.mistnost) + '&label=' + encodeURIComponent(st.jmeno) + '&grid' +
      '&mute&webcam&autostart&cleanoutput' + (kamera ? '' : '&videomute');
    scena.textContent = '';
    var fr = document.createElement('iframe');
    fr.className = 'hbx-akv__iframe';
    fr.allow = 'camera; microphone; fullscreen; display-capture; autoplay';
    fr.src = src;
    fr.title = 'Akvárium přes VDO.Ninja';
    scena.appendChild(fr);
    st.ja = 'ja';
    st.lide.ja = { id: 'ja', n: st.jmeno, zidle: false, zivy: Date.now() };
    function posli(o) { try { fr.contentWindow.postMessage(o, puvod); } catch (e) { /* nic */ } }
    function vysli() {
      posli({ sendData: { hbxAkv: { n: st.jmeno, zidle: st.naZidli, ruka: st.ruce.ja || 0 } } });
    }
    function prijem(e) {
      if (e.source !== fr.contentWindow || e.origin !== puvod || !e.data || typeof e.data !== 'object') return;
      var d = e.data, id = d.UUID ? 'v-' + d.UUID : '';
      if (d.dataReceived && d.dataReceived.hbxAkv && id) {
        var x = d.dataReceived.hbxAkv;
        var o = st.lide[id] || (st.lide[id] = { id: id });
        o.n = String(x.n || o.n || 'okoun').slice(0, 40);
        o.zivy = Date.now();
        if (x.zidle && !o.zidle) st.zidleOd[id] = Date.now();
        if (!x.zidle) delete st.zidleOd[id];
        o.zidle = !!x.zidle;
        if (x.ruka) st.ruce[id] = st.ruce[id] || x.ruka; else delete st.ruce[id];
        akvHlidejPlno();
        akvKresliMisu(misa);
      } else if (d.action && id) {
        var pryc = (d.action === 'view-connection' || d.action === 'push-connection') && d.value === false;
        if (pryc) { delete st.lide[id]; delete st.ruce[id]; delete st.zidleOd[id]; akvKresliMisu(misa); }
        else if (/connect/.test(d.action)) {
          if (!st.lide[id]) st.lide[id] = { id: id, n: 'okoun', zidle: false, zivy: Date.now() };
          vysli();                                  // nováček se hned dozví, kdo kde sedí
          akvKresliMisu(misa);
        }
      }
    }
    window.addEventListener('message', prijem);
    var tep = setInterval(function () {
      if (akvStav !== st) { clearInterval(tep); return; }
      vysli();
      var ted = Date.now(), zmena = false;
      Object.keys(st.lide).forEach(function (k) {
        if (k !== 'ja' && ted - (st.lide[k].zivy || 0) > 70000) { delete st.lide[k]; delete st.ruce[k]; delete st.zidleOd[k]; zmena = true; }
      });
      if (zmena) akvKresliMisu(misa);
    }, 20000);
    st.api = {
      executeCommand: function (cmd, arg) {
        if (cmd === 'toggleAudio') { st.ztlumeny = !st.ztlumeny; posli({ mic: !st.ztlumeny }); }
        else if (cmd === 'displayName') {
          var na = String(arg || '').indexOf(AKV_MIC) === 0;
          st.lide.ja.zidle = na;
          if (na) st.zidleOd.ja = st.zidleOd.ja || Date.now(); else delete st.zidleOd.ja;
        } else if (cmd === 'toggleRaiseHand') { if (st.ruce.ja) delete st.ruce.ja; else st.ruce.ja = Date.now(); }
        vysli();
        akvHlidejPlno();
        akvKresliMisu(misa);
      },
      dispose: function () { clearInterval(tep); window.removeEventListener('message', prijem); fr.remove(); }
    };
    fr.addEventListener('load', function () { setTimeout(vysli, 1500); if (st.chciMluvit) setTimeout(akvSednout, 2500); });
    akvKresliMisu(misa);
  }
  function akvSeznam() {
    var st = akvStav, vse = Object.keys(st.lide).map(function (k) { return st.lide[k]; });
    var zidle = vse.filter(function (o) { return o.zidle; }).sort(function (a, b) { return (st.zidleOd[a.id] || 0) - (st.zidleOd[b.id] || 0); });
    var kolem = vse.filter(function (o) { return !o.zidle; }).sort(function (a, b) { return (st.ruce[a.id] || 9e15) - (st.ruce[b.id] || 9e15) || a.n.localeCompare(b.n); });
    return { zidle: zidle, kolem: kolem };
  }
  function akvSednout() {
    var st = akvStav;
    if (!st || !st.api) return;
    var s = akvSeznam();
    if (s.zidle.length >= AKV_ZIDLE) {
      if (!st.ruce[st.ja]) st.api.executeCommand('toggleRaiseHand');
      oznam('Všechny 4 židle jsou obsazené – zvedl(a) jsi ruku ✋, počkej, až se židle uvolní.');
      return;
    }
    st.naZidli = true;
    if (st.ruce[st.ja]) st.api.executeCommand('toggleRaiseHand');
    st.api.executeCommand('displayName', AKV_MIC + st.jmeno);
    if (st.ztlumeny) st.api.executeCommand('toggleAudio');
    if (s.zidle.length + 1 >= AKV_ZIDLE) oznam('Sedl(a) jsi na poslední volnou židli – teď by měl jeden z mluvčích uvolnit místo.');
  }
  function akvVstat() {
    var st = akvStav;
    if (!st || !st.api) return;
    st.naZidli = false;
    st.api.executeCommand('displayName', st.jmeno);
    if (!st.ztlumeny) st.api.executeCommand('toggleAudio');
  }
  function akvHlidejPlno() {
    var st = akvStav;
    if (!st || !st.naZidli) return;
    var s = akvSeznam();
    // plná mísa: nejdéle sedící dostane jemné upozornění (jen jednou za obsazení)
    if (s.zidle.length >= AKV_ZIDLE && s.zidle[0] && s.zidle[0].id === st.ja && st.upozornen !== s.zidle.length + ':' + s.zidle[s.zidle.length - 1].id) {
      st.upozornen = s.zidle.length + ':' + s.zidle[s.zidle.length - 1].id;
      oznam('Židle v akvárku jsou plné a sedíš nejdéle – uvolni prosím židli (tlačítko „Vstát“).');
    }
  }
  function akvKresliMisu(misa) {
    var st = akvStav;
    if (!st) return;
    misa.textContent = '';
    var s = st.api ? akvSeznam() : { zidle: [], kolem: [] };
    // Kulaté akvárko: sklo vydouvá obraz – uprostřed jsou okouni větší,
    // u stěny menší a smáčknutí do stran (rybí oko). Každý okoun je tvář
    // s ocáskem, plave dokola; na židlích uvnitř mluví, kolem poslouchají.
    var W = 300, H = 300, cx = 150, cy = 156, R = 138;
    var svg = svgEl('svg', { 'class': 'hbx-akv__svg', viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Akvárium: ' + s.zidle.length + ' okounů na židlích, ' + s.kolem.length + ' okounů poslouchá' }, misa);
    var defs = svgEl('defs', null, svg);
    var gv = svgEl('radialGradient', { id: 'hbx-akv-voda', cx: '50%', cy: '42%', r: '62%' }, defs);
    svgEl('stop', { offset: '0', 'stop-color': 'hsl(195 70% 72%)', 'stop-opacity': '.30' }, gv);
    svgEl('stop', { offset: '.75', 'stop-color': 'hsl(200 65% 45%)', 'stop-opacity': '.30' }, gv);
    svgEl('stop', { offset: '1', 'stop-color': 'hsl(205 70% 30%)', 'stop-opacity': '.55' }, gv);
    var gk = svgEl('radialGradient', { id: 'hbx-akv-koule', cx: '35%', cy: '30%', r: '75%' }, defs);
    svgEl('stop', { offset: '0', 'stop-color': '#fff', 'stop-opacity': '.55' }, gk);
    svgEl('stop', { offset: '.45', 'stop-color': '#fff', 'stop-opacity': '0' }, gk);
    svgEl('stop', { offset: '1', 'stop-color': '#000', 'stop-opacity': '.35' }, gk);
    var clip = svgEl('clipPath', { id: 'hbx-akv-sklo' }, defs);
    svgEl('circle', { cx: cx, cy: cy, r: R }, clip);
    // hrdlo a stín pod akvárkem
    svgEl('ellipse', { cx: cx, cy: cy + R + 2, rx: R * .55, ry: 6, 'class': 'hbx-akv__stin' }, svg);
    var uvnitr = svgEl('g', { 'clip-path': 'url(#hbx-akv-sklo)' }, svg);
    svgEl('circle', { cx: cx, cy: cy, r: R, fill: 'url(#hbx-akv-voda)' }, uvnitr);
    // hladina s vlnkou nahoře (nad ní vzduch)
    var hy = cy - R * .80;
    svgEl('path', { d: 'M0,0 H' + W + ' V' + hy + ' Q' + (W * .75) + ',' + (hy - 7) + ' ' + (W / 2) + ',' + hy + ' T0,' + hy + ' Z', 'class': 'hbx-akv__vzduch' }, uvnitr);
    svgEl('path', { d: 'M0,' + hy + ' Q' + (W * .25) + ',' + (hy + 7) + ' ' + (W / 2) + ',' + hy + ' T' + W + ',' + hy, 'class': 'hbx-akv__hladina' }, uvnitr);
    // písek a rostlinka
    svgEl('ellipse', { cx: cx, cy: cy + R * .98, rx: R * .95, ry: R * .22, 'class': 'hbx-akv__pisek' }, uvnitr);
    svgEl('path', { d: 'M' + (cx - 92) + ',' + (cy + 118) + ' q-10,-30 4,-52 q-14,22 -4,-46', 'class': 'hbx-akv__rasa' }, uvnitr);
    svgEl('path', { d: 'M' + (cx + 96) + ',' + (cy + 116) + ' q12,-26 -2,-44 q12,18 4,-38', 'class': 'hbx-akv__rasa' }, uvnitr);
    // bublinky
    [[cx - 60, 0], [cx + 40, 1.3], [cx + 75, 2.4], [cx - 20, 3.1]].forEach(function (bb, i) {
      var c = svgEl('circle', { cx: bb[0], cy: cy + R * .7, r: 2.2 + (i % 2), 'class': 'hbx-akv__bublina' }, uvnitr);
      c.style.animationDelay = bb[1] + 's';
    });
    svgEl('circle', { cx: cx, cy: cy, r: 74, 'class': 'hbx-akv__kruh' }, uvnitr);

    function oko(x, y) {                       // rybí oko: střed zvětšit, okraj smáčknout
      var dx = x - cx, dy = y - cy, d = Math.sqrt(dx * dx + dy * dy), k = Math.min(.98, d / R);
      var d2 = R * Math.sin(k * Math.PI / 2) * .96;
      var u = Math.atan2(dy, dx);
      return { x: cx + Math.cos(u) * d2, y: cy + Math.sin(u) * d2, s: 1.28 - .5 * k * k, q: 1 - .42 * k * k, u: u };
    }
    function okoun(o, x, y, r, trida, smer) {
      var f = oko(x, y), deg = f.u * 180 / Math.PI;
      var g = svgEl('g', { 'class': 'hbx-akv__osoba ' + trida + (o && st.mluvi === o.id ? ' hbx-akv--mluvi' : '') + (o && o.id === st.ja ? ' hbx-akv--ja' : ''),
        transform: 'translate(' + f.x.toFixed(1) + ',' + f.y.toFixed(1) + ') rotate(' + deg.toFixed(1) + ') scale(' + f.q.toFixed(3) + ',1) rotate(' + (-deg).toFixed(1) + ') scale(' + f.s.toFixed(3) + ')' }, uvnitr);
      if (o) g.style.setProperty('--hbx-tvar-h', tvareOdstin(o.n));
      if (o) {                                    // ocásek a ploutvička – okoun plave dokola
        var t = svgEl('g', { transform: 'rotate(' + ((f.u + (smer || 1) * Math.PI / 2) * 180 / Math.PI + 180).toFixed(1) + ')' }, g);
        svgEl('path', { d: 'M' + (r * .7) + ',0 L' + (r * 1.75) + ',' + (-r * .72) + ' Q' + (r * 1.5) + ',0 ' + (r * 1.75) + ',' + (r * .72) + ' Z', 'class': 'hbx-akv__ocas' }, t);
        svgEl('path', { d: 'M' + (-r * .3) + ',' + (-r * .9) + ' L' + (r * .1) + ',' + (-r * 1.45) + ' L' + (r * .5) + ',' + (-r * .82) + ' Z', 'class': 'hbx-akv__ploutev' }, t);
      }
      svgEl('circle', { cx: 0, cy: 0, r: r, 'class': 'hbx-akv__hlava' }, g);
      if (o) {                                    // pruhy okouna
        svgEl('path', { d: 'M' + (-r * .35) + ',' + (-r * .93) + ' v' + (r * 1.86) + ' M' + (r * .2) + ',' + (-r * .98) + ' v' + (r * 1.96), 'class': 'hbx-akv__pruhy' }, g);
      }
      var pis = svgEl('text', { x: 0, y: r * .38, 'text-anchor': 'middle', 'class': 'hbx-akv__pismeno', 'font-size': r * 1.05 }, g);
      pis.textContent = o ? (o.n.replace(/[^0-9A-Za-zÀ-ž]/g, '').charAt(0) || '?').toUpperCase() : '+';
      svgEl('circle', { cx: 0, cy: 0, r: r, fill: 'url(#hbx-akv-koule)', 'class': 'hbx-akv__lesk' }, g);
      if (o && r >= 14) { var j = svgEl('text', { x: 0, y: r + 11, 'text-anchor': 'middle', 'class': 'hbx-akv__jmeno' }, g); j.textContent = o.n.length > 12 ? o.n.slice(0, 11) + '…' : o.n; }
      if (o && st.ruce[o.id]) { var h = svgEl('text', { x: r * .7, y: -r * .6, 'class': 'hbx-akv__ruka' }, g); h.textContent = '✋'; }
      var tit = svgEl('title', null, g);
      tit.textContent = o ? 'okoun ' + o.n + (trida.indexOf('zidle') >= 0 ? ' · na židli, mluví' : st.ruce[o.id] ? ' · chce mluvit' : ' · poslouchá') : 'Volná židle – klikni a sedni si';
      return g;
    }
    for (var i = 0; i < AKV_ZIDLE; i++) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / AKV_ZIDLE;
      var x = cx + Math.cos(a) * 46, y = cy + Math.sin(a) * 46;
      var o = s.zidle[i];
      var g = okoun(o, x, y, 16, o ? 'hbx-akv__zidle' : 'hbx-akv__zidle hbx-akv__zidle--volna', 1);
      if (!o && st.api && !st.naZidli) { g.style.cursor = 'pointer'; g.addEventListener('click', akvSednout); }
    }
    var n = s.kolem.length;
    var r2 = n > 40 ? 6 : n > 20 ? 8 : 11;
    s.kolem.forEach(function (p, j) {
      var a2 = -Math.PI / 2 + (j + .5) * 2 * Math.PI / Math.max(n, 1);
      var rr = n > 28 && j % 2 ? 122 : 104;
      okoun(p, cx + Math.cos(a2) * rr, cy + Math.sin(a2) * rr, r2, 'hbx-akv__posluchac', -1);
    });
    // sklo: odlesk a okraj (navrchu, přes okouny)
    svgEl('path', { d: 'M' + (cx - R * .78) + ',' + (cy - R * .25) + ' A' + R * .82 + ',' + R * .82 + ' 0 0 1 ' + (cx - R * .1) + ',' + (cy - R * .8), 'class': 'hbx-akv__odlesk' }, svg);
    svgEl('path', { d: 'M' + (cx + R * .62) + ',' + (cy + R * .5) + ' A' + R * .8 + ',' + R * .8 + ' 0 0 1 ' + (cx + R * .3) + ',' + (cy + R * .72), 'class': 'hbx-akv__odlesk hbx-akv__odlesk--maly' }, svg);
    svgEl('circle', { cx: cx, cy: cy, r: R, 'class': 'hbx-akv__sklo' }, svg);
    svgEl('ellipse', { cx: cx, cy: cy - R * .9, rx: R * .42, ry: 7, 'class': 'hbx-akv__hrdlo' }, svg);
    var ovl = el('div', 'hbx-akv__ovladani');
    if (!st.api) ovl.appendChild(el('span', 'hbx-akv__info', 'Okouni se objeví po vstupu do akvária.'));
    else if (st.naZidli) ovl.appendChild(tlacitko('hbx-akv-karta__pripojit hbx-akv__vstat', 'Vstát ze židle', 'Uvolnit židli a dál poslouchat', akvVstat));
    else {
      var plno = s.zidle.length >= AKV_ZIDLE;
      ovl.appendChild(tlacitko('hbx-akv-karta__pripojit', plno ? '✋ Chci mluvit' : 'Sednout na volnou židli', plno ? 'Všechny židle jsou obsazené – zvedni ruku' : 'Zapne mikrofon a posadí tě do mísy', akvSednout));
    }
    ovl.appendChild(el('span', 'hbx-akv__info', s.zidle.length + ' / ' + AKV_ZIDLE + ' židlí · ' + n + (n === 1 ? ' okoun poslouchá' : n > 1 && n < 5 ? ' okouni poslouchají' : ' okounů poslouchá') + (Object.keys(st.ruce).length ? ' · ✋ ' + Object.keys(st.ruce).length : '')));
    misa.appendChild(ovl);
  }


  /* ======================================================================
     MODUL: LEVÝ PANEL – JASNÁ HIERARCHIE (1.48)
     Tři sloupce, každý jednu roli:
       1. KAM jdu   – úzký panel: Aktivní, Nové, Témata, Přítomní, Novinky;
                      MOJE: ★ Moje kluby (otevře seznam vedle), ✍ Moje
                      příspěvky, ✉ Vzkazník; pod tím STRANA (stránkování).
       2. CO dělám  – pruh nástrojů: KLUB / ČTENÍ / DOPLŇKY.
       3. Moje kluby – seznam od Okouna, bez zdvojených odkazů nahoře.
     Okounovy záložky na titulce a odkazy nahoře v seznamu klubů skrývá
     CSS, jen když tu navigace je (html.hbx-ma-nav). Bez skriptu zůstává
     původní menu Okouna, takže o nic nepřijdeš.
     ====================================================================== */
  var navMq = window.matchMedia('(min-width: 1200px) and (hover: hover) and (pointer: fine)');
  var NAV_KAM = [
    ['/', '🏠', 'Aktivní kluby'],
    ['/new-boards', '🌱', 'Nové kluby'],
    ['/topics', '🗂', 'Témata'],
    ['/active-users', '👁', 'Přítomní – Magické oko'],
    ['/novinky', '📣', 'Novinky']
  ];
  function navTady(cesta) {
    var p = location.pathname.replace(/\/+$/, '') || '/';
    return cesta === '/' ? p === '/' : (p === cesta || p.indexOf(cesta + '/') === 0);
  }
  function navPrvek(tag, cesta, znak, popis) {
    var x = el(tag, 'hbx-nav__btn');
    if (tag === 'a') { x.href = cesta; x.setAttribute('data-hbx-nav', cesta); }
    else x.type = 'button';
    x.setAttribute('aria-label', popis);
    x.appendChild(el('span', 'hbx-nav__ikona', znak));
    x.appendChild(el('span', 'hbx-nav__popis', popis));
    return x;
  }
  function navSeznamOtevreny() {
    var t = $('.🐟-header .drawer-toggle');
    if (t && /zavřít|close/i.test(t.getAttribute('aria-label') || '')) return true;
    var d = $('.🐟-docked-nav');
    return !!(d && d.getClientRects().length && d.getBoundingClientRect().width > 40);
  }
  function modulNavigace() {
    var akce = $('.🐟-header .actions');
    var nav = $('.hbx-nav');
    if (!navMq.matches || !akce || html.getAttribute('data-ui-mode') !== 'standard') {
      if (nav) nav.remove();
      if (html.classList.contains('hbx-ma-nav')) html.classList.remove('hbx-ma-nav');
      return;
    }
    if (!nav || nav.parentNode !== akce) {
      if (nav) nav.remove();
      nav = el('nav', 'hbx-nav');
      nav.setAttribute('aria-label', 'Kam jít a moje');
      nav.appendChild(el('span', 'hbx-nav__skupina', 'Kam'));
      NAV_KAM.forEach(function (k) { nav.appendChild(navPrvek('a', k[0], k[1], k[2])); });
      nav.appendChild(el('span', 'hbx-nav__skupina hbx-nav__moje', 'Moje'));
      var kluby = navPrvek('button', '', '', 'Moje kluby – seznam vedle (otevřít / zavřít)');
      $('.hbx-nav__ikona', kluby).appendChild(ikonaSeznam());
      kluby.classList.add('hbx-nav__kluby', 'hbx-nav__moje');
      kluby.addEventListener('click', function (e) {
        e.preventDefault();
        var t = $('.🐟-header .drawer-toggle') || $('.drawer-toggle');
        if (t) t.click(); else location.href = '/fav';
        setTimeout(modulNavigace, 350);
      });
      nav.appendChild(kluby);
      var mp = navPrvek('a', '/my/posts', '✍', 'Moje příspěvky');
      mp.classList.add('hbx-nav__moje');
      nav.appendChild(mp);
      akce.appendChild(nav);   // na konec – Svelte se mezi své prvky nemíchá; pořadí řeší CSS (order)
    }
    if (!html.classList.contains('hbx-ma-nav')) html.classList.add('hbx-ma-nav');
    // MOJE jen přihlášenému (nepřihlášený má dole Přihlásit / Registrovat)
    var prihlasen = !!$('.🐟-header .avatar-button');
    $$('.hbx-nav__moje', nav).forEach(function (x) { if (x.hidden === prihlasen) x.hidden = !prihlasen; });
    $$('a[data-hbx-nav]', nav).forEach(function (a) {
      var tady = navTady(a.getAttribute('data-hbx-nav'));
      a.classList.toggle('hbx-nav__btn--tady', tady);
      if (tady) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    // počet přítomných (Okoun ho má v seznamu klubů nebo v záložce)
    var zdroj = $('.drawer-nav a[href$="/active-users"] .count') || $('.🐟-tab[href$="/active-users"] .count');
    var pocet = zdroj ? (zdroj.textContent.match(/\d+/) || [''])[0] : '';
    var prit = $('a[data-hbx-nav="/active-users"]', nav);
    var odznak = $('.hbx-nav__pocet', prit);
    if (pocet) { if (!odznak) { odznak = el('b', 'hbx-nav__pocet'); prit.appendChild(odznak); } if (odznak.textContent !== pocet) odznak.textContent = pocet; }
    else if (odznak) odznak.remove();
    var kl = $('.hbx-nav__kluby', nav);
    var otev = navSeznamOtevreny();
    if (kl && kl.getAttribute('aria-pressed') !== String(otev)) kl.setAttribute('aria-pressed', String(otev));
    navSkupinyPruhu();
    requestAnimationFrame(navStrankovac);
  }
  /* STRANA (stránkování) začíná pod posledním tlačítkem panelu – drží se
     pevného místa, jen se posune podle toho, kolik tlačítek panel má. */
  function navStrankovac() {
    var h = $('.🐟-header');
    if (!h || !html.classList.contains('hbx-ma-nav')) return;
    var r0 = h.getBoundingClientRect();
    var dno = 0;
    $$('a, button', h).forEach(function (x) {
      if (x.closest('.desktop-right, .hbx-nav__popis')) return;
      var r = x.getBoundingClientRect();
      if (!r.height || !r.width || r.top < r0.top - 1 || r.bottom > r0.bottom) return;
      if (r.bottom > dno) dno = r.bottom;
    });
    if (!dno) return;
    var o = Math.round(dno - r0.top + 14) + 'px';
    if (html.style.getPropertyValue('--hbx-pager-o') !== o) html.style.setProperty('--hbx-pager-o', o);
  }
  /* Pruh nástrojů: malé nadpisy skupin. Pořadí tlačítek drží CSS (order),
     doplňky si pořadí 50–56 dávají samy. */
  var NAV_SKUPINY = [['klub', 'Klub', -1], ['cteni', 'Čtení', 10], ['doplnky', 'Doplňky', 49]];
  function navSkupinyPruhu() {
    var tb = $('.chrome-desktop .board-toolbar') || $('.board-toolbar');
    var stary = html.getAttribute('data-ui-mode') === 'legacy' || html.classList.contains('hbx-bez-has');
    [tb, document.getElementById('hbx-dok-doplnku')].forEach(function (lista, i) {
      if (!lista) return;
      NAV_SKUPINY.forEach(function (sk) {
        var m = $(':scope > .hbx-skupina--' + sk[0], lista);
        var chci = !stary && (i === 0 || sk[0] === 'doplnky');
        if (chci && sk[0] === 'cteni') chci = !!$(':scope > :is(.hbx-tisk-btn, .hbx-emo-btn, .hbx-sit-btn, .hbx-akv-btn)', lista);
        if (chci && sk[0] === 'doplnky') chci = !!$(':scope > :is(.hbx-dok-btn, .hbx-opu-btn)', lista);
        if (!chci) { if (m) m.remove(); return; }
        if (!m) { m = el('span', 'hbx-skupina hbx-skupina--' + sk[0], sk[1]); m.setAttribute('aria-hidden', 'true'); m.style.order = String(sk[2]); lista.appendChild(m); }
      });
    });
  }
  if (NASTAVENI.navigace) {
    navMq.addEventListener ? navMq.addEventListener('change', function () { modulNavigace(); }) : navMq.addListener(function () { modulNavigace(); });
    window.addEventListener('resize', function () { clearTimeout(navStrankovac.t); navStrankovac.t = setTimeout(navStrankovac, 200); });
  }

  /* ======================================================================
     PRUH NÁSTROJŮ VPRAVO – připnutý u pravé hrany, nebo plovoucí
     Nahoře v pruhu je úchyt ⠿ (táhni = pruh se uvolní a jde kamkoli)
     a tlačítko ⧉ uvolnit / špendlík připnout zpět k pravé hraně.
     Připnutý pruh si bere místo (obsah končí před ním), plovoucí ne.
     ====================================================================== */
  function stavPruhu() { return nacti('hbx2-pruh', { rezim: 'pripnuty', x: 0, y: 0 }); }
  function pruhy() {
    var tb = $('.chrome-desktop .board-toolbar') || $('.board-toolbar');
    var rada = $('.hbx-tlacitka-rada');
    return [html.classList.contains('hbx-bez-has') ? rada : tb, document.getElementById('hbx-dok-doplnku')].filter(Boolean);
  }
  function pouzijPruh() {
    var st = stavPruhu();
    var chci = mqPanel.matches && st.rezim === 'plovouci' ? 'plovouci' : null;
    if (chci) { if (html.getAttribute('data-hbx-pruh') !== chci) html.setAttribute('data-hbx-pruh', chci); }
    else if (html.hasAttribute('data-hbx-pruh')) html.removeAttribute('data-hbx-pruh');
    var x = Math.max(4, Math.min(st.x, window.innerWidth - 64));
    var vys = Math.max.apply(null, pruhy().map(function (e) { return e.offsetHeight; }).concat([120]));
    var y = Math.max(4, Math.min(st.y, window.innerHeight - vys - 14));
    [['--hbx-rx', x], ['--hbx-ry', y]].forEach(function (v) {
      if (html.style.getPropertyValue(v[0]) !== v[1] + 'px') html.style.setProperty(v[0], v[1] + 'px');
    });
    $$('.hbx-pruh-ovl__rezim').forEach(function (b) {
      if (st.rezim === 'plovouci') { if (!$('.hbx-ikona-pin', b)) { b.textContent = ''; b.appendChild(ikonaPin()); } }
      else nastavText(b, '⧉');
      nastavPopis(b, st.rezim === 'plovouci' ? 'Připnout pruh zpět k pravé hraně' : 'Uvolnit pruh (plovoucí, jde přesouvat)');
    });
  }
  function nastavPruh(zmena) {
    var st = stavPruhu();
    for (var k in zmena) st[k] = zmena[k];
    uloz('hbx2-pruh', st);
    pouzijPruh();
  }
  function prepniPruh(e) {
    var st = stavPruhu();
    if (st.rezim === 'plovouci') { nastavPruh({ rezim: 'pripnuty' }); return; }
    var ovl = e && e.target && e.target.closest ? e.target.closest('.hbx-pruh-ovl') : null;
    var r = (ovl && ovl.parentNode ? ovl.parentNode : pruhy()[0] || document.body).getBoundingClientRect();
    nastavPruh({ rezim: 'plovouci', x: Math.round(r.left - 120), y: Math.round(r.top + 40) });
  }
  function modulPruh() {
    pouzijPruh();
    if (!mqPanel.matches) return;
    pruhy().forEach(function (lista) {
      if ($(':scope > .hbx-pruh-ovl', lista)) return;
      var ovl = el('div', 'hbx-pruh-ovl');
      ovl.setAttribute('role', 'toolbar');
      ovl.setAttribute('aria-label', 'Pruh nástrojů');
      var uchyt = el('span', 'hbx-pruh-ovl__uchyt', '⠿');
      uchyt.title = 'Táhni: pruh se uvolní a jde přesunout kamkoli';
      ovl.appendChild(uchyt);
      ovl.appendChild(tlacitko('hbx-pruh-ovl__rezim', '⧉', 'Uvolnit pruh (plovoucí, jde přesouvat)', prepniPruh));
      lista.insertBefore(ovl, lista.firstChild);
      uchyt.addEventListener('pointerdown', function (e) {
        if (e.button !== 0) return;
        e.preventDefault();
        var r = lista.getBoundingClientRect();
        var sx = e.clientX - r.left, sy = e.clientY - r.top;
        var st = stavPruhu();
        html.classList.add('hbx-tahani');
        try { uchyt.setPointerCapture(e.pointerId); } catch (err) { /* nic */ }
        function pohyb(ev) {
          st.rezim = 'plovouci';
          st.x = Math.round(ev.clientX - sx); st.y = Math.round(ev.clientY - sy);
          uloz('hbx2-pruh', st); pouzijPruh();
        }
        function konec() {
          uchyt.removeEventListener('pointermove', pohyb); uchyt.removeEventListener('pointerup', konec);
          html.classList.remove('hbx-tahani');
          clearTimeout(navStrankovac.t); navStrankovac.t = setTimeout(navStrankovac, 50);
        }
        uchyt.addEventListener('pointermove', pohyb);
        uchyt.addEventListener('pointerup', konec);
      });
    });
  }
  window.addEventListener('resize', function () { clearTimeout(pouzijPruh.t); pouzijPruh.t = setTimeout(pouzijPruh, 200); });
  window.addEventListener('resize', function () { clearTimeout(omezDok.t); omezDok.t = setTimeout(omezDok, 200); });
  setInterval(omezDok, 1500);   // spodní lišta Okounu se vykreslí až po načtení a umí se schovávat

  function spustModuly() {
    if (bezi) return;
    bezi = true;
    // starý vzhled („Zapškle konzervativní“): jen to, co nemění rozvržení Okouna –
    // okna vláken, video, koncepty, paleta, stroj času, opu, síť, emoce, akvárium, klávesy
    var stary = html.getAttribute('data-ui-mode') === 'legacy';
    try {
      if (NASTAVENI.okna) modulOkna();
      if (NASTAVENI.video) modulVideo();
      if (NASTAVENI.koncepty) modulKoncepty();
      if (NASTAVENI.paleta) zapamatujKluby();
      if (NASTAVENI.poradi && !stary) modulPoradi();
      if (NASTAVENI.cas) modulCas();
      if (NASTAVENI.panel && !stary) modulPanel();
      if (NASTAVENI.klavesy) modulKlavesy();
      if (NASTAVENI.rozbiteObrazky) modulRozbiteObrazky();
      if (NASTAVENI.datumyStran) modulDatumyStran();
      if (NASTAVENI.hledani && !stary) modulHledani();
      if (NASTAVENI.sbalovani && !stary) modulSbaleniPruh();
      if (NASTAVENI.opu) modulOpu();
      if (NASTAVENI.opu && NASTAVENI.opuPruh) modulOpuPruh();
      if (NASTAVENI.oknoPsani && !stary) modulPsani();
      if (NASTAVENI.tvare) modulTvare();
      if (NASTAVENI.sit) modulSit();
      if (NASTAVENI.pritomni && !stary) modulPritomni();
      if (NASTAVENI.emoce) { modulEmoce(); if (!html.classList.contains('hbx-emo-vyp')) emoOdznakyKlubu(); }
      if (NASTAVENI.akvarium) modulAkvarium();
      if (NASTAVENI.navigace && !stary) { try { modulNavigace(); } catch (e) { /* nic */ } }
      try { modulCilPrispevku(); } catch (e) { /* nic */ }
      try { modulRadekTlacitek(); } catch (e) { /* nic */ }
      if (NASTAVENI.panel && !stary) { try { modulPruh(); } catch (e) { /* nic */ } }
      try { odlehciHas(); } catch (e) { /* nic */ }
      vykresliDok();
    } catch (err) { console.warn('[okoun-kapybara+]', err); }
    bezi = false;
  }
  if (NASTAVENI.nastaveni) { try { modulNastaveni(); } catch (err) { console.warn(err); } }
  if (NASTAVENI.zen && localStorage.getItem('hbx2-zen')) html.classList.add('hbx-zen');

  try { fakta(); odlehciHas(); } catch (e) { console.warn('[okoun-kapybara+] fakta', e); }
  /* Hlídač změn stránky. Reaguje jen na změny od Okouna (ne na naše
     vlastní prvky), fakta přepočítá nejvýš jednou za snímek a moduly
     spustí s malým zpožděním, ať se dávka změn slije do jednoho kola. */
  var NASE_OBLASTI = '.hbx-dok, .hbx-koncept, .hbx-paleta, .hbx-panel-ovl, .hbx-pruh-ovl, .hbx-hledani-ovl, .hbx-opu, .hbx-opu-pruh, .hbx-psani-lista, .hbx-toast, .hbx-okno__lista, .hbx-cas, .hbx-cas-pruh, .hbx-tvare, .hbx-sit, .hbx-sit-sonda, .hbx-pritomni, .hbx-emo, .hbx-emo-panel, .hbx-akv, .hbx-akv-karta, .hbx-akv-panel';
  function jeNas(n) {
    if (!naseUzly) return false;
    for (var i = 0; n && i < 6; i++, n = n.parentNode) if (naseUzly.has(n)) return true;
    return false;
  }
  function jeNasUzel(n) { return n.nodeType !== 1 ? false : (naseUzly ? naseUzly.has(n) : false) || (n.classList && n.classList.contains('hbx-ram')); }
  var cekani = null, cekaniFakta = false;
  var snimek = window.requestAnimationFrame || function (f) { return setTimeout(f, 16); };
  new MutationObserver(function (zmeny) {
    var cizi = false;
    for (var i = 0; i < zmeny.length && !cizi; i++) {
      var z = zmeny[i], t = z.target;
      if (jeNas(t)) continue;
      var uzly = Array.prototype.slice.call(z.addedNodes).concat(Array.prototype.slice.call(z.removedNodes));
      if (uzly.length && uzly.every(jeNasUzel)) continue;
      if (t.closest && t.closest(NASE_OBLASTI)) continue;
      cizi = true;
    }
    if (!cizi) return;
    if (!cekaniFakta) {
      cekaniFakta = true;
      snimek(function () { cekaniFakta = false; try { fakta(); } catch (e) { /* nic */ } });
    }
    if (cekani) return;
    cekani = setTimeout(function () { cekani = null; spustModuly(); }, 250);
  }).observe(document.body, { childList: true, subtree: true });

  var cekaniOkno = null;
  window.addEventListener('resize', function () {
    clearTimeout(cekaniOkno);
    cekaniOkno = setTimeout(function () { $$('.hbx-plovouci').forEach(omez); if (NASTAVENI.panel) pouzijPanel(); spustModuly(); }, 200);
  });
  spustModuly();
})();
