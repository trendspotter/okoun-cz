# 〰 Ozvěny – dlouhá paměť sporů

Okoun má za sebou čtvrt století a stejné spory se v něm vracejí v jiných kulisách. Když se rozjede debata, Ozvěny na požádání ukážou, jak stejný spor proběhl dřív, a to kdekoli na Okounu, protože si většinou nikdo nepamatuje, ve kterém klubu to bylo: kdy to bylo, jak dlouho to trvalo, jak se měnila teplota debaty, co ji obrátilo ke klidu, jak skončila a které myšlenky z ní přežily do dalších let.

![Ozvěny debaty o cyklistech (ukázková data)](nahled/ozveny/ozveny-tmave.png)

## Instalace
1. Nainstaluj a používej doplněk **Paměť** ([okoun-kapybara-pamet.user.js](https://raw.githubusercontent.com/trendspotter/okoun-cz/main/okoun-kapybara-pamet.user.js)). Ozvěny čtou archiv, který si Paměť drží v tvém prohlížeči.
2. Paměť si pamatuje veřejné kluby, které čteš, a další v ní můžeš nechat nasát do historie. Čím víc klubů a let v ní je, tím víc ozvěn.
3. Nainstaluj [okoun-kapybara-ozveny.user.js](https://raw.githubusercontent.com/trendspotter/okoun-cz/main/okoun-kapybara-ozveny.user.js) do Violentmonkey nebo Tampermonkey.

## Jak používat
- **〰 u příspěvku**: ozvěny debaty kolem tohoto příspěvku (jeho vlákno a sousední příspěvky).
- **〰 v liště** nebo **Shift+O**: ozvěny toho, co je právě vidět. Mimo klub (třeba na úvodní stránce) napíšeš téma do pole.
- **Hledá se všude**, v celé Paměti. V klubu je navíc přepínač **Všude / Jen v tomto klubu**. U každé ozvěny je jméno klubu, kde se odehrála.
- Nahoře jsou slova, podle kterých Ozvěny hledají. Křížkem slovo odebereš, do pole můžeš napsat téma vlastními slovy.
- **Časová osa** ukazuje všechny ozvěny v historii klubu. Barva je teplota (modrošedá = klid, cihlová = výheň), velikost je počet příspěvků. Klepnutím skočíš na kartu.
- **Souhrn** řekne, kolikrát debata proběhla, jak dlouho obvykle trvala, jak obvykle skončila a co ji nejčastěji obrátilo ke klidu.
- **Karta ozvěny**: křivka teploty, *Jak to tehdy znělo*, *Zlom ke klidu* (s tím, čím byl: uznání, humor, zkušenost, fakta, otázka, přestávka), *Co z toho zůstalo* (klidné myšlenky, které se vrátily i v dalších letech) a *Slova té doby*.
- **📖 Almanach**: spory, které se vracejí aspoň ve třech různých letech, s kluby, kde se odehrávaly. Klepnutím otevřeš jejich ozvěny.
- **⚙**: kolik dní ticha odděluje dvě vlny sporu, 〰 u příspěvků a v liště, 🪞 Zrcadlo.

![Ozvěny hledané z úvodní stránky (ukázková data)](nahled/ozveny/ozveny-vsude-svetle.png)

![Almanach opakujících se sporů (ukázková data)](nahled/ozveny/almanach-svetle.png)

## 🪞 Zrcadlo (volitelné)
Když v ⚙ zadáš svou přezdívku, každá karta ukáže jen **tvoje vlastní** příspěvky v tom sporu: kolik jich bylo, jakou měly teplotu proti celé debatě a jeden z nich. Je to pro seberozvoj, jak jsi to viděl tehdy a jak dnes. Nikoho jiného Zrcadlo neukazuje a přezdívka zůstává jen v tomto prohlížeči.

## Pravidla
- Ozvěny se otevírají jen na požádání, nikdy samy uprostřed hádky.
- Žádná jména. Spory se ukazují jako celek, u ozvěny je jen počet hlasů.
- Nehodnotí, kdo měl pravdu. Teplota je odhad tónu z textu (vykřičníky, verzálky, urážky proti uznání, omluvě a humoru), ne soud.
- Jen veřejné kluby, které Paměť ověřila. Kluby s omezeným vstupem nečtou.
- Nic neodesílají a do Paměti jen čtou. Ukládají jen vlastní nastavení.
- Když má Paměť zapnuté 🧠 Porozumění (model v prohlížeči), Ozvěny použijí i jeho otisky a najdou spor podle významu, i když se tehdy psalo jinými slovy.

## Limity
- Ozvěny čtou Paměť po dávkách, takže zvládnou i celý Okoun, jen hledání v milionech příspěvků trvá déle (průběh je vidět v okně).
- Ozvěny vidí jen to, co je v Paměti. Kolik let historie kapybara.okoun.cz zpřístupní, záleží na Okounu. Pata okna ukazuje, odkdy Paměť klub zná a jestli je celý.
- Teplota je hrubý odhad ze slov. Ironii ani suchý humor nepozná.
- Náhledy jsou z vymyšleného klubu, ne z živého Okouna.
