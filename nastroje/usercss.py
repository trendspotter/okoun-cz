#!/usr/bin/env python3
"""Z okoun-kapybara.css vyrobí okoun-kapybara.user.css (UserCSS pro Stylus
s automatickými aktualizacemi). Spouštět z kořene repa po každé změně stylu."""
import re, pathlib
koren = pathlib.Path(__file__).resolve().parent.parent
css = (koren / 'okoun-kapybara.css').read_text(encoding='utf-8')
m = re.search(r'verze\s+(\d+(?:\.\d+)*)', css)
verze = m.group(1) if m else '0.0.0'
while verze.count('.') < 2:
    verze += '.0'
RAW = 'https://raw.githubusercontent.com/trendspotter/okoun-cz/main/okoun-kapybara.user.css'
hlava = f"""/* ==UserStyle==
@name         Okoun · Hlubina (kapybara)
@namespace    github.com/trendspotter/okoun-cz
@version      {verze}
@description  Výrazný vzhled pro nový Okoun (kapybara.okoun.cz, www.okoun.cz) – svislý panel, dlaždice, plovoucí okna. Aktualizuje se sám.
@author       trendspotter
@homepageURL  https://github.com/trendspotter/okoun-cz
@supportURL   https://github.com/trendspotter/okoun-cz/issues
@updateURL    {RAW}
==/UserStyle== */

@-moz-document domain("kapybara.okoun.cz"), url-prefix("https://www.okoun.cz/"), url-prefix("https://okoun.cz/") {{
"""


def zmensi(t):
    """Bezpečná minifikace: pryč komentáře a zbytečné mezery, uvozovky
    u [data-ui-mode="standard"]. Řetězce ("…", '…') zůstávají beze změny."""
    out = []
    i, n = 0, len(t)
    mezera = False
    while i < n:
        c = t[i]
        if c == '/' and t.startswith('/*', i):
            j = t.find('*/', i + 2)
            i = n if j < 0 else j + 2
            mezera = True
            continue
        if c in '"\'':
            j = i + 1
            while j < n and t[j] != c:
                j += 2 if t[j] == '\\' else 1
            if mezera and out and out[-1] not in '{};,>(':
                out.append(' ')
            mezera = False
            out.append(t[i:j + 1])
            i = j + 1
            continue
        if c.isspace():
            mezera = True
            i += 1
            continue
        if mezera and out and out[-1][-1:] not in '{};,>(' and c not in '{};,>)!':
            out.append(' ')
        mezera = False
        if c == '}' and out and out[-1] == ';':
            out.pop()
        out.append(c)
        i += 1
    v = ''.join(out)
    return v.replace('[data-ui-mode="standard"]', '[data-ui-mode=standard]').replace('[data-ui-mode="legacy"]', '[data-ui-mode=legacy]')


telo = zmensi(css)
(koren / 'okoun-kapybara.user.css').write_text(hlava + telo + '\n}\n', encoding='utf-8')
print('velikost', len(css.encode()), '→', len(telo.encode()), 'B')
print('okoun-kapybara.user.css', verze)
