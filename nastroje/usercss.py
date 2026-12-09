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
@description  Výrazný vzhled pro kapybara.okoun.cz – svislý panel, dlaždice, plovoucí okna. Aktualizuje se sám.
@author       trendspotter
@homepageURL  https://github.com/trendspotter/okoun-cz
@supportURL   https://github.com/trendspotter/okoun-cz/issues
@updateURL    {RAW}
==/UserStyle== */

@-moz-document domain("kapybara.okoun.cz") {{
"""
(koren / 'okoun-kapybara.user.css').write_text(hlava + css.rstrip() + '\n}\n', encoding='utf-8')
print('okoun-kapybara.user.css', verze)
