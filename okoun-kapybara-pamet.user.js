// ==UserScript==
// @name         Okoun kapybara · Paměť (hledání podle významu)
// @namespace    okoun-kapybara-pamet
// @version      0.3.0
// @description  Hluboká paměť klubů: chytré hledání ve veřejných klubech uložených v tvém prohlížeči. Navenek obyčejné pole, uvnitř význam (volitelně neuronový model v prohlížeči), okounština z Okopædie a sdělení obrázků. ≈ podobné, ⟿ proměny v čase. Nic neodesílá, kluby s omezeným přístupem vynechává.
// @match        https://kapybara.okoun.cz/*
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
  window.__hbxPamet = true;

  var VERZE = '0.3.0';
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
    prodleva: 3,          // s mezi stránkami při nasávání
    jmena: true,          // jména autorů v nálezech
    nahledy: true,        // náhledy obrázků v nálezech
    obrazky: false        // 👁 model se dívá i na obrázky (druhý model, ~250 MB)
  }, nacti('nastaveni', {}));
  var stav = Object.assign({ otevreno: false, pripnuto: false, x: null, y: null, w: 560, h: 640, rozsah: 'klub', razeni: 'shoda', dotaz: '', pohled: 'seznam' }, nacti('okno', {}));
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
   'http https www com jpg png gif html').split(' ').forEach(function (w) { if (w) STOP[w] = 1; });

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
  /* Text → kmeny v pořadí (bez stop-slov). Volitelně si zapamatuje
     nejčastější podobu slova pro zobrazení (povrch). */
  function tokeny(text, povrch) {
    var out = [];
    var m, s = String(text || '').toLowerCase();
    RE_SLOVO.lastIndex = 0;
    while ((m = RE_SLOVO.exec(s))) {
      var w = m[0];
      if (w.length < 2 || w.length > 40) continue;
      var k = kmen(w);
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
        dbNahradni = { p: {}, k: {}, v: {} };
        ok(null);
      }
      try {
        if (!window.indexedDB) return nahradni();
        var r = indexedDB.open('hbx-pamet', 2);
        r.onupgradeneeded = function () {
          var d = r.result;
          if (!d.objectStoreNames.contains('p')) d.createObjectStore('p', { keyPath: 'id' }).createIndex('k', 'k', { unique: false });
          if (!d.objectStoreNames.contains('k')) d.createObjectStore('k', { keyPath: 'slug' });
          if (!d.objectStoreNames.contains('v')) d.createObjectStore('v', { keyPath: 'id' }).createIndex('k', 'k', { unique: false });   // otisky z modelu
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
  function dbUlozPrispevky(seznam) {
    if (!seznam.length) return Promise.resolve(0);
    return tx('p', 'readwrite', function (t) {
      if (!t) { seznam.forEach(function (p) { dbNahradni.p[p.id] = p; }); return seznam.length; }
      var s = t.objectStore('p');
      seznam.forEach(function (p) { s.put(p); });
      return seznam.length;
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
    return tx(['p', 'k', 'v'], 'readwrite', function (t) {
      if (!t) { dbNahradni = { p: {}, k: {}, v: {} }; return; }
      t.objectStore('p').clear(); t.objectStore('k').clear(); t.objectStore('v').clear();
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
    return tx('v', 'readwrite', function (t) { if (!t) { dbNahradni.v = {}; return; } t.objectStore('v').clear(); });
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
  function omezene() { try { return JSON.parse(localStorage.getItem('hbx2-omezene')) || {}; } catch (e) { return {}; } }
  function oznacOmezeny(slug) {
    var o = omezene();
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
    $$('br, p, div, li, h1, h2, h3, h4, tr', k).forEach(function (x) { x.appendChild(document.createTextNode(' ')); });
    $$('img[alt]', k).forEach(function (i) { var a = i.getAttribute('alt'); if (a && a.length > 2 && !/^https?:/.test(a)) i.replaceWith(document.createTextNode(' ' + a + ' ')); });
    return (k.textContent || '').replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT);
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
  function nactiStranku(url, slug) {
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
  /* přidá příspěvek do slovníku a seznamů výskytů; vrátí sekvenci termů */
  function vlozDokument(X, p) {
    if (X.poId.has(p.id)) return null;
    var tk = tokeny(p.x, X.povrch);
    // skrytá vrstva: co znamenají okounské pojmy, co je na obrázku, co na něj řekli ostatní
    var navic = [okoVyznam(p.x), p.ot || '', p.oh || ''].join(' ');
    if (navic.trim()) tk = tk.concat(tokeny(navic));
    if (tk.length < 1) return null;
    var d = X.N++;
    X.poId.set(p.id, d);
    X.ids.push(p.id); X.dK.push(klubId(X, p.k)); X.dT.push(Date.parse(p.t) || 0); X.dA.push(p.a || ''); X.dR.push(p.r || p.id); X.dO.push(p.o ? p.o.length : 0);
    var seq = new Uint32Array(tk.length), tf = new Map();
    for (var i = 0; i < tk.length; i++) { var t = termId(X, tk[i]); seq[i] = t; tf.set(t, (tf.get(t) || 0) + 1); }
    var terms = new Uint32Array(tf.size), tfs = new Uint16Array(tf.size), j = 0;
    tf.forEach(function (f, t) { terms[j] = t; tfs[j] = Math.min(f, 65535); j++; X.df[t]++; X.pD[t].push(d); X.pF[t].push(f); });
    X.dTerm.push(terms); X.dTf.push(tfs); X.dLen.push(tk.length); X.sumLen += tk.length;
    return seq;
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

  function postavIndex(prubeh) {
    if (stavba) return stavba;
    var X = novyIndex(), seqs = [];
    var t0 = Date.now();
    prubeh = prubeh || function () {};
    var omez = omezene();
    stavba = dbProjdi(function (davka) {
      for (var i = 0; i < davka.length; i++) {
        var p = davka[i];
        if (omez[p.k] || X.N >= MAX_PRISPEVKU) continue;
        var s = vlozDokument(X, p);
        if (s) seqs.push(s);
      }
      prubeh('Čtu paměť… ' + cislo(X.N) + ' příspěvků');
    }).then(function () {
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
      if (X.df[tt] < 3 || X.df[tt] > maxDf || (krome && krome.has(tt))) continue;
      var o = r * D, s = 0;
      for (var j = 0; j < D; j++) s += X.TV[o + j] * v[j];
      if (s <= hranice && nej.length >= kolik) continue;
      nej.push([tt, s]);
      if (nej.length > kolik * 3) { nej.sort(function (a, b) { return b[1] - a[1]; }); nej.length = kolik; hranice = nej[kolik - 1][1]; }
    }
    nej.sort(function (a, b) { return b[1] - a[1]; });
    return nej.slice(0, kolik).filter(function (x) { return x[1] > 0.12; });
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
    var zTextu = terms.length ? vektorZTermu(X, terms) : null;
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
    var klub = q.klub != null ? X.klubIdx.get(q.klub) : null;
    if (q.klub != null && klub === undefined) return { vysledky: [], terms: terms, qv: qv, zadne: 'klub' };
    var N = X.N, bm = new Float32Array(N), avg = X.sumLen / Math.max(1, N), k1 = 1.2, b = 0.75, maxBm = 0;
    bmT.forEach(function (t, i) {
      var idfb = Math.log(1 + (N - X.df[t] + 0.5) / (X.df[t] + 0.5)) * bmW[i], dd = X.pD[t], ff = X.pF[t];
      for (var j = 0; j < dd.length; j++) {
        var d = dd[j], f = ff[j];
        bm[d] += idfb * f * (k1 + 1) / (f + k1 * (1 - b + b * X.dLen[d] / avg));
      }
    });
    var vyrazene = new Uint8Array(N);
    if (q.minus) q.minus.forEach(function (t) { X.pD[t].forEach(function (d) { vyrazene[d] = 1; }); });
    if (q.vynech) q.vynech.forEach(function (d) { if (d < N) vyrazene[d] = 1; });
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
    var kandidati = [];
    for (d = 0; d < N; d++) {
      if (vyrazene[d] || (klub != null && X.dK[d] !== klub)) continue;
      var c = qv ? Math.max(0, (cos[d] - prumer) / rozpeti) : 0;
      if (ncos) c = (d < X.nvKap && X.nvNorm[d]) ? 0.85 * Math.max(0, (ncos[d] - nPrumer) / nRozp) + 0.15 * c : 0.6 * c;
      var sk = vahaCos * c + vahaBm * (maxBm > 0 ? bm[d] / maxBm : 0);
      if (q.obr && X.dO[d]) sk = sk * 1.3 + 0.06;          // ptá se po obrázcích
      if (sk > 0.18) kandidati.push([d, sk]);
    }
    kandidati.sort(function (a, b2) { return b2[1] - a[1]; });
    kandidati = kandidati.slice(0, 400);
    return { vysledky: kandidati, terms: terms, qv: qv, neuron: !!ncos };
  }
  /* proč se příspěvek našel: slova, která nejvíc přispěla */
  function proc(X, d, qv, zvyraznit) {
    var terms = X.dTerm[d], tfs = X.dTf[d], out = [];
    for (var i = 0; i < terms.length; i++) {
      var t = terms[i], r = t < X.radek.length ? X.radek[t] : -1, s = 0;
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
  function nactiOtiskyDoIndexu(X) {
    return dbProjdiOtisky(function (rec) {
      if (rec.m !== MODEL_ID || !rec.q) return;
      var d = X.poId.get(rec.id);
      if (d != null) vlozOtisk(X, d, rec.q);
    }).catch(function () { /* nic */ });
  }

  /* Prohlubování: otisky z modelu pro příspěvky, které je ještě nemají
     (nejdřív aktuální klub). Po dávkách po 8, na pozadí. */
  var prohl = { bezi: false, stop: false, hotovo: 0, celkem: 0, chyba: '' };
  /* co dostane model: text + význam okounských pojmů + sdělení obrázku */
  function textProModel(p) {
    if (!p) return '';
    var t = p.x || '';
    var g = okoGlosy(t);
    if (g) t += ' (okounsky: ' + g + ')';
    if (p.o && p.o.length) t += ' [obrázek' + (p.ot ? ': ' + p.ot : '') + (p.op ? '; na obrázku: ' + p.op : '') + ']';
    if (p.oh) t += ' [ohlasy: ' + p.oh + ']';
    return t.slice(0, 2000);
  }
  function dotazProModel(text) {
    var g = okoGlosy(text);
    return g ? text + ' (okounsky: ' + g + ')' : text;
  }
  function chybiOtisk(X, d) { return !X.nvNorm || d >= X.nvKap || !X.nvNorm[d]; }
  function spustProhlubovani() {
    if (prohl.bezi || !nast.model || !nast.prohlubovat || !motorZije() || !I || !I.hotovo) return;
    var X = I, fronta = [], d;
    for (d = 0; d < X.N; d++) if (chybiOtisk(X, d)) fronta.push(d);
    if (!fronta.length) { spustProhlizeni(); return; }
    var sl = slugKlubu(), ki = sl != null ? X.klubIdx.get(sl) : undefined;
    if (ki !== undefined) fronta = fronta.filter(function (x) { return X.dK[x] === ki; }).concat(fronta.filter(function (x) { return X.dK[x] !== ki; }));
    prohl = { bezi: true, stop: false, hotovo: 0, celkem: fronta.length, chyba: '' };
    prekresliPaticku();
    var i = 0, DAVKA = 8;
    function krok() {
      if (prohl.stop || X !== I || !motorZije()) { prohl.bezi = false; prekresliPaticku(); return; }
      if (i >= fronta.length) {
        prohl.bezi = false; prekresliPaticku();
        setTimeout(spustProhlubovani, 3000);     // mezitím mohly přibýt nové příspěvky
        return;
      }
      var ds = fronta.slice(i, i + DAVKA); i += DAVKA;
      var ids = ds.map(function (x) { return X.ids[x]; });
      return dbTexty(ids).then(function (texty) {
        return otisky(ids.map(function (id) { return textProModel(texty[id]); }), false).then(function (r) {
          var zaznamy = [];
          ds.forEach(function (x, k) {
            var q = kvantuj(r.data.subarray(k * r.dim, (k + 1) * r.dim));
            vlozOtisk(X, x, q);
            zaznamy.push({ id: X.ids[x], k: X.kluby[X.dK[x]], m: MODEL_ID, q: q });
          });
          prohl.hotovo += ds.length;
          return dbUlozOtisky(zaznamy);
        });
      }).then(function () {
        if (prohl.hotovo % 40 < DAVKA || i >= fronta.length) prekresliPaticku();
        return spi(document.hidden ? 300 : 20);
      }).then(krok, function (e) { prohl.bezi = false; prohl.chyba = e && e.message || String(e); prekresliPaticku(); });
    }
    krok();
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
          return dbUlozPrispevky([p]).then(function () {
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
  function nasaj(slug) {
    if (nas.bezi) return;
    nas = { bezi: true, slug: slug, stran: 0, popis: 'začínám…', chyba: '', stop: false };
    prekresliPaticku();
    var k, faze, f = null, predchoziNejstarsi = null, puvodniNejnovejsi;
    dbKlub(slug).then(function (z) {
      k = z || { slug: slug, nazev: '', nejstarsi: null, nejnovejsi: null, hotovo: false, n: 0 };
      puvodniNejnovejsi = k.nejnovejsi ? Date.parse(k.nejnovejsi) : null;
      faze = puvodniNejnovejsi ? 'nove' : 'stare';
      return krok();
    }).catch(function (e) {
      nas.chyba = e && e.message || String(e);
    }).then(function () {
      nas.bezi = false;
      prekresliPaticku();
      obnovSeznamKlubu();
    });
    function krok() {
      if (nas.stop) { nas.popis = 'zastaveno'; return; }
      var url = '/boards/' + encodeURIComponent(slug) + (f ? '?f=' + razitko(new Date(f)) : '');
      return nactiStranku(url, slug).then(function (s) {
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
        return dbUlozPrispevky(posty).then(function () {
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
      return spi(Math.max(1, +nast.prodleva || 3) * 1000 + Math.random() * 800).then(krok);
    }
    function ulozStav(hotovo) {
      if (hotovo) { k.hotovo = true; nas.popis = 'hotovo – celý klub je v paměti'; }
      return dbPocetKlubu(slug).then(function (n) { k.n = n; return dbUlozKlub(k); });
    }
  }

  /* ---------------- průběžné ukládání toho, co čteš ------------------- */
  var videno = new Set();
  var cestaSkenu = null, stavStranky = 'nic';
  function skenuj() {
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
    dbUlozPrispevky(nove).then(function () {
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
    '.hbp__vic{display:block;margin:10px auto 0}',
    '.hbp__tl{height:26px;padding:0 9px;border:1px solid var(--hb-line-strong,rgba(0,0,0,.16));border-radius:8px;background:var(--hb-surface,#fff);color:inherit;font:600 .72rem/1 inherit;white-space:nowrap;cursor:pointer}',
    '.hbp__tl:hover{border-color:var(--hb-primary,#3b6fd8)}',
    '.hbp__tl:disabled{opacity:.5;cursor:default}',
    '.hbp select{height:24px;padding:0 4px;border:1px solid var(--hb-line-strong,rgba(0,0,0,.16));border-radius:7px;background:var(--hb-surface,#fff);color:inherit;font:600 .72rem/1 inherit}',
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
    var tit = el('div', 'hbp__titul', '🧠 Paměť');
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
  function umisti() {
    var w = Math.min(stav.w || 560, window.innerWidth - 16);
    var h = Math.min(stav.h || 640, window.innerHeight - 16);
    var x = stav.x == null ? window.innerWidth - w - 16 : stav.x;
    var y = stav.y == null ? Math.max(8, Math.round((window.innerHeight - h) / 2)) : stav.y;
    x = Math.min(Math.max(x, 8 - w + 120), window.innerWidth - 120);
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
    pripravIndex().then(function () {
      if (hq.vysledky.length || hq.podobne) kresliVse();
      else if ((pole.value || '').trim()) novyDotaz();
      else kresliPrazdno();
    });
    setTimeout(function () { if (!okno.hidden) pole.focus(); }, 30);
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
    hq = { text: t, plus: new Set(), minus: new Set(), minusSlova: minus, navrhy: [], pos: [], neg: new Set(), proud: -1, podobne: null, vysledky: [], proudy: [], ukazano: 30, terms: [], qv: null,
      pise: !!pise, obr: RE_CHCI_OBR.test(t), jenObr: false };
    if (stare && stare.nvText) { hq.nvText = stare.nvText; hq.nvDotaz = stare.nvDotaz; }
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
      return cekej.then(function () { if (poradi === spust.n) vyhodnot(X, noveNavrhy, neuron); });
    });
  }
  /* rozepsané poslední slovo (při psaní): doplní nejčastější slova, která tak začínají */
  function rozepsane(X) {
    var posl = hq.pise ? /([0-9a-záčďéěíňóřšťúůýž]{3,})$/i.exec(hq.text) : null;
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
    hq.oko.pribuzne.slice(0, 6).forEach(function (h) { termyZ(h.h, true); });
    if (!hq.doplneno) hq.doplneno = rozepsane(X);
    hq.doplneno.forEach(function (t) { stredne.add(t); });
    var lehce = new Set(hq.navrhy.filter(function (t) { return !hq.plus.has(t) && !hq.minus.has(t); }));
    okoT.forEach(function (t) { if (!hq.minus.has(t)) lehce.add(t); });
    if (hq.podobne) hq.podobne.terms.forEach(function (t) { lehce.add(t); });
    var q = { text: hq.text, plus: hq.plus, minus: hq.minus, lehce: lehce, stredne: stredne, vektory: vektory, klub: aktualniRozsah(), vynech: vynech, nv: neuron ? vektorDotazuNV(X) : null, obr: hq.obr };
    var r = hledej(X, q);
    if (noveNavrhy && r.qv) {
      var krome = new Set(r.terms);
      hq.plus.forEach(function (t) { krome.add(t); });
      okoT.forEach(function (t) { krome.add(t); });
      stredne.forEach(function (t) { krome.add(t); });
      var kmenyDotazu = {};
      r.terms.forEach(function (t) { kmenyDotazu[X.kmeny[t]] = 1; });
      hq.navrhy = blizkaSlova(X, r.qv, 12, krome).map(function (x) { return x[0]; })
        .filter(function (t) { return !kmenyDotazu[X.kmeny[t]]; }).slice(0, 10);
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
    // hledám i: doplněná a příbuzná slova (klik = důraz)
    var slova = [];
    (hq.doplneno || []).slice(0, 3).forEach(function (t) { slova.push(t); });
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
    if (hq.neuron) pocet.title = 'Hledá se podle významu (model porozumění)';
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
      box.appendChild(el('p', null, 'Pamatuje si veřejné kluby, které čteš – jen v tvém prohlížeči. Celou historii klubu do ní dostaneš tlačítkem „Nasát klub“ dole.'));
    } else {
      box.appendChild(el('p', 'hbp-uvod', 'Piš, jak ti zobák narostl. Paměť rozumí i tomu, co jsi nenapsal přesně, okounštině a obrázkům.'));
      var pr = el('div', 'hbp-priklady');
      PRIKLADY.forEach(function (t) {
        pr.appendChild(tlac('hbp-sl', t, 'Zkusit', function () { pole.value = t; novyDotaz(false); }));
      });
      box.appendChild(pr);
      box.appendChild(el('p', 'hbp-tise', 'V paměti ' + pocetSlovem(X.N, 'příspěvek', 'příspěvky', 'příspěvků') + ' z ' + pocetSlovem(X.kluby.length, 'klubu', 'klubů', 'klubů') + '. ≈ u příspěvku najde podobné napříč lety.'));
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

  /* --------------------------- pata a nastavení ------------------------ */
  var pocetVPameti = null;
  function prekresliPaticku() {
    if (!pataEl || okno.hidden) return;
    pataEl.textContent = '';
    var slug = slugKlubu();
    var info = el('span');
    if (nas.bezi) info.textContent = '⬇ Nasávám ' + (nazvyKlubu[nas.slug] || nas.slug) + ': ' + nas.popis;
    else if (nas.chyba) { info.textContent = 'Nasávání se zastavilo: ' + nas.chyba; info.className = 'hbp__chyba'; }
    else if (nas.slug && nas.popis) info.textContent = (nazvyKlubu[nas.slug] || nas.slug) + ': ' + nas.popis;
    else if (stavIndexu) info.textContent = stavIndexu;
    else if (I) info.textContent = 'V paměti ' + pocetSlovem(I.N, 'příspěvek', 'příspěvky', 'příspěvků') + ' z ' + pocetSlovem(I.kluby.length, 'klubu', 'klubů', 'klubů') + (indexZastaraly() ? ' · přepočítám při dalším otevření' : '');
    else info.textContent = 'Paměť: jen veřejné kluby, jen v tomto prohlížeči.';
    pataEl.appendChild(info);
    if (nas.bezi) {
      pataEl.appendChild(tlac('hbp__tl', '⏸ Zastavit', 'Zastavit nasávání (příště pokračuje, kde skončilo)', function () { nas.stop = true; nas.popis = 'zastavuji…'; prekresliPaticku(); }));
    } else if (slug && stavStranky === 'verejny') {
      pataEl.appendChild(tlac('hbp__tl', '⬇ Nasát tento klub', 'Projít klub stránku po stránce až do historie a uložit ho do Paměti (pomalu, ohleduplně; jde přerušit)', function () { nasaj(slug); }));
    } else if (slug && stavStranky === 'omezeny') {
      pataEl.appendChild(el('span', null, '🔒 klub s omezeným přístupem – Paměť ho nečte'));
    }
    pataEl.appendChild(radekMotoru());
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
        t.textContent = '🧠 Rozumí ' + (I ? cislo(I.nvN || 0) + ' z ' + cislo(I.N) + ' příspěvků' : '') + (prohl.chyba ? ' · ' + prohl.chyba : '') + (oci.chyba && nast.obrazky ? ' · 👁 ' + oci.chyba : '');
        if (I && I.nvN < I.N && nast.prohlubovat) r.appendChild(tlac('hbp__tl', '▶ Prohloubit', 'Spočítat otisky pro zbývající příspěvky', function () { spustProhlubovani(); }));
      }
    } else if (st === 'blokovano') {
      t.textContent = '🧠 Okoun nepustil motor do skrytého rámu.';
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
    $('.hbp__hledani', okno).hidden = ukaz;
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
    nastPanel.appendChild(el('h3', null, 'Nastavení'));
    nastPanel.appendChild(zaskrt('Pamatovat si, co čtu ve veřejných klubech', 'pamatovat'));
    nastPanel.appendChild(zaskrt('Tlačítko ≈ (podobné) u příspěvků', 'cipy', cipy));
    nastPanel.appendChild(zaskrt('Jména autorů v nálezech', 'jmena', function () { if (hq.vysledky.length) kresliVysledky(); }));
    nastPanel.appendChild(zaskrt('Náhledy obrázků v nálezech', 'nahledy', function () { if (hq.vysledky.length) kresliVysledky(); }));
    nastPanel.appendChild(zaskrt('Plovoucí tlačítko / tlačítko v liště', 'tlacitko', function () { if (tlacitko) tlacitko.hidden = !nast.tlacitko; }));
    var l = el('label');
    var sel = el('select');
    [[2, '2 s'], [3, '3 s'], [5, '5 s'], [10, '10 s']].forEach(function (o) { var op = el('option', null, o[1]); op.value = o[0]; sel.appendChild(op); });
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
      kl.sort(function (a, b) { return (b.n || 0) - (a.n || 0); });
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
  }

  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start);
})();
