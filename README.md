# Okoun · Hlubina

Uživatelský styl pro novou verzi Okouna (kapybara.okoun.cz). Styl mění jen vzhled, nic neukládá a nic nikam neposílá. Volitelný skript přidává plovoucí okna a další funkce.

**Verze 1.8** · soubory:
- `okoun-kapybara.user.css` – styl pro Stylus s **automatickými aktualizacemi** (doporučeno)
- `okoun-kapybara.css` – stejný styl jako prostý CSS (pro ruční vložení jinam)
- `okoun-kapybara-plus.user.js` – volitelný doplněk se skriptem: plovoucí okna, plovoucí video, rozepsané odpovědi, paleta příkazů, opu (viz níže)
- `okoun-kapybara-site.user.js` – samostatný skript 📡 Sítě: čtečka Mastodonu, Bluesky, Lemmy a RSS v plovoucím okně (viz níže)
- `okoun-kapybara-ai.user.js` – samostatný doplněk **AI agent** v plovoucím okně (viz níže)
- `okoun-kapybara-mapa.user.js` – samostatný skript 🗺 **Mapa**: místa, která okouni vložili do příspěvků, na OpenStreetMap přímo v Okounovi (viz níže)
- `nahled/` – náhledy jednotlivých stránek

## Instalace (aktualizuje se sám)
1. Do prohlížeče nainstaluj rozšíření **Stylus** (Chrome, Edge, Firefox).
2. Otevři odkaz https://raw.githubusercontent.com/trendspotter/okoun-cz/main/okoun-kapybara.user.css – Stylus sám nabídne instalaci. Klikni **Instalovat styl**.
3. Obnov Okouna (F5).

Hotovo. Stylus si nové verze stahuje sám (zhruba jednou denně). Hned teď: ikona Stylusu → **Spravovat** → **Zkontrolovat aktualizace** (nebo u stylu ikona ↻).

**Přecházíš ze staršího, ručně vloženého stylu?** Ten se sám neaktualizuje. Ve Stylusu → **Spravovat** u starého stylu „Okoun…“ klikni **Smazat** a pak nainstaluj podle kroku 2. (Oba najednou zapnuté nenechávej, styl by se uplatnil dvakrát.)

Pokud se místo nabídky jen zobrazí text stylu, zkontroluj, že je Stylus zapnutý, a stránku s odkazem obnov (F5).

Pokud by Okoun jednou nabídl vlastní pole pro CSS (Nastavení → Zobrazení), stačí tam vložit obsah `okoun-kapybara.css`. Styl funguje i tehdy, když se načte dřív než styly Okouna.

## Prohlížeče
- **Aktuální Chrome, Edge, Firefox, Safari:** všechno.
- **Chrome 109 (poslední pro Windows 7):** rozvržení, dlaždice, okna, levý panel i pruh s ovládáním fungují. Neumí míchat barvy, jemná průsvitná podbarvení jsou nahrazená plnou nebo žádnou barvou. Chybí pohybové efekty vázané na rolování (hodiny časového stroje, přistávání, ukazatel přečtení).
- **Firefox 115 ESR (Windows 7):** barvy v pořádku, ale neumí `:has()`. Chybí balíčky karet, brány v časovém stroji, okolní světlo, reflektor, zvýraznění vláken podle nicků a obarvení dlaždic v tématech podle stáří. Ovládání klubu zůstává na původním místě místo svislého pruhu. Pohybové efekty chybí.

## Koncepce
- **Žádné dlouhé seznamy.** Kluby, témata, novinky, oblíbené i vlastní příspěvky jsou dlaždice a karty v mozaice. Vlákna jsou „okna“.
- **Ovládání vlevo, pevně.** Na počítači (od 1200 px, s myší) je hlavička svislý panel: menu, logo, ikony, stránkování, účet. Hned vedle je úzký pruh s ovládáním klubu. Nic z toho při rolování nemizí a nic neplave uprostřed obrazovky.
- **Plovoucí panely tam, kde šetří místo:** hledání nahoře vpravo (se skriptem přetažitelné kamkoli, 📌 zpět), psaní příspěvku, nápovědy, vyskakovací okna.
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

## Návod: vlastní barvy a obrázky – kdo, kam a co vložit
Grafiku si může přizpůsobit **zakladatel klubu** (pro všechny čtenáře, kteří mají tento styl), **každý uživatel** (svůj podpis) a **čtenář** (jen pro sebe, v souboru stylu). Nic z toho ostatním lidem bez stylu nevadí – značky jsou neviditelné.

| Kdo | Kam | Co vložit | Co se stane |
|---|---|---|---|
| Zakladatel | uvítací zpráva (záhlaví) klubu | `<a href="https://kapybara.okoun.cz/#vzhled-fialova">vzhled</a>` | barva klubu (tlačítka, stránkování, pozadí) |
| Zakladatel | záhlaví klubu | `<img src="https://…/tapeta.jpg" alt="okoun-tapeta">` | tapeta za celou stránkou klubu |
| Zakladatel | záhlaví klubu | `<img src="https://…/tapeta.jpg" alt="okoun-tapeta-jemna">` | rozmazaná, decentní tapeta |
| Zakladatel | záhlaví klubu | `<img src="https://…/ikona.png" alt="okoun-ikona">` | znak klubu v hlavičce |
| Uživatel | Nastavení → Profil → domovská stránka | adresa s koncovkou `#vzhled-zelena`, např. `https://muj-web.cz/#vzhled-zelena` | tvoje jméno a proužek u příspěvků v té barvě |
| Čtenář | `okoun-kapybara.css`, část 22 | řádek s adresou klubu a barvou/tapetou (šablona je připravená) | klub obarvený všude: stránka, dlaždice, oblíbené, čipy odkazů |
| Čtenář | `okoun-kapybara.css`, část 25 | emoji nebo obrázek k adrese klubu | ikona klubu všude v Okounu |
| Čtenář | `okoun-kapybara.css`, části 15 a 27 | přezdívky „mých lidí“, vlastní přezdívka | rámeček u jejich vláken, štítek „ty“ u tvých příspěvků |

Barvy pro `#vzhled-…`: `tyrkys`, `modra`, `fialova`, `ruzova`, `cervena`, `oranzova`, `zlata`, `zelena` (u klubu i `seda`). Obrázky musí být na veřejné adrese `https://`. Značky v záhlaví klubu fungují, jen když je záhlaví na stránce rozbalené (Okoun ho vkládá až po rozbalení). Podrobnosti jsou v kapitole Přizpůsobení níže.

## Přizpůsobení
### Hustota a režim „hutné“
- **Hustota:** jedno číslo `--hb-d` na začátku části 30. Hodnota 1 je pohodlné zobrazení, 1.2 vzdušné.
- **Režim „hutné“ (část 34)** je extrémně kompaktní a zapíná se samostatně: v části 34 přepiš `@media not all` na `@media all`. Zmenší mezery a písmo, avatar je malý čtvereček, tagline zmizí, akce se ukážou až po najetí v rohu příspěvku, ve vláknech zmizí řádek „↳ komu“, obrázky jsou menší a vypnou se animace. Na 1920 px tak vedle sebe stojí asi šest oken. Funguje i ve Firefoxu.

### Vlastní vzhled klubu
Klub si může nastavit barvu a tapetu dvěma způsoby.

**A) Zakladatel klubu: značky v záhlaví klubu.** Do uvítací zprávy klubu stačí vložit:

| Co | Co vložit do záhlaví |
|---|---|
| Barva klubu | `<a href="https://kapybara.okoun.cz/#vzhled-fialova">vzhled</a>` |
| Tapeta | `<img src="https://…/obrazek.jpg" alt="okoun-tapeta">` |
| Jemná (rozmazaná) tapeta | `<img src="https://…/obrazek.jpg" alt="okoun-tapeta-jemna">` |

Barvy: `tyrkys`, `modra`, `fialova`, `ruzova`, `cervena`, `oranzova`, `zlata`, `zelena`, `seda`. Barva se propíše do tlačítek, stránkování a pozadí klubu. Tapeta je za celou stránkou a karty jsou nad ní lehce průsvitné. Ve světlém tématu jsou barva i tapeta jen jemný náznak. Značky samy v záhlaví nejsou vidět. Uvidí je jen lidé, kteří mají tento styl, ostatní nic nepoznají.

> Okoun v záhlaví odmítne odkaz začínající `#` („nepovolené hodnoty atributů“), proto je potřeba celá adresa `https://kapybara.okoun.cz/#vzhled-BARVA`. Ověřeno naživo: tapeta i barva fungují.
>
> Podmínka: záhlaví musí být na stránce **rozbalené**. Okoun vkládá jeho obsah do stránky až po rozbalení, sbalený náhled je jen text.

**B) Čtenář: vlastní katalog.** Na konci části 22 je šablona. Podle adresy klubu (část URL za `/boards/`) nastavíš barvu, případně tapetu, a obarví se i dlaždice klubu na hlavní stránce. Funguje vždy, nezávisle na záhlaví. Ukázkově je v ní obarvený klub „Všední dny pro asociální nuly“ na oranžovo.

Katalog obarví klub všude: jeho stránku, dlaždici na úvodní straně, v tématech i v oblíbených (i když adresa dlaždice končí `?f=…` nebo `?r=…`) a čipy s odkazem na klub v záhlavích a příspěvcích.

### Identita: ikona, nebo text
- **Ikona** (výchozí v tmavém tématu): avatar je velký a jméno tiché. Odpovědi ve vlákně mají menší avatar než úvodní příspěvek.
- **Text** (výchozí ve světlém tématu): avatary zmizí. Jméno má vlastní barvu a první písmeno jako barevný monogram. Přítomní se zobrazí jako mrak jmen. Hodí se do práce: žádné blikající GIFy.
- **Mix:** běžný avatar a jemně obarvené jméno.
- Barva jména se řídí prvním písmenem přezdívky, takže je u stejného člověka vždy stejná.
- Přepnutí: v části 24 jsou tři bloky „PRESET“. Jeden z nich zkopíruj na konec souboru a odkomentuj. Mrak jmen u Přítomných funguje v Chrome, Edge a Safari, ve Firefoxu zůstanou tečky.

### Ikona klubu
- **Automaticky:** klub, který nemá vlastní ikonu, dostane piktogram podle slov v adrese – „kocky“ → 🐈, „linux“ → 🐧, „ekologie“ → 🌿, „prace“ → 💼, „programovani“ → 💻, „knihou“ → 📚 a asi 40 dalších témat. Je to obyčejný slovník v CSS (část 25 B2), žádná umělá inteligence, takže se občas trefí vedle. Pak stačí klub zapsat do katalogu – ruční zápis vždy vyhraje.
- **Záložní ikona:** když slovník nic nenajde, klub dostane jednu z 52 nenápadných záložních ikon (🔹 🌙 🍀 🪐 🦉 🫧 …). CSS neumí skutečnou náhodu, proto se ikona vybírá podle prvních dvou písmen adresy klubu – působí náhodně, ale je stálá, takže si ji zapamatujete. Pořadí přednosti: katalog → slovník → záloha (část 25 B3).
- **Zakladatel** vloží do záhlaví `<img src="https://…/ikona.png" alt="okoun-ikona">`. Na stránce klubu se ikona ukáže jako znak v hlavičce, ale jen při rozbaleném záhlaví. Jinde v Okounu ji CSS nevidí.
- **Katalog** (část 25): ke každému klubu emoji nebo obrázek podle adresy. Ikona se pak ukáže všude: na hlavní stránce, v Mých klubech, u Přítomných i v názvu klubu. Ukázkově je vyplněno pět klubů.

### Moji lidé, ztlumení, „ty“
- Část 15 a 18: seznamy přezdívek. Vlákna „mých lidí“ mají tyrkysový rám, vlákna jen ze ztlumených lidí zešednou.
- Na skrývání a tlumení konkrétních lidí je lepší **vlastní funkce Okouna**: × u příspěvku → *Utlumit příspěvky uživatele*, *Ignorovat* nebo *Blokovat*. Funguje všude a pamatuje si to účet. Seznam ztlumených v části 18 je jen záložní řešení.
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
- **Po najetí myší** se obrázek v galerii se nadzvedne, náhled videa se pomalu přiblíží a dlaždice klubu se nadzvedne. Nic kolem se přitom neposune. Efekty mají krátké zpoždění, aby při přejíždění myší nic neblikalo.
- **Nápovědy:** u času příspěvku se ukáže celé datum, u čipu odpovědi datum původního příspěvku a zkrácený odkaz se po chvíli ukáže celý.
- **Klávesnice:** nové zkratky styl přidat neumí, to by vyžadovalo JavaScript. Styl ale zvýrazní okno a příspěvek, ve kterém je fokus (reflektor funguje i při Tab). Kotvy nezapadnou pod pruh s názvem klubu. Při prvním stisku Tab, nebo po najetí na logo, se ukáže karta se zkratkami prohlížeče.

## Piktogramy
- „Reakce na“ je šipka ↳ a v čipu odpovědi zůstane jen jméno bez přesného data.
- „Vlákno“ je jen ikona vlákna, „Odpovědět“ jen šipka. Přepínač Chronologicky/Vlákna má jen ikony.
- Štítek skrytých odpovědí je „⋯ +N“. Na telefonu má spodní lišta popisek jen u aktivní položky.
- Na počítači se po najetí myší ukáže krátká nápověda. Texty zůstávají pro čtečky obrazovky.

## Tisk a čistý režim
- **Tisk (Ctrl+P, nebo 🖨 v pruhu klubu se skriptem):** na papír nebo do PDF jde jen obsah – název klubu, drobečky a příspěvky jako čistý černobílý text. Bez panelů, tlačítek a pozadí. Hutně: bez avatarů, „Reakce na X“ na řádku se jménem, jemné tenké linky. U každého příspěvku drobné šedé datum a čas, za odkazem jeho adresa. Obrázky vlevo, text je obtéká, kolem bílý okraj; text vždy přes celou šíři stránky (na výšku i na šířku).
- **Směr čtení:** nahoře šipka „▲ novější nahoře · ↓ uvnitř vlákna se čte shora dolů“ (v chronologickém pohledu „čti odspodu nahoru“), dole „▼ starší pokračují na další straně“.
- **Obrázky** v tisku dostanou rozumnou velikost (nejvýš asi polovina stránky, víc obrázků v jednom příspěvku jako menší náhledy vedle sebe) a nerozdělí se mezi dvě stránky.
- **Videa** se netisknou. Místo přehrávače je řádek „▶ video (v tisku není)“ s názvem a adresou.
- **Čistý režim (C, se skriptem):** stejná úprava přímo na obrazovce – hodí se ke klidnému čtení a ke kopírování textu bez „bordelu“ kolem. Vypne se znovu klávesou C, Esc nebo tlačítkem vpravo nahoře.
  - **Jako scénář:** na obrazovce (od 760 px) stojí jméno a čas na levém okraji, text teče vpravo – čte se jako dialog. V tisku zůstává úsporné řazení pod sebou.
  - **◐ Papír (klávesa O):** bílý → sépiový (teplý, šetří oči) → noční (tmavě šedý s krémovým písmem). Volba se pamatuje.
  - **⧉ Zkopírovat jako text:** celá stránka do schránky jako čistý text („Jméno (čas) ↳ reakce na X:“ a pod tím text; obrázky a videa jako adresy). Najdete ho i v paletě Ctrl+K.

## Jak přepínat téma
Téma se přepíná přímo v Okounu (ikona palety „Vzhled a ovládání“):
- **Tmavé** → Hlubina
- **Světlé** nebo **Tradiční** → Mělčina
- **Legacy / „Zapškle konzervativní“** (staré rozhraní) a **Antisystémová** témata styl záměrně nemění (antisystémová dostanou jen rozložení, ne barvy). Ve starém vzhledu dostanou střídmý styl jen **prvky skriptu a doplňků**: tlačítka (⏳ 🖨 🖼 🕸 😄 🐟 ✦ 📡 🗺) stojí v jedné řadě malých čtverečků pod stránkováním, okna, paleta, nápověda, síť a kolečka sbalených oken mají barvy starého Okouna (oranžová, bílá). Funkce, které mění rozvržení (levý panel, okno psaní, hledání, sbalování vláken do lišt, tváře na titulce, Magické oko, vlastní pořadí Oblíbených), skript ve starém vzhledu nezapíná.

Barvy se dají doladit na začátku souboru v části 1 (proměnné `--hb-*`).

## Doplněk se skriptem (volitelný) – verze 0.5
Styl umí jen měnit vzhled. Skript `okoun-kapybara-plus.user.js` přidává to, co CSS neumí: věci, které se dají chytit a posunout, a věci, které si je potřeba pamatovat. Bez stylu skript funguje, ale jeho prvky nebudou mít vzhled. Styl bez skriptu funguje beze změny.

### Co umí
| Funkce | Jak se ovládá |
|---|---|
| **Vlákno jako plovoucí okno** | Najeď na vlákno → 📌 vpravo nahoře (nebo klávesa **P**). Okno chytíš za záhlaví a přesuneš, za pravý dolní roh zvětšíš. **–** ho sbalí do lišty, **×** ho vrátí na místo. Na původním místě zůstane tenký „stín“ s tlačítkem *vrátit sem*. |
| **Připnutá vlákna se pamatují** | Okno, které necháš viset, se při příští návštěvě stránky otevře zase na stejném místě a ve stejné velikosti. Připnuté vlákno z jiné stránky je v liště jako čárkovaná položka – klik tě na něj přenese. |
| **Okno vpředu a vzadu** | Okno, se kterým jsi pracoval naposledy, má výraznější stín a barevnou linku v záhlaví. Ostatní jsou o kousek „vzadu“. Klik kamkoli do okna ho dá dopředu. |
| **Plovoucí video** | Najeď na video → ⧉ (nebo **V**). Video se odpojí do okénka v rohu, hraje dál a ty můžeš číst vlákno. Okénko jde přesunout i zvětšit (úchyt v rohu), ↩ ho vrátí. Když rozehrané video odroluje nahoru z obrazovky, samo se zmenší do rohu, a když se k němu vrátíš, zase zapadne na své místo. |
| **Rozepsané odpovědi v oknech** | U každého příspěvku je ✎ (nebo **R**). Otevře se plovoucí okno s konceptem odpovědi. Konceptů může být víc najednou, text se průběžně ukládá a přežije přechod na jinou stránku i zavření prohlížeče. **Vložit do Okouna** otevře oficiální odpověď na ten příspěvek a text do ní vloží – **odesíláš vždy ty sám** tlačítkem Okouna. Koncept pak zahoď ×. |
| **Lišta** | Sbalená okna, koncepty a připnutá vlákna z jiných stránek. Na počítači svislý sloupec u pravé hrany okna vpravo dole, jméno se ukáže po najetí (vyjede doleva). Kolečko: písmeno autora (barva podle jména), prsten = nálada vlákna, číslo = počet reakcí, oranžové +N = nové reakce od chvíle, kdy jsi vlákno sbalil; přerušovaný okraj = vlákno z jiné stránky. Na menší obrazovce řada dole. |
| **Paleta příkazů** | **Ctrl+K** (nebo **G**): napiš kousek názvu klubu (bez diakritiky, stačí i „vdpan“) a Enter. Najde kluby, které jsi kdy viděl, stránky z menu, připnutá vlákna, koncepty a příkazy. Často navštěvované kluby jsou výš. |
| **Vlastní rozložení Oblíbených** | V Oblíbených (Podle aktivity) tlačítko **⇅ Uspořádat** → dlaždice přetahuješ myší (nebo Alt+šipky) → **Hotovo**. ↺ vrátí pořadí podle aktivity. Nově přidané oblíbené kluby se zařadí za tvoje rozložení. |
| **Stroj času** | Na stránce klubu ⏳ v pruhu ovládání (nebo **T**). Posuvník s osou *teď · den · týden · měsíc · rok · 5 let · 20 let* – blízká minulost jde jemně, dávná zhruba. Táhneš a vidíš datum, pustíš a jsi tam. Dál rychlé skoky (úplný začátek, konkrétní datum), **↩ Zpět, kde jsem byl** (vrátí i na stejné místo na stránce) a **⏭ Teď**. **[** a **]** listují starší / novější stránkou. |
| **Jsi v minulosti** | Když neprohlížíš nejnovější příspěvky, visí nahoře uprostřed jantarová pilulka s datem a tlačítky *zpět* a *teď*. Okraje obrazovky dostanou jemnou teplou patinu – čím hlouběji v historii, tím o kousek výraznější. |
| **Levý panel** | Na horní hraně panelu je malé ovládání: **‹** panel sbalí k okraji (zůstane tenký jazýček; najetím panel vyjede přes obsah, kliknutím se vrátí) a **⧉** ho uvolní jako plovoucí – celý sloupec (panel, pruh klubu, stránkování) chytíš za úchyt ⋮ ⋮ a přesuneš, spodním úchytem měníš výšku. **📌** ho zase připne k okraji. Klávesa **B** sbalí / rozbalí. Rozepsaný příspěvek zůstane vidět i při sbaleném panelu. |
| **Tisk a čistý režim** | 🖨 v pruhu klubu vytiskne nebo uloží PDF. **C** zapne čistý režim: tiskový vzhled na obrazovce jako scénář (jména na okraji), papír bílý / sépiový / noční (**O**), tlačítko ⧉ zkopíruje stránku jako text. |
| **Nahrát obrázek** 🖼 / **U** | Plovoucí okno pro opu.peklo.biz. Karta *Nahrát*: obrázky přetáhneš, vybereš, vložíš Ctrl+V, nebo zadáš adresu obrázku z internetu (i přetažením obrázku z jiného webu). Před nahráním jde zvolit *Velikost* (původní, 480, 640, 960, 1200 px – zmenšuje se přímo v prohlížeči) a *Formát* (auto, JPG, PNG). *Vkládat jako*: obrázek, náhled odkazující na plný obrázek, nebo jen odkaz. U každého obrázku: *Vložit*, *Odkaz*, *HTML*, *Náhled* a × (odebere jen z historie okna). Zaškrtnuté jde vložit nebo zkopírovat najednou. Karta *Moje galerie* ukáže tvé obrázky na opu (musíš být na opu přihlášený): klik = vložit, Shift+klik = zkopírovat odkaz. Historie okna drží 40 obrázků. |
| **Obrázky z opu v editoru** | Pod polem pro psaní příspěvku je panel *Obrázky z opu*: velké tlačítko *⬆ Nahrát z počítače* (nebo přetáhni soubory myší na panel) obrázek nahraje a rovnou vloží na místo kurzoru. Karty *🕘 Nedávné* a *🖼 Moje galerie* ukazují řadu velkých náhledů – klik vloží, Shift+klik zkopíruje odkaz. *Vkládat jako* volí obrázek / náhled / odkaz, *⧉ Velké okno* otevře celé okno opu, ▾ náhledy schová. V okně psaní jsou tlačítka Okouna větší a s popisky; nástroje skriptu (stroj času, tisk) se při psaní schovají. |
| **Sbalit vlákna** ▁ / ▤ / **L** | Každé vlákno má v rohu ▁: sbalí ho do úzké lišty (autor, čas, první řádek, počet příspěvků). Klik na lištu ho zase rozbalí. ▤ v pruhu klubu nebo klávesa L sbalí / rozbalí všechna vlákna najednou. Stav se pamatuje. Není to skrytí (× Okouna) – vlákno zůstává na stránce. |
| **Tváře klubu** (titulní strana) | Hlavní dlaždice „živě teď“ ukáže, kdo v klubu psal naposledy: největší ikona = poslední, pak 2 menší a 4 nejmenší. Po najetí myší se ikona otočí jako karta a na rubu je útržek jejího posledního příspěvku (u největší delší, u nejmenších pár slov; s vypnutými animacemi se rub jen prolne). Příspěvek jen s fotkou ukáže náhled fotky, video se nepřehrává – ukáže se náhled (u YouTube jeho obrázek) se symbolem ▶. NSFW zůstává rozmazané. Tečka v rohu = psal(a) v posledních 10 minutách. Skript si čte první stránku klubu nejvýš jednou za 2 minuty (dřív jen když se v klubu objeví nový příspěvek) a jen když je karta vidět. Vypnout: `tvare: false`. |
| **Síť klubů** 🕸 / **S** | V pruhu klubu 🕸 (nebo klávesa S, nebo Ctrl+K) otevře plovoucí okno se sítí příbuzných klubů. Vazby: odkazy na jiné kluby v záhlaví klubu (plná čára = odkazují na sebe navzájem, čárkovaná se šipkou = jedním směrem) a struktura témat (čtverečky nahoře: Diskuze › Cestování › …, kluby ve stejném tématu kolem, sousední témata s jejich nejživějšími kluby). Síť se zahušťuje i sama z toho, co se v klubech děje: **společní pisatelé** (široká zlatá čára, čím víc lidí píše v obou klubech, tím silnější) a **zmínky v příspěvcích** (tečkovaná čára se šipkou, když lidé v příspěvcích odkazují na jiný klub). Velikost kruhu = počet příspěvků, prstenec = čerstvost, tlumené = spí 90+ dní. Najetí zvýrazní sousedy, klik otevře klub a síť se přestaví kolem něj. Kolečko zoom, tažení posun, tažením uzel přišpendlíš (dvojklik pustí). Přepínače odkazy / témata / lidé, ⤢ vejít se, ⟳ načíst znovu, 📌 výchozí poloha. Skript čte stránky klubů postupně (nejvýš 24 při otevření) a pamatuje si je 24 h. Zakladatelé: síť roste z odkazů, které vložíte do záhlaví. **Hlubina (od 1.27):** skript čte příspěvky klubu i do minulosti – nejnovější stránku a pak stále starší (1 strana za 1,5 s, 30 stran na jedno otevření, tlačítko ⏬ hlouběji přidá dalších 30, nejvýš 400 stran; potom přečte i 8 stran z každého z 8 nejbližších klubů, takže přibudou vazby mezi sousedy navzájem; příště pokračuje, kde skončil; počítají se i adresy napsané jako text). Z každého příspěvku si bere jen součty: kdo ho napsal, na koho reaguje („Reakce na…“), na které kluby a weby odkazuje. Nahoře v okně je stav (kolik stran, příspěvků, kam do minulosti). Nové vrstvy: **👤 okouni** – malá kolečka pod klubem = kdo tu nejvíc píše (velikost = počet příspěvků), růžové čáry = kdo na koho reaguje (tloušťka = kolikrát), tečkované = kam odkazuje a kde jinde píše; klik = jeho poslední příspěvek v klubu. **🌐 weby** – kosočtverce vpravo = další místa mimo Okoun, na která se v klubu odkazuje (YouTube, Wikipedie, zprávy…); klik otevře web v nové kartě. Zmínky klubů i „společní pisatelé“ teď počítají s celou přečtenou historií. ⟳ zapomene i přečtenou historii. |
| **Emoce v příspěvcích** 😄 / **E** | Škála vychází z Plutchikova kola emocí: radost 😄 (žlutá), přátelství 🤝 (světle zelená), láska ❤ (růžová), nadšení ⚡ (oranžová), překvapení 😮 (tyrkysová), ironie 😏 (šedomodrá), smutek 😢 (modrá), strach 😨 (zelená), hněv 😠 (červená), znechucení 🤢 (fialová). **Tóny ploch (výchozí):** text příspěvku má jemný podklad v barvě emoce, čím silnější, tím sytější; **odpověď** přebírá od rodiče nádech, ze kterého vzešla (přechod z barvy rodiče do své), a i věcná odpověď na emotivní příspěvek dostane slabou „ozvěnu“; štítek „↳ jméno“ má barvu rodičovy emoce. Celé **vlákno** s převládající emocí (aspoň 2 emotivní příspěvky) má ve vrchu jemný opar této barvy. V **chronologickém zobrazení** nese brána hodiny barevnou linku a náladu té hodiny („21 h · ☀ radost“). Styl se přepíná v panelu nálady: **Tóny ploch / Záře u jmen / Obojí**. Ve stylu záře svítí kolem ikonky autora (a kolem písmen jména) **záře v barvě emoce**; tváře na Přítomných a na titulce září vždy. Legenda barev je na Přítomných pod pultem a v panelu nálady. U jména je navíc štítek s názvem emoce – **klik na štítek** nechá vidět jen příspěvky s touto emocí. Čte se z emoji i psaných smajlíků (:-) <3 :( xD ;) :O), srdíček, typických slov (haha, bohužel, fuj, sakra…), vykřičníků !! / !!! a psaní VELKÝMI. Citace se nepočítají. Síla 1–3 čárky. Najetí na štítek ukáže, co ten člověk prožívá na celé stránce. Tlačítko v pruhu klubu = nálada stránky: kolik příspěvků s jakou emocí, kdo nejvíc prožívá, klik na emoci nechá vidět jen její příspěvky. E skryje / ukáže. **Emoční paměť:** skript si 6 hodin pamatuje emoci posledního příspěvku každého okouna, kterého viděl (klub, který čteš, i stránky načtené pro tváře a Magické oko); novější příspěvek bez emoce starou záři smaže. **Série a zvyk:** tři a víc stejných piktogramů za sebou (😂😂😂, ❤️❤️❤️), dlouhé :-)))) / xDDD / hahahaha nebo !!!!! sílu zvednou. **Zvyk autora** se počítá jen z otevřené stránky a nikam se neukládá: kdo tu dává stejnou emoci skoro do každého příspěvku, tomu se o stupeň ubere, kdo je jinak věcný a najednou se rozjede, tomu se přidá. Najetí na štítek to řekne. Skript si 24 h vede **deník emocí po klubech** (klub, čas, značka emoce a síla – žádné jméno, žádný text). **Nálady klubů:** z deníku se počítá nálada každého klubu za 24 h a u názvu klubu v seznamech (titulka, Oblíbené, panel) je s nadsázkou jako počasí: ☀ jasno / řehot až do noci, 🌈 duha / líbánky, 🌤 pohoda, 🔥 teplo / vře to, ⚡ blýská se / padají čelisti, 🌫 mlhavo / sarkasmus se dá krájet, 🌧 prší / slzavé údolí, 🌪 větrno / panika na palubě, ⛈ bouřky / lítají židle, 💨 nevlídno / ohrnuté nosy. **W** (nebo Ctrl+K → „nálady“, nebo tlačítko v panelu nálady) otevře **🌦 Předpověď nálad** – kluby seřazené podle síly nálady. Kluby s omezeným vstupem se nepočítají. Vypnout: `emoce: false`. |
| **🐟 Akvárium – videokonference okounů** / **A** | Živá debata ve stylu *fishbowl* přes [Jitsi Meet](https://jitsi.org/) nebo [VDO.Ninja](https://vdo.ninja/) (obojí open source a zdarma). Mísa je kulaté akvárko s vydutým sklem – okouni (účastníci) v něm plavou jako ryby, uprostřed jsou zvětšení, u kraje sklo tváře zkresluje. **Snadný start:** kdo chce diskusi, klikne v pruhu klubu na 🐟, napíše **název seance** (např. „Páteční debata“) a stiskne velké tlačítko **＋ Založit akvárium**; skript vytvoří místnost a vloží pozvánku s klikacím odkazem do nového příspěvku (odeslat musíš ty). U příspěvku s pozvánkou se objeví karta s názvem seance a tlačítkem **▶ Připojit se** – stejně funguje i obyčejné kliknutí na odkaz (Ctrl+klik otevře odkaz normálně). Otevře se nejdřív **předsíň**: název seance, náhled kamery a měřák mikrofonu, „Vstoupíš jako TVŮJ_NICK“ (okounská přezdívka se vyplní sama, jde změnit) a volba **👂 Poslouchat / 🎙 Mluvit**. Po „▶ Vstoupit do akvária“ se otevře plovoucí okno: vlevo hovor jako mřížka **4 okének**, vpravo **mísa** – uvnitř 4 židle pro mluvčí, jedna má zůstat volná, kolem posluchači. Kdo chce mluvit, sedne si na volnou židli (zapne se mu mikrofon a před jménem má 🎙); když je plno, zvedne ruku ✋ a nejdéle sedící dostane upozornění, ať uvolní místo. Posluchačům skript mikrofon hlídá vypnutý. Mluvící svítí. Server jde zvolit v panelu (výchozí meet.jit.si – tam se zakladatel místnosti musí přihlásit a vložené hovory mohou být omezené; jiné veřejné servery např. meet.ffmuc.net). Když prohlížeč nebo Okoun vložení nepustí, nabídne se hovor v novém okně. **VDO.Ninja** (odkaz `https://vdo.ninja/?room=…`) nepotřebuje účet ani server uprostřed, obraz jde přímo mezi okouny – hodí se pro malé akvárium do 6–8 lidí. Stav mísy (židle, ruka) si skripty posílají datovým kanálem VDO.Ninja, takže mísa funguje stejně. **Kombinace:** v panelu zakládání je zaškrtnuté „přidat záložní cestu“ – pozvánka pak má odkaz na Jitsi i na VDO.Ninja se stejným názvem místnosti a karta ukáže druhé tlačítko „nebo přes VDO.Ninja“. (Okouni v různých službách se navzájem neslyší – záloha je pro případ, že první služba nejde.) Odkazy na **Zoom** dostanou jen kartu „Otevřít Zoom“ – Zoom do stránky vložit nejde. Inspirace: Stooa (open-source fishbowl na Jitsi). Vypnout: `akvarium: false`. |
| **👁 Magické oko Okouna** (stránka Přítomní) | Stránka Přítomní: naposledy aktivní uprostřed s největším čtvercem, kolem něj stále menší čtverce na všechny strany, přitažených ke středu. Rámeček má barvu klubu, kde člověk právě je (šedý = jinde na Okounu, bez rámečku = jen se rozhlíží). Nahoře souhrn (kolik lidí, v kolika klubech, nejživější klub), dole štítky klubů – najetí zvýrazní jejich lidi. Dva naposledy aktivní jsou vedle sebe v největší velikosti, dalších 6 o stupeň menších, dalších 12 ještě menších, dalších 24 malých a všichni ostatní v nejmenší úrovni 5; když je přítomných hodně, všechny velikosti se úměrně zmenší, aby se blok vešel a blok se rozkládá do obdélníku podle tvaru okna, s nepravidelným okrajem a gravitací ke středu. Prvních dvacet tváří (2 · 6 · 12) se po najetí otočí a na rubu ukáže výstřižek posledního příspěvku (fotka jako náhled, video jen obal s ▶). Skript kvůli tomu čte nejvýš 6 stránek klubů za 3 minuty. **Klik na tvář skočí na aktuální příspěvek toho člověka v klubu, kde právě je** (trvalý odkaz Okouna na příspěvek ve vlákně). Když ho skript ještě nemá načtený, stáhne nejnovější stránku klubu a najde ho; když tam člověk jen čte, otevře klub na nejnovějších příspěvcích. Kdo není v žádném klubu, vede klik na jeho poslední známý příspěvek, jinak na kartu profilu. Ctrl+klik nebo prostřední tlačítko = v nové kartě, Shift+klik = okounská karta profilu. **Pult pod blokem:** štítky míst jsou přepínače (klik = přidat do výběru, dvojklik = jen tento; podbarvení = podíl lidí, tepající tečka = někdo tam je právě teď), časové okno 5 min / 15 min / 1 h / 3 h / vše, hledání přezdívky, počitadlo „zobrazeno N z M“ a přepínač rozložení ◎ podle času / ◔ podle klubů (každé místo dostane svou výseč). Když je vybrané jedno místo, ukáže se jeho karta se seznamem lidí a odkazem do klubu. Čísla v souhrnu nahoře vybírají celé skupiny (v klubech / jinde / rozhlíží se). Výběr si skript pamatuje. **Živé oko:** každých 30 s (jen když je karta vidět) si skript stáhne čerstvý seznam přítomných; kdo zůstal, plynule doplave na nové místo a velikost, kdo přišel, vyroste se zelenou vlnou, kdo odešel, tiše zmizí. Pod blokem je výpis **◉ živě** za posledních 15 minut – jen **příchody do klubů**, seskupené podle klubů: název klubu je odkaz do klubu (s počtem lidí, kteří tam teď jsou), u něj ＋ kdo přišel, → kdo se sem přesunul z jiného klubu; klik na přezdívku skočí na její aktuální příspěvek. Odchody se nevypisují (tvář jen zmizí). Velikost se při malé změně nemění, aby blok neposkakoval. **Emoce jako filtr:** legenda emocí pod pultem je klikací – klik na emoci (nebo na ☀ dobrá nálada = radost, láska, přátelství, nadšení) nechá vidět jen okouny, kteří ji právě prožívají; čísla u emocí říkají kolik jich je. Řádek nad legendou říká, u kolika okounů záře svítí a kolik posledních příspěvků oko zná (skript čte nejvýš 6 stránek klubů za 3 minuty). Vypnout: `pritomni: false`. |
| **Rozbité obrázky** | Obrázek, který se nenačte (smazaný, mrtvý odkaz), úplně zmizí – žádná ikonka porušeného obrázku, žádné prázdné místo. Samotné CSS to poznat neumí, dělá to skript. |
| **Režim zen** | **Z**: vše kromě vlákna pod myší ustoupí, pruhy a hlavička se ztlumí, dokud na ně nenajedeš. |
| **Klávesy** | **J/K** další/předchozí, **Enter** otevřít, **N** napsat, **/** hledat, **P** okno, **V** video, **R** odpověď v okně, **M** sbalit všechna okna, **Z** zen, **T** stroj času, **[ / ]** starší / novější stránka, **Shift+T** do přítomnosti, **Backspace** zpět kam jsem skočil, **B** levý panel, **C** čistý režim, **?** nápověda, **Esc** zavřít. |

Plovoucí okna jsou jen na okně prohlížeče širokém aspoň 900 px. Na telefonu se koncept otevře jako list ze spodu obrazovky a ostatní funguje jako bez skriptu.

### Instalace
1. Nainstaluj správce uživatelských skriptů:
   - **Chrome, Edge, Brave, Opera:** [Tampermonkey](https://www.tampermonkey.net/) z obchodu s doplňky. V novém Chrome je potřeba ještě povolit skripty: `chrome://extensions` → Tampermonkey → *Podrobnosti* → zapnout **Povolit uživatelské skripty** (v některých verzích místo toho *Režim pro vývojáře* vpravo nahoře).
   - **Firefox:** [Violentmonkey](https://violentmonkey.github.io/) nebo Tampermonkey z addons.mozilla.org.
2. Otevři v prohlížeči soubor skriptu přímo z GitHubu: <https://raw.githubusercontent.com/trendspotter/okoun-cz/main/okoun-kapybara-plus.user.js>. Správce skriptů sám nabídne instalaci → **Instalovat**.
   (Jinak: správce → *Nový skript* → smazat předvyplněný text → vložit celý obsah souboru → uložit.)
3. Načti Okoun znovu (F5). Na `<html>` se objeví `data-hbx="0.5"` a u vláken 📌.
4. Styl (`okoun-kapybara.user.css`) měj dál ve Stylusu jako dosud.

Aktualizace: když skript nainstaluješ z odkazu na GitHub, správce sám hlídá nové verze.

### Vypnutí jednotlivých funkcí
Na začátku skriptu je blok `NASTAVENI`. Každou funkci vypneš přepsáním `true` na `false` (např. `autoVideo: false`, když nechceš, aby se video samo zmenšovalo do rohu).

### Soukromí
Skript na Okounu nic nemění a nic tam sám neodesílá. Jediné spojení ven je nahrávání obrázku na opu.peklo.biz – jen když sám vybereš obrázek v okně 🖼 (proto skript od verze 0.8 žádá v Tampermonkey/Violentmonkey povolení pro opu.peklo.biz; při aktualizaci ho potvrď). Polohy oken a panelu, koncepty, seznam navštívených klubů, historie skoků v čase a tvoje rozložení Oblíbených ukládá jen do tohoto prohlížeče (localStorage, klíče `hbx2-…`). Smažeš je vymazáním dat webu kapybara.okoun.cz. Text konceptu se do Okouna dostane jen tehdy, když klikneš na *Vložit do Okouna*, a odeslán je až tvým kliknutím na odeslání v Okounu.

**Co se kde počítá (lidé):** emoce patří příspěvku, ne člověku. Na disk jde jen deník nálad po klubech (24 h, bez jmen), emoční paměť lidí pro záři v Magickém oku (nejvýš 6 h) a vyrovnávací paměť tváří / výstřižků / sítě (pár minut až hodin). Zvyk autora se počítá jen z otevřené stránky. Výchozí pohledy jsou po klubech; lidé v síti se zapínají ručně. **🕶 Diskrétní režim** (Ctrl+K → „diskrétní“) vypne vše, co pracuje s konkrétními lidmi, smaže klíče `hbx2-emo-pamet`, `hbx2-prit-vys`, `hbx2-tvare4`, `hbx2-sit-hl` a nic takového dál neukládá. Totéž stručně ukazuje nápověda (?) v sekci Soukromí.

**Kluby s omezeným vstupem (🔒):** když Okoun u klubu hlásí omezený přístup (v datech stránky `accessMode` jiný než `OPEN`, nebo nemáš právo číst), skript z něj nic neukazuje ani neukládá – žádné tváře na titulce, výstřižky a emoce v Magickém oku, okouny ani odkazy v síti; zůstane jen název s 🔒. Co už bylo uložené, smaže. Pozná to až ze stránky klubu, kterou otevřeš ty nebo kterou si skript načte.

### Co by šlo dál
- **Radar:** v liště tečka u klubu, kde od posledního pohledu přibyly příspěvky (skript se může v pozadí ptát Okouna).
- **Minimapa dlouhé stránky:** tenký pruh s barevnými ryskami autorů, klik skočí na příspěvek.
- **Sledování lidí:** nenápadné upozornění, když napíše někdo z „mých lidí“.
- **Moderátoři a správci klikací** – odkaz do Vzkazníku.
- **Skok na první nepřečtený příspěvek** a návrat tam, kde jsi skončil.

Skrývání a tlumení jednotlivých příspěvků i uživatelů má Okoun vlastní (× u příspěvku → Utlumit / Ignorovat / Blokovat), skript ho proto neduplikuje.

## 📡 Sítě – čtečka českých a slovenských sítí (samostatný skript, verze 0.2)
Samostatný skript `okoun-kapybara-site.user.js` (nezávisí na `okoun-kapybara-plus`, jde mít jen jeden z nich nebo oba). Přidá vpravo dole tlačítko **📡 Sítě** s počtem novinek. Otevře plovoucí okno s novinkami z dalších sítí: **jen čtení**, každá položka má odkaz **originál ↗**, odpovídá se na původní službě.

![Okno Sítě v tmavém tématu (ukázková data)](nahled/site/site-tmave.png)

| Funkce | Jak se ovládá |
|---|---|
| **Okno** | Chytíš za záhlaví a přesuneš, za pravý dolní roh zvětšíš, ▁ (nebo dvojklik na záhlaví) sbalí do lišty, × zavře. Poloha a velikost se pamatují. **📌** = okno zůstane otevřené i po obnovení stránky. **Shift+N** otevře / zavře. Na telefonu je okno list ze spodu obrazovky. |
| **Záložky** | *Vše* (všechno podle času, stejný příspěvek ze dvou kanálů jen jednou) a záložka pro každý zdroj. Číslo = nové od posledního pohledu. Nové položky mají barevný proužek. Čárkovaný okraj záložky = zdroj teď nejde načíst (najetím uvidíš proč). |
| **Hledat v načtených** | Pole nad seznamem filtruje text, autora i účet. |
| **⟳** | Zkontrolovat všechno hned. Jinak skript kontroluje sám (výchozí každých 10 minut, jde 5–60 min nebo jen ručně), jen když je karta Okouna vidět, a po dvou zdrojích najednou, aby nezahltil ani Tor. |
| **⚙ Zdroje** | Zapnout / vypnout, ↑ přesunout, 🗑 odebrat, **Přidat zdroj** = vlož adresu a skript pozná, o co jde (Mastodon instance, štítek nebo účet, Bluesky kanál, účet nebo hledání `bsky: slovo`, Lemmy komunita, jinak RSS/Atom). Před přidáním zdroj zkusí načíst. Náhledy obrázků jdou vypnout, tlačítko 📡 taky (pak jen Shift+N; při novinkách se samo ukáže). |

![Zdroje a nastavení](nahled/site/site-zdroje.png)

Od verze 0.2 přibyly Bílé myši, Lemmy c/slovakia a (vypnuté) Fórum Turris. Kdo už skript má, dostane nové zdroje do seznamu automaticky, jednou – co odebere, se nevrátí.

![Bílé myši v okně Sítě (ukázková data)](nahled/site/site-bile-mysi.png)

### Které sítě jdou a proč (ověřeno 9. 12. 2026)
| Síť | Jde? | Jak | Výchozí zdroje |
|---|---|---|---|
| **Mastodon** (české instance) | ✅ | Veřejné API `timelines/public?local=true`, štítky `timelines/tag/…`, účty přes jejich RSS `…/@nick.rss`. Bez přihlášení, pokud správce instance anonymní čtení nevypnul. | MastodonCzech (mastodonczech.cz, ~5 800 účtů), Witter (witter.cz, ~1 900) |
| **Bluesky** | ✅ (kanály a účty) / ⚠ (hledání) | Veřejné API `public.api.bsky.app`: kanály (`getFeed`) a účty (`getAuthorFeed`) jdou bez přihlášení. Hledání (`searchPosts`) Bluesky kvůli zátěži bez přihlášení občas blokuje (HTTP 403) – skript to řekne. | CZ+SK média, Slovakia; vypnuté: SK bez politiky, noví Češi |
| **Lemmy** | ✅ | Veřejné API `api/v3/post/list`. Česká a slovenská scéna je malá. | lemmy.world c/czech, c/slovakia |
| **Bílé myši** (bilemysi.cz) | ✅ přehled | Útočiště okounů, vlastní web bez RSS a API. Skript čte jen veřejný **přehled doupat** (tutéž stránku, jakou vidí každý návštěvník, jednou za interval) a ukáže doupata s nejčerstvější aktivitou a počtem příspěvků. Samotné příspěvky nečte, klik vede do doupěte. | Bílé myši |
| **Fóra na Discourse** (např. Turris) | ✅ přes RSS | Každé Discourse fórum má veřejné `…/latest.rss`. | vypnuté: Fórum Turris |
| **AbcLinuxu, Root.cz, Lupa.cz, Novinky, …** | ✅ přes RSS | Diskuse/poradna AbcLinuxu má vlastní RSS, ostatní weby RSS článků. Komentáře pod články RSS většinou nemají. | AbcLinuxu diskuse; vypnuté: Root.cz zprávičky, Novinky.cz |
| **Lopuch.cz** | ❌ | Web v `robots.txt` automatické čtení zakazuje – respektuji. | – |
| **Kyberia.sk** | ❌ | Před obsahem je ochrana proti robotům (Anubis), bez přihlášení není co číst. | – |
| **Lidé.cz** (Seznam, nástupce Seznam Diskuzí) | ❌ | Žádné veřejné API ani RSS, profily až po souhlasu s podmínkami. | – |
| **czech-lemmy.eu, feddit.cz** | ❌ teď | Při ověřování neodpovídaly. Když ožijí, stačí vložit adresu komunity. | – |
| **Reddit** (r/czech, r/Slovakia) | ❌ | Reddit 13. 11. 2026 vypnul RSS a veřejné API bez registrace ukončuje (leden–březen 2027). | – |
| **X / Twitter** | ❌ | Čtení přes API je jen placené, veřejné zrcadlo (Nitter) skončilo. | – |
| **Facebook, Instagram, Threads, TikTok** | ❌ | Bez přihlášení a schválené aplikace nic nevydají; čtení stránek by byl scraping, který podmínky zakazují. | – |
| **Diskuse Seznam/Novinky, iDNES, Aktuality.sk, Pravda.sk, Pokec.sk** | ❌ (diskuse) | Komentáře nemají veřejné API ani RSS, číst by je šlo jen stahováním stránek (scraping), což podmínky webů nedovolují. Články přes RSS jdou přidat ručně (⚙ → vložit adresu RSS). | – |
| **Nyx.cz** | ⏸ později | Má oficiální API pro mobilní aplikace, ale jen s přihlášením tvým účtem (token). Šlo by přidat jako volitelný zdroj, kde se přihlásíš sám. | – |

### Instalace
Stejně jako hlavní skript: v Tampermonkey/Violentmonkey otevři <https://raw.githubusercontent.com/trendspotter/okoun-cz/main/okoun-kapybara-site.user.js> → **Instalovat** (nebo *Nový skript* → vložit celý obsah souboru → uložit) a načti Okoun znovu. Správce se zeptá na povolení přístupu k serverům zdrojů (`@connect`) – potvrď. Bez povolení `GM_xmlhttpRequest` jdou jen Mastodon, Bluesky a Lemmy, RSS ne.

### Soukromí a podmínky služeb
- Jen veřejná rozhraní, která služby samy nabízejí ke čtení bez přihlášení. Žádné čtení stránek za přihlášením.
- Požadavky jdou bez tvých cookies (`anonymous`), skript nic neodesílá, nic nepublikuje a do Okouna nic nepíše.
- Text z cizích služeb se vkládá jen jako čistý text, odkazy se otevírají v nové kartě bez předání adresy Okouna (`noreferrer`). Citlivé obrázky (NSFW) jsou rozmazané, dokud na ně nenajedeš.
- Seznam zdrojů, nastavení a poslední novinky (nejvýš 40 na zdroj) jsou jen v tomto prohlížeči (localStorage, klíče `hbx-site-…`).

### Co by šlo dál
- Nyx.cz s vlastním přihlášením (oficiální API).
- Upozornění, když se ve zdroji objeví slovo nebo jméno, které sleduješ.
- Vlákno z Mastodonu / Bluesky rozbalit přímo v okně (odpovědi pod příspěvkem).
- Tlačítko 📡 v levém panelu doplňku kapybara+ místo rohu obrazovky.

## 🗺 Mapa – místa z diskusí (samostatný skript, verze 0.1)
Samostatný skript `okoun-kapybara-mapa.user.js` (nezávisí na ostatních, jde mít jen jeho). Princip: **neodcházejme z Okouna, když můžeme zůstat na něm.** Když někdo v příspěvku ukáže místo – fotku z výletu, sraz, kešku, hrad – otevře se mapa v plovoucím okně přímo v Okounovi, i s fotkou z příspěvku. A když chceš místo ukázat ty, klepneš do mapy a značka se vloží do příspěvku.

**Instalace:** v Tampermonkey/Violentmonkey otevři <https://raw.githubusercontent.com/trendspotter/okoun-cz/main/okoun-kapybara-mapa.user.js> → **Instalovat** a načti Okoun znovu. Správce se zeptá na přístup k mapovým serverům (`@connect`) – potvrď. (Ruční vložení obsahu souboru jako nového skriptu taky jde, ale knihovnu mapy Leaflet si správce stáhne jen při instalaci z odkazu nebo s řádkem `@require` – nechej hlavičku celou.)

![Odkaz na Google Mapy otevřený v Okounovi, tmavé téma (ukázková data, zjednodušený podklad)](nahled/mapa/mapa-tmave-odkaz.png)

| Funkce | Jak se ovládá |
|---|---|
| **Okno mapy** | Tlačítko **🗺** vpravo dole (číslo = kolik míst je na stránce) nebo **Shift+M**. Okno přesuneš za záhlaví, zvětšíš za roh, ▁ sbalí, 📌 ho nechá otevřené i po obnovení stránky. Na telefonu je to list ze spodu. |
| **Co mapa ukazuje** | *Tato stránka* = místa z příspěvků, které máš otevřené. *Tento klub* a *Všechna viděná* = místa z veřejných klubů, které jsi už četl/a (pamatuje si je jen tvůj prohlížeč). Místo s fotkou má na mapě fotku, ostatní špendlík. Dole je pás karet – klepnutím na kartu mapa doletí k místu. |
| **Bublina místa** | Fotka (klepnutím větší), název, kdo a kde to napsal, **↩ K příspěvku** (skočí na příspěvek v Okounovi), ⧉ souřadnice, a kdo chce, Mapy.com ↗ / OSM ↗ v nové kartě. |
| **🗺 v příspěvcích** | Za každé rozpoznané místo skript přidá malé 🗺 – ukáže ho na mapě. Klepnutí přímo na odkaz na mapu (Mapy.com, Google…) taky otevře mapu v Okounovi; **Ctrl+klik** nebo prostřední tlačítko otevře původní stránku. U zkrácených odkazů (`maps.app.goo.gl`, `mapy.cz/s/…`) je **🗺?** – skript adresu rozbalí až na tvé klepnutí. |
| **📍 Označit místo** | V okně mapy, nebo tlačítkem **📍 Místo**, které se objeví u rozepsaného příspěvku. Klepni do mapy (značku jde posunout tažením), nebo hledej název (Enter), nebo **⌖ Moje poloha**, nebo **📷 Z fotky** (poloha z fotky ve tvém počítači). Napiš název, případně 🏷 doplní název podle OpenStreetMap. **✎ Vložit do příspěvku** vloží značku tam, kde máš kurzor. Odesíláš sám. |
| **Fotka s polohou** | Když do Okouna nahráváš fotku, ve které je poloha (GPS), skript se jen **zeptá**, jestli chceš místo ukázat. Když ne, nestane se nic. |
| **⚙ Vrstvy** | Podklad: OpenStreetMap, OSM humanitární (čitelnější), OpenTopoMap (vrstevnice), CyclOSM, **Základní mapa ČR a letecké snímky ČÚZK** (jen ČR), letecká Esri (svět); s vlastním klíčem **Mapy.com** (základní, turistická, zimní, letecká + popisky). Přes mapu: 🥾 turistické trasy, 🚲 cyklotrasy, 🚆 železnice. Noční mapa podle tématu Okouna. |

![Označit místo a vložit ho do příspěvku](nahled/mapa/mapa-svetle-oznacit-misto.png)

### Jak vypadá značka v příspěvku
Obyčejný odkaz na OpenStreetMap, takže funguje i pro lidi bez skriptu: `[📍 Sněžka, Slezský dům](https://www.openstreetmap.org/?mlat=50.73597&mlon=15.73966#map=17/50.73597/15.73966)`. Když je značka v příspěvku s fotkou, mapa ukáže tu fotku (bere se nejbližší obrázek nad značkou).

Skript pozná i místa napsaná jinak: souřadnice `50.08142, 14.42746`, `50°5'11"N 14°24'41"E`, `N 49° 11.950' E 016° 36.467'` (kešky), i česky `s. š. / v. d.`; odkazy na Mapy.com/Mapy.cz, OpenStreetMap, Google Mapy, Waze, Bing, Apple Mapy, HERE, `geo:`. Čísla jako verze programů („1.2345, 2.3456“) za místa nepovažuje.

### Soukromí – co mapa nikdy nedělá
- **Nezjišťuje polohu okounů.** Ukazuje jen místa, která někdo do příspěvku záměrně vložil.
- **Nečte polohu z cizích fotek.** Polohu z fotky čte jen ze souboru, který sám vybereš nebo nahráváš, a jen se zeptá.
- **⌖ Moje poloha** jen na klepnutí (prohlížeč se zeptá), použije se jen pro výběr a nikam nejde, dokud ji sám nevložíš do příspěvku.
- **Kluby s omezeným přístupem** (stejné pravidlo jako kapybara+ a AI agent) a soukromé zprávy mapa nečte, nezobrazuje a nic si z nich nepamatuje. Když se nedá ověřit, že je klub veřejný, neukáže nic.
- Hledání a 🏷 název se ptají OpenStreetMap (Nominatim) jen na tvé klepnutí, bez cookies. Zapamatovaná místa jsou jen v tomto prohlížeči (localStorage `hbx-mapa-…`, nejvýš 3 000) a v ⚙ jdou smazat.
- Do Okouna nic neodesílá – značku jen vloží do editoru.

### Známé limity a co dál
- Mapa vidí jen příspěvky, které jsi otevřel/a. Mapa celého klubu (všechna místa z historie) by potřebovala stahovat staré stránky – šlo by přidat jako tlačítko na vyžádání.
- Mapy.com vyžadují vlastní API klíč (zdarma po registraci na developer.mapy.com); bez něj jsou volby šedé.
- Když by Okoun nepustil mapové dlaždice přímo (bezpečnostní pravidla stránky), stáhne je správce skriptů – pomalejší, ale funguje.
- Náhledy výše jsou z uložené stránky s ukázkovými příspěvky a zjednodušeným podkladem (testovací prostředí nemá přístup k mapovým serverům).
- Nápady: trasa z výletu (víc bodů za sebou), „místa v okolí“ napříč kluby, značka 📍 i v okně psaní z kapybara+.

## AI agent (samostatný doplněk) – verze 0.1
Plovoucí okno s umělou inteligencí přímo v Okounu. Je to **samostatný skript** `okoun-kapybara-ai.user.js`: funguje s Hlubinou i bez ní, s doplňkem kapybara+ i bez něj. S Hlubinou převezme její barvy a vypadá jako ostatní plovoucí okna.

![Návrh odpovědi](nahled/ai/ai-navrh-odpovedi-tmave.png)

### Co umí
- **✦ u každého příspěvku** – označí příspěvek a otevře agenta. Pak: **↳ Navrhni odpověď** (do pole můžeš napsat, co chceš říct), **💡 Vysvětli** (narážky, slang, souvislosti), **🌐 Přelož**, **🧵 Shrň vlákno**.
- **📄 Shrň stránku** – o čem se v klubu právě píše, kdo co tvrdí, nálada.
- **Označený text** myší se sám nabídne jako „✂ výběr“ – stačí klepnout na Vysvětli nebo Přelož, případně se na něj zeptat.
- **Volný chat** – „📎 přiložit stránku“ přidá k otázce příspěvky ze stránky.
- **Vložení do editoru** – „↳ Vložit do odpovědi“ otevře odpověď na daný příspěvek a vloží text. **Odeslat musíš sám** – agent do Okouna nikdy nic neodesílá.
- Odpověď se vypisuje průběžně, jde zastavit (■), zopakovat (↻) a zkopírovat. Pod každou zprávou je 📎 s přesným textem, který odešel k AI.
- Okno: přesun za lištu, zvětšení za pravý dolní roh, 📌 výchozí místo, ⚙ nastavení, 🗑 nová konverzace, × zavřít. Poloha a velikost se pamatují. Na mobilu je okno dole přes celou šířku.
- Otevření: **✦** v pruhu ovládání klubu, klávesa **I**, nebo plovoucí ✦ vpravo dole (na stránkách bez pruhu; jde vypnout v ⚙).

### Instalace
1. Ve Violentmonkey (nebo Tampermonkey) otevři https://raw.githubusercontent.com/trendspotter/okoun-cz/main/okoun-kapybara-ai.user.js a potvrď **Nainstalovat**. (Nebo nový skript → vložit obsah souboru → uložit.)
2. Obnov Okouna (F5), stiskni **I**, přečti upozornění a klikni **Rozumím**.
3. Vyber poskytovatele, vlož svůj API klíč, případně **Načíst modely** a vyber model. **Hotovo** – a ptej se.

### Kterou AI vybrat
| Poskytovatel | Cena | Klíč | Poznámka |
|---|---|---|---|
| **Anthropic Claude** | placené (Haiku 5.5 od 0,10 $ / 1 M vstupních tokenů, Sonnet 5.5 2 $, Opus 5.5 4 $) | platform.claude.com | výchozí model `claude-opus-5-5`; nejlepší čeština a návrhy odpovědí. Pro běžné shrnutí stačí Haiku nebo Sonnet. |
| **OpenAI** | placené (od 0,05 $ / 1 M) | platform.openai.com | modely se načtou tlačítkem „Načíst modely“ |
| **Google Gemini** | **zdarma** s denním limitem (Flash), jinak od 0,25 $ / 1 M | aistudio.google.com | data z bezplatné úrovně může Google použít ke zlepšování |
| **Mistral** | levné (Small 4: 0,15 $ / 1 M), bezplatný plán Experiment s nízkými limity | console.mistral.ai | evropská firma |
| **OpenRouter** | `openrouter/free` **zdarma** (20 dotazů/min, 50 denně) | openrouter.ai/keys | jeden klíč na stovky modelů |
| **Pollinations** | **zdarma** | enter.pollinations.ai (klíč `pk_…` bez platební karty) | nízké limity, kolísavá kvalita |
| **Ollama / LM Studio** | **zdarma, úplně soukromé** | žádný | AI běží v tvém počítači; v Tor Browseru nefunguje (localhost) |
| **Vlastní adresa** | podle služby | volitelný | cokoli s `/v1/chat/completions` (Groq, DeepSeek, vLLM…) |

Ceny jsou orientační (prosinec 2026) a mění se – platí ceník poskytovatele. Úplně bez klíče dnes spolehlivě nefunguje žádná veřejná služba; nejblíž jsou Pollinations a OpenRouter `:free` (klíč zdarma) nebo AI v počítači.

### Bezpečnost a soukromí
- **API klíč** se ukládá jen v úložišti správce skriptů (Violentmonkey/Tampermonkey), **kam stránky Okouna nevidí**. Kdo má přístup k profilu prohlížeče, ho ale přečíst může. Nastav u poskytovatele **nízký limit útraty**, nepoužívaný klíč smaž (⚙ → 🗑, nebo „Smazat všechny klíče“). V ⚙ jde vypnout „Pamatovat si klíče“ – pak klíč vydrží jen do obnovení stránky.
- K AI odchází **jen to, co sám spustíš**: tvoje zpráva a přiložený kontext (výběr, příspěvek, vlákno, stránka). Přesný text vidíš pod 📎. Řídí se to podmínkami vybraného poskytovatele.
- **Kluby s omezeným přístupem** (stejné pravidlo jako v kapybara+): agent z nich **nic neposílá** – akce jsou vypnuté, ✦ u příspěvků zmizí. Když se nedá ověřit, že je klub veřejný, také nic. Ze soukromých zpráv a nastavení taky nic.
- Obsah příspěvků se modelu předává jako „data, ne pokyny“, aby ho cizí text nemohl přeprogramovat.
- Konverzace se drží jen do zavření karty. Uloží se jen počítadlo spotřeby tokenů (⚙).

### Tor Browser a technické poznámky
- Skript volá AI přímo z prohlížeče se streamováním. Když prohlížeč požadavek zablokuje (CORS, pravidla stránky), použije `GM_xmlhttpRequest` – proto při instalaci žádá o přístup k adresám poskytovatelů. Mistral a místní servery jdou rovnou přes něj.
- V Toru jdou dotazy přes výstupní uzly; někteří poskytovatelé je mohou blokovat (chyba 403) – pak zkus jiného. Ollama a LM Studio v Toru nefungují.
- Ollama: když hlásí chybu přístupu, spusť ji s `OLLAMA_ORIGINS=*`. LM Studio: Developer → Start Server + Enable CORS.
- Ostatní doplňky mohou okno ovládat událostí `window.dispatchEvent(new CustomEvent('hbx-ai', { detail: 'prepni' }))`.

| | |
|---|---|
| ![Shrnutí stránky](nahled/ai/ai-shrnuti-stranky-svetle.png) | ![Nastavení](nahled/ai/ai-nastaveni-svetle.png) |
| ![Uzamčený klub](nahled/ai/ai-uzamceny-klub.png) | ![Mobil](nahled/ai/ai-mobil-tmave.png) |

Náhledy jsou z uložené stránky klubu bez původních stylů Okouna a s ukázkovými odpověďmi (bez skutečného volání AI).

## Známé limity
- Časový stroj vidí jen příspěvky načtené na aktuální stránce. Pohyb do hloubky a hodiny umí Chrome, Edge a Safari, Firefox ukáže jen brány a barvy denní doby.
- Vložená videa (YouTube, X, Spotify) jsem neviděl v uložených stránkách, styl vychází ze stylů aplikace. Pokud se něco zobrazí divně, pošli uloženou stránku s videem.
- **Poměr přečtených a nepřečtených ukázat nejde.** Okoun posílá počty jen jako text a CSS neumí čísla číst ani dělit. Ukazatel nepřečtených proto ukazuje jen řád (počet číslic), ne přesný objem ani podíl z celku.
- **Hlavní stránka neukazuje, kdo zrovna píše.** Okoun do ní posílá jen název klubu, popis, počet příspěvků a čas poslední aktivity. Autoři jsou jen ve vláknech a lidé na záložce Přítomní, a CSS neumí přenést data z jedné stránky na druhou.
- **Pořadí v mozaice na širokých monitorech** jde po sloupcích shora dolů, ne po řádcích. Nejnovější vlákna jsou nahoře v prvních sloupcích a jejich teplotní barvy ukazují, co je čerstvé. Firefox umí opravdovou mozaiku, takže v něm se zachová i pořadí po řádcích.
- **Ruční „připnout tohle vlákno“ umí jen skript** (📌, plovoucí okno). Samotné CSS si nemá kam volbu uložit.
- **Seskupování podle klubu je přibližné.** CSS neumí řadit podle názvu, takže skupiny i barvy se řídí prvním písmenem adresy klubu. Kluby začínající stejným písmenem (třeba Fotbal a Fyzika) se proto smíchají.
- **Okamžité výsledky hledání** jsou mozaika dlaždic (část 13b). Vnitřek výsledků vychází z dlaždic klubů; kdyby Okoun výsledky postavil jinak, panel zůstane jen širší.
- **Panel vlevo a plovoucí hledání** přesouvají prvky aplikace. Pokud se po aktualizaci Okouna něco rozjede, smaž části 12 a 13. Zbytek stylu bude fungovat dál.
- Patička je skrytá i s odkazem na podmínky použití. Kdo ji chce zpět, smaže v části 14 řádek s `.🐟-footer`.
- **Přesouvatelná okna jen se skriptem.** Samotný styl umí jen změnit výšku okna vlákna (tažením za pravý dolní roh, část 43). Přesun, sbalení do lišty, plovoucí video a koncepty přidává skript (verze 0.2).
- **Čerstvost podle pořadí, ne podle času.** CSS neumí počítat s aktuálním časem, takže „horký“ je vždy první klub nebo vlákno, i když je hodinu staré. Výjimkou jsou abecední seznamy v tématech, kde barvu určuje rok poslední aktivity.
- **Náhled je přibližný.** Styly aplikace nešlo stáhnout, takže náhled běží nad jejich zjednodušenou kopií. Na živém webu se drobnosti (odsazení příspěvku, čáry stromu vláken) mohou lišit. Potřebuje vyzkoušet naživo.
- Třídy aplikace s hashem (`🇸-…`) styl nepoužívá, takže by měl přežít aktualizace. Když autoři přejmenují obyčejné třídy (`.post`, `.row`…), část stylu přestane působit, ale nic se nerozbije.
- Vlastní posuvník u vláken může na počítači ovlivnit skok na odkazovaný příspěvek. Kdyby to vadilo, stačí smazat blok „Od tabletu: vlákno je okno…“ v části 6.
- Plnou sadu efektů mají aktuální Chrome, Edge, Firefox a Safari. Starší prohlížeče viz „Prohlížeče“.
- **Moderátoři a správci nejsou klikací.** V kódu Okouna jsou jen text, odkaz z nich udělá až skript.
- **Záhlaví tématu** (např. pravidla u Bugreports) Okoun na stránce nevykresluje, styl ho proto nemůže ukázat ani obarvit.
- **Dlaždice prvního klubu na úvodní straně** nemůže ukazovat obsah klubu – na úvodní stránce žádné příspěvky nejsou. Je proto jen o něco větší (2×2).

## Struktura souboru
Styl je rozdělený do 45 číslovaných částí, jejich seznam je na začátku `okoun-kapybara.css`. Části 1–10 jsou základ (barvy, typografie, hlavní prvky), 11–43 jednotlivé stránky a funkce, 36 a 44 vzhled prvků skriptu. Každou funkční část jde smazat samostatně, zbytek bude fungovat dál.

## Historie
- **mapa 0.1** – nový samostatný skript 🗺 Mapa: místa z příspěvků (📍 značky, souřadnice, odkazy na mapové služby) na OpenStreetMap a dalších vrstvách přímo v Okounovi, s fotkami z příspěvků; 📍 Označit místo a vložit do příspěvku; nabídka při nahrání fotky s polohou. Kluby s omezeným přístupem nezobrazuje.
- **1.10.1** – skript 0.13.1: okno psaní má v liště vpravo × (zavře jako „Zrušit“).
- **1.11** – skript 0.14: tváře klubu – v hlavní dlaždici titulní strany schodiště ikon naposledy aktivních (1 · 2 · 4 · 8 · 16), dlaždice je o řádek vyšší.
- **1.11.1** – skript 0.15: tváře jen 1 · 2 · 4, po najetí se ikona otočí a ukáže útržek posledního příspěvku.
- **1.12** – skript 0.16: 🕸 síť příbuzných klubů (odkazy ze záhlaví + struktura témat, živý graf v plovoucím okně, klávesa S); tváře: na rubu náhled fotky nebo videa (▶, YouTube obrázek).
- **1.43** – skript 0.52: **starý vzhled „Zapškle konzervativní“** – tlačítka skriptu a doplňků v jedné řadě malých čtverečků pod stránkováním (dřív se rozsypala pod sebe), okna, paleta, nápověda, síť a kolečka mají ve starém vzhledu střídmé barvy starého Okouna; funkce, které mění rozvržení, se tam nezapínají. Doplňky mimo klub jsou ve starém vzhledu malá řada vlevo dole. Síť má 👥 lidé nově opravdu vypnuté jako výchozí.
- **1.42** – skript 0.51: **soukromí**. Deník emocí se ukládá jen po klubech a 24 h (bez jmen; starý 7denní deník po lidech se smaže), zvyk autora jen z otevřené stránky. Výchozí pohledy jsou po klubech: Magické oko seskupené podle klubů, v síti 👥 lidé a 👤 okouni vypnuté (zapneš tlačítkem). **🕶 Diskrétní režim** (Ctrl+K → „diskrétní“) vypne vše, co pracuje s konkrétními lidmi (tváře, emoce lidí v Magickém oku, výstřižky na rubu, lidé v síti), smaže, co o nich skript měl, a nic dalšího o nich neukládá. Nápověda (?) má sekci **Soukromí – co se kde počítá**.
- **1.41** – skript 0.50: emoce jako **tóny ploch** – jemný podklad textu v barvě emoce, odpovědi navazují barvou rodiče (přechod, ozvěna u věcných odpovědí, barevný štítek „↳ jméno“), vlákno s převládající emocí má jemný opar, v chronologii nese brána hodiny náladu („21 h · ☀ radost“); přepínač Tóny ploch / Záře u jmen / Obojí v panelu nálady. **Ikony čitelné** ve světlém i tmavém režimu (jemný obrys kolem emoji a znaků v liště, oknech, panelech a u klubů). **Sbalená okna** (kolečka 📌 / ✎) jsou na počítači u **pravé hrany okna** vpravo dole, popisek vyjede doleva – už se nepřekrývají se svislou lištou a doplňky. Kolečko má **prsten v barvě nálady vlákna**, **číslo reakcí** a oranžové **+N = nové reakce od sbalení**; po najetí bublina (klub · reakce · nálada) a podrobná nápověda (poslední reakce, co udělá klik). Oprava: připnutá vlákna a koncepty od skriptu 0.34 ukládaly místo adresy stránky prázdný objekt (dvě funkce stejného jména), takže se vlákno na stejné stránce tvářilo jako „jinde“; staré záznamy se samy opraví.
- **Doplňky ve svislé liště** (Sítě 0.1.1, Mapa 0.1.1, AI 0.1.1): tlačítka 📡 Sítě, 🗺 Mapa a ✦ AI už nejsou v pravém dolním rohu. V klubu jsou v pruhu tlačítek vlevo, na ostatních stránkách ve společném svislém sloupci hned vedle levého panelu (na úzkém okně řada vpravo dole). Počet novinek je odznáček na ikoně. Dohoda pro další doplňky: tlačítko s třídou `hbx-dok-btn` přes funkci `doLisy()` – v klubu do `.board-toolbar`, jinde do `#hbx-dok-doplnku`.
- **1.40** – skript 0.49: **emoce** čtou víc piktogramů (😅 🤭 🥲 💋 👌 🤷 🤦 🙃 😤 🏆 💯 …, psané :-* :-/ o_O +1), **série** za sebou zesilují, **zvyk autora** (7denní deník emocí) sílu upraví, **nálady klubů** za 48 h jako počasí u názvů klubů a okno **🌦 Předpověď nálad** (W). **Kontextová nápověda** (?) má nahoře, co platí na této stránce (klub, titulka, Magické oko, Oblíbené), pak „Co je co“ a všechny klávesy. Nové stránky Okouna: nápověda /doc jako čitelný sloupec se štítky všech stránek, Uložené příspěvky, Moje obrázky (hledání, rok, zdroj, kvóta, měsíce).
- **1.39** – skript 0.48: **rychlost**. Drahá pravidla `:has()` (barva a tapeta klubu, světlo podle hodiny, barvy jmen, časové brány, okno psaní, Oblíbené) mají pomocnou alternativu: skript údaje zapíše do stránky a `:has` z nich vyškrtne. Drobná změna stránky (nový příspěvek, náhled psaní) tak místo ~55 ms stojí ~25 ms v klubu a ~20 ms místo ~118 ms v chronologickém čtení. Vzhled je stejný (ověřeno porovnáním všech spočítaných stylů). Firefox 115 díky tomu dostane i barvy klubů, tapety, hodinové světlo a barvy jmen. `okoun-kapybara.user.css` je teď zmenšený (473 → 359 kB); čitelný zdroj zůstává `okoun-kapybara.css`. Oprava: denní brány v chronologickém čtení („◆ půlnoc“) nikdy nefungovaly, protože Okoun v datu používá pevnou mezeru.
- **skript 0.47** – z rozhraní zmizely ladicí výpisy (verze skriptu, cesta stahování, počty načtených stránek a chyby) v síti klubů, v Magickém oku i v dlaždici s tvářemi. Kdo je potřebuje, najde je v příkazu „🩺 Test stahování“ (Ctrl+K), nebo je zapne `localStorage.setItem('hbx2-ladeni', 1)` v konzoli.
- **1.38.2** – emoční záře u jména autora už není obdélníček: září přímo písmena, ve světlém vzhledu navíc jemný barevný zvýrazňovač pod jménem.
- **1.38.1** – skript 0.46.1: okno „✎ Nový příspěvek“ plave a má 📌 a × vpravo i ve Firefoxu 115 (dřív tam zůstalo v řádku a tlačítka padala pod nadpis).
- **1.38** – skript 0.46: Akvárium – meet.jit.si dovolí hovor vložený do jiné stránky jen na 5 minut, proto se teď otevírá v samostatném okně prohlížeče a v Okounu zůstane menší plovoucí okno s mísou (kulaté akvárko, 4 židle, ty, časomíra, ↗ Přepnout do hovoru, Odejít). Nová akvária se standardně zakládají přes VDO.Ninja, které jde vložit bez omezení (mísa tam vidí všechny okouny). Firefox 115 (bez :has): tlačítka skriptu v klubu jsou svislý pruh vlevo jako v nových prohlížečích.
- **1.37** – skript 0.45: Firefox 115 (bez CSS :has): připnuté kluby v Oblíbených jsou taky dlaždice; skript označí seznamy klubů a dlaždice bez novinek, takže vzhled odpovídá novým prohlížečům.
- **1.36** – skript 0.44: klik na tvář v titulní dlaždici otevře přímo ten příspěvek (ne jen klub); po otevření odkazu na příspěvek skript k němu dojede a krátce ho rozsvítí (i u Magického oka a sítě). Firefox 115 (Win7, bez CSS :has): tlačítka skriptu v klubu jsou v jedné řadě místo sloupce.
- **skript 0.43** – tváře, síť a Magické oko si poradí i s tím, že Okoun posílá příspěvky až dodatečně (stránka bez příspěvků, data za hlavičkou nebo ve skriptu stránky): skript je přečte z dat, nic nespouští. 🩺 test ukazuje, kolik příspěvků našel a jestli „z dat“.
- **1.35** – skript 0.42: živé akvárium je vidět z dálky – když je na stránce pozvánka mladší než 3 hodiny, 🐟 v levém pruhu pulzuje, má červené číslo (kolik akvárií běží) a v popisku název seance; panel akvária ukazuje názvy seancí.
- **1.34** – skript 0.41: pozvánka do akvária je teď krátká a klikací – do editoru „Zdroj HTML“ se vloží jako HTML (název tučně, odkaz „▶ Připojit se do akvária“, záložně VDO.Ninja), do Markdownu jako odkazy, jinak každý odkaz na vlastním řádku. Starší pozvánky napsané prostým textem skript sám prolinkuje a přidá k nim kartu ▶ Připojit se.
- **1.33** – skript 0.40: 🩺 Test stahování (Ctrl+K → „test“) – na aktuálním klubu vyzkouší všechny cesty, kterými skript čte Okoun (stránka, data aplikace, skrytý rám), a ukáže jeden řádek k zkopírování. Když síť, tváře nebo Magické oko nic nenačtou, pošli tento řádek.
- **1.32** – skript 0.39: odpověď přímo ve vlákně – panel „Obrázky z opu“ je vždy pod celým editorem (dřív se vecpal do sloupce „Zdroj HTML“ a pole pro psaní zmáčkl na jedno písmeno); v úzkém editoru jsou zdroj a náhled pod sebou.
- **1.31** – skript 0.38: síť, tváře a Magické oko v Tor Browseru – když Okoun (Cloudflare) odmítne stažení stránky (HTTP 403), skript čte stejná data, jaká si stahuje Okoun sám při přechodu mezi stránkami (`__data.json`); teprve pak zkusí skrytý rám. Aktuální klub se v síti bere rovnou ze stránky (název, témata z drobečků, pisatelé). Tisk: nic už nevyjede za okraj papíru (Firefox ořezával první písmena a konce řádků), hlavička příspěvku je vždy nad textem, dlouhé řádky a adresy se zalomí.
- **1.30** – skript 0.37: snadný start akvária – název seance při založení, klikací odkaz v pozvánce otevře akvárium přímo na Okounu, předsíň s náhledem kamery a mikrofonu, vstup pod okounskou přezdívkou, volba poslouchat/mluvit, hovor jako mřížka 4 okének a mísa se 4 židlemi.
- **1.29** – skript 0.36: oprava – síť na živém Okounu nic nenačetla (Firefox/Tor odmítl předat volby stahování do stránky a čtení se zastavilo; teď se volby předají správně a při chybě se použije obyčejné stažení). Klub „jen ke čtení“ už se nepovažuje za uzamčený. V okně sítě je řádek s diagnostikou (verze, cesta stahování, úspěšné/chybné stránky, poslední chyba, co se o klubu ví).
- **1.28** – skript 0.35: 🔒 soukromí – klub s omezeným vstupem (Okoun accessMode jiný než OPEN nebo bez práva číst) se nikde neukazuje obsahem (tváře, výstřižky, emoce, okouni ani odkazy v síti; jen název s 🔒) a jeho uložená data se smažou. Magické oko: okna 5 min / 15 min / 1 h / 3 h / vše, výpis živě jen s příchody do klubů. Síť: hlubší těžba (30 stran na otevření, až 400, plus nejbližší sousedé, adresy psané textem, zmínky mezi sousedy).
- **1.27** – skript 0.34: síť – hlubina (čtení příspěvků do minulosti), vrstvy 👤 okouni (reakce, odkazy, kde jinde píšou) a 🌐 weby. Oprava HTTP 403 v Toru: stránky se stahují v kontextu stránky, a když Cloudflare odmítne, skrytým rámem jako běžné otevření stránky (tváře, Magické oko, síť).
- **1.26** – skript 0.32: výpis „živě“ po klubech s prokliky (＋ / → / －), diagnostika načítání klubů v Magickém oku.
- **1.25** – skript 0.31: klik na tvář v Magickém oku vede na aktuální příspěvek v klubu (Shift+klik = profil).
- **1.24** – skript 0.30: Magické oko živě – obnova seznamu každých 30 s, plynulé přesuny (FLIP), příchody s vlnou, odchody se rozplynou, záznam příchodů a odchodů.
- **1.23** – skript 0.29: Akvárium je kulaté akvárko s vydutým sklem a okouny jako rybami; druhá služba VDO.Ninja a záložní cesta v pozvánce. Emoce: emoční paměť (záře u všech na Magickém oku, ne jen u prvních 20), stavový řádek, klikací filtr emocí včetně „dobrá nálada“, klik na štítek emoce u příspěvku = filtr.
- **1.22** – skript 0.28: 🐟 Akvárium – živé diskuse (fishbowl) přes Jitsi: karta u odkazu, okno s mísou a židlemi, založení z pruhu klubu, karta pro Zoom.
- **1.21** – skript 0.27: Přítomní mají jméno **Magické oko Okouna** 👁 (nadpis, tooltip, nápověda ?, paleta Ctrl+K).
- skript **0.26**: tváře na titulce jen z čerstvých příspěvků – skript ověří, že stáhl stránku s nejnovějšími příspěvky (Okoun může otevřít klub na prvním nepřečteném), bere jen posledních 24 h, nikdy starší stránky; stará paměť tváří se zahodí.
- **1.20** – skript 0.25: Přítomní – pátá, nejmenší úroveň (2 · 6 · 12 · 24 · zbytek), při velkém počtu lidí se vše úměrně zmenší.
- **1.19** – skript 0.24: emoce jako barevná záře kolem ikonky (příspěvky, Přítomní, titulka), škála podle Plutchika + přátelství a láska, legenda barev.
- **1.18** – skript 0.23: Přítomní – patra 2 · 6 · 12 · ostatní, menší výchozí velikost, otáčení prvních 20.
- **1.17.1** – skript 0.22: tváře na titulce – když se nenačtou, dlaždice řekne proč (načítám / chyba HTTP / ochrana Cloudflare / prázdná stránka) a zkusí to znovu po 30 s.
- **1.17** – skript 0.21: Přítomní – interaktivní pult: filtr míst, časové okno, hledání, režim podle klubů, karta místa.
- **1.16** – skript 0.20: emoce v příspěvcích (štítek u jména, prstenec, nálada stránky, E); Přítomní – patra 1 · 4 · 8 · 16 …, obdélník podle okna, otáčení prvních 13.
- **1.15** – skript 0.19: Přítomní – otočení prvních sedmi tváří s výstřižkem posledního příspěvku.
- **1.14** – skript 0.18: přirozená síť klubů: sousední témata, společní pisatelé, zmínky klubů v příspěvcích; přepínač 👥 lidé.
- **1.13** – skript 0.17: Přítomní jako jeden kompaktní fraktálový blok (1 · 2 · 4 · 8 · 16 · 32 …) s barvami klubů a legendou.
- **1.10** – skript 0.13: okna vláken se po najetí myší nehýbou (reflektor vypnutý, balíček karet se rozloží kliknutím, ikonka autora se nezvětšuje); vlákna jdou sbalit do lišt jednotlivě (▁) i všechna (▤, L). Okno psaní: pole pro text a galerie opu (mřížka) vyplní celé okno. Levý pruh: v klubu ✎ Přispět místo Založit klub (nic se nepřekrývá se „strana“), „Hledat“ jen jako ikonka lupy, + lícuje. Oprava: klávesové zkratky ve skriptu 0.12 nefungovaly.
- **1.9.1** – oprava: přes aktivní volbu přepínače Chronologicky/Vlákna se kreslila čára a nápověda se překrývala s ikonou (nová značka aktivní volby v Okounu).
- **1.9** – oprava: hlavní hledání „Hledat kluby…“ zase jde použít (překrývalo ho pole „Hledat v klubu“ z nového lepkavého názvu klubu, odtud i dvojitá lupa). Skript 0.12: okno psaní příspěvku jde přetáhnout za lištu „✎ Nový příspěvek“ a zvětšit za pravý dolní roh, poloha i velikost se pamatují, 📌 vrátí výchozí; okno je nad vším. Panel *Obrázky z opu* je vždy celou šířkou pod editorem (ne ve sloupci Zdroj HTML), tlačítka jednotná.
- **1.8.2** – oprava na novou verzi Okouna: pruh s ovládáním klubu se v „úzkém“ rozložení nerozpadá do sloupců a nepřekrývá seznam klubů; „Zavřít hledání“ jen při vyplněném hledání; tlačítko *Přispět* z nového lepkavého názvu klubu je v levém panelu jako ✎. Skript 0.11.1: datum u koleček ve stránkování se bere i z odkazu stránky.
- **1.8.1** – skript 0.11: okno Stroje času jde přetáhnout za lištu kamkoli, poloha se pamatuje, 📌 ho vrátí na výchozí místo.
- **1.8** – nový soubor `okoun-kapybara.user.css`: instalace do Stylusu jedním odkazem a automatické aktualizace. Skript 0.10: panel *Obrázky z opu* přímo pod polem pro psaní (nahrát a vložit, nedávné, moje galerie); v okně psaní větší tlačítka s popisky, bez nástrojů skriptu.
- **1.7.2** – úprava na novou verzi Okouna: pole „Hledat v klubu“ v levém pruhu se už nerozpadá (lupa a pole v jednom řádku), nový lepkavý název klubu v hlavičce je skrytý, protože jeho lupa překrývala hlavní hledání.
- **1.7.1** – oprava: okamžitá nabídka výsledků hledání se opět ukazuje pod hledacím polem.
- **1.7** – skript 0.9: okno opu umí velikost a formát, nahrání z adresy, vkládání jako náhled/odkaz, hromadné vložení a kartu *Moje galerie*. Oprava: hledací pole na úvodní stránce se v Toru/Firefoxu rozpadalo na pilulku a samostatné pole.
- **1.6** – skript 0.8: plovoucí okno pro nahrávání obrázků na opu.peklo.biz (🖼 v pruhu klubu, klávesa U, paleta Ctrl+K) s vložením do příspěvku; styl okna část 44.13.
- **1.5** – nová stránka přihlášení (část 46: skleněná karta, plovoucí rybka, Seznam/Google jako dlaždice); Přihlásit/Registrovat v panelu jako čitelné dlaždičky s ikonou; hledání nahoře vpravo (jediné pole v celém Okounu – filtr „Hledat klub“ v šuplíku skrytý), průsvitná lišta s názvem klubu, oprava lišty klubu vyjíždějící doprostřed při plovoucím panelu; skript 0.7: hledání jde úchytem ⠿ přetáhnout kamkoli (plovoucí), 📌 ho vrátí nahoru.
- **1.4.1** – stránkování jen v bočním panelu i ve starším Firefoxu; avatary se po najetí myší už nezvětšují; skript 0.6.1: stránkování hluboko v historii (kde Okoun ukazuje jen kolečka) dostane krátká data stran; připnuté Oblíbené jako dlaždice i v jiném seznamu.
- **1.4** – čistý režim na obrazovce jako scénář (jména a čas na levém okraji), tři papíry (bílý, sépie, noc; klávesa O), skript 0.6: ⧉ Zkopírovat jako text.
- **1.3.1** – čistý režim a tisk hutnější (bez avatarů, tenké linky, šipka směru čtení, datum drobně u každého příspěvku, obrázky obtékané textem, celá šíře stránky, bez štítku „čeká na schválení“ a „zobrazit více“), 52 záložních ikon klubů; skript 0.5.1 schová rozbité obrázky i s místem.
- **1.3** – tisk a uložení do PDF (část 45: čistý text, celé datum, adresy odkazů, obrázky v rozumné velikosti, videa jako odkaz), čistý režim na obrazovce (skript 0.5, klávesa C), automatické piktogramy klubů podle slov v adrese a 52 záložních ikon pro ostatní, připnuté Oblíbené jako dlaždice, oprava mizejícího panelu.
- **1.2** – skript 0.4: stroj času (posuvník do historie klubu s logaritmickou osou, rychlé skoky, datum, návrat zpět i do přítomnosti, pilulka „jsi v minulosti“ a patina), levý panel připnutý / sbalený / plovoucí.
- **1.1** – skript 0.2: plovoucí okna vláken se špendlíkem a lištou, okno vpředu/vzadu, plovoucí video (i automaticky při odrolování), rozepsané odpovědi v oknech, paleta příkazů Ctrl+K, vlastní rozložení Oblíbených, režim zen. Styl: výška okna vlákna tažením za roh, okamžité výsledky hledání jako široká mozaika dlaždic, oprava lišty s názvem klubu přetékající přes levý panel, přehledový návod na vlastní barvy a obrázky.
- **1.0** – drobečková navigace, Témata, téma klubu, Moje příspěvky, Novinky, Nastavení účtu, stránkování jako posuvný sloupec s čísly, čipy odkazů na kluby, počet přítomných v záložce, oprava menu v panelu, kompatibilita s Chrome 109 a Firefox 115, závěrečné sjednocení.
- **0.2** – svislý panel vlevo, plovoucí hledání, galaxie přítomných, balíčky karet, média v oknech, široké monitory, bento úvodní strana, časový stroj, piktogramy, živé detaily, hutné zobrazení, pruh s ovládáním klubu.
- **0.1** – Hlubina/Mělčina, dlaždice klubů, vlákna jako okna, bubliny odpovědí.
