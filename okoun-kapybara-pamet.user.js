// ==UserScript==
// @name         Okoun kapybara · Paměť (hledání podle významu)
// @namespace    okoun-kapybara-pamet
// @version      0.5.0
// @description  Osobní paměť čtenáře Okouna: veřejné kluby, které si přečteš, si prohlížeč pamatuje podle významu – souvislosti napříč kluby, dlouhé memy, synonyma okounštiny. Jen pro tebe, nic nesdílí. chytré hledání ve veřejných klubech uložených v tvém prohlížeči. Navenek obyčejné pole, uvnitř význam (volitelně neuronový model v prohlížeči), okounština z Okopædie a sdělení obrázků. ≈ podobné, ⟿ proměny v čase. Nic neodesílá, kluby s omezeným přístupem vynechává.
// @match        https://kapybara.okoun.cz/*
// @match        https://www.okoun.cz/*
// @match        https://okoun.cz/*
// @run-at       document-idle
// @grant        none
// @noframes
// @homepageURL  https://github.com/trendspotter/okoun-cz
// @updateURL    https://raw.githubusercontent.com/trendspotter/okoun-cz/main/okoun-kapybara-pamet.user.js
// @downloadURL  https://raw.githubusercontent.com/trendspotter/okoun-cz/main/okoun-kapybara-pamet.user.js
// ==/UserScript==

/*
  CO TO JE
  Samostatný doplněk k okoun-kapybara.css (nezávislý na kapybara+, AI,
  Sítích i Mapě). „Cedník významů“: z obsahu klubů vycedí to, co hledáš,
  i když to neumíš přesně pojmenovat.

  JAK TO FUNGUJE
  - Paměť: příspěvky z veřejných klubů, které čteš (a kluby, které si
    tlačítkem „Nasát klub“ necháš projít stránku po stránce do historie),
    se ukládají do databáze TVÉHO prohlížeče (IndexedDB). Nic se nikam
    neposílá; jediné, co doplněk stahuje, jsou stránky Okouna samotného.
  - Význam slov si prohlížeč spočítá sám z textů v paměti: slova, která
    chodí ve stejném okolí (rajčata – sadba – skleník), mají blízký
    „otisk“. Žádný velký model, žádná cizí služba; funguje i ve starším
    Firefoxu (115 ESR).
  - 🧠 Porozumění (volitelné, doporučené): neuronový vícejazyčný model
    multilingual-e5-small poběží přímo v prohlížeči na samostatné stránce
    projektu motor/pamet-motor.html (skrytý rám, nebo malé okno, když
    Okoun rám nepustí). Stáhne se jednou (~120 MB) z Hugging Face, pak
    počítá offline. Rozumí parafrázím, synonymům, slovenštině, překlepům.
    Otisky příspěvků se počítají na pozadí („prohlubování“) a ukládají.
  - Hledání spojuje síta: podle významu (model, jinak otisky slov) a podle
    slov (BM25, české tvary sjednocené stemmerem, s háčky i bez).
  - ⟿ Proměny v čase: nálezy po obdobích, u každého slova, která se k myšlence
    tehdy pojila (co přibylo, co ustoupilo), a řetěz příspěvků, kde každý
    další je blízko předchozímu. „Posun významu slova“: s čím se hlavní
    slovo dotazu pojilo v kterém období (z celé paměti).
  - Cedník: nabídne příbuzná slova z tvé paměti (klik = přidat, – =
    vyloučit), nálezy roztřídí do proudů (podtémat, která najde sám),
    👍 „víc takových“ a 👎 „méně takových“ hledání doladí.
  - ≈ u příspěvku: podobné příspěvky napříč klubem a lety.
  - 0.3: navenek obyčejné hledací pole (hledá už při psaní, doplní
    rozepsané slovo, -slovo vyloučí), uvnitř skryté vrstvy:
    · okounština: 157 pojmů z Okopædie (pixy.cz/okoun, © pixycz) – vlastní
      krátká shrnutí; „hádka“ najde i „flejm“, v nálezech podtržené
      s vysvětlivkou, modelu se k textu připíše význam pojmů,
    · obrázky: sdělení z popisku, názvu souboru a ohlasů (co na obrázek
      odpověděli ostatní); dotaz na „fotky…“ dá přednost příspěvkům
      s obrázky; volitelně 👁 druhý model (vit-gpt2, ~250 MB) popíše,
      co na obrázku je, a otisk příspěvku se přepočítá.
  - 0.4: paměť napříč kluby:
    · 🌍 Pomalé pročítání (Atlas, ve výchozím stavu vypnuté): doplněk
      si v klidném tempu čte veřejné kluby tak, jak by je četl člověk –
      nejdřív pár stránek z různých let, pak klub po klubu. Ohleduplně
      k Okounu: nejvýš 1 stránka za 2 s, jen v jedné kartě, jen když je
      prohlížeč otevřený, s limitem místa na disku; pak už jen dočítá
      novinky. Kdykoli jde pozastavit ⏸ a paměť smazat.
  - 0.5.0: významy, ne jen slova. Ustálená spojení (dvě slova, která spolu
    chodí mnohem častěji než náhodou a psali je aspoň 3 lidé) jsou v paměti
    jeden pojem s vlastním otiskem; „prodlužovací pes“ tak nekazí psa
    zvíře a hledá se jako celek („výraz …“). Slovo, které se v různých
    částech Okouna říká v různých souvislostech (pes: veterinář, štěně ×
    kabel, zásuvka), dostane dva významy; hledání význam vybere podle
    ostatních slov dotazu nebo klikem („pes v souvislosti …“), příspěvky
    v jiném významu jdou níž. Jen oborová slova (ne „hlavně“, „dlouho“).
    Slovník: Významy na Okounu (každý s během let a kluby), ustálená
    spojení slova, na úvodu Ustálená spojení Okouna a Slova s více významy.
  - 0.4.7: z indexu i memů pryč HTML značky a entity (&nbsp;…), čáry
    a řady znaků (-----, *****, ======), natažená písmena a opakované
    slabiky („Jóóóóó“ = „Jó“, „hahahaha“ = „haha“). Nové tlačítko
    ⚙ Údržba → 🧹 Přepočítat memy a slovník; po aktualizaci se memy
    jednou přepočítají samy. Adresy se poznají i bez http a www podle
    tvaru (youtu.be/…, idnes.cz/…, seznam.cz), konec věty bez mezery
    („pes.To je“) za adresu nepovažuje.
    Pravidla indexování (schvalovaná sada): anglická a slovenská spojovací
    slova a smajlíky „xD“ pryč; kódy/ID jen od 6 znaků se 3+ číslicemi
    (covid19, win7 zůstanou); stejné slovo vícekrát za sebou = jednou;
    řádky se starou citací „>“ pryč (text si nově pamatuje konce řádků);
    podpisy (stejný závěr ≥ 5 příspěvků a ≥ třetiny autorových) pryč –
    pamatují se jen otisky; stejný příspěvek od stejného autora ve stejném
    klubu jednou; drobné překlepy (1 písmeno, slova od 5 písmen) – „čtu i
    jako“ správný tvar, správný dotaz najde i vzácné překlepy.
    Atlas a pata okna při pročítání už neproblikávají: mění se jen čísla
    a texty, výběr místa (GB) i tlačítka zůstávají a dají se ovládat.
    Úsporný formát (celý Okoun ≈ 4 GB): ukládá se vyčištěný text do 1000
    znaků, přesné otisky jen pro živou paměť, hloubka má 4bitové; při plném
    limitu se rovnoměrně ztenčuje (osmina příspěvků na 280 znaků), Atlas
    ukazuje skutečnou velikost Paměti zvlášť od celého webu. Jednorázové
    zeštíhlení už uložené paměti bez stahování. Kluby ze složky „Kluby do
    odpadu“ a boti (jméno, šablona, holé odkazy) se nečtou ani neindexují.
    Hledání: nejdřív příspěvky se všemi slovy dotazu, pak část, pak jen
    podobné; doplněná slova nález samy nevyvolají, „nic přesného“.
  - 0.4.6: chytřejší Memy – ne četnost, ale „memovost“: pryč adresy a
    odkazy a běžná česká spojení („vzhledem k tomu“); váží se pointa
    (obrat uzavírá větu = hláška), nosné vzácné slovo, zrod, vlny
    a návraty po letech, obměny (stejná kostra, jiné slovo) a okounština.
    Memy se jednou přepočítají z celé paměti. Čistší index: z adresy
    zůstane jen jméno webu, e-maily, @přezdívky, kódy a ID se neindexují.
  - 0.4.5: "pojem v uvozovkách" se hledá jako celek: slova musí být po
    sobě (v jakémkoli tvaru, ověří se v textu), jednotlivá slova body
    nedostanou; k pojmu se přidají obdoby z vestavěného slovníčku
    ustálených spojení („poslední dobou“ = v poslední době, nedávno…)
    a model dostane pojem i s obdobami.
  - 0.4.4: rozbité mezery („jduna ve čeři“ = „jdu na večeři“): Paměť si
    z textů vede slovník tvarů a úseky s mezerami na divných místech
    znovu rozdělí na běžná slova; opravená slova připíše k příspěvku
    i k dotazu („čtu i jako …“) a pošle je i modelu. Úlomky slov
    nenabízí v „hledám i“.
  - 0.4.2: připravená na přestěhování Okouna na www.okoun.cz (běží na
    obou adresách, na starém Okounu se nespustí); ⚙ Přenos na jinou adresu
    = záloha paměti do souboru a nahrání na nové adrese.
  - 0.4.1: ještě ohleduplnější k Okounu (provozovatelé ladí ochranu před
    boty): na pozadí 6–10 s mezi stránkami (ve skryté kartě dvojnásob),
    nejvýš 2 500 stránek denně, jen lehké dotazy bez skrytého rámu; když
    Okoun ukáže ověření Cloudflare nebo odpoví 403/429/503, pročítání
    samo odpočívá (30 min → 2 h → 6 h → 24 h) a ověření nikdy neobchází. Uložené zůstává
      jen v tvém prohlížeči pro tvoje hledání – nic se nesdílí, nikam
      neodesílá ani nezveřejňuje.
    · dvě patra: živá paměť (≤300 tis. nejnovějších + aktuální klub,
      slova, proudy, čas) a hluboká paměť pro všechny příspěvky
      (384bitové otisky v RAM, přesné int8 v IndexedDB) → hledání ve
      všem a „vylovení z hloubky“.
    · Memy: obraty, které se opakují ≥3 autorům ve ≥3 klubech, s křivkou
      let, prvním výskytem a kluby (bez jmen, jen počty).
    · Slovník: slovo → jak se mu ještě říká (souvýskyt + model +
      Okopædie), od kdy, kde se říká, slova, která přišla.
    · ↪ souvisí i: nepřímé vztahy – druhý krok od nálezů k tomu, co
      s nimi souvisí, i když to slova dotazu neobsahuje.

  CO NIKDY NEDĚLÁ
  - Nečte kluby s omezeným přístupem (stejné pravidlo jako kapybara+,
    AI a Mapa; sdílený seznam hbx2-omezene) – a co z nich v paměti
    bylo, smaže. Soukromé zprávy ani nastavení nečte.
  - Nehledá podle lidí: žádné filtry ani přehledy po autorech.
  - Nic neodesílá do Okouna ani jinam.

  KLÁVESY
  - Shift+H  otevřít / zavřít Paměť
  - Enter    v poli hledání: hledat hned (jinak hledá při psaní)
  - Esc      zavřít nastavení

  Pro ostatní doplňky:
  window.dispatchEvent(new CustomEvent('hbx-pamet', { detail: { akce: 'hledej', dotaz: '…' } }))
  akce: 'otevri' | 'zavri' | 'prepni' | 'hledej'
*/

(function () {
  'use strict';

  if (window.__hbxPamet) return;
  // www.okoun.cz je zatím ještě starý Okoun; Paměť patří jen nové aplikaci (SvelteKit)
  // (stejná stráž jako kapybara+ a ostatní doplňky: nový Okoun má html[data-ui-mode])
  if (!/^(localhost$|127\.)/.test(location.hostname) && !document.documentElement.hasAttribute('data-ui-mode')) return;
  window.__hbxPamet = true;

  var VERZE = '0.5.0';
  var KLIC = 'hbx-pamet-';
  var html = document.documentElement;
  var D = 128;                  // rozměr otisku (vektoru) slova a příspěvku
  var MAX_SLOV = 60000;         // kolik nejčastějších slov dostane otisk
  var MAX_TEXT = 6000;          // znaků textu příspěvku do paměti
  var MAX_PRISPEVKU = 400000;   // strop paměti

  /* ---------------------------- úložiště ------------------------------- */
  function nacti(k, vychozi) {
    try { var v = localStorage.getItem(KLIC + k); return v == null ? vychozi : JSON.parse(v); }
    catch (e) { return vychozi; }
  }
  function uloz(k, v) {
    try { localStorage.setItem(KLIC + k, JSON.stringify(v)); } catch (e) { /* plné úložiště */ }
  }
  var nast = Object.assign({
    pamatovat: true,      // ukládat veřejné příspěvky, které čtu
    model: false,         // neuronový model (motor v prohlížeči)
    prohlubovat: true,    // počítat otisky na pozadí
    motorUrl: '',         // jiná adresa motoru (vývoj)
    cipy: true,           // ≈ u příspěvků
    tlacitko: true,
    prodleva: 6,          // s mezi stránkami při nasávání (pročítání na pozadí nejméně 6 s)
    jmena: true,          // jména autorů v nálezech
    nahledy: true,        // náhledy obrázků v nálezech
    obrazky: false,       // 👁 model se dívá i na obrázky (druhý model, ~250 MB)
    sber: false,          // 🌍 sbírat celý Okoun (Atlas)
    limitGB: 2            // kolik místa smí paměť zabrat
  }, nacti('nastaveni', {}));
  var stav = Object.assign({ otevreno: false, pripnuto: false, x: null, y: null, w: 560, h: 640, rozsah: 'klub', razeni: 'shoda', dotaz: '', pohled: 'seznam', rezim: 'hledat', slovo: '' }, nacti('okno', {}));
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
  function datum(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return '';
    return d.getDate() + '. ' + (d.getMonth() + 1) + '. ' + d.getFullYear();
  }
  function cislo(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function pocetSlovem(n, jedna, dve, pet) { return cislo(n) + ' ' + (n === 1 ? jedna : n >= 2 && n <= 4 ? dve : pet); }
  function razitko(d) {               // Date → RRRRMMDD-HHMMSS v českém čase (parametr ?f= Okouna)
    var c = {};
    new Intl.DateTimeFormat('cs-CZ', { timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
      .formatToParts(d).forEach(function (x) { c[x.type] = x.value; });
    return c.year + c.month + c.day + '-' + c.hour + c.minute + c.second;
  }
  function spi(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function chvilka() { return new Promise(function (ok) { setTimeout(ok, 0); }); }

  /* ======================================================================
     ČEŠTINA: tokeny, stop-slova, stemmer
     Lehký stemmer podle Dolamic & Savoy (2009, „light“ varianta jako
     v Lucene CzechStemmer): ubere pádové a přivlastňovací koncovky.
     Kmen se pak zbaví háčků a čárek, takže „rajčata“ = „rajcata“.
     ====================================================================== */
  var DIA = { 'á': 'a', 'č': 'c', 'ď': 'd', 'é': 'e', 'ě': 'e', 'í': 'i', 'ň': 'n', 'ó': 'o', 'ř': 'r', 'š': 's', 'ť': 't', 'ú': 'u', 'ů': 'u', 'ý': 'y', 'ž': 'z', 'ä': 'a', 'ô': 'o', 'ĺ': 'l', 'ľ': 'l', 'ŕ': 'r', 'ö': 'o', 'ü': 'u' };
  function bezDiakritiky(s) { return s.replace(/[áčďéěíňóřšťúůýžäôĺľŕöü]/g, function (c) { return DIA[c]; }); }

  var STOP = {};
  ('a aby aj ale ani ano asi az bez bude budem budes budete budou byl byla byli bylo byly bych bys byt byt ' +
   'ci clanek clanku co coz cz dalsi dnes do ho i jak jako jake jaky je jeho jej jeji jejich jen jeste jestli ji jine jiz jsem jses jsi jsme jsou jste ' +
   'k kam kde kdo kdy kdyz ke ktera ktere kteri kterou ktery ma mate me mezi mi mit mne mnou moc moje mu muj muze my na nad nam nami nas nase nasi ne nebo nebyl necht neni nez ni nic nich nim no nove novy o od ode on ona oni ono ony pak po pod podle pokud potom pouze prave pred pres pri pro proc proto protoze prvni s se si sice sve svych svym svymi ta tak take takze tam tamhle tato te tedy ten tento teto tim timto tipy to tohle toho tohoto tom tomto tomuto tu tuto tve ty tyto u uz v vam vas vase ve vice vsak vy z za zda zde ze zpet ' +
   'taky tady jo jen jenom treba proste fakt tak nejak neco nekdo nekde nekdy vsechno vsichni vsechny kazdy uplne hodne docela spis porad jeste ted pak jinak furt zase snad mozna ' +
   'http https www com jpg png gif html ' +
   // angličtina a slovenština (spojovací slova; ne ta, co jsou i česká slova: had, not, len…)
   'the and or of in on at by for with from to is are was were be been being am do does did will would can could should shall may might ' +
   'it its this that these those there their them they we our you your he she his him her i me my an as if so but than then also very just into about ' +
   'what when where who whom which how why all any some one no yes out up ' +
   'sa som si sme ste su ako alebo lebo ked ktory ktora ktore ktori tiez este pre preto nie bola bolo maju toto tieto ' +
   // smajlíky z písmen
   'xd xdd xp').split(' ').forEach(function (w) { if (w) STOP[w] = 1; });

  function konci(s, x) { return s.length >= x.length && s.slice(-x.length) === x; }
  var K5 = ['ech', 'ich', 'ích', 'ého', 'ěmi', 'emi', 'ému', 'ěte', 'ete', 'ěti', 'eti', 'ího', 'iho', 'ími', 'ímu', 'imu', 'ách', 'ata', 'aty', 'ých', 'ama', 'ami', 'ové', 'ovi', 'ými'];
  var K4 = ['em', 'es', 'ém', 'ím', 'ům', 'at', 'ám', 'os', 'us', 'ým', 'mi', 'ou'];
  var K3 = 'aeiouůyáéíýě';
  function stem(s) {
    var n = s.length, i;
    // pády
    if (n > 7 && konci(s, 'atech')) s = s.slice(0, -5);
    else if (n > 6 && (konci(s, 'ětem') || konci(s, 'etem') || konci(s, 'atům'))) s = s.slice(0, -4);
    else {
      var hotovo = false;
      if (n > 5) for (i = 0; i < K5.length; i++) if (konci(s, K5[i])) { s = s.slice(0, -3); hotovo = true; break; }
      if (!hotovo && n > 4) for (i = 0; i < K4.length; i++) if (konci(s, K4[i])) { s = s.slice(0, -2); hotovo = true; break; }
      if (!hotovo && n > 3 && K3.indexOf(s.charAt(n - 1)) >= 0) s = s.slice(0, -1);
    }
    // přivlastňovací
    n = s.length;
    if (n > 5 && (konci(s, 'ov') || konci(s, 'in') || konci(s, 'ův'))) s = s.slice(0, -2);
    // normalizace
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
    if (f.length < 2 || STOP[f] || /^\d+$/.test(f) && f.length !== 4) k = '';
    else k = stem(w);
    if (k && STOP[k]) k = '';
    if (stemCacheN > 300000) { stemCache = Object.create(null); stemCacheN = 0; }
    stemCache[w] = k; stemCacheN++;
    return k;
  }
  /* Čištění pro hledání: z adresy zůstane jen jméno webu
     („youtube.com/watch?v=dQw4w9WgXcQ“ → „youtube“), e-maily a @přezdívky
     pryč; kódy a ID (písmena smíchaná s číslicemi) se neindexují. */
  var RE_ADR_INDEX = /(?:https?:\/\/)?(?:www\.)?((?:[\w-]+\.)*([\w-]+)\.(?:cz|sk|com|org|net|eu|io|biz|info|online|shop|site|blog|news|tech|link|club|xyz|de|at|pl|ru|ua|su|uk|us|ca|au|jp|cn|fr|it|es|pt|nl|ch|hu|dk|fi|ro|bg|hr|rs|gr|lt|lv|ee|ie|tv|fm|gg|ai|cc|ws|tk|me|ly|be|gl|to|co|app|dev|gov|edu))\b(?:[\/?#]\S*)?|https?:\/\/\S+|[\w.+-]+@[\w-]+\.[\w.]+|(^|\s)@[\w-]{2,}/gi;
  /* Šum pryč: HTML kód a entity, oddělovací čáry a ASCII art (řady
     ne-písmen), přehnaně opakované znaky a slabiky zkrátí na běžný tvar
     („!!!!!!“ → „!“, „jóóóóó“ → „jó“, „hahahaha“ → „haha“). */
  var RE_HTML = /<\/?[a-z!][^<>]{0,300}>|&(?:[a-z]{2,8}|#\d{2,6}|#x[0-9a-f]{2,5});/gi;
  var RE_CARY = /[^\s0-9a-zA-ZáčďéěíňóřšťúůýžäôĺľŕöüÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]{4,}/g;
  var RE_OPAK_ZNAK = /([^\s0-9])\1{2,}/g;
  var RE_OPAK_SLAB = /([a-záčďéěíňóřšťúůýž]{1,3}?)\1{2,}/gi;
  var RE_CITACE = /(^|\n)[ \t]*(?:>|&gt;)[^\n]*/g;        // řádky se starou citací „> …“
  function odsumuj(t) {
    t = String(t || '');
    if (t.indexOf('\n') >= 0) t = t.replace(RE_CITACE, '$1');
    return t.replace(RE_HTML, ' ').replace(RE_CARY, function (m) { return /[.!?…]/.test(m) ? '. ' : ' '; })
      .replace(RE_OPAK_ZNAK, '$1').replace(RE_OPAK_SLAB, '$1$1');
  }
  /* Adresa se pozná i bez http a www (youtu.be/…, idnes.cz, seznam.cz/zpravy…).
     Konec věty bez mezery („pes.To je“, „dobře.Co“) adresa není. */
  function jeAdresa(m) {
    if (/^(?:https?:\/\/|www\.)/i.test(m) || /@/.test(m) || /[\/?#]/.test(m)) return true;
    return !/\.[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]/.test(m);
  }
  function cistyText(t) {
    t = odsumuj(t);
    if (t.indexOf('.') < 0 && t.indexOf('@') < 0 && t.indexOf('://') < 0) return t;
    return t.replace(RE_ADR_INDEX, function (m, host, jmeno, mez) {
      if (!jeAdresa(m)) return m;
      if (jmeno) return ' ' + jmeno + ' ';
      return mez != null ? mez + ' ' : ' ';
    });
  }
  function jeSum(w) {
    if (/\d/.test(w) && /[a-zá-ž]/.test(w)) {                                     // kódy, ID, hashe
      var cislic = w.replace(/\D/g, '').length;                                   // (covid19, win7, mp3 zůstanou)
      if (w.length >= 6 && cislic >= 3 || w.length >= 8 && /^[0-9a-f]+$/.test(w)) return true;
    }
    if (w.length >= 6 && /^(.)\1+$/.test(w)) return true;                          // aaaaaa
    return false;
  }
  /* Text → kmeny v pořadí (bez stop-slov). Volitelně si zapamatuje
     nejčastější podobu slova pro zobrazení (povrch). */
  function tokeny(text, povrch) {
    var out = [], pred = '';
    var m, s = cistyText(text).toLowerCase();
    RE_SLOVO.lastIndex = 0;
    while ((m = RE_SLOVO.exec(s))) {
      var w = m[0];
      if (w.length < 2 || w.length > 40 || jeSum(w)) { pred = ''; continue; }
      var k = kmen(w);
      if (k === pred) continue;                    // „super super super“ = jednou
      pred = k;
      if (!k) continue;
      out.push(k);
      if (povrch) {
        var p = povrch[k];
        if (!p) povrch[k] = [w, 1];
        else if (p[0] === w) p[1]++;
        else if (--p[1] <= 0) povrch[k] = [w, 1];        // většinové hlasování (Boyer–Moore)
      }
    }
    return out;
  }
  function hash32(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }


  /* ======================================================================
     POJEM V UVOZOVKÁCH – "poslední dobou" se hledá jako celek
     Slova v uvozovkách se nehledají jednotlivě („poslední“ samo nic
     nepřinese), ale jako pojem: příspěvek musí mít ta slova po sobě
     (v jakémkoli tvaru: „v poslední době“ = „poslední dobou“, mezi nimi
     smí být nanejvýš jedno drobné slovo). Shoda se ověří přímo v textu
     uloženém v paměti. K pojmu Paměť přidá i jeho významové obdoby
     („nedávno“, „v posledních dnech“) ze slovníčku ustálených spojení
     a model dostane pojem i s obdobami, takže hledá podle smyslu.
     ====================================================================== */
  var FRAZE_TXT = [
    'poslední dobou|v poslední době|v posledních dnech|v posledních týdnech|v poslední čas|poslední dny|nedávno|posledně|v posledních letech',
    'čas od času|občas|tu a tam|sem tam|chvílemi|semtam|tuhle a tamhle',
    'na druhou stranu|na druhé straně|naopak|zato|druhá strana mince',
    'tak či tak|tak jako tak|v každém případě|každopádně|stejně',
    'co se týče|pokud jde o|ohledně|vzhledem k|co do',
    'mimo jiné|kromě jiného|mimochodem|mezi řečí|navíc',
    'za každou cenu|stůj co stůj|za všech okolností|všemi prostředky',
    'jednou provždy|jednou pro vždy|nadobro|definitivně|navždy',
    'k ničemu|na nic|nanic|zbytečné|zbytečný|nepoužitelné',
    'jako obvykle|jako vždycky|jako vždy|jako obyčejně|tradičně|jak je zvykem',
    'za chvíli|za chvilku|za moment|brzy|brzo|zakrátko|co nevidět|v dohledné době',
    'před chvílí|před chvilkou|právě teď|zrovna|nyní|momentálně|v tuto chvíli',
    'v dnešní době|dnešní doba|v současné době|v současnosti|dneska|dnes|v dnešních časech|současnost',
    'na první pohled|zdánlivě|napohled|na pohled',
    'čím dál tím víc|čím dál víc|čím dál více|stále víc|víc a víc|pořád víc|stále více',
    'z ničeho nic|najednou|náhle|znenadání|bez varování|zčistajasna',
    'na poslední chvíli|na poslední chvilku|v poslední chvíli|na poslední minutu|na poslední chvilce',
    'je mi to jedno|je mi to fuk|je mi to šumák|kašlu na to|nezajímá mě to|mám to na háku',
    'nemám tušení|netuším|nemám páru|nemám šajn|bůhví|kdovíco',
    'mít pravdu|máš pravdu|má pravdu|souhlasím|přesně tak|svatá pravda',
    'dávat pozor|dát pozor|dát bacha|dávat bacha|opatrně|pozor na',
    'v každém případě|rozhodně|určitě|zaručeně|bezpochyby|bez debat',
    'nakonec|koneckonců|v konečném důsledku|na konci dne|ve finále|nakonec stejně',
    've skutečnosti|ve skutečnosti ale|ve finále|reálně|doopravdy|ve své podstatě|vlastně',
    'den co den|každý den|denně|dnes a denně|den za dnem',
    'rok co rok|každý rok|každoročně|rok za rokem|ročně',
    'kdysi dávno|před lety|za starých časů|tenkrát|zamlada|kdysi',
    'jak se říká|jak se praví|jak praví klasik|jak se traduje|podle přísloví',
    'v kostce|stručně řečeno|zkrátka|ve zkratce|tl;dr|tldr|stručně',
    'na vlastní oči|na vlastní kůži|osobně|z vlastní zkušenosti|sám jsem zažil',
    'po čertech|zatraceně|sakra|hrozně|příšerně|děsně'
  ];
  var FRAZE_SKUP = null;
  function kmenyTextu(text) { return tokeny(text); }
  function frazeSkupiny() {
    if (FRAZE_SKUP) return FRAZE_SKUP;
    FRAZE_SKUP = FRAZE_TXT.map(function (r) {
      return r.split('|').map(function (x) { return { text: x, kmeny: kmenyTextu(x) }; }).filter(function (c) { return c.kmeny.length; });
    });
    return FRAZE_SKUP;
  }
  /* obdoby pojmu (stejné kmeny v pořadí = stejný pojem) */
  function obdobyFraze(kmeny) {
    var klic = kmeny.join(' '), out = [];
    frazeSkupiny().forEach(function (sk) {
      if (!sk.some(function (c) { return c.kmeny.join(' ') === klic; })) return;
      sk.forEach(function (c) { if (c.kmeny.join(' ') !== klic && !out.some(function (o) { return o.kmeny.join(' ') === c.kmeny.join(' '); })) out.push(c); });
    });
    return out;
  }
  var RE_UVOZ = /(["„“”«»])([^"„“”«»]{1,80})(["“”«»]|$)/g;
  /* rozdělí dotaz na pojmy v uvozovkách a zbytek */
  function rozeberUvozovky(t) {
    var fraze = [], mimo = t.replace(RE_UVOZ, function (m, a, obsah) {
      var k = kmenyTextu(obsah);
      if (k.length >= 2) { fraze.push({ text: obsah.trim(), kmeny: k }); return ' '; }
      return ' ' + obsah + ' ';            // jedno slovo v uvozovkách = prostě slovo
    }).replace(/\s+/g, ' ').trim();
    return { fraze: fraze, mimo: mimo };
  }
  /* má text ta slova po sobě? (kmeny v pořadí, mezi nimi nanejvýš jedno drobné slovo) */
  function obsahujeFrazi(text, kmeny) {
    var s = String(text || '').toLowerCase(), m, j = 0, mezera = 0;
    var re = /[0-9a-záčďéěíňóřšťúůýžäôĺľŕöü]+|[.!?;:\n]+/g;
    while ((m = re.exec(s))) {
      var w = m[0];
      if (/^[.!?;:\n]+$/.test(w)) { j = 0; mezera = 0; continue; }
      var k = w.length < 2 ? '' : kmen(w);
      if (j && k === kmeny[j]) { j++; mezera = 0; if (j === kmeny.length) return true; continue; }
      if (!k && j) { if (++mezera > 1) { j = 0; mezera = 0; } continue; }
      j = k === kmeny[0] ? 1 : 0; mezera = 0;
      if (j === kmeny.length) return true;
    }
    return false;
  }
  /* příspěvky, které mají všechna slova pojmu (bez ohledu na pořadí) */
  function prunikFraze(X, ids) {
    if (!ids.length || ids.some(function (t) { return t === undefined; })) return [];
    var srt = ids.slice().sort(function (a, b) { return X.pD[a].length - X.pD[b].length; });
    var ostatni = srt.slice(1).map(function (t) { return new Set(X.pD[t]); });
    var out = [], vid = new Set();
    X.pD[srt[0]].forEach(function (d) { if (!vid.has(d) && ostatni.every(function (st) { return st.has(d); })) { vid.add(d); out.push(d); } });
    return out;
  }
  /* ověří shodu pojmu přímo v textech (asynchronně, výsledek do X.frazeOver) */
  function overFraze(X, seznam) {
    if (!X.frazeOver) X.frazeOver = new Map();
    var prace = seznam.filter(function (F) {
      var z = X.frazeOver.get(F.klic);
      return F.ids.every(function (t) { return t !== undefined; }) && !(z && z.N === X.N);
    });
    return prace.reduce(function (pr, F) {
      return pr.then(function () {
        var kand = prunikFraze(X, F.ids).slice(0, 8000);
        var z = { ano: new Set(), ne: new Set(), N: X.N };
        if (!kand.length) { X.frazeOver.set(F.klic, z); return; }
        return dbTexty(kand.map(function (d) { return X.ids[d]; })).then(function (texty) {
          kand.forEach(function (d) {
            var p = texty[X.ids[d]];
            if (!p) return;
            var t = (p.x || '') + '\n' + textOprav(p.x || '');
            (obsahujeFrazi(t, F.kmeny) ? z.ano : z.ne).add(d);
          });
          X.frazeOver.set(F.klic, z);
        });
      });
    }, Promise.resolve()).catch(function () { /* bez ověření – jen odhad */ });
  }
  /* pojmy dotazu i s obdobami: [{klic, kmeny, ids, w, text}] + jednoslovné obdoby */
  function pojmyDotazu(X) {
    var fr = [], slova = [], ekv = [];
    (hq.fraze || []).forEach(function (f) {
      fr.push({ klic: f.kmeny.join(' '), kmeny: f.kmeny, ids: f.kmeny.map(function (k) { return X.slovnik.get(k); }), w: 1.5, text: f.text });
      obdobyFraze(f.kmeny).forEach(function (c) {
        ekv.push(c.text);
        if (c.kmeny.length === 1) { var t = X.slovnik.get(c.kmeny[0]); if (t !== undefined) slova.push(t); }
        else fr.push({ klic: c.kmeny.join(' '), kmeny: c.kmeny, ids: c.kmeny.map(function (k) { return X.slovnik.get(k); }), w: 1.1, text: c.text });
      });
    });
    return { fraze: fr, slova: slova, ekv: ekv };
  }

  /* ======================================================================
     MEZERY NA ŠPATNÝCH MÍSTECH – „jduna ve čeři“ = „jdu na večeři“
     Některé kluby mají zvyk psát mezery uprostřed slov (nebo je mezi
     slovy vynechat), takže se slova nedají dohledat. Paměť si z textů
     sama vede slovník tvarů (jak často se které slovo píše, bez háčků
     i s nimi). Kde v textu potká neznámý nebo vzácný kousek, vezme ho
     i se sousedy, mezery vyhodí a znovu rozdělí na slova tak, aby šlo
     o co nejběžnější slova (Viterbi nad slovníkem, cena = −log četnosti).
     Když nové rozdělení vyjde výrazně líp, přidá k příspěvku (a stejně
     tak k dotazu) i opravená slova. Původní text zůstává, jen se k němu
     „připíše“, jak se asi myslel. Slovník se ukládá (IndexedDB 'm',
     klíč _lex), jen tvary slov a počty – žádné texty.
     ====================================================================== */
  var LEX = null, LEXB = null;                // průběžný slovník / uložený z minula
  var LEX_ZNAME = 2, LEX_PODEZRELE = 3, LEX_MAXDELKA = 20, LEX_PENALE = 0.6, LEX_ROZDIL = 3;
  var JEDNOPISMENNA = { a: 1, i: 1, k: 1, o: 1, s: 1, u: 1, v: 1, z: 1 };
  var RE_LEX = /[0-9a-záčďéěíňóřšťúůýžäôĺľŕöü]+/g;
  function lexNovy() { return { n: new Map(), s: new Map(), tok: 0 }; }
  function lexPridej(L, text) {
    var s = cistyText(text).toLowerCase(), m;
    RE_LEX.lastIndex = 0;
    while ((m = RE_LEX.exec(s))) {
      var w = m[0];
      if (w.length > 24 || /\d/.test(w)) continue;
      var f = bezDiakritiky(w);
      L.n.set(f, (L.n.get(f) || 0) + 1);
      if (f !== w) { var su = L.s.get(f); if (!su) L.s.set(f, [w, 1]); else if (su[0] === w) su[1]++; else if (--su[1] <= 0) L.s.set(f, [w, 1]); }
      L.tok++;
    }
    if (L.n.size > 700000) {            // proředit: jednorázové tvary slovníku nepomůžou
      L.n.forEach(function (c, f) { if (c < 2) { L.n.delete(f); L.s.delete(f); } });
    }
  }
  /* jak se slovo obvykle píše (s háčky a čárkami, když převažují) */
  function lexPovrch(L, f) {
    var su = L.s.get(f);
    if (!su) return f;
    if (typeof su === 'string') return su;
    return su[1] * 2 > (L.n.get(f) || 0) * 0.5 && su[1] > 0 ? su[0] : f;
  }
  function lexAktivni() { return LEX && LEX.hotovy ? LEX : LEXB && LEXB.tok ? LEXB : null; }
  function lexPocet(L, f) { return L.n.get(f) || 0; }
  function lexCena(L, f) {
    var c = lexPocet(L, f);
    if (c < LEX_ZNAME) return -1;
    if (f.length === 1 && !JEDNOPISMENNA[f]) return -1;
    if (jeSlepenec(L, f, c)) return -1;
    return -Math.log(c / L.tok) + LEX_PENALE;
  }
  /* „jduna“: tvar, který je skoro vždy jen slepením dvou mnohem běžnějších
     slov (jdu + na), se v rozdělování nepočítá jako slovo */
  var slepCache = new Map();
  function jeSlepenec(L, f, c) {
    if (f.length < 4) return false;
    var k = slepCache.get(f);
    if (k !== undefined) return k;
    k = false;
    for (var i = 1; i < f.length && !k; i++) {
      var a = f.slice(0, i), b = f.slice(i);
      if ((a.length === 1 && !JEDNOPISMENNA[a]) || b.length < 2) continue;
      var ca = lexPocet(L, a), cb = lexPocet(L, b);
      if (ca >= LEX_ZNAME && cb >= LEX_ZNAME && c < 0.2 * Math.min(ca, cb)) k = true;
    }
    if (slepCache.size > 50000) slepCache = new Map();
    slepCache.set(f, k);
    return k;
  }
  function lexNeznamaCena(f) { return 9 + 1.6 * f.length; }
  /* rozdělí řetězec bez mezer na nejběžnější slova; null = nejde jen ze známých */
  function segmentuj(L, str) {
    var n = str.length, best = new Float64Array(n + 1), od = new Int32Array(n + 1);
    for (var i = 1; i <= n; i++) {
      best[i] = Infinity;
      for (var j = Math.max(0, i - LEX_MAXDELKA); j < i; j++) {
        if (best[j] === Infinity) continue;
        var c = lexCena(L, str.slice(j, i));
        if (c < 0) continue;
        if (best[j] + c < best[i]) { best[i] = best[j] + c; od[i] = j; }
      }
    }
    if (best[n] === Infinity) return null;
    var slova = [];
    for (var k = n; k > 0; k = od[k]) slova.unshift(str.slice(od[k], k));
    return { slova: slova, cena: best[n] };
  }
  /* najde v textu úseky s rozbitými mezerami; vrátí [{z: 'jduna ve čeři', na: ['jdu','na','večeři']}] */
  function opravyMezer(text, L) {
    L = L || lexAktivni();
    if (!L || !text) return [];
    var s = cistyText(text).toLowerCase(), m, slova = [];
    RE_LEX.lastIndex = 0;
    while ((m = RE_LEX.exec(s))) slova.push({ w: m[0], a: m.index, b: m.index + m[0].length });
    if (slova.length < 2) return [];
    // skupiny slov oddělených jen mezerami (interpunkce a nový řádek dělí)
    var skup = 0;
    for (var i = 0; i < slova.length; i++) {
      if (i && !/^[ \t ]+$/.test(s.slice(slova[i - 1].b, slova[i].a))) skup++;
      var x = slova[i];
      x.g = skup; x.f = bezDiakritiky(x.w); x.c = /\d/.test(x.w) ? 1e9 : lexPocet(L, x.f);
    }
    // spojí se se sousedem (nebo dvěma) do známého slova? („ve“ + „čeři“ = „večeři“)
    function spojiSe(i) {
      var x = slova[i], y = slova[i + 1], z = slova[i + 2];
      if (!y || y.g !== x.g || x.c >= 1e9 || y.c >= 1e9) return false;
      if (y.f.length === 1 && JEDNOPISMENNA[y.f]) return false;     // „rajčat a“ je v pořádku
      var f2 = x.f + y.f;
      if (f2.length >= 4 && f2.length <= LEX_MAXDELKA && lexPocet(L, f2) >= Math.max(LEX_ZNAME, Math.min(x.c, y.c) * 0.5)) return true;
      if (z && z.g === x.g && z.c < 1e9) { var f3 = f2 + z.f; if (f3.length <= LEX_MAXDELKA && lexPocet(L, f3) >= LEX_ZNAME && Math.min(x.f.length, y.f.length, z.f.length) <= 3) return true; }
      return false;
    }
    var out = [], okna = [], posledniKonec = -1;
    for (i = 0; i < slova.length && okna.length < 12; i++) {
      var w = slova[i];
      var podezrele = w.c < 1e9 && ((w.f.length <= 8 && w.c < LEX_PODEZRELE) || (w.f.length <= 16 && w.c === 0) || (w.f.length === 1 && !JEDNOPISMENNA[w.f]) || spojiSe(i));
      if (!podezrele || i <= posledniKonec) continue;
      var a = i, b = i, znaku = w.f.length, kolem = 0;
      // doleva: dvě slova, dál jen krátké kousky
      while (a > 0 && slova[a - 1].g === w.g && slova[a - 1].c < 1e9 && b - a < 12 && znaku + slova[a - 1].f.length <= 48 && (kolem < 2 || slova[a - 1].f.length <= 3)) { a--; znaku += slova[a].f.length; kolem++; }
      kolem = 0;
      while (b < slova.length - 1 && slova[b + 1].g === w.g && slova[b + 1].c < 1e9 && b - a < 12 && znaku + slova[b + 1].f.length <= 48 && (kolem < 2 || slova[b + 1].f.length <= 3 || slova[b + 1].c < LEX_PODEZRELE || spojiSe(b))) { b++; znaku += slova[b].f.length; kolem++; }
      if (a === b && w.f.length < 4) continue;
      if (okna.length && a <= okna[okna.length - 1][1]) okna[okna.length - 1][1] = Math.max(okna[okna.length - 1][1], b);
      else okna.push([a, b]);
      posledniKonec = b;
    }
    if (slepCache.L !== L) { slepCache = new Map(); slepCache.L = L; }
    okna.forEach(function (o) {
      var puv = slova.slice(o[0], o[1] + 1);
      // samostatné „a“, „i“, „k“, „v“… se nepřilepí k předchozímu slovu (jen k následujícímu)
      var casti = [[]];
      puv.forEach(function (x, k) { if (k && x.f.length === 1 && JEDNOPISMENNA[x.f]) casti.push([]); casti[casti.length - 1].push(x); });
      var na = [], nove = [], zmena = false;
      casti.forEach(function (cast) {
        var spoj = '', cenaPuv = 0;
        cast.forEach(function (x) { spoj += x.f; var c = lexCena(L, x.f); cenaPuv += c < 0 ? lexNeznamaCena(x.f) : c; });
        var seg = cast.length > 1 || cast[0].c < LEX_PODEZRELE ? segmentuj(L, spoj) : null;
        var stejne = !seg || seg.cena > cenaPuv - LEX_ROZDIL || (seg.slova.length === cast.length && seg.slova.every(function (x, k) { return x === cast[k].f; }));
        if (stejne) { cast.forEach(function (x) { na.push(x.w); }); return; }
        var puvSet = {};
        cast.forEach(function (x) { puvSet[x.f] = 1; });
        seg.slova.forEach(function (x) { var su = lexPovrch(L, x); na.push(su); if (!puvSet[x]) { nove.push(su); zmena = true; } });
      });
      if (zmena) out.push({ z: s.slice(puv[0].a, puv[puv.length - 1].b), na: na, nove: nove });
    });
    return out;
  }
  /* opravená slova jako text (pro index, model a dotaz) */
  function textOprav(text, L) {
    return opravyMezer(text, L).map(function (o) { return o.na.join(' '); }).join(' · ');
  }
  function lexUloz(L) {
    var pole = [];
    L.n.forEach(function (c, f) { if (c >= LEX_ZNAME) pole.push([f, c]); });
    pole.sort(function (a, b) { return b[1] - a[1]; });
    pole = pole.slice(0, 250000);
    var txt = pole.map(function (x) { var su = lexPovrch(L, x[0]); return x[0] + '\t' + x[1] + (su !== x[0] ? '\t' + su : ''); }).join('\n');
    var z = { h: '_lex', tok: L.tok, w: txt, cas: Date.now() };
    LEXB = lexZeZaznamu(z);
    return tx('m', 'readwrite', function (t) { if (!t) { dbNahradni.m._lex = z; return; } t.objectStore('m').put(z); }).catch(function () { /* nic */ });
  }
  function lexZeZaznamu(z) {
    var L = lexNovy();
    if (!z || !z.w) return L;
    L.tok = z.tok || 0;
    z.w.split('\n').forEach(function (r) { var c = r.split('\t'); if (c.length < 2) return; L.n.set(c[0], +c[1]); if (c[2]) L.s.set(c[0], c[2]); });
    return L;
  }
  function lexNacti() {
    if (LEXB) return Promise.resolve(LEXB);
    return tx('m', 'readonly', function (t) {
      var o = { v: null };
      if (!t) { o.v = dbNahradni.m._lex || null; return o; }
      t.objectStore('m').get('_lex').onsuccess = function (e) { o.v = e.target.result || null; };
      return o;
    }).then(function (o) { LEXB = lexZeZaznamu(o && o.v); return LEXB; }, function () { LEXB = lexNovy(); return LEXB; });
  }

  /* ======================================================================
     OKOUNŠTINA – pojmy z Okopædie (pixy.cz/okoun, © pixycz, sepsáno pro
     klub Bába nebo sníh). Tady jen heslo, tvary, VLASTNÍ krátké shrnutí
     a slova významu; plné heslo je vždy na odkazu.
     řádek: heslo | tvary (/ odděleně, * = libovolná koncovka,
            = na začátku = jen přesně takhle velkými písmeny) | shrnutí |
            slova významu (pro hledání)
     ====================================================================== */
  var OKOPAEDIE = 'https://pixy.cz/okoun/index.php?title=';
  var SLOVNIK_TXT = [
    '!!!|imho!!!/!!!!!|víc vykřičníků = větší pobavení|pobavení smích',
    '..., přehlásilo tě to|prehlasilo te to|někdo napsal přesně ve stylu jiné identity|styl napodobení',
    '5 minut|5 minut|obrázek, na kterém je třeba dlouho hledat, co je na něm|obrázek detail hledat',
    'A jaká je adresa tvého blogu?|a jaka je adresa tveho blogu|posměšná otázka na novou neznámou identitu|nováček',
    'Ach tak|ach tak|„aha, to mi stačí“|pochopení',
    'Ale Mlho|ale mlho|příspěvek nepřinesl nic nového|zbytečné opakování',
    'Alzák|alzak*|maskot Alzy, na Okounu neoblíbený|reklama mimozemšťan',
    'ATJV|=ATJV|tečka za vysvětleným vtipem|vtip vysvětlení',
    'aTo|=aTo|díky (vážně i ironicky)|poděkování díky',
    'Až napotřetí jsem pochopil, že to dělá kvůli žrádlu|kvuli zradlu|reakce na zvířecí gif: jde mu o jídlo|zvíře gif',
    'Bába nebo sníh|baba nebo snih|„je to jedno“ – podle novinové zprávy; i jméno klubu|nezáleží lhostejnost',
    'Bába pod kořenem|baba pod korenem|neuvěřitelný příběh se šťastným koncem|příběh zázrak',
    'Book|=Book/=BOOK|klub jsem si dal do oblíbených|oblíbené záložka',
    'Unbook|unbook|klub jsem vyřadil z oblíbených|oblíbené odchod',
    'Bottom|=Bottom|nekvalitní příspěvek, hlavně obrázek|nekvalitní',
    'Božská soulož|bozska soulo*|okamžitá nadšená reakce na obrázek či video|nadšení',
    'Cela bez oken a dveří|cela bez oken a dveri|vysněná kobka pro ty, kdo překážejí|potrestání',
    'Celá tramvaj zatleskala|cela tramvaj zatleskala|reakce na nejspíš vymyšlený příběh|vymyšlený lež nevěrohodný',
    'Celé betlémy|cele betlemy|hromada něčeho|hodně množství',
    'Cícerový koložvárius|kolozvari*|přezdívka slovenského zelného jídla|jídlo zelí',
    'CL|=CL|mazání nepohodlných příspěvků či klubů|cenzura mazání',
    'Coleslaw|coleslaw*|viz čalamáda|salát zelí',
    'Čalamáda|calamad*|viz coleslaw|salát zelí',
    'Compressor|=Compressor|shrnutí; i kluby o dění na Okounu|shrnutí',
    'Creator|=Creator|skript, který náhodně skládá texty či obrázky v dadaismus|náhoda dadaismus',
    'Cywe|cywe|výkřik údivu|údiv překvapení',
    'Chvístek|chvist*|nešika, nešikovný řemeslník|fušer nešika řemeslník',
    'Četl jsem xxx a dávalo to smysl|a davalo to smysl|upozornění na možnou slovní hříčku|hříčka',
    'Čtyčpístek mame kemix|ctycpistek/kemix|klub bizarních komiksů s lámanou češtinou|komiks',
    'Čtverák v zeleném|ctverak v zelenem/zeleny ctverak|klub kolem dvouobrázkového komiksu|komiks',
    'Čudný žáb|cudny zab|sousedova užovka; i jiný podivný tvor|zvíře had',
    'Další zničený klub|dalsi zniceny klub|debata utekla od tématu klubu|odbočka mimo téma',
    'Dej si maso|dej si maso|hravá výtka: špatně jsi to přečetl|nepozornost',
    'Dopadlo to jako vždycky|dopadlo to jako vzdycky|snaha zase vyšla naprázdno|neúspěch',
    'Drobkyntal|drobkyntal*|vymyšlený lék, naděje|lék',
    'Dřenit|drenit/drenime/drenite/az na dren|rozebírat téma do vyčerpání|rozebírat donekonečna',
    'Dva světaznalí cestovatelé|dva svetaznali cestovatele|stálé postavy vtipů v OZF|vtip',
    'Fixet|fixet/fixed|opravená, doupravená verze obrázku|úprava obrázek',
    'Flakkuka|flakkuk*|vymyšlený lék ze snu|lék',
    'Flejm|flejm*|vášnivá hádka, flamewar|hádka spor',
    'FTW|=FTW|„for the win“ – nadšené ano|nadšení souhlas',
    'Gaychat|gaychat*/buznaplky|tlachání mimo téma klubu|kecání mimo téma',
    'Glokvička|glokvick*|dlouhý vtip s ledovou pointou|vtip',
    'Gratulki|gratulki|blahopřání (po polsku)|gratulace',
    'Grepovat|grepova*/grepuj*|pravidelně vyhledávat klub či něčí příspěvky napříč Okounem|vyhledávat sledovat',
    'Hejbe se to! Posral jsem se!|hejbe se to|reakce na pohyblivý obrázek|animace',
    'Hezky ublognuto|ublognut*|pochvala za hodnotný příspěvek|pochvala',
    'Hnědočech|hnedocech*|hoax z Facebooku (2011)|hoax',
    'Hodlat nedělám|hodlat nedelam|ironicky převrácené „nehodlám“|',
    'Hugo Haas|hugo haas|povzdech nad smutnou fotkou|smutek',
    'Humot|humot*|humor, často ironický (z překlepu)|humor vtip',
    'I černoši! I videa!|i cernosi|příběh o dědovi, který konečně dostal počítač|počítač',
    'Igelitový pytlík|igelitovy pytlik|historka bez pointy|historka',
    'Ignorovátko|ignorovatk*|skript či funkce na skrytí příspěvků vybraných identit|ignorovat skrýt',
    'IMHO!!!|imho!!!|pobavení (čím víc vykřičníků, tím víc)|pobavení smích',
    'Inač nôž|inac noz|výhružka se smíchem|výhrůžka',
    'Infobaden|infobaden|šedá zpravodajská stanice, hoaxy 2011–2017|hoax dezinformace',
    'INRI|=INRI|„podle mě“, nebo pochvala|názor pochvala',
    'Ironická rovina|ironick* rovin*|výzva policii, ať pochopí ironii|ironie policie',
    'Já jsem velmi pro X|ja jsem velmi pro|hravě vyjádřená sympatie|souhlas sympatie',
    'Jak chorý musí být jeho mozek?|jak chory musi byt|úvod novinového článku z roku 2004|',
    'Je z jiného regionu|je z jineho regionu|povzdech, že vztah nemůže fungovat|vztah láska',
    'Jedenáctá kočka|jedenacta kocka|anomálie způsobené přílišným počtem koček|kočky',
    'Již v letech|jiz v letech|tohle už tu bylo|opakování staré',
    'Kkt|=kkt/=kkti/=Kkt/kikot*|zkratka vulgární nadávky|nadávka',
    'Kartinki|kartinki|vtipné fotomontáže a koláže|fotomontáž koláž',
    'Klikám, a nic|klikam a nic|odkaz nejde rozkliknout|nefunkční odkaz',
    'Klubiki|klubiki|kluby (po polsku)|kluby',
    'Kolegové policie|kolegove policie|vzorec pro policii|policie',
    'Kontradiktorický výčet možností|kontradiktoric*|výčet protichůdných možností|',
    'Kulido, pls|kulido|prosba na správce, ať zavře hiphop|moderování',
    'Léčí varlátka|leci varlatka|reakce na abstraktní umění či na něco prospěšného|umění',
    'Linkujte, kkti|linkujte|připomínka: přidejte zdroj obrázku|zdroj odkaz',
    'Lotyšský vtip|lotyssk* vtip*/zemiak|vtipy o Lotyšsku|vtip',
    'Mástev|mastev|neidentifikovaný stroj neznámého účelu|stroj',
    'Mašíbl|masibl*|vtipálci a šprýmaři|vtipálek',
    'MDU|=MDU|„mě to nezajímá“|nezájem',
    'Mediální mrdky|medialni mrdk*|špatní novináři; i klub, který si z nich utahuje|novináři',
    'Mimibazar|mimibazar*|svět ručních prací a módních výstřelků|ruční práce',
    'Modrá ikonka|modra ikonka|řetězový text proti zpoplatnění Okouna|',
    'Modří už vědí|modri uz vedi|„kdo ví, ten ví“|',
    'Mulťák|multak*|vedlejší identita téhož člověka|klon',
    'Mum (jednotka)|=mum/milimum*|jednotka hnusu (ran, hnisu)|hnus',
    'Napálit kudrlinku|napalit kudrlink*|přechytračit; nebo být těžko k pochopení|',
    'Náplava|naplav*|kdo přišel na Okoun později|nováček',
    'Neznal jsem, ale RIP|neznal jsem, ale rip/neznal jsem ale rip|vtipná reakce na cokoli o smrti|smrt',
    'Neznámí telepati|neznami telepati|předpovědi, kam se debata stočí|předpověď',
    'No akosi|no akosi|„no nějak“ – překvapivý zvrat|zvrat',
    'Novyk|novyk*|nepřečtené příspěvky v klubu|nepřečtené',
    'Npkc|npkc|„na pokec“ – odkaz jinam (k odborníkovi, do jiného klubu)|odkaz',
    'Ntkv|ntkv|výkřik údivu či obdivu|údiv',
    'Ntpč|ntpc/tpc|výkřik údivu či obdivu|údiv',
    'Ntvl|ntvl/ntvk/ntvlpc/tvl|„no ty vole“ – údiv|údiv',
    'Obrácený výčet příkladů|obraceny vycet|výčet od obecného ke konkrétnímu|',
    'Obří skejťák|obri skejtak|novinový titulek, meme z roku 2004|',
    'Odnovit|odnov*|označit v klubu vše za přečtené|přečtené',
    'Odrolovat|odrolova*|odscrollovat, odsunout něco dalšími příspěvky dolů|zahlcení',
    'Odvlšat|odvlsa*|vytratit se časem (z překlepu)|vytratit',
    'Oh, wait|oh, wait/oh wait|vnitřní rozpor, nepříjemné prozření|prozření',
    'Och si vitany ty mamut|ty mamut|hláška o ztraceném člověku v Praze|',
    'OLOL|=OLOL/=olol|klub fotomontáží (od 2007)|fotomontáž',
    'Opráski sčeskí historje|opraski|komiksový projekt, který vzešel z klubu|komiks historie',
    'OZF|=OZF/zneftipnit|klub odborných variací na vtipy|vtip',
    'Paroubek na skejtu|paroubek na skejtu|fotomontáž expremiéra na skateboardu|fotomontáž',
    'Patrně odešel nějaký kus HW|odesel nejaky kus hw|vtip o „odcházejícím“ hardwaru|počítač porucha',
    'PDP|=PDP|„přestaň sem psát“ nebo ohlášení odchodu|odchod',
    'Pěstování vinné révy|pestovani vinne revy|legendární stížnost z Facebooku|',
    'Pixels|=Pixels/=pixels|„to je fotomontáž, poznám to podle pixelů“|fotomontáž podvrh',
    'Plus 1|=+1|souhlas|souhlas',
    'Polština|okurwa/co to kurwa jest|pseudopolská slova pro legraci|polština',
    'Popel z cigarety|popel z cigarety|hláška o klepání popela, zatímco někdo umírá|',
    'Posíláme klíčenku|klicenk*|ironické díky za bezcenný názor|ironie',
    'Pravítkovat|pravitkova*/pravitkuj*|vynikat, válet (záměrně špatný kalk z angličtiny)|vynikat',
    'Raketový rektor|raketov* rektor*|rektor ve vysokém klobouku, grafická konstanta|fotomontáž',
    'ROI|=ROI|respektovaná okounská identita, stálice|stálice veterán',
    'Rozum a chtíč|rozum a chtic|otázka, zda jde dohromady rozum a chtíč (2004–2014)|',
    'Ruská zahraniční politika v kostce|ruska zahranicni politika v kostce|reakce na škodu, kterou si někdo způsobil sám|',
    'Řezal bych jinak|rezal bych jinak|nesouhlas s úpravou fotky či dílem|kritika',
    'S blackjackem a děvkama|s blackjackem|„s blackjackem a děvkama“ – všechno je lepší|',
    'S dovolením kradu|s dovolenim kradu|pochvala: tohle si odnesu jinam|pochvala',
    'Sedím si na rukou|sedim si na rukou|držím se, abych neodpověděl a nezhoršil to|zdrženlivost',
    'Silonky|silonk*|rydlovština v popiskách fotek|',
    'Slovní emotikony|smutnik*/ocsovnik*|slovní smajlíky (obrázkové smajlíky jsou nevkus)|smajlík emotikon',
    'Slovákovi narostla obří ruka|obri ruka|komentář k fotce s něčím k amputaci|',
    'Smaž se a chcípni|smaz se a chcipni|výrazný nesouhlas (v jakémkoli pořadí)|nesouhlas',
    'Šak srať naňho|sak srat nanho|na tom nezáleží|nezáleží',
    'Stierlitz|stierlitz*|krycí jméno fiktivního sovětského špiona|špion',
    'Tady mizí příspěvky|tady mizi prispevky|příspěvek najednou zmizel|smazaný',
    'Tady to hnije|tady to hnije|kde to hnije, tam je Kompost|',
    'Tagujte, kkti|tagujte|připomínka: označte fotomontáž správným klubem|',
    'Tancujte, loutky!|tancujte, loutky/tancujte loutky|ironie, když někoho tlačí do hiphopu|hádka',
    'Tapetovat|tapetova*|zahlcovat klub vlastními příspěvky|zahlcení spam',
    'Teď sem s tím jdu|ted sem s tim jdu|někdo to stihl dřív|předběhl',
    'Téma zamykám|tema zamykam|správce uzavírá téma|moderování',
    'Tl;dr|tl;dr/tldr|nečetl jsem, moc dlouhé; i shrnutí pro ty, kdo nečetli|shrnutí dlouhé',
    'Tleskánky|tleskank*|posměšný potlesk humbuku; i kladný smajlík|potlesk',
    'To se mi taky jednou stalo|to se mi taky jednou stalo|cizí příspěvek znovu, aby vznikl komický posun|',
    'Trololo|trololo*|meme podle starého pěveckého vystoupení|',
    'Truman efekt|truman efekt/truman show|zobrazení smazaného příspěvku přes jeho ID|smazaný',
    'Trytheotherhol|trytheotherhol|vymyšlený lék|lék',
    'Ty internety|ty internety|internet, nebo jen web|internet',
    'Ty jsi z Magea?|z magea/magion*|řečnická otázka, když někdo plácá nesmysly|nesmysl',
    'Uhrovití mladíci skrytí za monitory|uhrovit* mladic*|okouni (nálepka, kterou jim dal kdosi zvenku)|okouni',
    'Ve slově X máš překlep|mas preklep|nesouhlas: protivník by tam chtěl jiné slovo|nesouhlas',
    'Videum|videum/slepicum|video (podle cizího pravopisu)|video',
    'Voko|=Voko|pražská hospoda, kde se scházejí okouni|sraz hospoda',
    'Vy kreténe|vy kretene|láskyplné oslovení|',
    'Vy vole!|vy vole/vivole/vy hovado|obdiv a pobavení|údiv obdiv',
    'Vypouštění zvratných zájmen|vypousteni zvratn*|vynechávání „se“ a „si“|',
    'WTZ|=WTZ/=wtz|„o tom nikdo nepochybuje“ (po brněnsku)|souhlas',
    'XbY|=XbY|X podlézá Y|podlézání',
    'Z matematiky jsem nematurovala|z matematiky jsem nematurovala|sebeironická omluva za počty|matematika',
    'Zahlawowacz|zahlawowa*|prosba, ať se zajímavý příspěvek dá do hlavičky klubu|hlavička',
    'Zajebať pazúrom|zajebat pazurom|odstranit něco (doslova i obrazně)|',
    'Zdrogovanie|zdrogovanie|rezignovaný povzdech|',
    'Žahour a Kundráp|zahour|ručně kreslená surrealistická parodie Rychlých šípů|komiks',
    'ŽOP|=ŽOP|žena opačného pohlaví (z TV seriálu)|'
  ];
  var SLOVNIK = [], RE_OKO = null, RE_OKO_PRESNE = null, OKO_PODLE = Object.create(null);
  function okoRegexZdroj(v) {
    var hvezda = /\*$/.test(v);
    var z = v.replace(/\*$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/(\\,)?\s+/g, '[\\s,.…-]+').replace(/,/g, ',?');
    return z + (hvezda ? '[0-9a-zA-ZáčďéěíňóřšťúůýžäôĺľŕöüÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]*' : '');
  }
  function postavSlovnik() {
    if (RE_OKO !== null) return;
    var volne = [], presne = [];
    SLOVNIK_TXT.forEach(function (r, i) {
      var c = r.split('|');
      var h = { h: c[0], t: OKOPAEDIE + encodeURIComponent(c[0].replace(/ /g, '_')), g: c[2] || '', s: (c[3] || '').split(/\s+/).filter(Boolean), i: i, re: [] };
      SLOVNIK.push(h);
      c[1].split('/').forEach(function (v) {
        v = v.trim(); if (!v) return;
        var pr = v.charAt(0) === '=';
        if (pr) v = v.slice(1);
        var zdroj = okoRegexZdroj(pr ? v : bezDiakritiky(v.toLowerCase()));
        h.re.push({ pr: pr, re: new RegExp('^(?:' + zdroj + ')$', pr ? '' : 'i') });
        (pr ? presne : volne).push(zdroj);
      });
    });
    var HR = '(^|[^0-9a-zA-ZáčďéěíňóřšťúůýžäôĺľŕöüÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ])', HP = '(?=[^0-9a-zA-ZáčďéěíňóřšťúůýžäôĺľŕöüÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]|$)';
    volne.sort(function (a, b) { return b.length - a.length; });
    presne.sort(function (a, b) { return b.length - a.length; });
    RE_OKO = volne.length ? new RegExp(HR + '(' + volne.join('|') + ')' + HP, 'g') : null;
    RE_OKO_PRESNE = presne.length ? new RegExp(HR + '(' + presne.join('|') + ')' + HP, 'g') : null;
  }
  function hesloPro(slovo, presne) {
    var klic = (presne ? '=' : '') + slovo;
    if (klic in OKO_PODLE) return OKO_PODLE[klic];
    var f = presne ? slovo : bezDiakritiky(slovo.toLowerCase()), nalez = null;
    for (var i = 0; i < SLOVNIK.length && !nalez; i++) {
      for (var j = 0; j < SLOVNIK[i].re.length; j++) {
        var r = SLOVNIK[i].re[j];
        if (r.pr === !!presne && r.re.test(f)) { nalez = SLOVNIK[i]; break; }
      }
    }
    OKO_PODLE[klic] = nalez;
    return nalez;
  }
  /* Najde okounské pojmy v textu. Vrací [{h: heslo, od, do}] v původním textu.
     (Hledá se ve verzi bez diakritiky – má stejnou délku, pozice sedí.) */
  function okounstina(text) {
    postavSlovnik();
    text = String(text || '');
    var out = [], m;
    if (RE_OKO) {
      var f = bezDiakritiky(text.toLowerCase());
      RE_OKO.lastIndex = 0;
      while ((m = RE_OKO.exec(f))) {
        var od = m.index + m[1].length, h = hesloPro(m[2], false);
        if (h) out.push({ h: h, od: od, do: od + m[2].length });
        if (m[0].length === 0) RE_OKO.lastIndex++;
      }
    }
    if (RE_OKO_PRESNE) {
      RE_OKO_PRESNE.lastIndex = 0;
      while ((m = RE_OKO_PRESNE.exec(text))) {
        var od2 = m.index + m[1].length, h2 = hesloPro(m[2], true);
        if (h2 && !out.some(function (x) { return x.od < od2 + m[2].length && od2 < x.do; })) out.push({ h: h2, od: od2, do: od2 + m[2].length });
      }
    }
    out.sort(function (a, b) { return a.od - b.od; });
    return out;
  }
  function okoHesla(text) {
    var u = [];
    okounstina(text).forEach(function (x) { if (u.indexOf(x.h) < 0) u.push(x.h); });
    return u;
  }
  /* skrytá vrstva: k textu připíše význam okounských pojmů (pro index a model) */
  function okoVyznam(text) {
    return okoHesla(text).map(function (h) { return h.s.join(' '); }).join(' ');
  }
  function okoGlosy(text) {
    return okoHesla(text).map(function (h) { return h.h + ' = ' + h.g; }).join('; ');
  }
  /* opačný směr: slova dotazu → okounské pojmy se stejným významem */
  function okoProDotaz(text) {
    postavSlovnik();
    var kmenyQ = new Set(tokeny(text));
    var prime = okoHesla(text), pribuzne = [];
    if (kmenyQ.size) SLOVNIK.forEach(function (h) {
      if (prime.indexOf(h) >= 0) return;
      if (h.s.some(function (w) { var k = kmen(w.toLowerCase()); return k && kmenyQ.has(k); })) pribuzne.push(h);
    });
    return { prime: prime, pribuzne: pribuzne };
  }

  /* ======================================================================
     DATABÁZE (IndexedDB v tomto prohlížeči; když nejde, jen v paměti karty)
     p: příspěvky {id, k (slug klubu), r (vlákno), a (autor), t (ISO čas), x (text)}
     k: kluby {slug, nazev, nejstarsi, nejnovejsi, hotovo, n}
     ====================================================================== */
  var db = null, dbSlib = null, dbNahradni = null;
  function otevriDb() {
    if (dbSlib) return dbSlib;
    dbSlib = new Promise(function (ok) {
      var hotovo = false;
      function nahradni() {
        if (hotovo) return; hotovo = true;
        dbNahradni = { p: {}, k: {}, v: {}, b: {}, m: {} };
        ok(null);
      }
      try {
        if (!window.indexedDB) return nahradni();
        var r = indexedDB.open('hbx-pamet', 3);
        r.onupgradeneeded = function () {
          var d = r.result;
          if (!d.objectStoreNames.contains('p')) d.createObjectStore('p', { keyPath: 'id' }).createIndex('k', 'k', { unique: false });
          if (!d.objectStoreNames.contains('k')) d.createObjectStore('k', { keyPath: 'slug' });
          if (!d.objectStoreNames.contains('v')) d.createObjectStore('v', { keyPath: 'id' }).createIndex('k', 'k', { unique: false });   // otisky z modelu
          // 0.4: čas (živá paměť = nejnovější), fronta na otisk (řídký index), hluboká paměť po blocích, memy
          var sp = r.transaction.objectStore('p');
          if (!sp.indexNames.contains('t')) sp.createIndex('t', 't', { unique: false });
          if (!sp.indexNames.contains('f')) sp.createIndex('f', 'f', { unique: false });
          if (!d.objectStoreNames.contains('b')) d.createObjectStore('b', { keyPath: 'c' });
          if (!d.objectStoreNames.contains('m')) d.createObjectStore('m', { keyPath: 'h' });
        };
        r.onsuccess = function () { if (hotovo) return; hotovo = true; db = r.result; ok(db); };
        r.onerror = nahradni;
        r.onblocked = nahradni;
        setTimeout(nahradni, 8000);
      } catch (e) { nahradni(); }
    });
    return dbSlib;
  }
  function tx(store, rezim, fn) {
    return otevriDb().then(function () {
      if (!db) return fn(null);
      return new Promise(function (ok, chyba) {
        var t = db.transaction(store, rezim);
        var vysledek;
        t.oncomplete = function () { ok(vysledek); };
        t.onerror = function () { chyba(t.error); };
        t.onabort = function () { chyba(t.error || new Error('zrušeno')); };
        vysledek = fn(t);
      });
    });
  }
  /* Uloží příspěvky; vrátí ty, které v paměti ještě nebyly. Nové dostanou
     značku f (fronta na otisk modelu), u známých zůstane, co už se
     spočítalo (popis obrázku, značka otisku). */
  /* ÚSPORNÝ FORMÁT: ukládá se vyčištěný text (bez HTML, čar, staré citace
     a podpisu), nejvýš 1000 znaků; celý příspěvek je vždy na Okounu.
     Ztenčené příspěvky (když je limit místa plný) drží 280 znaků. */
  var ULOZ_ZNAKU = 1000, TENKY_ZNAKU = 280;
  function zhutniText(p, max) {
    var x = odsumuj(bezPodpisu(p)).replace(/[^\S\n]+/g, ' ').replace(/ ?\n[\s]*/g, '\n').trim();
    max = max || ULOZ_ZNAKU;
    if (x.length > max) {
      var rez = x.lastIndexOf(' ', max);
      x = x.slice(0, rez > max * 0.7 ? rez : max) + ' …';
      p.z = max < ULOZ_ZNAKU ? 2 : 1;
    }
    p.x = x;
    return p;
  }
  var ZACHOVAT = ['op', 'e', 'f'];
  function sloucit(p, stary) {
    zhutniText(p, stary && stary.z === 2 ? TENKY_ZNAKU : 0);
    if (!stary) { if (!p.e) p.f = 1; return true; }
    ZACHOVAT.forEach(function (k) { if (p[k] === undefined && stary[k] !== undefined) p[k] = stary[k]; });
    if (p.e && normText(p.x) !== normText(zhutniText({ x: stary.x, a: stary.a }, stary.z === 2 ? TENKY_ZNAKU : 0).x)) { delete p.e; p.f = 1; }        // text se změnil → nový otisk
    return false;
  }
  function normText(x) { return String(x || '').replace(/\s+/g, ' ').replace(/ …$/, '').trim(); }
  function dbUlozPrispevky(seznam) {
    if (!seznam.length) return Promise.resolve([]);
    return tx('p', 'readwrite', function (t) {
      var nove = [];
      if (!t) { seznam.forEach(function (p) { if (sloucit(p, dbNahradni.p[p.id])) nove.push(p); dbNahradni.p[p.id] = p; }); return nove; }
      var s = t.objectStore('p');
      seznam.forEach(function (p) {
        s.get(p.id).onsuccess = function (e) { if (sloucit(p, e.target.result)) nove.push(p); s.put(p); };
      });
      return nove;
    });
  }
  /* přepis jednoho záznamu beze změny značek (popis obrázku, otisk hotový) */
  function dbPrepisPrispevky(seznam) {
    if (!seznam.length) return Promise.resolve();
    return tx('p', 'readwrite', function (t) {
      if (!t) { seznam.forEach(function (p) { dbNahradni.p[p.id] = p; }); return; }
      var s = t.objectStore('p');
      seznam.forEach(function (p) { s.put(p); });
    });
  }
  function dbKluby() {
    return tx('k', 'readonly', function (t) {
      if (!t) return Object.keys(dbNahradni.k).map(function (k) { return dbNahradni.k[k]; });
      var out = [];
      t.objectStore('k').openCursor().onsuccess = function (e) { var c = e.target.result; if (c) { out.push(c.value); c.continue(); } };
      return out;
    });
  }
  function dbUlozKlub(k) {
    return tx('k', 'readwrite', function (t) {
      if (!t) { dbNahradni.k[k.slug] = k; return; }
      t.objectStore('k').put(k);
    });
  }
  function dbKlub(slug) {
    return tx('k', 'readonly', function (t) {
      if (!t) return dbNahradni.k[slug] || null;
      var out = { v: null };
      t.objectStore('k').get(slug).onsuccess = function (e) { out.v = e.target.result || null; };
      return out;
    }).then(function (o) { return o && 'v' in o ? o.v : o; });
  }
  /* Projde všechny příspěvky po dávkách (kurzor), fn(dávka) */
  var ZIVA_MAX = +nacti('ziva', 300000) || 300000;      // kolik příspěvků drží živá paměť (slova, proudy, čas) v RAM
  function dbProjdiZive(fn) {
    return dbPocet().then(function (n) {
      if (!db || n <= ZIVA_MAX) return dbProjdi(fn);
      var videne = new Set(), sl = slugKlubu();
      function davkuj(store, index, rozsah, smer, strop) {
        return new Promise(function (ok, chyba) {
          var t = db.transaction(store, 'readonly'), davka = [], pocet = 0;
          t.objectStore(store).index(index).openCursor(rozsah, smer).onsuccess = function (e) {
            var c = e.target.result;
            if (!c || pocet >= strop) return;
            var p = c.value;
            if (!videne.has(p.id)) { videne.add(p.id); davka.push(p); pocet++; if (davka.length >= 2000) { fn(davka); davka = []; } }
            c.continue();
          };
          t.oncomplete = function () { if (davka.length) fn(davka); ok(pocet); };
          t.onerror = function () { chyba(t.error); };
        });
      }
      var prvni = sl ? davkuj('p', 'k', IDBKeyRange.only(sl), 'prev', 60000) : Promise.resolve(0);
      return prvni.then(function (a) { return davkuj('p', 't', null, 'prev', ZIVA_MAX - a).then(function (b) { return a + b; }); });
    });
  }
  function dbProjdi(fn) {
    return otevriDb().then(function () {
      if (!db) { var v = Object.keys(dbNahradni.p).map(function (k) { return dbNahradni.p[k]; }); fn(v); return v.length; }
      return new Promise(function (ok, chyba) {
        var n = 0, davka = [];
        var t = db.transaction('p', 'readonly');
        t.objectStore('p').openCursor().onsuccess = function (e) {
          var c = e.target.result;
          if (c) { davka.push(c.value); n++; if (davka.length >= 2000) { fn(davka); davka = []; } c.continue(); }
        };
        t.oncomplete = function () { if (davka.length) fn(davka); ok(n); };
        t.onerror = function () { chyba(t.error); };
      });
    });
  }
  function dbSmazKlub(slug) {
    hlubokaZapomen(slug);
    memyZapomenKlub(slug);
    return tx(['p', 'k', 'v'], 'readwrite', function (t) {
      if (!t) {
        ['p', 'v'].forEach(function (st) { Object.keys(dbNahradni[st]).forEach(function (id) { if (dbNahradni[st][id].k === slug) delete dbNahradni[st][id]; }); });
        delete dbNahradni.k[slug]; return;
      }
      t.objectStore('k').delete(slug);
      ['p', 'v'].forEach(function (st) {
        t.objectStore(st).index('k').openCursor(IDBKeyRange.only(slug)).onsuccess = function (e) {
          var c = e.target.result; if (c) { c.delete(); c.continue(); }
        };
      });
    });
  }
  function dbSmazVse() {
    hlubokaVynuluj();
    memy.cache = null;
    return tx(['p', 'k', 'v', 'b', 'm'], 'readwrite', function (t) {
      if (!t) { dbNahradni = { p: {}, k: {}, v: {}, b: {}, m: {} }; return; }
      ['p', 'k', 'v', 'b', 'm'].forEach(function (st) { t.objectStore(st).clear(); });
    });
  }
  /* otisky z modelu: {id, k, m (model), q: Int8Array} */
  function dbUlozOtisky(seznam) {
    if (!seznam.length) return Promise.resolve();
    return tx('v', 'readwrite', function (t) {
      if (!t) { seznam.forEach(function (o) { dbNahradni.v[o.id] = o; }); return; }
      var s = t.objectStore('v');
      seznam.forEach(function (o) { s.put(o); });
    });
  }
  function dbProjdiOtisky(fn) {
    return otevriDb().then(function () {
      if (!db) { Object.keys(dbNahradni.v).forEach(function (k) { fn(dbNahradni.v[k]); }); return; }
      return new Promise(function (ok, chyba) {
        var t = db.transaction('v', 'readonly');
        t.objectStore('v').openCursor().onsuccess = function (e) { var c = e.target.result; if (c) { fn(c.value); c.continue(); } };
        t.oncomplete = function () { ok(); };
        t.onerror = function () { chyba(t.error); };
      });
    });
  }
  function dbSmazOtisky() {
    hlubokaVynuluj();
    try { localStorage.removeItem(KLIC + 'stred'); } catch (e) { /* nic */ }
    return tx(['v', 'b', 'p'], 'readwrite', function (t) {
      if (!t) { dbNahradni.v = {}; dbNahradni.b = {}; Object.keys(dbNahradni.p).forEach(function (id) { var p = dbNahradni.p[id]; delete p.e; p.f = 1; }); return; }
      t.objectStore('v').clear(); t.objectStore('b').clear();
      t.objectStore('p').openCursor().onsuccess = function (e) {
        var c = e.target.result; if (!c) return;
        var p = c.value; if (p.e || !p.f) { delete p.e; p.f = 1; c.update(p); }
        c.continue();
      };
    });
  }
  function dbPocet() {
    return tx('p', 'readonly', function (t) {
      if (!t) return { v: Object.keys(dbNahradni.p).length };
      var out = { v: 0 };
      t.objectStore('p').count().onsuccess = function (e) { out.v = e.target.result; };
      return out;
    }).then(function (o) { return o.v; });
  }

  /* ======================================================================
     PŘENOS PAMĚTI (záloha do souboru a zpět)
     Databáze prohlížeče je vázaná na adresu webu: paměť z
     kapybara.okoun.cz na www.okoun.cz sama nepřejde. Záloha = jeden
     soubor (řádek = záznam, JSON), zůstává u tebe; nahraje se na nové
     adrese. Kluby s omezeným přístupem se nezálohují ani nenahrají.
     ====================================================================== */
  var PRENOS_STORES = ['k', 'p', 'v', 'm'];      // 'b' (hluboké bloky) se z 'v' postaví znovu
  var PRENOS_LS = ['nastaveni', 'stred', 'atlas', 'migrace04'];
  function b64(u8) {
    var s = '', K = 0x8000;
    for (var i = 0; i < u8.length; i += K) s += String.fromCharCode.apply(null, u8.subarray(i, i + K));
    return btoa(s);
  }
  function zB64(t) { var s = atob(t), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  var TYPY = { Int8Array: Int8Array, Uint8Array: Uint8Array, Uint16Array: Uint16Array, Int16Array: Int16Array, Uint32Array: Uint32Array, Int32Array: Int32Array, Float32Array: Float32Array, Float64Array: Float64Array };
  function nahradTyp(k, v) {
    if (v && ArrayBuffer.isView(v) && !(v instanceof DataView)) {
      var jm = v.constructor && v.constructor.name;
      if (TYPY[jm]) return { __ta: jm, b: b64(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)) };
    }
    return v;
  }
  function obnovTyp(k, v) {
    if (v && typeof v === 'object' && v.__ta && TYPY[v.__ta]) { var u = zB64(v.b); return new TYPY[v.__ta](u.buffer, 0, u.byteLength / TYPY[v.__ta].BYTES_PER_ELEMENT); }
    return v;
  }
  function klubZaznamu(st, r) { return st === 'k' ? r.slug : st === 'm' ? null : r.k; }
  function prenosExport(prubeh) {
    var casti = [], davka = [], om = omezene(), pocty = {};
    function dopln(radek) { davka.push(radek); if (davka.length >= 4000) { casti.push(new Blob([davka.join('\n') + '\n'])); davka = []; } }
    dopln(JSON.stringify({ hbxPamet: 1, verze: VERZE, z: location.host, cas: new Date().toISOString() }));
    PRENOS_LS.forEach(function (k) { var v = nacti(k, null); if (v != null) dopln(JSON.stringify({ s: 'ls', k: k, v: v })); });
    return otevriDb().then(function () {
      if (!db) throw new Error('databáze prohlížeče není dostupná');
      return PRENOS_STORES.reduce(function (pr, st) {
        return pr.then(function () {
          pocty[st] = 0;
          return new Promise(function (ok, chyba) {
            var t = db.transaction(st, 'readonly');
            t.objectStore(st).openCursor().onsuccess = function (e) {
              var c = e.target.result; if (!c) return;
              var r = c.value, kl = klubZaznamu(st, r);
              if (!(kl && om[kl])) {
                if (st === 'm' && r.kl && r.kl.some(function (x) { return om[x]; })) { /* mem z omezeného klubu vynechat */ }
                else { dopln(JSON.stringify({ s: st, r: r }, nahradTyp)); pocty[st]++; }
              }
              if (pocty[st] % 20000 === 0) prubeh('ukládám zálohu… ' + cislo(pocty.p || 0) + ' příspěvků');
              c.continue();
            };
            t.oncomplete = ok; t.onerror = function () { chyba(t.error); };
          });
        });
      }, Promise.resolve());
    }).then(function () {
      if (davka.length) casti.push(new Blob([davka.join('\n') + '\n']));
      var blob = new Blob(casti, { type: 'application/x-ndjson' });
      var a = el('a'); a.href = URL.createObjectURL(blob);
      a.download = 'okoun-pamet-' + new Date().toISOString().slice(0, 10) + '.ndjson';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
      return { pocty: pocty, velikost: blob.size };
    });
  }
  function prenosImport(soubor, prubeh) {
    var POS = 8 << 20, pos = 0, zbytek = '', hlavicka = null, om = omezene(), pocty = {}, fronty = {};
    var dec = new TextDecoder();
    function zapis(st) {
      var seznam = fronty[st]; fronty[st] = [];
      if (!seznam || !seznam.length) return Promise.resolve();
      return tx(st, 'readwrite', function (t) { var o = t.objectStore(st); seznam.forEach(function (r) { o.put(r); }); });
    }
    function zpracuj(radek) {
      if (!radek) return;
      var z = JSON.parse(radek, obnovTyp);
      if (!hlavicka) { if (!z.hbxPamet) throw new Error('tohle není záloha Paměti'); hlavicka = z; return; }
      if (z.s === 'ls') {
        if (z.k === 'nastaveni') { var n = Object.assign({}, z.v, { sber: false }); Object.keys(n).forEach(function (k) { if (k !== 'sber' && k in nast) nast[k] = n[k]; }); ulozNast(); }
        else if (nacti(z.k, null) == null) uloz(z.k, z.v);
        return;
      }
      if (PRENOS_STORES.indexOf(z.s) < 0 || !z.r) return;
      var kl = klubZaznamu(z.s, z.r);
      if (kl && om[kl]) return;
      (fronty[z.s] = fronty[z.s] || []).push(z.r);
      pocty[z.s] = (pocty[z.s] || 0) + 1;
    }
    function dalsi() {
      if (pos >= soubor.size) {
        zpracuj(zbytek.trim()); zbytek = '';
        return Promise.all(PRENOS_STORES.map(zapis));
      }
      var kus = soubor.slice(pos, pos + POS); pos += POS;
      return kus.arrayBuffer().then(function (buf) {
        var text = zbytek + dec.decode(new Uint8Array(buf), { stream: pos < soubor.size });
        var radky = text.split('\n'); zbytek = radky.pop();
        radky.forEach(zpracuj);
        prubeh('nahrávám zálohu… ' + Math.min(100, Math.round(pos / soubor.size * 100)) + ' %');
        return Promise.all(PRENOS_STORES.map(zapis));
      }).then(dalsi);
    }
    return otevriDb().then(function () {
      if (!db) throw new Error('databáze prohlížeče není dostupná');
      return dalsi();
    }).then(function () {
      // hluboká paměť se po načtení postaví znovu z otisků
      return tx('b', 'readwrite', function (t) { t.objectStore('b').clear(); });
    }).then(function () { hlubokaVynuluj(); uloz('prenos-hotovo', Date.now()); return { pocty: pocty, z: hlavicka && hlavicka.z }; });
  }

  /* ======================================================================
     SOUKROMÍ – stejné pravidlo jako kapybara+, AI agent a Mapa:
     klub s omezeným vstupem (accessMode jiný než OPEN / jen ke čtení,
     nebo canRead:false) = nic. Seznam takových klubů je sdílený
     (localStorage hbx2-omezene). Nevíme-li jistě, nečteme.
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
  function verdiktZBoardu(b) {
    if (!b) return null;
    if (b.canRead === false) return 'omezeny';
    var m = b.accessMode;
    if (typeof m === 'string') return (/^(OPEN|PUBLIC|READ_?ONLY|READONLY|READ)$/i.test(m) || /READ.?ONLY/i.test(m)) ? 'verejny' : 'omezeny';
    return null;
  }
  var verdikty = {};
  function omezeneJen() { try { return JSON.parse(localStorage.getItem('hbx2-omezene')) || {}; } catch (e) { return {}; } }
  /* kluby v odpadu (téma „Odpad“ v Atlasu) se nečtou ani neindexují */
  function odpad() { return nacti('odpad', {}) || {}; }
  function omezene() { var o = omezeneJen(), x = odpad(); for (var k in x) o[k] = 1; return o; }
  function oznacOmezeny(slug) {
    var o = omezeneJen();
    if (!o[slug]) { o[slug] = Date.now(); try { localStorage.setItem('hbx2-omezene', JSON.stringify(o)); } catch (e) { /* nic */ } }
    verdikty[slug] = 'omezeny';
    zapomenKlub(slug, true);
  }
  function soukromaStranka() {
    return /^\/(messages|zpravy|posta|mail|inbox|conversations|settings|nastaveni|profile\/edit|account)/i.test(location.pathname);
  }
  var overovani = {};
  function verdiktKlubu(slug) {
    if (omezene()[slug]) return Promise.resolve('omezeny');
    if (verdikty[slug]) return Promise.resolve(verdikty[slug]);
    var v = verdiktZTextu($$('script').map(function (s) { var t = s.textContent; return t.indexOf('verdiktZTextu') >= 0 ? '' : t; }).join('\n'), slug);
    if (v) { verdikty[slug] = v; if (v === 'omezeny') oznacOmezeny(slug); return Promise.resolve(v); }
    if (overovani[slug]) return overovani[slug];
    overovani[slug] = nactiStranku('/boards/' + encodeURIComponent(slug), slug)
      .then(function (s) { delete overovani[slug]; return s.verdikt; }, function () { delete overovani[slug]; return null; });
    return overovani[slug];
  }

  /* ======================================================================
     ČTENÍ PŘÍSPĚVKŮ
     ====================================================================== */
  function textZTela(telo) {
    if (!telo) return '';
    var k = telo.cloneNode(true);
    $$('blockquote, script, style, button, .hbp-cip, [class^="hbx"], [class^="hbm"], [class^="hbs"], .reply-ref', k).forEach(function (x) { x.remove(); });
    $$('br, p, div, li, h1, h2, h3, h4, tr', k).forEach(function (x) { x.appendChild(document.createTextNode('\n')); });
    $$('img[alt]', k).forEach(function (i) { var a = i.getAttribute('alt'); if (a && a.length > 2 && !/^https?:/.test(a)) i.replaceWith(document.createTextNode(' ' + a + ' ')); });
    // konce řádků zůstanou (stará citace „>“, podpisy), jinak mezery sloučit
    return (k.textContent || '').replace(/[^\S\n]+/g, ' ').replace(/ ?\n\s*/g, '\n').trim().slice(0, MAX_TEXT);
  }
  /* Obrázky v příspěvku. „Sdělení“ obrázku poskládáme z toho, co o něm
     víme bez dívání: popisek (alt/title), slova z názvu souboru, text
     odkazu – a ohlasy (co na něj ostatní hned napsali). Volitelně ho
     „uvidí“ i model (👁 v nastavení). */
  var RE_OBR = /\.(jpe?g|png|gif|webp|avif|bmp)(\?|#|$)/i;
  function abs(u) { try { return new URL(u, location.href).href; } catch (e) { return ''; } }
  function slovaZNazvu(u) {
    var c = '';
    try { c = decodeURIComponent(new URL(u, location.href).pathname.split('/').pop() || ''); } catch (e) { return ''; }
    c = c.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[-_.+~()\[\]]+/g, ' ');
    return c.split(/\s+/).filter(function (w) {
      return w.length >= 3 && w.length <= 24 && /[a-záčďéěíňóřšťúůýž]{3}/i.test(w) && !/\d{3}/.test(w) &&
        !(/^[0-9a-f]+$/i.test(w) && w.length > 7) &&
        !/^(img|dsc|dscn|image|images|photo|pic|screenshot|snimek|obrazek|foto|pxl|whatsapp|original|large|medium|small|thumb|scaled|upload|file|jpeg|unnamed|maxresdefault|default)$/i.test(w);
    }).join(' ');
  }
  function obrazkyZTela(telo) {
    var out = [], videne = {};
    if (!telo) return out;
    $$('img', telo).forEach(function (i) {
      if (out.length >= 4 || i.closest('blockquote, .avatar, [class^="hbx"], .hbp')) return;
      var src = i.getAttribute('data-src') || i.getAttribute('src') || '';
      if (!src || /^data:/.test(src)) return;
      var w = +i.getAttribute('width') || 0, h = +i.getAttribute('height') || 0;
      if ((w && w < 40) || (h && h < 40) || /emoji|smajl|smil|emot/i.test((i.getAttribute('class') || '') + ' ' + src)) return;
      var a = i.closest('a[href]'), cil = a && RE_OBR.test(a.getAttribute('href')) ? a.getAttribute('href') : src;
      var u = abs(src);
      if (!u || videne[u]) return;
      videne[u] = 1;
      var popis = [i.getAttribute('title'), a && a.getAttribute('title')].filter(function (x) { return x && x.length > 1 && !/^https?:/.test(x); }).join(' ');
      out.push([u, (popis + ' ' + slovaZNazvu(cil)).trim().slice(0, 200)]);
    });
    $$('a[href]', telo).forEach(function (a) {
      var href = a.getAttribute('href') || '';
      if (out.length >= 4 || !RE_OBR.test(href) || $('img', a) || a.closest('blockquote')) return;
      var u = abs(href);
      if (!u || videne[u]) return;
      videne[u] = 1;
      var t = (a.textContent || '').trim();
      out.push([u, ((/^https?:|^www\./.test(t) ? '' : t) + ' ' + slovaZNazvu(href)).trim().slice(0, 200)]);
    });
    return out;
  }
  function dejObrazky(p, telo) {
    var o = obrazkyZTela(telo);
    if (!o.length) return p;
    p.o = o.map(function (x) { return x[0]; });
    var ot = o.map(function (x) { return x[1]; }).filter(Boolean).join(' ');
    if (ot) p.ot = ot.slice(0, 400);
    return p;
  }
  /* Ohlasy: u příspěvku s obrázkem a málem slov si přibalíme začátek dvou
     nejbližších odpovědí ve vlákně (co ostatní na obrázek řekli). */
  function doplnOhlasy(posty) {
    posty.forEach(function (p) {
      if (!p.o || tokeny(p.x).length >= 14) return;
      var t0 = Date.parse(p.t) || 0;
      var dalsi = posty.filter(function (q) {
        var tq = Date.parse(q.t) || 0;
        return q !== p && q.r === p.r && q.a !== p.a && tq > t0 && tq - t0 < 36 * 3600000;
      }).sort(function (a, b) { return Date.parse(a.t) - Date.parse(b.t); }).slice(0, 2);
      if (dalsi.length) p.oh = dalsi.map(function (q) { return q.x.slice(0, 160); }).join(' · ');
    });
    return posty;
  }
  function nazevKlubuZDok(d) {
    var h = $('.board-header h1', d) || $('main h1', d);
    return h ? h.textContent.replace(/\s+/g, ' ').trim() : '';
  }
  function prispevkyZDok(d, slug) {
    var out = [];
    $$('article.post', d).forEach(function (a) {
      if (a.closest('.hbp, .hbm, .hbs, .hbx-ai, .hbx-okno-obsah')) return;
      var id = a.getAttribute('data-post-id') || (a.id || '').replace(/^p/, '');
      if (!/^\d+$/.test(id)) return;
      var telo = $('.body', a) || $('[class*="content"]', a);
      var x = textZTela(telo);
      if (!x && !(telo && $('img, a[href]', telo))) return;
      var au = $('.post-header .author, .author', a);
      var cas = $('time[datetime]', a);
      out.push(dejObrazky({ id: id, k: slug, r: a.getAttribute('data-thread-id') || id, a: au ? au.textContent.trim().slice(0, 60) : '', t: cas ? cas.getAttribute('datetime') : '', x: x }, telo));
    });
    return doplnOhlasy(out);
  }

  /* Stažení stránky klubu – tři cesty jako v kapybara+:
     1) data aplikace /boards/SLUG/__data.json (SvelteKit; nejlehčí),
     2) obyčejná stránka,
     3) skrytý rám (když Cloudflare / Tor odmítne přímé stažení).
     Vrací { posty: [...], verdikt, nazev }. */
  function strankaJeOvereni(text) { return /<title>\s*(Just a moment|Attention Required|Ověřování|One moment)/i.test(text.slice(0, 3000)) || /cf-chl-|challenge-platform|cf_chl_opt/i.test(text.slice(0, 30000)); }
  function dataUrl(url) {
    var u = new URL(url, location.href);
    u.pathname = u.pathname.replace(/\/$/, '') + '/__data.json';
    u.hash = '';
    return u.href;
  }
  /* devalue (formát dat SvelteKitu) – převzato z kapybara+ */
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
          if (typ === 'Promise') return (hotove[i] = { __hbxSlib: h(v[1]) });
          return (hotove[i] = null);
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
  function dataDosadSliby(v, sliby, hl) {
    if (!v || typeof v !== 'object' || hl > 40) return v;
    if ('__hbxSlib' in v) return v.__hbxSlib in sliby ? dataDosadSliby(sliby[v.__hbxSlib], sliby, hl + 1) : null;
    if (Array.isArray(v)) { for (var i = 0; i < v.length; i++) v[i] = dataDosadSliby(v[i], sliby, hl + 1); return v; }
    Object.keys(v).forEach(function (k) { v[k] = dataDosadSliby(v[k], sliby, hl + 1); });
    return v;
  }
  function dataProjdi(v, fn, hloubka, klic) {
    if (!v || typeof v !== 'object' || (hloubka || 0) > 30) return;
    fn(v, klic);
    if (Array.isArray(v)) v.forEach(function (x) { dataProjdi(x, fn, (hloubka || 0) + 1, klic); });
    else Object.keys(v).forEach(function (k) { dataProjdi(v[k], fn, (hloubka || 0) + 1, k); });
  }
  var parser = null;
  function teloZHtml(h) {
    parser = parser || new DOMParser();
    return parser.parseFromString('<div>' + String(h || '') + '</div>', 'text/html').body.firstChild;
  }
  function textZHtml(h) { return textZTela(teloZHtml(h)); }
  function zDat(text, slug) {
    var radky = String(text || '').split('\n').filter(function (x) { return x.trim(); });
    var hlava = JSON.parse(radky[0]);
    if (hlava.type === 'redirect') throw new Error('přesměrování');
    if (hlava.type !== 'data' || !Array.isArray(hlava.nodes)) throw new Error('data: ' + (hlava.type || '?'));
    var uzly = hlava.nodes.filter(function (n) { return n && n.type === 'data' && Array.isArray(n.data); }).map(function (n) { return devalueRozbal(n.data); });
    var sliby = {};
    radky.slice(1).forEach(function (r) {
      try { var c = JSON.parse(r); if (c && c.type === 'chunk' && c.data) sliby[c.id] = devalueRozbal(c.data); } catch (e) { /* nic */ }
    });
    uzly = uzly.map(function (u) { return dataDosadSliby(u, sliby, 0); });
    var board = null, posty = [], videlPosty = false;
    uzly.forEach(function (d) {
      dataProjdi(d, function (o, klic) {
        if (Array.isArray(o)) return;
        if (!board && klic === 'board' && o.slug && o.name && String(o.slug).toLowerCase() === slug) board = o;
        if (klic === 'postsPage' && Array.isArray(o.posts)) { videlPosty = true; posty = posty.concat(o.posts); }
      });
    });
    if (!videlPosty && !board) throw new Error('v datech nejsou příspěvky');
    var out = [];
    posty.forEach(function (q) {
      if (!q || q.id == null || q.isDeleted || q.hiddenByBlock || q.ignoredByMe) return;
      var telo = q.htmlBody ? teloZHtml(q.htmlBody) : null;
      var x = telo ? textZTela(telo) : String(q.body || '').replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT);
      if (!x && !(telo && $('img, a[href]', telo))) return;
      out.push(dejObrazky({ id: String(q.id), k: slug, r: String(q.rootId || q.id), a: String((q.author && q.author.login) || '').slice(0, 60), t: q.posted ? String(q.posted) : '', x: x }, telo));
    });
    doplnOhlasy(out);
    return { posty: out, verdikt: verdiktZBoardu(board), nazev: board ? String(board.name) : '' };
  }
  function zHtml(text, slug) {
    if (strankaJeOvereni(text)) throw new Error('ověření Cloudflare');
    parser = parser || new DOMParser();
    var d = parser.parseFromString(text, 'text/html');
    var posty = prispevkyZDok(d, slug);
    return { posty: posty, verdikt: verdiktZTextu(text, slug), nazev: nazevKlubuZDok(d), maData: text.indexOf('postsPage:') >= 0 };
  }
  var ramFronta = Promise.resolve();
  function strankaRamem(url) {
    var p = ramFronta.then(function () {
      return new Promise(function (ok, chyba) {
        var r = document.createElement('iframe');
        r.className = 'hbp-ram';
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
          setTimeout(function () {          // aplikace dokreslí příspěvky
            var d;
            try { d = r.contentDocument; } catch (e) { d = null; }
            if (!d || !d.documentElement) { konec(null, new Error('rám nejde přečíst')); return; }
            var text = '<!doctype html>' + d.documentElement.outerHTML;
            if (strankaJeOvereni(text)) { konec(null, new Error('ochrana Cloudflare – otevři Okoun v této kartě znovu a potvrď ověření')); return; }
            konec(text);
          }, 1500);
        });
        r.src = url;
        document.body.appendChild(r);
      });
    });
    ramFronta = p.catch(function () { /* další v řadě */ });
    return p;
  }
  var cesta = nacti('cesta', 'data');      // která cesta naposledy fungovala
  function nactiStranku(url, slug, setrne) {
    function data() {
      return stranyFetch(dataUrl(url), { credentials: 'include', cache: 'no-store', headers: { Accept: 'application/json, */*' } })
        .then(function (r) { if (!r.ok) throw new Error('data HTTP ' + r.status); return r.text(); })
        .then(function (t) { var v = zDat(t, slug); cesta = 'data'; return v; });
    }
    function stranka() {
      return stranyFetch(url, { credentials: 'include', cache: 'no-store', headers: { Accept: 'text/html,application/xhtml+xml' } })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(function (t) {
          var v = zHtml(t, slug);
          if (!v.posty.length && v.maData) throw new Error('příspěvky jen ve skriptu');
          cesta = 'stranka'; return v;
        });
    }
    function ram() { return strankaRamem(url).then(function (t) { var v = zHtml(t, slug); cesta = 'ram'; return v; }); }
    var poradi = cesta === 'ram' ? [ram, data, stranka] : cesta === 'stranka' ? [stranka, data, ram] : [data, stranka, ram];
    // pročítání na pozadí: jen lehké dotazy (data aplikace, případně jedna stránka),
    // nikdy skrytý rám s celou aplikací a nikdy obcházení ověření Cloudflare
    if (setrne) poradi = cesta === 'stranka' ? [stranka, data] : [data, stranka];
    var chyby = [];
    return poradi.reduce(function (p, f) {
      return p.catch(function (e) { if (e) chyby.push(e.message || String(e)); return f(); });
    }, Promise.reject(null)).then(function (v) { uloz('cesta', cesta); return v; }, function (e) {
      chyby.push(e && e.message || String(e));
      throw new Error(chyby.filter(Boolean).join(' · '));
    });
  }

  /* ======================================================================
     CEDNÍK – index a hledání podle významu
     Otisky slov: Random Indexing (Kanerva, Sahlgren) – každé slovo dostane
     náhodný řídký „podpis“ a jeho otisk je součet podpisů slov, mezi
     kterými se v textech vyskytuje (okno ±3 slova, váha podle vzdálenosti
     a vzácnosti souseda). Slova z podobných okolí mají podobné otisky.
     Otisk příspěvku = vážený součet otisků jeho slov (tf-idf).
     Spočítá se jednou při otevření Paměti (po dávkách, aby stránka
     nezamrzla), nové příspěvky se pak přidávají průběžně.
     ====================================================================== */
  var I = null;            // hotový index
  var stavba = null;       // Promise běžící stavby
  var OKNO_KONTEXTU = 3, NENUL = 8;

  function novyIndex() {
    return {
      slovnik: new Map(), kmeny: [], df: [], pD: [], pF: [], povrch: Object.create(null),
      N: 0, ids: [], kluby: [], klubIdx: new Map(), dK: [], dT: [], dA: [], dR: [], dO: [], dLen: [], dTerm: [], dTf: [],
      poId: new Map(), sumLen: 0, radek: null, TV: null, DV: new Int8Array(0), dNorm: new Float32Array(0), kap: 0,
      pridano: 0, hotovo: false,
      NV: null, nvNorm: null, nvKap: 0, ndim: 0, nvN: 0      // otisky z neuronového modelu
    };
  }
  function termId(X, k) {
    var t = X.slovnik.get(k);
    if (t === undefined) { t = X.kmeny.length; X.slovnik.set(k, t); X.kmeny.push(k); X.df.push(0); X.pD.push([]); X.pF.push([]); }
    return t;
  }
  function klubId(X, slug) {
    var i = X.klubIdx.get(slug);
    if (i === undefined) { i = X.kluby.length; X.klubIdx.set(slug, i); X.kluby.push(slug); }
    return i;
  }
  /* PODPISY: stejný závěr (2–12 slov), kterým autor končí aspoň 5 svých
     příspěvků a aspoň třetinu všech, se neindexuje. Pamatují se jen
     otisky (číselný hash autora a závěru), ne text. Poznají se při
     skládání paměti a platí od dalšího složení. */
  var RE_SL_PODPIS = /[0-9a-záčďéěíňóřšťúůýžäôĺľŕöü]+/gi;
  var PODPISY = null;
  function podpisy() { if (!PODPISY) PODPISY = new Set(nacti('podpisy', [])); return PODPISY; }
  function slovaSPozici(x) {
    var out = [], m; RE_SL_PODPIS.lastIndex = 0;
    while ((m = RE_SL_PODPIS.exec(x)) && out.length < 2000) out.push([bezDiakritiky(m[0].toLowerCase()), m.index]);
    return out;
  }
  function klicPodpisu(a, ws, k) {
    var c = []; for (var i = ws.length - k; i < ws.length; i++) c.push(ws[i][0]);
    return String(hash32(a + '|' + c.join(' ')));
  }
  function bezPodpisu(p, ws) {
    var x = String(p.x || ''), P = podpisy();
    if (!P.size || !p.a) return x;
    ws = ws || slovaSPozici(x);
    for (var k = Math.min(12, ws.length); k >= 2; k--) if (P.has(klicPodpisu(p.a, ws, k))) return x.slice(0, ws[ws.length - k][1]).replace(/[\s\-–—_=*~|]+$/, '');
    return x;
  }
  function podpisySbirej(X, p, ws) {
    var n = ws.length, S = X.podpisStat;
    X.autorPocet.set(p.a, (X.autorPocet.get(p.a) || 0) + 1);
    for (var k = 2; k <= Math.min(12, n - 2); k++) {
      var h = klicPodpisu(p.a, ws, k), c = (S.get(h) || 0) + 1;
      S.set(h, c);
      if (c === 2) X.podpisAutor.set(h, p.a);
    }
    if (S.size > 1200000) {                       // šetřit pamětí: zapomenout jednorázové konce
      S.forEach(function (c2, h2) { if (c2 <= X.podpisPrah) { S.delete(h2); X.podpisAutor.delete(h2); } });
      X.podpisPrah++;
    }
  }
  function podpisyUzavri(X) {
    if (!X.podpisStat) return;
    var nove = [];
    X.podpisStat.forEach(function (c, h) {
      if (c < 5) return;
      var a = X.podpisAutor.get(h), celkem = a ? X.autorPocet.get(a) || 0 : 0;
      if (celkem && c * 3 >= celkem) nove.push(h);
    });
    podpisy().forEach(function (h) { if (nove.indexOf(h) < 0) nove.push(h); });   // známé zůstávají (texty už jsou bez nich)
    nove = nove.slice(0, 5000);
    uloz('podpisy', nove); PODPISY = new Set(nove);
    X.podpisu = nove.length;
    X.podpisStat = X.podpisAutor = X.autorPocet = null;
  }
  /* BOTI: účty, které píšou automaticky. Pozná se to po složení paměti
     u autorů s aspoň 20 příspěvky: jméno s „bot/robot/rss/feed“, nebo
     ≥ 60 % příspěvků podle jedné šablony (stejná první tři slova, jiná
     čísla a odkazy), nebo ≥ 80 % jen odkaz s pár slovy a zároveň ≥ 30 %
     podle šablony (člověk, který sdílí písničky, botem není). Pamatuje
     se jen otisk jména. Jejich příspěvky se neindexují ani neukládají. */
  var BOTI = null;
  function boti() { if (!BOTI) BOTI = new Set(nacti('boti', [])); return BOTI; }
  function jeBot(a) { return !!a && boti().has(String(hash32('bot|' + a))); }
  function sablona(x) {
    var t = bezDiakritiky(String(x || '').toLowerCase()).replace(RE_ADRESA, ' U ').replace(/\d+/g, '0');
    return (t.match(/[a-z0]+/g) || []).slice(0, 3).join(' ');
  }
  function jenOdkaz(x) {
    var bez = String(x || '').replace(RE_ADRESA, function (m) { return jeAdresa(m) ? ' ' : m; });
    return bez.length < String(x || '').length && (bez.match(/[a-záčďéěíňóřšťúůýž]{2,}/gi) || []).length <= 12;
  }
  function botiSbirej(X, p) {
    var b = X.botStat.get(p.a);
    if (!b) { b = { n: 0, odkaz: 0, sab: new Map() }; X.botStat.set(p.a, b); }
    b.n++;
    if (jenOdkaz(p.x)) b.odkaz++;
    var s2 = sablona(p.x);
    if (s2.split(' ').length >= 2 && (b.sab.has(s2) || b.sab.size < 40)) b.sab.set(s2, (b.sab.get(s2) || 0) + 1);
  }
  function botiUzavri(X) {
    if (!X.botStat) return;
    var nove = [];
    X.botStat.forEach(function (b, a) {
      if (b.n < 20) return;
      var top = 0; b.sab.forEach(function (c) { if (c > top) top = c; });
      if (/(^|[^a-z])((ro)?bot|rss|feed)([^a-z]|$)/i.test(a) || top >= 0.6 * b.n || (b.odkaz >= 0.8 * b.n && top >= 0.3 * b.n)) nove.push(String(hash32('bot|' + a)));
    });
    if (nove.some(function (h) { return !boti().has(h); })) uloz('stihla1', false);   // noví boti → jejich uložené příspěvky pryč
    boti().forEach(function (h) { if (nove.indexOf(h) < 0) nove.push(h); });           // známí boti zůstávají
    uloz('boti', nove); BOTI = new Set(nove);
    X.botu = nove.length; X.botStat = null;
    if (nove.length) { X.botDoc = new Uint8Array(X.N); for (var d = 0; d < X.N; d++) if (jeBot(X.dA[d])) X.botDoc[d] = 1; }   // nově poznaní: z výsledků hned pryč
  }
  /* stejný text od stejného autora ve stejném klubu = jednou */
  function klicDuplikatu(p, x) {
    var t = bezDiakritiky(String(x).toLowerCase()).replace(/[^0-9a-z]+/g, ' ').trim();
    return hash32((p.k || '') + '|' + (p.a || '') + '|' + t) * 4096 + (t.length & 4095);
  }
  /* přidá příspěvek do slovníku a seznamů výskytů; vrátí sekvenci termů */
  function vlozDokument(X, p) {
    if (X.poId.has(p.id)) return null;
    var ws = p.a && (X.podpisStat || podpisy().size) ? slovaSPozici(String(p.x || '')) : null;
    if (X.podpisStat && p.a) { podpisySbirej(X, p, ws); botiSbirej(X, p); }
    if (jeBot(p.a)) { X.botuPrisp = (X.botuPrisp || 0) + 1; return null; }
    var x = bezPodpisu(p, ws);
    if (!X.duplikaty) X.duplikaty = new Set();
    var dup = klicDuplikatu(p, x);
    if (X.duplikaty.has(dup)) { X.duplikatu = (X.duplikatu || 0) + 1; return null; }
    X.duplikaty.add(dup);
    var tk = tokeny(x, X.povrch);
    if (LEX) lexPridej(LEX, x);
    // rozbité mezery („jduna ve čeři“): připsat, jak se to asi myslelo
    var opr = lexAktivni() ? textOprav(x) : '';
    if (opr) X.sOpravou = (X.sOpravou || 0) + 1;
    // skrytá vrstva: co znamenají okounské pojmy, co je na obrázku, co na něj řekli ostatní
    var navic = [opr, okoVyznam(x), p.ot || '', p.oh || ''].join(' ');
    if (navic.trim()) tk = tk.concat(tokeny(navic));
    if (tk.length < 1) return null;
    var d = X.N++;
    X.poId.set(p.id, d);
    X.ids.push(p.id); X.dK.push(klubId(X, p.k)); X.dT.push(Date.parse(p.t) || 0); X.dA.push(p.a || ''); X.dR.push(p.r || p.id); X.dO.push(p.o ? p.o.length : 0);
    var seq = new Uint32Array(tk.length), tf = new Map();
    for (var i = 0; i < tk.length; i++) { var t = termId(X, tk[i]); seq[i] = t; tf.set(t, (tf.get(t) || 0) + 1); }
    if (X.vyr && X.hotovo) for (i = 0; i + 1 < seq.length; i++) {       // nově přidané: i ustálené výrazy
      var vt = X.vyr.get(seq[i] * X.vyrM + seq[i + 1]);
      if (vt !== undefined) tf.set(vt, (tf.get(vt) || 0) + 1);
    }
    var terms = new Uint32Array(tf.size), tfs = new Uint16Array(tf.size), j = 0;
    tf.forEach(function (f, t) { terms[j] = t; tfs[j] = Math.min(f, 65535); j++; X.df[t]++; X.pD[t].push(d); X.pF[t].push(f); });
    X.dTerm.push(terms); X.dTf.push(tfs); X.dLen.push(tk.length); X.sumLen += tk.length;
    return seq;
  }
  /* připíše příspěvku další kmeny (opravená slova) */
  function doplnTermy(X, d, kmeny, seqs) {
    if (!kmeny.length) return;
    var terms = X.dTerm[d], tfs = X.dTf[d], ma = new Set(terms), pridat = [];
    kmeny.forEach(function (k) { var t = termId(X, k); if (!ma.has(t)) { ma.add(t); pridat.push(t); } });
    if (!pridat.length) return;
    var nt = new Uint32Array(terms.length + pridat.length), nf = new Uint16Array(terms.length + pridat.length);
    nt.set(terms); nf.set(tfs);
    pridat.forEach(function (t, i) { nt[terms.length + i] = t; nf[terms.length + i] = 1; X.df[t]++; X.pD[t].push(d); X.pF[t].push(1); });
    X.dTerm[d] = nt; X.dTf[d] = nf; X.dLen[d] += pridat.length; X.sumLen += pridat.length;
    if (seqs) {          // do kontextu slov (otisky slov) jde opravená podoba
      var i = X.poId && seqs.length > d ? d : -1;
      if (i >= 0 && seqs[i]) { var ns = new Uint32Array(seqs[i].length + pridat.length); ns.set(seqs[i]); ns.set(pridat, seqs[i].length); seqs[i] = ns; }
    }
  }
  function idf(X, t) { return Math.log((X.N + 1) / (X.df[t] + 0.5)); }
  /* náhodný řídký podpis slova (pozice a znaménka z hashe kmene) */
  function podpis(k) {
    var h = hash32(k), pos = new Uint8Array(NENUL), zn = new Int8Array(NENUL);
    for (var i = 0; i < NENUL; i++) {
      h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0;
      pos[i] = h % D; zn[i] = (h >>> 8) & 1 ? 1 : -1;
    }
    return { pos: pos, zn: zn };
  }
  function zajistiKapacitu(X, n) {
    if (n <= X.kap) return;
    var k = Math.max(n, Math.ceil(X.kap * 1.5) + 1024);
    var dv = new Int8Array(k * D); dv.set(X.DV);
    var nn = new Float32Array(k); nn.set(X.dNorm);
    X.DV = dv; X.dNorm = nn; X.kap = k;
  }
  /* otisk dokumentu → kvantovaný do Int8 */
  function otiskDokumentu(X, d) {
    var v = new Float32Array(D), terms = X.dTerm[d], tfs = X.dTf[d], ma = false;
    for (var i = 0; i < terms.length; i++) {
      var t = terms[i], r = X.radek && t < X.radek.length ? X.radek[t] : -1;
      if (r < 0) continue;
      var w = (1 + Math.log(tfs[i])) * idf(X, t), o = r * D;
      for (var j = 0; j < D; j++) v[j] += w * X.TV[o + j];
      ma = true;
    }
    zajistiKapacitu(X, d + 1);
    var o2 = d * D;
    if (!ma) { X.dNorm[d] = 0; return; }
    var mx = 0;
    for (j = 0; j < D; j++) if (Math.abs(v[j]) > mx) mx = Math.abs(v[j]);
    var s = mx > 0 ? 127 / mx : 0, nn = 0;
    for (j = 0; j < D; j++) { var q = Math.round(v[j] * s); X.DV[o2 + j] = q; nn += q * q; }
    X.dNorm[d] = Math.sqrt(nn);
    if (X.dLen[d] < 5) X.dNorm[d] *= 5 / Math.max(1, X.dLen[d]);   // krátké příspěvky mají slabší otisk
  }

  /* ======================================================================
     VÝRAZY A VÝZNAMY – Paměť chápe víc než samostatná slova.
     1) Ustálené výrazy („prodlužovací pes“, „kočičí zlato“): dvojice slov,
        které spolu chodí mnohem častěji než náhodou (NPMI ≥ 0,45, výraz
        tvoří ≥ 8 % výskytů vzácnějšího slova) a píšou je ≥ 3 lidé, jsou
        v indexu jedno slovo s vlastním otiskem významu.
     2) Víc významů jednoho slova („pes“ zvíře × prodlužovačka): výskyty
        častého slova se roztřídí podle toho, o čem příspěvek je (otisky
        příspěvků, dvě skupiny); významy se pojmenují slovy, která je od
        sebe nejvíc odlišují. Každý příspěvek dostane slovo „ve svém“ významu.
     Počítá se v prohlížeči při každém skládání paměti, nic se neposílá.
     ====================================================================== */
  var VYR_MAX = 5000, SMYSL_KAND = 800, SMYSL_VZOREK = 160, SMYSL_SIL = 0.12, SMYSL_PREKRYV = 0.4;
  function najdiVyrazy(X, seqs, prubeh) {
    X.vyr = null; X.vyrazu = 0;
    var M = X.kmeny.length, cnt = new Uint32Array(M), T = 0, i, b;
    for (i = 0; i < seqs.length; i++) { var s0 = seqs[i]; T += s0.length; for (b = 0; b < s0.length; b++) cnt[s0[b]]++; }
    if (T < 3000) return Promise.resolve();
    var spatne = new Uint8Array(M), maxDf = Math.max(50, X.N * 0.15);
    for (var t = 0; t < M; t++) { var k = X.kmeny[t]; if (povrch(X, t).length < 3 || /\d/.test(k) || X.df[t] > maxDf) spatne[t] = 1; }
    var par = new Map(), prah = 1;
    i = 0;
    function davka() {
      var konec = Math.min(seqs.length, i + 2000);
      for (; i < konec; i++) {
        var s1 = seqs[i];
        for (var a = 0; a + 1 < s1.length; a++) {
          var x = s1[a], y = s1[a + 1];
          if (x === y || spatne[x] || spatne[y] || cnt[x] < 3 || cnt[y] < 3) continue;
          var kl = x * M + y;
          par.set(kl, (par.get(kl) || 0) + 1);
        }
        if (par.size > 1500000) { par.forEach(function (n, kk) { if (n <= prah) par.delete(kk); }); prah++; }
      }
      prubeh('Hledám ustálené výrazy… ' + Math.round(100 * i / Math.max(1, seqs.length)) + ' %');
      if (i < seqs.length) return chvilka().then(davka);
    }
    return Promise.resolve().then(davka).then(function () {
      var minN = Math.max(4, Math.round(T / 2e6)), kand = new Map();
      par.forEach(function (n, kl) {
        if (n < minN) return;
        var x = Math.floor(kl / M), y = kl - x * M, cx = cnt[x], cy = cnt[y];
        var npmi = Math.log(n * T / (cx * cy)) / -Math.log(n / T);
        if (npmi < 0.45 || n / Math.min(cx, cy) < 0.08) return;
        kand.set(kl, { x: x, y: y, n: n, npmi: npmi, au: [] });
      });
      par = null;
      if (!kand.size) return;
      for (i = 0; i < seqs.length; i++) {
        var s2 = seqs[i], au = X.dA[i];
        if (!au) continue;
        for (b = 0; b + 1 < s2.length; b++) {
          var c = kand.get(s2[b] * M + s2[b + 1]);
          if (c && c.au.length < 3 && c.au.indexOf(au) < 0) c.au.push(au);
        }
      }
      var vyb = [];
      kand.forEach(function (c) {
        if (c.au.length < 3) return;                                  // ≥ 3 lidé
        if (jeBezne(povrch(X, c.x) + ' ' + povrch(X, c.y))) return;  // běžné spojení není výraz
        vyb.push(c);
      });
      vyb.sort(function (p, q) { return q.n * q.npmi - p.n * p.npmi; });
      vyb = vyb.slice(0, VYR_MAX);
      if (!vyb.length) return;
      X.vyr = new Map(); X.vyrM = M; X.vyrInfo = new Map(); X.vyrSlova = new Map();
      vyb.forEach(function (c) {
        var klic = X.kmeny[c.x] + ' ' + X.kmeny[c.y];
        var tt = termId(X, klic);
        X.povrch[klic] = [povrch(X, c.x) + ' ' + povrch(X, c.y), 1];
        X.vyr.set(c.x * M + c.y, tt);
        X.vyrInfo.set(tt, { x: c.x, y: c.y, n: c.n, npmi: c.npmi });
        [c.x, c.y].forEach(function (w) { var l = X.vyrSlova.get(w); if (!l) X.vyrSlova.set(w, l = []); l.push(tt); });
      });
      // v kontextu slov je výraz jedno slovo (pes z prodlužovačky „nekazí“ psa zvíře)
      for (i = 0; i < seqs.length; i++) {
        var s3 = seqs[i], hit = false;
        for (b = 0; b + 1 < s3.length; b++) if (X.vyr.has(s3[b] * M + s3[b + 1])) { hit = true; break; }
        if (!hit) continue;
        var nove = [], extra = [];
        for (b = 0; b < s3.length; b++) {
          var v = b + 1 < s3.length ? X.vyr.get(s3[b] * M + s3[b + 1]) : undefined;
          var v2 = b + 2 < s3.length ? X.vyr.get(s3[b + 1] * M + s3[b + 2]) : undefined;
          if (v !== undefined && v2 !== undefined && silaVyr(v2) > silaVyr(v)) v = undefined;   // řetěz: vyhrává silnější dvojice
          if (v !== undefined) { nove.push(v); extra.push(X.kmeny[v]); b++; } else nove.push(s3[b]);
        }
        seqs[i] = Uint32Array.from(nove);
        doplnTermy(X, i, extra, null);
      }
      // výrazy, které v řetězech prohrály a zbylo jim málo příspěvků, nejsou výrazy
      X.vyrInfo.forEach(function (v, tt) {
        if (X.df[tt] >= Math.max(3, minN)) return;
        X.vyr.delete(v.x * M + v.y); X.vyrInfo.delete(tt);
        [v.x, v.y].forEach(function (w) { var l = X.vyrSlova.get(w); if (l) l.splice(l.indexOf(tt), 1); });
      });
      X.vyrazu = X.vyrInfo.size;
    });
    function silaVyr(tt) { var c = X.vyrInfo.get(tt); return c ? c.n * c.npmi : 0; }
  }
  function radekTV(X, t) { return X.radek && t < X.radek.length ? X.radek[t] : -1; }
  function cosTV(X, a, b) {
    var ra = radekTV(X, a), rb = radekTV(X, b);
    if (ra < 0 || rb < 0) return 0;
    var s = 0, oa = ra * D, ob = rb * D;
    for (var j = 0; j < D; j++) s += X.TV[oa + j] * X.TV[ob + j];
    return s;
  }
  /* výraz znamená něco jiného než jeho slova zvlášť, když se o něm mluví
     v jiných souvislostech než o aspoň jednom z jeho slov („prodlužovací
     pes“ × pes) – takové výrazy Paměť ukazuje a nabízí */
  /* oborovost slova: jak moc se jeho rozložení po klubech liší od rozložení
     všech příspěvků (KL divergence). Obecná slova („hlavně“, „dlouho“) jsou
     všude, oborová („pes“, „myš“, „jistič“) jen někde. */
  var OBOROVE = 0.9;
  function oborovost(X, t) {
    if (!X.tKL || X.tKL.length < X.kmeny.length) {
      var st = X.tKL; X.tKL = new Float32Array(X.kmeny.length).fill(-1); if (st) X.tKL.set(st);
    }
    if (X.tKL[t] >= 0) return X.tKL[t];
    if (!X.klubN) { X.klubN = new Float64Array(X.kluby.length); for (var d = 0; d < X.N; d++) X.klubN[X.dK[d]]++; }
    var m = new Map(), dd = X.pD[t], kl = 0;
    dd.forEach(function (d2) { m.set(X.dK[d2], (m.get(X.dK[d2]) || 0) + 1); });
    m.forEach(function (n, k) { var q = n / dd.length, p = X.klubN[k] / X.N; kl += q * Math.log(q / p); });
    return (X.tKL[t] = dd.length ? kl : 0);
  }
  var VYR_PREKRYV = 0.35, VYR_COS = 0.5;
  function rozlozeni(X, docs) {
    var m = new Map(), c = new Float32Array(D), n = 0;
    docs.forEach(function (d) { m.set(X.dK[d], (m.get(X.dK[d]) || 0) + 1 / docs.length); var o = d * D, nn = X.dNorm[d]; if (nn) { for (var j = 0; j < D; j++) c[j] += X.DV[o + j] / nn; n++; } });
    return { kluby: m, stred: n ? normuj(c) : null };
  }
  function vyrazyJine(X) {
    if (!X.vyrInfo) return;
    X.vyrInfo.forEach(function (v, t) {
      var mam = new Set(X.pD[t]), R1 = rozlozeni(X, X.pD[t]);
      v.jiny = false; v.prekryv = 1; v.cos = 1;
      if (mam.size < 5) return;
      [v.x, v.y].forEach(function (w) {
        if (oborovost(X, w === v.x ? v.y : v.x) < OBOROVE) return;   // druhé slovo musí nést obsah („prodlužovací“, ne „aspoň“)
        // slovo s více významy: výraz patří (skoro) celý k jednomu z nich
        var sm = X.smysly && X.smysly.get(w);
        if (sm) {
          var n0 = 0, n1 = 0, s0 = new Set(X.pD[sm[0].t]), s1 = new Set(X.pD[sm[1].t]);
          mam.forEach(function (d) { if (s0.has(d)) n0++; else if (s1.has(d)) n1++; });
          if (Math.max(n0, n1) >= 0.7 * mam.size) { v.jiny = true; v.smysl = n0 > n1 ? 0 : 1; }
          return;
        }
        if (oborovost(X, w) < OBOROVE) return;          // obecné slovo nic nedokazuje
        var bez = X.pD[w].filter(function (d) { return !mam.has(d); });
        if (bez.length < Math.max(5, 0.2 * mam.size)) return;
        var R2 = rozlozeni(X, bez), pr = 0, c = 0, j;
        R1.kluby.forEach(function (a, k) { pr += Math.min(a, R2.kluby.get(k) || 0); });
        if (R1.stred && R2.stred) for (j = 0; j < D; j++) c += R1.stred[j] * R2.stred[j];
        if (pr < v.prekryv) { v.prekryv = pr; v.cos = c; }
        if (pr <= VYR_PREKRYV && c < VYR_COS) v.jiny = true;
      });
    });
  }
  function jeJinyVyraz(X, t) { var v = X.vyrInfo && X.vyrInfo.get(t); return !!(v && v.jiny); }
  function najdiVyznamy(X, prubeh) {
    X.smysly = new Map(); X.smyslOd = new Map();
    if (X.N < 300 || !X.TV) { vyrazyJine(X); return Promise.resolve(); }
    var minDf = Math.max(20, Math.round(X.N * 0.0003)), maxDf = Math.max(minDf * 3, X.N * 0.1);
    var kand = [];
    for (var t = 0; t < X.kmeny.length; t++) {
      var k = X.kmeny[t];
      if (X.df[t] < minDf || X.df[t] > maxDf || povrch(X, t).length < 3 || /[ \d#]/.test(k) || radekTV(X, t) < 0 || oborovost(X, t) < OBOROVE) continue;
      kand.push(t);
    }
    kand.sort(function (a, b) { return X.df[b] - X.df[a]; });
    kand = kand.slice(0, SMYSL_KAND);
    var noveRadky = [], dotcene = new Set(), i = 0;
    function vektorDok(d) {
      var o = d * D, n = 0, x = new Float32Array(D), j;
      for (j = 0; j < D; j++) { x[j] = X.DV[o + j]; n += x[j] * x[j]; }
      if (!n) return null;
      n = Math.sqrt(n); for (j = 0; j < D; j++) x[j] /= n;
      return x;
    }
    function dot(a, b) { var s = 0; for (var j = 0; j < D; j++) s += a[j] * b[j]; return s; }
    function jedno(w) {
      var docs = X.pD[w], n = docs.length, krok = Math.max(1, n / SMYSL_VZOREK), vz = [], vec = [], j, p;
      for (var s = 0; s < n && vz.length < SMYSL_VZOREK; s += krok) {
        var d = docs[Math.floor(s)], x = vektorDok(d);
        if (x && !(X.botDoc && X.botDoc[d])) { vz.push(d); vec.push(x); }
      }
      var m = vz.length;
      if (m < 24) return;
      var mu = new Float32Array(D);
      vec.forEach(function (x) { for (j = 0; j < D; j++) mu[j] += x[j] / m; });
      var ok = [];
      vec.forEach(function (x, ix) { for (j = 0; j < D; j++) x[j] -= mu[j]; if (normuj(x)) ok.push(ix); });
      if (ok.length < 24) return;
      vz = ok.map(function (ix) { return vz[ix]; }); vec = ok.map(function (ix) { return vec[ix]; }); m = vz.length;
      // dvě skupiny (sférické k-means, start z nejvzdálenějších bodů)
      var c1 = vec[0], c2 = null, min = 2;
      vec.forEach(function (x) { var q = dot(x, c1); if (q < min) { min = q; c2 = x; } });
      min = 2; vec.forEach(function (x) { var q = dot(x, c2); if (q < min) { min = q; c1 = x; } });
      c1 = Float32Array.from(c1); c2 = Float32Array.from(c2);
      var prirazeni = new Uint8Array(m);
      for (var it = 0; it < 8; it++) {
        var n1 = new Float32Array(D), n2 = new Float32Array(D);
        for (p = 0; p < m; p++) { var jedna = dot(vec[p], c1) >= dot(vec[p], c2); prirazeni[p] = jedna ? 0 : 1; pricti(jedna ? n1 : n2, vec[p], 1); }
        if (!normuj(n1) || !normuj(n2)) return;
        c1 = n1; c2 = n2;
      }
      var vel = [0, 0], sil = 0;
      for (p = 0; p < m; p++) { vel[prirazeni[p]]++; var a1 = dot(vec[p], c1), a2 = dot(vec[p], c2); sil += prirazeni[p] ? a2 - a1 : a1 - a2; }
      sil /= m;
      if (Math.min(vel[0], vel[1]) < Math.max(8, 0.15 * m) || sil < SMYSL_SIL) return;
      // pojmenování: slova, která skupiny od sebe nejvíc odlišují
      var poc = [new Map(), new Map()], lidi = [new Set(), new Set()];
      for (p = 0; p < m; p++) {
        var g = prirazeni[p], dd = vz[p], tt = X.dTerm[dd];
        if (X.dA[dd]) lidi[g].add(X.dA[dd]);
        for (var q2 = 0; q2 < tt.length; q2++) { var u = tt[q2]; if (u !== w && X.df[u] >= 3) poc[g].set(u, (poc[g].get(u) || 0) + 1); }
      }
      if (lidi[0].size < 3 || lidi[1].size < 3) return;
      var smysly = [0, 1].map(function (g) {
        var o = 1 - g, lw = new Map(), st = [];
        poc[g].forEach(function (a, u) {
          var bb = poc[o].get(u) || 0;
          var lo = Math.log((a + 0.5) / (vel[g] + 1)) - Math.log((bb + 0.5) / (vel[o] + 1));
          if (lo > 0.7 && a >= 2) lw.set(u, Math.min(3, lo));
          if (lo > 0.9 && a >= Math.max(3, 0.1 * vel[g]) && !(X.smyslOd && X.smyslOd.has(u)) && !jeUlomek(X, u) && oborovost(X, u) >= OBOROVE &&
              !(X.vyrInfo && X.vyrInfo.has(u))) st.push([u, lo * Math.log(1 + a)]);
        });
        st.sort(function (x, y) { return y[1] - x[1]; });
        return { stitky: st.slice(0, 3).map(function (x) { return x[0]; }), lw: lw, c: g ? c2 : c1 };
      });
      if (smysly[0].stitky.length < 2 || smysly[1].stitky.length < 2) return;
      // přiřadit všechny příspěvky se slovem (jen jisté)
      var prir = [[], []];
      for (p = 0; p < n; p++) {
        var d2 = docs[p], x2 = vektorDok(d2);
        if (!x2) continue;
        for (j = 0; j < D; j++) x2[j] -= mu[j];
        if (!normuj(x2)) continue;
        var sk = dot(x2, smysly[0].c) - dot(x2, smysly[1].c), tt2 = X.dTerm[d2], L = 0;
        for (var q3 = 0; q3 < tt2.length; q3++) L += (smysly[0].lw.get(tt2[q3]) || 0) - (smysly[1].lw.get(tt2[q3]) || 0);
        var hr = L ? 0.1 : 0.2;                    // bez odlišujících slov musí být souvislost zřetelnější
        sk += 0.15 * L;
        if (sk >= hr) prir[0].push(d2); else if (sk <= -hr) prir[1].push(d2);
      }
      if (prir[0].length < 5 || prir[1].length < 5) return;
      // významy žijí v různých částech Okouna: rozložení po klubech se smí překrývat jen málo
      var pk = [new Map(), new Map()], prekryv = 0;
      [0, 1].forEach(function (g) { prir[g].forEach(function (d4) { pk[g].set(X.dK[d4], (pk[g].get(X.dK[d4]) || 0) + 1 / prir[g].length); }); });
      pk[0].forEach(function (a, kk) { prekryv += Math.min(a, pk[1].get(kk) || 0); });
      if (prekryv > SMYSL_PREKRYV) return;
      var zaznam = smysly.map(function (sm, g) {
        var klic = X.kmeny[w] + '#' + (g + 1), tt3 = termId(X, klic);
        X.povrch[klic] = [povrch(X, w), 1];
        X.smyslOd.set(tt3, w);
        prir[g].forEach(function (d3) { doplnTermy(X, d3, [klic], null); dotcene.add(d3); });
        // otisk významu = slovo posunuté ke svým odlišujícím slovům
        var v = new Float32Array(D), rw = radekTV(X, w);
        if (rw >= 0) for (j = 0; j < D; j++) v[j] = 0.5 * X.TV[rw * D + j];
        var top = Array.from(sm.lw.entries()).sort(function (x, y) { return y[1] - x[1]; }).slice(0, 10);
        top.forEach(function (x) { var ru = radekTV(X, x[0]); if (ru >= 0) for (j = 0; j < D; j++) v[j] += x[1] / 3 * X.TV[ru * D + j]; });
        if (normuj(v)) noveRadky.push([tt3, v]);
        return { t: tt3, stitky: sm.stitky, lw: sm.lw, n: prir[g].length };
      });
      X.smysly.set(w, zaznam);
    }
    function davka() {
      var konec = Math.min(kand.length, i + 40);
      for (; i < konec; i++) jedno(kand[i]);
      prubeh('Rozlišuji významy slov… ' + Math.round(100 * i / Math.max(1, kand.length)) + ' %');
      if (i < kand.length) return chvilka().then(davka);
    }
    return Promise.resolve().then(davka).then(function () {
      vyrazyJine(X);
      if (!noveRadky.length) return;
      var R = X.TV.length / D, tv = new Float32Array((R + noveRadky.length) * D);
      tv.set(X.TV);
      var rad = new Int32Array(X.kmeny.length).fill(-1); rad.set(X.radek.subarray(0, Math.min(X.radek.length, rad.length)));
      noveRadky.forEach(function (x, ix) { tv.set(x[1], (R + ix) * D); rad[x[0]] = R + ix; });
      X.TV = tv; X.radek = rad;
      dotcene.forEach(function (d) { otiskDokumentu(X, d); });
    });
  }

  /* dotaz: které dvojice slov jsou ustálené výrazy a který význam víceznačného slova se myslí */
  function vyrazyDotazu(X, text) {
    var out = { vyrazy: [], casti: new Set(), smysly: [] };
    var ts = [];
    tokeny(text || '').forEach(function (k) { var t = X.slovnik.get(k); ts.push(t === undefined ? -1 : t); });
    if (X.vyr) for (var i = 0; i + 1 < ts.length; i++) {
      if (ts[i] < 0 || ts[i + 1] < 0) continue;
      var v = X.vyr.get(ts[i] * X.vyrM + ts[i + 1]);
      if (v !== undefined && out.vyrazy.indexOf(v) < 0) { out.vyrazy.push(v); out.casti.add(ts[i]); out.casti.add(ts[i + 1]); }
    }
    if (!X.smysly || !X.smysly.size) return out;
    var videne = new Set();
    ts.forEach(function (w) {
      if (w < 0 || videne.has(w) || out.casti.has(w) || !X.smysly.has(w)) return;
      videne.add(w);
      var sm = X.smysly.get(w), ostatni = ts.filter(function (u) { return u >= 0 && u !== w; });
      out.vyrazy.forEach(function (v) { ostatni.push(v); });
      var sk = sm.map(function (x) {
        var s = 0;
        ostatni.forEach(function (u) { s += (x.lw.get(u) || 0) + 2 * Math.max(0, cosTV(X, u, x.t)); });
        return s;
      });
      var auto = -1;
      if (ostatni.length && Math.abs(sk[0] - sk[1]) >= 0.3) auto = sk[0] > sk[1] ? 0 : 1;
      out.smysly.push({ w: w, sm: sm, auto: auto });
    });
    return out;
  }
  function popisSmyslu(X, x) { return x.stitky.slice(0, 3).map(function (t) { return povrch(X, t); }).join(', '); }
  function jeSmysl(X, t) { return !!(X.smyslOd && X.smyslOd.has(t)); }

  function postavIndex(prubeh) {
    if (stavba) return stavba;
    var X = novyIndex(), seqs = [];
    X.podpisStat = new Map(); X.podpisAutor = new Map(); X.autorPocet = new Map(); X.podpisPrah = 1; X.botStat = new Map();
    var t0 = Date.now();
    prubeh = prubeh || function () {};
    var omez = omezene();
    stavba = lexNacti().then(function () {
      LEX = lexNovy();                         // slovník tvarů se počítá znovu z živé paměti
      return dbProjdiZive(function (davka) {
      for (var i = 0; i < davka.length; i++) {
        var p = davka[i];
        if (omez[p.k] || X.N >= MAX_PRISPEVKU) continue;
        var s = vlozDokument(X, p);
        if (s) seqs.push(s);
      }
      prubeh('Čtu paměť… ' + cislo(X.N) + ' příspěvků');
      });
    }).then(function () {
      LEX.hotovy = true;
      // poprvé (bez uloženého slovníku) – druhý průchod: opravit mezery teď, když je slovník celý
      if (LEXB && LEXB.tok) return;
      return dbProjdiZive(function (davka) {
        for (var i = 0; i < davka.length; i++) {
          var p = davka[i], d = X.poId.get(p.id);
          if (d === undefined) continue;
          var opr = textOprav(bezPodpisu(p), LEX);
          if (!opr) continue;
          X.sOpravou = (X.sOpravou || 0) + 1;
          doplnTermy(X, d, tokeny(opr), seqs);
        }
        prubeh('Hledám slova rozbitá mezerami… ' + cislo(X.sOpravou || 0));
      });
    }).then(function () {
      return najdiVyrazy(X, seqs, prubeh);
    }).then(function () {
      lexUloz(LEX);
      podpisyUzavri(X); botiUzavri(X);
      // které termy dostanou otisk
      var kandidati = [];
      for (var t = 0; t < X.kmeny.length; t++) if (X.df[t] >= 2) kandidati.push(t);
      kandidati.sort(function (a, b) { return X.df[b] - X.df[a]; });
      kandidati = kandidati.slice(0, MAX_SLOV);
      X.radek = new Int32Array(X.kmeny.length).fill(-1);
      kandidati.forEach(function (t, r) { X.radek[t] = r; });
      X.TV = new Float32Array(kandidati.length * D);
      // podpisy sousedů (jen termy s df ≥ 2) a jejich váhy
      var pPos = new Uint8Array(X.kmeny.length * NENUL), pZn = new Int8Array(X.kmeny.length * NENUL), vaha = new Float32Array(X.kmeny.length);
      for (t = 0; t < X.kmeny.length; t++) {
        if (X.df[t] < 2) continue;
        var pd = podpis(X.kmeny[t]);
        pPos.set(pd.pos, t * NENUL); pZn.set(pd.zn, t * NENUL);
        vaha[t] = Math.log((X.N + 1) / X.df[t]);
      }
      var i = 0;
      function davkaKontextu() {
        var konec = Math.min(seqs.length, i + 1500);
        for (; i < konec; i++) {
          var s = seqs[i], n = s.length;
          for (var a = 0; a < n; a++) {
            var r = X.radek[s[a]];
            if (r < 0) continue;
            var o = r * D;
            var od = Math.max(0, a - OKNO_KONTEXTU), po = Math.min(n - 1, a + OKNO_KONTEXTU);
            for (var b = od; b <= po; b++) {
              if (b === a) continue;
              var u = s[b], w = vaha[u];
              if (!w || u === s[a]) continue;
              w /= Math.abs(a - b);
              var q = u * NENUL;
              for (var z = 0; z < NENUL; z++) X.TV[o + pPos[q + z]] += w * pZn[q + z];
            }
          }
        }
        prubeh('Počítám otisky slov… ' + Math.round(100 * i / Math.max(1, seqs.length)) + ' %');
        if (i < seqs.length) return chvilka().then(davkaKontextu);
      }
      return Promise.resolve().then(davkaKontextu).then(function () {
        seqs = null;
        // normalizace, odečíst společný směr (zlepší rozlišení), znovu normalizovat
        var R = kandidati.length, prumer = new Float64Array(D), r, j, o, nn;
        for (r = 0; r < R; r++) {
          o = r * D; nn = 0;
          for (j = 0; j < D; j++) nn += X.TV[o + j] * X.TV[o + j];
          nn = Math.sqrt(nn) || 1;
          for (j = 0; j < D; j++) { X.TV[o + j] /= nn; prumer[j] += X.TV[o + j]; }
        }
        for (j = 0; j < D; j++) prumer[j] /= Math.max(1, R);
        for (r = 0; r < R; r++) {
          o = r * D; nn = 0;
          for (j = 0; j < D; j++) { X.TV[o + j] -= prumer[j]; nn += X.TV[o + j] * X.TV[o + j]; }
          nn = Math.sqrt(nn) || 1;
          for (j = 0; j < D; j++) X.TV[o + j] /= nn;
        }
        zajistiKapacitu(X, X.N);
        var d = 0;
        function davkaDokumentu() {
          var konec = Math.min(X.N, d + 4000);
          for (; d < konec; d++) otiskDokumentu(X, d);
          prubeh('Počítám otisky příspěvků… ' + Math.round(100 * d / Math.max(1, X.N)) + ' %');
          if (d < X.N) return chvilka().then(davkaDokumentu);
        }
        return davkaDokumentu();
      }).then(function () {
        if (X.radek.length < X.kmeny.length) { var nr0 = new Int32Array(X.kmeny.length).fill(-1); nr0.set(X.radek); X.radek = nr0; }
        return najdiVyznamy(X, prubeh);
      }).then(function () {
        prubeh('Načítám otisky z modelu…');
        return nactiOtiskyDoIndexu(X);
      }).then(function () {
        X.hotovo = true; X.cas = Date.now() - t0;
        I = X; stavba = null;
        return X;
      });
    }).catch(function (e) { stavba = null; throw e; });
    return stavba;
  }
  /* průběžné doplnění (příspěvky přečtené po stavbě indexu) */
  function pridejDoIndexu(posty) {
    if (!I || !I.hotovo) return;
    var omez = omezene();
    posty.forEach(function (p) {
      if (omez[p.k] || I.N >= MAX_PRISPEVKU) return;
      var s = vlozDokument(I, p);
      if (!s) return;
      if (I.radek.length < I.kmeny.length) { var nr = new Int32Array(I.kmeny.length).fill(-1); nr.set(I.radek); I.radek = nr; }
      otiskDokumentu(I, I.N - 1);
      I.pridano++;
    });
    if (nast.model && !prohl.bezi) { clearTimeout(pridejDoIndexu.t); pridejDoIndexu.t = setTimeout(spustProhlubovani, 2000); }
  }
  function indexZastaraly() { return I && I.pridano > Math.max(500, I.N * 0.2); }

  /* --------------------------- vektory dotazu -------------------------- */
  function vektorZTermu(X, terms, vahy) {
    var v = new Float32Array(D), ma = false;
    for (var i = 0; i < terms.length; i++) {
      var t = terms[i], r = t < X.radek.length ? X.radek[t] : -1;
      if (r < 0) continue;
      var w = (vahy ? vahy[i] : 1) * idf(X, t), o = r * D;
      for (var j = 0; j < D; j++) v[j] += w * X.TV[o + j];
      ma = true;
    }
    return ma ? normuj(v) : null;
  }
  function vektorDokumentu(X, d) {
    var v = new Float32Array(D), o = d * D, n = X.dNorm[d];
    if (!n) return null;
    for (var j = 0; j < D; j++) v[j] = X.DV[o + j];
    return normuj(v);
  }
  function normuj(v) {
    var n = 0, j;
    for (j = 0; j < v.length; j++) n += v[j] * v[j];
    n = Math.sqrt(n);
    if (!n) return null;
    for (j = 0; j < v.length; j++) v[j] /= n;
    return v;
  }
  function pricti(cil, v, w) { if (v && v.length === cil.length) for (var j = 0; j < v.length; j++) cil[j] += w * v[j]; }
  /* nejbližší slova k vektoru (příbuzná slova z paměti) */
  function blizkaSlova(X, v, kolik, krome) {
    var R = X.TV.length / D, nej = [];
    var hranice = -1, maxDf = Math.max(30, X.N * 0.25);
    var podleRadku = new Int32Array(R);
    for (var t = 0; t < X.radek.length; t++) if (X.radek[t] >= 0) podleRadku[X.radek[t]] = t;
    for (var r = 0; r < R; r++) {
      var tt = podleRadku[r];
      if (X.df[tt] < 3 || X.df[tt] > maxDf || (krome && krome.has(tt)) || jeSmysl(X, tt) || (X.vyrInfo && X.vyrInfo.has(tt) && !jeJinyVyraz(X, tt))) continue;
      var o = r * D, s = 0;
      for (var j = 0; j < D; j++) s += X.TV[o + j] * v[j];
      if (s <= hranice && nej.length >= kolik) continue;
      nej.push([tt, s]);
      if (nej.length > kolik * 3) { nej.sort(function (a, b) { return b[1] - a[1]; }); nej.length = kolik; hranice = nej[kolik - 1][1]; }
    }
    nej.sort(function (a, b) { return b[1] - a[1]; });
    return nej.slice(0, kolik).filter(function (x) { return x[1] > 0.25; });      // jen jisté souvislosti
  }
  /* DROBNÉ PŘEKLEPY (Damerau-Levenshtein, 1 úprava, slova od 5 písmen):
     dotaz s překlepem najde správný tvar (ten musí být v paměti aspoň
     10× častější) a správný dotaz najde i vzácné překlepy v příspěvcích. */
  var ABECEDA = 'abcdefghijklmnopqrstuvwxyz';
  function varianty1(k) {
    var out = new Set(), i, c, n = k.length;
    for (i = 0; i < n; i++) {
      out.add(k.slice(0, i) + k.slice(i + 1));                                     // chybí
      if (i + 1 < n) out.add(k.slice(0, i) + k[i + 1] + k[i] + k.slice(i + 2));     // prohozená
      for (c = 0; c < 26; c++) out.add(k.slice(0, i) + ABECEDA[c] + k.slice(i + 1)); // jiné
    }
    for (i = 0; i <= n; i++) for (c = 0; c < 26; c++) out.add(k.slice(0, i) + ABECEDA[c] + k.slice(i)); // navíc
    out.delete(k);
    return out;
  }
  function preklepyDotazu(X, text) {
    var out = [], videno = new Set();
    (cistyText(text).toLowerCase().match(RE_SLOVO) || []).forEach(function (w) {
      if (w.length < 5) return;
      var k = kmen(w);
      if (!k || k.length < 4 || videno.has(k)) return;
      videno.add(k);
      var t = X.slovnik.get(k), df = t === undefined ? 0 : X.df[t], nej = null, vzacne = [];
      varianty1(k).forEach(function (v) {
        var u = X.slovnik.get(v);
        if (u === undefined) return;
        var du = X.df[u];
        if (du >= 3 && du >= 10 * Math.max(1, df)) { if (!nej || du > X.df[nej]) nej = u; }
        else if (df >= 3 && df >= 10 * du && du <= Math.max(5, X.N * 0.0002)) vzacne.push(u);
      });
      if (nej !== null) out.push({ t: nej, oprava: true, z: w });
      vzacne.slice(0, 3).forEach(function (u) { out.push({ t: u, oprava: false }); });
    });
    return out;
  }
  /* úlomek slova z klubů s rozbitými mezerami („gu“, „láš“) – nenabízet */
  function jeUlomek(X, t) {
    var L = lexAktivni(), w = bezDiakritiky(povrch(X, t));
    if (!L) return false;
    return w.length <= 3 && lexPocet(L, w) < 20 || jeSlepenec(L, w, lexPocet(L, w));
  }
  function povrch(X, t) { var p = X.povrch[X.kmeny[t]]; return p ? p[0] : X.kmeny[t]; }

  /* ------------------------------ hledání ------------------------------ */
  /* dotaz: { text, plus:Set(t), minus:Set(t), lehce:Set(t), vektory:[{v,w}], klub: slug|null, vynech:Set(d) } */
  function hledej(X, q) {
    var tk = tokeny(q.text || ''), terms = [], videne = new Set();
    tk.forEach(function (k) { var t = X.slovnik.get(k); if (t !== undefined && !videne.has(t)) { videne.add(t); terms.push(t); } });
    var tPlus = q.plus ? Array.from(q.plus) : [], tLehce = q.lehce ? Array.from(q.lehce) : [], tStred = q.stredne ? Array.from(q.stredne) : [];
    // vektor dotazu
    var qv = new Float32Array(D), ma = false;
    // ustálený výraz v dotazu: význam celku, ne jeho částí („prodlužovací pes“ ≠ pes)
    var vyrT = q.vyrazy || [], casti = q.casti || new Set();
    var proVektor = terms.filter(function (t) { return !casti.has(t); }).concat(vyrT.filter(function (t) { return radekTV(X, t) >= 0; }));
    if (vyrT.length && proVektor.length === vyrT.filter(function (t) { return radekTV(X, t) < 0; }).length) proVektor = terms;
    var smAno = q.smyslAno || [], smNe = q.smyslNe || [];
    var zTextu = proVektor.length ? vektorZTermu(X, proVektor) : null;
    if (smAno.length) { var vsm = vektorZTermu(X, smAno); if (vsm) { if (!zTextu) zTextu = vsm; else { pricti(zTextu, vsm, 0.8); normuj(zTextu); } } }
    if (zTextu) { pricti(qv, zTextu, 1); ma = true; }
    if (tPlus.length) { var vp = vektorZTermu(X, tPlus); if (vp) { pricti(qv, vp, 0.8); ma = true; } }
    if (tStred.length) { var vs = vektorZTermu(X, tStred); if (vs) { pricti(qv, vs, terms.length ? 0.5 : 1); ma = true; } }
    (q.vektory || []).forEach(function (x) { if (x.v) { pricti(qv, x.v, x.w); ma = true; } });
    qv = ma ? normuj(qv) : null;
    // BM25 termy s vahami
    var bmT = [], bmW = [];
    terms.forEach(function (t) { if (!q.minus || !q.minus.has(t)) { bmT.push(t); bmW.push(1); } });
    tPlus.forEach(function (t) { if (bmT.indexOf(t) < 0) { bmT.push(t); bmW.push(1); } });
    tStred.forEach(function (t) { if (bmT.indexOf(t) < 0 && (!q.minus || !q.minus.has(t))) { bmT.push(t); bmW.push(0.7); } });
    tLehce.forEach(function (t) { if (bmT.indexOf(t) < 0 && (!q.minus || !q.minus.has(t))) { bmT.push(t); bmW.push(0.3); } });
    vyrT.forEach(function (t) { if (bmT.indexOf(t) < 0) { bmT.push(t); bmW.push(1.5); } });
    smAno.forEach(function (t) { if (bmT.indexOf(t) < 0) { bmT.push(t); bmW.push(0.8); } });
    var klub = q.klub != null ? X.klubIdx.get(q.klub) : null;
    if (q.klub != null && klub === undefined) return { vysledky: [], terms: terms, qv: qv, zadne: 'klub' };
    var N = X.N, bm = new Float32Array(N), avg = X.sumLen / Math.max(1, N), k1 = 1.2, b = 0.75, maxBm = 0;
    var nHlav = 0, shod = new Uint8Array(N), hlavniT = new Set(terms);
    bmT.forEach(function (t, i) {
      var idfb = Math.log(1 + (N - X.df[t] + 0.5) / (X.df[t] + 0.5)) * bmW[i], dd = X.pD[t], ff = X.pF[t];
      var hlavni = hlavniT.has(t) && bmW[i] === 1;
      if (hlavni) nHlav++;
      for (var j = 0; j < dd.length; j++) {
        var d = dd[j], f = ff[j];
        bm[d] += idfb * f * (k1 + 1) / (f + k1 * (1 - b + b * X.dLen[d] / avg));
        if (hlavni && shod[d] < 255) shod[d]++;
      }
    });
    // koordinace (jako klasický Lucene): příspěvek se všemi slovy dotazu před tím s jedním
    if (nHlav > 1) for (var dk = 0; dk < N; dk++) if (bm[dk]) bm[dk] *= shod[dk] / nHlav;
    // přesná shoda = všechna slova dotazu (nebo pojem v uvozovkách ověřený v textu)
    var presne = new Uint8Array(N), presnych = 0;
    if (nHlav) for (dk = 0; dk < N; dk++) if (shod[dk] === nHlav) presne[dk] = 2; else if (shod[dk]) presne[dk] = 1;
    // pojmy v uvozovkách: body jen za slova po sobě (ověřeno v textu), ne za jednotlivá slova
    var frazeT = [];
    (q.fraze || []).forEach(function (F) {
      var kand = prunikFraze(X, F.ids);
      if (!kand.length) return;
      F.ids.forEach(function (t) { if (frazeT.indexOf(t) < 0) frazeT.push(t); });
      var nP = F.over ? Math.max(1, F.over.ano.size) : kand.length;
      var idfP = Math.log(1 + (N - nP + 0.5) / (nP + 0.5)) * F.w;
      kand.forEach(function (d) {
        var fakt = F.over ? (F.over.ano.has(d) ? 1 : F.over.ne.has(d) ? 0.1 : 0.5) : 0.5;
        if (fakt === 1 && (!nHlav || shod[d] === nHlav)) presne[d] = 2; else if (fakt >= 0.5 && !presne[d]) presne[d] = 1;
        bm[d] += idfP * fakt * (k1 + 1) / (1 + k1 * (1 - b + b * X.dLen[d] / avg));
      });
    });
    // zvolený význam: příspěvky v jiném významu slova jdou níž
    var jinySmysl = null;
    if (smNe.length) {
      jinySmysl = new Uint8Array(N);
      smNe.forEach(function (t) { X.pD[t].forEach(function (d) { jinySmysl[d] = 1; }); });
      smAno.forEach(function (t) { X.pD[t].forEach(function (d) { jinySmysl[d] = 0; }); });
      for (var dj = 0; dj < N; dj++) if (jinySmysl[dj] && presne[dj]) presne[dj]--;
    }
    var vyrazene = new Uint8Array(N);
    if (q.minus) q.minus.forEach(function (t) { X.pD[t].forEach(function (d) { vyrazene[d] = 1; }); });
    if (q.vynech) q.vynech.forEach(function (d) { if (d < N) vyrazene[d] = 1; });
    if (X.botDoc) for (var bd = 0; bd < X.botDoc.length; bd++) if (X.botDoc[bd]) vyrazene[bd] = 1;
    // kosinus pro všechny (v rozsahu)
    var cos = new Float32Array(N), sum = 0, cnt = 0, maxCos = 0;
    if (qv) {
      for (var d = 0; d < N; d++) {
        if (vyrazene[d] || (klub != null && X.dK[d] !== klub) || !X.dNorm[d]) continue;
        var o = d * D, s = 0;
        for (var j = 0; j < D; j++) s += X.DV[o + j] * qv[j];
        s /= X.dNorm[d];
        cos[d] = s; sum += s; cnt++;
        if (s > maxCos) maxCos = s;
      }
    }
    for (d = 0; d < N; d++) if (bm[d] > maxBm && !vyrazene[d] && (klub == null || X.dK[d] === klub)) maxBm = bm[d];
    var prumer = cnt ? sum / cnt : 0, rozpeti = Math.max(1e-6, maxCos - prumer);
    // neuronové otisky (pokud jsou): hlavní síto významu
    var ncos = null, nPrumer = 0, nRozp = 1;
    if (q.nv && X.nvN && q.nv.length === X.ndim) {
      ncos = new Float32Array(N);
      var ns = 0, nc = 0, nMax = -1, nd = X.ndim, nv = q.nv;
      for (d = 0; d < N; d++) {
        if (vyrazene[d] || (klub != null && X.dK[d] !== klub) || d >= X.nvKap || !X.nvNorm[d]) continue;
        var o2 = d * nd, s2 = 0;
        for (j = 0; j < nd; j++) s2 += X.NV[o2 + j] * nv[j];
        s2 /= X.nvNorm[d];
        ncos[d] = s2; ns += s2; nc++;
        if (s2 > nMax) nMax = s2;
      }
      if (nc) { nPrumer = ns / nc; nRozp = Math.max(1e-6, nMax - nPrumer); } else ncos = null;
    }
    var vyznam = !!(qv || ncos);
    // krátký dotaz = spíš fulltext (přesná slova váží víc), delší popis = spíš význam
    var vahaCos = vyznam ? (maxBm > 0 ? (ncos ? (terms.length <= 2 ? 0.5 : 0.65) : 0.6) : 1) : 0, vahaBm = maxBm > 0 ? (vyznam ? 1 - vahaCos : 1) : 0;
    var kandidati = [], maPresne = false;
    for (d = 0; d < N; d++) if (presne[d] && !vyrazene[d] && (klub == null || X.dK[d] === klub)) { maPresne = true; break; }
    for (d = 0; d < N; d++) {
      if (vyrazene[d] || (klub != null && X.dK[d] !== klub)) continue;
      var c = qv ? Math.max(0, (cos[d] - prumer) / rozpeti) : 0;
      if (ncos) c = (d < X.nvKap && X.nvNorm[d]) ? 0.85 * Math.max(0, (ncos[d] - nPrumer) / nRozp) + 0.15 * c : 0.6 * c;
      var sk = vahaCos * c + vahaBm * (maxBm > 0 ? bm[d] / maxBm : 0);
      if (q.obr && X.dO[d]) sk = sk * 1.3 + 0.06;          // ptá se po obrázcích
      if (jinySmysl && jinySmysl[d]) { sk *= 0.35; c *= 0.35; }
      // pořadí: nejdřív všechna slova dotazu, pak část, pak jen podobné;
      // samotná doplněná slova („hledám i“) ani podobnost nález nevyvolají, když existuje přesný
      if (presne[d]) { if (presne[d] === 2) presnych++; kandidati.push([d, sk + 10 * presne[d], sk]); }
      else if (sk > 0.18 && (!maPresne || c >= 0.55)) kandidati.push([d, sk, sk]);
    }
    kandidati.sort(function (a, b2) { return b2[1] - a[1]; });
    kandidati = kandidati.slice(0, 400).map(function (x) { return [x[0], x[2]]; });
    return { vysledky: kandidati, presnych: presnych, jenPodobne: maPresne === false && (terms.length > 0 || (q.fraze || []).length > 0), terms: terms.concat(frazeT.filter(function (t) { return terms.indexOf(t) < 0; })), qv: qv, neuron: !!ncos };
  }
  /* proč se příspěvek našel: slova, která nejvíc přispěla */
  function proc(X, d, qv, zvyraznit) {
    var terms = X.dTerm[d], tfs = X.dTf[d], out = [];
    for (var i = 0; i < terms.length; i++) {
      var t = terms[i], r = t < X.radek.length ? X.radek[t] : -1, s = 0;
      if (jeSmysl(X, t)) continue;
      if (zvyraznit.has(t)) s += 1;
      if (r >= 0 && qv) { var o = r * D, c = 0; for (var j = 0; j < D; j++) c += X.TV[o + j] * qv[j]; s += Math.max(0, c); }
      s *= (1 + Math.log(tfs[i])) * idf(X, t);
      if (s > 0) out.push([t, s]);
    }
    out.sort(function (a, b) { return b[1] - a[1]; });
    return out.slice(0, 4).map(function (x) { return x[0]; });
  }

  /* ------------------------------ proudy ------------------------------- */
  /* k-means nad otisky nejlepších nálezů; popisek = nejtypičtější slova */
  function proudy(X, vysledky) {
    var horni = vysledky.slice(0, 160);
    var sNV = horni.filter(function (x) { return !chybiOtisk(X, x[0]); }).length;
    var neuron = X.nvN > 0 && sNV >= horni.length * 0.6;
    var vzorek = horni.filter(function (x) { return neuron ? !chybiOtisk(X, x[0]) : X.dNorm[x[0]]; });
    var n = vzorek.length;
    if (n < 12) return [];
    var k = Math.max(2, Math.min(6, Math.round(Math.sqrt(n / 6))));
    var V = vzorek.map(function (x) { return neuron ? vektorNV(X, x[0]) : vektorDokumentu(X, x[0]); });
    var DD = V[0].length;
    // k-means++ (deterministicky: první = nejlepší nález)
    var stredy = [V[0].slice()], i, j, c;
    while (stredy.length < k) {
      var nejdal = -1, idx = 0;
      for (i = 0; i < n; i++) {
        var nej = -2;
        for (c = 0; c < stredy.length; c++) { var s = 0; for (j = 0; j < DD; j++) s += V[i][j] * stredy[c][j]; if (s > nej) nej = s; }
        var dist = (1 - nej) * vzorek[i][1];
        if (dist > nejdal) { nejdal = dist; idx = i; }
      }
      stredy.push(V[idx].slice());
    }
    var prirazeni = new Int32Array(n);
    for (var it = 0; it < 12; it++) {
      for (i = 0; i < n; i++) {
        var best = 0, bs = -2;
        for (c = 0; c < k; c++) { var s2 = 0; for (j = 0; j < DD; j++) s2 += V[i][j] * stredy[c][j]; if (s2 > bs) { bs = s2; best = c; } }
        prirazeni[i] = best;
      }
      for (c = 0; c < k; c++) {
        var nv = new Float32Array(DD), m = 0;
        for (i = 0; i < n; i++) if (prirazeni[i] === c) { m++; for (j = 0; j < DD; j++) nv[j] += V[i][j]; }
        if (m) stredy[c] = normuj(nv) || stredy[c];
      }
    }
    // popisky: slova častá v proudu a vzácná v ostatních nálezech
    var celkem = new Map();
    var skupiny = [];
    for (c = 0; c < k; c++) skupiny.push({ cleny: [], slova: new Map() });
    for (i = 0; i < n; i++) {
      var g = skupiny[prirazeni[i]], d = vzorek[i][0];
      g.cleny.push(d);
      var terms = X.dTerm[d];
      for (j = 0; j < terms.length; j++) {
        var t = terms[j];
        if (X.df[t] < 2) continue;
        g.slova.set(t, (g.slova.get(t) || 0) + 1);
        celkem.set(t, (celkem.get(t) || 0) + 1);
      }
    }
    var out = [];
    skupiny.forEach(function (g, ci) {
      if (g.cleny.length < 3) return;
      var sk = [];
      g.slova.forEach(function (f, t) {
        if (f < 2) return;
        var uvnitr = f / g.cleny.length, venku = (celkem.get(t) - f + 0.5) / Math.max(1, n - g.cleny.length);
        sk.push([t, uvnitr * Math.log(1 + uvnitr / venku) * Math.sqrt(idf(X, t))]);
      });
      sk.sort(function (a, b) { return b[1] - a[1]; });
      var stitky = [], kmenyStitku = {};
      sk.forEach(function (x) { if (stitky.length < 3 && !kmenyStitku[X.kmeny[x[0]]]) { kmenyStitku[X.kmeny[x[0]]] = 1; stitky.push(povrch(X, x[0])); } });
      if (!stitky.length) return;
      out.push({ stitky: stitky, cleny: new Set(g.cleny), stred: neuron ? null : stredy[ci], stredNV: neuron ? stredy[ci] : null, n: g.cleny.length });
    });
    out.sort(function (a, b) { return b.n - a.n; });
    return out;
  }

  /* ======================================================================
     MOTOR VÝZNAMU – vícejazyčný neuronový model (multilingual-e5-small)
     Běží na samostatné stránce projektu (motor/pamet-motor.html) ve
     skrytém rámu, případně v malém okně, když Okoun rám nepustí.
     Texty se předávají jen uvnitř prohlížeče (postMessage); stránka
     motoru si jednou stáhne model z Hugging Face a dál počítá offline.
     ====================================================================== */
  var MOTORY = ['https://trendspotter.github.io/okoun-cz/motor/pamet-motor.html',
    'https://raw.githack.com/trendspotter/okoun-cz/main/motor/pamet-motor.html'];
  var MODEL_ID = 'Xenova/multilingual-e5-small';
  var motor = { stav: 'vypnuty', zprava: '', procenta: 0, mb: 0, okno: null, puvod: '', ram: null, dim: 384, zarizeni: '', cekaji: new Map(), citac: 0, slib: null, handshake: null };
  function motorAdresy() { return nast.motorUrl ? [nast.motorUrl] : MOTORY; }
  function puvodUrl(u) { try { return new URL(u).origin; } catch (e) { return ''; } }

  window.addEventListener('message', function (ev) {
    var d = ev.data;
    if (!d || d.okoun !== 'pamet-motor') return;
    if (!motorAdresy().some(function (u) { return puvodUrl(u) === ev.origin; })) return;
    if (d.typ === 'ahoj' || d.typ === 'jsem-tu') { if (motor.handshake) motor.handshake(ev.source, ev.origin, d); return; }
    if (!motor.okno || ev.source !== motor.okno) return;
    if (d.typ === 'stahovani' && d.co === 'oci') { oci.procenta = d.procenta || 0; oci.mb = d.mb || 0; prekresliPaticku(); return; }
    if (d.typ === 'stahovani') { motor.stav = 'stahuje'; motor.procenta = d.procenta || 0; motor.mb = d.mb || 0; prekresliPaticku(); return; }
    if (d.typ === 'pripraven') {
      var bylo = motor.stav;
      motor.stav = 'pripraven'; motor.dim = d.dim || 384; motor.zarizeni = d.zarizeni || ''; motor.zprava = '';
      prekresliPaticku();
      if (bylo !== 'pripraven') { spustProhlubovani(); if (okno && !okno.hidden && hq.text) spust(false); }
      return;
    }
    if (d.typ === 'chyba' && d.id == null) { motor.stav = 'chyba'; motor.zprava = String(d.zprava || ''); prekresliPaticku(); return; }
    var c = motor.cekaji.get(d.id);
    if (!c) return;
    motor.cekaji.delete(d.id);
    clearTimeout(c.t);
    if (d.typ === 'chyba') c.chyba(new Error(d.zprava || 'motor')); else c.ok(d);
  });
  function posliMotoru(z, prenos) {
    try { motor.okno.postMessage(Object.assign({ okoun: 'pamet' }, z), motor.puvod, prenos || []); return true; } catch (e) { return false; }
  }
  function zkusRam(url) {
    return new Promise(function (ok) {
      var r = document.createElement('iframe');
      r.className = 'hbp-motor';
      r.setAttribute('aria-hidden', 'true');
      r.tabIndex = -1;
      r.title = 'Motor Paměti';
      r.style.cssText = 'position:fixed;left:-9999px;top:0;width:40px;height:40px;opacity:0;pointer-events:none;border:0;';
      var hotovo = false, t = setTimeout(function () { konec(false); }, 20000);
      motor.handshake = function (src, puvod) {
        if (src !== r.contentWindow) return;
        motor.okno = src; motor.puvod = puvod; motor.ram = r;
        konec(true);
      };
      function konec(v) {
        if (hotovo) return;
        hotovo = true; clearTimeout(t); motor.handshake = null;
        if (!v) r.remove();
        ok(v);
      }
      r.addEventListener('load', function () {
        var n = 0;
        (function pozdrav() {
          if (hotovo) return;
          try { r.contentWindow.postMessage({ okoun: 'pamet', typ: 'ahoj' }, puvodUrl(url)); } catch (e) { /* nic */ }
          if (++n < 24) setTimeout(pozdrav, 500);
        })();
      });
      r.src = url;
      document.body.appendChild(r);
    });
  }
  function pripojMotor() {
    if (!nast.model) return Promise.resolve(false);
    if (motor.stav === 'pripraven') return Promise.resolve(true);
    if (motor.slib) return motor.slib;
    motor.stav = 'pripojuji'; motor.zprava = ''; prekresliPaticku();
    motor.slib = motorAdresy().reduce(function (p, url) {
      return p.then(function (hotovo) { return hotovo || zkusRam(url); });
    }, Promise.resolve(false)).then(function (ok) {
      motor.slib = null;
      if (!ok) { motor.stav = 'blokovano'; prekresliPaticku(); return false; }
      motor.stav = 'stahuje'; motor.procenta = 0;
      posliMotoru({ typ: 'start' });
      prekresliPaticku();
      return true;
    });
    return motor.slib;
  }
  /* Když Okoun skrytý rám nepustí: motor v malém okně (musí ho otevřít klepnutí) */
  function otevriMotorOkno() {
    var adresy = motorAdresy(), i = 0;
    var w = window.open(adresy[0], 'okoun-pamet-motor', 'width=480,height=300');
    if (!w) { motor.zprava = 'prohlížeč nedovolil otevřít okno'; prekresliPaticku(); return; }
    motor.stav = 'pripojuji'; prekresliPaticku();
    var hotovo = false, pokusu = 0;
    motor.handshake = function (src, puvod) {
      if (src !== w || hotovo) return;
      hotovo = true; motor.handshake = null;
      motor.okno = w; motor.puvod = puvod; motor.ram = null;
      motor.stav = 'stahuje';
      posliMotoru({ typ: 'start' });
      prekresliPaticku();
    };
    (function pozdrav() {
      if (hotovo) return;
      if (w.closed) { motor.handshake = null; motor.stav = 'blokovano'; prekresliPaticku(); return; }
      try { w.postMessage({ okoun: 'pamet', typ: 'ahoj' }, puvodUrl(adresy[i])); } catch (e) { /* jiná adresa */ }
      pokusu++;
      if (pokusu % 30 === 0 && i < adresy.length - 1) { i++; try { w.location.href = adresy[i]; } catch (e) { /* nic */ } }
      if (pokusu < 30 * adresy.length) setTimeout(pozdrav, 500);
      else { motor.handshake = null; motor.stav = 'blokovano'; prekresliPaticku(); }
    })();
  }
  function motorZije() {
    if (motor.stav !== 'pripraven') return false;
    if (!motor.okno || motor.okno.closed || (motor.ram && !motor.ram.isConnected)) {
      motor.stav = 'vypnuty'; motor.okno = null; motor.ram = null; prekresliPaticku();
      return false;
    }
    return true;
  }
  function otisky(texty, dotaz) {
    if (!motorZije()) return Promise.reject(new Error('motor neběží'));
    return new Promise(function (ok, chyba) {
      var id = ++motor.citac;
      var t = setTimeout(function () { motor.cekaji.delete(id); chyba(new Error('motor neodpověděl')); }, 180000);
      motor.cekaji.set(id, { ok: ok, chyba: chyba, t: t });
      if (!posliMotoru({ typ: 'otisky', id: id, texty: texty, dotaz: !!dotaz })) { clearTimeout(t); motor.cekaji.delete(id); chyba(new Error('motor nedostupný')); }
    });
  }
  function kvantuj(v) {
    var mx = 0, j, q = new Int8Array(v.length);
    for (j = 0; j < v.length; j++) if (Math.abs(v[j]) > mx) mx = Math.abs(v[j]);
    var s = mx > 0 ? 127 / mx : 0;
    for (j = 0; j < v.length; j++) q[j] = Math.round(v[j] * s);
    return q;
  }
  /* neuronové otisky v indexu */
  function zajistiNV(X, n, nd) {
    if (X.ndim && X.ndim !== nd) return false;
    if (!X.ndim) X.ndim = nd;
    if (X.nvKap >= n) return true;
    var k = Math.max(n, Math.ceil((X.nvKap || 0) * 1.5) + 1024);
    var a = new Int8Array(k * nd); if (X.NV) a.set(X.NV);
    var b = new Float32Array(k); if (X.nvNorm) b.set(X.nvNorm);
    X.NV = a; X.nvNorm = b; X.nvKap = k;
    return true;
  }
  /* Kompaktní otisk pro hloubku: 384 hodnot po 4 bitech (192 B místo 384 B);
     přesný Int8 zůstává jen u příspěvků živé paměti. */
  function zabal4(q) {
    var mx = 0, j;
    for (j = 0; j < q.length; j++) if (Math.abs(q[j]) > mx) mx = Math.abs(q[j]);
    var s = mx ? 7 / mx : 0, out = new Uint8Array(Math.ceil(q.length / 2));
    for (j = 0; j < q.length; j++) { var v = Math.max(-7, Math.min(7, Math.round(q[j] * s))) + 8; out[j >> 1] |= (j & 1) ? v << 4 : v; }
    return out;
  }
  function rozbal4(b, n) {
    var q = new Int8Array(n || b.length * 2);
    for (var j = 0; j < q.length; j++) q[j] = (((j & 1) ? b[j >> 1] >> 4 : b[j >> 1] & 15) - 8) * 18;
    return q;
  }
  function otiskZeZaznamu(r) {
    if (!r) return null;
    if (r.q && r.m === MODEL_ID) return r.q;
    if (r.q4 && r.m4 === 1) return rozbal4(r.q4, 384);
    return null;
  }
  function vlozOtisk(X, d, q) {
    if (!zajistiNV(X, d + 1, q.length)) return;
    var o = d * X.ndim, n = 0;
    for (var j = 0; j < q.length; j++) { X.NV[o + j] = q[j]; n += q[j] * q[j]; }
    if (!X.nvNorm[d]) X.nvN = (X.nvN || 0) + 1;
    X.nvNorm[d] = Math.sqrt(n) || 0;
  }
  function vektorNV(X, d) {
    if (!X.nvNorm || d >= X.nvKap || !X.nvNorm[d]) return null;
    var v = new Float32Array(X.ndim), o = d * X.ndim;
    for (var j = 0; j < X.ndim; j++) v[j] = X.NV[o + j];
    return normuj(v);
  }
  /* přesné otisky jen pro příspěvky živé paměti (po dávkách, ne celá hloubka) */
  function nactiOtiskyDoIndexu(X) {
    var i = 0, KROK = 20000;
    function davka() {
      if (i >= X.N) return Promise.resolve();
      var od = i, po = Math.min(X.N, i + KROK); i = po;
      return tx('v', 'readonly', function (t) {
        var out = [];
        if (!t) { for (var d = od; d < po; d++) { var r = dbNahradni.v[X.ids[d]]; if (r) out.push(r); } return out; }
        var sv = t.objectStore('v');
        for (var d2 = od; d2 < po; d2++) sv.get(X.ids[d2]).onsuccess = function (e) { if (e.target.result) out.push(e.target.result); };
        return out;
      }).then(function (out) {
        out.forEach(function (rec) { var q = otiskZeZaznamu(rec); if (!q) return; var d = X.poId.get(rec.id); if (d != null) vlozOtisk(X, d, q); });
        return chvilka().then(davka);
      });
    }
    return davka().catch(function () { /* nic */ });
  }

  /* Prohlubování: otisky z modelu pro příspěvky, které je ještě nemají
     (nejdřív aktuální klub). Po dávkách po 8, na pozadí. */
  var prohl = { bezi: false, stop: false, hotovo: 0, celkem: 0, chyba: '' };
  /* co dostane model: text + význam okounských pojmů + sdělení obrázku */
  function textProModel(p) {
    if (!p) return '';
    var t = cistyText(bezPodpisu(p)).replace(/\s+/g, ' ');
    var opr = textOprav(t);
    if (opr) t += ' (' + opr + ')';
    var g = okoGlosy(p.x || '');
    if (g) t += ' (okounsky: ' + g + ')';
    if (p.o && p.o.length) t += ' [obrázek' + (p.ot ? ': ' + p.ot : '') + (p.op ? '; na obrázku: ' + p.op : '') + ']';
    if (p.oh) t += ' [ohlasy: ' + p.oh + ']';
    return t.slice(0, 2000);
  }
  function dotazProModel(text) {
    var g = okoGlosy(text), opr = textOprav(text);
    if (opr) text += ' (' + opr + ')';
    return g ? text + ' (okounsky: ' + g + ')' : text;
  }
  function chybiOtisk(X, d) { return !X.nvNorm || d >= X.nvKap || !X.nvNorm[d]; }
  /* ======================================================================
     HLUBOKÁ PAMĚŤ – otisky VŠECH příspěvků (i těch, které se nevejdou do
     živé paměti). V RAM jen kompaktní binární otisk (384 bitů = 48 B na
     příspěvek: znaménka otisku modelu po odečtení průměru), přesný otisk
     (Int8) leží v IndexedDB. Hledání: nejdřív rychlé síto přes binární
     otisky (Hammingova vzdálenost), pak přesné přepočítání pro pár tisíc
     kandidátů, nejlepší se „vylovené z hloubky“ přidají do živé paměti.
     Bloky po 4096 příspěvcích (store b) – rychlé načtení při startu.
     ====================================================================== */
  var BLOK = 4096, SLOV = 12;     // 12 × 32 bitů = 384
  var H = null;
  function hlubokaVynuluj() {
    H = { n: 0, kap: 0, ids: new Float64Array(0), kl: new Uint16Array(0), t: new Uint32Array(0), kod: new Uint32Array(0), smaz: new Uint8Array(0),
      kluby: [], klIdx: new Map(), stred: null, cekaji: [], blok: 0, vBloku: 0, nacteno: false, nacitani: null, neulozeno: 0 };
    return H;
  }
  hlubokaVynuluj();
  function hKlub(slug) {
    var i = H.klIdx.get(slug);
    if (i === undefined) { i = H.kluby.length; H.klIdx.set(slug, i); H.kluby.push(slug); }
    return i;
  }
  function hKapacita(n) {
    if (n <= H.kap) return;
    var k = Math.max(n, Math.ceil(H.kap * 1.5) + BLOK);
    var a = new Float64Array(k); a.set(H.ids); H.ids = a;
    var b = new Uint16Array(k); b.set(H.kl); H.kl = b;
    var c = new Uint32Array(k); c.set(H.t); H.t = c;
    var d = new Uint32Array(k * SLOV); d.set(H.kod); H.kod = d;
    var e = new Uint8Array(k); e.set(H.smaz); H.smaz = e;
    H.kap = k;
  }
  function nacistStred() {
    try { var a = JSON.parse(localStorage.getItem(KLIC + 'stred')); if (a && a.length) return Float32Array.from(a); } catch (e) { /* nic */ }
    return null;
  }
  function binKod(q, cil, o) {          // q: Int8Array/Float32Array (dim 384) → 12 slov
    var st = H.stred, dim = Math.min(q.length, SLOV * 32);
    for (var w = 0; w < SLOV; w++) {
      var x = 0;
      for (var b = 0; b < 32; b++) {
        var j = w * 32 + b;
        if (j < dim && q[j] - (st ? st[j] : 0) > 0) x |= (1 << b);
      }
      cil[o + w] = x >>> 0;
    }
  }
  function hVloz(id, slug, t, q) {
    if (!H.stred) { H.cekaji.push([id, slug, t, q]); if (H.cekaji.length >= 256) hSpocitejStred(); return; }
    hKapacita(H.n + 1);
    var i = H.n++;
    H.ids[i] = +id; H.kl[i] = hKlub(slug); H.t[i] = Math.max(0, Math.round((t || 0) / 1000));
    binKod(q, H.kod, i * SLOV);
    H.neulozeno++;
    if (H.neulozeno >= 512) hUlozBloky();
  }
  function hSpocitejStred() {
    var c = H.cekaji, dim = c[0][3].length, st = new Float32Array(dim);
    c.forEach(function (x) { var q = x[3], m = 0; for (var j = 0; j < dim; j++) m = Math.max(m, Math.abs(q[j])); m = m || 1; for (j = 0; j < dim; j++) st[j] += q[j] / m; });
    for (var j = 0; j < dim; j++) { st[j] /= c.length; }
    // průměr v měřítku Int8 otisků (kvantované na ±127 podle maxima)
    for (j = 0; j < dim; j++) st[j] *= 127;
    H.stred = st;
    try { localStorage.setItem(KLIC + 'stred', JSON.stringify(Array.prototype.map.call(st, function (x) { return Math.round(x * 100) / 100; }))); } catch (e) { /* nic */ }
    H.cekaji = [];
    c.forEach(function (x) { hVloz(x[0], x[1], x[2], x[3]); });
  }
  /* uloží rozpracované bloky (od posledního uloženého) */
  var hUkladani = Promise.resolve();
  function hUlozBloky() {
    if (!db || !H.n) return hUkladani;
    var od = H.blok * BLOK, n = H.n;
    H.neulozeno = 0;
    hUkladani = hUkladani.then(function () {
      return tx('b', 'readwrite', function (t) {
        var s = t.objectStore('b');
        for (var c = Math.floor(od / BLOK); c * BLOK < n; c++) {
          var a = c * BLOK, z = Math.min(n, a + BLOK), kluby = [], mapa = new Map(), kl = new Uint16Array(z - a);
          for (var i = a; i < z; i++) {
            if (H.smaz[i]) { kl[i - a] = 65535; continue; }
            var sl = H.kluby[H.kl[i]], m = mapa.get(sl);
            if (m === undefined) { m = kluby.length; mapa.set(sl, m); kluby.push(sl); }
            kl[i - a] = m;
          }
          s.put({ c: c, n: z - a, kluby: kluby, ids: H.ids.slice(a, z), kl: kl, t: H.t.slice(a, z), kod: H.kod.slice(a * SLOV, z * SLOV) });
        }
      });
    }).then(function () { H.blok = Math.floor(n / BLOK); }, function () { /* plné úložiště – příště */ });
    return hUkladani;
  }
  setInterval(function () { if (H.neulozeno) hUlozBloky(); }, 30000);
  window.addEventListener('pagehide', function () { if (H.neulozeno) hUlozBloky(); });
  /* načtení při startu; poprvé (0.3 → 0.4) se hluboká paměť postaví z uložených otisků */
  function hlubokaNacti() {
    if (H.nacteno) return Promise.resolve(H);
    if (H.nacitani) return H.nacitani;
    H.stred = nacistStred();
    H.nacitani = otevriDb().then(function () {
      if (!db) { H.nacteno = true; return H; }
      return migrace04().then(function () {
        return new Promise(function (ok, chyba) {
          var t = db.transaction('b', 'readonly');
          t.objectStore('b').openCursor().onsuccess = function (e) {
            var c = e.target.result; if (!c) return;
            var b = c.value, a = b.c * BLOK;
            hKapacita(a + b.n);
            var mapa = b.kluby.map(hKlub);
            H.ids.set(b.ids, a); H.t.set(b.t, a); H.kod.set(b.kod, a * SLOV);
            for (var i = 0; i < b.n; i++) { if (b.kl[i] === 65535) { H.smaz[a + i] = 1; H.kl[a + i] = 0; } else H.kl[a + i] = mapa[b.kl[i]]; }
            H.n = Math.max(H.n, a + b.n);
            c.continue();
          };
          t.oncomplete = function () { H.blok = Math.floor(H.n / BLOK); ok(); };
          t.onerror = function () { chyba(t.error); };
        });
      }).then(function () {
        if (H.n) { H.nacteno = true; return H; }
        // bloky prázdné, ale otisky jsou (paměť z 0.3) → postavit
        var vse = [];
        return dbProjdiOtisky(function (r) { if (r.m === MODEL_ID && r.q) vse.push(r); }).then(function () {
          if (!vse.length) return;
          return tx('p', 'readonly', function (t) {
            var s = t.objectStore('p');
            vse.forEach(function (r) { s.get(r.id).onsuccess = function (e) { r.t = e.target.result ? Date.parse(e.target.result.t) || 0 : 0; }; });
          }).then(function () { vse.forEach(function (r) { hVloz(r.id, r.k, r.t, r.q); }); if (H.cekaji.length) hSpocitejStred(); return hUlozBloky(); });
        }).then(function () { H.nacteno = true; return H; });
      });
    }).catch(function () { H.nacteno = true; return H; });
    return H.nacitani;
  }
  /* jednorázově: příspěvky z 0.3 dostanou značku e (otisk je) / f (otisk chybí) */
  function migrace04() {
    if (nacti('migrace04', false)) return Promise.resolve();
    return tx(['p', 'v'], 'readwrite', function (t) {
      var sp = t.objectStore('p'), sv = t.objectStore('v');
      sp.openCursor().onsuccess = function (e) {
        var c = e.target.result; if (!c) return;
        var p = c.value;
        if (!p.e && !p.f) {
          sv.getKey ? sv.getKey(p.id).onsuccess = function (ev) { if (ev.target.result !== undefined) p.e = 1; else p.f = 1; sp.put(p); }
            : (p.f = 1, sp.put(p));
        }
        c.continue();
      };
    }).then(function () { uloz('migrace04', true); }, function () { /* zkusí příště */ });
  }
  function hlubokaZapomen(slug) {
    var i = H.klIdx.get(slug);
    if (i === undefined) return;
    var zmena = false;
    for (var d = 0; d < H.n; d++) if (H.kl[d] === i && !H.smaz[d]) { H.smaz[d] = 1; zmena = true; }
    if (zmena) { H.blok = 0; hUlozBloky(); }
  }
  function pocetBitu(x) { x -= (x >>> 1) & 0x55555555; x = (x & 0x33333333) + ((x >>> 2) & 0x33333333); return (((x + (x >>> 4)) & 0x0F0F0F0F) * 0x01010101) >>> 24; }
  /* Hledání v hloubce: vrátí [[id, kosinus]] nejbližších příspěvků (celá paměť nebo jeden klub). */
  function hlubokeHledani(nv, slug, kolik, vynech) {
    if (!H.n || !H.stred || !nv) return Promise.resolve([]);
    var qk = new Uint32Array(SLOV);
    binKod(kvantuj(nv), qk, 0);          // stejné měřítko jako uložené otisky
    var klub = slug != null ? H.klIdx.get(slug) : null;
    if (slug != null && klub === undefined) return Promise.resolve([]);
    var omez = omezene(), zakaz = new Uint8Array(H.kluby.length);
    H.kluby.forEach(function (s, i) { if (omez[s]) zakaz[i] = 1; });
    var hist = new Uint32Array(SLOV * 32 + 1), dist = new Uint16Array(H.n);
    for (var d = 0; d < H.n; d++) {
      if (H.smaz[d] || zakaz[H.kl[d]] || (klub != null && H.kl[d] !== klub)) { dist[d] = 65535; continue; }
      var o = d * SLOV, s = 0;
      for (var w = 0; w < SLOV; w++) s += pocetBitu((H.kod[o + w] ^ qk[w]) >>> 0);
      dist[d] = s; hist[s]++;
    }
    var SITO = 2500, prah = 0, sum = 0;
    while (prah <= SLOV * 32 && sum + hist[prah] <= SITO) { sum += hist[prah]; prah++; }
    if (sum === 0 && prah <= SLOV * 32) prah++;
    var kand = [];
    for (d = 0; d < H.n; d++) if (dist[d] < prah) { var id = String(H.ids[d]); if (!vynech || !vynech.has(id)) kand.push(id); }
    if (!kand.length) return Promise.resolve([]);
    return tx('v', 'readonly', function (t) {
      var out = [];
      if (!t) { kand.forEach(function (id) { var r = dbNahradni.v[id]; if (r) out.push(r); }); return out; }
      var sv = t.objectStore('v');
      kand.forEach(function (id) { sv.get(id).onsuccess = function (e) { if (e.target.result) out.push(e.target.result); }; });
      return out;
    }).then(function (zaznamy) {
      var vys = [];
      zaznamy.forEach(function (r) {
        var q = otiskZeZaznamu(r);
        if (!q || q.length !== nv.length) return;
        var s = 0, n = 0;
        for (var j = 0; j < q.length; j++) { s += q[j] * nv[j]; n += q[j] * q[j]; }
        vys.push([r.id, n ? s / Math.sqrt(n) : 0, q]);
      });
      vys.sort(function (a, b) { return b[1] - a[1]; });
      return vys.slice(0, kolik);
    });
  }
  /* Vylovit z hloubky do živé paměti: nejbližší příspěvky, které v ní nejsou,
     se načtou a přidají (i s přesným otiskem), aby s nimi šlo dál pracovat. */
  function vylovZHloubky(X, nv, slug, kolik) {
    if (!X || !nv || !H.n || H.n <= X.nvN) return Promise.resolve(0);
    return hlubokeHledani(nv, slug, kolik, X.poId).then(function (vys) {
      if (!vys.length) return 0;
      var ids = vys.map(function (x) { return x[0]; });
      return dbTexty(ids).then(function (texty) {
        var omez = omezene(), n = 0;
        vys.forEach(function (x) {
          var p = texty[x[0]];
          if (!p || omez[p.k] || X.poId.has(p.id)) return;
          var seq = vlozDokument(X, p);
          if (!seq) return;
          var d = X.N - 1;
          if (X.radek.length < X.kmeny.length) { var nr = new Int32Array(X.kmeny.length).fill(-1); nr.set(X.radek); X.radek = nr; }
          otiskDokumentu(X, d);
          vlozOtisk(X, d, x[2]);
          X.zHloubky = (X.zHloubky || 0) + 1;
          n++;
        });
        return n;
      });
    });
  }

  /* Prohlubování: otisky z modelu pro VŠECHNY příspěvky ve frontě (značka f),
     nejdřív aktuální klub. Po dávkách po 16, na pozadí. */
  function dbFronta(kolik, slug) {
    return tx('p', 'readonly', function (t) {
      var out = [];
      if (!t) { Object.keys(dbNahradni.p).some(function (id) { var p = dbNahradni.p[id]; if (p.f) out.push(p); return out.length >= kolik; }); return out; }
      var s = t.objectStore('p');
      function zbytek() {
        if (out.length >= kolik) return;
        s.index('f').openCursor().onsuccess = function (e) { var c = e.target.result; if (c && out.length < kolik) { if (!out.some(function (p) { return p.id === c.value.id; })) out.push(c.value); c.continue(); } };
      }
      if (slug) {
        s.index('k').openCursor(IDBKeyRange.only(slug)).onsuccess = function (e) {
          var c = e.target.result;
          if (c && out.length < kolik) { if (c.value.f) out.push(c.value); c.continue(); } else zbytek();
        };
      } else zbytek();
      return out;
    });
  }
  function dbPocetFronty() {
    return tx('p', 'readonly', function (t) {
      var o = { v: 0 };
      if (!t) { o.v = Object.keys(dbNahradni.p).filter(function (id) { return dbNahradni.p[id].f; }).length; return o; }
      t.objectStore('p').index('f').count().onsuccess = function (e) { o.v = e.target.result; };
      return o;
    }).then(function (o) { return o.v; });
  }
  function spustProhlubovani() {
    if (prohl.bezi || !nast.model || !nast.prohlubovat || !motorZije()) return;
    prohl = { bezi: true, stop: false, hotovo: 0, celkem: 0, chyba: '' };
    var slugMistni = slugKlubu(), klubHotov = false, DAVKA = 16;
    hlubokaNacti().then(dbPocetFronty).then(function (n) {
      prohl.celkem = n;
      if (!n) { prohl.bezi = false; prekresliPaticku(); spustProhlizeni(); spustSlovnikModelu(); return; }
      prekresliPaticku();
      krok();
    });
    function krok() {
      if (prohl.stop || !motorZije()) { prohl.bezi = false; prekresliPaticku(); return; }
      dbFronta(DAVKA, klubHotov ? null : slugMistni).then(function (posty) {
        if (!posty.length) {
          if (!klubHotov && slugMistni) { klubHotov = true; return krok(); }
          prohl.bezi = false; prekresliPaticku(); hUlozBloky();
          setTimeout(spustProhlubovani, 5000);      // mezitím mohly přibýt nové příspěvky
          return;
        }
        if (posty.length < DAVKA) klubHotov = true;
        var omez = omezene();
        return otisky(posty.map(textProModel), false).then(function (r) {
          var zaznamy = [];
          posty.forEach(function (p, k) {
            delete p.f; p.e = 1;
            if (omez[p.k]) return;
            var q = kvantuj(r.data.subarray(k * r.dim, (k + 1) * r.dim));
            zaznamy.push({ id: p.id, k: p.k, m: MODEL_ID, q: q });
            hVloz(p.id, p.k, Date.parse(p.t) || 0, q);
            var d = I && I.poId.get(p.id);
            if (d != null) vlozOtisk(I, d, q);
          });
          prohl.hotovo += posty.length;
          return dbUlozOtisky(zaznamy).then(function () { return dbPrepisPrispevky(posty); });
        }).then(function () {
          if (prohl.hotovo % 64 < DAVKA) prekresliPaticku();
          return spi(document.hidden ? 200 : 15);
        }).then(krok);
      }).catch(function (e) { prohl.bezi = false; prohl.chyba = e && e.message || String(e); prekresliPaticku(); });
    }
  }

  /* ======================================================================
     MEMY – obraty, které žijí dlouho a napříč kluby (kolektivní paměť).
     Každý nový příspěvek se rozloží na trojice a čtveřice slov; jejich
     výskyty počítá úsporný „count-min“ náčrt (8 MB, uloží se). Obrat,
     který se objeví aspoň potřetí, dostane záznam: kolikrát, v kolika
     klubech, kolik různých autorů (jen jako otisky, bez jmen), po letech,
     a pár příkladů. Ukazuje se jen to, co použili aspoň 3 lidé v aspoň
     3 klubech – nic, co by šlo vztáhnout k jednomu člověku.
     ====================================================================== */
  var CMS_BITY = 21, CMS_N = 1 << CMS_BITY;
  var memy = { cms: null, vol: {}, zmena: 0, cache: null, zaznamu: 0, nacteni: null, fronta: Promise.resolve(), prepocet: null };
  function memyNacti() {
    if (memy.nacteni) return memy.nacteni;
    memy.nacteni = tx('m', 'readonly', function (t) {
      var o = {};
      if (!t) { o.v = dbNahradni.m._nacrt; o.n = Object.keys(dbNahradni.m).length; return o; }
      var s = t.objectStore('m');
      s.get('_nacrt').onsuccess = function (e) { o.v = e.target.result; };
      s.count().onsuccess = function (e) { o.n = e.target.result; };
      return o;
    }).then(function (o) {
      memy.cms = o.v && o.v.a && o.v.a.length === 2 * CMS_N ? o.v.a : new Uint16Array(2 * CMS_N);
      memy.vol = o.v && o.v.vol || {};
      memy.zaznamu = o.n || 0;
    }, function () { memy.cms = new Uint16Array(2 * CMS_N); });
    return memy.nacteni;
  }
  function memyUlozNacrt() {
    if (!memy.cms || !memy.zmena) return;
    memy.zmena = 0;
    var z = { h: '_nacrt', a: memy.cms, vol: memy.vol };
    tx('m', 'readwrite', function (t) { if (!t) { dbNahradni.m._nacrt = z; return; } t.objectStore('m').put(z); }).catch(function () { /* nic */ });
  }
  setInterval(memyUlozNacrt, 60000);
  window.addEventListener('pagehide', memyUlozNacrt);
  /* Co memem není: odkazy a adresy (youtube.com/watch…) se z textu vyhodí
     dřív, než se v něm hledají obraty, a obrat nesmí přeskočit konec věty. */
  var RE_ADRESA = /(?:https?:\/\/|www\.)\S+|[\w.+-]+@[\w-]+\.[\w.]+|\b[\w-]+(?:\.[\w-]+)*\.(?:cz|sk|com|org|net|eu|io|biz|info|online|shop|site|blog|news|tech|link|club|xyz|de|at|pl|ru|ua|su|uk|us|ca|au|jp|cn|fr|it|es|pt|nl|ch|hu|dk|fi|ro|bg|hr|rs|gr|lt|lv|ee|ie|tv|fm|gg|ai|cc|ws|tk|me|ly|be|gl|to|co|app|dev|gov|edu|html?|php|jpe?g|png|gif|webp|pdf)\b(?:[\/?#]\S*)?|@[\w-]{2,}/gi;
  var RE_SLOVO_M = /[0-9a-záčďéěíňóřšťúůýžäôĺľŕöü]+/gi;
  function obratyPrispevku(text) {
    var slova = [], m, t = odsumuj(String(text || '').replace(RE_ADRESA, function (m) { return jeAdresa(m) ? ' ¶ ' : m; }));
    RE_SLOVO_M.lastIndex = 0;
    var veta = 0, konecPred = 0;
    while ((m = RE_SLOVO_M.exec(t)) && slova.length < 400) {
      if (slova.length && /[.!?…¶;:\n()\[\]"„“”«»]/.test(t.slice(konecPred, m.index))) veta++;
      slova.push([bezDiakritiky(m[0].toLowerCase()), m.index, m.index + m[0].length, veta]);
      konecPred = m.index + m[0].length;
    }
    var out = new Map();
    for (var n = 3; n <= 4; n++) {
      for (var i = 0; i + n <= slova.length; i++) {
        var obsah = 0, ok = true, cast = [];
        if (slova[i + n - 1][3] !== slova[i][3]) continue;          // přes konec věty ne
        for (var j = i; j < i + n; j++) {
          var w = slova[j][0];
          if (w.length > 20 || /^\d+$/.test(w)) { ok = false; break; }
          if (w.length >= 3 && !STOP[w]) obsah++;
          cast.push(w);
        }
        if (!ok || obsah < 2) continue;
        var klic = cast.join(' ');
        if (out.has(klic)) continue;
        // uzavírá větu? (pointa: „Celá tramvaj zatleskala.“) – spojovací obraty větu neuzavírají
        var dalsi = slova[i + n], konec = !dalsi || dalsi[3] !== slova[i][3];
        var predchozi = slova[i - 1], cela = konec && (!predchozi || predchozi[3] !== slova[i][3]);
        out.set(klic, { f: t.slice(slova[i][1], slova[i + n - 1][2]), konec: konec, cela: cela });
        if (out.size >= 240) return out;
      }
    }
    return out;
  }
  function memyPrijmi(nove, prepocet) {
    if (!prepocet && nove && nove.length && nast.model && !prohl.bezi) { clearTimeout(memyPrijmi.t); memyPrijmi.t = setTimeout(spustProhlubovani, 2000); }
    if (!nove || !nove.length) return memy.fronta;
    var omez = omezene();
    nove = nove.filter(function (p) { return !omez[p.k] && p.x && !jeBot(p.a); });
    if (!nove.length) return memy.fronta;
    memy.fronta = memy.fronta.then(memyNacti).then(function () {
      var kandidati = new Map();
      nove.forEach(function (p) {
        var rok = new Date(Date.parse(p.t) || 0).getFullYear(), au = hash32('a:' + (p.a || '?')) % 100000;
        if (rok > 1990) { memy.vol[rok] = (memy.vol[rok] || 0) + 1; memy.zmena++; }
        obratyPrispevku(p.x).forEach(function (o, klic) {
          var h1 = hash32(klic), h2 = hash32('~' + klic);
          var a = h1 & (CMS_N - 1), b = CMS_N + (h2 & (CMS_N - 1));
          if (memy.cms[a] < 65535) memy.cms[a]++;
          if (memy.cms[b] < 65535) memy.cms[b]++;
          memy.zmena++;
          if (Math.min(memy.cms[a], memy.cms[b]) < 3) return;
          var h = 'o' + h1.toString(36) + h2.toString(36).slice(0, 3);
          var k = kandidati.get(h);
          if (!k) { k = { h: h, f: o.f, n: 0, s: 0, c: 0, au: [], kl: [], y: {}, od: Infinity, do: 0, pr: [] }; kandidati.set(h, k); }
          k.n++;
          if (o.konec) k.s++;
          if (o.cela) k.c++;
          if (k.au.indexOf(au) < 0) k.au.push(au);
          if (k.kl.indexOf(p.k) < 0) k.kl.push(p.k);
          k.y[rok] = (k.y[rok] || 0) + 1;
          var t = Date.parse(p.t) || 0;
          if (t) { k.od = Math.min(k.od, t); k.do = Math.max(k.do, t); }
          k.pr.push([p.id, p.k]);
        });
      });
      if (!kandidati.size) return;
      memy.cache = null;
      return tx('m', 'readwrite', function (t) {
        var s = t ? t.objectStore('m') : null;
        kandidati.forEach(function (k) {
          function sluc(r) {
            var novy = !r;
            r = r || { h: k.h, f: k.f, v: 2, n: 0, s: 0, c: 0, au: [], kl: [], y: {}, od: k.od, do: k.do, pr: [] };
            if (novy && memy.zaznamu > 400000) return;        // strop: nové obraty už nepřibírat
            if (novy) memy.zaznamu++;
            r.n += k.n; r.s = (r.s || 0) + k.s; r.c = (r.c || 0) + k.c;
            k.au.forEach(function (a) { if (r.au.length < 16 && r.au.indexOf(a) < 0) r.au.push(a); });
            k.kl.forEach(function (x) { if (r.kl.length < 24 && r.kl.indexOf(x) < 0) r.kl.push(x); });
            Object.keys(k.y).forEach(function (y) { r.y[y] = (r.y[y] || 0) + k.y[y]; });
            if (k.od < r.od) r.od = k.od;
            if (k.do > r.do) r.do = k.do;
            k.pr.forEach(function (x) {                         // příklady: pokud možno z různých klubů a let
              if (r.pr.length >= 8 || r.pr.some(function (y) { return y[0] === x[0]; })) return;
              if (r.pr.length >= 4 && r.pr.some(function (y) { return y[1] === x[1]; })) return;
              r.pr.push(x);
            });
            if (s) s.put(r); else dbNahradni.m[r.h] = r;
          }
          if (s) s.get(k.h).onsuccess = function (e) { sluc(e.target.result); };
          else sluc(dbNahradni.m[k.h]);
        });
      });
    }).catch(function () { /* plné úložiště apod. */ });
    return memy.fronta;
  }
  /* Přepočet memů z celé paměti (jednou po aktualizaci na 0.4.6: nové
     měřítko – pointy, objem po letech, bez adres). Po dávkách, na pozadí. */
  function memyPrepocitej() {
    if (memy.prepocet) return memy.prepocet;
    if (nacti('memy3', false)) return Promise.resolve();
    memy.stavPrepoctu = { hotovo: 0 };
    memy.prepocet = memyNacti().then(function () {
      return tx('m', 'readwrite', function (t) {
        if (!t) { Object.keys(dbNahradni.m).forEach(function (h) { if (dbNahradni.m[h] && dbNahradni.m[h].au) delete dbNahradni.m[h]; }); return; }
        t.objectStore('m').openCursor().onsuccess = function (e) {
          var c = e.target.result; if (!c) return;
          if (c.value && c.value.au) c.delete();
          c.continue();
        };
      });
    }).then(function () {
      memy.cms = new Uint16Array(2 * CMS_N); memy.vol = {}; memy.zaznamu = 0; memy.cache = null; memy.zmena++;
      var posledni = null;
      function davka() {
        return otevriDb().then(function () {
          if (!db) { var vse = Object.keys(dbNahradni.p).map(function (k) { return dbNahradni.p[k]; }); return memyPrijmi(vse, true).then(function () { return []; }); }
          return new Promise(function (ok, chyba) {
            var t = db.transaction('p', 'readonly'), st = t.objectStore('p');
            var rq = posledni == null ? st.getAll(null, 800) : st.getAll(IDBKeyRange.lowerBound(posledni, true), 800);
            rq.onsuccess = function () { ok(rq.result || []); };
            rq.onerror = function () { chyba(rq.error); };
          });
        }).then(function (posty) {
          if (!posty.length) return;
          posledni = posty[posty.length - 1].id;
          memy.stavPrepoctu.hotovo += posty.length;
          if (okno && !okno.hidden && stav.rezim === 'memy') { var st = $('.hbp-memy__prepocet', vysledkyEl); if (st) st.textContent = 'Přepočítávám memy z paměti… ' + cislo(memy.stavPrepoctu.hotovo) + ' příspěvků'; }
          return memyPrijmi(posty, true).then(function () { return spi(document.hidden ? 60 : 20); }).then(davka);
        });
      }
      return davka();
    }).then(function () {
      uloz('memy3', true); memy.cache = null; memyUlozNacrt(); memy.stavPrepoctu = null;
      if (okno && !okno.hidden && stav.rezim === 'memy') kresliMemy();
    }, function () { memy.prepocet = null; memy.stavPrepoctu = null; });
    return memy.prepocet;
  }
  function memyZapomenKlub(slug) {
    memy.cache = null;
    return tx('m', 'readwrite', function (t) {
      if (!t) return;
      t.objectStore('m').openCursor().onsuccess = function (e) {
        var c = e.target.result; if (!c) return;
        var r = c.value;
        if (r.kl && r.kl.indexOf(slug) >= 0) { r.kl = r.kl.filter(function (x) { return x !== slug; }); r.pr = r.pr.filter(function (x) { return x[1] !== slug; }); c.update(r); }
        c.continue();
      };
    }).catch(function () { /* nic */ });
  }
  /* Co memem NENÍ: běžná česká spojení a výplňky (spojky, obraty, které
     zná každá čeština). Bez diakritiky, malými písmeny. */
  var BEZNE_TXT = 'vzhledem k tomu|na druhou stranu|na druhe strane|v kazdem pripade|na zaklade toho|v souvislosti s|co se tyce|pokud jde o|jde o to|jde o to ze|' +
    'mam pocit ze|mam dojem ze|myslim si ze|zda se mi ze|nevim jestli|nevim proc|nevim co|ja nevim|to je pravda|to je fakt|to neni pravda|je to tak|' +
    'to je jedno|je to jedno|je mi jedno|neni to tak|ze je to|ze to je|to je ten|to by bylo|by to bylo|by bylo dobre|bylo by dobre|jak to bylo|jak je to|' +
    'v tomto pripade|v tom pripade|v kazdem pripade|v pripade ze|za to ze|kvuli tomu|diky tomu|proto ze|tim padem|na konci dne|v podstate|' +
    'mimo jine|krome toho|navic je|a tak dale|a podobne|a tak|jak se rika|jak rikam|abych pravdu rekl|abych byl upřimny|abych byl uprimny|upřímně řečeno|uprimne receno|' +
    'dobry den|dobre rano|dobrou noc|hezky den|preji hezky den|diky moc|dekuji moc|moc dekuji|predem dekuji|predem diky|vsem diky|dik za info|diky za info|diky za tip|' +
    'v dnesni dobe|v posledni dobe|posledni dobou|cas od casu|cim dal tim|cim dal vic|tak jako tak|tak ci tak|na prvni pohled|z nicehoz nic|z niceho nic|' +
    'na posledni chvili|za kazdou cenu|jednou provzdy|jako obvykle|jako vzdycky|za chvili|pred chvili|pred lety|o tom ze|o to ze|ze by to|ze to neni|' +
    'neni zac|neni to|to neni|uz jsem|jsem uz|uz to|to uz|je to|to je|jak jsem psal|jak uz jsem psal|jak uz bylo receno|viz vyse|viz nize|' +
    'na rozdil od|ve srovnani s|ve skutecnosti|na druhou stranu je|coz je|coz neni|tak nejak|nejak tak|tak trochu|trochu jinak|uplne jinak|' +
    'stejne jako|podobne jako|tak jako|jako treba|treba to|treba jako|napriklad|a co|no a co|no nic|no jo|no tak|tak co|tak jo|' +
    'kazdy den|kazdy rok|kazdy tyden|den co den|rok co rok|letos v lete|loni v lete|minuly tyden|pristi tyden|minuly rok|pristi rok';
  var BEZNE = null;
  function jeBezne(f) {
    if (!BEZNE) { BEZNE = new Set(BEZNE_TXT.split('|')); FRAZE_TXT.forEach(function (r) { r.split('|').forEach(function (x) { BEZNE.add(bezDiakritiky(x.toLowerCase())); }); }); }
    var w = bezDiakritiky(f.toLowerCase()).match(/[0-9a-z]+/g) || [];
    if (!w.length) return true;
    // obrat je (z větší části) běžné spojení?
    for (var i = 0; i < w.length; i++) for (var j = w.length; j > i + 1; j--) {
      if (BEZNE.has(w.slice(i, j).join(' ')) && (j - i) * 3 >= w.length * 2) return true;
    }
    return false;
  }
  var RE_ADRESNI = /\w[.\/:@]\w|https?|www|\.(cz|com|org|net|sk)\b/i;
  /* „Memovost“: ne četnost, ale život obratu na Okounu.
     + rozšíření: lidé a kluby; + pointa: obrat uzavírá větu, často je
     celá věta / celý příspěvek (memy se říkají jako hláška, spojky ne);
     + nosné slovo: aspoň jedno slovo je na Okounu vzácné (běžné fráze
     jsou z běžných slov); + život v čase: vznik (nebyl tu od začátku),
     vlny a návraty po letech ticha (ne plochá spotřeba jako u spojek);
     + obměny: stejná kostra s vyměněným slovem („bába nebo sníh“ /
     „bába nebo déšť“); + okounština (Okopædie).
     Pryč: adresy a odkazy, běžná česká spojení, obraty bez nosného slova. */
  function memyNejlepsi(X) {
    if (memy.cache) return Promise.resolve(memy.cache);
    var vse = [];
    var omez = omezene();
    var L = lexAktivni();
    return memyNacti().then(otevriDb).then(function () {
      return new Promise(function (ok) {
        function zpracuj(r) {
          if (!r || !r.au || r.h.charAt(0) === '_') return;
          var kl = r.kl.filter(function (x) { return !omez[x]; });
          if (r.au.length < 3 || kl.length < 3 || r.n < 4) return;
          if (RE_ADRESNI.test(r.f) || jeBezne(r.f)) return;
          vse.push({ r: r, kl: kl });
        }
        if (!db) { Object.keys(dbNahradni.m).forEach(function (h) { zpracuj(dbNahradni.m[h]); }); return ok(); }
        var t = db.transaction('m', 'readonly');
        t.objectStore('m').openCursor().onsuccess = function (e) {
          var c = e.target.result; if (!c) return;
          zpracuj(c.value);
          if (vse.length > 6000) { vse.sort(function (a, b) { return b.r.n * b.kl.length - a.r.n * a.kl.length; }); vse.length = 3000; }
          c.continue();
        };
        t.oncomplete = function () { ok(); };
        t.onerror = function () { ok(); };
      });
    }).then(function () {
      // objem Okouna po letech (kolik příspěvků paměť z kterého roku zná)
      var vol = memy.vol || {}, rokyVol = Object.keys(vol).map(Number).filter(function (y) { return vol[y] >= 20; }).sort();
      var prvniRok = rokyVol.length ? rokyVol[0] : 0;
      // kostry pro obměny: kmeny obsahových slov, jedno nahrazené *
      var kostry = new Map();
      vse.forEach(function (m) {
        m.km = tokeny(m.r.f);
        if (m.km.length < 2) return;
        for (var i = 0; i < m.km.length; i++) {
          var k = m.km.slice(0, i).concat('*', m.km.slice(i + 1)).join(' ');
          var g = kostry.get(k); if (!g) kostry.set(k, g = new Set());
          g.add(m.km[i]);
        }
      });
      vse.forEach(function (m) {
        var r = m.r;
        // nosné slovo: nejvzácnější obsahové slovo obratu (výskytů na milion slov)
        var ipm = 1e6;
        if (L && L.tok > 0) (bezDiakritiky(r.f.toLowerCase()).match(/[0-9a-z]+/g) || []).forEach(function (w) {
          if (w.length < 3 || STOP[w]) return;
          ipm = Math.min(ipm, (lexPocet(L, w) + 0.5) / L.tok * 1e6);
        });
        // běžná slova (≥ 2000 na milion) → skoro nic, vzácná (≤ 30 na milion) → plná váha
        var nosne = L && L.tok > 15000 ? Math.max(0.15, Math.min(1.4, (Math.log(1e6 / ipm) - Math.log(500)) / (Math.log(1e6 / 30) - Math.log(500)))) : 1;
        // pointa: jak často obrat uzavírá větu
        var pointa = r.v === 2 ? (r.s / r.n) * 0.7 + (r.c / r.n) * 0.6 : 0.4;
        // život v čase (míra = výskyty / objem roku)
        var roky = Object.keys(r.y).map(Number).sort(), mira = [], navraty = 0, vlny = 1;
        if (rokyVol.length >= 3) {
          rokyVol.forEach(function (y) { mira.push((r.y[y] || 0) / vol[y]); });
          var aktivni = mira.filter(function (x) { return x > 0; }).length, prum = mira.reduce(function (a, b) { return a + b; }, 0) / mira.length;
          var max = Math.max.apply(null, mira), ticho = 0, bylo = false;
          mira.forEach(function (x) { if (x > 0) { if (bylo && ticho >= 2) navraty++; bylo = true; ticho = 0; } else if (bylo) ticho++; });
          var plochost = aktivni / mira.length;                // spojky jsou všude a pořád stejně
          var spicka = prum > 0 ? max / prum : 1;
          vlny = (plochost > 0.8 && spicka < 1.8 ? 0.55 : 1) * (1 + 0.12 * Math.min(4, spicka - 1)) * (1 + 0.25 * Math.min(3, navraty));
          if (roky.length && roky[0] > prvniRok + 1) vlny *= 1.15;        // má zrod (nebyl tu odjakživa)
        } else vlny = 0.8 + Math.min(0.6, roky.length / 6);
        // obměny
        var obmeny = 0;
        if (m.km.length >= 2) for (var i = 0; i < m.km.length; i++) {
          var g = kostry.get(m.km.slice(0, i).concat('*', m.km.slice(i + 1)).join(' '));
          if (g) obmeny = Math.max(obmeny, g.size - 1);
        }
        m.obmeny = obmeny; m.navraty = navraty; m.pointa = pointa;
        var oko = okoHesla(r.f).length ? 1.5 : 1;
        m.sk = Math.log(1 + r.n) * Math.sqrt(Math.min(m.kl.length, 30)) * Math.sqrt(Math.min(r.au.length, 16)) *
          (0.35 + pointa) * nosne * vlny * (1 + 0.2 * Math.min(4, obmeny)) * oko;
        m.roky = roky.length;
        m.rozpeti = Math.max(1, new Date(r.do).getFullYear() - new Date(r.od).getFullYear() + 1);
      });
      vse.sort(function (a, b) { return b.sk - a.sk; });
      // stejné jádro (čtveřice obsahuje trojici, stejná kostra) → jen jednou
      var out = [];
      function dvojice(f) { var w = bezDiakritiky(f.toLowerCase()).match(/[0-9a-z]+/g) || [], o = []; for (var i = 0; i + 1 < w.length; i++) o.push(w[i] + ' ' + w[i + 1]); return o; }
      vse.forEach(function (m) {
        if (out.length >= 150) return;
        var d = dvojice(m.r.f), km = m.km.join(' ');
        var stejny = out.some(function (o) {
          if (km && o.km.join(' ') === km) { o.tvary = (o.tvary || 1) + 1; return true; }
          var e = o.dv, spol = d.filter(function (x) { return e.indexOf(x) >= 0; }).length, pomer = m.r.n / o.r.n;
          return spol >= Math.min(d.length, e.length) || (spol >= 1 && pomer > 0.6 && pomer < 1.6);
        });
        if (stejny) return;
        m.dv = d;
        out.push(m);
      });
      memy.cache = out;
      return memy.cache;
    });
  }

  /* ======================================================================
     SLOVNÍK OKOUNA – synonyma a příbuzná slova naučená z Okouna samotného:
     1) z okolí slov (Random Indexing nad živou pamětí – tak se naučí, že
        „flejm“ chodí tam, kde „hádka“), 2) z modelu (otisky 4000
        nejčastějších slov, počítají se jednou na pozadí), 3) z Okopædie.
     Při hledání se ke slovům dotazu potichu přidají jejich synonyma.
     ====================================================================== */
  var SL = { kmeny: null, idx: null, q: null, dim: 0, bezi: false, cache: new Map(), prisla: null };
  function slovnikModeluNacti() {
    if (SL.kmeny) return Promise.resolve();
    return tx('m', 'readonly', function (t) {
      var o = {};
      if (!t) { o.v = dbNahradni.m._slova; return o; }
      t.objectStore('m').get('_slova').onsuccess = function (e) { o.v = e.target.result; };
      return o;
    }).then(function (o) {
      var v = o.v;
      if (v && v.m === MODEL_ID && v.kmeny && v.q) { SL.kmeny = v.kmeny; SL.q = v.q; SL.dim = v.dim; SL.idx = new Map(v.kmeny.map(function (k, i) { return [k, i]; })); }
    }).catch(function () { /* nic */ });
  }
  function spustSlovnikModelu() {
    if (SL.bezi || !nast.model || !motorZije() || !I || !I.hotovo || I.N < 300) return;
    SL.bezi = true;
    slovnikModeluNacti().then(function () {
      if (SL.kmeny && SL.kmeny.length >= Math.min(4000, I.kmeny.length * 0.5)) return;
      var X = I, kand = [];
      for (var t = 0; t < X.kmeny.length; t++) if (X.df[t] >= 5 && X.kmeny[t].length >= 3 && !jeSmysl(X, t)) kand.push(t);
      kand.sort(function (a, b) { return X.df[b] - X.df[a]; });
      kand = kand.slice(0, 4000);
      var kmeny = kand.map(function (t) { return X.kmeny[t]; }), slova = kand.map(function (t) { return povrch(X, t); });
      var q = null, dim = 0, i = 0;
      function davka() {
        if (i >= slova.length) return;
        var cast = slova.slice(i, i + 64);
        return otisky(cast, true).then(function (r) {
          if (!q) { dim = r.dim; q = new Int8Array(slova.length * dim); }
          for (var k = 0; k < cast.length; k++) q.set(kvantuj(r.data.subarray(k * dim, (k + 1) * dim)), (i + k) * dim);
          i += cast.length;
          return spi(30).then(davka);
        });
      }
      return davka().then(function () {
        if (!q) return;
        SL.kmeny = kmeny; SL.q = q; SL.dim = dim; SL.idx = new Map(kmeny.map(function (k, j) { return [k, j]; })); SL.cache.clear();
        return tx('m', 'readwrite', function (t) {
          var z = { h: '_slova', m: MODEL_ID, kmeny: kmeny, q: q, dim: dim };
          if (!t) { dbNahradni.m._slova = z; return; }
          t.objectStore('m').put(z);
        });
      });
    }).catch(function () { /* příště */ }).then(function () { SL.bezi = false; });
  }
  /* sousedé slova: [[term, skóre]] */
  function synonyma(X, t, kolik) {
    var klic = X.kmeny[t] + '|' + kolik;
    if (SL.cache.has(klic) && SL.cacheX === X) return SL.cache.get(klic);
    if (SL.cacheX !== X) { SL.cache.clear(); SL.cacheX = X; }
    var skore = new Map();
    // 1) z okolí slov
    var r = X.radek && t < X.radek.length ? X.radek[t] : -1;
    if (r >= 0) {
      var o = r * D;
      for (var u = 0; u < X.kmeny.length; u++) {
        if (u === t || X.df[u] < 3 || jeSmysl(X, u) || (X.vyrInfo && X.vyrInfo.has(u) && !jeJinyVyraz(X, u))) continue;
        var ru = X.radek[u]; if (ru < 0) continue;
        var ou = ru * D, s = 0;
        for (var j = 0; j < D; j++) s += X.TV[o + j] * X.TV[ou + j];
        if (s > 0.35) skore.set(u, s * 0.5);
      }
    }
    // 2) z modelu
    var si = SL.idx ? SL.idx.get(X.kmeny[t]) : undefined;
    if (si !== undefined) {
      var dim = SL.dim, oq = si * dim, nq = 0;
      for (j = 0; j < dim; j++) nq += SL.q[oq + j] * SL.q[oq + j];
      nq = Math.sqrt(nq) || 1;
      var vys = [];
      for (var w = 0; w < SL.kmeny.length; w++) {
        if (w === si) continue;
        var ow = w * dim, s2 = 0, nw = 0;
        for (j = 0; j < dim; j++) { s2 += SL.q[oq + j] * SL.q[ow + j]; nw += SL.q[ow + j] * SL.q[ow + j]; }
        s2 /= nq * (Math.sqrt(nw) || 1);
        if (s2 > 0.86) vys.push([w, s2]);
      }
      vys.forEach(function (x) {
        var tt = X.slovnik.get(SL.kmeny[x[0]]); if (tt === undefined) return;
        if (!skore.has(tt) && r >= 0 && x[1] < 0.93) return;      // model sám jen když si je hodně jistý
        var n = (x[1] - 0.86) / 0.14;                           // e5 dává slovům vysoké podobnosti; přeškálovat
        skore.set(tt, (skore.get(tt) || 0) + 0.5 * Math.max(0, n) + (skore.has(tt) ? 0.15 : 0));
      });
    }
    // 3) Okopædie: heslo ↔ slova významu
    SLOVNIK.length || postavSlovnik();
    var w0 = povrch(X, t);
    SLOVNIK.forEach(function (h) {
      var vHesle = okoHesla(w0).indexOf(h) >= 0, vVyznamu = h.s.some(function (x) { return kmen(x.toLowerCase()) === X.kmeny[t]; });
      if (!vHesle && !vVyznamu) return;
      (vHesle ? h.s.join(' ') : h.h).split(/\s+/).forEach(function (x) {
        var k = kmen(x.toLowerCase()), tt = k ? X.slovnik.get(k) : undefined;
        if (tt !== undefined && tt !== t) skore.set(tt, (skore.get(tt) || 0) + 0.6);
      });
    });
    var out = Array.from(skore.entries()).filter(function (x) { return X.kmeny[x[0]].slice(0, 4) !== X.kmeny[t].slice(0, 4) || X.kmeny[x[0]].length < 4; });
    out.sort(function (a, b) { return b[1] - a[1]; });
    out = out.slice(0, kolik);
    SL.cache.set(klic, out);
    return out;
  }
  /* Slova, která na Okoun přišla: první rok výskytu, rozšíření do ≥3 klubů */
  function slovaKteraPrisla(X) {
    if (SL.prisla && SL.prisla.X === X) return SL.prisla.v;
    var poRocich = {}, minRok = 9999;
    for (var d = 0; d < X.N; d++) { var r = rokDok(X, d); if (r && r < minRok) minRok = r; }
    for (var t = 0; t < X.kmeny.length; t++) {
      if (X.df[t] < 8 || X.kmeny[t].length < 3 || /^\d+$/.test(X.kmeny[t]) || jeSmysl(X, t) || (X.vyrInfo && X.vyrInfo.has(t) && !jeJinyVyraz(X, t))) continue;
      var dd = X.pD[t], prvni = 9999, kluby = new Set();
      for (var i = 0; i < dd.length; i++) { var y = rokDok(X, dd[i]); if (y && y < prvni) prvni = y; if (kluby.size < 3) kluby.add(X.dK[dd[i]]); }
      if (kluby.size < 3 || prvni <= minRok + 1 || prvni === 9999) continue;
      (poRocich[prvni] = poRocich[prvni] || []).push([t, X.df[t]]);
    }
    var out = Object.keys(poRocich).map(Number).sort(function (a, b) { return b - a; }).map(function (y) {
      return { rok: y, slova: poRocich[y].sort(function (a, b) { return b[1] - a[1]; }).slice(0, 8) };
    });
    SL.prisla = { X: X, v: out };
    return out;
  }

  /* ======================================================================
     SOUVISLOSTI – nepřímé vztahy. Z těžiště nejlepších nálezů se odečte
     samotný dotaz; co zbude, je „to, s čím se o tom mluví“. Druhý skok
     hledání tím směrem (bez přímých nálezů) najde, co souvisí oklikou:
     dotaz → [slova přímých nálezů] → [slova nepřímých].
     ====================================================================== */
  function souvislosti(X, vysledky) {
    var neuron = hq.neuron && X.nvN;
    var horni = vysledky.slice(0, 15).map(function (x) { return x[0]; });
    if (horni.length < 8) return null;
    var dimR = D, stred = new Float32Array(dimR), stredN = neuron ? new Float32Array(X.ndim) : null, k = 0, kN = 0;
    horni.forEach(function (d) {
      var v = vektorDokumentu(X, d); if (v) { pricti(stred, v, 1); k++; }
      if (neuron) { var w = vektorNV(X, d); if (w) { pricti(stredN, w, 1); kN++; } }
    });
    if (!k) return null;
    stred = normuj(stred);
    var smer = new Float32Array(dimR); pricti(smer, stred, 1);
    if (hq.qv) pricti(smer, hq.qv, -0.6);
    var nv = null;
    if (neuron && kN) { nv = normuj(stredN); var q = vektorDotazuNV(X); if (q) { var nn = new Float32Array(X.ndim); pricti(nn, nv, 1); pricti(nn, q, -0.6); nv = normuj(nn); } }
    var vynech = new Set(vysledky.slice(0, 150).map(function (x) { return x[0]; }));
    var r = hledej(X, { text: '', vektory: [{ v: normuj(smer), w: 1 }], klub: aktualniRozsah(), vynech: vynech, nv: nv });
    // jen co je těžišti přímých nálezů opravdu blízko (aspoň 70 % jejich průměrné blízkosti)
    function bliz(d) {
      var v = neuron ? vektorNV(X, d) : vektorDokumentu(X, d), c = neuron ? normuj(stredN) : stred;
      if (!v) return 0;
      var s = 0; for (var j = 0; j < v.length; j++) s += v[j] * c[j];
      return s;
    }
    var prumBliz = horni.reduce(function (a, d) { return a + bliz(d); }, 0) / horni.length;
    var dalsi = r.vysledky.slice(0, 60).filter(function (x) { return x[1] > 0.3 && bliz(x[0]) >= 0.7 * prumBliz; });
    if (dalsi.length < 3) return null;
    var vsichni = vysledky.slice(0, 60).map(function (x) { return x[0]; }).concat(dalsi.map(function (x) { return x[0]; }));
    var prima = typickaSlova(X, horni, vsichni, 3).map(function (t) { return povrch(X, t); });
    var neprima = typickaSlova(X, dalsi.slice(0, 15).map(function (x) { return x[0]; }), vsichni, 3).map(function (t) { return povrch(X, t); });
    if (!neprima.length) return null;
    return { prima: prima, neprima: neprima, vysledky: dalsi.slice(0, 6) };
  }
  /* příbuzné kluby: těžiště klubů v živé paměti */
  function pribuzneKluby(X, slug, kolik) {
    var ki = X.klubIdx.get(slug);
    if (ki === undefined) return [];
    var neuron = X.nvN > X.N * 0.5, dim = neuron ? X.ndim : D;
    var st = new Map(), pocty = new Map();
    for (var d = 0; d < X.N; d++) {
      var v = neuron ? vektorNV(X, d) : vektorDokumentu(X, d);
      if (!v) continue;
      var c = X.dK[d], a = st.get(c);
      if (!a) { a = new Float32Array(dim); st.set(c, a); }
      pricti(a, v, 1); pocty.set(c, (pocty.get(c) || 0) + 1);
    }
    var muj = st.get(ki); if (!muj) return [];
    muj = normuj(muj);
    var omez = omezene(), out = [];
    st.forEach(function (a, c) {
      if (c === ki || pocty.get(c) < 15 || omez[X.kluby[c]]) return;
      var b = normuj(a), s = 0;
      for (var j = 0; j < dim; j++) s += muj[j] * b[j];
      out.push([X.kluby[c], s]);
    });
    out.sort(function (a, b) { return b[1] - a[1]; });
    return out.slice(0, kolik);
  }

  /* 👁 Prohlížení obrázků (volitelné): druhý malý model v motoru popíše,
     co je na obrázku (anglicky, pár slov – vícejazyčný model porozumění
     to pak spojí i s českým dotazem). Popis se přidá k příspěvku a jeho
     otisk se přepočítá. Obrázek si prohlížeč stáhne stejně, jako když ho
     vidíš v klubu; nikam se neposílá. */
  var oci = { bezi: false, stop: false, hotovo: 0, celkem: 0, chyba: '', procenta: 0, mb: 0 };
  function nactiObrazek(url) {
    return fetch(url, { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      var n = +r.headers.get('content-length') || 0;
      if (n > 8e6) throw new Error('velký');
      return r.arrayBuffer();
    }).then(function (b) { return b.byteLength > 8e6 ? null : b; }, function () { return null; });
  }
  function popisObrazku(url) {
    if (!motorZije()) return Promise.reject(new Error('motor neběží'));
    return nactiObrazek(url).then(function (buf) {
      return new Promise(function (ok, chyba) {
        var id = ++motor.citac;
        var t = setTimeout(function () { motor.cekaji.delete(id); chyba(new Error('motor neodpověděl')); }, 600000);
        motor.cekaji.set(id, { ok: ok, chyba: chyba, t: t });
        if (!posliMotoru({ typ: 'popis', id: id, url: url, data: buf }, buf ? [buf] : [])) { clearTimeout(t); motor.cekaji.delete(id); chyba(new Error('motor nedostupný')); }
      });
    });
  }
  function spustProhlizeni() {
    if (oci.bezi || prohl.bezi || !nast.model || !nast.obrazky || !motorZije() || !I || !I.hotovo) return;
    var X = I, fronta = [];
    for (var d = 0; d < X.N; d++) if (X.dO[d]) fronta.push(d);
    if (!fronta.length) return;
    var sl = slugKlubu(), ki = sl != null ? X.klubIdx.get(sl) : undefined;
    if (ki !== undefined) fronta = fronta.filter(function (x) { return X.dK[x] === ki; }).concat(fronta.filter(function (x) { return X.dK[x] !== ki; }));
    oci = { bezi: true, stop: false, hotovo: 0, celkem: 0, chyba: '', procenta: 0, mb: 0, nove: 0 };
    var i = 0, chybyZaSebou = 0;
    function krok() {
      if (oci.stop || X !== I || !motorZije() || !nast.obrazky) { oci.bezi = false; prekresliPaticku(); return; }
      if (i >= fronta.length) { oci.bezi = false; prekresliPaticku(); return; }
      var dd = fronta[i++], id = X.ids[dd];
      return dbTexty([id]).then(function (tt) {
        var p = tt[id];
        if (!p || !p.o || !p.o.length || p.op !== undefined) return false;
        oci.celkem++;
        prekresliPaticku();
        return popisObrazku(p.o[0]).then(function (r) {
          chybyZaSebou = 0;
          p.op = String(r.text || '').replace(/\s+/g, ' ').trim().slice(0, 200);
        }, function (e) {
          if (++chybyZaSebou >= 3) { oci.chyba = e && e.message || String(e); oci.stop = true; }
          p.op = '';
        }).then(function () {
          oci.hotovo++;
          return dbPrepisPrispevky([p]).then(function () {
            if (!p.op) return;
            oci.nove++;
            return otisky([textProModel(p)], false).then(function (r) {
              var q = kvantuj(r.data.subarray(0, r.dim));
              vlozOtisk(X, dd, q);
              return dbUlozOtisky([{ id: id, k: p.k, m: MODEL_ID, q: q }]);
            }, function () { /* otisk příště */ });
          }).then(function () { return true; });
        });
      }).then(function (prace) {
        if (prace && oci.hotovo % 5 === 0) prekresliPaticku();
        return spi(prace ? (document.hidden ? 1500 : 400) : 0);
      }).then(krok, function (e) { oci.bezi = false; oci.chyba = e && e.message || String(e); prekresliPaticku(); });
    }
    krok();
  }

  /* ======================================================================
     NASÁVÁNÍ KLUBU – stránku po stránce do historie, ohleduplně
     (prodleva mezi stránkami, jen veřejné kluby, dá se přerušit
     a příště pokračuje, kde skončilo; nejdřív dožene novinky).
     ====================================================================== */
  var nas = { bezi: false, slug: null, stran: 0, popis: '', chyba: '', stop: false };
  function dbPocetKlubu(slug) {
    return tx('p', 'readonly', function (t) {
      if (!t) { var n = 0; Object.keys(dbNahradni.p).forEach(function (id) { if (dbNahradni.p[id].k === slug) n++; }); return { v: n }; }
      var out = { v: 0 };
      t.objectStore('p').index('k').count(IDBKeyRange.only(slug)).onsuccess = function (e) { out.v = e.target.result; };
      return out;
    }).then(function (o) { return o.v; });
  }
  function nasaj(slug, max) {
    if (nas.bezi) return Promise.resolve();
    nas = { bezi: true, slug: slug, stran: 0, popis: 'začínám…', chyba: '', stop: false, sber: !!max };
    prekresliPaticku();
    var k, faze, f = null, predchoziNejstarsi = null, puvodniNejnovejsi;
    return dbKlub(slug).then(function (z) {
      k = z || { slug: slug, nazev: '', nejstarsi: null, nejnovejsi: null, hotovo: false, n: 0 };
      puvodniNejnovejsi = k.nejnovejsi ? Date.parse(k.nejnovejsi) : null;
      faze = puvodniNejnovejsi ? 'nove' : 'stare';
      return krok();
    }).catch(function (e) {
      nas.chyba = e && e.message || String(e);
      if (max) brzdaChyba(e);
    }).then(function () {
      nas.bezi = false;
      prekresliPaticku();
      obnovSeznamKlubu();
    });
    function krok() {
      if (nas.stop) { nas.popis = 'zastaveno'; return; }
      var url = '/boards/' + encodeURIComponent(slug) + (f ? '?f=' + razitko(new Date(f)) : '');
      return (max ? brzdaPust() : Promise.resolve()).then(function () { return nactiStranku(url, slug, !!max); }).then(function (s) {
        if (max) brzdaUspech();
        if (s.verdikt === 'omezeny' || omezene()[slug]) { oznacOmezeny(slug); throw new Error('klub má omezený přístup – Paměť ho nečte'); }
        if (s.verdikt !== 'verejny' && verdikty[slug] !== 'verejny') throw new Error('nejde ověřit, že je klub veřejný – raději nečtu');
        verdikty[slug] = 'verejny';
        if (s.nazev) k.nazev = s.nazev;
        var posty = s.posty;
        nas.stran++;
        var casy = posty.map(function (p) { return Date.parse(p.t); }).filter(function (x) { return x > 0; });
        if (!posty.length || !casy.length) {
          if (faze === 'nove') { faze = 'stare'; f = k.nejstarsi ? Date.parse(k.nejstarsi) - 1000 : null; if (k.hotovo) return ulozStav(true); return pokracuj(); }
          return ulozStav(true);
        }
        var nejstarsi = Math.min.apply(null, casy), nejnovejsi = Math.max.apply(null, casy);
        if (!k.nejnovejsi || nejnovejsi > Date.parse(k.nejnovejsi)) k.nejnovejsi = new Date(nejnovejsi).toISOString();
        if (!k.nejstarsi || nejstarsi < Date.parse(k.nejstarsi)) k.nejstarsi = new Date(nejstarsi).toISOString();
        return dbUlozPrispevky(posty).then(function (nove) {
          memyPrijmi(nove);
          nas.novych = (nas.novych || 0) + nove.length;
          pridejDoIndexu(posty);
          nas.popis = 'stránka ' + nas.stran + ' · ' + datum(new Date(nejstarsi).toISOString());
          prekresliPaticku();
          if (faze === 'nove') {
            if (nejstarsi <= puvodniNejnovejsi) {          // dohnáno, teď do hloubky
              faze = 'stare';
              if (k.hotovo) return ulozStav(true);
              f = Date.parse(k.nejstarsi) - 1000;
              predchoziNejstarsi = null;
            } else f = nejstarsi - 1000;
          } else {
            if (predchoziNejstarsi != null && nejstarsi >= predchoziNejstarsi) return ulozStav(true);   // starší stránka už není
            predchoziNejstarsi = nejstarsi;
            f = nejstarsi - 1000;
          }
          return ulozStav(false).then(pokracuj);
        });
      });
    }
    function pokracuj() {
      if (nas.stop) { nas.popis = 'zastaveno'; return ulozStav(false); }
      if (max && nas.stran >= max) { nas.popis = 'další kolo později'; return ulozStav(false); }
      return spi(max ? tempoPozadi() : Math.max(3, +nast.prodleva || 6) * 1000 + Math.random() * 800).then(krok);
    }
    function ulozStav(hotovo) {
      if (hotovo) { k.hotovo = true; nas.popis = 'hotovo – celý klub je v paměti'; }
      return dbPocetKlubu(slug).then(function (n) { k.n = n; return dbUlozKlub(k); });
    }
  }

  /* ======================================================================
     ATLAS A POMALÉ PROČÍTÁNÍ
     Atlas: seznam veřejných klubů z témat (/topics → /topics/ID), u každého
     počet příspěvků a poslední příspěvek. Pročítání (zapíná se v Atlasu) jde
     ve vlnách: 1) ŘÍDKÁ SÍŤ – z každého klubu pár stránek rozprostřených
     v čase (teď, před měsícem, půl rokem, 1, 2, 4, 7, 11, 16, 25 lety),
     takže paměť má brzy přehled napříč kluby a lety; 2) ZAHUŠŤOVÁNÍ – kluby
     postupně celé, po kolech (každý klub kus, pak další). Ohleduplně:
     jedna stránka za pár sekund, jen v jedné kartě, zastaví se u limitu
     místa na disku. Kluby s omezeným přístupem nikdy.
     ====================================================================== */
  var MIN_PRODLEVA = /^(localhost|127\.)/.test(location.hostname) ? 0.2 : 6;     // na pozadí nikdy rychleji než 1 stránka / 6 s

  /* ---------------- ohleduplnost k Okounu ------------------------------
     Pročítání na pozadí se chová jako klidný čtenář, ne jako robot:
     - tempo: 6–10 s mezi stránkami (náhodně), v skryté kartě dvojnásob,
       nejvýš STRAN_ZA_DEN stránek denně (pak odpočívá do zítřka),
     - jen lehké dotazy (data aplikace), žádný skrytý rám s celou aplikací,
     - když Okoun ukáže ověření Cloudflare, nebo odpoví 403/429/503,
       pročítání se samo stáhne a odpočívá (30 min → 2 h → 6 h → 24 h);
       ověření nikdy neobchází ani neřeší za člověka,
     - jen v jedné kartě a jen když je prohlížeč otevřený. */
  var STRAN_ZA_DEN = /^(localhost|127\.)/.test(location.hostname) ? 1e6 : 2500;
  var BRZDA_KROKY = [30, 120, 360, 1440];          // minuty odpočinku
  function denKlic() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function tempoPozadi() {
    var z = Math.max(MIN_PRODLEVA, +nast.prodleva || 0) * 1000;
    var ms = z + Math.random() * Math.max(200, z * 0.66);
    return document.hidden ? ms * 2 : ms;
  }
  function brzdaStav() { return nacti('brzda', null) || { do: 0, stupen: 0, den: '', stran: 0 }; }
  function brzdaPust() {
    var b = brzdaStav(), ted = Date.now();
    if (b.den !== denKlic()) { b.den = denKlic(); b.stran = 0; }
    if (b.stran >= STRAN_ZA_DEN) {
      var zitra = new Date(); zitra.setHours(24, 5 + Math.floor(Math.random() * 50), 0, 0);
      b.do = Math.max(b.do || 0, +zitra); b.proc = 'denni';
    }
    if (b.do > ted) {
      uloz('brzda', b);
      sber.odpociva = b.do; sber.proc = b.proc || '';
      prekresliSber();
      return cekejDo(b.do).then(brzdaPust);
    }
    sber.odpociva = 0;
    b.stran = (b.stran || 0) + 1;
    uloz('brzda', b);
    return Promise.resolve();
  }
  function odpocinekText() { return (sber.proc === 'denni' ? 'dnešní dávka přečtena' : 'Okoun teď víc hlídá provoz') + ' – pročítání odpočívá do ' + casHM(sber.odpociva); }
  function cekejDo(t) {
    // spí po minutách, aby šlo pozastavit
    return new Promise(function (ok, chyba) {
      (function tik() {
        if (sber.stop || !nast.sber) { chyba(new Error('pozastaveno')); return; }
        if (Date.now() >= t) { ok(); return; }
        setTimeout(tik, Math.min(60000, t - Date.now()));
      })();
    });
  }
  function jeHlidani(e) { return /Cloudflare|ověření|HTTP (403|429|503)\b/.test(e && e.message || String(e || '')); }
  function brzdaChyba(e) {
    if (!jeHlidani(e)) return false;
    var b = brzdaStav();
    var st = Math.min(BRZDA_KROKY.length - 1, b.stupen || 0);
    b.do = Date.now() + BRZDA_KROKY[st] * 60000 * (0.9 + Math.random() * 0.2);
    b.stupen = st + 1; b.proc = 'hlidani';
    uloz('brzda', b);
    sber.chyba = '';
    return true;
  }
  function brzdaUspech() {
    var b = brzdaStav();
    if (b.stupen && Date.now() - (b.do || 0) > 6 * 3600000) { b.stupen = 0; uloz('brzda', b); }
  }
  function casHM(t) { var d = new Date(t); var dnes = d.toDateString() === new Date().toDateString(); return (dnes ? '' : d.getDate() + '. ' + (d.getMonth() + 1) + '. ') + d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0'); }
  var sber = { bezi: false, stop: false, faze: '', popis: '', chyba: '', stran: 0, klub: '', novych: 0, misto: null };
  var KARTA = Math.random().toString(36).slice(2);
  function zamekSberu() {
    var z = nacti('sber-zamek', null), ted = Date.now();
    if (z && z.karta !== KARTA && ted - z.cas < 25000) return false;
    uloz('sber-zamek', { karta: KARTA, cas: ted });
    return true;
  }
  function pustZamek() { var z = nacti('sber-zamek', null); if (z && z.karta === KARTA) uloz('sber-zamek', null); }
  window.addEventListener('pagehide', pustZamek);
  function htmlStranky(url) {
    return brzdaPust().then(function () {
      return stranyFetch(url, { credentials: 'include', cache: 'no-store', headers: { Accept: 'text/html,application/xhtml+xml' } });
    })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (t) { if (strankaJeOvereni(t)) throw new Error('ověření Cloudflare'); brzdaUspech(); return t; })
      .catch(function (e) { brzdaChyba(e); throw e; })
      .then(function (t) { parser = parser || new DOMParser(); return parser.parseFromString(t, 'text/html'); });
  }
  function cisloZTextu(t) { var m = /(\d[\d\s ]{0,9})/.exec(t); return m ? +m[1].replace(/[\s ]/g, '') : 0; }
  var RE_DATUM = /(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/;
  function klubyZTematu(d, tema) {
    var out = [];
    $$('a[href^="/boards/"]', d).forEach(function (a) {
      if (a.closest('footer, nav, header')) return;
      var m = /^\/boards\/([^/?#]+)\/?$/.exec(a.getAttribute('href') || '');
      if (!m) return;
      var slug; try { slug = decodeURIComponent(m[1]).toLowerCase(); } catch (e) { slug = m[1].toLowerCase(); }
      if (out.some(function (x) { return x.slug === slug; })) return;
      var radek = a.closest('li, tr, .row, article') || a;
      var nazevEl = $('.title, .name, .board-name, strong, b', a) || a;
      var nazev = (nazevEl.textContent || '').replace(/\s+/g, ' ').trim();
      var text = (radek.textContent || '').replace(/\s+/g, ' ');
      var dm = RE_DATUM.exec(text), posledni = '';
      if (dm) posledni = new Date(+dm[3], +dm[2] - 1, +dm[1], +(dm[4] || 0), +(dm[5] || 0)).toISOString();
      var bezData = text.replace(RE_DATUM, ' ').replace(nazev, ' ');
      var n = 0;
      var nEl = $('.count, .posts, [class*="count"]', radek);
      if (nEl) n = cisloZTextu(nEl.textContent);
      if (!n) { var cisla = bezData.match(/\b\d[\d ]*\b/g) || []; cisla.forEach(function (c) { var v = +c.replace(/ /g, ''); if (v > n && v < 5e7) n = v; }); }
      out.push({ slug: slug, nazev: nazev.slice(0, 120), n_ok: n, posledni: posledni, tema: tema });
    });
    return out;
  }
  function atlasObnov(prubeh) {
    prubeh = prubeh || function () {};
    prubeh('Atlas: čtu témata…');
    return htmlStranky('/topics').then(function (d) {
      var temata = [], odpadTemata = {};
      $$('a[href^="/topics/"]', d).forEach(function (a) {
        var m = /^\/topics\/(\d+)\/?$/.exec(a.getAttribute('href') || '');
        if (m && temata.indexOf(m[1]) < 0) temata.push(m[1]);
        if (m && /^\s*(kluby\s+)?(do\s+)?odpadu?[\s\d()]*$/.test(bezDiakritiky((a.textContent || '').toLowerCase()))) odpadTemata[m[1]] = 1;   // složka „Kluby do odpadu“ (ne „Ekologie a odpady“)
      });
      if (!temata.length) throw new Error('na stránce Témata nejsou žádná témata');
      var vse = new Map(), i = 0;
      function dalsi() {
        if (sber.stop) throw new Error('zastaveno');
        if (i >= temata.length) return;
        var id = temata[i++];
        prubeh('Atlas: téma ' + i + ' z ' + temata.length + ' · ' + cislo(vse.size) + ' klubů');
        return htmlStranky('/topics/' + id).then(function (dd) {
          klubyZTematu(dd, id).forEach(function (k) { if (odpadTemata[id]) k.odpad = 1; if (!vse.has(k.slug) || k.odpad) vse.set(k.slug, k); });
        }, function () { /* téma přeskočit */ }).then(function () { return spi(tempoPozadi()); }).then(dalsi);
      }
      return Promise.resolve().then(dalsi).then(function () { return vse; });
    }).then(function (vse) {
      var od = {};
      vse.forEach(function (a, slug) { if (a.odpad) od[slug] = 1; });
      uloz('odpad', od);
      Object.keys(od).forEach(function (slug) { zapomenKlub(slug, true); });   // už uložené pryč
      var omez = omezene();
      return dbKluby().then(function (kl) {
        var mapa = new Map(kl.map(function (k) { return [k.slug, k]; }));
        var zapis = [];
        vse.forEach(function (a, slug) {
          if (omez[slug]) return;
          var k = mapa.get(slug) || { slug: slug, nazev: a.nazev, nejstarsi: null, nejnovejsi: null, hotovo: false, n: 0 };
          k.atlas = 1; k.n_ok = a.n_ok || k.n_ok || 0; k.posledni = a.posledni || k.posledni || ''; k.tema = a.tema;
          if (!k.nazev) k.nazev = a.nazev;
          nazvyKlubu[slug] = k.nazev || slug;
          zapis.push(k);
        });
        return tx('k', 'readwrite', function (t) {
          if (!t) { zapis.forEach(function (k) { dbNahradni.k[k.slug] = k; }); return; }
          var s = t.objectStore('k'); zapis.forEach(function (k) { s.put(k); });
        }).then(function () { uloz('atlas', { cas: Date.now(), n: zapis.length }); return zapis.length; });
      });
    });
  }
  /* řídká síť: pár stránek rozprostřených v čase (logaritmicky do minulosti) */
  var VZORKY_DNY = [0, 30, 182, 365, 730, 1461, 2557, 4018, 5844, 9131];
  function vzorkujKlub(k) {
    var slug = k.slug, i = 0, predchozi = null, nejstarsi = Infinity;
    var kolik = k.n_ok && k.n_ok < 300 ? 2 : VZORKY_DNY.length;
    function krok() {
      if (sber.stop || !nast.sber) return 'stop';
      if (i >= kolik) return 'hotovo';
      var dny = VZORKY_DNY[i++];
      if (dny && nejstarsi < Date.now() - dny * 864e5) return krok();       // tahle doba už je pokrytá
      var url = '/boards/' + encodeURIComponent(slug) + (dny ? '?f=' + razitko(new Date(Date.now() - dny * 864e5)) : '');
      return brzdaPust().then(function () { return nactiStranku(url, slug, true); }).then(function (s) {
        brzdaUspech();
        if (s.verdikt === 'omezeny' || omezene()[slug]) { oznacOmezeny(slug); return 'omezeny'; }
        if (s.verdikt !== 'verejny' && verdikty[slug] !== 'verejny') return 'nevim';
        verdikty[slug] = 'verejny';
        if (s.nazev) k.nazev = s.nazev;
        sber.stran++;
        var casy = s.posty.map(function (p) { return Date.parse(p.t); }).filter(function (x) { return x > 0; });
        if (!casy.length) return 'hotovo';
        var nej = Math.max.apply(null, casy);
        if (predchozi != null && nej >= predchozi) return 'hotovo';               // starší stránka už není
        predchozi = Math.min.apply(null, casy);
        nejstarsi = Math.min(nejstarsi, predchozi);
        k.prvni = new Date(Math.min(Date.parse(k.prvni || '9999') || Infinity, predchozi)).toISOString();
        return dbUlozPrispevky(s.posty).then(function (nove) {
          memyPrijmi(nove); pridejDoIndexu(s.posty);
          sber.novych += nove.length;
          sber.popis = (k.nazev || slug) + ' · ' + datum(new Date(predchozi).toISOString());
          prekresliSber();
          return spi(tempoPozadi()).then(krok);
        });
      });
    }
    return Promise.resolve().then(krok).then(function (vysl) {
      if (vysl === 'stop') return;
      if (vysl === 'omezeny') return;
      k.vz = vysl === 'nevim' ? -1 : 1;
      return dbPocetKlubu(slug).then(function (n) { k.n = n; return dbUlozKlub(k); });
    }, function (e) {
      if (brzdaChyba(e)) return;                  // Okoun hlídá provoz: klub nevinit, jen odpočinout
      k.vzChyba = (k.vzChyba || 0) + 1; if (k.vzChyba >= 3) k.vz = -1;
      sber.chyba = (k.nazev || slug) + ': ' + (e && e.message || e);
      return dbUlozKlub(k);
    });
  }
  /* Místo: prohlížeč hlásí jen součet za celý web (i data Okouna samotného),
     proto si Paměť svou velikost odhadne sama: počet záznamů v každé
     zásobárně × průměrná velikost vzorku 300 záznamů. */
  var velikostCache = null;
  function velikostZaznamu(v) {
    var b = 0;
    (function mer(x) {
      if (x == null) return;
      if (typeof x === 'string') { b += x.length + 4; return; }
      if (typeof x === 'number' || typeof x === 'boolean') { b += 8; return; }
      if (x.buffer instanceof ArrayBuffer) { b += x.byteLength + 8; return; }
      if (x instanceof ArrayBuffer) { b += x.byteLength + 8; return; }
      if (Array.isArray(x)) { x.forEach(mer); b += 4; return; }
      if (typeof x === 'object') Object.keys(x).forEach(function (k) { b += k.length + 2; mer(x[k]); });
    })(v);
    return b;
  }
  function velikostPameti() {
    if (velikostCache && Date.now() - velikostCache.cas < 60000) return Promise.resolve(velikostCache);
    var zasobarny = ['p', 'v', 'm', 'b', 'k'], out = { cas: Date.now(), celkem: 0, z: {} };
    return zasobarny.reduce(function (pr, st) {
      return pr.then(function () {
        return tx(st, 'readonly', function (t) {
          var o = { n: 0, vzorek: 0, bajtu: 0, zvlast: 0, nZvlast: 0 };
          if (!t) { var vals = dbNahradni && dbNahradni[st] ? Object.keys(dbNahradni[st]).map(function (k) { return dbNahradni[st][k]; }) : []; o.n = vals.length; vals.slice(0, 300).forEach(function (v) { o.vzorek++; o.bajtu += velikostZaznamu(v); }); return o; }
          var os = t.objectStore(st);
          os.count().onsuccess = function (e) { o.n = e.target.result; };
          os.openCursor().onsuccess = function (e) {
            var c = e.target.result; if (!c) return;
            if (!(st === 'm' && String(c.primaryKey).charAt(0) === '_')) { o.vzorek++; o.bajtu += velikostZaznamu(c.value); }
            if (o.vzorek < 300) c.continue();
          };
          // zvláštní velké záznamy (náčrt memů, slovníky) se měří zvlášť, ne průměrem
          if (st === 'm') ['_nacrt', '_slova', '_lex'].forEach(function (h) {
            os.get(h).onsuccess = function (e) { if (e.target.result) { o.zvlast += velikostZaznamu(e.target.result); o.nZvlast++; } };
          });
          return o;
        }).then(function (o) {
          var b = o.zvlast + (o.vzorek ? Math.max(0, o.n - o.nZvlast) * o.bajtu / o.vzorek : 0);
          out.z[st] = b; out.celkem += b;
        }, function () { /* zásobárna chybí */ });
      });
    }, Promise.resolve()).then(function () { velikostCache = out; return out; });
  }
  /* Projde zásobárnu po dávkách (krátké transakce); fn(záznam) vrátí
     'put' (záznam změnila), 'del' (smazat) nebo nic. */
  function projdiPoDavkach(st, fn, prubeh) {
    var posledni = null, celkem = 0, zmen = 0;
    function davka() {
      if (!db) return Promise.resolve({ celkem: celkem, zmen: zmen });
      var konec = false;
      return tx(st, 'readwrite', function (t) {
        var os = t.objectStore(st), n = 0;
        os.openCursor(posledni == null ? null : IDBKeyRange.lowerBound(posledni, true)).onsuccess = function (e) {
          var c = e.target.result;
          if (!c) { konec = true; return; }
          posledni = c.primaryKey; celkem++; n++;
          var r = fn(c.value);
          if (r === 'put') { c.update(c.value); zmen++; } else if (r === 'del') { c.delete(); zmen++; }
          if (n < 1500) c.continue();
        };
      }).then(function () {
        if (prubeh) prubeh(celkem);
        return konec ? { celkem: celkem, zmen: zmen } : spi(30).then(davka);
      });
    }
    return davka();
  }
  /* ZEŠTÍHLENÍ (jednou po aktualizaci, pak při údržbě a když dochází místo):
     texty do úsporného formátu, kluby v odpadu pryč, přesné otisky jen pro
     živou paměť – hloubka má kompaktní (4 bity). Nic se znovu nestahuje. */
  var stihl = { bezi: false, popis: '' };
  function stihlej() {
    if (stihl.bezi || !db) return Promise.resolve();
    stihl.bezi = true;
    var omez = omezene(), smazane = {};
    stihl.popis = 'Zeštíhluji paměť: texty…';
    return projdiPoDavkach('p', function (p) {
      if (omez[p.k] || jeBot(p.a)) { smazane[p.id] = 1; return 'del'; }
      var x = p.x, z = p.z;
      zhutniText(p, p.z === 2 ? TENKY_ZNAKU : 0);
      return p.x !== x || p.z !== z ? 'put' : null;
    }, function (n) { stihl.popis = 'Zeštíhluji paměť: texty ' + cislo(n); prekresliPaticku(); }).then(function () {
      var zive = I && I.hotovo ? I.poId : null;
      return projdiPoDavkach('v', function (r) {
        if (smazane[r.id] || omez[r.k]) return 'del';
        if (r.q && r.m === MODEL_ID && zive && !zive.has(r.id)) {
          r.q4 = zabal4(r.q); r.m4 = 1; delete r.q; delete r.m;
          return 'put';
        }
        return null;
      }, function (n) { stihl.popis = 'Zeštíhluji paměť: otisky ' + cislo(n); prekresliPaticku(); });
    }).then(function () {
      uloz('stihla1', true); velikostCache = null;
      if (I && I.hotovo) I.pridano = I.N;      // texty se změnily → při příštím hledání složit znovu
    }, function () { /* příště */ }).then(function () { stihl.bezi = false; stihl.popis = ''; prekresliPaticku(); });
  }
  /* Když je limit plný: ztenčit texty rovnoměrně (každý osmý příspěvek podle
     otisku id – tedy stejným dílem ze všech klubů a let) na 280 znaků. */
  function ztencuj(limit) {
    var dily = [0, 1, 2, 3, 4, 5, 6, 7], i = 0;
    function dalsi() {
      if (i >= dily.length) return Promise.resolve(false);
      var dil = dily[i++];
      stihl.popis = 'Místo dochází – ztenčuji texty (' + i + '/8)';
      prekresliPaticku();
      return projdiPoDavkach('p', function (p) {
        if (p.z === 2 || hash32(String(p.id)) % 8 !== dil) return null;
        var x = p.x; zhutniText(p, TENKY_ZNAKU);
        if (p.x === x) { p.z = 2; return 'put'; }
        return 'put';
      }).then(function () { velikostCache = null; return velikostPameti(); }).then(function (v) {
        return v.celkem <= limit * 0.9 ? true : dalsi();
      });
    }
    return dalsi().then(function (r) { stihl.popis = ''; return r; });
  }
  function mistoNaDisku() {
    var odhad = navigator.storage && navigator.storage.estimate ? navigator.storage.estimate().then(null, function () { return null; }) : Promise.resolve(null);
    return Promise.all([odhad, velikostPameti().then(null, function () { return null; })]).then(function (v) {
      var e = v[0] || {}, my = v[1];
      var r = { usage: e.usage || 0, quota: e.quota || 0, pamet: my ? my.celkem : 0, z: my ? my.z : {} };
      sber.misto = r;
      return r;
    });
  }
  function dalsiKlubKeSberu() {
    var omez = omezene();
    return dbKluby().then(function (kl) {
      kl = kl.filter(function (k) { return !omez[k.slug] && verdikty[k.slug] !== 'omezeny'; });
      var mistni = slugKlubu();
      // 1) řídká síť: největší kluby první (nejvíc kolektivní paměti), ale klub, kde jsi, hned
      var bezVzorku = kl.filter(function (k) { return k.atlas && !k.vz; });
      bezVzorku.sort(function (a, b) { return (b.slug === mistni) - (a.slug === mistni) || (b.n_ok || 0) - (a.n_ok || 0); });
      if (bezVzorku.length) return { faze: 'sit', k: bezVzorku[0], zbyva: bezVzorku.length, celkem: kl.length };
      // 2) zahušťování po kolech: nejméně prošlé kolo, pak větší
      var nehotove = kl.filter(function (k) { return k.vz !== -1 && !k.hotovo && (k.atlas || k.n); });
      nehotove.sort(function (a, b) { return (a.kola || 0) - (b.kola || 0) || (b.slug === mistni) - (a.slug === mistni) || (b.n_ok || 0) - (a.n_ok || 0); });
      if (nehotove.length) return { faze: 'hloubka', k: nehotove[0], zbyva: nehotove.length, celkem: kl.length };
      return null;
    });
  }
  function spustSber() {
    if (sber.bezi || !nast.sber) return;
    if (!zamekSberu()) { sber.popis = 'sbírá jiná karta Okouna'; prekresliSber(); return; }
    sber = { bezi: true, stop: false, faze: '', popis: 'začínám…', chyba: '', stran: 0, klub: '', novych: 0, misto: sber.misto };
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () { /* nic */ });
    if (nast.model && !motorZije()) pripojMotor();
    var tep = setInterval(zamekSberu, 8000);
    prekresliSber();
    function kolo() {
      if (sber.stop || !nast.sber) return;
      return mistoNaDisku().then(function (e) {
        var limit = (+nast.limitGB || 2) * 1e9;
        if (e && e.pamet > limit && !sber.ztenceno) {
          sber.ztenceno = true;                 // nejdřív zeštíhlit a ztenčit, pak teprve stát
          return stihlej().then(function () { return ztencuj(limit); }).then(function () { velikostCache = null; return kolo(); });
        }
        if (e && (e.pamet > limit || (e.quota && e.usage > e.quota * 0.85))) { sber.popis = 'místo pro Paměť je plné (' + gb(e.pamet > limit ? e.pamet : e.usage) + ') – zvětši limit, nebo smaž kluby'; sber.stop = true; return; }
        if (e && e.pamet < limit * 0.8) sber.ztenceno = false;
        var a = nacti('atlas', null);
        if (!a || Date.now() - a.cas > 7 * 864e5) { sber.faze = 'atlas'; return atlasObnov(function (t) { sber.popis = t; prekresliSber(); }).then(kolo, function (e) { if (jeHlidani(e)) return kolo(); throw e; }); }
        return dalsiKlubKeSberu().then(function (dalsi) {
          if (!dalsi) {
            sber.faze = 'hotovo'; sber.popis = 'veřejné kluby jsou přečtené – dočítám jen novinky';
            return dbKluby().then(function (kl) {
              var omez = omezene(), den = Date.now() - 864e5;
              var stary = kl.filter(function (k) { return k.hotovo && !omez[k.slug] && (k.obnoveno || 0) < den && (!k.posledni || Date.parse(k.posledni) > (k.obnoveno || 0)); })
                .sort(function (a, b) { return (a.obnoveno || 0) - (b.obnoveno || 0); })[0];
              if (!stary) return spi(600000).then(kolo);
              return nasaj(stary.slug, 5).then(function () {
                return dbKlub(stary.slug).then(function (k) { if (k) { k.obnoveno = Date.now(); return dbUlozKlub(k); } });
              }).then(function () { sber.novych += nas.novych || 0; return spi(1000); }).then(kolo);
            });
          }
          sber.faze = dalsi.faze; sber.klub = dalsi.k.slug; sber.zbyva = dalsi.zbyva;
          if (dalsi.faze === 'hloubka') sber.popis = dalsi.k.nazev || dalsi.k.slug;
          if (dalsi.faze === 'sit') return vzorkujKlub(dalsi.k).then(function () { return spi(500); }).then(kolo);
          return nasaj(dalsi.k.slug, 25).then(function () {
            return dbKlub(dalsi.k.slug).then(function (k) { if (k) { k.kola = (k.kola || 0) + 1; return dbUlozKlub(k); } });
          }).then(function () { sber.stran += nas.stran; sber.novych += nas.novych || 0; if (nas.chyba && !jeHlidani(new Error(nas.chyba))) sber.chyba = nas.chyba; return spi(1000); }).then(kolo);
        });
      });
    }
    Promise.resolve().then(kolo).catch(function (e) { if (!/pozastaveno/.test(e && e.message || '')) sber.chyba = e && e.message || String(e); }).then(function () {
      clearInterval(tep); pustZamek();
      sber.bezi = false; prekresliSber(); prekresliPaticku();
    });
  }
  function gb(b) { return b >= 1e9 ? (Math.round(b / 1e8) / 10).toString().replace('.', ',') + ' GB' : b >= 1e6 ? Math.round(b / 1e6) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' kB'; }
  function prekresliSber() { if (okno && !okno.hidden && stav.rezim === 'atlas') kresliAtlas(true); prekresliPaticku(); }

  /* ---------------- průběžné ukládání toho, co čteš ------------------- */
  var videno = new Set();
  var cestaSkenu = null, stavStranky = 'nic';
  function skenuj() {
    if (zamceno) return;                          // odhlášený: nic neukládat
    if (location.pathname !== cestaSkenu) { cestaSkenu = location.pathname; stavStranky = 'nic'; }
    if (soukromaStranka()) { stavStranky = 'soukrome'; return; }
    var slug = slugKlubu();
    if (!slug) { stavStranky = 'nic'; return; }
    if (!$('article.post')) return;
    if (stavStranky === 'overuji') return;
    if (stavStranky !== 'verejny') {
      stavStranky = 'overuji';
      verdiktKlubu(slug).then(function (v) {
        if (slug !== slugKlubu()) return;
        stavStranky = v === 'verejny' ? 'verejny' : v === 'omezeny' ? 'omezeny' : 'nevim';
        if (stavStranky === 'verejny') skenuj();
        else $$('.hbp-cip').forEach(function (c) { c.remove(); });
        prekresliPaticku();
      });
      return;
    }
    cipy();
    if (!nast.pamatovat) return;
    var nove = prispevkyZDok(document, slug).filter(function (p) {
      var podpis = p.id + ':' + p.x.length;
      if (videno.has(podpis)) return false;
      videno.add(podpis); return true;
    });
    if (!nove.length) return;
    dbUlozPrispevky(nove).then(function (opravduNove) {
      memyPrijmi(opravduNove);
      pridejDoIndexu(nove);
      return dbKlub(slug).then(function (k) {
        var nazev = nazevKlubuZDok(document);
        if (!k) k = { slug: slug, nazev: nazev, nejstarsi: null, nejnovejsi: null, hotovo: false, n: 0 };
        if (nazev) k.nazev = nazev;
        return dbPocetKlubu(slug).then(function (n) { k.n = n; nazvyKlubu[slug] = k.nazev; return dbUlozKlub(k); });
      });
    }).then(prekresliPaticku, function () { /* plné úložiště apod. */ });
  }
  function zapomenKlub(slug, tise) {
    return dbSmazKlub(slug).then(function () {
      if (I) I = null;        // index se přepočítá bez klubu
      delete nazvyKlubu[slug];
      if (!tise) { obnovSeznamKlubu(); prekresliPaticku(); }
    }, function () { /* nic */ });
  }
  function cipy() {
    if (!nast.cipy) { $$('.hbp-cip').forEach(function (c) { c.remove(); }); return; }
    $$('article.post').forEach(function (a) {
      if (a.closest('.hbp, .hbm, .hbs, .hbx-ai')) return;
      var akce = $('.actions', a);
      if (!akce || $('.hbp-cip', akce)) return;
      var b = tlac('hbp-cip', '≈', 'Podobné příspěvky v Paměti (napříč klubem a lety)', function () { podobne(a); });
      akce.appendChild(b);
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
    '.hbp-btn{position:fixed;right:16px;bottom:120px;z-index:1500;display:flex;align-items:center;gap:5px;height:40px;padding:0 12px 0 11px;border:1px solid var(--hb-line-strong,rgba(0,0,0,.18));border-radius:999px;background:var(--hb-surface,#fff);color:var(--hb-ink,#1b1d22);font:600 .82rem/1 var(--hb-font-ui,system-ui,sans-serif);box-shadow:0 10px 30px -12px rgba(0,0,0,.45);cursor:pointer}',
    '.hbp-btn[hidden]{display:none}',
    '.hbp-btn:focus-visible{outline:2px solid var(--hb-primary,#3b6fd8);outline-offset:2px}',
    '.hbp{position:fixed;z-index:1400;display:flex;flex-direction:column;min-width:340px;min-height:260px;max-width:calc(100vw - 16px);max-height:calc(100vh - 16px);overflow:hidden;resize:both;border:1px solid var(--hb-line-strong,rgba(0,0,0,.18));border-radius:16px;background:var(--hb-surface,#fff);color:var(--hb-ink,#1b1d22);font:14px/1.45 var(--hb-font-ui,system-ui,sans-serif);box-shadow:0 30px 80px -30px rgba(0,0,0,.55)}',
    '.hbp[hidden],.hbp [hidden]{display:none!important}',
    '.hbp--sbalene{height:auto!important;min-height:0;resize:none}',
    '.hbp--sbalene>:not(.hbp__lista){display:none!important}',
    '.hbp__lista{flex:none;display:flex;align-items:center;gap:4px;padding:6px 6px 6px 12px;border-top:3px solid var(--hb-primary,#3b6fd8);border-bottom:1px solid var(--hb-line,rgba(0,0,0,.1));cursor:grab;user-select:none;touch-action:none}',
    '.hbp-tah .hbp__lista{cursor:grabbing}',
    '.hbp__titul{flex:1;min-width:0;font-weight:700;font-size:.9rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.hbp__titul small{margin-left:6px;font-weight:500;color:var(--hb-ink-3,#6b7280);font-size:.72rem}',
    '.hbp__b{flex:none;display:grid;place-items:center;min-width:30px;height:30px;padding:0 6px;border:0;border-radius:8px;background:transparent;color:var(--hb-ink-2,#444);font:15px/1 system-ui,sans-serif;cursor:pointer}',
    '.hbp__b:hover,.hbp__b:focus-visible{background:var(--hb-surface-2,rgba(0,0,0,.06));color:var(--hb-ink,#111)}',
    '.hbp__b[aria-pressed="true"]{background:var(--hb-primary,#3b6fd8);color:var(--hb-primary-ink,#fff)}',
    '.hbp__hledani{flex:none;display:flex;flex-direction:column;gap:6px;padding:12px 14px 8px}',
    '.hbp__pole-obal{display:flex;align-items:center;gap:4px;height:42px;padding:0 6px 0 12px;border:1px solid var(--hb-line-strong,rgba(0,0,0,.18));border-radius:12px;background:var(--hb-bg,#fff)}',
    '.hbp__pole-obal:focus-within{border-color:var(--hb-primary,#3b6fd8);box-shadow:0 0 0 3px color-mix(in srgb,var(--hb-primary,#3b6fd8) 18%,transparent)}',
    '@supports not (color:color-mix(in srgb,red,blue)){.hbp__pole-obal:focus-within{box-shadow:0 0 0 3px rgba(59,111,216,.18)}}',
    '.hbp__lupa{flex:none;color:var(--hb-ink-3,#888);font-size:1.15rem;line-height:1}',
    '.hbp__pole{flex:1;min-width:0;height:100%;padding:0 4px;border:0;background:transparent;color:inherit;font:inherit;font-size:.95rem;outline:0}',
    '.hbp__pole::-webkit-search-cancel-button{cursor:pointer}',
    '.hbp .hbp__pole,.hbp .hbp__pole:focus,.hbp .hbp__pole:focus-visible{border:0!important;outline:0!important;box-shadow:none!important;background:transparent!important}',
    '.hbp__kde{flex:none;height:28px;padding:0 10px;border:0;border-radius:8px;background:var(--hb-surface-2,rgba(0,0,0,.05));color:var(--hb-ink-2,#444);font:600 .72rem/1 inherit;white-space:nowrap;cursor:pointer}',
    '.hbp__kde:hover{color:var(--hb-ink,#111)}',
    '.hbp__kde:disabled{cursor:default;opacity:.7}',
    '.hbp__napoveda{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 12px;font-size:.74rem;color:var(--hb-ink-3,#6b7280)}',
    '.hbp-nap{display:inline-flex;flex-wrap:wrap;align-items:baseline;gap:2px 2px}',
    '.hbp-nap__st{margin-right:4px}',
    '.hbp-sl{display:inline-block;height:auto;padding:1px 6px;border:0;border-radius:6px;background:transparent;color:var(--hb-ink-2,#444);font:500 .74rem/1.5 inherit;cursor:pointer}',
    '.hbp-sl:hover{background:var(--hb-surface-2,rgba(0,0,0,.06));color:var(--hb-ink,#111)}',
    '.hbp-sl[aria-pressed="true"]{color:var(--hb-primary,#3b6fd8);font-weight:700}',
    '.hbp-sl--oko{cursor:help;font-style:italic}',
    '.hbp-sl--bez{cursor:default;text-decoration:line-through;opacity:.75}',
    '.hbp-oko-vysv{display:inline-flex;gap:5px;align-items:baseline;max-width:100%;color:var(--hb-ink-2,#444);text-decoration:none}',
    '.hbp-oko-vysv::before{content:"📖";font-size:.8em}',
    '.hbp-oko-vysv b{font-weight:700;color:var(--hb-ink,#111)}',
    '.hbp-oko-vysv:hover b{text-decoration:underline}',
    '.hbp__proudy{display:flex;gap:2px;overflow-x:auto;scrollbar-width:none;margin:0 -2px;border-bottom:1px solid var(--hb-line,rgba(0,0,0,.08))}',
    '.hbp__proudy::-webkit-scrollbar{display:none}',
    '.hbp-tab{flex:none;padding:5px 9px 6px;border:0;border-bottom:2px solid transparent;background:transparent;color:var(--hb-ink-3,#6b7280);font:500 .74rem/1.2 inherit;white-space:nowrap;cursor:pointer}',
    '.hbp-tab small{margin-left:4px;opacity:.7}',
    '.hbp-tab:hover{color:var(--hb-ink,#111)}',
    '.hbp-tab[aria-selected="true"]{border-bottom-color:var(--hb-primary,#3b6fd8);color:var(--hb-ink,#111)}',
    '.hbp__souhrn{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;min-height:24px;font-size:.72rem;color:var(--hb-ink-3,#6b7280)}',
    '.hbp-pruzna{flex:1}',
    '.hbp-znacka{height:22px;padding:0 8px;border:0;border-radius:999px;background:var(--hb-surface-2,rgba(0,0,0,.05));color:var(--hb-ink-2,#444);font:600 .7rem/1 inherit;cursor:pointer}',
    '.hbp-prep,.hbp__razeni{height:24px;padding:0 8px;border:0;border-radius:7px;background:transparent;color:var(--hb-ink-2,#444);font:600 .72rem/1 inherit;cursor:pointer}',
    '.hbp-prep:hover,.hbp__razeni:hover{background:var(--hb-surface-2,rgba(0,0,0,.06))}',
    '.hbp-prep[aria-pressed="true"]{background:var(--hb-surface-2,rgba(0,0,0,.07));color:var(--hb-primary,#3b6fd8)}',
    '.hbp .hbp__razeni{border:0;background:transparent}',
    '.hbp__vysledky{flex:1;min-height:0;overflow-y:auto;padding:0 14px 12px;scrollbar-width:thin}',
    '.hbp-nalez{display:flex;gap:12px;padding:11px 0 10px;border-bottom:1px solid var(--hb-line,rgba(0,0,0,.07))}',
    '.hbp-nalez:last-child{border-bottom:0}',
    '.hbp-nalez__telo{flex:1;min-width:0}',
    '.hbp-nalez__obr{flex:none;width:64px;height:64px;margin-top:2px;border-radius:10px;overflow:hidden;background:var(--hb-surface-2,rgba(0,0,0,.05))}',
    '.hbp-nalez__obr img{display:block;width:100%;height:100%;object-fit:cover}',
    '.hbp-nalez__hlava{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 8px;font-size:.72rem;color:var(--hb-ink-3,#6b7280)}',
    '.hbp-nalez__hlava a{color:var(--hb-ink-2,#444);font-weight:600;text-decoration:none}',
    '.hbp-nalez__hlava a:hover{color:var(--hb-link,#1f5f9e);text-decoration:underline}',
    '.hbp-shoda{display:inline-flex;gap:2px;margin-left:auto;align-self:center}',
    '.hbp-shoda i{width:5px;height:5px;border-radius:50%;background:var(--hb-line-strong,rgba(0,0,0,.18))}',
    '.hbp-shoda[data-n="1"] i:nth-child(-n+1),.hbp-shoda[data-n="2"] i:nth-child(-n+2),.hbp-shoda[data-n="3"] i:nth-child(-n+3),.hbp-shoda[data-n="4"] i{background:var(--hb-primary,#3b6fd8)}',
    '.hbp-nalez__text{margin:3px 0 4px;color:var(--hb-ink,#1b1d22);font-size:.86rem;line-height:1.5;overflow-wrap:anywhere}',
    '.hbp-nalez__text mark{padding:0 1px;border-radius:3px;background:color-mix(in srgb,var(--hb-primary,#3b6fd8) 20%,transparent);color:inherit}',
    '@supports not (color:color-mix(in srgb,red,blue)){.hbp-nalez__text mark{background:rgba(59,111,216,.2)}}',
    '.hbp-oko{text-decoration:underline dotted;text-decoration-color:var(--hb-ink-3,#888);text-underline-offset:3px;cursor:help}',
    '.hbp-ohlas{color:var(--hb-ink-3,#6b7280);font-size:.8rem}',
    '.hbp-nalez__dole{display:flex;flex-wrap:wrap;gap:2px 4px;margin-left:-6px;opacity:0;transition:opacity .15s}',
    '.hbp-nalez:hover .hbp-nalez__dole,.hbp-nalez:focus-within .hbp-nalez__dole{opacity:1}',
    '@media (hover:none){.hbp-nalez__dole{opacity:1}}',
    '.hbp-nalez__dole button,.hbp-nalez__dole a{height:22px;padding:0 6px;border:0;border-radius:6px;background:transparent;color:var(--hb-ink-3,#6b7280);font:600 .7rem/22px inherit;text-decoration:none;cursor:pointer}',
    '.hbp-nalez__dole button:hover,.hbp-nalez__dole a:hover{background:var(--hb-surface-2,rgba(0,0,0,.06));color:var(--hb-ink,#111)}',
    '.hbp-nalez--retez{padding-top:6px}',
    '.hbp__prazdno{margin:14px 2px;color:var(--hb-ink-2,#555);font-size:.84rem;line-height:1.55}',
    '.hbp__prazdno h3{margin:0 0 6px;font-size:.92rem;color:var(--hb-ink,#111)}',
    '.hbp-uvod{margin:0 0 8px}',
    '.hbp-priklady{display:flex;flex-wrap:wrap;gap:4px;margin:0 0 12px}',
    '.hbp-priklady .hbp-sl{border:1px solid var(--hb-line,rgba(0,0,0,.1));border-radius:999px;padding:3px 10px}',
    '.hbp-tise{color:var(--hb-ink-3,#888);font-size:.74rem}',
    '.hbp-mezery{font-size:.8rem;color:var(--hb-ink-2,#555);margin-right:10px}',
    '.hbp-vyznam-radek{margin:4px 0 8px}.hbp-vyznam-radek>small{display:block;margin-left:4px}.hbp-vyznam .hbp-tise{margin:0 2px}',
    '.hbp-radek-tl{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0}',
    '.hbp__vic{display:block;margin:10px auto 0}',
    '.hbp__tl{height:26px;padding:0 9px;border:1px solid var(--hb-line-strong,rgba(0,0,0,.16));border-radius:8px;background:var(--hb-surface,#fff);color:inherit;font:600 .72rem/1 inherit;white-space:nowrap;cursor:pointer}',
    '.hbp__tl:hover{border-color:var(--hb-primary,#3b6fd8)}',
    '.hbp__tl:disabled{opacity:.5;cursor:default}',
    '.hbp select{height:24px;padding:0 4px;border:1px solid var(--hb-line-strong,rgba(0,0,0,.16));border-radius:7px;background:var(--hb-surface,#fff);color:inherit;font:600 .72rem/1 inherit}',
    '.hbp__titul{display:flex;align-items:center;gap:8px;overflow:visible}',
    '.hbp__nazev{font-size:1rem}',
    '.hbp-rezimy{display:flex;gap:2px;min-width:0;overflow-x:auto;scrollbar-width:none}',
    '.hbp-rez{flex:none;height:28px;padding:0 10px;border:0;border-radius:8px;background:transparent;color:var(--hb-ink-3,#6b7280);font:600 .78rem/1 inherit;cursor:pointer}',
    '.hbp-rez:hover{color:var(--hb-ink,#111);background:var(--hb-surface-2,rgba(0,0,0,.05))}',
    '.hbp-rez[aria-selected="true"]{color:var(--hb-ink,#111);background:var(--hb-surface-2,rgba(0,0,0,.07))}',
    '.hbp-pohled{padding:12px 0}',
    '.hbp-pohled h4{margin:16px 0 6px;font-size:.7rem;text-transform:uppercase;letter-spacing:.06em;color:var(--hb-ink-3,#6b7280)}',
    '.hbp-memy{display:flex;flex-direction:column}',
    '.hbp-mem{display:grid;grid-template-columns:1fr auto;grid-template-areas:"f s" "i s";gap:2px 12px;align-items:center;width:100%;padding:9px 4px;border:0;border-bottom:1px solid var(--hb-line,rgba(0,0,0,.07));background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}',
    '.hbp-mem:hover{background:var(--hb-surface-2,rgba(0,0,0,.04))}',
    '.hbp-mem__f{grid-area:f;font-size:.9rem;font-weight:600;color:var(--hb-ink,#111)}',
    '.hbp-mem small{grid-area:i;color:var(--hb-ink-3,#6b7280);font-size:.72rem}',
    '.hbp-mem .hbp-spark{grid-area:s}',
    '.hbp-spark{width:110px;height:18px;fill:var(--hb-primary,#3b6fd8);opacity:.75}',
    '.hbp-spark .nic{opacity:.25}',
    '.hbp-slovnik{padding-top:6px}',
    '.hbp-slovo-h{margin:10px 0 2px;font-size:1.2rem}',
    '.hbp-slovo-cas{display:flex;align-items:center;gap:10px;color:var(--hb-ink-3,#6b7280);font-size:.74rem}',
    '.hbp-slovo-cas .hbp-spark{width:180px;height:22px}',
    '.hbp-prvni{display:inline-block;margin-top:4px;color:var(--hb-ink-2,#444);font-size:.76rem}',
    '.hbp-chipy{display:flex;flex-wrap:wrap;gap:4px}',
    '.hbp-chipy .hbp-sl{border:1px solid var(--hb-line,rgba(0,0,0,.1));border-radius:999px;padding:2px 10px;text-decoration:none}',
    '.hbp-sl--ram{margin-top:14px;border:1px solid var(--hb-line-strong,rgba(0,0,0,.16))!important;border-radius:8px;padding:4px 12px}',
    '.hbp-rok{display:grid;grid-template-columns:46px 1fr;gap:8px;align-items:baseline;padding:6px 0;border-bottom:1px solid var(--hb-line,rgba(0,0,0,.06))}',
    '.hbp-rok b{font-variant-numeric:tabular-nums;color:var(--hb-ink-2,#444)}',
    '.hbp-statistiky{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin:4px 0 14px}',
    '.hbp-stat{display:flex;flex-direction:column;gap:2px;padding:10px 12px;border:1px solid var(--hb-line,rgba(0,0,0,.08));border-radius:12px}',
    '.hbp-stat b{font-size:1.1rem;font-variant-numeric:tabular-nums}',
    '.hbp-stat span{color:var(--hb-ink-3,#6b7280);font-size:.72rem;line-height:1.35}',
    '.hbp-sber{padding:10px 12px;border-radius:12px;background:var(--hb-surface-2,rgba(0,0,0,.04))}',
    '.hbp-prepinac{display:flex;align-items:center;gap:6px;font-weight:700}',
    '.hbp-souvis{margin:8px 0 2px;padding:6px 10px;border-radius:10px;background:var(--hb-surface-2,rgba(0,0,0,.04));font-size:.78rem;color:var(--hb-ink-2,#444)}',
    '.hbp-souvis summary{cursor:pointer;list-style:none}',
    '.hbp-souvis summary::-webkit-details-marker{display:none}',
    '.hbp-souvis__st{color:var(--hb-ink-3,#6b7280);font-weight:600;margin-right:4px}',
    '.hbp-souvis[open]{padding-bottom:2px}',
    '.hbp__pata{flex:none;display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;padding:7px 12px;border-top:1px solid var(--hb-line,rgba(0,0,0,.1));font-size:.72rem;color:var(--hb-ink-3,#6b7280)}',
    '.hbp__pata span{flex:1 1 180px}',
    '.hbp__pata .hbp__chyba{color:var(--hb-hot,#b4532a)}',
    '.hbp__nast{flex:1;min-height:0;overflow-y:auto;padding:10px 14px 14px;font-size:.8rem}',
    '.hbp__nast h3{margin:14px 0 6px;font-size:.72rem;text-transform:uppercase;letter-spacing:.06em;color:var(--hb-ink-3,#666)}',
    '.hbp__nast h3:first-child{margin-top:2px}',
    '.hbp__nast label{display:flex;align-items:center;gap:8px;padding:3px 0}',
    '.hbp__nast p{margin:4px 0;color:var(--hb-ink-3,#666);line-height:1.45}',
    '.hbp-klub{display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid var(--hb-line,rgba(0,0,0,.08))}',
    '.hbp-klub b{flex:1;min-width:0;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.hbp-klub small{color:var(--hb-ink-3,#777);white-space:nowrap}',
    '.hbp__motor{display:flex;flex-wrap:wrap;align-items:center;gap:6px;width:100%}',
    '.hbp__motor progress{flex:1 1 120px;height:4px}',
    '.hbp-promeny__uvod{margin:8px 0 10px;color:var(--hb-ink-2,#555);font-size:.8rem;line-height:1.5}',
    '.hbp-promeny__hist{display:flex;align-items:flex-end;gap:4px;margin:0 0 12px;padding:0 0 4px;border-bottom:1px solid var(--hb-line,rgba(0,0,0,.08))}',
    '.hbp-promeny__sl{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0}',
    '.hbp-promeny__sl i{display:block;width:100%;max-width:38px;border-radius:3px 3px 0 0;background:var(--hb-primary,#3b6fd8);opacity:.55}',
    '.hbp-promeny__sl small{font-size:.62rem;color:var(--hb-ink-3,#777);white-space:nowrap}',
    '.hbp-posun{margin:0 0 12px;padding:8px 10px;border:1px solid var(--hb-line,rgba(0,0,0,.1));border-radius:10px;font-size:.76rem}',
    '.hbp-posun>b{display:block;margin-bottom:4px;font-size:.74rem;color:var(--hb-ink-2,#444)}',
    '.hbp-posun__radek{display:flex;gap:10px;padding:2px 0}',
    '.hbp-posun__radek small{flex:none;width:72px;color:var(--hb-ink-3,#777);font-variant-numeric:tabular-nums}',
    '.hbp-posun__radek span{color:var(--hb-ink,#222)}',
    '.hbp-obdobi{position:relative;margin:0 0 4px;padding:0 0 10px 16px;border-left:2px solid var(--hb-line-strong,rgba(0,0,0,.15))}',
    '.hbp-obdobi::before{content:"";position:absolute;left:-6px;top:4px;width:10px;height:10px;border-radius:50%;background:var(--hb-surface,#fff);border:2px solid var(--hb-primary,#3b6fd8)}',
    '.hbp-obdobi__hlava{display:flex;align-items:baseline;gap:8px}',
    '.hbp-obdobi__hlava b{font-size:.86rem;font-variant-numeric:tabular-nums}',
    '.hbp-obdobi__hlava small{color:var(--hb-ink-3,#777);font-size:.72rem}',
    '.hbp-obdobi__slova{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0 0}',
    '.hbp-ss{padding:1px 7px;border-radius:999px;background:var(--hb-surface-2,rgba(0,0,0,.05));color:var(--hb-ink-2,#444);font-size:.72rem}',
    '.hbp-ss--nove{box-shadow:inset 0 0 0 1px var(--hb-primary,#3b6fd8);color:var(--hb-ink,#111)}',
    '.hbp-ss--odeslo{background:transparent;color:var(--hb-ink-3,#888);font-style:italic}',
    '.hbp-nalez--retez{padding-top:6px}',
    '.hbp-obdobi .hbp__tl{height:24px;font-size:.7rem}',
    '.hbp-cip{height:28px;min-width:28px;margin-left:2px;padding:0 7px;border:0;border-radius:8px;background:transparent;color:var(--hb-ink-3,#6b7280);font:600 15px/1 system-ui,sans-serif;cursor:pointer}',
    '.hbp-cip:hover,.hbp-cip:focus-visible{background:var(--hb-surface-2,rgba(0,0,0,.06));color:var(--hb-primary,#3b6fd8)}',
    'article.post.hbp-zablesk{outline:3px solid var(--hb-primary,#3b6fd8);outline-offset:4px;border-radius:12px}',
    '@media (max-width:600px){.hbp{left:6px!important;right:6px!important;top:auto!important;bottom:6px!important;width:auto!important;height:82vh!important;resize:none}}',
    '@media print{.hbp,.hbp-btn,.hbp-cip{display:none!important}}'
  ].join('\n');
  function pridejStyl() {
    if (document.getElementById('hbp-styl')) return;
    var s = el('style'); s.id = 'hbp-styl'; s.textContent = CSS;
    (document.head || html).appendChild(s);
  }

  /* ======================================================================
     OKNO PAMĚTI
     ====================================================================== */
  var okno, pole, segRozsah, selRazeni, cipySlov, radekSlov, cipyProudu, radekProudu, souhrn, vysledkyEl, pataEl, nastPanel, tlacitko, bPin, bNast;
  var nazvyKlubu = {};
  var hq = { text: '', plus: new Set(), minus: new Set(), navrhy: [], pos: [], neg: new Set(), proud: -1, podobne: null, vysledky: [], proudy: [], ukazano: 30, terms: [], qv: null };

  function postavOkno() {
    okno = el('section', 'hbp');
    okno.setAttribute('role', 'dialog');
    okno.setAttribute('aria-label', 'Paměť – hledání podle významu');
    okno.hidden = true;

    var lista = el('div', 'hbp__lista');
    var tit = el('div', 'hbp__titul');
    tit.appendChild(el('span', 'hbp__nazev', '🧠'));
    var rez = el('nav', 'hbp-rezimy'); rez.setAttribute('role', 'tablist');
    [['hledat', 'Hledat'], ['memy', 'Memy'], ['slovnik', 'Slovník'], ['atlas', 'Atlas']].forEach(function (r) {
      var b = el('button', 'hbp-rez', r[1]); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('data-r', r[0]);
      b.setAttribute('aria-selected', String((stav.rezim || 'hledat') === r[0]));
      b.addEventListener('click', function () { if (!nastPanel.hidden) prepniNastaveni(false); prepniRezim(r[0]); });
      rez.appendChild(b);
    });
    tit.appendChild(rez);
    bNast = tlac('hbp__b', '⚙', 'Paměť: kluby a nastavení', function () { prepniNastaveni(); });
    bPin = tlac('hbp__b', '📌', 'Připnout (zůstane otevřená i po obnovení stránky)', function () {
      stav.pripnuto = !stav.pripnuto; ulozOkno(); bPin.setAttribute('aria-pressed', String(stav.pripnuto));
    });
    bPin.setAttribute('aria-pressed', String(!!stav.pripnuto));
    var bZav = tlac('hbp__b', '×', 'Zavřít (Shift+H)', function () { zavri(); });
    lista.append(tit, bNast, bPin, bZav);
    lista.addEventListener('dblclick', function (e) { if (!e.target.closest('button')) okno.classList.toggle('hbp--sbalene'); });

    var hl = el('div', 'hbp__hledani');
    var r1 = el('div', 'hbp__pole-obal');
    r1.appendChild(el('span', 'hbp__lupa', '⌕'));
    pole = el('input', 'hbp__pole');
    pole.type = 'search';
    pole.placeholder = 'Hledej v paměti klubů…';
    pole.setAttribute('aria-label', 'Hledat v Paměti');
    pole.title = 'Piš normálně, klidně mlhavě nebo okounsky. Najde i příspěvky, kde tvoje slova nejsou. -slovo vyloučí.';
    pole.value = stav.dotaz || '';
    pole.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(pole.t); novyDotaz(false); } });
    pole.addEventListener('input', function () {
      clearTimeout(pole.t);
      var v = pole.value.trim();
      if (v && v.length < 3) return;
      pole.t = setTimeout(function () { novyDotaz(true); }, v ? 380 : 0);
    });
    segRozsah = el('button', 'hbp__kde'); segRozsah.type = 'button';
    segRozsah.addEventListener('click', function () {
      if (segRozsah.disabled) return;
      stav.rozsah = stav.rozsah === 'klub' ? 'vse' : 'klub'; ulozOkno(); kresliRozsah(); spust();
    });
    r1.append(pole, segRozsah);
    selRazeni = el('select', 'hbp__razeni');
    selRazeni.title = 'Řazení nálezů';
    [['shoda', 'nejbližší'], ['nove', 'nejnovější'], ['stare', 'nejstarší']].forEach(function (o) {
      var op = el('option', null, o[1]); op.value = o[0]; selRazeni.appendChild(op);
    });
    selRazeni.value = stav.razeni || 'shoda';
    selRazeni.addEventListener('change', function () { stav.razeni = selRazeni.value; ulozOkno(); hq.ukazano = 30; kresliVysledky(); });
    radekSlov = el('div', 'hbp__napoveda');
    cipySlov = radekSlov;
    radekProudu = el('div', 'hbp__proudy');
    radekProudu.setAttribute('role', 'tablist');
    cipyProudu = radekProudu;
    souhrn = el('div', 'hbp__souhrn');
    hl.append(r1, radekSlov, radekProudu, souhrn);

    vysledkyEl = el('div', 'hbp__vysledky');
    vysledkyEl.setAttribute('aria-live', 'polite');
    nastPanel = el('div', 'hbp__nast'); nastPanel.hidden = true;
    pataEl = el('div', 'hbp__pata');

    okno.append(lista, hl, vysledkyEl, nastPanel, pataEl);
    document.body.appendChild(okno);
    tahani(okno, lista);
    if (window.ResizeObserver) {
      var t = null;
      new ResizeObserver(function () {
        if (okno.hidden || okno.classList.contains('hbp--sbalene')) return;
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
    var w = Math.min(stav.w || 560, window.innerWidth - 16);
    var h = Math.min(stav.h || 640, window.innerHeight - 16);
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
      html.classList.add('hbp-tah');
      try { lista.setPointerCapture(e.pointerId); } catch (err) { /* starší prohlížeč */ }
      function pohyb(ev) { o.style.left = Math.round(ev.clientX - dx) + 'px'; o.style.top = Math.round(ev.clientY - dy) + 'px'; }
      function konec() {
        lista.removeEventListener('pointermove', pohyb);
        lista.removeEventListener('pointerup', konec);
        lista.removeEventListener('pointercancel', konec);
        html.classList.remove('hbp-tah');
        var r2 = o.getBoundingClientRect();
        stav.x = Math.round(r2.left); stav.y = Math.round(r2.top);
        umisti(); ulozOkno();
      }
      lista.addEventListener('pointermove', pohyb);
      lista.addEventListener('pointerup', konec);
      lista.addEventListener('pointercancel', konec);
    });
  }
  function kresliRozsah() {
    var jeKlub = !!slugKlubu() && stavStranky !== 'omezeny';
    var r = jeKlub ? stav.rozsah : 'vse';
    segRozsah.disabled = !jeKlub;
    segRozsah.textContent = r === 'klub' ? 'v klubu' : 'všude';
    segRozsah.title = !jeKlub ? 'Hledá se ve všech klubech v paměti' : r === 'klub' ? 'Hledá se jen v tomto klubu – klepni pro všechny kluby' : 'Hledá se ve všech klubech v paměti – klepni pro jen tento klub';
    segRozsah.setAttribute('aria-pressed', String(r === 'klub'));
  }
  function aktualniRozsah() { return slugKlubu() && stavStranky !== 'omezeny' && stav.rozsah === 'klub' ? slugKlubu() : null; }

  function otevri() {
    if (!okno) postavOkno();
    okno.hidden = false;
    stav.otevreno = true; ulozOkno();
    umisti();
    kresliRozsah();
    if (nast.model && !motorZije()) pripojMotor();
    prekresliPaticku();
    hlubokaNacti();
    pripravIndex().then(function () { prepniRezim(stav.rezim || 'hledat'); });
    setTimeout(function () { if (!okno.hidden && (stav.rezim || 'hledat') === 'hledat') pole.focus(); }, 30);
  }
  function zavri() {
    if (!okno) return;
    okno.hidden = true;
    stav.otevreno = false; ulozOkno();
  }
  function prepni() { if (okno && !okno.hidden) zavri(); else otevri(); }

  var stavIndexu = '';
  function pripravIndex() {
    if (I && I.hotovo && !indexZastaraly()) return Promise.resolve(I);
    vysledkyEl.textContent = '';
    var p = el('p', 'hbp__prazdno', 'Připravuji paměť…');
    vysledkyEl.appendChild(p);
    return postavIndex(function (t) { stavIndexu = t; p.textContent = t; }).then(function (X) {
      stavIndexu = '';
      if (!nacti('stihla1', false)) setTimeout(stihlej, 4000);     // jednou: úsporný formát i pro už uložené
      if (nast.model) { if (motorZije()) spustProhlubovani(); else pripojMotor(); }
      return dbKluby().then(function (kl) { kl.forEach(function (k) { nazvyKlubu[k.slug] = k.nazev || k.slug; }); prekresliPaticku(); return X; });
    }, function (e) {
      p.textContent = 'Paměť se nepodařilo načíst: ' + (e && e.message || e);
      return null;
    });
  }

  /* ------------------------- dotaz a jeho vývoj ----------------------- */
  var RE_CHCI_OBR = /(^|[\s,])(obr[aá]z\w*|fotk\w*|fotograf\w*|foto|fote[cč]\w*|sn[ií]m(ek|k\w*)|kresb\w*|ilustrac\w*|meme|memy|gif\w*|kol[aá][zž]\w*|fotomont\w*|obr)(?=[\s,.?!]|$)/i;
  function novyDotaz(pise) {
    var cely = (pole.value || '').trim();
    stav.dotaz = cely; ulozOkno();
    // -slovo = vyloučit (skrytá vymoženost pro zkušené)
    var minus = [], t = cely.replace(/(^|\s)-([0-9a-záčďéěíňóřšťúůýž]{2,})/gi, function (m, a, w) { minus.push(w); return a; }).replace(/\s+/g, ' ').trim();
    var stare = hq;
    var uv = rozeberUvozovky(t);
    t = t.replace(/["„“”«»]/g, ' ').replace(/\s+/g, ' ').trim();
    hq = { text: t, textSlova: uv.mimo, fraze: uv.fraze, plus: new Set(), minus: new Set(), minusSlova: minus, navrhy: [], pos: [], neg: new Set(), proud: -1, podobne: null, vysledky: [], proudy: [], ukazano: 30, terms: [], qv: null,
      pise: !!pise, obr: RE_CHCI_OBR.test(t), jenObr: false };
    if (stare && stare.nvText) { hq.nvText = stare.nvText; hq.nvDotaz = stare.nvDotaz; }
    hq.volba = stare && stare.volba ? stare.volba : {};
    spust(true);
  }
  function podobne(a) {
    var id = a.getAttribute('data-post-id') || (a.id || '').replace(/^p/, '');
    var au = $('.post-header .author, .author', a);
    var text = textZTela($('.body', a) || $('[class*="content"]', a));
    if (!okno || okno.hidden) otevri();
    pripravIndex().then(function (X) {
      if (!X) return;
      var d = X.poId.get(String(id)), v = null;
      if (d != null) v = vektorDokumentu(X, d);
      var tk = tokeny(text), terms = [];
      tk.forEach(function (k) { var t = X.slovnik.get(k); if (t !== undefined && terms.indexOf(t) < 0) terms.push(t); });
      if (!v) v = vektorZTermu(X, terms);
      // nejvýraznější slova příspěvku pomůžou i hledání podle slov
      var vyrazna = terms.filter(function (t) { return X.df[t] >= 2; }).sort(function (x, y) { return idf(X, y) - idf(X, x); }).slice(0, 6);
      pole.value = '';
      stav.dotaz = ''; stav.rozsah = 'vse'; ulozOkno(); kresliRozsah();
      hq = { text: '', plus: new Set(), minus: new Set(), navrhy: [], pos: [], neg: new Set(), zdroj: d, proud: -1,
        podobne: { v: v, nv: d != null ? vektorNV(X, d) : null, text: text, terms: vyrazna, popis: 'podobné jako příspěvek' + (au ? ' od ' + au.textContent.trim() : '') }, vysledky: [], proudy: [], ukazano: 30, terms: [], qv: null };
      spust(true);
    });
  }
  function spust(noveNavrhy) {
    if (!okno) return;
    var poradi = spust.n = (spust.n || 0) + 1;
    pripravIndex().then(function (X) {
      if (!X) return;
      if (!X.N) return kresliPrazdno();
      if (!hq.text && !hq.podobne && !hq.pos.length && !hq.plus.size) return kresliPrazdno();
      var neuron = !!(nast.model && X.nvN > 0 && motorZije());
      var cekej = Promise.resolve();
      if (!hq.doplneno) hq.doplneno = rozepsane(X);
      if (neuron && hq.text && hq.nvText !== hq.text) {
        var proModel = hq.doplneno.length ? hq.text.replace(/[0-9a-záčďéěíňóřšťúůýž]+$/i, povrch(X, hq.doplneno[0])) : hq.text;
        var obd = pojmyDotazu(X).ekv;
        if (obd.length) proModel += ' (' + obd.slice(0, 6).join(', ') + ')';
        cekej = otisky([dotazProModel(proModel)], true).then(function (r) {
          hq.nvText = hq.text; hq.nvDotaz = normuj(Float32Array.from(r.data.subarray(0, r.dim)));
        }, function () { hq.nvDotaz = null; });
      }
      if (neuron && hq.podobne && !hq.podobne.nv && hq.podobne.text && !hq.podobne.nvZkouseno) {
        hq.podobne.nvZkouseno = true;
        cekej = cekej.then(function () {
          return otisky([hq.podobne.text], false).then(function (r) { hq.podobne.nv = normuj(Float32Array.from(r.data.subarray(0, r.dim))); }, function () { /* jen bez modelu */ });
        });
      }
      // hluboká paměť: vylovit nejbližší příspěvky z celého Okouna do živé paměti
      cekej = cekej.then(function () {
        if (!neuron || poradi !== spust.n || !H.n || H.n <= X.nvN) return;
        var v = vektorDotazuNV(X), klic = (hq.text || '') + '|' + (hq.podobne ? hq.zdroj : '') + '|' + hq.pos.length + '|' + aktualniRozsah();
        if (!v || hq.vyloveno === klic) return;
        hq.vyloveno = klic;
        return vylovZHloubky(X, v, aktualniRozsah(), hq.pise ? 120 : 300).then(function (n) { hq.zHloubky = n; }, function () { /* nic */ });
      });
      // pojmy v uvozovkách: ověřit shodu v textech
      if (hq.fraze && hq.fraze.length) cekej = cekej.then(function () { if (poradi === spust.n) return overFraze(X, pojmyDotazu(X).fraze); });
      return cekej.then(function () { if (poradi === spust.n) vyhodnot(X, noveNavrhy, neuron); });
    });
  }
  /* rozepsané poslední slovo (při psaní): doplní nejčastější slova, která tak začínají */
  function rozepsane(X) {
    var posl = hq.pise ? /([0-9a-záčďéěíňóřšťúůýž]{3,})$/i.exec(hq.textSlova != null ? hq.textSlova : hq.text) : null;
    if (posl && hq.fraze && hq.fraze.length && /["„“”«»][^"„“”«»]*$/.test(pole && pole.value || '')) posl = null;   // píše uvnitř uvozovek
    if (!posl) return [];
    var w = posl[1].toLowerCase(), kw = kmen(w);
    if (kw && X.slovnik.get(kw) !== undefined && X.df[X.slovnik.get(kw)] >= 2) return [];
    var f = bezDiakritiky(w), kand = [];
    for (var ti = 0; ti < X.kmeny.length; ti++) if (X.df[ti] >= 2 && X.kmeny[ti].length > f.length && X.kmeny[ti].lastIndexOf(f, 0) === 0) kand.push(ti);
    kand.sort(function (a, b) { return X.df[b] - X.df[a]; });
    return kand.slice(0, 5);
  }
  function vektorDotazuNV(X) {
    var acc = new Float32Array(X.ndim), ma = false;
    if (hq.text && hq.nvDotaz && hq.nvText === hq.text) { pricti(acc, hq.nvDotaz, 1); ma = true; }
    if (hq.podobne && hq.podobne.nv) { pricti(acc, hq.podobne.nv, 1); ma = true; }
    if (hq.pos.length) {
      var m = new Float32Array(X.ndim), k = 0;
      hq.pos.forEach(function (p) { var v = p.nv || (p.d >= 0 ? vektorNV(X, p.d) : null); if (v) { pricti(m, v, 1); k++; } });
      if (k) { pricti(acc, normuj(m), ma ? 0.7 : 1); ma = true; }
    }
    if (hq.neg.size) {
      var mn = new Float32Array(X.ndim), kn = 0;
      hq.neg.forEach(function (d) { var v = vektorNV(X, d); if (v) { pricti(mn, v, 1); kn++; } });
      if (kn && ma) pricti(acc, normuj(mn), -0.3);
    }
    return ma ? normuj(acc) : null;
  }
  function vyhodnot(X, noveNavrhy, neuron) {
    var vektory = [];
    if (hq.podobne && hq.podobne.v) vektory.push({ v: hq.podobne.v, w: 1 });
    if (hq.pos.length) {
      var m = new Float32Array(D), k = 0;
      hq.pos.forEach(function (x) { if (x.v) { pricti(m, x.v, 1); k++; } });
      if (k) vektory.push({ v: normuj(m), w: hq.text || hq.podobne ? 0.7 : 1 });
    }
    if (hq.neg.size) {
      var mn = new Float32Array(D), kolik = 0;
      hq.neg.forEach(function (d) { var v = vektorDokumentu(X, d); if (v) { pricti(mn, v, 1); kolik++; } });
      if (kolik) vektory.push({ v: normuj(mn), w: -0.3 });
    }
    var vynech = new Set(hq.neg);
    if (hq.zdroj != null) vynech.add(hq.zdroj);
    (hq.minusSlova || []).forEach(function (w) { tokeny(w).forEach(function (k) { var t = X.slovnik.get(k); if (t !== undefined) hq.minus.add(t); }); });
    // skrytá inteligence: okounština (oba směry) a rozepsané poslední slovo
    hq.oko = hq.text ? okoProDotaz(hq.text) : { prime: [], pribuzne: [] };
    var okoT = new Set(), stredne = new Set();
    function termyZ(text, jenVzacne) {
      tokeny(text).forEach(function (k) { var t = X.slovnik.get(k); if (t !== undefined && (!jenVzacne || X.df[t] < Math.max(30, X.N * 0.02))) okoT.add(t); });
    }
    hq.oko.prime.forEach(function (h) { termyZ(h.s.join(' '), false); });
    // synonyma naučená z Okouna (ke každému slovu dotazu ≤ 2)
    hq.synonyma = [];
    var textSlova = hq.textSlova != null ? hq.textSlova : hq.text;
    if (textSlova) {
      var videneT = new Set();
      tokeny(textSlova).forEach(function (k) {
        var t = X.slovnik.get(k);
        if (t === undefined || videneT.has(t) || X.df[t] < 2) return;
        videneT.add(t);
        synonyma(X, t, 4).filter(function (x) { return x[1] >= 0.42; }).slice(0, 2).forEach(function (x) {
          if (hq.minus.has(x[0]) || hq.synonyma.indexOf(x[0]) >= 0) return;
          hq.synonyma.push(x[0]); okoT.add(x[0]);
        });
      });
    }
    // dotaz s rozbitými mezerami („jduna ve čeři“) – hledat i opravená slova
    hq.mezery = [];
    if (hq.text) {
      opravyMezer(hq.text).forEach(function (o) {
        hq.mezery.push(o);
        tokeny(o.nove.join(' ')).forEach(function (k) { var t = X.slovnik.get(k); if (t !== undefined && !hq.minus.has(t)) stredne.add(t); });
      });
    }
    // drobné překlepy: dotaz s překlepem → správný tvar; správný dotaz → i překlepy v příspěvcích
    hq.preklepy = [];
    if (textSlova) preklepyDotazu(X, textSlova).forEach(function (o) {
      if (hq.minus.has(o.t)) return;
      if (o.oprava) { stredne.add(o.t); hq.preklepy.push(o); } else okoT.add(o.t);
    });
    hq.oko.pribuzne.slice(0, 6).forEach(function (h) { termyZ(h.h, true); });
    if (!hq.doplneno) hq.doplneno = rozepsane(X);
    hq.doplneno.forEach(function (t) { stredne.add(t); });
    var lehce = new Set(hq.navrhy.filter(function (t) { return !hq.plus.has(t) && !hq.minus.has(t); }));
    okoT.forEach(function (t) { if (!hq.minus.has(t)) lehce.add(t); });
    if (hq.podobne) hq.podobne.terms.forEach(function (t) { lehce.add(t); });
    // pojmy v uvozovkách (celek) a jejich obdoby
    var pojmy = pojmyDotazu(X);
    hq.frazeEkv = pojmy.ekv;
    pojmy.slova.forEach(function (t) { if (!hq.minus.has(t)) stredne.add(t); });
    pojmy.fraze.forEach(function (F) { var z = X.frazeOver && X.frazeOver.get(F.klic); F.over = z && z.N === X.N ? z : null; });
    // výrazy a významy
    var vz = vyrazyDotazu(X, textSlova);
    hq.vyrazy = vz.vyrazy; hq.vyznamy = vz.smysly;
    if (!hq.volba) hq.volba = {};
    var smAno = [], smNe = [];
    vz.smysly.forEach(function (s0) {
      var g = hq.volba[s0.w] != null ? hq.volba[s0.w] : s0.auto;
      s0.zvolen = g;
      if (g === 0 || g === 1) { smAno.push(s0.sm[g].t); smNe.push(s0.sm[1 - g].t); }
    });
    var q = { vyrazy: vz.vyrazy, casti: vz.casti, smyslAno: smAno, smyslNe: smNe, text: textSlova, fraze: pojmy.fraze, plus: hq.plus, minus: hq.minus, lehce: lehce, stredne: stredne, vektory: vektory, klub: aktualniRozsah(), vynech: vynech, nv: neuron ? vektorDotazuNV(X) : null, obr: hq.obr };
    var r = hledej(X, q);
    if (noveNavrhy && r.qv) {
      var krome = new Set(r.terms);
      (hq.vyrazy || []).forEach(function (t) { krome.add(t); });
      hq.plus.forEach(function (t) { krome.add(t); });
      okoT.forEach(function (t) { krome.add(t); });
      stredne.forEach(function (t) { krome.add(t); });
      var kmenyDotazu = {};
      r.terms.forEach(function (t) { kmenyDotazu[X.kmeny[t]] = 1; });
      hq.navrhy = blizkaSlova(X, r.qv, 12, krome).map(function (x) { return x[0]; })
        .filter(function (t) { return !kmenyDotazu[X.kmeny[t]] && !jeUlomek(X, t); }).slice(0, 10);
      lehce = new Set(hq.navrhy.filter(function (t) { return !hq.minus.has(t); }));
      okoT.forEach(function (t) { if (!hq.minus.has(t)) lehce.add(t); });
      if (hq.podobne) hq.podobne.terms.forEach(function (t) { lehce.add(t); });
      q.lehce = lehce;
      r = hledej(X, q);
    }
    hq.terms = r.terms; hq.qv = r.qv; hq.neuron = r.neuron;
    hq.vysledky = r.vysledky;
    hq.proudy = proudy(X, r.vysledky);
    hq.proud = -1; hq.ukazano = 30; hq.obdobi = null;
    hq.jenPodobne = !!r.jenPodobne;
    hq.zadne = r.zadne || (!r.qv && !r.neuron && !r.vysledky.length ? 'slova' : '');
    kresliVse();
  }

  /* ----------------------------- kreslení ------------------------------ */
  function kresliVse() { kresliCipy(); kresliProudy(); kresliVysledky(); }
  function kresliCipy() {
    radekSlov.textContent = '';
    var X = I;
    if (!X) { radekSlov.hidden = true; return; }
    var nic = true;
    // 📖 okounské pojmy v dotazu – co znamenají
    (hq.oko && hq.oko.prime || []).slice(0, 3).forEach(function (h) {
      var a = el('a', 'hbp-oko-vysv');
      a.href = h.t; a.target = '_blank'; a.rel = 'noopener';
      a.title = 'Heslo v Okopædii (pixy.cz/okoun) – otevře se v nové kartě';
      a.append(el('b', null, h.h), document.createTextNode(' ' + h.g));
      radekSlov.appendChild(a); nic = false;
    });
    // pojmy v uvozovkách: hledá se celek a jeho obdoby
    (hq.fraze || []).slice(0, 2).forEach(function (f) {
      var sp = el('span', 'hbp-mezery');
      sp.title = 'Slova v uvozovkách se hledají jako jeden pojem (po sobě, v jakémkoli tvaru), ne jednotlivě';
      var ob = obdobyFraze(f.kmeny).map(function (c) { return c.text; });
      sp.append(el('span', 'hbp-nap__st', 'pojem'), document.createTextNode(' „' + f.text + '“' + (ob.length ? ' = i ' + ob.slice(0, 5).join(', ') : '')));
      radekSlov.appendChild(sp); nic = false;
    });
    // ustálené výrazy: hledá se celek („prodlužovací pes“ je kabel, ne zvíře)
    (hq.vyrazy || []).filter(function (t) { return jeJinyVyraz(X, t); }).slice(0, 2).forEach(function (t) {
      var sp = el('span', 'hbp-mezery');
      sp.title = 'Tahle slova spolu na Okounu tvoří ustálené spojení s vlastním významem – hledá se jako celek';
      sp.append(el('span', 'hbp-nap__st', 'výraz'), document.createTextNode(' „' + povrch(X, t) + '“'));
      radekSlov.appendChild(sp); nic = false;
    });
    // víceznačné slovo: volba významu (klik = jen tento, znovu = oba)
    (hq.vyznamy || []).slice(0, 2).forEach(function (s0) {
      var r0 = el('span', 'hbp-nap hbp-vyznam');
      r0.appendChild(el('span', 'hbp-nap__st', povrch(X, s0.w) + ' v souvislosti'));
      s0.sm.forEach(function (x, g) {
        var on = s0.zvolen === g;
        var b = tlac('hbp-sl', popisSmyslu(X, x), on ? 'Hledat „' + povrch(X, s0.w) + '“ v obou významech' : 'Hledat „' + povrch(X, s0.w) + '“ jen v tomhle významu (' + pocetSlovem(x.n, 'příspěvek', 'příspěvky', 'příspěvků') + ')', function () {
          hq.volba[s0.w] = on ? -2 : g;
          spust(false);
        });
        b.setAttribute('aria-pressed', String(on));
        if (on && s0.auto === g && hq.volba[s0.w] == null) b.title += ' · vybráno podle ostatních slov dotazu';
        r0.appendChild(b);
        if (g === 0) r0.appendChild(el('span', 'hbp-tise', ' · '));
      });
      radekSlov.appendChild(r0); nic = false;
    });
    // dotaz s rozbitými mezerami: jak ho Paměť přečetla
    (hq.mezery || []).slice(0, 2).forEach(function (o) {
      var sp = el('span', 'hbp-mezery');
      sp.title = 'V dotazu jsou mezery na neobvyklých místech – Paměť hledá i takhle';
      sp.append(el('span', 'hbp-nap__st', 'čtu i jako'), document.createTextNode(' ' + o.na.join(' ')));
      radekSlov.appendChild(sp); nic = false;
    });
    if (hq.jenPodobne && hq.vysledky.length) {
      var jp = el('span', 'hbp-mezery');
      jp.title = 'Žádný příspěvek neobsahuje všechna slova dotazu – níž jsou nejpodobnější';
      jp.append(el('span', 'hbp-nap__st', 'nic přesného'), document.createTextNode(' – ukazuju podobné'));
      radekSlov.appendChild(jp); nic = false;
    }
    // dotaz s překlepem: co Paměť hledá místo něj
    (hq.preklepy || []).slice(0, 2).forEach(function (o) {
      var sp = el('span', 'hbp-mezery');
      sp.title = 'Slovo „' + o.z + '“ vypadá jako překlep – Paměť hledá i správný tvar';
      sp.append(el('span', 'hbp-nap__st', 'čtu i jako'), document.createTextNode(' ' + povrch(X, o.t)));
      radekSlov.appendChild(sp); nic = false;
    });
    // hledám i: doplněná a příbuzná slova (klik = důraz)
    var slova = [];
    (hq.doplneno || []).slice(0, 3).forEach(function (t) { slova.push(t); });
    (hq.synonyma || []).forEach(function (t) { if (slova.indexOf(t) < 0) slova.push(t); });
    hq.plus.forEach(function (t) { if (slova.indexOf(t) < 0) slova.push(t); });
    hq.navrhy.forEach(function (t) { if (slova.indexOf(t) < 0 && slova.length < 8) slova.push(t); });
    var pribuzne = (hq.oko && hq.oko.pribuzne || []).slice(0, 3);
    if (slova.length || pribuzne.length) {
      var r = el('span', 'hbp-nap');
      r.appendChild(el('span', 'hbp-nap__st', 'hledám i'));
      slova.forEach(function (t) {
        var w = povrch(X, t), on = hq.plus.has(t);
        var b = tlac('hbp-sl', w, on ? 'Zrušit důraz na „' + w + '“' : 'Dát důraz na „' + w + '“', function () {
          if (hq.plus.has(t)) hq.plus.delete(t); else hq.plus.add(t);
          spust(false);
        });
        b.setAttribute('aria-pressed', String(on));
        r.appendChild(b);
      });
      pribuzne.forEach(function (h) {
        var b = el('span', 'hbp-sl hbp-sl--oko', h.h);
        b.title = 'Okounsky: ' + h.g;
        r.appendChild(b);
      });
      radekSlov.appendChild(r); nic = false;
    }
    if (hq.minus.size) {
      var m = el('span', 'hbp-nap');
      m.appendChild(el('span', 'hbp-nap__st', 'bez'));
      hq.minus.forEach(function (t) { m.appendChild(el('span', 'hbp-sl hbp-sl--bez', povrch(X, t))); });
      radekSlov.appendChild(m); nic = false;
    }
    radekSlov.hidden = nic;
  }
  function kresliProudy() {
    radekProudu.textContent = '';
    radekProudu.hidden = hq.proudy.length < 2 || hq.vysledky.length < 15 || stav.pohled === 'promeny';
    if (radekProudu.hidden) return;
    function tab(text, n, i) {
      var b = el('button', 'hbp-tab'); b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(hq.proud === i));
      b.append(document.createTextNode(text));
      if (n) b.appendChild(el('small', null, String(n)));
      b.title = i < 0 ? 'Všechny nálezy' : 'Jen nálezy z tohoto proudu (podtématu, které Paměť v nálezech sama našla)';
      b.addEventListener('click', function () { hq.proud = i; hq.ukazano = 30; kresliProudy(); kresliVysledky(); vysledkyEl.scrollTop = 0; });
      radekProudu.appendChild(b);
    }
    tab('vše', 0, -1);
    hq.proudy.slice(0, 6).forEach(function (p, i) { tab(p.stitky.slice(0, 2).join(', '), p.n, i); });
  }
  function serazene() {
    var X = I, v = hq.vysledky;
    if (hq.proud >= 0 && hq.proudy[hq.proud]) { var cl = hq.proudy[hq.proud].cleny; v = v.filter(function (x) { return cl.has(x[0]); }); }
    if (hq.jenObr) v = v.filter(function (x) { return X.dO[x[0]]; });
    // stejný text vícekrát (přeposlané, zdvojené) → jednou
    var videne = new Set();
    v = v.filter(function (x) {
      var d = x[0], t = X.dTerm[d], k = X.dLen[d] + ':' + (t.length > 8 ? Array.prototype.slice.call(t, 0, 8) : Array.prototype.slice.call(t)).join(',');
      if (videne.has(k)) return false;
      videne.add(k); return true;
    });
    if (hq.obdobi && stav.pohled !== 'promeny') { var o = hq.obdobi; v = v.filter(function (x) { var r = rokDok(X, x[0]); return r >= o.od && r <= o.po; }); }
    if (stav.razeni !== 'shoda') {
      v = v.slice(0, 150).slice();
      v.sort(function (a, b) { return stav.razeni === 'nove' ? X.dT[b[0]] - X.dT[a[0]] : X.dT[a[0]] - X.dT[b[0]]; });
    }
    return v;
  }
  function kresliSouhrn(n) {
    souhrn.textContent = '';
    if (!hq.vysledky.length && !hq.podobne) { souhrn.hidden = true; return; }
    souhrn.hidden = false;
    var pocet = el('span', 'hbp-pocet', pocetSlovem(n, 'nález', 'nálezy', 'nálezů') + (aktualniRozsah() ? ' v klubu' : ''));
    if (hq.neuron) pocet.title = 'Hledá se podle významu (model porozumění)' + (hq.zHloubky ? ' · ' + hq.zHloubky + ' vyloveno z hluboké paměti' : '');
    souhrn.appendChild(pocet);
    if (hq.podobne) souhrn.appendChild(tlac('hbp-znacka', '≈ ' + hq.podobne.popis + ' ×', 'Zrušit a vrátit se k hledání', function () { pole.value = stav.dotaz || ''; novyDotaz(false); }));
    if (hq.obdobi && stav.pohled !== 'promeny') souhrn.appendChild(tlac('hbp-znacka', popisObdobi(hq.obdobi) + ' ×', 'Zrušit omezení na období', function () { hq.obdobi = null; kresliVysledky(); }));
    if (hq.neg.size) souhrn.appendChild(tlac('hbp-znacka', '−' + hq.neg.size + ' ×', 'Vrátit odsunuté nálezy', function () { hq.neg = new Set(); spust(false); }));
    souhrn.appendChild(el('span', 'hbp-pruzna'));
    var maObr = hq.vysledky.some(function (x) { return I && I.dO[x[0]]; });
    if (maObr || hq.jenObr) {
      var bo = tlac('hbp-prep', '🖼', 'Jen příspěvky s obrázky', function () { hq.jenObr = !hq.jenObr; hq.ukazano = 30; kresliVysledky(); });
      bo.setAttribute('aria-pressed', String(!!hq.jenObr));
      souhrn.appendChild(bo);
    }
    if (hq.vysledky.length >= 6) {
      var bc = tlac('hbp-prep', '⟿ v čase', 'Jak se to proměňovalo po letech', function () {
        stav.pohled = stav.pohled === 'promeny' ? 'seznam' : 'promeny'; hq.obdobi = null; hq.proud = -1;
        ulozOkno(); hq.ukazano = 30; kresliProudy(); kresliVysledky(); vysledkyEl.scrollTop = 0;
      });
      bc.setAttribute('aria-pressed', String(stav.pohled === 'promeny'));
      souhrn.appendChild(bc);
    }
    if (stav.pohled !== 'promeny') souhrn.appendChild(selRazeni);
  }
  var PRIKLADY = ['jak lidi zvládají stárnutí rodičů', 'zase flejm o politice', 'fotky z hor v zimě', 'kdy sázet rajčata', 'nejlepší kafe v Praze'];
  function kresliPrazdno() {
    if (!vysledkyEl) return;
    radekSlov.hidden = true; radekProudu.hidden = true; souhrn.textContent = ''; souhrn.hidden = true;
    vysledkyEl.textContent = '';
    var box = el('div', 'hbp__prazdno');
    var X = I;
    if (!X || !X.N) {
      box.appendChild(el('h3', null, 'Paměť je zatím prázdná'));
      box.appendChild(el('p', null, 'Pamatuje si veřejné kluby, které čteš – jen v tvém prohlížeči. Celou historii klubu do ní dostaneš tlačítkem „Nasát klub“ dole, další veřejné kluby v záložce Atlas.'));
      if (!/^kapybara\./.test(location.hostname) && !nacti('prenos-hotovo', null)) {
        var tipP = el('p', 'hbp-tise', 'Měl(a) jsi paměť na kapybara.okoun.cz? Nepřejde sama – ulož si tam v ⚙ Nastavení zálohu a tady ji nahraj (⚙ → Přenos na jinou adresu).');
        box.appendChild(tipP);
      }
    } else {
      box.appendChild(el('p', 'hbp-uvod', 'Piš, jak ti zobák narostl. Paměť rozumí i tomu, co jsi nenapsal přesně, okounštině a obrázkům.'));
      var pr = el('div', 'hbp-priklady');
      PRIKLADY.forEach(function (t) {
        pr.appendChild(tlac('hbp-sl', t, 'Zkusit', function () { pole.value = t; novyDotaz(false); }));
      });
      box.appendChild(pr);
      box.appendChild(el('p', 'hbp-tise', 'V živé paměti ' + pocetSlovem(X.N, 'příspěvek', 'příspěvky', 'příspěvků') + ' z ' + pocetSlovem(X.kluby.length, 'klubu', 'klubů', 'klubů') + (H.n > X.N ? ', v hluboké ' + cislo(H.n) : '') + '. ≈ u příspěvku najde podobné napříč lety.'));
    }
    vysledkyEl.appendChild(box);
  }
  function kresliVysledky() {
    var X = I;
    if (!X) return;
    var v = serazene();
    kresliSouhrn(v.length);
    vysledkyEl.textContent = '';
    if (stav.pohled === 'promeny' && v.length) { kresliPromeny(v); return; }
    if (!v.length) {
      var p = el('div', 'hbp__prazdno');
      p.appendChild(el('h3', null, hq.zadne === 'klub' ? 'Tento klub v paměti ještě není' : 'Nic nenalezeno'));
      p.appendChild(el('p', null, hq.zadne === 'klub' ? 'Přečti si ho, nebo ho nech nasát tlačítkem dole – pak tu půjde hledat.'
        : hq.zadne === 'slova' ? 'Tahle slova paměť nezná. Zkus to říct jinak, nebo hledej všude.'
          : 'Zkus to říct jinak, nebo hledej všude.'));
      if (aktualniRozsah()) p.appendChild(tlac('hbp-sl', 'Hledat všude', 'Ve všech klubech v paměti', function () { stav.rozsah = 'vse'; ulozOkno(); kresliRozsah(); spust(); }));
      vysledkyEl.appendChild(p);
      return;
    }
    var maxSk = v.reduce(function (m, x) { return Math.max(m, x[1]); }, 0) || 1;
    var ukaz = v.slice(0, hq.ukazano);
    var zvyraznit = new Set(hq.terms);
    hq.plus.forEach(function (t) { zvyraznit.add(t); });
    (hq.doplneno || []).forEach(function (t) { zvyraznit.add(t); });
    if (hq.podobne) hq.podobne.terms.forEach(function (t) { zvyraznit.add(t); });
    var kmenyZv = new Set(); zvyraznit.forEach(function (t) { kmenyZv.add(X.kmeny[t]); });
    if (hq.ukazano === 30 && hq.proud < 0 && !hq.obdobi && !hq.jenObr && v.length >= 10) {
      var sv = souvislosti(X, v);
      if (sv) {
        var det = el('details', 'hbp-souvis');
        var sum = el('summary');
        sum.append(el('span', 'hbp-souvis__st', '↪ souvisí i'), document.createTextNode(' ' + (sv.prima.length ? sv.prima.slice(0, 2).join(', ') + ' → ' : '') + sv.neprima.join(', ')));
        sum.title = 'Nepřímé souvislosti: o čem se mluví vedle toho, co hledáš (oklikou přes přímé nálezy)';
        det.appendChild(sum);
        var maxS = sv.vysledky[0][1] || 1;
        det.addEventListener('toggle', function () {
          if (!det.open || det.getAttribute('data-hotovo')) return;
          det.setAttribute('data-hotovo', '1');
          var kk = sv.vysledky.map(function (x) { var k = el('article', 'hbp-nalez'); det.appendChild(k); return k; });
          dbTexty(sv.vysledky.map(function (x) { return X.ids[x[0]]; })).then(function (texty) {
            sv.vysledky.forEach(function (x, i) { vyplnKartu(kk[i], X, x[0], x[1] / maxS, texty[X.ids[x[0]]], new Set(), new Set()); });
          });
        });
        vysledkyEl.appendChild(det);
      }
    }
    var karty = ukaz.map(function (x) { var k = el('article', 'hbp-nalez'); vysledkyEl.appendChild(k); return k; });
    if (v.length > hq.ukazano) {
      vysledkyEl.appendChild(tlac('hbp-sl hbp__vic', 'další (' + (v.length - hq.ukazano) + ')', 'Ukázat dalších 30', function () { hq.ukazano += 30; kresliVysledky(); }));
    }
    dbTexty(ukaz.map(function (x) { return X.ids[x[0]]; })).then(function (texty) {
      ukaz.forEach(function (x, i) { vyplnKartu(karty[i], X, x[0], x[1] / maxSk, texty[X.ids[x[0]]], zvyraznit, kmenyZv); });
    });
  }
  /* ------------------------- ⟿ proměny v čase ------------------------- */
  /* Nálezy rozdělené do období; u každého typická slova (co přibylo,
     co ustoupilo) a jeden příspěvek – řetěz, ve kterém každý další
     článek je blízko předchozímu (jak se myšlenka proměňovala). Navíc
     „posun významu“ hlavního slova dotazu: s čím se pojilo v kterém
     období (z celé paměti). */
  function obdobi(roky) {
    var od = Math.min.apply(null, roky), po = Math.max.apply(null, roky), rozpeti = po - od + 1;
    var krok = rozpeti <= 8 ? 1 : rozpeti <= 16 ? 2 : rozpeti <= 30 ? 4 : 5;
    var out = [];
    for (var r = od; r <= po; r += krok) out.push({ od: r, po: Math.min(po, r + krok - 1) });
    return out;
  }
  function popisObdobi(o) { return o.od === o.po ? String(o.od) : o.od + '–' + String(o.po).slice(o.od < 2000 === o.po < 2000 ? 2 : 0); }
  function rokDok(X, d) { return X.dT[d] ? new Date(X.dT[d]).getFullYear() : 0; }
  function typickaSlova(X, cleny, vsichni, kolik) {
    var f = new Map(), fv = new Map();
    vsichni.forEach(function (d) { X.dTerm[d].forEach(function (t) { if (X.df[t] >= 2) fv.set(t, (fv.get(t) || 0) + 1); }); });
    cleny.forEach(function (d) { X.dTerm[d].forEach(function (t) { if (X.df[t] >= 2) f.set(t, (f.get(t) || 0) + 1); }); });
    var sk = [], n = cleny.length, nv = vsichni.length;
    f.forEach(function (c, t) {
      if (c < 2 && n > 4) return;
      var uvnitr = c / n, venku = (fv.get(t) - c + 0.5) / Math.max(1, nv - n);
      sk.push([t, uvnitr * Math.log(1 + uvnitr / venku) * Math.sqrt(idf(X, t))]);
    });
    sk.sort(function (a, b) { return b[1] - a[1]; });
    return sk.slice(0, kolik).map(function (x) { return x[0]; });
  }
  function podobnost(X, a, b) {
    var va = vektorNV(X, a), vb = vektorNV(X, b);
    if (!va || !vb) { va = vektorDokumentu(X, a); vb = vektorDokumentu(X, b); }
    if (!va || !vb) return 0;
    var s = 0;
    for (var j = 0; j < va.length; j++) s += va[j] * vb[j];
    return s;
  }
  function kresliPromeny(v) {
    var X = I;
    vysledkyEl.textContent = '';
    var horni = v.slice(0, 250).filter(function (x) { return X.dT[x[0]]; });
    var roky = horni.map(function (x) { return rokDok(X, x[0]); });
    if (horni.length < 6 || Math.max.apply(null, roky) === Math.min.apply(null, roky)) {
      var p = el('div', 'hbp__prazdno');
      p.appendChild(el('h3', null, 'Na proměny v čase je toho málo'));
      p.appendChild(el('p', null, 'Nálezy pocházejí z příliš krátkého období. Nech nasát víc historie klubu (dole „Nasát tento klub“), nebo hledej v Celé paměti.'));
      vysledkyEl.appendChild(p);
      return;
    }
    var obd = obdobi(roky), vsichni = horni.map(function (x) { return x[0]; });
    var maxSk = horni.reduce(function (m, x) { return Math.max(m, x[1]); }, 0) || 1;
    obd.forEach(function (o) {
      o.cleny = horni.filter(function (x) { var r = rokDok(X, x[0]); return r >= o.od && r <= o.po; });
      o.slova = o.cleny.length ? typickaSlova(X, o.cleny.map(function (x) { return x[0]; }), vsichni, 8) : [];
    });
    // řetěz proměn
    var predchozi = null;
    obd.forEach(function (o) {
      if (!o.cleny.length) return;
      var nej = null, nejS = -1;
      o.cleny.slice(0, 40).forEach(function (x) {
        var s = x[1] / maxSk;
        if (predchozi != null) s = 0.55 * s + 0.45 * Math.max(0, podobnost(X, x[0], predchozi));
        if (s > nejS) { nejS = s; nej = x; }
      });
      o.clanek = nej; predchozi = nej[0];
    });
    var box = el('div', 'hbp-promeny');
    box.appendChild(el('p', 'hbp-promeny__uvod', 'Jak se to proměňovalo ' + obd[0].od + '–' + obd[obd.length - 1].po + ': po obdobích, u každého slova, která se k tomu tehdy pojila, a jeden příspěvek. Každý další článek řetězu je blízko tomu předchozímu.'));
    // histogram
    var hist = el('div', 'hbp-promeny__hist');
    var maxN = Math.max.apply(null, obd.map(function (o) { return o.cleny.length; })) || 1;
    obd.forEach(function (o) {
      var sl = el('div', 'hbp-promeny__sl');
      var b = el('i'); b.style.height = Math.max(2, Math.round(34 * o.cleny.length / maxN)) + 'px';
      sl.title = popisObdobi(o) + ': ' + pocetSlovem(o.cleny.length, 'nález', 'nálezy', 'nálezů');
      sl.append(b, el('small', null, popisObdobi(o)));
      hist.appendChild(sl);
    });
    box.appendChild(hist);
    // posun významu hlavního slova
    var hlavni = hq.terms.filter(function (t) { return X.df[t] >= 5; }).sort(function (a, b) { return idf(X, b) - idf(X, a); })[0];
    if (hlavni != null) box.appendChild(posunSlova(X, hlavni, obd));
    var zvyraznit = new Set(hq.terms), kmenyZv = new Set();
    hq.plus.forEach(function (t) { zvyraznit.add(t); });
    zvyraznit.forEach(function (t) { kmenyZv.add(X.kmeny[t]); });
    var karty = [], dokumenty = [];
    var predSlova = null;
    obd.forEach(function (o) {
      if (!o.cleny.length) return;
      var sekce = el('section', 'hbp-obdobi');
      var h = el('div', 'hbp-obdobi__hlava');
      h.append(el('b', null, popisObdobi(o)), el('small', null, pocetSlovem(o.cleny.length, 'nález', 'nálezy', 'nálezů')));
      sekce.appendChild(h);
      var slova = el('div', 'hbp-obdobi__slova');
      var nova = predSlova ? o.slova.filter(function (t) { return predSlova.indexOf(t) < 0; }) : [];
      var odesla = predSlova ? predSlova.slice(0, 5).filter(function (t) { return o.slova.indexOf(t) < 0; }) : [];
      o.slova.slice(0, 6).forEach(function (t) { slova.appendChild(el('span', 'hbp-ss' + (nova.indexOf(t) >= 0 ? ' hbp-ss--nove' : ''), povrch(X, t))); });
      if (odesla.length) slova.appendChild(el('span', 'hbp-ss hbp-ss--odeslo', 'ustoupilo: ' + odesla.slice(0, 3).map(function (t) { return povrch(X, t); }).join(', ')));
      sekce.appendChild(slova);
      predSlova = o.slova;
      if (o.clanek) {
        var k = el('article', 'hbp-nalez hbp-nalez--retez');
        sekce.appendChild(k);
        karty.push([k, o.clanek]); dokumenty.push(X.ids[o.clanek[0]]);
      }
      var vic = tlac('hbp__tl', 'Všech ' + o.cleny.length + ' z období', 'Ukázat všechny nálezy z tohoto období jako seznam', function () {
        hq.obdobi = o; stav.pohled = 'seznam'; ulozOkno(); kresliVysledky();
      });
      if (o.cleny.length > 1) sekce.appendChild(vic);
      box.appendChild(sekce);
    });
    vysledkyEl.appendChild(box);
    dbTexty(dokumenty).then(function (texty) {
      karty.forEach(function (kx) { vyplnKartu(kx[0], X, kx[1][0], kx[1][1] / maxSk, texty[X.ids[kx[1][0]]], zvyraznit, kmenyZv); });
    });
  }
  /* s čím se slovo pojilo v kterém období (celá paměť, souvýskyt v příspěvku) */
  function posunSlova(X, t, obd) {
    var box = el('div', 'hbp-posun');
    box.appendChild(el('b', null, 'Posun významu slova „' + povrch(X, t) + '“'));
    var dd = X.pD[t], tab = el('div', 'hbp-posun__radky'), nejake = false;
    var celkem = new Map(), nCelkem = 0;
    for (var k = 0; k < dd.length; k++) { nCelkem++; X.dTerm[dd[k]].forEach(function (u) { if (u !== t) celkem.set(u, (celkem.get(u) || 0) + 1); }); }
    obd.forEach(function (o) {
      var f = new Map(), n = 0;
      for (var i = 0; i < dd.length; i++) {
        var d = dd[i], r = rokDok(X, d);
        if (r < o.od || r > o.po) continue;
        n++;
        X.dTerm[d].forEach(function (u) { if (u !== t && X.df[u] >= 3) f.set(u, (f.get(u) || 0) + 1); });
      }
      if (n < 3) return;
      var sk = [];
      // co je pro období typické oproti celé historii slova
      f.forEach(function (c, u) { if (c >= 2) { var sp = c / n, sv = celkem.get(u) / nCelkem; sk.push([u, sp * Math.log(1 + sp / sv) * Math.sqrt(idf(X, u))]); } });
      sk.sort(function (a, b) { return b[1] - a[1]; });
      if (!sk.length) return;
      nejake = true;
      var r2 = el('div', 'hbp-posun__radek');
      r2.append(el('small', null, popisObdobi(o)), el('span', null, sk.slice(0, 6).map(function (x) { return povrch(X, x[0]); }).join(' · ')));
      tab.appendChild(r2);
    });
    if (!nejake) return el('span');
    box.appendChild(tab);
    return box;
  }
  function dbTexty(ids) {
    return tx('p', 'readonly', function (t) {
      var out = {};
      if (!t) { ids.forEach(function (id) { out[id] = dbNahradni.p[id]; }); return out; }
      var s = t.objectStore('p');
      ids.forEach(function (id) { s.get(id).onsuccess = function (e) { out[id] = e.target.result; }; });
      return out;
    }).catch(function () { return {}; });
  }
  function odkaz(slug, id) { return '/boards/' + encodeURIComponent(slug) + '/c/' + encodeURIComponent(id) + '#p' + encodeURIComponent(id); }
  function vyplnKartu(k, X, d, sk, p, zvyraznit, kmenyZv) {
    var slug = X.kluby[X.dK[d]], id = X.ids[d];
    // obrázek (náhled)
    if (nast.nahledy && p && p.o && p.o.length) {
      var na = el('a', 'hbp-nalez__obr'); na.href = odkaz(slug, id);
      var img = el('img'); img.loading = 'lazy'; img.decoding = 'async'; img.alt = '';
      img.src = p.o[0];
      img.addEventListener('error', function () { na.remove(); k.classList.remove('hbp-nalez--sobr'); });
      na.title = 'obrázek' + (p.ot ? ': ' + p.ot : '') + (p.o.length > 1 ? ' (+' + (p.o.length - 1) + ')' : '');
      na.appendChild(img);
      k.appendChild(na);
      k.classList.add('hbp-nalez--sobr');
    }
    var telo = el('div', 'hbp-nalez__telo');
    var hlava = el('div', 'hbp-nalez__hlava');
    var a = el('a', null, nazvyKlubu[slug] || slug); a.href = odkaz(slug, id); a.title = 'Otevřít příspěvek v klubu';
    hlava.appendChild(a);
    if (X.dT[d]) hlava.appendChild(el('time', null, datum(new Date(X.dT[d]).toISOString())));
    if (nast.jmena && X.dA[d]) hlava.appendChild(el('span', null, X.dA[d]));
    var body = Math.max(1, Math.min(4, Math.round(sk * 4)));
    var sh = el('span', 'hbp-shoda'); sh.setAttribute('data-n', String(body));
    for (var i = 0; i < 4; i++) sh.appendChild(el('i'));
    var duvod = proc(X, d, hq.qv, zvyraznit).map(function (t) { return povrch(X, t); });
    sh.title = 'Blízkost ' + body + '/4' + (duvod.length ? ' · blízko: ' + duvod.join(', ') : '');
    hlava.appendChild(sh);
    var text = el('p', 'hbp-nalez__text');
    var tx = p ? (p.x || '') : '';
    if (!tx && p && p.o) tx = '🖼 obrázek';
    uryvek(text, tx, kmenyZv);
    if (p && p.oh && p.o && tx.length < 80) text.appendChild(el('span', 'hbp-ohlas', ' ↳ ' + p.oh.slice(0, 140)));
    var dole = el('div', 'hbp-nalez__dole');
    var bPod = tlac('', '≈ podobné', 'Najít podobné tomuto', function () {
      hq = { text: '', plus: new Set(), minus: new Set(), navrhy: [], pos: [], neg: new Set(), zdroj: d, proud: -1,
        podobne: { v: vektorDokumentu(X, d), nv: vektorNV(X, d), terms: Array.from(X.dTerm[d]).filter(function (t) { return X.df[t] >= 2; }).sort(function (x, y) { return idf(X, y) - idf(X, x); }).slice(0, 6), popis: 'podobné nálezu' },
        vysledky: [], proudy: [], ukazano: 30, terms: [], qv: null };
      spust(true);
      vysledkyEl.scrollTop = 0;
    });
    var bMinus = tlac('', 'méně takových', 'Odsunout tento a podobné nálezy', function () { hq.neg.add(d); spust(false); });
    var otevrit = el('a', null, 'otevřít ↗'); otevrit.href = odkaz(slug, id); otevrit.title = 'Otevřít v Okounovi (Ctrl+klik = nová karta)';
    dole.append(bPod, bMinus, otevrit);
    telo.append(hlava, text, dole);
    k.appendChild(telo);
  }
  /* úryvek s nejhustším výskytem hledaných slov; <mark> přes kmeny,
     okounské pojmy podtržené s vysvětlivkou z Okopædie */
  function uryvek(cil, text, kmenyZv) {
    text = String(text || '');
    var slova = [], m, s = text.toLowerCase();
    RE_SLOVO.lastIndex = 0;
    while ((m = RE_SLOVO.exec(s))) {
      var k = kmen(m[0]);
      slova.push({ od: m.index, do: m.index + m[0].length, hit: !!(k && kmenyZv.has(k)) });
    }
    var DELKA = 300, nejOd = 0;
    if (text.length > DELKA && slova.length) {
      var nej = -1, j = 0, pocet = 0;
      for (var i = 0; i < slova.length; i++) {
        if (slova[i].hit) pocet++;
        while (slova[j].od < slova[i].do - DELKA) { if (slova[j].hit) pocet--; j++; }
        if (pocet > nej) { nej = pocet; nejOd = slova[j].od; }
      }
      nejOd = Math.max(0, Math.min(nejOd - 40, text.length - DELKA));
      var mezera = text.lastIndexOf(' ', nejOd);
      if (mezera > nejOd - 30 && mezera >= 0) nejOd = mezera + 1;
    }
    var nejDo = Math.min(text.length, nejOd + DELKA);
    var useky = okounstina(text).filter(function (o) { return o.od >= nejOd && o.do <= nejDo; }).map(function (o) { return { od: o.od, do: o.do, h: o.h }; });
    slova.forEach(function (w) {
      if (!w.hit || w.od < nejOd || w.do > nejDo) return;
      if (useky.some(function (u) { return w.od < u.do && u.od < w.do; })) return;
      useky.push({ od: w.od, do: w.do });
    });
    useky.sort(function (a, b) { return a.od - b.od; });
    if (nejOd > 0) cil.appendChild(document.createTextNode('…'));
    var pos = nejOd;
    useky.forEach(function (u) {
      if (u.od < pos) return;
      if (u.od > pos) cil.appendChild(document.createTextNode(text.slice(pos, u.od)));
      var w = text.slice(u.od, u.do), x;
      if (u.h) { x = el('abbr', 'hbp-oko', w); x.title = u.h.h + ': ' + u.h.g + ' (Okopædie)'; }
      else x = el('mark', null, w);
      cil.appendChild(x);
      pos = u.do;
    });
    if (pos < nejDo) cil.appendChild(document.createTextNode(text.slice(pos, nejDo)));
    if (nejDo < text.length) cil.appendChild(document.createTextNode('…'));
  }

  /* ======================================================================
     POHLEDY: Memy · Slovník · Atlas
     ====================================================================== */
  function prepniRezim(r) {
    stav.rezim = r; ulozOkno();
    $$('.hbp-rez', okno).forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-r') === r)); });
    $('.hbp__hledani', okno).hidden = r !== 'hledat' || !nastPanel.hidden;
    vysledkyEl.scrollTop = 0;
    if (r === 'hledat') { if (hq.vysledky.length || hq.podobne) kresliVse(); else if ((pole.value || '').trim()) novyDotaz(false); else kresliPrazdno(); }
    else if (r === 'memy') kresliMemy();
    else if (r === 'slovnik') kresliSlovnik(stav.slovo || '');
    else kresliAtlas();
  }
  function hledejText(t) {
    pole.value = t; prepniRezim('hledat'); novyDotaz(false);
  }
  function sparkline(roky, od, po) {
    var w = Math.max(1, po - od + 1), max = 0, y;
    for (y = od; y <= po; y++) max = Math.max(max, roky[y] || 0);
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 ' + (w * 4) + ' 16'); svg.setAttribute('class', 'hbp-spark'); svg.setAttribute('aria-hidden', 'true');
    for (y = od; y <= po; y++) {
      var v = roky[y] || 0, h = v ? Math.max(1.5, 15 * Math.sqrt(v / (max || 1))) : 0.6;
      var r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      r.setAttribute('x', String((y - od) * 4)); r.setAttribute('y', String(16 - h)); r.setAttribute('width', '3'); r.setAttribute('height', String(h));
      if (!v) r.setAttribute('class', 'nic');
      svg.appendChild(r);
    }
    return svg;
  }
  /* ---- 🌀 Memy ---- */
  function kresliMemy() {
    vysledkyEl.textContent = '';
    var box = el('div', 'hbp-pohled');
    box.appendChild(el('p', 'hbp-uvod', 'Hlášky a obraty, které na Okounu žijí vlastním životem: vznikly tu, putují mezi kluby, vracejí se po letech a obměňují se. Ne běžné fráze ani odkazy. Jen co použili aspoň tři lidé v aspoň třech klubech; bez jmen.'));
    var prep = el('p', 'hbp-tise hbp-memy__prepocet');
    if (!nacti('memy3', false)) { prep.textContent = 'Přepočítávám memy z paměti…'; memyPrepocitej(); }
    box.appendChild(prep);
    var seznam = el('div', 'hbp-memy'); seznam.appendChild(el('p', 'hbp-tise', 'Počítám…'));
    box.appendChild(seznam);
    vysledkyEl.appendChild(box);
    (I && I.hotovo ? Promise.resolve(I) : pripravIndex()).then(function (X) { return memyNejlepsi(X); }).then(function (m) {
      seznam.textContent = '';
      if (!m.length) { seznam.appendChild(el('p', 'hbp-tise', 'Zatím žádné. Memy se ukážou, až bude v paměti víc klubů a let – třeba s pomalým pročítáním v záložce Atlas.')); return; }
      var od = 9999, po = 0;
      m.forEach(function (x) { Object.keys(x.r.y).forEach(function (y) { y = +y; if (y < od) od = y; if (y > po) po = y; }); });
      m.slice(0, 80).forEach(function (x) {
        var r = x.r, radek = el('button', 'hbp-mem'); radek.type = 'button';
        radek.title = 'Hledat „' + r.f + '“ a ukázat, kde všude se objevil';
        var hl = el('span', 'hbp-mem__f', '„' + r.f + '“');
        var oko = okoHesla(r.f)[0];
        if (oko) hl.title = oko.h + ': ' + oko.g + ' (Okopædie)';
        var znaky = [];
        if (oko) znaky.push('📖 okounština');
        if (x.navraty) znaky.push('↺ ' + (x.navraty === 1 ? 'vrátil se po letech' : 'vrátil se ' + x.navraty + '×'));
        if (x.obmeny) znaky.push('✎ ' + pocetSlovem(x.obmeny, 'obměna', 'obměny', 'obměn'));
        if (x.pointa >= 0.6) znaky.push('❝ hláška');
        var info = el('small', null, cislo(r.n) + '× · ' + pocetSlovem(x.kl.length, 'klub', 'kluby', 'klubů') + (r.kl.length >= 24 ? '+' : '') + ' · ' + new Date(r.od).getFullYear() + (x.rozpeti > 1 ? '–' + new Date(r.do).getFullYear() : '') + (znaky.length ? ' · ' + znaky.join(' · ') : ''));
        radek.append(hl, sparkline(r.y, od, po), info);
        radek.addEventListener('click', function () {
          // příklady z různých klubů nejdřív do živé paměti, pak hledání
          var X = I;
          dbTexty(r.pr.map(function (p) { return p[0]; })).then(function (texty) {
            var nove = Object.keys(texty).map(function (k) { return texty[k]; }).filter(Boolean);
            if (X) pridejDoIndexu(nove);
            hledejText('"' + r.f + '"');
          });
        });
        seznam.appendChild(radek);
      });
    });
  }
  /* ---- 📚 Slovník ---- */
  function kresliSlovnik(slovo) {
    stav.slovo = slovo; ulozOkno();
    vysledkyEl.textContent = '';
    var box = el('div', 'hbp-pohled');
    var r1 = el('div', 'hbp__pole-obal');
    r1.appendChild(el('span', 'hbp__lupa', '⌕'));
    var p = el('input', 'hbp__pole'); p.type = 'search'; p.placeholder = 'Slovo – co znamená, s čím se pojí, odkdy se tu říká…'; p.value = slovo;
    p.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); kresliSlovnik(p.value.trim()); } });
    r1.appendChild(p);
    box.appendChild(r1);
    var obsah = el('div', 'hbp-slovnik');
    box.appendChild(obsah);
    vysledkyEl.appendChild(box);
    setTimeout(function () { p.focus(); }, 20);
    (I && I.hotovo ? Promise.resolve(I) : pripravIndex()).then(function (X) {
      if (!X || !X.N) { obsah.appendChild(el('p', 'hbp-tise', 'Paměť je prázdná.')); return; }
      return slovnikModeluNacti().then(function () { slovo ? kartaSlova(X, slovo, obsah) : slovaPrisla(X, obsah); });
    });
  }
  function chipSlova(X, t, sk) {
    var b = tlac('hbp-sl', povrch(X, t), 'Ukázat slovo „' + povrch(X, t) + '“', function () { kresliSlovnik(povrch(X, t)); });
    if (sk != null) b.style.opacity = String(0.55 + Math.min(0.45, sk * 0.5));
    return b;
  }
  function kartaSlova(X, slovo, cil) {
    var tks = tokeny(slovo), k = tks[0], t = k ? X.slovnik.get(k) : undefined;
    if (tks.length >= 2 && X.slovnik.get(tks[0] + ' ' + tks[1]) !== undefined) t = X.slovnik.get(tks[0] + ' ' + tks[1]);   // ustálený výraz
    var hesla = okoHesla(slovo);
    hesla.slice(0, 2).forEach(function (h) {
      var a = el('a', 'hbp-oko-vysv'); a.href = h.t; a.target = '_blank'; a.rel = 'noopener';
      a.append(el('b', null, h.h), document.createTextNode(' ' + h.g));
      cil.appendChild(a);
    });
    if (t === undefined) { cil.appendChild(el('p', 'hbp-tise', 'Tohle slovo v paměti není.')); return; }
    cil.appendChild(el('h3', 'hbp-slovo-h', povrch(X, t)));
    // v čase
    var roky = {}, vsech = {}, kluby = new Map(), prvni = null;
    for (var d = 0; d < X.N; d++) { var y = rokDok(X, d); if (y) vsech[y] = (vsech[y] || 0) + 1; }
    X.pD[t].forEach(function (d2) {
      var y2 = rokDok(X, d2); if (y2) roky[y2] = (roky[y2] || 0) + 1;
      kluby.set(X.dK[d2], (kluby.get(X.dK[d2]) || 0) + 1);
      if (X.dT[d2] && (prvni == null || X.dT[d2] < X.dT[prvni])) prvni = d2;
    });
    var podil = {}, ys = Object.keys(vsech).map(Number);
    ys.forEach(function (y3) { podil[y3] = (roky[y3] || 0) / vsech[y3]; });
    var r = el('div', 'hbp-slovo-cas');
    if (ys.length) r.append(sparkline(podil, Math.min.apply(null, ys), Math.max.apply(null, ys)), el('small', null, Math.min.apply(null, ys) + ' – ' + Math.max.apply(null, ys) + ' · ' + pocetSlovem(X.df[t], 'příspěvek', 'příspěvky', 'příspěvků')));
    cil.appendChild(r);
    if (prvni != null) {
      var a2 = el('a', 'hbp-prvni', 'poprvé v paměti: ' + datum(new Date(X.dT[prvni]).toISOString()) + ' · ' + (nazvyKlubu[X.kluby[X.dK[prvni]]] || X.kluby[X.dK[prvni]]));
      a2.href = odkaz(X.kluby[X.dK[prvni]], X.ids[prvni]);
      cil.appendChild(a2);
    }
    var vi = X.vyrInfo && X.vyrInfo.get(t);
    if (vi && vi.jiny) cil.appendChild(el('p', 'hbp-tise', 'Ustálené spojení: „' + povrch(X, vi.x) + '“ a „' + povrch(X, vi.y) + '“ tu spolu chodí mnohem častěji, než by odpovídalo náhodě, a znamenají dohromady něco vlastního.'));
    kartaVyznamu(X, t, cil, vsech, ys);
    var vyr = X.vyrSlova && X.vyrSlova.get(t);
    vyr = (vyr || []).filter(function (v) { return jeJinyVyraz(X, v); });
    if (vyr.length) {
      cil.appendChild(el('h4', null, 'Ustálená spojení'));
      var cv = el('div', 'hbp-chipy');
      vyr.slice().sort(function (a, b) { return X.df[b] - X.df[a]; }).slice(0, 12).forEach(function (v) { cv.appendChild(chipSlova(X, v)); });
      cil.appendChild(cv);
    }
    var syn = synonyma(X, t, 14);
    if (syn.length) {
      cil.appendChild(el('h4', null, 'Říká se tomu i · pojí se s'));
      var c = el('div', 'hbp-chipy'); syn.forEach(function (x) { c.appendChild(chipSlova(X, x[0], x[1])); }); cil.appendChild(c);
    }
    var omez = omezene(), top = Array.from(kluby.entries()).filter(function (x) { return !omez[X.kluby[x[0]]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 6);
    if (top.length) {
      cil.appendChild(el('h4', null, 'Kde se to říká nejvíc'));
      var ul = el('div', 'hbp-chipy');
      top.forEach(function (x) { var a = el('a', 'hbp-sl', (nazvyKlubu[X.kluby[x[0]]] || X.kluby[x[0]]) + ' ' + x[1]); a.href = '/boards/' + encodeURIComponent(X.kluby[x[0]]); ul.appendChild(a); });
      cil.appendChild(ul);
    }
    var b = tlac('hbp-sl hbp-sl--ram', '⌕ Hledat „' + povrch(X, t) + '“', 'Hledat v paměti', function () { hledejText(povrch(X, t)); });
    cil.appendChild(b);
  }
  /* významy slova: každý se svými slovy, během let a kluby */
  function kartaVyznamu(X, t, cil, vsech, ys) {
    var sm = X.smysly && X.smysly.get(t);
    if (!sm) return;
    cil.appendChild(el('h4', null, 'Významy na Okounu'));
    cil.appendChild(el('p', 'hbp-tise', 'Paměť si všimla, že se tohle slovo tu říká ve dvou různých souvislostech. Pojmenovává je slovy, která je od sebe nejvíc odlišují.'));
    var omez = omezene(), od = ys.length ? Math.min.apply(null, ys) : 0, po = ys.length ? Math.max.apply(null, ys) : 0;
    sm.forEach(function (x) {
      var row = el('div', 'hbp-vyznam-radek'), roky = {}, kl = new Map();
      X.pD[x.t].forEach(function (d) { var y = rokDok(X, d); if (y) roky[y] = (roky[y] || 0) + 1; kl.set(X.dK[d], (kl.get(X.dK[d]) || 0) + 1); });
      var podil = {}; ys.forEach(function (y) { podil[y] = (roky[y] || 0) / vsech[y]; });
      var hl = el('div', 'hbp-slovo-cas');
      hl.appendChild(tlac('hbp-sl hbp-sl--ram', popisSmyslu(X, x), 'Hledat „' + povrch(X, t) + '“ v tomhle významu', function () {
        if (hq) { hq.volba = hq.volba || {}; hq.volba[t] = sm.indexOf(x); }   // nový dotaz si volbu převezme
        hledejText(povrch(X, t));
      }));
      if (ys.length) hl.appendChild(sparkline(podil, od, po));
      hl.appendChild(el('small', null, pocetSlovem(x.n, 'příspěvek', 'příspěvky', 'příspěvků')));
      row.appendChild(hl);
      var top = Array.from(kl.entries()).filter(function (z) { return !omez[X.kluby[z[0]]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 4);
      if (top.length) row.appendChild(el('small', 'hbp-tise', 'hlavně v: ' + top.map(function (z) { return nazvyKlubu[X.kluby[z[0]]] || X.kluby[z[0]]; }).join(', ')));
      cil.appendChild(row);
    });
  }
  function slovaPrisla(X, cil) {
    // ustálená spojení a víceznačná slova – co Paměť pochopila navíc
    if (X.vyrInfo && X.vyrInfo.size && Array.from(X.vyrInfo.values()).some(function (v) { return v.jiny; })) {
      cil.appendChild(el('h4', null, 'Ustálená spojení Okouna'));
      cil.appendChild(el('p', 'hbp-tise', 'Dvojice slov, které tu dohromady znamenají něco jiného než každé zvlášť (psali je aspoň tři lidé).'));
      var cv = el('div', 'hbp-chipy'), vs = [];
      X.vyrInfo.forEach(function (v, tt) { if (v.jiny && !jeBezne(povrch(X, tt))) vs.push([tt, v.n * v.npmi]); });
      vs.sort(function (a, b) { return b[1] - a[1]; }).slice(0, 30).forEach(function (x) { cv.appendChild(chipSlova(X, x[0])); });
      cil.appendChild(cv);
    }
    if (X.smysly && X.smysly.size) {
      cil.appendChild(el('h4', null, 'Slova s více významy'));
      var sv = [];
      X.smysly.forEach(function (sm, w) { sv.push([w, Math.min(sm[0].n, sm[1].n)]); });
      sv.sort(function (a, b) { return b[1] - a[1]; }).slice(0, 15).forEach(function (x) {
        var sm = X.smysly.get(x[0]), row = el('div', 'hbp-rok');
        row.appendChild(chipSlova(X, x[0]));
        row.appendChild(el('small', 'hbp-tise', popisSmyslu(X, sm[0]) + '  ×  ' + popisSmyslu(X, sm[1])));
        cil.appendChild(row);
      });
    }

    cil.appendChild(el('h4', null, 'Slova, která na Okoun přišla'));
    cil.appendChild(el('p', 'hbp-tise', 'Rok, kdy se slovo v paměti objevilo poprvé a pak se rozšířilo aspoň do tří klubů.'));
    var roky = slovaKteraPrisla(X);
    if (!roky.length) { cil.appendChild(el('p', 'hbp-tise', 'Na to je v paměti zatím málo let.')); return; }
    roky.slice(0, 14).forEach(function (r) {
      var row = el('div', 'hbp-rok');
      row.appendChild(el('b', null, String(r.rok)));
      var c = el('div', 'hbp-chipy'); r.slova.forEach(function (x) { c.appendChild(chipSlova(X, x[0])); });
      row.appendChild(c);
      cil.appendChild(row);
    });
  }
  /* ---- 🗺 Atlas ---- */
  /* Atlas: kostra (přepínač, výběr místa, příbuzné kluby) se staví jednou;
     během pročítání se přepisují jen čísla a stavové řádky, takže otevřený
     výběr ani zaškrtávátko neproblikávají. */
  function kresliAtlas(jenStav) {
    var box = $('.hbp-atlas', vysledkyEl);
    if (!box || !jenStav || !box._atlas) {
      vysledkyEl.textContent = '';
      box = el('div', 'hbp-pohled hbp-atlas');
      vysledkyEl.appendChild(box);
      var A = box._atlas = {};
      box.appendChild(el('p', 'hbp-uvod', 'Tvoje paměť čtenáře: co z veřejných klubů už máš přečteno. Jen u tebe v prohlížeči, nic se nikam neposílá ani nesdílí.'));
      A.stats = el('div', 'hbp-statistiky'); box.appendChild(A.stats);
      var sb = el('div', 'hbp-sber'); box.appendChild(sb);
      var l = el('label', 'hbp-prepinac');
      A.c = el('input'); A.c.type = 'checkbox'; A.c.checked = !!nast.sber;
      A.c.addEventListener('change', function () { nast.sber = A.c.checked; ulozNast(); if (nast.sber) spustSber(); else sber.stop = true; kresliAtlas(true); });
      l.append(A.c, document.createTextNode(' 🌍 Pomalu pročítat veřejné kluby'));
      sb.appendChild(l);
      A.stav = el('p', 'hbp-tise'); sb.appendChild(A.stav);
      A.chyba = el('p', 'hbp-tise hbp__chyba'); sb.appendChild(A.chyba);
      var lim = el('label', 'hbp-tise');
      A.sel = el('select');
      [1, 2, 5, 10, 20].forEach(function (g) { var o = el('option', null, g + ' GB'); o.value = g; A.sel.appendChild(o); });
      A.sel.value = String(nast.limitGB || 2);
      A.sel.addEventListener('change', function () { nast.limitGB = +A.sel.value; ulozNast(); kresliAtlas(true); });
      lim.append(document.createTextNode('Kolik místa smí Paměť zabrat: '), A.sel);
      sb.appendChild(lim);
      A.tip = el('p', 'hbp-tise', 'Tip: zapni 🧠 porozumění (dole) – bez něj se ve sebraném hledá jen v posledních ' + cislo(ZIVA_MAX) + ' příspěvcích.');
      sb.appendChild(A.tip);
      A.pribuzne = el('div'); box.appendChild(A.pribuzne);
      var sl = slugKlubu();
      if (sl && I && I.klubIdx.has(sl)) {
        var pk = pribuzneKluby(I, sl, 8);
        if (pk.length) {
          A.pribuzne.appendChild(el('h4', null, 'Kluby příbuzné tomuhle'));
          var ch = el('div', 'hbp-chipy');
          pk.forEach(function (x) { var a2 = el('a', 'hbp-sl', nazvyKlubu[x[0]] || x[0]); a2.href = '/boards/' + encodeURIComponent(x[0]); ch.appendChild(a2); });
          A.pribuzne.appendChild(ch);
        }
      }
    }
    var A2 = box._atlas;
    // stav pročítání (synchronně, jen texty)
    if (A2.c !== document.activeElement && A2.c.checked !== !!nast.sber) A2.c.checked = !!nast.sber;
    var stavT = sber.bezi && sber.odpociva > Date.now() ? odpocinekText()
      : sber.bezi ? (sber.faze === 'sit' ? 'Řídká síť: ' : sber.faze === 'hloubka' ? 'Zahušťuji: ' : '') + sber.popis + (sber.zbyva ? ' · zbývá ' + cislo(sber.zbyva) + ' klubů' : '') + ' · +' + cislo(sber.novych) + ' příspěvků'
      : nast.sber ? (sber.popis || 'čeká') : 'Vypnuto. Čte v klidném tempu jako člověk: nejdřív pár stránek z každého klubu napříč lety, pak kluby postupně celé. Jedna stránka za ' + Math.round(MIN_PRODLEVA) + '–' + Math.round(MIN_PRODLEVA * 1.66) + ' s, nejvýš ' + cislo(STRAN_ZA_DEN) + ' stránek denně, jen v jedné kartě. Když Okoun víc hlídá provoz (ověření Cloudflare), pročítání samo odpočívá.';
    if (A2.stav.textContent !== stavT) A2.stav.textContent = stavT;
    var ch2 = sber.chyba || '';
    if (A2.chyba.textContent !== ch2) A2.chyba.textContent = ch2;
    A2.chyba.hidden = !ch2;
    A2.tip.hidden = !(nast.sber && !nast.model);
    // čísla (asynchronně; jen jedno čtení najednou)
    if (A2.cte) return;
    A2.cte = true;
    Promise.all([dbKluby(), dbPocet(), mistoNaDisku(), hlubokaNacti()]).then(function (v) {
      A2.cte = false;
      var kl = v[0], n = v[1], m = v[2], omez = omezene();
      kl = kl.filter(function (k) { return !omez[k.slug]; });
      var atl = kl.filter(function (k) { return k.atlas; }), sit = atl.filter(function (k) { return k.vz === 1; }), cele = kl.filter(function (k) { return k.hotovo; });
      var naOkounu = atl.reduce(function (a, k) { return a + (k.n_ok || 0); }, 0);
      var radky = [
        [cislo(n), 'příspěvků v paměti' + (naOkounu ? ' (Okoun jich má asi ' + cislo(naOkounu) + ', tj. ' + (Math.round(1000 * n / naOkounu) / 10).toString().replace('.', ',') + ' %)' : '')],
        [cislo(H.n), 'z nich má otisk významu (hluboká paměť)'],
        [atl.length ? cislo(sit.length) + ' / ' + cislo(atl.length) : cislo(kl.length), atl.length ? 'klubů v řídké síti (Atlas)' : 'klubů v paměti'],
        [cislo(cele.length), 'klubů celých až do začátku']
      ];
      if (m) {
        var na = n ? m.pamet / n : 0, z = m.z || {};
        var cast = [['p', 'texty'], ['v', 'otisky'], ['m', 'memy a slovník'], ['b', 'hluboká paměť']].filter(function (x) { return z[x[0]] >= 1e6; })
          .map(function (x) { return x[1] + ' ' + gb(z[x[0]]); }).join(', ');
        radky.push(['≈ ' + gb(m.pamet || 0), 'zabírá Paměť' + (cast ? ' (' + cast + ')' : '') + ' · limit ' + (nast.limitGB || 2) + ' GB' +
          (na ? ' · asi ' + (na >= 1000 ? (Math.round(na / 100) / 10).toString().replace('.', ',') + ' kB' : Math.round(na) + ' B') + ' na příspěvek' : '') +
          (m.usage ? '. Celý web Okouna v tomto prohlížeči: ' + gb(m.usage) + (m.quota ? ' z dostupných ' + gb(m.quota) : '') : '')]);
      }
      radky.forEach(function (r, i) {
        var d = A2.stats.children[i];
        if (!d) { d = el('div', 'hbp-stat'); d.append(el('b'), el('span')); A2.stats.appendChild(d); }
        if (d.firstChild.textContent !== r[0]) d.firstChild.textContent = r[0];
        if (d.lastChild.textContent !== r[1]) d.lastChild.textContent = r[1];
      });
      while (A2.stats.children.length > radky.length) A2.stats.removeChild(A2.stats.lastChild);
    }, function () { A2.cte = false; });
  }

  /* --------------------------- pata a nastavení ------------------------ */
  var pocetVPameti = null;
  function prekresliPaticku() {
    if (!pataEl || okno.hidden) return;
    var nove = el('div');      // postavit stranou a vyměnit jen při změně (tlačítka neproblikávají)
    var slug = slugKlubu();
    var info = el('span');
    if (sber.bezi && sber.odpociva > Date.now()) info.textContent = '🌍 ' + odpocinekText();
    else if (sber.bezi) info.textContent = '🌍 ' + (sber.faze === 'sit' ? 'Řídká síť: ' : sber.faze === 'hloubka' ? 'Zahušťuji: ' : '') + (sber.faze === 'hloubka' && nas.bezi ? (nazvyKlubu[nas.slug] || nas.slug) + ' ' + nas.popis : sber.popis) + ' · +' + cislo(sber.novych + (nas.bezi && nas.sber ? nas.novych || 0 : 0));
    else if (nas.bezi) info.textContent = '⬇ Nasávám ' + (nazvyKlubu[nas.slug] || nas.slug) + ': ' + nas.popis;
    else if (nas.chyba) { info.textContent = 'Nasávání se zastavilo: ' + nas.chyba; info.className = 'hbp__chyba'; }
    else if (nas.slug && nas.popis) info.textContent = (nazvyKlubu[nas.slug] || nas.slug) + ': ' + nas.popis;
    else if (stihl.popis) info.textContent = '🧹 ' + stihl.popis;
    else if (stavIndexu) info.textContent = stavIndexu;
    else if (I) info.textContent = 'V paměti ' + pocetSlovem(I.N, 'příspěvek', 'příspěvky', 'příspěvků') + ' z ' + pocetSlovem(I.kluby.length, 'klubu', 'klubů', 'klubů') + (indexZastaraly() ? ' · přepočítám při dalším otevření' : '');
    else info.textContent = 'Paměť: jen veřejné kluby, jen v tomto prohlížeči.';
    nove.appendChild(info);
    if (sber.bezi) {
      nove.appendChild(tlac('hbp__tl', '⏸', 'Pozastavit pročítání', function () { nast.sber = false; ulozNast(); sber.stop = true; nas.stop = true; prekresliPaticku(); }));
    } else if (nas.bezi) {
      nove.appendChild(tlac('hbp__tl', '⏸ Zastavit', 'Zastavit nasávání (příště pokračuje, kde skončilo)', function () { nas.stop = true; nas.popis = 'zastavuji…'; prekresliPaticku(); }));
    } else if (slug && stavStranky === 'verejny') {
      nove.appendChild(tlac('hbp__tl', '⬇ Nasát tento klub', 'Projít klub stránku po stránce až do historie a uložit ho do Paměti (pomalu, ohleduplně; jde přerušit)', function () { nasaj(slug); }));
    } else if (slug && stavStranky === 'omezeny') {
      nove.appendChild(el('span', null, '🔒 klub s omezeným přístupem – Paměť ho nečte'));
    }
    nove.appendChild(radekMotoru());
      sladUzly(pataEl, nove, 0);
  }
  /* vymění jen to, co se změnilo (tlačítko pod myší zůstane tím samým prvkem) */
  function sladUzly(stary, novy, hloubka) {
    var a = stary.childNodes, b = novy.childNodes;
    if (a.length !== b.length) { stary.textContent = ''; while (novy.firstChild) stary.appendChild(novy.firstChild); return; }
    for (var i = b.length - 1; i >= 0; i--) {
      var x = a[i], y = b[i];
      if (x.nodeType === 1 && y.nodeType === 1 ? x.outerHTML === y.outerHTML : x.nodeType === y.nodeType && x.nodeValue === y.nodeValue) continue;
      if (hloubka < 2 && x.nodeType === 1 && y.nodeType === 1 && x.tagName === y.tagName && x.className === y.className && y.children.length) sladUzly(x, y, hloubka + 1);
      else stary.replaceChild(y, x);
    }
  }

  function radekMotoru() {
    var r = el('div', 'hbp__motor'), t = el('span');
    r.appendChild(t);
    if (!nast.model) {
      t.textContent = 'Hledá se podle slov a jejich okolí.';
      r.appendChild(tlac('hbp__tl', '🧠 Zapnout porozumění', 'Neuronový model rozumí významu, parafrázím, synonymům i slovenštině. Stáhne se jednou (asi 120 MB) a běží jen v tvém prohlížeči – texty nikam neodcházejí.', function () {
        nast.model = true; ulozNast(); pripojMotor(); spust(false);
      }));
      return r;
    }
    var st = motor.stav;
    if (st === 'pripojuji') t.textContent = '🧠 Spouštím motor porozumění…';
    else if (st === 'stahuje') {
      t.textContent = motor.mb ? '🧠 Stahuji model (jen poprvé): ' + motor.procenta + ' % z ' + motor.mb + ' MB' : '🧠 Připravuji model…';
      if (motor.mb) { var pr = el('progress'); pr.max = 100; pr.value = motor.procenta; r.appendChild(pr); }
    } else if (st === 'pripraven') {
      if (prohl.bezi) {
        t.textContent = '🧠 Prohlubuji paměť: ' + cislo(prohl.hotovo) + ' / ' + cislo(prohl.celkem);
        var pr2 = el('progress'); pr2.max = Math.max(1, prohl.celkem); pr2.value = prohl.hotovo; r.appendChild(pr2);
        r.appendChild(tlac('hbp__tl', '⏸', 'Pozastavit prohlubování', function () { prohl.stop = true; }));
      } else if (oci.bezi && nast.obrazky) {
        t.textContent = oci.mb && oci.procenta < 100 && !oci.hotovo ? '👁 Stahuji model pro obrázky (jen poprvé): ' + oci.procenta + ' % z ' + oci.mb + ' MB' : '👁 Prohlížím obrázky: ' + cislo(oci.hotovo) + (oci.nove < oci.hotovo ? ' (' + cislo(oci.hotovo - oci.nove) + ' nešlo otevřít)' : '');
        r.appendChild(tlac('hbp__tl', '⏸', 'Pozastavit prohlížení obrázků', function () { oci.stop = true; }));
      } else {
        t.textContent = '🧠 Rozumí ' + (H.n > (I ? I.N : 0) ? cislo(H.n) + ' příspěvkům (hluboká paměť)' : I ? cislo(I.nvN || 0) + ' z ' + cislo(I.N) + ' příspěvků' : '') + (prohl.chyba ? ' · ' + prohl.chyba : '') + (oci.chyba && nast.obrazky ? ' · 👁 ' + oci.chyba : '');
        if (I && I.nvN < I.N && nast.prohlubovat) r.appendChild(tlac('hbp__tl', '▶ Prohloubit', 'Spočítat otisky pro zbývající příspěvky', function () { spustProhlubovani(); }));
      }
    } else if (st === 'blokovano') {
      t.textContent = '🧠 Motor porozumění se ve skrytém rámu nespustil (Okoun ho nepustil, nebo stránka motoru není dostupná).';
      r.appendChild(tlac('hbp__tl', 'Otevřít motor v okně', 'Motor poběží v malém okně, které nech otevřené', function () { otevriMotorOkno(); }));
    } else if (st === 'chyba') {
      t.textContent = '🧠 Model se nenačetl: ' + motor.zprava;
      t.className = 'hbp__chyba';
      r.appendChild(tlac('hbp__tl', 'Zkusit znovu', 'Spustit motor znovu', function () { motor.stav = 'vypnuty'; if (motor.ram) motor.ram.remove(); motor.ram = null; motor.okno = null; pripojMotor(); }));
    } else {
      t.textContent = '🧠 Motor porozumění neběží.' + (motor.zprava ? ' ' + motor.zprava : '');
      r.appendChild(tlac('hbp__tl', 'Spustit', 'Spustit motor porozumění', function () { pripojMotor(); }));
    }
    return r;
  }
  function prepniNastaveni(chci) {
    if (!okno) return;
    var ukaz = chci == null ? nastPanel.hidden : chci;
    nastPanel.hidden = !ukaz;
    vysledkyEl.hidden = ukaz;
    $('.hbp__hledani', okno).hidden = ukaz || (stav.rezim || 'hledat') !== 'hledat';
    bNast.setAttribute('aria-pressed', String(ukaz));
    if (ukaz) kresliNastaveni();
  }
  function zaskrt(text, klic, poZmene) {
    var l = el('label');
    var c = el('input'); c.type = 'checkbox'; c.checked = !!nast[klic];
    c.addEventListener('change', function () { nast[klic] = c.checked; ulozNast(); if (poZmene) poZmene(); });
    l.append(c, document.createTextNode(text));
    return l;
  }
  var seznamKlubuEl = null;
  function kresliNastaveni() {
    nastPanel.textContent = '';
    nastPanel.appendChild(el('h3', null, 'Kluby v paměti'));
    seznamKlubuEl = el('div');
    nastPanel.appendChild(seznamKlubuEl);
    obnovSeznamKlubu();
    nastPanel.appendChild(el('h3', null, 'Porozumění textu'));
    nastPanel.appendChild(zaskrt('🧠 Neuronový model (multilingual-e5-small, asi 120 MB jednou)', 'model', function () { if (nast.model) pripojMotor(); prekresliPaticku(); }));
    nastPanel.appendChild(zaskrt('Prohlubovat paměť na pozadí (počítat otisky přečtených a nasátých příspěvků)', 'prohlubovat', function () { if (nast.prohlubovat) spustProhlubovani(); else prohl.stop = true; }));
    nastPanel.appendChild(zaskrt('👁 Dívat se i na obrázky (druhý model, asi 250 MB jednou; pomalejší)', 'obrazky', function () { if (nast.obrazky) spustProhlizeni(); else oci.stop = true; prekresliPaticku(); }));
    nastPanel.appendChild(el('p', null, 'I bez toho Paměť ví, co obrázek asi sděluje: z popisku, názvu souboru a z toho, co na něj ostatní hned odpověděli. Model navíc popíše, co na obrázku opravdu je. Obrázky, které jejich server nepustí ke čtení, přeskočí.'));
    nastPanel.appendChild(el('p', null, 'Model běží na samostatné stránce projektu (motor/pamet-motor.html) ve skrytém rámu tvého prohlížeče. Texty mu Paměť předává jen uvnitř prohlížeče, nic se neposílá na žádný server. Model se stáhne z Hugging Face jen poprvé.'));
    var smazO = tlac('hbp__tl', 'Smazat otisky modelu', 'Smazat spočítané otisky (příspěvky zůstanou)', function () {
      prohl.stop = true;
      dbSmazOtisky().then(function () { if (I) { I.NV = null; I.nvNorm = null; I.nvKap = 0; I.ndim = 0; I.nvN = 0; } smazO.textContent = '✓ smazáno'; prekresliPaticku(); });
    });
    nastPanel.appendChild(smazO);
    nastPanel.appendChild(el('h3', null, 'Údržba'));
    nastPanel.appendChild(el('p', null, 'Paměť se při každém otevření skládá znovu z uložených příspěvků, takže vylepšené čištění textu platí hned. Memy a slovník pro rozbité mezery se ale počítají průběžně – tímhle je přepočítáš znovu z toho, co máš v paměti, a paměť zeštíhlíš do úsporného formátu (nic se znovu nestahuje).'));
    var precisti = tlac('hbp__tl', '🧹 Přepočítat a zeštíhlit', 'Spočítat memy a slovník znovu z uložených příspěvků', function () {
      precisti.disabled = true; precisti.textContent = '🧹 Přepočítávám…';
      tx('m', 'readwrite', function (t) { if (t) t.objectStore('m').delete('_lex'); else if (dbNahradni && dbNahradni.m) delete dbNahradni.m._lex; })
        .catch(function () {}).then(function () {
          LEXB = null; LEX = null; I = null; uloz('stihla1', false);
          uloz('memy3', false); memy.prepocet = null; memy.cache = null;
          return memyPrepocitej();
        }).then(function () { return pripravIndex(); }).then(function () { return stihlej(); })
        .then(function () { precisti.textContent = '✓ přepočítáno'; precisti.disabled = false; prekresliPaticku(); },
          function () { precisti.textContent = 'Nepodařilo se – zkus to znovu'; precisti.disabled = false; });
    });
    nastPanel.appendChild(precisti);
    nastPanel.appendChild(el('h3', null, 'Nastavení'));
    nastPanel.appendChild(zaskrt('Pamatovat si, co čtu ve veřejných klubech', 'pamatovat'));
    nastPanel.appendChild(zaskrt('Tlačítko ≈ (podobné) u příspěvků', 'cipy', cipy));
    nastPanel.appendChild(zaskrt('Jména autorů v nálezech', 'jmena', function () { if (hq.vysledky.length) kresliVysledky(); }));
    nastPanel.appendChild(zaskrt('Náhledy obrázků v nálezech', 'nahledy', function () { if (hq.vysledky.length) kresliVysledky(); }));
    nastPanel.appendChild(zaskrt('Plovoucí tlačítko / tlačítko v liště', 'tlacitko', function () { if (tlacitko) tlacitko.hidden = !nast.tlacitko; }));
    var l = el('label');
    var sel = el('select');
    [[3, '3 s'], [6, '6 s'], [10, '10 s'], [20, '20 s']].forEach(function (o) { var op = el('option', null, o[1]); op.value = o[0]; sel.appendChild(op); });
    sel.value = String(nast.prodleva || 3);
    sel.addEventListener('change', function () { nast.prodleva = +sel.value; ulozNast(); });
    l.append(document.createTextNode('Prodleva mezi stránkami při nasávání '), sel);
    nastPanel.appendChild(l);
    nastPanel.appendChild(el('h3', null, 'Soukromí'));
    nastPanel.appendChild(el('p', null, 'Paměť ukládá jen příspěvky z veřejných klubů, jen do databáze tohoto prohlížeče (IndexedDB) a nic nikam neposílá. Kluby s omezeným přístupem nečte a pokud v paměti něco z nich bylo, smaže to. Nehledá podle lidí – jména jsou u nálezů jen jako na Okounu. V anonymním okně / Tor Browseru se paměť po zavření prohlížeče smaže.'));
    var smaz = tlac('hbp__tl', '🗑 Vymazat celou paměť', 'Smazat všechny uložené příspěvky', function () {
      if (smaz.getAttribute('data-potvrd') !== '1') { smaz.setAttribute('data-potvrd', '1'); smaz.textContent = 'Opravdu? Klepni znovu'; setTimeout(function () { smaz.removeAttribute('data-potvrd'); smaz.textContent = '🗑 Vymazat celou paměť'; }, 4000); return; }
      nas.stop = true;
      dbSmazVse().then(function () { I = null; nazvyKlubu = {}; videno = new Set(); hq.vysledky = []; obnovSeznamKlubu(); prekresliPaticku(); smaz.textContent = '✓ vymazáno'; });
    });
    nastPanel.appendChild(smaz);
    nastPanel.appendChild(el('h3', null, 'Přenos na jinou adresu'));
    nastPanel.appendChild(el('p', null, 'Okoun se má koncem prosince 2026 přestěhovat z kapybara.okoun.cz na www.okoun.cz. Paměť je v prohlížeči vázaná na adresu, sama se nepřestěhuje: na staré adrese si ulož zálohu do souboru a na nové ji nahraj. Soubor zůstává jen u tebe; kluby s omezeným přístupem v něm nejsou.'));
    var prStav = el('p', 'hbp-tise');
    var exp = tlac('hbp__tl', '⤓ Uložit zálohu paměti', 'Stáhnout celou paměť do souboru (.ndjson)', function () {
      nas.stop = true; sber.stop = true;
      prenosExport(function (t) { prStav.textContent = t; }).then(function (v) {
        prStav.textContent = '✓ Záloha uložena: ' + cislo(v.pocty.p || 0) + ' příspěvků, ' + gb(v.velikost) + '.';
      }, function (e) { prStav.textContent = '⚠ ' + (e && e.message || e); });
    });
    var vstup = el('input'); vstup.type = 'file'; vstup.accept = '.ndjson,application/x-ndjson,.json'; vstup.hidden = true;
    vstup.addEventListener('change', function () {
      var f = vstup.files && vstup.files[0]; if (!f) return;
      nas.stop = true; sber.stop = true;
      prenosImport(f, function (t) { prStav.textContent = t; }).then(function (v) {
        prStav.textContent = '✓ Nahráno: ' + cislo(v.pocty.p || 0) + ' příspěvků' + (v.z ? ' (z ' + v.z + ')' : '') + '. Stránka se teď obnoví.';
        setTimeout(function () { location.reload(); }, 2500);
      }, function (e) { prStav.textContent = '⚠ ' + (e && e.message || e); });
      vstup.value = '';
    });
    var imp = tlac('hbp__tl', '⤒ Nahrát zálohu', 'Nahrát paměť ze souboru zálohy (přidá se k té, co už tu je)', function () { vstup.click(); });
    var prRadek = el('div', 'hbp-radek-tl'); prRadek.append(exp, imp, vstup);
    nastPanel.append(prRadek, prStav);
    nastPanel.appendChild(el('h3', null, 'Okounština'));
    var po = el('p', null, 'Paměť zná ' + SLOVNIK_TXT.length + ' okounských pojmů z ');
    var ao = el('a', null, 'Okopædie'); ao.href = 'https://pixy.cz/okoun/list.php'; ao.target = '_blank'; ao.rel = 'noopener';
    po.append(ao, document.createTextNode(' (pixycz, klub Bába nebo sníh). V nálezech je podtrhne s krátkým vysvětlením a při hledání ví, že třeba „flejm“ je hádka. Shrnutí jsou vlastními slovy, celé heslo je vždy v Okopædii.'));
    nastPanel.appendChild(po);
    nastPanel.appendChild(el('p', null, 'Tip: -slovo v hledání vyloučí příspěvky s tím slovem.'));
    nastPanel.appendChild(el('p', null, 'Paměť ' + VERZE + ' · okoun-kapybara'));
  }
  function obnovSeznamKlubu() {
    if (!seznamKlubuEl || nastPanel.hidden) return;
    dbKluby().then(function (kl) {
      seznamKlubuEl.textContent = '';
      kl = kl.filter(function (k) { return k.n > 0; });
      kl.sort(function (a, b) { return (b.n || 0) - (a.n || 0); });
      kl = kl.slice(0, 300);
      if (!kl.length) { seznamKlubuEl.appendChild(el('p', null, 'Zatím žádné. Otevři veřejný klub a klepni dole na „Nasát tento klub“, nebo si ho prostě čti.')); return; }
      kl.forEach(function (k) {
        nazvyKlubu[k.slug] = k.nazev || k.slug;
        var r = el('div', 'hbp-klub');
        var a = el('b'); var odk = el('a', null, k.nazev || k.slug); odk.href = '/boards/' + encodeURIComponent(k.slug); a.appendChild(odk);
        var stavText = pocetSlovem(k.n || 0, 'příspěvek', 'příspěvky', 'příspěvků') +
          (k.hotovo ? ' · celý' : k.nejstarsi ? ' · od ' + datum(k.nejstarsi) : ' · jen přečtené');
        r.append(a, el('small', null, stavText));
        if (!nas.bezi) r.appendChild(tlac('hbp__tl', k.hotovo ? '↻' : '⬇', k.hotovo ? 'Doplnit novinky' : 'Nasát (pokračovat do historie)', function () { nasaj(k.slug); prepniNastaveni(false); }));
        var z = tlac('hbp__tl', '×', 'Zapomenout tento klub (smazat z Paměti)', function () {
          if (z.getAttribute('data-potvrd') !== '1') { z.setAttribute('data-potvrd', '1'); z.textContent = 'smazat?'; return; }
          if (nas.bezi && nas.slug === k.slug) nas.stop = true;
          zapomenKlub(k.slug);
        });
        r.appendChild(z);
        seznamKlubuEl.appendChild(r);
      });
    });
  }

  /* ------------------------------- tlačítko ---------------------------- */
  function postavTlacitko() {
    tlacitko = el('button', 'hbp-btn');
    tlacitko.type = 'button';
    tlacitko.title = 'Paměť – hledání podle významu (Shift+H)';
    tlacitko.setAttribute('aria-label', tlacitko.title);
    tlacitko.append(el('span', 'hbp-btn__ikona', '🧠'));
    tlacitko.addEventListener('click', prepni);
    tlacitko.hidden = !nast.tlacitko;
    doLisy(tlacitko, 53);
  }
  /* Zařazení tlačítka do svislé lišty – dohoda doplňků okoun-kapybara
     (stejné jako Mapa a Sítě): v klubu na širokém okně do .board-toolbar,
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
    if (e.key === 'Escape' && okno && !okno.hidden && !nastPanel.hidden && (!piseSe || okno.contains(t))) {
      e.stopImmediatePropagation(); prepniNastaveni(false); return;
    }
    if (piseSe) return;
    if ((e.key === 'H' || e.key === 'h') && e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) { e.preventDefault(); e.stopImmediatePropagation(); prepni(); }
  }, true);
  window.addEventListener('resize', function () { if (okno && !okno.hidden) umisti(); });
  window.addEventListener('hbx-pamet', function (e) {
    if (!bezi || zamceno) return;               // jen pro přihlášené
    var d = (e && e.detail) || {};
    if (d.akce === 'otevri') otevri();
    else if (d.akce === 'zavri') zavri();
    else if (d.akce === 'hledej') { otevri(); pole.value = String(d.dotaz || '').slice(0, 300); novyDotaz(); }
    else prepni();
  });

  /* ------------------------------- start ------------------------------- */
  var casSkenu = null, posledniCesta = location.pathname;
  function naplanujSken() { clearTimeout(casSkenu); casSkenu = setTimeout(skenuj, 1200); }
  function hlidej() {
    doLisy(tlacitko, 53);
    if (okno && !okno.isConnected) document.body.appendChild(okno);
    if (okno && !okno.hidden && stav.rezim === 'atlas' && (sber.bezi || nas.bezi) && nastPanel.hidden) kresliAtlas(true);
    if (!document.getElementById('hbp-styl')) pridejStyl();
    if (location.pathname !== posledniCesta) {
      posledniCesta = location.pathname;
      skenuj();
      if (okno && !okno.hidden) { kresliRozsah(); prekresliPaticku(); }
    }
  }
  function start() {
    pridejStyl();
    postavTlacitko();
    html.setAttribute('data-hbx-pamet', VERZE);
    // vyčistit paměť od klubů, které mezitím někdo označil za omezené
    otevriDb().then(function () { return dbKluby(); }).then(function (kl) {
      var om = omezene();
      kl.forEach(function (k) { nazvyKlubu[k.slug] = k.nazev || k.slug; if (om[k.slug]) zapomenKlub(k.slug, true); });
    }).catch(function () { /* nic */ });
    skenuj();
    new MutationObserver(function (zaznamy) {
      for (var i = 0; i < zaznamy.length; i++) {
        var c = zaznamy[i].target;
        if (c.nodeType === 1 && c.closest && c.closest('.hbp, .hbp-btn, .hbp-cip, #hbx-dok-doplnku')) continue;
        naplanujSken(); return;
      }
    }).observe(document.body, { childList: true, subtree: true });
    if (stav.otevreno && stav.pripnuto) otevri();
    setInterval(hlidej, 2000);
    hlubokaNacti();
    if (nast.sber) setTimeout(spustSber, 6000);
    if (nast.model && nast.sber) setTimeout(function () { if (!motorZije()) pripojMotor(); }, 8000);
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
      if (zamceno) { zamceno = false; html.removeAttribute('data-hbx-odhlaseno-hbp'); }
      if (!bezi) { bezi = true; start(); }
    } else if (bezi && !zamceno) {
      zamceno = true;
      html.setAttribute('data-hbx-odhlaseno-hbp', '');
      try { sber.stop = true; nas.stop = true; prohl.stop = true; if (okno) zavri(); } catch (e) { /* nic */ }
    }
  }
  (function () {
    var st = document.createElement('style');
    st.textContent = 'html[data-hbx-odhlaseno-hbp] [class^="hbp"],html[data-hbx-odhlaseno-hbp] [class*=" hbp"]{display:none!important}';
    (document.head || document.documentElement).appendChild(st);
  })();
  function spustBranu() { brana(); setInterval(brana, 3000); }
  if (document.body) spustBranu();
  else document.addEventListener('DOMContentLoaded', spustBranu);
})();
