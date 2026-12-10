"""Spouštět před usercss.py (je idempotentní): pravidla, která z lišty klubu dělají pruh (.board-toolbar,
.hbx-tlacitka-rada), platí jen pro přihlášené: za první část selektoru
html…[data-ui-mode="standard"]… se vloží :not([data-hbx-anonym])."""
import re, pathlib
p = pathlib.Path(__file__).resolve().parent.parent / 'okoun-kapybara.css'
s = open(p).read()
# maska komentářů a řetězců (stejná délka), ať hledáme jen ve skutečných selektorech
mask = re.sub(r'/\*.*?\*/', lambda m: ' ' * len(m.group(0)), s, flags=re.S)
mask = re.sub(r'"[^"\n]*"', lambda m: '"' + 'x' * (len(m.group(0)) - 2) + '"', mask)
out = []
last = 0
count = 0
# prelude = text mezi předchozím { } ; a dalším {
for m in re.finditer(r'[^{};]+\{', mask):
    a, b = m.start(), m.end() - 1
    sel_mask = mask[a:b]
    if sel_mask.lstrip().startswith('@'):
        continue
    sel = s[a:b]
    if '.board-toolbar' not in sel and 'hbx-tlacitka-rada' not in sel:
        continue
    # úvodní komentáře a mezery (v masce jsou to mezery) patří k „lead“, ne k selektoru
    zac = len(sel_mask) - len(sel_mask.lstrip())
    out.append(s[last:a + zac])
    last = a + zac
    a = a + zac
    sel = s[a:b]
    # rozdělit podle čárek mimo závorky
    parts, depth, cur, pos = [], 0, '', 0
    for ch in sel:
        if ch == '(':
            depth += 1
        elif ch == ')':
            depth -= 1
        if ch == ',' and depth == 0:
            parts.append(cur); cur = ''
        else:
            cur += ch
    parts.append(cur)
    novy = []
    for part in parts:
        st = part.lstrip()
        lead = part[:len(part) - len(st)]
        if ('.board-toolbar' in st or 'hbx-tlacitka-rada' in st) and st.startswith('html') and 'data-hbx-anonym' not in st:
            # první složený selektor = do první mezery mimo závorky
            depth = 0
            for i, ch in enumerate(st):
                if ch == '(':
                    depth += 1
                elif ch == ')':
                    depth -= 1
                elif ch in ' >+~\n' and depth == 0:
                    break
            else:
                i = len(st)
            first = st[:i]
            if '[data-ui-mode="standard"]' in first and 'legacy' not in first:
                st = first + ':not([data-hbx-anonym])' + st[i:]
                count += 1
        novy.append(lead + st)
    out.append(s[last:a])
    out.append(','.join(novy))
    last = b
out.append(s[last:])
s2 = ''.join(out)
open(p, 'w').write(s2)
print('upraveno selektorů:', count)
