# Okoun · Hlubina

Uživatelský styl pro novou verzi Okouna (kapybara.okoun.cz). Mění jen vzhled, nic neukládá a nic nikam neposílá.

**Verze 1.0** · soubory:
- `okoun-kapybara.css` – samotný styl (jediné, co je potřeba)
- `okoun-kapybara-plus.user.js` – volitelný doplněk se skriptem (zatím odložený, viz níže)
- `nahled/` – náhledy jednotlivých stránek

## Instalace
1. Do prohlížeče nainstaluj rozšíření **Stylus** (Chrome, Edge, Firefox).
2. Ikona Stylusu → **Spravovat** → **Napsat nový styl**.
3. Vlož celý obsah `okoun-kapybara.css`.
4. Dole nastav „Použít na“ → **URL začínající na** → `https://kapybara.okoun.cz/` a ulož (Ctrl+S).
5. Obnov Okouna (F5). Aktualizace = obsah stylu nahradit novým a uložit.

Pokud by Okoun jednou nabídl vlastní pole pro CSS (Nastavení → Zobrazení), stačí obsah vložit tam. Styl funguje i tehdy, když se načte dřív než styly Okouna.

## Prohlížeče
- **Aktuální Chrome, Edge, Firefox, Safari:** všechno.
- **Chrome 109 (poslední pro Windows 7):** rozvržení, dlaždice, okna, levý panel i pruh s ovládáním fungují. Neumí míchat barvy, jemná průsvitná podbarvení jsou nahrazená plnou nebo žádnou barvou. Chybí pohybové efekty vázané na rolování (hodiny časového stroje, přistávání, ukazatel přečtení).
- **Firefox 115 ESR (Windows 7):** barvy v pořádku, ale neumí `:has()`. Chybí balíčky karet, brány v časovém stroji, okolní světlo, reflektor, zvýraznění vláken podle nicků a obarvení dlaždic v tématech podle stáří. Ovládání klubu zůstává na původním místě místo svislého pruhu. Pohybové efekty chybí.

## Koncepce
- **Žádné dlouhé seznamy.** Kluby, témata, novinky, oblíbené i vlastní příspěvky jsou dlaždice a karty v mozaice. Vlákna jsou „okna“.
- **Ovládání vlevo, pevně.** Na počítači (od 1200 px, s myší) je hlavička svislý panel: menu, logo, ikony, stránkování, účet. Hned vedle je úzký pruh s ovládáním klubu. Nic z toho při rolování nemizí a nic neplave uprostřed obrazovky.
- **Plovoucí panely tam, kde šetří místo:** hledání dole uprostřed, psaní příspěvku, nápovědy, vyskakovací okna.
- **Čerstvost barvou, ne čísly.** Přesné časy jsou skryté, teplota (horké / teplé / tlumené) ukazuje, kde se píše.
- **Piktogramy místo opakovaných popisků** („Reakce na“, „Odpovědět“, „Vlákno“).
- **Dvě palety:** tmavá **Hlubina** a světlá **Mělčina**. Světlá je „kancelářská“: tlumené barvy, bez záře a pulzování.
- **Jednotné prvky:** stejné pilulky pro záložky a čipy, stejné zaoblení karet, nízké diskrétní nadpisy stránek.

## Stránky
- **Úvodní strana (Aktivní / Nové kluby):** „bento“ mozaika. Nejčerstvější klub je větší dlaždice (2×2) se štítkem „živě teď“, druhý a třetí jsou široké, od 13. místa drobné pilulky. Ke štítku „N nových“ přibydou proužky podle řádu (▮ jednotky … ▮▮▮▮ tisíce).
- **Novinky:** karty, nejnovější přes dva sloupce se štítkem „nejnovější“.
- **Přítomní:** „galaxie“ – kdo je v klubu, má velkou kartu s barvou klubu, kdo je jinde, střední, kdo je jen přihlášený, tečku. Počet přítomných je odznak v záložce.
- **Témata:** zděná mozaika karet s jemným odstínem každého tématu a podtématy jako čipy. **Jedno téma:** témata jako řada čipů nahoře, kluby jako dlaždice. Seznam je abecední, proto barvu dlaždice určuje stáří poslední aktivity: od 2025 teplá, starší tlumená, před rokem 2020 průsvitný „archiv“ s čárkovaným okrajem (po najetí se rozsvítí).
- **Klub:** diskrétní záhlaví (jeden řádek názvu, pod ním drobečková navigace se složkou a šipkami „›“, téma klubu zvýrazněné). Správci a počet příspěvků se ukážou po najetí. Uvítání je tenký proužek. Vlákna jsou okna v chytré mřížce: samostatné příspěvky malé, vlákna s odpověďmi široká, od 900 px „balíčky karet“ (vidět úvodní příspěvek a poslední odpověď, „⋯ +N“). Odpovědi jsou bubliny.
- **Stránkování klubu:** svislý sloupec v levém panelu s čísly všech stránek. Když se nevejdou, sloupec se plynule posouvá kolečkem. Šipky ⇈ ▲ jsou přilepené nahoře, ▼ ⇊ dole. Datum stránky ukáže najetí na číslo. Spodní kopie stránkování je skrytá. V chronologickém zobrazení se jmenuje „čas“ a končí nad hodinami.
- **Ovládání klubu:** Přispět, Hledat v klubu, Podle uživatele a přepínač Chronologicky/Vlákna v úzkém pruhu vedle panelu. Hledání se rozbalí doprava, psaní příspěvku je plovoucí panel.
- **Časový stroj (Chronologicky):** viz níže.
- **Oblíbené / Moje kluby:** dlaždice podle aktivity, kluby bez novinek jako tlumené pilulky, „podle témat“ jako mozaika témat.
- **Moje příspěvky:** nadpis, hledání, období a „S obrázky“ v jednom pruhu, kluby jako čipy s počtem, příspěvky jako lístky ve sloupcích (čte se shora dolů po sloupcích). Klik na lístek ho rozbalí přes celou šířku, kulatá šipka v rohu vede do vlákna.
- **Založit klub:** klidný formulář v kartě s náhledem adresy `okoun.cz/boards/…`.
- **Nastavení účtu:** stránka jako karta, pole formulářů ve stylu zbytku rozhraní.
- **Vyskakovací okna** (profil, nabídky ⋯) mají jednotný vzhled a jsou vždy navrchu.
- **Široké monitory:** od 1600 px obsah využije až 94 % šířky, vlákna tvoří mozaiku (2560 px ≈ 6 sloupců, 3440 px ≈ 8), text příspěvku zůstává čitelně úzký.
- **Obrázky, odkazy a videa:** řídí se šířkou okna vlákna. Obrázek se nezvětší nad skutečnou velikost ani nedeformuje, víc obrázků tvoří řádkovou galerii, dlouhé odkazy se zkrátí, před odkazem je značka webu. Odkaz na jiný klub je čip „#Název“ (v barvě klubu z katalogu).

## Časový stroj (režim Chronologicky)
Platí jen v chronologickém zobrazení klubu (část 26).
- **Kolečko myši je cesta časem:** dolů do minulosti, nahoru k přítomnosti. Uprostřed obrazovky je linie „teď“, kterou značí rysky na okrajích. Příspěvek na ní je ostrý a plný, vzdálenější příspěvky se zmenšují, blednou a ustupují do hloubky. Ve světlém tématu je efekt slabší.
- **Hodiny stroje** jsou pevně dole v levém panelu (na mobilu vlevo dole nad lištou). Ukazují den a hodinu příspěvku, který právě leží na linii.
- **Brány:** kde se mění hodina, je tenká čára „◷ 21 h“. Kde se mění den, je výrazná „◆ půlnoc · 7. 12.“.
- **Barva denní doby:** proužek a jemný závoj podle hodiny zápisu (noc modrá, svítání růžová, ráno zlatavá, den neutrální, odpoledne jantarová, večer fialová).
- Stránkování v levém panelu se tu jmenuje „čas“, další stránka je hlubší minulost.
- Sílu hloubky nastavíš proměnnou `--hb-cas-hloubka` (0 = vypnuto).
- Vyzkoušeno se 100 příspěvky na stránce.

## Přizpůsobení
### Hustota a režim „hutné“
- **Hustota:** jedno číslo `--hb-d` na začátku části 30. Hodnota 1 je pohodlné zobrazení, 1.2 vzdušné.
- **Režim „hutné“ (část 34)** je extrémně kompaktní a zapíná se samostatně: v části 34 přepiš `@media not all` na `@media all`. Zmenší mezery a písmo, avatar je malý čtvereček, tagline zmizí, akce se ukážou až po najetí v rohu příspěvku, ve vláknech zmizí řádek „↳ komu“, obrázky jsou menší a vypnou se animace. Na 1920 px tak vedle sebe stojí asi šest oken. Funguje i ve Firefoxu.

### Vlastní vzhled klubu
Klub si může nastavit barvu a tapetu dvěma způsoby.

**A) Zakladatel klubu: značky v záhlaví klubu.** Do uvítací zprávy klubu stačí vložit:

| Co | Co vložit do záhlaví |
|---|---|
| Barva klubu | `<a href="#vzhled-fialova">vzhled</a>` |
| Tapeta | `<img src="https://…/obrazek.jpg" alt="okoun-tapeta">` |
| Jemná (rozmazaná) tapeta | `<img src="https://…/obrazek.jpg" alt="okoun-tapeta-jemna">` |

Barvy: `tyrkys`, `modra`, `fialova`, `ruzova`, `cervena`, `oranzova`, `zlata`, `zelena`, `seda`. Barva se propíše do tlačítek, stránkování a pozadí klubu. Tapeta je za celou stránkou a karty jsou nad ní lehce průsvitné. Ve světlém tématu jsou barva i tapeta jen jemný náznak. Značky samy v záhlaví nejsou vidět. Uvidí je jen lidé, kteří mají tento styl, ostatní nic nepoznají.

> Podmínka: záhlaví musí být na stránce **rozbalené**. Okoun vkládá jeho obsah do stránky až po rozbalení, sbalený náhled je jen text. Ještě je potřeba ověřit naživo, že Okoun při ukládání záhlaví odkaz `#vzhled-…` a atribut `alt` nesmaže.

**B) Čtenář: vlastní katalog.** Na konci části 22 je šablona. Podle adresy klubu (část URL za `/boards/`) nastavíš barvu, případně tapetu, a obarví se i dlaždice klubu na hlavní stránce. Funguje vždy, nezávisle na záhlaví. Ukázkově je v ní obarvený klub „Všední dny pro asociální nuly“ na oranžovo.

Katalog obarví klub všude: jeho stránku, dlaždici na úvodní straně, v tématech i v oblíbených (i když adresa dlaždice končí `?f=…` nebo `?r=…`) a čipy s odkazem na klub v záhlavích a příspěvcích.

### Identita: ikona, nebo text
- **Ikona** (výchozí v tmavém tématu): avatar je velký a jméno tiché. Odpovědi ve vlákně mají menší avatar než úvodní příspěvek.
- **Text** (výchozí ve světlém tématu): avatary zmizí. Jméno má vlastní barvu a první písmeno jako barevný monogram. Přítomní se zobrazí jako mrak jmen. Hodí se do práce: žádné blikající GIFy.
- **Mix:** běžný avatar a jemně obarvené jméno.
- Barva jména se řídí prvním písmenem přezdívky, takže je u stejného člověka vždy stejná.
- Přepnutí: v části 24 jsou tři bloky „PRESET“. Jeden z nich zkopíruj na konec souboru a odkomentuj. Mrak jmen u Přítomných funguje v Chrome, Edge a Safari, ve Firefoxu zůstanou tečky.

### Ikona klubu
- **Zakladatel** vloží do záhlaví `<img src="https://…/ikona.png" alt="okoun-ikona">`. Na stránce klubu se ikona ukáže jako znak v hlavičce, ale jen při rozbaleném záhlaví. Jinde v Okounu ji CSS nevidí.
- **Katalog** (část 25): ke každému klubu emoji nebo obrázek podle adresy. Ikona se pak ukáže všude: na hlavní stránce, v Mých klubech, u Přítomných i v názvu klubu. Ukázkově je vyplněno pět klubů.

### Moji lidé, ztlumení, „ty“
- Část 15 a 18: seznamy přezdívek. Vlákna „mých lidí“ mají tyrkysový rám, vlákna jen ze ztlumených lidí zešednou.
- Část 27: doplň svou přezdívku a tvoje příspěvky dostanou štítek „ty“.

### Uživatelské nastavení a údaje
- Styl respektuje volbu „obrázky na výšku obrazovky“, pokud ji má uživatel zapnutou.
- **Domovská stránka v profilu** dostane u příspěvků značku webu (▶ YouTube, ◎ Instagram, 𝕏, ♫ hudba, ✎ blog…).
- **Vlastní barva jména (dobrovolná úmluva):** kdo si na konec adresy své domovské stránky v profilu přidá `#vzhled-` a barvu (tyrkys, modra, fialova, ruzova, cervena, oranzova, zlata, zelena), má tu barvu jména a jemný proužek u příspěvků, například `https://moje-stranka.cz/#vzhled-fialova`. Odkaz dál normálně funguje.
- **JÁ:** v části 27 dopiš svou přezdívku a tvoje příspěvky dostanou nenápadný štítek „ty“.
- Ostatní nastavení (počet příspěvků na stránku, panel, spodní lišta, omezení šířky) styl nevidí. Je proto napsaný tak, aby fungoval se všemi kombinacemi.

## Živé detaily a nápovědy
- **Okolní světlo:** podle času nejnovějšího příspěvku na stránce dostane pozadí světlo denní doby (noc modrá, svítání růžová, ráno zlatavá, den čistý, odpoledne jantarová, večer fialová). Ve světlém tématu jen náznak. Sílu mění `--hb-svetlo`, 0 světlo vypne.
- **Reflektor:** po najetí na okno vlákna ostatní okna ustoupí (ztmavnou a lehce se zmenší).
- **Ukazatel přečtení:** titulková lišta okna se při posouvání uvnitř okna plní zleva.
- **Přistávání:** při posouvání stránky okna a dlaždice klubů jemně vyjedou zespodu. Okna, která jsou vidět hned po načtení, se nehýbou.
- **Po najetí myší** se avatar zvětší na skutečnou velikost ikonky. Obrázek v galerii se nadzvedne, náhled videa se pomalu přiblíží a dlaždice klubu se nadzvedne. Nic kolem se přitom neposune. Efekty mají krátké zpoždění, aby při přejíždění myší nic neblikalo.
- **Nápovědy:** u času příspěvku se ukáže celé datum, u čipu odpovědi datum původního příspěvku a zkrácený odkaz se po chvíli ukáže celý.
- **Klávesnice:** nové zkratky styl přidat neumí, to by vyžadovalo JavaScript. Styl ale zvýrazní okno a příspěvek, ve kterém je fokus (reflektor funguje i při Tab). Kotvy nezapadnou pod pruh s názvem klubu. Při prvním stisku Tab, nebo po najetí na logo, se ukáže karta se zkratkami prohlížeče.

## Piktogramy
- „Reakce na“ je šipka ↳ a v čipu odpovědi zůstane jen jméno bez přesného data.
- „Vlákno“ je jen ikona vlákna, „Odpovědět“ jen šipka. Přepínač Chronologicky/Vlákna má jen ikony.
- Štítek skrytých odpovědí je „⋯ +N“. Na telefonu má spodní lišta popisek jen u aktivní položky.
- Na počítači se po najetí myší ukáže krátká nápověda. Texty zůstávají pro čtečky obrazovky.

## Jak přepínat téma
Téma se přepíná přímo v Okounu (ikona palety „Vzhled a ovládání“):
- **Tmavé** → Hlubina
- **Světlé** nebo **Tradiční** → Mělčina
- **Legacy** (staré rozhraní) a **Antisystémová** témata styl záměrně nemění (antisystémová dostanou jen rozložení, ne barvy).

Barvy se dají doladit na začátku souboru v části 1 (proměnné `--hb-*`).

## Doplněk se skriptem (volitelný, zatím odložený)
Styl umí jen měnit vzhled. Skript `okoun-kapybara-plus.user.js` umí víc a styl s ním počítá (část 36, platí jen když skript běží). Ve verzi 0.1 umí klávesy J/K (další/předchozí), Enter, N (napsat), / (hledat), ? (nápověda) a předá stylu nastavení z Okouna. Načítání ukázek z klubu na úvodní stranu je vypnuté.

Instalace: správce skriptů **Violentmonkey** (Firefox i Chrome) nebo **Tampermonkey** → nový skript → vložit obsah souboru → uložit → F5. Na Windows 7 může prohlížeč spouštění skriptů blokovat, proto je doplněk zatím odložený.

Nápady na další funkce: moderátoři a správci jako odkaz do Vzkazníku, skok na první nepřečtený, ztlumení vlákna jedním klikem, soukromé poznámky k nickům.

## Známé limity
- Časový stroj vidí jen příspěvky načtené na aktuální stránce. Pohyb do hloubky a hodiny umí Chrome, Edge a Safari, Firefox ukáže jen brány a barvy denní doby.
- Vložená videa (YouTube, X, Spotify) jsem neviděl v uložených stránkách, styl vychází ze stylů aplikace. Pokud se něco zobrazí divně, pošli uloženou stránku s videem.
- **Poměr přečtených a nepřečtených ukázat nejde.** Okoun posílá počty jen jako text a CSS neumí čísla číst ani dělit. Ukazatel nepřečtených proto ukazuje jen řád (počet číslic), ne přesný objem ani podíl z celku.
- **Hlavní stránka neukazuje, kdo zrovna píše.** Okoun do ní posílá jen název klubu, popis, počet příspěvků a čas poslední aktivity. Autoři jsou jen ve vláknech a lidé na záložce Přítomní, a CSS neumí přenést data z jedné stránky na druhou.
- **Pořadí v mozaice na širokých monitorech** jde po sloupcích shora dolů, ne po řádcích. Nejnovější vlákna jsou nahoře v prvních sloupcích a jejich teplotní barvy ukazují, co je čerstvé. Firefox umí opravdovou mozaiku, takže v něm se zachová i pořadí po řádcích.
- **Ruční „připnout / ztlumit tohle vlákno“ nejde.** CSS si nemá kam volbu uložit. Zvýraznění a ztlumení se proto řídí seznamy přezdívek v částech 15 a 18.
- **Seskupování podle klubu je přibližné.** CSS neumí řadit podle názvu, takže skupiny i barvy se řídí prvním písmenem adresy klubu. Kluby začínající stejným písmenem (třeba Fotbal a Fyzika) se proto smíchají.
- **Panel vlevo a plovoucí hledání** přesouvají prvky aplikace. Pokud se po aktualizaci Okouna něco rozjede, smaž části 12 a 13. Zbytek stylu bude fungovat dál.
- Patička je skrytá i s odkazem na podmínky použití. Kdo ji chce zpět, smaže v části 14 řádek s `.🐟-footer`.
- **Žádná přesouvatelná okna.** Bez JavaScriptu nejde okno přesouvat. „Okna“ vláken jsou karty s vlastním posuvníkem, plovoucí panely (psaní příspěvku, hledání, nápovědy) se otevírají na stálém místě.
- **Čerstvost podle pořadí, ne podle času.** CSS neumí počítat s aktuálním časem, takže „horký“ je vždy první klub nebo vlákno, i když je hodinu staré. Výjimkou jsou abecední seznamy v tématech, kde barvu určuje rok poslední aktivity.
- **Náhled je přibližný.** Styly aplikace nešlo stáhnout, takže náhled běží nad jejich zjednodušenou kopií. Na živém webu se drobnosti (odsazení příspěvku, čáry stromu vláken) mohou lišit. Potřebuje vyzkoušet naživo.
- Třídy aplikace s hashem (`🇸-…`) styl nepoužívá, takže by měl přežít aktualizace. Když autoři přejmenují obyčejné třídy (`.post`, `.row`…), část stylu přestane působit, ale nic se nerozbije.
- Vlastní posuvník u vláken může na počítači ovlivnit skok na odkazovaný příspěvek. Kdyby to vadilo, stačí smazat blok „Od tabletu: vlákno je okno…“ v části 6.
- Plnou sadu efektů mají aktuální Chrome, Edge, Firefox a Safari. Starší prohlížeče viz „Prohlížeče“.
- **Moderátoři a správci nejsou klikací.** V kódu Okouna jsou jen text, odkaz z nich udělá až skript.
- **Záhlaví tématu** (např. pravidla u Bugreports) Okoun na stránce nevykresluje, styl ho proto nemůže ukázat ani obarvit.
- **Dlaždice prvního klubu na úvodní straně** nemůže ukazovat obsah klubu – na úvodní stránce žádné příspěvky nejsou. Je proto jen o něco větší (2×2).

## Struktura souboru
Styl je rozdělený do 42 číslovaných částí, jejich seznam je na začátku `okoun-kapybara.css`. Části 1–10 jsou základ (barvy, typografie, hlavní prvky), 11–42 jednotlivé stránky a funkce. Každou funkční část jde smazat samostatně, zbytek bude fungovat dál.

## Historie
- **1.0** – drobečková navigace, Témata, téma klubu, Moje příspěvky, Novinky, Nastavení účtu, stránkování jako posuvný sloupec s čísly, čipy odkazů na kluby, počet přítomných v záložce, oprava menu v panelu, kompatibilita s Chrome 109 a Firefox 115, závěrečné sjednocení.
- **0.2** – svislý panel vlevo, plovoucí hledání, galaxie přítomných, balíčky karet, média v oknech, široké monitory, bento úvodní strana, časový stroj, piktogramy, živé detaily, hutné zobrazení, pruh s ovládáním klubu.
- **0.1** – Hlubina/Mělčina, dlaždice klubů, vlákna jako okna, bubliny odpovědí.
