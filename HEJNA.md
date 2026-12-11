# 🐟 Hejna myšlenek – o čem se teď mluví napříč kluby

Okoun je ryba a myšlenky na něm táhnou jako hejna: objeví se v jednom klubu a za pár dní plavou ve třech dalších. Hejna to ukážou na mapě klubů: o čem se teď píše ve více klubech zároveň, které memy jsou zrovna živé a co se vrací po letech. U každé myšlenky je vidět, kde se objevila, v jakém pořadí se šířila a jak se pozná. Nikdy ale není vidět, kdo ji napsal.

![Hejna myšlenek v okně Sítě (ukázková data)](nahled/hejna/hejna-sit-tmave.png)

## Instalace
1. Nainstaluj a používej doplněk **Paměť** ([okoun-kapybara-pamet.user.js](https://raw.githubusercontent.com/trendspotter/okoun-cz/main/okoun-kapybara-pamet.user.js)). Hejna kreslí jen z toho, co Paměť má: z veřejných klubů, které čteš, případně z volby **🌍 Pomalu pročítat veřejné kluby**. Hejna sama nic nestahují.
2. Nainstaluj [okoun-kapybara-hejna.user.js](https://raw.githubusercontent.com/trendspotter/okoun-cz/main/okoun-kapybara-hejna.user.js) do Violentmonkey nebo Tampermonkey.
3. Kdo používá kapybara+, najde Hejna přímo v okně **🕸 Sítě** jako přepínač **💭 myšlenky**. Jinde je **🐟** v doku doplňků, nebo **Shift+J**.

## Co je na mapě
- **● klub**. Čím větší, tím živěji se v něm v období píše. Kluby, které píšou o podobném, leží blízko sebe a tvoří kraje.
- **✦ myšlenka**: o čem se teď píše ve více klubech zároveň. Čáry vedou do klubů, kde se objevila; čím silnější čára, tím víc příspěvků. Pod myšlenkou je, jestli *sílí*, *drží se*, nebo *slábne*.
- **∞ mem**: obrat, který na Okounu žije roky a putuje mezi kluby (z Paměti).
- **jantarový kroužek**: myšlenka se vrací po letech. Tlačítko **〰 Ozvěny** otevře celý příběh, jak to proběhlo dřív.
- Nahoře jedna věta, co se v období děje. Vpravo karta **Odkud to je**: kluby a počty příspěvků, slova, podle kterých se myšlenka pozná, s čím souvisí a tři ukázky s odkazem na příspěvek.
- **▶** přehraje, v jakém pořadí se myšlenka objevovala v klubech (čísla a dny u klubů).
- Dole období **dnes · týden · měsíc · rok · 25 let** a křivka, jak myšlenka sílila.
- Když je ve zvoleném období v Paměti málo dat, mapa sama ukáže delší období a nahoře řekne proč (kolik příspěvků z kolika klubů za zvolené období má). Neuronový model Paměti není potřeba.
- Na přepínači **💭 myšlenky** v okně Sítě je vidět, kolik myšlenek a memů na mapě čeká.
- Na stránce klubu přepínač **kolem klubu / celý Okoun**: buď jen myšlenky, ve kterých je tvůj klub, nebo celá mapa.
- **🧠 v Paměti** otevře myšlenku v Paměti, **🙈 skrýt** ji přestane ukazovat (lze vrátit dole přes *ukázat*). Klepnutím na klub ho otevřeš.

![Kolem klubu, světlý vzhled (ukázková data)](nahled/hejna/hejna-kolem-klubu-svetle.png)

![Mem a jeho kluby (ukázková data)](nahled/hejna/hejna-mem-tmave.png)

## Soukromí (pevná pravidla)
- Mapa ukazuje, **co** se říká a **kde**. Nikdy **kdo**: žádná jména, jen počty hlasů. Přezdívky v ukázkách se zakrývají.
- Myšlenka se ukáže až od tří klubů, tří různých lidí a osmi příspěvků. Jeden člověk ve více klubech je jeden hlas.
- Žádné „kdo s tím začal“: šíření se ukazuje jen po klubech a dnech.
- Osobní témata (zdraví, ztráty, peníze, rodina) se ukážou jen jako šedý bod *osobní téma*, bez slov, ukázek a klubů.
- Jen veřejné kluby, které zná Paměť; kluby s omezeným vstupem vynechává. Zakladatel může svůj klub z map vyřadit značkou **#nemapovat** v záhlaví klubu.
- Všechno zůstává v tvém prohlížeči a nic se neodesílá. Mapa je obraz tvé Paměti, ne pravda o celém Okounu; dole je vždy vidět, z kolika klubů vzniká.

![Nápověda ⓘ (ukázková data)](nahled/hejna/hejna-napoveda-svetle.png)

## Pro ostatní doplňky
```js
window.dispatchEvent(new CustomEvent('hbx-hejna', { detail: { akce: 'ukaz', dotaz: 'záloha elektřina' } }))
// akce: 'otevri' | 'zavri' | 'prepni' | 'ukaz' (vyznačí myšlenku podle slov)
```
