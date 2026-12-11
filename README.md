# Okoun · Hlubina

Klidnější a modernější vzhled pro nového Okouna (kapybara.okoun.cz, po přechodu www.okoun.cz) a k tomu volitelné skripty s funkcemi navíc. Styl jen mění vzhled. Skripty nic neodesílají za tebe a vše si pamatují jen v tvém prohlížeči.

| Soubor | Co to je | Verze |
|---|---|---|
| `okoun-kapybara.user.css` | **styl** pro Stylus, sám se aktualizuje (doporučeno) | 1.59 |
| `okoun-kapybara.css` | tentýž styl jako prostý CSS | 1.59 |
| `okoun-kapybara-plus.user.js` | **kapybara+**: plovoucí okna, paleta, stroj času, emoce, síť klubů, Magické oko… | 0.66 |
| `okoun-kapybara-site.user.js` | **📡 Sítě**: čtečka Mastodonu, Bluesky, Lemmy, Bílých myší a RSS | 0.2.3 |
| `okoun-kapybara-mapa.user.js` | **🗺 Mapa**: místa z příspěvků na mapě přímo v Okounovi | 0.1.5 |
| `okoun-kapybara-ai.user.js` | **✦ AI agent**: shrnutí, vysvětlení, návrh odpovědi | 0.1.4 |

![Klub ve světlém vzhledu](nahled/klub-svetle.png)

| | |
|---|---|
| ![Úvodní strana, tmavý vzhled](nahled/titulka-tmave.png) | ![Úvodní strana, světlý vzhled](nahled/titulka-svetle.png) |
| ![Klub, tmavý vzhled](nahled/klub-tmave.png) | ![Chronologické čtení](nahled/chronologicky-tmave.png) |

## Instalace
**Styl** (stačí sám o sobě):
1. Nainstaluj do prohlížeče rozšíření **Stylus** (Chrome, Edge, Firefox).
2. Otevři <https://raw.githubusercontent.com/trendspotter/okoun-cz/main/okoun-kapybara.user.css> a klikni **Instalovat styl**.
3. Obnov Okouna (F5). Nové verze si Stylus stahuje sám.

**Skripty** (volitelné, každý zvlášť):
1. Nainstaluj **Violentmonkey** (Firefox, Chrome) nebo **Tampermonkey**. V novém Chrome ještě zapni u rozšíření *Povolit uživatelské skripty*.
2. Otevři odkaz na skript a klikni **Instalovat**:
   - kapybara+ <https://raw.githubusercontent.com/trendspotter/okoun-cz/main/okoun-kapybara-plus.user.js>
   - Sítě <https://raw.githubusercontent.com/trendspotter/okoun-cz/main/okoun-kapybara-site.user.js>
   - Mapa <https://raw.githubusercontent.com/trendspotter/okoun-cz/main/okoun-kapybara-mapa.user.js>
   - AI agent <https://raw.githubusercontent.com/trendspotter/okoun-cz/main/okoun-kapybara-ai.user.js>
3. Obnov Okouna. Když se správce zeptá na přístup k dalším serverům (opu, mapy, sítě, AI), potvrď to.

Ve správci skriptů nech zapnuté automatické aktualizace. Verzi skriptu zjistíš klávesou **?** v Okounu, je dole v nápovědě.

**Přechod na www.okoun.cz** (koncem prosince 2026): styl i skripty už fungují na obou adresách, nic přeinstalovávat nemusíš. Na starém Okounovi zůstávají vypnuté. Prohlížeč si nastavení pamatuje pro každou adresu zvlášť, proto si kapybara+ průběžně ukládá kopii nastavení doplňků (bez údajů o lidech) a na nové adrese ji poprvé sama doplní. Odkazy pro barvu klubu nebo jména (`#vzhled-…`) fungují s kteroukoli adresou Okouna.

## Jak to vypadá a kde co je
- **Témata** přepínáš v Okounu (ikona palety). *Tmavé* = **Hlubina**, *Světlé* a *Tradiční* = **Mělčina** (klidná, „kancelářská“). *Zapškle konzervativní* (starý vzhled) styl nechává po staru. Jen prvky skriptů dostanou střídmé barvy a tlačítka stojí v jedné řadě pod stránkováním.
- **Ovládání je po stranách a nemizí.** Na počítači (od 1200 px, s myší) má každý pruh jednu roli:
  1. **Kam jdu** (úzký panel): *Kam* – 🏠 Aktivní, 🌱 Nové, 🗂 Témata, 👁 Přítomní, 📣 Novinky · *Moje* – ☰ Moje kluby (otevře seznam vedle; ★ znamená jen oblíbené), ✍ Moje příspěvky, ✉ Vzkazník · *Strana* – stránkování · dole tvůj účet. (Kam/Moje přidává kapybara+, bez něj zůstává menu Okouna.)
  2. **Co dělám** (pruh nástrojů **u pravé hrany okna**, aby nezakrýval popisky levého panelu; nahoře ⠿ ho přetáhneš kamkoli, ⧉ uvolní, špendlík vrátí): *Klub* – ✎ napsat příspěvek, hledání, zobrazení, stroj času · *Čtení* – vlákna / chronologicky, tisk, nálada, síť, akvárium · *Doplňky* – AI, Sítě, Mapa, Paměť, Ozvěny, opu.
  3. **Moje kluby** (vlevo vedle panelu): seznam klubů od Okouna. Záložky titulky a odkazy nahoře v seznamu se už neopakují.
  **Odložená vlákna** (kolečka) se řadí v řádku podél spodní hrany, vlevo od pruhu nástrojů. Okna můžeš kdykoli uvolnit jako plovoucí, ale nemusíš.
  Všechna tlačítka jsou stejná: šedá ikona, barevné je jen to, kde právě jsi, popisek se ukáže po najetí myší.
- **Úvodní strana** je mozaika dlaždic. Nejčerstvější klub je největší, tenký proužek nahoře ukazuje, jak je klub „teplý“.
- **Klub:** vlákna jsou okna v mřížce. Samostatné příspěvky jsou malé, vlákna s odpověďmi široká, dlouhá vlákna jsou balíček karet („⋯ +N“, klik rozbalí). Stránkování je svislý sloupec čísel v levém panelu.
- **Chronologicky:** kolečko myši je cesta časem. Uprostřed obrazovky je linie „teď“, hodiny dole v panelu ukazují den a hodinu, mezi hodinami a dny jsou tenké brány.
- **Tisk (Ctrl+P):** na papír jde jen čistý text příspěvků s datem, bez panelů a tlačítek.
- **Prohlížeče:** vše umí aktuální Chrome, Edge, Firefox a Safari. Chrome 109 a Firefox 115 na Windows 7 fungují také, jen bez některých jemných efektů.

## Jak používat kapybara+
Každou funkci najdeš třemi způsoby: tlačítkem v pruhu vlevo, klávesou, nebo v paletě **Ctrl+K** (napiš pár písmen a Enter). Klávesa **?** ukáže nápovědu k právě otevřené stránce.

| Funkce | Jak na to |
|---|---|
| **Paleta Ctrl+K** | Napiš kus názvu klubu (stačí i „vdpan“), stránky nebo příkazu a Enter. Často navštěvované kluby jsou nahoře. |
| **Vlákno v okně** 📌 / **P** | Najeď na vlákno a klikni 📌. Okno přesuneš za lištu, zvětšíš za roh. **–** ho sbalí, **×** vrátí na místo. Okno si pamatuje polohu i po obnovení. |
| **Kolečka vpravo dole** | Sbalená okna a rozepsané odpovědi. Písmeno = autor, prsten = nálada vlákna, číslo = počet reakcí, oranžové **+N** = nové reakce od sbalení. Najetí ukáže popis, klik okno otevře. |
| **Odpověď v okně** ✎ / **R** | U příspěvku ✎ otevře koncept odpovědi v okně, text se průběžně ukládá. **Vložit do Okouna** ho přenese do editoru Okouna, odesíláš vždy sám. |
| **Psaní příspěvku** / **N** | Okno psaní plave nad stránkou, 📌 ho vrátí na místo. Pod polem je pruh **Obrázky z opu**: nahrát z počítače, nedávné, moje galerie. Klik vloží obrázek na místo kurzoru. |
| **Stroj času** ⏳ / **T** | Posuvník do historie klubu (teď · den · týden · měsíc · rok · dávno). **[** a **]** listují stránkami, **Shift+T** tě vrátí do přítomnosti, **↩** tam, kde jsi byl. |
| **Plovoucí video** ⧉ / **V** | Video se odpojí do okénka v rohu a hraje dál, ↩ ho vrátí. |
| **Emoce** 😄 / **E** | Příspěvky se smajlíky, srdíčky nebo emotivními slovy mají jemný podklad v barvě emoce. Odpověď navazuje barvou příspěvku, na který reaguje. Tlačítko v pruhu ukáže náladu stránky a umí filtrovat. Styl přepneš v panelu: *Tóny ploch / Záře u jmen / Obojí*. **E** emoce skryje. |
| **Nálady klubů** 🌦 / **W** | U názvů klubů je s nadsázkou „počasí“ za posledních 24 h (☀ jasno, 🌧 prší, ⛈ bouřky…). **W** otevře předpověď všech klubů. |
| **Síť klubů** 🕸 / **S** | Okno s mapou příbuzných klubů: odkazy ze záhlaví, společná témata, zmínky v příspěvcích a weby. Lidi do sítě přidáš tlačítky 👥 a 👤. |
| **👁 Magické oko** | Stránka Přítomní jako mozaika čtverců. Kdo psal naposledy, je uprostřed a největší, barva rámečku = klub. Klik na čtverec otevře jeho aktuální příspěvek. |
| **🐟 Akvárium** / **A** | Videodebata „fishbowl“ přes Jitsi nebo VDO.Ninja. Klikni na 🐟 v pruhu a napiš název seance, pozvánka se vloží do příspěvku. |
| **Čistý režim** / **C** | Tisková úprava na obrazovce ke klidnému čtení. **O** mění papír (bílý, sépie, noc), ⧉ zkopíruje stránku jako text. 🖨 tiskne. |
| **Sbalit vlákna** ▤ / **L** | Všechna vlákna do úzkých lišt (autor, první řádek, počet příspěvků), klik je rozbalí. |
| **Levý panel** / **B** | ‹ panel sbalí k okraji, ⧉ ho uvolní jako plovoucí sloupec, 📌 připne zpět. |
| **Zen** / **Z** | Vše kromě vlákna pod myší ustoupí. |
| **Oblíbené ⇅ Uspořádat** | V Oblíbených přetáhni dlaždice do vlastního pořadí. |
| **🕶 Diskrétní režim** | Ctrl+K → „diskrétní“. Vypne vše, co pracuje s konkrétními lidmi (tváře, emoce lidí, lidé v síti), a smaže, co o nich skript měl. |

**Další klávesy:** **J / K** další a předchozí příspěvek, **Enter** otevřít, **/** hledat, **M** sbalit všechna okna, **Backspace** zpět, kam jsi skočil, **Esc** zavřít.

| | |
|---|---|
| ![Vlákno v okně a kolečka sbalených oken](nahled/okna-tmave.png) | ![Emoce jako tóny ploch (texty emocí doplněné pro ukázku)](nahled/emoce-svetle.png) |
| ![Paleta Ctrl+K](nahled/paleta-svetle.png) | ![Nápověda ?](nahled/napoveda-tmave.png) |

Jednotlivé funkce vypneš na začátku skriptu v bloku `NASTAVENI` (přepiš `true` na `false`).

## Vlastní vzhled klubu a jména
Značky jsou pro lidi bez stylu neviditelné.

| Kdo | Kam | Co vložit | Výsledek |
|---|---|---|---|
| Zakladatel klubu | záhlaví klubu | `<a href="https://www.okoun.cz/#vzhled-fialova">vzhled</a>` | barva klubu |
| Zakladatel klubu | záhlaví klubu | `<img src="https://…/obrazek.jpg" alt="okoun-tapeta">` (jemnější: `okoun-tapeta-jemna`) | tapeta klubu |
| Zakladatel klubu | záhlaví klubu | `<img src="https://…/ikona.png" alt="okoun-ikona">` | znak klubu v hlavičce |
| Každý | Nastavení → Profil → domovská stránka | adresa s `#vzhled-zelena` na konci | barva tvého jména |

Barvy: `tyrkys`, `modra`, `fialova`, `ruzova`, `cervena`, `oranzova`, `zlata`, `zelena`, `seda`. Značky v záhlaví fungují, když je záhlaví rozbalené. Čtenář si může kluby obarvit a dát jim ikonu sám v souboru stylu (části 22 a 25, šablony jsou připravené). Hustotu zobrazení mění proměnná `--hb-d` v části 30. Extrémně úsporný režim „hutné“ zapneš v části 34.

## Soukromí
- Vše se počítá jen v tvém prohlížeči (localStorage). Skripty čtou stránky Okouna stejně jako ty při čtení a do Okouna nic neodesílají. Ven jde něco jen tím, co sám spustíš: obrázek na opu, akvárium, dotaz na AI.
- Emoce patří příspěvku, ne člověku. Nálady klubů jsou součty za 24 h po klubech, bez jmen.
- Z klubů s omezeným vstupem (🔒) skripty nic neukazují ani neukládají.
- **Nepřihlášený nevidí nic navíc.** Bez přihlášení skripty nestahují žádné jiné stránky Okouna (tváře, výstřižky, síť klubů), nic si nepamatují a smažou mezipaměti, které v prohlížeči zůstaly z dřívějška. Tvoje okna, koncepty, kluby v paletě a místa na mapě se ukážou až po přihlášení. Samotný styl (CSS) nic nestahuje, jen mění vzhled toho, co Okoun ukáže.
- **🕶 Diskrétní režim** vypne vše, co se týká konkrétních lidí. Nápověda **?** ukazuje v sekci *Soukromí*, co se kde počítá.

## Doplňky
### 📡 Sítě
Plovoucí okno s novinkami z Mastodonu (české instance), Bluesky, Lemmy, Bílých myší a RSS (AbcLinuxu, Root.cz…). Jen čtení, každá položka vede na originál. Otevře ho 📡 v pruhu nebo **Shift+N**, zdroje přidáš v ⚙ vložením adresy. Reddit, X, Facebook a diskuse velkých zpravodajských webů nejdou, protože nemají veřejné rozhraní.

![Okno Sítě (ukázková data)](nahled/site/site-tmave.png)

### 🗺 Mapa
Když někdo v příspěvku ukáže místo (odkaz na Mapy.com, Google, OSM nebo souřadnice), u příspěvku se objeví 🗺 a mapa se otevře v okně přímo v Okounovi, i s fotkou z příspěvku. **📍 Místo** u rozepsaného příspěvku vloží značku, kterou uvidí i lidé bez skriptu. Okno otevře 🗺 v pruhu nebo **Shift+M**. Mapa nikdy nezjišťuje polohu okounů.

![Odkaz na mapu otevřený v Okounovi (ukázková data)](nahled/mapa/mapa-tmave-odkaz.png)

### ✦ AI agent
✦ u příspěvku nebo klávesa **I**: navrhne odpověď, vysvětlí, přeloží, shrne vlákno nebo stránku. Funguje s Claude, OpenAI, Gemini, Mistralem, OpenRouterem, Pollinations i s AI v počítači (Ollama, LM Studio). Klíč vložíš v ⚙ a zůstane jen ve správci skriptů. Pod každou odpovědí je 📎 s přesným textem, který odešel. Do Okouna nic neodesílá a z klubů s omezeným vstupem nic neposílá.

![Návrh odpovědi](nahled/ai/ai-navrh-odpovedi-tmave.png)

## Známé limity
- Náhledy jsou z uložených stránek nad přibližnou kopií stylů Okouna. Na živém webu se drobnosti můžou lišit.
- Čerstvost ukazuje pořadí, ne hodiny: CSS neumí počítat s aktuálním časem.
- Když Okoun přejmenuje své třídy, část stylu přestane působit, ale nic se nerozbije.

## Poslední změny
- **Sítě 0.2.3, Mapa 0.1.5, AI 0.1.4** – jen pro přihlášené: nepřihlášenému se doplněk vůbec nespustí (žádné tlačítko, okno ani čtení na pozadí), po odhlášení se zavře a skryje.
- **1.59 / skript 0.66** – obrázek, který z příspěvku zmizel, nenechá prázdný čtvereček: skript to zkusí ještě jednou, pak schová obrázek i prázdný rámeček nebo odkaz kolem něj a nechá jen tichou poznámku „obrázek už není dostupný“ s odkazem na původní adresu.
- **1.58.3** – jedno pravidlo tvarů: člověk je všude kruh (příspěvky, karta profilu, účet, seznamy), klub zaoblený čtverec.
- **1.58.2 / skript 0.65** – kolečka v úzkém okně spolehlivě nad spodní lištou i tehdy, když se lišta vykreslí až po načtení stránky (skript ji přeměřuje, styl má pojistku 76 px).
- **1.58.1 / skript 0.64** – v úzkém okně a na dotykových zařízeních jsou odložená vlákna jen malá kolečka v řadě nad spodní lištou Okounu (dřív široké karty s textem přes obsah i přes lištu).
- **1.58 / skript 0.63** – kolečka odložených vláken se zalamují jen v prostoru obsahu (nikdy přes levý panel, seznam klubů ani pruh vpravo), zaberou nejvýš dvě řady a zbytek schová kolečko „+N“, které je rozbalí.
- **1.57.3** – Okounova dialogová okna (třeba „Upozornění na obsah“ u obrázků 18+) vypadají jako naše plovoucí okna: tenký okraj, hlavička s linkou, kulaté zavírací tlačítko.
- **1.57.2** – na stránce vlákna je zase vidět jemný tón nálady u příspěvků (1.57 ho u nepřečtených omylem smazala).
- **1.57.1** – úchyt „vytáhnout vlákno do plovoucího okna“ je zase dobře vidět: kulatý štítek se špendlíkem nahoře uprostřed vlákna (nový Okoun ho smrskl na tenkou čárku přes avatar).
- **1.57** – nová stránka vlákna je klidnější: avatary jsou zase kulaté a sedí na čáře větve, odpověď nemá dvojí rámeček ani oranžovou čáru (nepřečtené poznáš podle jemného tónu a tečky u jména), příspěvek, na který vede odkaz, má jen tenký obrys. Seznamy „Nejnovější diskuse“ a „Starší vlákna“ pod vláknem jsou tiché řádky: avatar, jméno, čas vpravo, dva řádky textu, klikací celý řádek.
- **1.56** – nepřihlášený nevidí pruh nástrojů ani žádná tlačítka skriptů a doplňků: lišta klubu zůstane taková, jakou ji dělá Okoun (hledání, zobrazení a stránkování v obsahu). Ve vzhledu Zapškle konzervativní je řada doplňků zase malá vlevo dole a kolečka vláken vpravo dole (1.51 je omylem roztáhla přes pravý okraj).
- **1.55 / skript 0.62** – obsah už nezajíždí pod pruh vpravo (Okoun natvrdo rušil odsazení stránky vpravo) a okraje kolem obsahu jsou užší; pruh vpravo jde uvolnit a přetáhnout kamkoli (⠿ nahoře, špendlík ho vrátí); ovládání klubu má logická místa: ☆ Oblíbit a ⋯ Klub hned za názvem klubu, přepínač vlákna / chronologicky ve skupině Čtení; Moje kluby mají vlastní ikonu (☰), ★ patří jen oblíbeným; nastylovaná stránka Nastavení klubu (záložky, karta, editor uvítací zprávy s náhledem, nebezpečná zóna) – a její záložky už styl neschovává.
- **1.54 / skript 0.61** – rychlejší běh: kapybara+ se v klidu sama dokola probouzela (4× za vteřinu přestavovala tlačítka), teď spí, dokud se na stránce opravdu něco nezmění; nejdražší pravidla stylu (vlákna se 3+ příspěvky, zvýraznění vlákna s fokusem) prohlížeč nepřepočítává při každé změně stránky – v klubu zhruba 2,5× méně práce. Firefox 115 beze změny. Okna doplňků (Sítě, Mapa, Paměť, Ozvěny, AI) se otevírají vlevo od pruhu nástrojů.
- **1.53 / skript 0.60** – doladění pruhu vpravo: panel nálady a akvária se otevírá vlevo od pruhu, celý v okně, a jde přetáhnout; plovoucí okna (video, opu, koncepty) se poprvé objeví vlevo od pruhu; ✎ Napsat příspěvek je v pruhu nástrojů (skupina Klub), v levém panelu je zase ＋ Založit klub; vzkazník, založit klub a účet mají popisek po najetí myší; všude jeden špendlík ve stejné kresbě jako u Okouna; lišta s názvem klubu a obsah stránky končí před pruhem.
- **1.52 / skript 0.59** – okno psaní příspěvku je nižší a vejde se i na malý monitor (1366×768), Odeslat je vidět bez posouvání. Pruh obrázků z opu u editoru je jedna řádka tlačítek (⬆ Nahrát · Nedávné · Galerie · jako · ⧉ velké okno · ▾ skrýt) a jedna řada menších náhledů, místo asi 250 px zabírá asi 100 px.
- **1.51 / skript 0.58** – pruh nástrojů a doplňků se přestěhoval k pravé hraně okna, takže popisky ikon levého panelu už nic nezakrývá. Odložená vlákna (kolečka) jsou v řádku dole vlevo od pruhu, hledání a stroj času se otevírají vedle něj. Na nižších obrazovkách (pod 820 px) jsou tlačítka levého panelu hustší, aby se vešlo i stránkování.
- **1.50 / skript 0.57, Mapa 0.1.3** – nepřihlášený nevidí nic, co patří jen přihlášeným: skripty bez přihlášení nestahují jiné stránky Okouna (tváře, výstřižky na rubu ikon, síť, hledání příspěvku), nic si nepamatují a smažou mezipaměti z dřívějška; okna, koncepty, kolečka, tvoje kluby v paletě a zapamatovaná místa na mapě se ukážou až po přihlášení.
- **1.49** – oprava hledání v levém panelu: filtr „Hledat klub“ v seznamu Moje kluby je zase vidět (styl ho dřív schválně skrýval) a hledání v klubu (🔍 v pruhu) se otevře klikem kamkoli na lupu.
- **1.48 / skript 0.56** – levý panel s jasnou hierarchií: Kam · Moje · Strana, pruh nástrojů Klub · Čtení · Doplňky, nic se neopakuje (záložky titulky, odkazy nahoře v seznamu klubů, dvojí vzkazník a ikona účtu).
- **1.47 / skript 0.55** – připraveno na přechod Okouna na www.okoun.cz: styl i všechny skripty běží na obou adresách (na starém Okounovi ne), kapybara+ přenese nastavení doplňků na novou adresu.
- **1.46 / skript 0.54** – soulad s Okounem z 10. 12.: „Odpovědět“ ve výsledcích hledání už neotevře okno „✎ Nový příspěvek“ ani neschová výsledky; J/K v otevřeném panelu vlákna chodí po jeho příspěvcích.
- **1.45.1** – oprava: v užším místě (např. se zakotveným seznamem klubů vlevo) se vlákno vedle širokého vlákna už nezúží na jedno písmeno; mřížka má vždy aspoň dva stejně široké sloupce.
- **1.45 / skript 0.53** – tváře klubu (ikony těch, kdo naposledy psali) jsou zpět u prvního aktivního klubu i ve starém vzhledu „Zapškle konzervativní“, jako nízký proužek ikon.
- **1.44** – klidnější vzhled: tenčí linky a proužky, tlumenější barvy (tmavý akcent už nesvítí neonově, barva klubu je ztlumená do šeda), na úvodní straně nic nepulzuje. Nové README a aktuální náhledy.
- **1.43 / skript 0.52** – starý vzhled „Zapškle konzervativní“: tlačítka v řadě, okna a panely skriptu ve střídmých barvách.
- **1.42 / 0.51** – soukromí: nálady jen po klubech a 24 h, 🕶 diskrétní režim, sekce Soukromí v nápovědě.
- **1.41 / 0.50** – emoce jako tóny ploch, čitelné ikony, kolečka sbalených oken vpravo s počtem reakcí a náladou.
- **1.40 / 0.49** – nálady klubů (počasí, W), kontextová nápověda **?**.

Celá historie je v [seznamu změn](https://github.com/trendspotter/okoun-cz/commits/main).
