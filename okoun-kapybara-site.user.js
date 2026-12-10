// ==UserScript==
// @name         Okoun kapybara · Sítě (čtečka českých a slovenských sítí)
// @namespace    okoun-kapybara-site
// @version      0.2.3
// @description  Plovoucí okno na Okounovi, které jen čte veřejné novinky z Mastodonu, Bluesky, Lemmy a RSS (české a slovenské zdroje) a odkazuje na originál. Nic neodesílá, nikam se nepřihlašuje.
// @match        https://kapybara.okoun.cz/*
// @match        https://www.okoun.cz/*
// @match        https://okoun.cz/*
// @run-at       document-idle
// @grant        GM_xmlhttpRequest
// @grant        GM.xmlHttpRequest
// @connect      public.api.bsky.app
// @connect      mastodonczech.cz
// @connect      witter.cz
// @connect      lemmy.world
// @connect      www.abclinuxu.cz
// @connect      www.root.cz
// @connect      www.lupa.cz
// @connect      www.novinky.cz
// @connect      bilemysi.cz
// @connect      forum.turris.cz
// @connect      *
// @noframes
// @homepageURL  https://github.com/trendspotter/okoun-cz
// @updateURL    https://raw.githubusercontent.com/trendspotter/okoun-cz/main/okoun-kapybara-site.user.js
// @downloadURL  https://raw.githubusercontent.com/trendspotter/okoun-cz/main/okoun-kapybara-site.user.js
// ==/UserScript==

/*
  CO TO JE
  Samostatný doplněk k okoun-kapybara.css (a nezávislý na okoun-kapybara-plus).
  Vpravo dole přidá tlačítko 📡 Sítě. Otevře plovoucí okno s novinkami
  z veřejných zdrojů: Mastodon (české instance), Bluesky (veřejné kanály
  a účty), Lemmy (komunity) a jakékoli RSS/Atom (diskuse AbcLinuxu,
  zprávičky Root.cz, Novinky…). Okno jde přesunout za lištu, zvětšit
  za roh, připnout 📌 (zůstane otevřené i po obnovení stránky), sbalit
  a zavřít. Pamatuje si polohu i velikost.

  JEN ČTENÍ
  - Používá jen veřejná, zdokumentovaná rozhraní (API a RSS), která daná
    služba sama nabízí ke čtení bez přihlášení.
  - Neposílá tvoje cookies (požadavky jsou „anonymous“), nic nepublikuje,
    nikam se nepřihlašuje, nic nestahuje zpoza přihlášení.
  - Každá položka má odkaz „originál ↗“ – čtení vláken a odpovídání
    probíhá na původní službě.
  - Kontroluje jen když je karta Okouna vidět, nejčastěji jednou za 5 min.
  - Nastavení, seznam zdrojů a poslední stažené novinky ukládá jen
    do tvého prohlížeče (localStorage na kapybara.okoun.cz).

  KLÁVESY
  - Shift+N  otevřít / zavřít okno Sítě
  - Esc      zavřít nastavení
*/

(function () {
  'use strict';
  // Jen nový Okoun (dnes kapybara.okoun.cz, od přechodu www.okoun.cz).
  // Starý Okoun nemá na <html> atribut data-ui-mode → skript nic nedělá.
  if (!document.documentElement.hasAttribute('data-ui-mode')) return;

  if (window.__hbxSite) return;
  window.__hbxSite = true;

  var VERZE = '0.2';
  var KLIC = 'hbx-site-';
  var html = document.documentElement;
  var MAX_POLOZEK = 40;          // na jeden zdroj
  var MIN_INTERVAL = 5;          // minut – šetrnost ke službám

  /* ----------------------------------------------------------------------
     Výchozí zdroje (ověřené 9. 12. 2026). Vypnuté jdou zapnout v ⚙.
     ---------------------------------------------------------------------- */
  var VYCHOZI = [
    { id: 'mcz',   typ: 'mastodon-mistni', nazev: 'MastodonCzech',      ikona: '🐘', instance: 'mastodonczech.cz', zap: true },
    { id: 'witt',  typ: 'mastodon-mistni', nazev: 'Witter',             ikona: '🐘', instance: 'witter.cz', zap: true },
    { id: 'bsk-cz',typ: 'bluesky-feed',    nazev: 'Bluesky · CZ+SK média', ikona: '🦋', feed: 'at://did:plc:l66nx7h243ylzohktdgpblfr/app.bsky.feed.generator/aaaghf6mivkxo', zap: true },
    { id: 'bsk-sk',typ: 'bluesky-feed',    nazev: 'Bluesky · Slovakia', ikona: '🦋', feed: 'at://did:plc:eb3icswdf3wkjo5h2a5zfgv3/app.bsky.feed.generator/aaaitknfhjkmk', zap: true },
    { id: 'bsk-skp',typ: 'bluesky-feed',   nazev: 'Bluesky · SK bez politiky', ikona: '🦋', feed: 'at://did:plc:eb3icswdf3wkjo5h2a5zfgv3/app.bsky.feed.generator/playgroundsk', zap: false },
    { id: 'bsk-new',typ: 'bluesky-feed',   nazev: 'Bluesky · noví Češi', ikona: '🦋', feed: 'at://did:plc:dpdakfiqogdxvmhubehblkyf/app.bsky.feed.generator/newskie-cs', zap: false },
    { id: 'lem-cz',typ: 'lemmy',           nazev: 'Lemmy · c/czech',    ikona: '🐭', instance: 'lemmy.world', komunita: 'czech', zap: true },
    { id: 'lem-sk',typ: 'lemmy',           nazev: 'Lemmy · c/slovakia', ikona: '🐭', instance: 'lemmy.world', komunita: 'slovakia', zap: true },
    { id: 'mysi',  typ: 'bilemysi',        nazev: 'Bílé myši',          ikona: '🐁', url: 'https://bilemysi.cz/doupata.php', zap: true },
    { id: 'abc',   typ: 'rss',             nazev: 'AbcLinuxu · diskuse', ikona: '🐧', url: 'https://www.abclinuxu.cz/auto/diskuse.rss', zap: true },
    { id: 'root',  typ: 'rss',             nazev: 'Root.cz · zprávičky', ikona: '📰', url: 'https://www.root.cz/rss/zpravicky/', zap: false },
    { id: 'nov',   typ: 'rss',             nazev: 'Novinky.cz',         ikona: '📰', url: 'https://www.novinky.cz/rss', zap: false },
    { id: 'turris',typ: 'rss',             nazev: 'Fórum Turris',       ikona: '💬', url: 'https://forum.turris.cz/latest.rss', zap: false }
  ];

  var TYPY = {
    'mastodon-mistni': 'Mastodon · místní časová osa',
    'mastodon-stitek': 'Mastodon · štítek (#)',
    'bluesky-feed':    'Bluesky · veřejný kanál',
    'bluesky-ucet':    'Bluesky · účet',
    'bluesky-hledani': 'Bluesky · hledání (může být blokované)',
    'lemmy':           'Lemmy · komunita',
    'bilemysi':        'Bílé myši · živá doupata',
    'rss':             'RSS / Atom (i účet na Mastodonu)'
  };

  /* ---------------------------- úložiště ------------------------------- */
  function nacti(k, vychozi) {
    try { var v = localStorage.getItem(KLIC + k); return v == null ? vychozi : JSON.parse(v); }
    catch (e) { return vychozi; }
  }
  function uloz(k, v) {
    try { localStorage.setItem(KLIC + k, JSON.stringify(v)); } catch (e) { /* plné úložiště */ }
  }

  var zdroje = nacti('zdroje', null) || VYCHOZI.map(function (z) { return Object.assign({}, z); });
  // Nové výchozí zdroje z novějších verzí přidej i těm, kdo už seznam mají
  // (jen jednou – co si pak odebereš, se nevrátí).
  (function () {
    var PUVODNI_01 = ['mcz', 'witt', 'bsk-cz', 'bsk-sk', 'bsk-skp', 'bsk-new', 'lem-cz', 'abc', 'root', 'nov'];
    var znam = nacti('presety', null) || PUVODNI_01.concat(zdroje.map(function (z) { return z.id; }));
    var zmena = false;
    VYCHOZI.forEach(function (v) {
      if (znam.indexOf(v.id) === -1 && !zdroje.some(function (z) { return z.id === v.id; })) { zdroje.push(Object.assign({}, v)); zmena = true; }
    });
    uloz('presety', VYCHOZI.map(function (v) { return v.id; }));
    if (zmena) uloz('zdroje', zdroje);
  })();
  var nast = Object.assign({ interval: 10, obrazky: true, tlacitko: true }, nacti('nastaveni', {}));
  var cache = nacti('cache', {});           // id → { cas: ms, polozky: [...] , chyba }
  var videno = nacti('videno', {});         // id → ms nejnovější viděné položky
  var stav = Object.assign({ otevreno: false, pripnuto: false, karta: 'vse', x: null, y: null, w: 440, h: 620 }, nacti('okno', {}));

  /* ----------------------------- pomocníci ----------------------------- */
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function bezpecnaUrl(u) {
    try { var x = new URL(u, location.href); return /^https?:$/.test(x.protocol) ? x.href : null; }
    catch (e) { return null; }
  }
  // HTML z cizích služeb nikdy nevkládáme – jen z něj vytáhneme čistý text
  var parser = new DOMParser();
  function cistyText(h) {
    if (!h) return '';
    var d = parser.parseFromString('<body>' + String(h).replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>\s*<p[^>]*>/gi, '\n\n') + '</body>', 'text/html');
    return (d.body.textContent || '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  function casMs(s) {
    if (!s) return 0;
    s = String(s);
    // Lemmy starších verzí posílá čas bez časové zóny (= UTC)
    if (/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?$/.test(s)) s += 'Z';
    var t = Date.parse(s);
    return isNaN(t) ? 0 : t;
  }
  function relativne(ms) {
    if (!ms) return '';
    var s = Math.round((Date.now() - ms) / 1000);
    if (s < 60) return 'teď';
    var m = Math.round(s / 60);
    if (m < 60) return 'před ' + m + ' min';
    var h = Math.round(m / 60);
    if (h < 24) return 'před ' + h + ' h';
    var d = Math.round(h / 24);
    if (d === 1) return 'včera';
    if (d < 30) return 'před ' + d + ' dny';
    return new Date(ms).toLocaleDateString('cs-CZ');
  }
  function zkrat(t, n) { return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + ' …' : t; }

  /* ------------------------------- síť --------------------------------- */
  var gmx = (typeof GM_xmlhttpRequest === 'function') ? GM_xmlhttpRequest
    : (typeof GM !== 'undefined' && GM && typeof GM.xmlHttpRequest === 'function') ? GM.xmlHttpRequest : null;

  function stahni(url, jakoXml) {
    return new Promise(function (ok, chyba) {
      if (gmx) {
        gmx({
          method: 'GET', url: url, timeout: 20000, anonymous: true,
          headers: { Accept: jakoXml ? 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.5' : 'application/json' },
          onload: function (r) {
            if (r.status >= 200 && r.status < 300) ok(r.responseText);
            else chyba(new Error('HTTP ' + r.status));
          },
          onerror: function () { chyba(new Error('síť nedostupná')); },
          ontimeout: function () { chyba(new Error('vypršel čas')); }
        });
      } else {
        // bez správce skriptů s GM_xmlhttpRequest: jde jen to, co dovolí CORS
        // (Mastodon, Bluesky, Lemmy ano; RSS většinou ne)
        fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' }).then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.text();
        }).then(ok, function (e) { chyba(e && e.message === 'Failed to fetch' ? new Error('prohlížeč nedovolil (CORS)') : e); });
      }
    });
  }
  function json(url) { return stahni(url).then(function (t) { return JSON.parse(t); }); }

  /* ------------------------ čtení jednotlivých služeb ------------------ */
  function zMastodonu(s) {
    var p = s.reblog || s;
    var media = (p.media_attachments || []).filter(function (m) { return m.type === 'image' || m.type === 'gifv' || m.type === 'video'; })[0];
    var text = cistyText(p.content);
    if (p.spoiler_text) text = '⚠ ' + p.spoiler_text + (text ? '\n\n' + text : '');
    return {
      id: 'm' + (p.uri || p.url || s.id),
      autor: (p.account && (p.account.display_name || p.account.acct)) || '',
      ucet: p.account ? '@' + p.account.acct : '',
      text: text,
      odkaz: p.url || p.uri,
      cas: casMs(s.created_at),
      obrazek: media ? (media.preview_url || null) : null,
      pozn: s.reblog ? '🔁 sdílí ' + ((s.account && (s.account.display_name || s.account.acct)) || '') : '',
      citlive: !!p.sensitive
    };
  }
  function zBluesky(f) {
    var p = f.post || f;
    var r = p.record || {};
    var rkey = String(p.uri || '').split('/').pop();
    var h = p.author ? p.author.handle : '';
    var obr = null, e = p.embed;
    if (e) {
      if (e.images && e.images[0]) obr = e.images[0].thumb;
      else if (e.media && e.media.images && e.media.images[0]) obr = e.media.images[0].thumb;
      else if (e.thumbnail) obr = e.thumbnail;
      else if (e.external && e.external.thumb) obr = e.external.thumb;
    }
    var text = r.text || '';
    if (!text && e && e.external) text = (e.external.title || '') + '\n' + (e.external.description || '');
    return {
      id: 'b' + p.uri,
      autor: (p.author && (p.author.displayName || p.author.handle)) || '',
      ucet: h ? '@' + h : '',
      text: text.trim(),
      odkaz: 'https://bsky.app/profile/' + (h || (p.author && p.author.did)) + '/post/' + rkey,
      cas: casMs(r.createdAt || p.indexedAt),
      obrazek: obr,
      pozn: f.reason && f.reason.by ? '🔁 sdílí ' + (f.reason.by.displayName || f.reason.by.handle) : '',
      citlive: !!(p.labels && p.labels.length)
    };
  }
  function zLemmy(v) {
    var p = v.post || {};
    var c = v.counts || {};
    var text = p.name + (p.body ? '\n\n' + p.body.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/[#*_>`]+/g, '') : '');
    return {
      id: 'l' + p.id,
      autor: (v.creator && (v.creator.display_name || v.creator.name)) || '',
      ucet: v.community ? 'c/' + v.community.name : '',
      text: text.trim(),
      titulek: p.name,
      odkaz: p.ap_id,
      cas: casMs(p.published),
      obrazek: p.thumbnail_url || null,
      pozn: (c.comments != null ? '💬 ' + c.comments : '') + (c.score != null ? '  ▲ ' + c.score : ''),
      citlive: !!p.nsfw
    };
  }
  function zRss(text, s) {
    var d = parser.parseFromString(text, 'application/xml');
    if (d.getElementsByTagName('parsererror').length) throw new Error('nejde o RSS ani Atom');
    var uzly = d.getElementsByTagName('item');
    if (!uzly.length) uzly = d.getElementsByTagName('entry');
    function prvni(u, jmena) {
      for (var i = 0; i < jmena.length; i++) {
        var x = u.getElementsByTagName(jmena[i])[0];
        if (x && x.textContent.trim()) return x;
      }
      return null;
    }
    var out = [];
    for (var i = 0; i < uzly.length && out.length < MAX_POLOZEK; i++) {
      var u = uzly[i];
      var tit = prvni(u, ['title']);
      var odk = null;
      var l = u.getElementsByTagName('link');
      for (var j = 0; j < l.length; j++) {
        var rel = l[j].getAttribute('rel');
        var href = l[j].getAttribute('href') || l[j].textContent.trim();
        if (href && (!rel || rel === 'alternate')) { odk = href; break; }
      }
      if (!odk) { var g = prvni(u, ['guid', 'id']); if (g && /^https?:/.test(g.textContent.trim())) odk = g.textContent.trim(); }
      var cas = prvni(u, ['pubDate', 'published', 'updated', 'dc:date', 'date']);
      var popis = prvni(u, ['description', 'summary', 'content:encoded', 'content']);
      var autor = prvni(u, ['dc:creator', 'creator', 'author']);
      var obr = null;
      var enc = u.getElementsByTagName('enclosure')[0];
      if (enc && /^image\//.test(enc.getAttribute('type') || '')) obr = enc.getAttribute('url');
      var mt = u.getElementsByTagName('media:thumbnail')[0] || u.getElementsByTagName('media:content')[0];
      if (!obr && mt && /^image|^$/.test(mt.getAttribute('medium') || mt.getAttribute('type') || '')) obr = mt.getAttribute('url');
      var titulek = tit ? cistyText(tit.textContent) : '';
      var telo = popis ? cistyText(popis.textContent) : '';
      // Mastodon RSS nemá titulek, jen text
      var celek = titulek && telo && telo.indexOf(titulek) !== 0 ? titulek + '\n\n' + telo : (titulek || telo);
      out.push({
        id: 'r' + (odk || titulek || i),
        autor: autor ? cistyText(prvni(autor, ['name']) ? prvni(autor, ['name']).textContent : autor.textContent) : '',
        ucet: '',
        text: celek,
        titulek: titulek,
        odkaz: odk,
        cas: cas ? casMs(cas.textContent.trim()) : 0,
        obrazek: obr,
        pozn: '',
        citlive: false
      });
    }
    return out;
  }

  // Bílé myši (bilemysi.cz) – útočiště okounů, vlastní PHP bez RSS a API.
  // Čteme jen veřejný přehled doupat (stejná stránka, jakou vidí každý
  // návštěvník, jeden dotaz za interval) a ukážeme doupata s nejčerstvější
  // aktivitou. Samotné příspěvky nečteme – odkaz vede do doupěte.
  function zBileMysi(text, z) {
    var d = parser.parseFromString(text, 'text/html');
    var odkazy = Array.prototype.slice.call(d.querySelectorAll('a[href*="doupe="]'));
    var mapa = {};
    odkazy.forEach(function (a, i) {
      var m = /[?&]doupe=([^&#]+)/.exec(a.getAttribute('href') || '');
      if (!m) return;
      var slug = m[1];
      var r = d.createRange();
      r.setStartAfter(a);
      if (odkazy[i + 1]) r.setEndBefore(odkazy[i + 1]); else r.setEndAfter(d.body.lastChild || a);
      var za = r.toString().replace(/\s+/g, ' ').trim().slice(0, 400);
      var t = /(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(za);
      var cas = t ? new Date(+t[3], +t[2] - 1, +t[1], +t[4], +t[5], +(t[6] || 0)).getTime() : 0;
      var pocet = /\((\d+)\s*[,)]/.exec(za);
      var popis = za.split('(')[0].trim();
      var nazev = a.textContent.replace(/\s+/g, ' ').trim();
      if (!nazev || (mapa[slug] && mapa[slug].cas >= cas)) return;
      mapa[slug] = {
        id: 'bm' + slug,
        autor: nazev,
        ucet: '',
        text: popis,
        odkaz: new URL(a.getAttribute('href'), z.url).href,
        cas: cas,
        obrazek: null,
        pozn: pocet ? '💬 ' + pocet[1] + ' příspěvků' : '',
        citlive: false
      };
    });
    var out = Object.keys(mapa).map(function (k) { return mapa[k]; }).filter(function (x) { return x.cas; });
    if (!out.length) throw new Error('přehled doupat se nepodařilo přečíst (změnila se stránka?)');
    return out;
  }

  function bskyDid(kdo) {
    if (/^did:/.test(kdo)) return Promise.resolve(kdo);
    return json('https://public.api.bsky.app/xrpc/com.atproto.identity.resolveHandle?handle=' + encodeURIComponent(kdo))
      .then(function (r) { return r.did; });
  }

  function nactiZdroj(z) {
    var API = 'https://public.api.bsky.app/xrpc/';
    switch (z.typ) {
      case 'mastodon-mistni':
        return json('https://' + z.instance + '/api/v1/timelines/public?local=true&limit=30')
          .then(function (a) { return a.map(zMastodonu); });
      case 'mastodon-stitek':
        return json('https://' + z.instance + '/api/v1/timelines/tag/' + encodeURIComponent(z.stitek) + '?limit=30')
          .then(function (a) { return a.map(zMastodonu); });
      case 'bluesky-feed':
        var feed = z.feed;
        var m = /^https:\/\/bsky\.app\/profile\/([^/]+)\/feed\/([^/?#]+)/.exec(feed || '');
        var uri = m ? bskyDid(m[1]).then(function (did) { return 'at://' + did + '/app.bsky.feed.generator/' + m[2]; }) : Promise.resolve(feed);
        return uri.then(function (u) {
          return json(API + 'app.bsky.feed.getFeed?limit=30&feed=' + encodeURIComponent(u));
        }).then(function (r) { return (r.feed || []).map(zBluesky); });
      case 'bluesky-ucet':
        return json(API + 'app.bsky.feed.getAuthorFeed?limit=30&filter=posts_no_replies&actor=' + encodeURIComponent(z.ucet))
          .then(function (r) { return (r.feed || []).map(zBluesky); });
      case 'bluesky-hledani':
        return json(API + 'app.bsky.feed.searchPosts?limit=30&sort=latest&q=' + encodeURIComponent(z.dotaz) + (z.jazyk ? '&lang=' + z.jazyk : ''))
          .then(function (r) { return (r.posts || []).map(zBluesky); })
          .catch(function (e) {
            if (/40[13]/.test(e.message)) throw new Error('Bluesky teď hledání bez přihlášení nepouští (' + e.message + ')');
            throw e;
          });
      case 'lemmy':
        return json('https://' + z.instance + '/api/v3/post/list?sort=New&limit=30&community_name=' + encodeURIComponent(z.komunita))
          .then(function (r) { return (r.posts || []).map(zLemmy); });
      case 'rss':
        return stahni(z.url, true).then(function (t) { return zRss(t, z); });
      case 'bilemysi':
        return stahni(z.url, true).then(function (t) { return zBileMysi(t, z); });
    }
    return Promise.reject(new Error('neznámý typ zdroje'));
  }

  /* ---------- rozpoznání vložené adresy (⚙ → Přidat zdroj) ------------- */
  function rozpoznej(vstup) {
    var v = String(vstup || '').trim();
    if (!v) return null;
    var m;
    if ((m = /^at:\/\/[^/]+\/app\.bsky\.feed\.generator\/[^/?#]+$/.exec(v)))
      return { typ: 'bluesky-feed', feed: v, nazev: 'Bluesky · kanál', ikona: '🦋' };
    if ((m = /^https:\/\/bsky\.app\/profile\/([^/]+)\/feed\/([^/?#]+)/.exec(v)))
      return { typ: 'bluesky-feed', feed: v, nazev: 'Bluesky · ' + m[2], ikona: '🦋' };
    if ((m = /^https:\/\/bsky\.app\/profile\/([^/?#]+)\/?$/.exec(v)))
      return { typ: 'bluesky-ucet', ucet: m[1], nazev: 'Bluesky · @' + m[1], ikona: '🦋' };
    if ((m = /^@?([a-z0-9-]+(\.[a-z0-9-]+)*\.bsky\.social)$/i.exec(v)))
      return { typ: 'bluesky-ucet', ucet: m[1], nazev: 'Bluesky · @' + m[1], ikona: '🦋' };
    if ((m = /^(?:bsky|bluesky)\s*[:?]\s*(.+)$/i.exec(v)))
      return { typ: 'bluesky-hledani', dotaz: m[1], jazyk: 'cs', nazev: 'Bluesky · „' + m[1] + '“', ikona: '🔎' };
    var u; try { u = new URL(/^https?:\/\//.test(v) ? v : 'https://' + v); } catch (e) { return null; }
    var host = u.hostname, cesta = u.pathname.replace(/\/+$/, '');
    if (/(^|\.)bilemysi\.cz$/.test(host))
      return { typ: 'bilemysi', url: 'https://bilemysi.cz/doupata.php', nazev: 'Bílé myši', ikona: '🐁' };
    if ((m = /^\/c\/([^/@]+)(?:@([^/]+))?$/.exec(cesta)))
      return { typ: 'lemmy', instance: host, komunita: m[2] ? m[1] + '@' + m[2] : m[1], nazev: 'Lemmy · c/' + m[1], ikona: '🐭' };
    if ((m = /^\/tags\/([^/]+)$/.exec(cesta)))
      return { typ: 'mastodon-stitek', instance: host, stitek: decodeURIComponent(m[1]), nazev: host + ' · #' + decodeURIComponent(m[1]), ikona: '🐘' };
    if ((m = /^\/@([^/]+)$/.exec(cesta)))
      return { typ: 'rss', url: 'https://' + host + '/@' + m[1] + '.rss', nazev: '@' + m[1] + '@' + host, ikona: '🐘' };
    if (cesta === '' || cesta === '/public/local' || cesta === '/public')
      return { typ: 'mastodon-mistni', instance: host, nazev: host, ikona: '🐘', zkusit: true };
    return { typ: 'rss', url: u.href, nazev: host.replace(/^www\./, ''), ikona: '📰' };
  }

  /* ----------------------------- obnova -------------------------------- */
  var bezi = {};
  function obnov(z, vynutit) {
    var c = cache[z.id];
    var stari = nast.interval ? nast.interval * 60000 : Infinity;   // „jen ručně“ = jen ⟳
    if (!vynutit && c && Date.now() - c.cas < stari) return Promise.resolve();
    if (bezi[z.id]) return bezi[z.id];
    nakresliStav(z.id, 'nacitam');
    bezi[z.id] = nactiZdroj(z).then(function (pol) {
      pol = pol.filter(function (p) { return p && p.odkaz && bezpecnaUrl(p.odkaz); })
        .sort(function (a, b) { return b.cas - a.cas; }).slice(0, MAX_POLOZEK);
      cache[z.id] = { cas: Date.now(), polozky: pol };
      if (videno[z.id] == null) {                // nový zdroj: nic není „nové“
        videno[z.id] = pol.length ? pol[0].cas : Date.now();
        uloz('videno', videno);
      }
    }, function (e) {
      cache[z.id] = { cas: Date.now(), polozky: (c && c.polozky) || [], chyba: (e && e.message) || 'chyba' };
    }).then(function () {
      delete bezi[z.id];
      uloz('cache', cache);
      prekresli();
    });
    return bezi[z.id];
  }
  function obnovVse(vynutit) {
    var akt = zdroje.filter(function (z) { return z.zap; });
    // postupně po dvou, ať nezahltíme ani Tor
    var i = 0;
    function dalsi() {
      if (i >= akt.length) return Promise.resolve();
      var a = akt[i++], b = akt[i++];
      return Promise.all([obnov(a, vynutit), b ? obnov(b, vynutit) : null]).then(dalsi);
    }
    return dalsi();
  }

  function noveV(z) {
    var c = cache[z.id];
    if (!c || !c.polozky) return 0;
    var v = videno[z.id] || 0;
    return c.polozky.filter(function (p) { return p.cas > v; }).length;
  }
  function oznacVideno(ids) {
    ids.forEach(function (id) {
      var c = cache[id];
      if (c && c.polozky && c.polozky[0]) videno[id] = Math.max(videno[id] || 0, c.polozky[0].cas);
    });
    uloz('videno', videno);
  }

  /* ------------------------------ vzhled ------------------------------- */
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
    '.hbs-btn{position:fixed;right:16px;bottom:16px;z-index:1500;display:flex;align-items:center;gap:6px;height:40px;padding:0 14px 0 12px;border:1px solid var(--hb-line-strong,rgba(0,0,0,.18));border-radius:999px;background:var(--hb-surface,#fff);color:var(--hb-ink,#1b1d22);font:600 .82rem/1 var(--hb-font-ui,system-ui,sans-serif);box-shadow:0 10px 30px -12px rgba(0,0,0,.45);cursor:pointer}',
    '.hbs-btn:hover,.hbs-btn:focus-visible{border-color:var(--hb-primary,#3b6fd8)}',
    '.hbs-btn:focus-visible{outline:2px solid var(--hb-primary,#3b6fd8);outline-offset:2px}',
    '.hbs-btn b{min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:var(--hb-primary,#3b6fd8);color:#fff;font:700 .7rem/18px var(--hb-font-ui,system-ui,sans-serif);text-align:center}',
    '.hbs-btn b:empty{display:none}',
    '.hbs-btn[hidden]{display:none}',
    // vedle plovoucího ✦ AI agenta (okoun-kapybara-ai), ať se nepřekrývají
    'html:has(.hbx-ai-spoustec:not([hidden])) .hbs-btn{right:76px;bottom:21px}',
    '.hbs{position:fixed;z-index:1400;display:flex;flex-direction:column;min-width:320px;min-height:220px;max-width:calc(100vw - 16px);max-height:calc(100vh - 16px);overflow:hidden;resize:both;border:1px solid var(--hb-line-strong,rgba(0,0,0,.18));border-radius:16px;background:var(--hb-surface,#fff);color:var(--hb-ink,#1b1d22);font-family:var(--hb-font-ui,system-ui,sans-serif);box-shadow:0 30px 80px -30px rgba(0,0,0,.55),0 0 0 1px rgba(0,0,0,.04)}',
    '@supports ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))) and (background:color-mix(in srgb,red,blue)){.hbs{background:color-mix(in srgb,var(--hb-surface,#fff) 84%,transparent);-webkit-backdrop-filter:blur(18px) saturate(1.5);backdrop-filter:blur(18px) saturate(1.5)}}',
    '.hbs[hidden],.hbs [hidden]{display:none!important}',
    '.hbs--sbalene{height:auto!important;min-height:0;resize:none}',
    '.hbs--sbalene>:not(.hbs__lista){display:none!important}',
    '.hbs__lista{flex:none;display:flex;align-items:center;gap:4px;padding:6px 6px 6px 12px;border-top:3px solid var(--hb-primary,#3b6fd8);border-bottom:1px solid var(--hb-line,rgba(0,0,0,.1));cursor:grab;user-select:none;touch-action:none}',
    '.hbs-tah .hbs__lista{cursor:grabbing}',
    '.hbs__titul{flex:1;min-width:0;font-weight:700;font-size:.9rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.hbs__titul small{margin-left:6px;font-weight:500;color:var(--hb-ink-3,#6b7280);font-size:.72rem}',
    '.hbs__b{flex:none;display:grid;place-items:center;width:30px;height:30px;padding:0;border:0;border-radius:8px;background:transparent;color:var(--hb-ink-2,#444);font:15px/1 system-ui,sans-serif;cursor:pointer}',
    '.hbs__b:hover,.hbs__b:focus-visible{background:var(--hb-surface-2,rgba(0,0,0,.06));color:var(--hb-ink,#111)}',
    '.hbs__b:focus-visible{outline:2px solid var(--hb-primary,#3b6fd8);outline-offset:1px}',
    '.hbs__b[aria-pressed="true"]{background:var(--hb-primary,#3b6fd8);color:#fff}',
    '.hbs__b.hbs--toci{animation:hbs-toc 1s linear infinite}',
    '@keyframes hbs-toc{to{transform:rotate(360deg)}}',
    '.hbs__karty{flex:none;display:flex;gap:6px;padding:8px 10px;overflow-x:auto;scrollbar-width:thin;border-bottom:1px solid var(--hb-line,rgba(0,0,0,.1))}',
    '.hbs__karta{flex:none;display:flex;align-items:center;gap:5px;height:28px;padding:0 10px;border:1px solid var(--hb-line-strong,rgba(0,0,0,.16));border-radius:999px;background:transparent;color:var(--hb-ink-2,#444);font:600 .74rem/1 inherit;white-space:nowrap;cursor:pointer}',
    '.hbs__karta[aria-selected="true"]{border-color:var(--hb-primary,#3b6fd8);background:var(--hb-primary,#3b6fd8);color:#fff}',
    '.hbs__karta i{font-style:normal;min-width:16px;padding:1px 4px;border-radius:8px;background:var(--hb-primary,#3b6fd8);color:#fff;font-size:.66rem;text-align:center}',
    '.hbs__karta[aria-selected="true"] i{background:#fff;color:var(--hb-primary,#3b6fd8)}',
    '.hbs__karta--chyba{border-style:dashed}',
    '.hbs__filtr{flex:none;margin:8px 10px 0;padding:6px 10px;border:1px solid var(--hb-line,rgba(0,0,0,.12));border-radius:10px;background:var(--hb-surface-2,rgba(0,0,0,.03));color:inherit;font:inherit;font-size:.8rem}',
    '.hbs__telo{flex:1;min-height:0;overflow-y:auto;padding:8px 10px 12px;scrollbar-width:thin}',
    '.hbs__stav{margin:6px 0;padding:8px 10px;border:1px dashed var(--hb-line-strong,rgba(0,0,0,.2));border-radius:10px;font-size:.76rem;color:var(--hb-ink-3,#666)}',
    '.hbs__pol{position:relative;display:grid;grid-template-columns:1fr auto;gap:2px 10px;margin:0 0 8px;padding:9px 11px 8px;border:1px solid var(--hb-line,rgba(0,0,0,.1));border-radius:12px;background:var(--hb-surface,#fff)}',
    '.hbs__pol--nove{border-color:var(--hb-primary,#3b6fd8);box-shadow:inset 3px 0 0 var(--hb-primary,#3b6fd8)}',
    '.hbs__hlava{grid-column:1/-1;display:flex;align-items:baseline;gap:6px;min-width:0;font-size:.74rem;color:var(--hb-ink-3,#666)}',
    '.hbs__autor{font-weight:700;color:var(--hb-ink,#111);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:55%}',
    '.hbs__ucet{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1}',
    '.hbs__cas{flex:none;margin-left:auto}',
    '.hbs__text{grid-column:1;margin:3px 0 0;font-size:.84rem;line-height:1.42;white-space:pre-line;overflow-wrap:anywhere;color:var(--hb-ink,#111)}',
    '.hbs__text strong{display:block;margin-bottom:2px;font-size:.88rem}',
    '.hbs__obr{grid-column:2;grid-row:2/span 2;width:72px;height:72px;margin-top:3px;border-radius:8px;object-fit:cover;background:var(--hb-surface-2,#eee)}',
    '.hbs__pol--citlive .hbs__obr{filter:blur(10px)}',
    '.hbs__pol--citlive .hbs__obr:hover{filter:none}',
    '.hbs__pata{grid-column:1/-1;display:flex;align-items:center;gap:10px;margin-top:4px;font-size:.72rem;color:var(--hb-ink-3,#666)}',
    '.hbs__pata a{margin-left:auto;color:var(--hb-link,var(--hb-primary,#3b6fd8));font-weight:600;text-decoration:none}',
    '.hbs__pata a:hover,.hbs__pata a:focus-visible{text-decoration:underline}',
    '.hbs__zdroj{white-space:nowrap}',
    '.hbs__vic{display:block;width:100%;margin:4px 0 0;padding:8px;border:1px solid var(--hb-line,rgba(0,0,0,.12));border-radius:10px;background:transparent;color:var(--hb-ink-2,#444);font:600 .76rem/1 inherit;cursor:pointer}',
    '.hbs__nast{flex:1;min-height:0;overflow-y:auto;padding:10px 12px 14px;font-size:.8rem}',
    '.hbs__nast[hidden]{display:none}',
    '.hbs__nast h3{margin:10px 0 6px;font-size:.78rem;text-transform:uppercase;letter-spacing:.06em;color:var(--hb-ink-3,#666)}',
    '.hbs__radek{display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid var(--hb-line,rgba(0,0,0,.08))}',
    '.hbs__radek span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.hbs__radek small{color:var(--hb-ink-3,#777)}',
    '.hbs__pridat{display:flex;gap:6px;margin-top:6px}',
    '.hbs__pridat input{flex:1;min-width:0;padding:7px 10px;border:1px solid var(--hb-line-strong,rgba(0,0,0,.2));border-radius:10px;background:var(--hb-surface,#fff);color:inherit;font:inherit}',
    '.hbs__tl{padding:7px 12px;border:1px solid var(--hb-primary,#3b6fd8);border-radius:10px;background:var(--hb-primary,#3b6fd8);color:#fff;font:600 .78rem/1 inherit;cursor:pointer}',
    '.hbs__tl--tichy{border-color:var(--hb-line-strong,rgba(0,0,0,.2));background:transparent;color:inherit}',
    '.hbs__napoveda{margin:6px 0 0;color:var(--hb-ink-3,#666);line-height:1.45}',
    '.hbs__napoveda code{font-size:.74rem}',
    '.hbs__vysledek{margin-top:6px;min-height:1.2em;color:var(--hb-ink-2,#444)}',
    '@media (max-width:600px){.hbs{left:6px!important;right:6px!important;top:auto!important;bottom:6px!important;width:auto!important;height:72vh!important;resize:none}.hbs-btn{right:10px;bottom:10px}html:has(.hbx-ai-spoustec:not([hidden])) .hbs-btn{right:70px}}',
    '@media print{.hbs,.hbs-btn{display:none!important}}',
    '@media (prefers-reduced-motion:reduce){.hbs__b.hbs--toci{animation:none}}'
  ].join('\n');

  function pridejStyl() {
    if (document.getElementById('hbs-styl')) return;
    var s = el('style'); s.id = 'hbs-styl'; s.textContent = CSS;
    (document.head || html).appendChild(s);
  }

  /* ---------------------------- okno ----------------------------------- */
  var okno, telo, karty, filtr, nastPanel, tlacitko, bObnov, bPin, bNast;
  var hledat = '';
  var limit = 40;

  function tlac(ikona, popis, fn) {
    var b = el('button', 'hbs__b', ikona);
    b.type = 'button'; b.title = popis; b.setAttribute('aria-label', popis);
    b.addEventListener('click', fn);
    return b;
  }

  function postavOkno() {
    okno = el('section', 'hbs');
    okno.setAttribute('role', 'dialog');
    okno.setAttribute('aria-label', 'Sítě – novinky z dalších sociálních sítí');
    okno.hidden = true;

    var lista = el('div', 'hbs__lista');
    var tit = el('div', 'hbs__titul', '📡 Sítě');
    tit.appendChild(el('small', null, 'jen čtení'));
    bObnov = tlac('⟳', 'Zkontrolovat teď', function () { obnovVse(true); });
    bNast = tlac('⚙', 'Zdroje a nastavení', function () { prepniNastaveni(); });
    bPin = tlac('📌', 'Připnout (okno zůstane otevřené i po obnovení stránky)', function () {
      stav.pripnuto = !stav.pripnuto; ulozOkno(); bPin.setAttribute('aria-pressed', String(stav.pripnuto));
    });
    bPin.setAttribute('aria-pressed', String(!!stav.pripnuto));
    var bSbal = tlac('▁', 'Sbalit do lišty', function () { okno.classList.toggle('hbs--sbalene'); });
    var bZav = tlac('×', 'Zavřít (Shift+N)', function () { zavri(); });
    lista.append(tit, bObnov, bNast, bPin, bSbal, bZav);
    lista.addEventListener('dblclick', function (e) { if (!e.target.closest('button')) okno.classList.toggle('hbs--sbalene'); });

    karty = el('div', 'hbs__karty'); karty.setAttribute('role', 'tablist');
    filtr = el('input', 'hbs__filtr');
    filtr.type = 'search'; filtr.placeholder = 'Hledat v načtených…';
    filtr.addEventListener('input', function () { hledat = filtr.value.trim().toLowerCase(); kresliPolozky(); });
    telo = el('div', 'hbs__telo'); telo.setAttribute('aria-live', 'polite');
    nastPanel = el('div', 'hbs__nast'); nastPanel.hidden = true;

    okno.append(lista, karty, filtr, telo, nastPanel);
    document.body.appendChild(okno);
    tahani(okno, lista);
    if (window.ResizeObserver) {
      var t = null;
      new ResizeObserver(function () {
        if (okno.hidden || okno.classList.contains('hbs--sbalene')) return;
        clearTimeout(t);
        t = setTimeout(function () {
          var r = okno.getBoundingClientRect();
          if (r.width > 100 && r.height > 100) { stav.w = Math.round(r.width); stav.h = Math.round(r.height); ulozOkno(); }
        }, 300);
      }).observe(okno);
    }
  }

  function pravyPruh() { var v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hb-pravy-pruh')); return isFinite(v) ? v : 0; }
  function umisti() {
    var w = Math.min(stav.w || 440, window.innerWidth - 16);
    var h = Math.min(stav.h || 620, window.innerHeight - 16);
    var pruh = pravyPruh();   // pruh nástrojů u pravé hrany – okno se otevírá vlevo od něj
    var x = stav.x == null ? window.innerWidth - w - 16 - pruh : stav.x;
    var y = stav.y == null ? Math.max(8, window.innerHeight - h - 68) : stav.y;
    x = Math.max(Math.min(x, window.innerWidth - pruh - 8 - w), 8 - w + 120);
    y = Math.min(Math.max(y, 8), window.innerHeight - 40);
    okno.style.width = w + 'px'; okno.style.height = h + 'px';
    okno.style.left = x + 'px'; okno.style.top = y + 'px';
  }

  function tahani(o, lista) {
    lista.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || e.target.closest('button, a, input')) return;
      e.preventDefault();
      var r = o.getBoundingClientRect();
      var dx = e.clientX - r.left, dy = e.clientY - r.top;
      html.classList.add('hbs-tah');
      try { lista.setPointerCapture(e.pointerId); } catch (err) { /* starší prohlížeč */ }
      function pohyb(ev) {
        o.style.left = Math.round(ev.clientX - dx) + 'px';
        o.style.top = Math.round(ev.clientY - dy) + 'px';
      }
      function konec() {
        lista.removeEventListener('pointermove', pohyb);
        lista.removeEventListener('pointerup', konec);
        lista.removeEventListener('pointercancel', konec);
        html.classList.remove('hbs-tah');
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

  function otevri() {
    if (!okno) postavOkno();
    okno.hidden = false;
    stav.otevreno = true; ulozOkno();
    umisti();
    prekresli();
    obnovVse(false);
  }
  function zavri() {
    if (!okno) return;
    oznacVideno(idsKarty());
    okno.hidden = true;
    stav.otevreno = false; ulozOkno();
    prekresli();
  }
  function prepni() { (okno && !okno.hidden) ? zavri() : otevri(); }

  function idsKarty() {
    return zdroje.filter(function (z) { return z.zap && (stav.karta === 'vse' || stav.karta === z.id); })
      .map(function (z) { return z.id; });
  }

  function prekresli() {
    var celkem = zdroje.reduce(function (s, z) { return s + (z.zap ? noveV(z) : 0); }, 0);
    if (tlacitko) {
      tlacitko.querySelector('b').textContent = celkem ? String(celkem > 99 ? '99+' : celkem) : '';
      tlacitko.title = celkem ? 'Sítě: ' + celkem + ' nových (Shift+N)' : 'Sítě (Shift+N)';
      tlacitko.hidden = !nast.tlacitko && !celkem;
    }
    if (!okno || okno.hidden) return;
    kresliKarty();
    if (nastPanel.hidden) kresliPolozky();
    var toci = Object.keys(bezi).length > 0;
    bObnov.classList.toggle('hbs--toci', toci);
  }

  function kresliKarty() {
    karty.textContent = '';
    var akt = zdroje.filter(function (z) { return z.zap; });
    if (stav.karta !== 'vse' && !akt.some(function (z) { return z.id === stav.karta; })) stav.karta = 'vse';
    function karta(id, text, nove, chyba) {
      var b = el('button', 'hbs__karta' + (chyba ? ' hbs__karta--chyba' : ''), text);
      b.type = 'button'; b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(stav.karta === id));
      if (chyba) b.title = 'Chyba: ' + chyba;
      if (nove) b.appendChild(el('i', null, String(nove)));
      b.addEventListener('click', function () {
        oznacVideno(idsKarty());
        stav.karta = id; ulozOkno(); limit = 40;
        telo.scrollTop = 0;
        prekresli();
      });
      karty.appendChild(b);
    }
    var vse = akt.reduce(function (s, z) { return s + noveV(z); }, 0);
    karta('vse', 'Vše', vse);
    akt.forEach(function (z) { karta(z.id, z.ikona + ' ' + z.nazev, noveV(z), cache[z.id] && cache[z.id].chyba); });
  }

  function nakresliStav() { if (okno && !okno.hidden) prekresli(); else if (tlacitko) prekresli(); }

  function kresliPolozky() {
    var ids = idsKarty();
    var podle = {};
    zdroje.forEach(function (z) { podle[z.id] = z; });
    var vse = [];
    var chyby = [];
    var videl = {};
    ids.forEach(function (id) {
      var c = cache[id];
      if (!c) return;
      if (c.chyba) chyby.push(podle[id].nazev + ': ' + c.chyba);
      (c.polozky || []).forEach(function (p) {
        if (videl[p.id]) return;                // stejný příspěvek ve dvou kanálech jen jednou
        videl[p.id] = true;
        vse.push({ p: p, z: podle[id] });
      });
    });
    vse.sort(function (a, b) { return b.p.cas - a.p.cas; });
    if (hledat) vse = vse.filter(function (x) { return (x.p.text + ' ' + x.p.autor + ' ' + x.p.ucet).toLowerCase().indexOf(hledat) !== -1; });

    telo.textContent = '';
    if (!ids.length) {
      telo.appendChild(el('div', 'hbs__stav', 'Žádný zdroj není zapnutý. Otevři ⚙ a nějaký zapni nebo přidej.'));
      return;
    }
    chyby.forEach(function (t) { telo.appendChild(el('div', 'hbs__stav', '⚠ ' + t)); });
    if (!vse.length) {
      telo.appendChild(el('div', 'hbs__stav', Object.keys(bezi).length ? 'Načítám…' : (hledat ? 'Nic neodpovídá hledání.' : 'Zatím nic.')));
      return;
    }
    var frag = document.createDocumentFragment();
    vse.slice(0, limit).forEach(function (x) { frag.appendChild(polozka(x.p, x.z, stav.karta === 'vse')); });
    telo.appendChild(frag);
    if (vse.length > limit) {
      var v = el('button', 'hbs__vic', 'Zobrazit další (' + (vse.length - limit) + ')');
      v.type = 'button';
      v.addEventListener('click', function () { limit += 40; kresliPolozky(); });
      telo.appendChild(v);
    }
  }

  function polozka(p, z, ukazZdroj) {
    var nove = p.cas > (videno[z.id] || 0);
    var a = el('article', 'hbs__pol' + (nove ? ' hbs__pol--nove' : '') + (p.citlive ? ' hbs__pol--citlive' : ''));
    var hl = el('div', 'hbs__hlava');
    hl.append(el('span', 'hbs__autor', p.autor || z.nazev), el('span', 'hbs__ucet', p.ucet || ''));
    var c = el('span', 'hbs__cas', relativne(p.cas));
    if (p.cas) c.title = new Date(p.cas).toLocaleString('cs-CZ');
    hl.appendChild(c);
    a.appendChild(hl);

    var t = el('p', 'hbs__text');
    var text = p.text || '';
    if (p.titulek && text.indexOf(p.titulek) === 0) {
      t.appendChild(el('strong', null, p.titulek));
      text = text.slice(p.titulek.length).trim();
    }
    t.appendChild(document.createTextNode(zkrat(text, 420)));
    a.appendChild(t);

    var src = nast.obrazky && p.obrazek && bezpecnaUrl(p.obrazek);
    if (src) {
      var img = el('img', 'hbs__obr');
      img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      img.src = src;
      img.addEventListener('error', function () { img.remove(); });
      a.appendChild(img);
    }

    var pata = el('div', 'hbs__pata');
    if (ukazZdroj) pata.appendChild(el('span', 'hbs__zdroj', z.ikona + ' ' + z.nazev));
    if (p.pozn) pata.appendChild(el('span', null, p.pozn));
    var o = el('a', null, 'originál ↗');
    o.href = bezpecnaUrl(p.odkaz);
    o.target = '_blank'; o.rel = 'noopener noreferrer';
    pata.appendChild(o);
    a.appendChild(pata);
    return a;
  }

  /* -------------------------- nastavení -------------------------------- */
  function prepniNastaveni(zap) {
    var ukaz = zap == null ? nastPanel.hidden : zap;
    nastPanel.hidden = !ukaz;
    telo.hidden = ukaz; filtr.hidden = ukaz; karty.hidden = ukaz;
    bNast.setAttribute('aria-pressed', String(ukaz));
    if (ukaz) kresliNastaveni(); else prekresli();
  }

  function kresliNastaveni() {
    var n = nastPanel;
    n.textContent = '';
    n.appendChild(el('h3', null, 'Zdroje'));
    zdroje.forEach(function (z, i) {
      var r = el('label', 'hbs__radek');
      var cb = el('input'); cb.type = 'checkbox'; cb.checked = !!z.zap;
      cb.addEventListener('change', function () { z.zap = cb.checked; ulozZdroje(); if (z.zap) obnov(z, true); });
      var s = el('span', null, z.ikona + ' ' + z.nazev + ' ');
      s.appendChild(el('small', null, TYPY[z.typ] || z.typ));
      var c = cache[z.id];
      if (c && c.chyba) { s.title = c.chyba; s.appendChild(el('small', null, ' · ⚠ ' + c.chyba)); }
      var nahoru = tlac('↑', 'Posunout výš', function (e) { e.preventDefault(); if (i > 0) { zdroje.splice(i - 1, 0, zdroje.splice(i, 1)[0]); ulozZdroje(); kresliNastaveni(); } });
      var smaz = tlac('🗑', 'Odebrat zdroj', function (e) {
        e.preventDefault();
        zdroje.splice(i, 1); delete cache[z.id]; delete videno[z.id];
        ulozZdroje(); uloz('cache', cache); uloz('videno', videno); kresliNastaveni();
      });
      r.append(cb, s, nahoru, smaz);
      n.appendChild(r);
    });

    n.appendChild(el('h3', null, 'Přidat zdroj'));
    var box = el('div', 'hbs__pridat');
    var inp = el('input'); inp.type = 'text'; inp.placeholder = 'Vlož adresu…';
    var pr = el('button', 'hbs__tl', 'Přidat'); pr.type = 'button';
    box.append(inp, pr);
    n.appendChild(box);
    var vys = el('div', 'hbs__vysledek');
    n.appendChild(vys);
    var nap = el('p', 'hbs__napoveda');
    nap.innerHTML = 'Rozumím těmto adresám:<br>' +
      '• Mastodon instance: <code>witter.cz</code> (místní časová osa)<br>' +
      '• Mastodon štítek: <code>https://mastodonczech.cz/tags/praha</code><br>' +
      '• Mastodon účet: <code>https://witter.cz/@nekdo</code><br>' +
      '• Bluesky kanál: <code>https://bsky.app/profile/…/feed/…</code><br>' +
      '• Bluesky účet: <code>https://bsky.app/profile/denikn.cz</code><br>' +
      '• Bluesky hledání: <code>bsky: okoun</code> (Bluesky ho občas bez přihlášení blokuje)<br>' +
      '• Lemmy komunita: <code>https://lemmy.world/c/czech</code><br>' +
      '• Bílé myši: <code>bilemysi.cz</code> (živá doupata)<br>' +
      '• Discourse fórum: <code>https://forum.…/latest.rss</code><br>' +
      '• cokoli jiného zkusím jako RSS/Atom (diskuse, blogy, zprávy).';
    n.appendChild(nap);
    function pridej() {
      var z = rozpoznej(inp.value);
      if (!z) { vys.textContent = 'Tomu nerozumím – vlož celou adresu.'; return; }
      z.id = 'z' + Date.now().toString(36);
      z.zap = true;
      vys.textContent = 'Zkouším: ' + (TYPY[z.typ] || z.typ) + ' …';
      pr.disabled = true;
      nactiZdroj(z).then(function (pol) {
        delete z.zkusit;
        zdroje.push(z); ulozZdroje();
        cache[z.id] = { cas: Date.now(), polozky: pol.slice(0, MAX_POLOZEK) };
        videno[z.id] = 0;                           // vše z nového zdroje ukaž jako nové
        uloz('cache', cache); uloz('videno', videno);
        vys.textContent = '✓ Přidáno: ' + z.nazev + ' (' + pol.length + ' položek)';
        inp.value = '';
        kresliNastaveni();
      }, function (e) {
        vys.textContent = '✗ Nejde načíst (' + (TYPY[z.typ] || z.typ) + '): ' + e.message +
          (z.typ === 'mastodon-mistni' ? '. Je-li to běžný web, vlož adresu jeho RSS.' : '');
      }).then(function () { pr.disabled = false; });
    }
    pr.addEventListener('click', pridej);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') pridej(); });

    n.appendChild(el('h3', null, 'Chování'));
    var ri = el('label', 'hbs__radek');
    var sel = el('select');
    [5, 10, 15, 30, 60, 0].forEach(function (m) {
      var o = el('option', null, m ? 'každých ' + m + ' min' : 'jen ručně (⟳)');
      o.value = String(m); if (m === nast.interval) o.selected = true;
      sel.appendChild(o);
    });
    sel.addEventListener('change', function () { nast.interval = +sel.value; uloz('nastaveni', nast); planuj(); });
    ri.append(el('span', null, 'Kontrolovat novinky'), sel);
    n.appendChild(ri);
    function prepinac(klic, text) {
      var r = el('label', 'hbs__radek');
      var cb = el('input'); cb.type = 'checkbox'; cb.checked = !!nast[klic];
      cb.addEventListener('change', function () { nast[klic] = cb.checked; uloz('nastaveni', nast); prekresli(); });
      r.append(cb, el('span', null, text));
      n.appendChild(r);
    }
    prepinac('obrazky', 'Ukazovat náhledy obrázků');
    prepinac('tlacitko', 'Tlačítko 📡 vpravo dole (bez něj jen Shift+N; při novinkách se ukáže)');

    var dole = el('div', 'hbs__pridat');
    var reset = el('button', 'hbs__tl hbs__tl--tichy', 'Vrátit výchozí zdroje'); reset.type = 'button';
    reset.addEventListener('click', function () {
      zdroje = VYCHOZI.map(function (z) { return Object.assign({}, z); });
      cache = {}; videno = {};
      ulozZdroje(); uloz('cache', cache); uloz('videno', videno);
      kresliNastaveni();
    });
    var hotovo = el('button', 'hbs__tl', 'Hotovo'); hotovo.type = 'button';
    hotovo.addEventListener('click', function () { prepniNastaveni(false); obnovVse(false); });
    dole.append(reset, hotovo);
    n.appendChild(dole);
    n.appendChild(el('p', 'hbs__napoveda', 'Verze ' + VERZE + (gmx ? '' : ' · Pozor: správce skriptů nepovolil GM_xmlhttpRequest, takže RSS zdroje nejspíš nepůjdou.')));
  }
  function ulozZdroje() { uloz('zdroje', zdroje); }

  /* --------------------------- plánování ------------------------------- */
  var casovac = null;
  function planuj() {
    clearInterval(casovac);
    if (!nast.interval) return;
    nast.interval = Math.max(MIN_INTERVAL, nast.interval);
    casovac = setInterval(function () {
      if (document.visibilityState === 'visible') obnovVse(false);
    }, 60000);                                  // obnov() sám pozná, co už je staré
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && nast.interval) obnovVse(false);
  });

  /* ----------------------------- start --------------------------------- */
  function postavTlacitko() {
    tlacitko = el('button', 'hbs-btn');
    tlacitko.type = 'button';
    tlacitko.append(el('span', 'hbs-btn__ikona', '📡'), el('span', 'hbs-btn__popis', ' Sítě'), el('b'));
    tlacitko.addEventListener('click', prepni);
    doLisy(tlacitko, 50);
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
    // SvelteKit občas přestaví <body> – vrátíme se zpátky
    doLisy(tlacitko, 50);
    if (okno && !okno.isConnected) document.body.appendChild(okno);
    if (!document.getElementById('hbs-styl')) pridejStyl();
  }

  // zachytávání na window: Shift+N nesmí zároveň spustit „N = napsat“ z doplňku kapybara+
  window.addEventListener('keydown', function (e) {
    if (!prihlasenBezi()) return;               // jen pro přihlášené
    var t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) {
      if (e.key === 'Escape' && okno && okno.contains(t) && !nastPanel.hidden) prepniNastaveni(false);
      return;
    }
    if (e.key === 'N' && e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) { e.preventDefault(); e.stopImmediatePropagation(); prepni(); }
    else if (e.key === 'Escape' && okno && !okno.hidden && !nastPanel.hidden) { e.stopImmediatePropagation(); prepniNastaveni(false); }
  }, true);
  window.addEventListener('resize', function () { if (okno && !okno.hidden) umisti(); });

  function start() {
    pridejStyl();
    postavTlacitko();
    html.setAttribute('data-hbx-site', VERZE);
    prekresli();
    planuj();
    if (stav.otevreno && stav.pripnuto) otevri();
    else if (nast.interval) setTimeout(function () { obnovVse(false); }, 4000);  // ať Okoun načte první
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
      if (branaZamceno) { branaZamceno = false; html.removeAttribute('data-hbx-odhlaseno-hbs'); }
      if (!branaBezi) { branaBezi = true; start(); }
    } else if (branaBezi && !branaZamceno) {
      branaZamceno = true;
      html.setAttribute('data-hbx-odhlaseno-hbs', '');
      try { if (okno && !okno.hidden) zavri(); } catch (e) { /* nic */ }
    }
  }
  (function () {
    var st = document.createElement('style');
    st.textContent = 'html[data-hbx-odhlaseno-hbs] [class^="hbs"],html[data-hbx-odhlaseno-hbs] [class*=" hbs"]{display:none!important}';
    (document.head || document.documentElement).appendChild(st);
  })();
  function prihlasenBezi() { return branaBezi && !branaZamceno; }
  function spustBranu() { brana(); setInterval(brana, 3000); }
  if (document.body) spustBranu();
  else document.addEventListener('DOMContentLoaded', spustBranu);
})();
