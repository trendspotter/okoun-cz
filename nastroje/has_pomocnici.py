#!/usr/bin/env python3
"""Ke drahým pravidlům :has() přidá rovnocennou „pomocnou“ alternativu,
kterou nastavuje doplněk (okoun-kapybara-plus.user.js, funkce fakta()):

    X:has(.welcome-section a[href$="#vzhled-modra"])
 →  X:is(:has(.welcome-section a[href$="#vzhled-modra"]), [data-hbx-vzhled~="modra"])

Bez skriptu funguje :has jako dřív. Se skriptem doplněk :has z takových
seznamů za běhu vyškrtne (odlehciHas) – každá drobná změna stránky pak
nepřepočítává styl celé stránky. Firefox 115 (bez :has) použije rovnou
pomocnou alternativu, takže tyto vzhledy dostane taky.

Spouštět z kořene repa; je idempotentní (už převedené :has přeskočí)."""
import re, sys, pathlib

koren = pathlib.Path(__file__).resolve().parent.parent
cesta = koren / 'okoun-kapybara.css'
css = cesta.read_text(encoding='utf-8')

HODINY_ZDROJ = ('.posts > article.post:first-of-type .post-header button.date, '
                '.threads > section.thread:first-of-type > article.post:last-of-type .post-header button.date, '
                '.boards-section .list > li:first-child a.row time')
DATUM = '> .post-main > .post-header button.date'


def autori(seznam):
    """[aria-label="Profil uživatele X"], … → [data-hbx-autor="X"], …"""
    polozky = [p.strip() for p in seznam.split(',')]
    vys = []
    for p in polozky:
        m = re.fullmatch(r'\[aria-label(\^?=)"Profil uživatele ([^"]*)"( i)?\]', p)
        if not m:
            return None
        vys.append('[data-hbx-autor%s"%s"%s]' % (m.group(1), m.group(2), m.group(3) or ''))
    return ', '.join(vys)


def alternativa(arg, subjekt):
    a = ' '.join(arg.split())
    prispevek = re.search(r'article\.post|\.active-users li', subjekt)
    html = subjekt.startswith('html[data-ui-mode="standard"]') and ' ' not in subjekt.strip()
    if prispevek:
        m = re.fullmatch(r'\.avatar-trigger(\[aria-label\^?="Profil uživatele [^"]*"(?: i)?\])', a)
        if m:
            return autori(m.group(1))
        m = re.fullmatch(r'\.avatar-trigger:is\((.*)\)', a)
        if m and autori(m.group(1)):
            return ':is(%s)' % autori(m.group(1))
        m = re.fullmatch(r'a\.homepage-link\[href\$="#vzhled-(\w+)" i\]', a)
        if m:
            return '[data-hbx-web~="%s" i]' % m.group(1)
        if a == 'a.homepage-link[href*="#vzhled-" i]':
            return '[data-hbx-web]'
    if re.search(r'\.posts > article\.post$', subjekt.strip()) or subjekt.strip().endswith('+ article.post'):
        m = re.fullmatch(re.escape(DATUM) + r'\[title\*=" (\d+):"\]', a)
        if m:
            return '[data-hbx-h="%s"]' % m.group(1)
        m = re.fullmatch(re.escape(DATUM) + r'\[title\^="(\d+)\. "\]', a)
        if m:
            return '[data-hbx-d="%s"]' % m.group(1)
        m = re.fullmatch(re.escape(DATUM) + r'\[title\*="\. (\d+)\. 20"\]', a)
        if m:
            return '[data-hbx-m="%s"]' % m.group(1)
    if html:
        m = re.fullmatch(r':is\(' + re.escape(HODINY_ZDROJ) + r'\)\[title\*=" (\d+):"\]', a)
        if m:
            return '[data-hbx-hodina="%s"]' % m.group(1)
        m = re.fullmatch(r'\.welcome-section a\[href\$="#vzhled-(\w+)"\]', a)
        if m:
            return '[data-hbx-vzhled~="%s"]' % m.group(1)
        if a == '.welcome-section img:is([alt="okoun-tapeta"], [alt="okoun-tapeta-jemna"])':
            return ':is([data-hbx-vzhled~="okoun-tapeta"], [data-hbx-vzhled~="okoun-tapeta-jemna"])'
        if a == '.board-header':
            return '.hbx-f-klub'
        if a == '.posts > article.post':   # jen s :has (viz vlákna 3+ níže)
            return '.hbx-f-posty.hbx-f-posty:not(i)'
        if a == 'main.auth-page':
            return '.hbx-f-auth'
        m = re.fullmatch(r'\.board-header a\.title-link\[href="/boards/([^"]+)"\]', a)
        if m:
            return '[data-hbx-klub="%s"]' % m.group(1)
    # vlákno se 3+ (4+) příspěvky: třídu dává doplněk jen prohlížečům s :has
    # (Firefox 115 zůstává beze změny); dvojitá třída + :not(i) drží stejnou
    # specifičnost jako původní :has(> article.post:nth-of-type(N))
    m = re.fullmatch(r'> article\.post:nth-of-type\(([34])\)', a)
    if m and re.search(r'section\.thread[^ >]*$', subjekt.strip()):
        return '.hbx-f-{0}.hbx-f-{0}:not(i)'.format(m.group(1))
    if re.search(r'\.board-toolbar$', subjekt.strip()) and a == 'textarea, [contenteditable="true"]':
        return '.hbx-psani--otevrene'
    return None


def konec_zavorky(s, i):
    """s[i] == '(' → index odpovídající ')'"""
    hloubka = 0
    uvoz = None
    while i < len(s):
        c = s[i]
        if uvoz:
            if c == uvoz:
                uvoz = None
        elif c in '"\'':
            uvoz = c
        elif c == '(':
            hloubka += 1
        elif c == ')':
            hloubka -= 1
            if hloubka == 0:
                return i
        i += 1
    raise ValueError('neuzavřená závorka')


def subjekt_pred(s, i):
    """Text selektoru od začátku pravidla (po '}' / ';' / '{' / ',') po :has."""
    j = i
    hloubka = 0
    while j > 0:
        c = s[j - 1]
        if c == ')':
            hloubka += 1
        elif c == '(':
            if hloubka > 0:
                hloubka -= 1
        elif c in '{};' or (c == ',' and hloubka == 0) or (c == '/' and s[j - 2] == '*'):
            break
        j -= 1
    return re.sub(r'(:not\(|:is\()+$', '', s[j:i].strip())


vystup = []
pos = 0
prevedeno = 0
for m in re.finditer(r':has\(', css):
    zac = m.start()
    if zac < pos:
        continue
    kon = konec_zavorky(css, m.end() - 1)
    arg = css[m.end():kon]
    pred = css[max(0, zac - 4):zac]
    if pred.endswith(':is('):   # už převedeno
        continue
    subjekt = subjekt_pred(css, zac)
    alt = alternativa(arg, subjekt)
    if not alt:
        continue
    vystup.append(css[pos:zac])
    vystup.append(':is(:has(%s), %s)' % (arg, alt))
    pos = kon + 1
    prevedeno += 1
vystup.append(css[pos:])
cesta.write_text(''.join(vystup), encoding='utf-8')
print('převedeno :has →', prevedeno)
