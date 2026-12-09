// ==UserScript==
// @name         Okoun kapybara+ (doplněk ke stylu okoun-kapybara.css)
// @namespace    okoun-kapybara-plus
// @version      0.1.0
// @description  Živé okno prvního klubu na úvodní straně, klávesové zkratky, předání nastavení stylu.
// @match        https://kapybara.okoun.cz/*
// @run-at       document-idle
// @grant        none
// @noframes
// ==/UserScript==

/*
  JAK TO FUNGUJE
  - Skript nic nemaže a nemění data. Jen čte stránku a přidává vlastní prvky
    s třídami „hbx-…“. Vzhled těchto prvků řeší okoun-kapybara.css (část 36).
  - Na <html> nastaví data-hbx="0.1", takže CSS ví, že skript běží.
    Bez skriptu se CSS chová jako dřív.
  - Okoun je jednostránková aplikace: při proklikávání se stránka nenačítá
    znovu. Skript proto hlídá změny stránky a moduly spouští znovu.
  - Píše se pro Chrome 109 a Firefox 115 (Windows 7) i novější.

  MODULY (každý jde vypnout v objektu NASTAVENI níže)
  - zivyKlub:   v dlaždici prvního (nejaktivnějšího) klubu na úvodní straně
                ukáže poslední příspěvky z klubu. Obnovuje se po minutě.
  - klavesy:    J/K další/předchozí vlákno nebo příspěvek, N napsat,
                / hledat, ? nápověda, Esc zavřít.
  - nastaveni:  předá CSS tvoje nastavení z Okouna (počet příspěvků na
                stránku, zobrazení obrázků, omezení šířky) jako atributy.
*/

(function () {
  'use strict';

  var NASTAVENI = {
    zivyKlub: false,           // vypnuto: vkládání výstřižků se nelíbilo
    zivyKlubPocet: 3,          // kolik posledních příspěvků ukázat
    zivyKlubObnova: 60,        // po kolika sekundách obnovit (0 = nikdy)
    klavesy: true,
    nastaveni: true
  };

  var VERZE = '0.1';
  var html = document.documentElement;
  html.setAttribute('data-hbx', VERZE);

  /* ---------- pomocníci ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;   // vždy jen text, nikdy HTML z cizích příspěvků
    return e;
  }
  function zkrat(t, n) {
    t = (t || '').replace(/\s+/g, ' ').trim();
    return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t;
  }
  function spoj(nadpis, text) {
    nadpis = (nadpis || '').trim(); text = (text || '').trim();
    if (!nadpis) return text;
    if (!text) return nadpis;
    return /[:.!?]$/.test(nadpis) ? nadpis + ' ' + text : nadpis + ' – ' + text;
  }
  function piseSe(e) {
    var t = e && e.target;
    if (!t) return false;
    var tag = (t.tagName || '').toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select' || t.isContentEditable;
  }
  function pred(datum) {
    var s = Math.max(0, (Date.now() - datum.getTime()) / 1000);
    if (s < 90) return 'teď';
    if (s < 3600) return Math.round(s / 60) + ' min';
    if (s < 86400) return Math.round(s / 3600) + ' h';
    return Math.round(s / 86400) + ' d';
  }

  /* ---------- modul: nastavení z Okouna → atributy pro CSS ---------- */
  function modulNastaveni() {
    // Okoun posílá nastavení přihlášeného uživatele v úvodním skriptu stránky.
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

  /* ---------- modul: živé okno prvního klubu ---------- */
  var mezipamet = {};   // href → { cas, data }

  function nactiKlub(href) {
    var m = mezipamet[href];
    var ttl = (NASTAVENI.zivyKlubObnova || 600) * 1000;
    if (m && Date.now() - m.cas < ttl) return Promise.resolve(m.data);
    return fetch(href, { credentials: 'same-origin', headers: { 'Accept': 'text/html' } })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (text) {
        var doc = new DOMParser().parseFromString(text, 'text/html');
        var posty = $$('article.post', doc).map(function (a) {
          var t = $('time[datetime]', a);
          var autor = $('.post-header .author', a);
          var telo = $('.html-body', a) || $('.body', a);
          var obr = telo && $('img[src^="http"]', telo);
          var nadpis = $('.post-main > h2', a);
          return {
            id: a.getAttribute('data-post-id') || a.id,
            vlakno: a.getAttribute('data-thread-id'),
            cas: t ? new Date(t.getAttribute('datetime')) : null,
            autor: autor ? autor.textContent.trim() : '',
            text: zkrat(spoj(nadpis ? nadpis.textContent : '', telo ? telo.textContent : '') || (obr ? '🖼 obrázek' : ''), 170),
            obrazek: obr ? obr.getAttribute('src') : null
          };
        }).filter(function (p) { return p.cas && !isNaN(p.cas); });
        posty.sort(function (x, y) { return y.cas - x.cas; });
        var data = posty.slice(0, NASTAVENI.zivyKlubPocet);
        mezipamet[href] = { cas: Date.now(), data: data };
        return data;
      });
  }

  function vykresliZivy(li, href, posty) {
    var box = $('.hbx-live', li);
    if (!box) {
      box = el('div', 'hbx-live');
      box.setAttribute('aria-label', 'Poslední příspěvky v klubu');
      li.appendChild(box);
      li.classList.add('hbx-has-live');
    }
    box.textContent = '';
    if (!posty.length) {
      box.appendChild(el('span', 'hbx-live__prazdne', 'Příspěvky se nepodařilo přečíst.'));
      return;
    }
    posty.forEach(function (p, i) {
      var a = el('a', 'hbx-live__post');
      a.href = href + (p.id ? '#p' + p.id : '');
      a.style.setProperty('--hbx-i', i);
      if (p.obrazek) {
        var img = el('img', 'hbx-live__img');
        img.src = p.obrazek; img.alt = ''; img.loading = 'lazy'; img.referrerPolicy = 'no-referrer';
        a.appendChild(img);
        a.classList.add('hbx-live__post--img');
      }
      var hlava = el('span', 'hbx-live__hlava');
      hlava.appendChild(el('b', 'hbx-live__autor', p.autor));
      hlava.appendChild(el('span', 'hbx-live__cas', pred(p.cas)));
      a.appendChild(hlava);
      a.appendChild(el('span', 'hbx-live__text', p.text || '…'));
      box.appendChild(a);
    });
  }

  var zivyBezi = null;
  function modulZivyKlub() {
    var li = $('.boards-section .list > li:first-child');
    var a = li && $('a.row[href^="/boards/"]', li);
    if (!a) return;
    var href = a.getAttribute('href');
    if (li.getAttribute('data-hbx-href') === href && $('.hbx-live', li)) return; // už je hotovo
    if (zivyBezi === href) return;
    zivyBezi = href;
    li.setAttribute('data-hbx-href', href);
    nactiKlub(href).then(function (posty) {
      // aplikace mohla mezitím dlaždice přeházet
      var aktualni = $('.boards-section .list > li:first-child');
      if (aktualni) {
        $$('.hbx-live', document).forEach(function (b) { if (b.parentNode !== aktualni) { b.parentNode.classList.remove('hbx-has-live'); b.remove(); } });
        vykresliZivy(aktualni, href, posty);
      }
    }).catch(function (err) {
      console.warn('[okoun-kapybara+] živý klub:', err);
    }).then(function () { zivyBezi = null; });
  }
  if (NASTAVENI.zivyKlub && NASTAVENI.zivyKlubObnova > 0) {
    setInterval(function () {
      if (document.visibilityState !== 'visible') return;
      var li = $('.boards-section .list > li:first-child');
      if (li) { li.removeAttribute('data-hbx-href'); mezipamet = {}; modulZivyKlub(); }
    }, NASTAVENI.zivyKlubObnova * 1000);
  }

  /* ---------- modul: klávesy ---------- */
  function cile() {
    var chrono = $$('.posts > article.post');
    if (chrono.length) return chrono;
    var vlakna = $$('.threads > section.thread');
    if (vlakna.length) return vlakna;
    return $$('.boards-section .list > li a.row');
  }
  var index = -1;
  function skoc(smer) {
    var c = cile();
    if (!c.length) return;
    // začni od toho, co je zrovna nahoře na obrazovce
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
    html.classList.toggle('hbx-help', stav == null ? !html.classList.contains('hbx-help') : stav);
  }
  function modulKlavesy() {
    if (modulKlavesy.hotovo) return;
    modulKlavesy.hotovo = true;
    document.addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape') { napoveda(false); $$('.hbx-focus').forEach(function (x) { x.classList.remove('hbx-focus'); }); return; }
      if (piseSe(e)) return;
      var k = e.key;
      if (k === 'j' || k === 'J') { skoc(1); e.preventDefault(); }
      else if (k === 'k' || k === 'K') { skoc(-1); e.preventDefault(); }
      else if (k === 'n' || k === 'N') {
        var p = $('.entry-prispet, .entry-placeholder');
        if (p) { p.click(); e.preventDefault(); }
      } else if (k === '/') {
        var s = $('.board-toolbar .bsf-pill input, .🐟-search-field input, input[type="search"]');
        if (s) { s.focus(); e.preventDefault(); }
      } else if (k === '?') { napoveda(); e.preventDefault(); }
      else if (k === 'Enter') {
        var f = $('.hbx-focus');
        var odkaz = f && (f.matches('a') ? f : $('a.row, a.thread-link', f));
        if (odkaz) { odkaz.click(); e.preventDefault(); }
      }
    });
    var karta = el('div', 'hbx-help-card');
    karta.setAttribute('role', 'dialog');
    karta.setAttribute('aria-label', 'Klávesové zkratky');
    [['J / K', 'další / předchozí'], ['Enter', 'otevřít'], ['N', 'napsat příspěvek'],
     ['/', 'hledat'], ['?', 'tato nápověda'], ['Esc', 'zavřít']].forEach(function (r) {
      var radek = el('div', 'hbx-help-card__row');
      radek.appendChild(el('kbd', null, r[0]));
      radek.appendChild(el('span', null, r[1]));
      karta.appendChild(radek);
    });
    karta.addEventListener('click', function () { napoveda(false); });
    document.body.appendChild(karta);
  }

  /* ---------- spouštění a hlídání změn stránky ---------- */
  function spust() {
    try {
      if (NASTAVENI.zivyKlub) modulZivyKlub();
      if (NASTAVENI.klavesy) modulKlavesy();
    } catch (err) { console.warn('[okoun-kapybara+]', err); }
  }
  if (NASTAVENI.nastaveni) { try { modulNastaveni(); } catch (err) { console.warn(err); } }

  var cekani = null;
  new MutationObserver(function () {
    if (cekani) return;
    cekani = setTimeout(function () { cekani = null; spust(); }, 250);
  }).observe(document.body, { childList: true, subtree: true });
  spust();
})();
