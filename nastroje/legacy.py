#!/usr/bin/env python3
"""Prvky, které kreslí doplněk (okoun-kapybara-plus.user.js) – okna, panely,
paleta, nápověda, síť, Magické oko, lišta sbalených oken… – mají fungovat
i ve vzhledu „Zapškle konzervativní“ (html[data-ui-mode="legacy"]), kde jinak
náš styl Okouna nechává být.

Nástroj projde okoun-kapybara.css a pravidlům, jejichž VŠECHNY selektory
míří jen na prvky skriptu, změní začátek

    html[data-ui-mode="standard"]
 →  html:is([data-ui-mode="standard"], [data-ui-mode="legacy"])

Specifičnost zůstává stejná (:is bere nejvyšší z argumentů = jeden atribut),
takže pořadí kaskády se nemění. Pravidla, která sahají na rozvržení Okouna
(🐟-…, pruh klubu, příspěvky mimo okna skriptu), se nemění – starý vzhled
zůstane starý. Barvy pro legacy dává blok tokenů v části 49.

Spouštět z kořene repa (nebo odkudkoli); je idempotentní."""
import re, pathlib

koren = pathlib.Path(__file__).resolve().parent.parent
cesta = koren / 'okoun-kapybara.css'
css = cesta.read_text(encoding='utf-8')
js = (koren / 'okoun-kapybara-plus.user.js').read_text(encoding='utf-8')

STARY = 'html[data-ui-mode="standard"]'
NOVY = 'html:is([data-ui-mode="standard"], [data-ui-mode="legacy"])'

# třídy prvků, které skript sám vytváří
komponenty = set()
for m in re.finditer(r"(?:el\(\s*'[a-z0-9]+'\s*,\s*|tlacitko\(\s*|className\s*=\s*|svgEl\([^)]*'class'\s*:\s*)'([^']*)'", js):
    for t in m.group(1).split():
        if t.startswith('hbx-'):
            komponenty.add(t.split('--')[0])
# třídy, kterými skript z vlákna dělá plovoucí okno
komponenty |= {'hbx-okno', 'hbx-plovouci', 'hbx-vpredu', 'hbx-cas-btn', 'hbx-dok-btn', 'hbx-koncept', 'hbx-video'}
# příznaky na prvcích Okouna – nejsou komponenty
komponenty -= {'hbx-f-klub', 'hbx-f-auth', 'hbx-psani--otevrene', 'hbx-focus', 'hbx-s-novymi', 'hbx-bez-novych', 'hbx-fav-seznam'}

ZAKAZANE = ('🐟', '.board-toolbar', '.chrome-desktop', '.side-scope', '.board-header', '.plain-board', 'body',
            # rozvržení kolem levého pruhu nového vzhledu – ve starém vzhledu není
            '.hbx-bez-has', 'data-hbx-panel-rezim', '.hbx-ma-radu', '.hbx-panel', '.hbx-tlacitka-rada')


def selektory(prelude):
    out, hl, cur, uv = [], 0, '', None
    for c in prelude:
        if uv:
            cur += c
            if c == uv:
                uv = None
            continue
        if c in '"\'':
            uv = c
        elif c == '(':
            hl += 1
        elif c == ')':
            hl -= 1
        elif c == ',' and hl == 0:
            out.append(cur)
            cur = ''
            continue
        cur += c
    out.append(cur)
    return out


def tridy(sel):
    return {t.split('--')[0] for t in re.findall(r'\.(hbx-[\w-]+)', sel)} | {'#' + t for t in re.findall(r'#(hbx-[\w-]+)', sel)}


def hodi_se(sel):
    s = sel.strip()
    if not s.startswith(STARY) or any(z in s for z in ZAKAZANE):
        return False
    t = tridy(s[len(STARY):])
    return any(x in komponenty or x.startswith('#') for x in t)


vystup, i, start, zmen = [], 0, 0, 0
n = len(css)
while i < n:
    if css.startswith('/*', i):
        j = css.index('*/', i) + 2
        i = j
        start = j
        continue
    c = css[i]
    if c in '"\'':
        i = css.index(c, i + 1) + 1
        continue
    if c in '};':
        start = i + 1
    elif c == '{':
        prelude = css[start:i]
        p = prelude.strip()
        if p and not p.startswith('@'):
            sel = selektory(p)
            if all(hodi_se(x) for x in sel):
                nove = prelude.replace(STARY, NOVY)
                vystup.append((start, i, nove))
                zmen += 1
        start = i + 1
    i += 1

for a, b, t in reversed(vystup):
    css = css[:a] + t + css[b:]
cesta.write_text(css, encoding='utf-8')
print('legacy: převedeno pravidel', zmen, '· komponent', len(komponenty))
