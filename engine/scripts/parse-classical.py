"""Классический справочник (Claude Doc) → src/texts/astro-classical.json"""
import re, json, sys
t = open(sys.argv[1], encoding='utf-8').read()
def section(title, nxt):
    a = t.index('\n## ' + title); b = t.index('\n## ' + nxt, a + 1) if nxt else len(t)
    return t[a:b]
def rows(block, ncols):
    # таблица: ячейки разделены строками " | "
    cells = [c.strip() for c in re.split(r'\n \| ?', block)]
    return cells
def table(block, ncols):
    # найти начало таблицы: заголовок из ncols ячеек
    parts = re.split(r'\n \| ?\n?', block)
    return parts
PL = {'Солнце':'sun','Луна':'moon','Меркурий':'mercury','Венера':'venus','Марс':'mars','Юпитер':'jupiter','Сатурн':'saturn'}
SG = {'Овен':'aries','Телец':'taurus','Близнецы':'gemini','Рак':'cancer','Лев':'leo','Дева':'virgo','Весы':'libra','Скорпион':'scorpio','Стрелец':'sagittarius','Козерог':'capricorn','Водолей':'aquarius','Рыбы':'pisces'}
def cells_of(block):
    out=[]; 
    for line in block.split('\n'):
        out.append(line)
    # склеиваем: ячейка = текст до строки ' | '
    s='\n'.join(out); cs=[c.strip() for c in s.split('\n |')]
    return [c.strip(' |\n') for c in cs]
res = {'source': 'Справочник «Классическая астрология» (проект, дек. 2026): пересказ Птолемея, Валента, Фирмика, Лилли', 'planets':{}, 'signs':{}, 'houses':{}, 'planetInSign':{}, 'planetInHouse':{}, 'aspects':{}, 'strongWeak':{}}
# Планеты
_ps = section('Планеты','Знаки зодиака'); c = cells_of(_ps[:_ps.index('Характер при')])
for i,x in enumerate(c):
    k = x.split('\n')[-1].strip()
    if k in PL and i+3 < len(c) and PL[k] not in res['planets']:
        res['planets'][PL[k]] = {'nature': c[i+1], 'themes': c[i+2], 'text': c[i+3]}
ps = section('Планеты','Знаки зодиака'); c2 = cells_of(ps[ps.index('Характер при'):])
for i,x in enumerate(c2):
    k = x.split('\n')[-1].strip()
    if k in PL and i+2 < len(c2): res['strongWeak'][PL[k]] = {'strong': c2[i+1], 'growth': c2[i+2]}
# Знаки
c = cells_of(section('Знаки зодиака','Дома'))
for i,x in enumerate(c):
    k = x.split('\n')[-1].strip()
    if k in SG and i+6 < len(c) and SG[k] not in res['signs']:
        res['signs'][SG[k]] = {'elementType': c[i+1], 'ruler': c[i+2], 'exaltation': c[i+3], 'detriment': c[i+4], 'fall': c[i+5], 'text': c[i+6]}
# Дома
c = cells_of(section('Дома','Планета в знаке'))
for i,x in enumerate(c):
    k = x.split('\n')[-1].strip()
    if re.fullmatch(r'\d{1,2}', k) and i+4 < len(c) and k not in res['houses']:
        res['houses'][k] = {'valens': c[i+1], 'lilly': c[i+2], 'joy': c[i+3], 'text': c[i+4]}
# Планета в знаке / доме
for title, nxt, key, KEYS in [('Планета в знаке','Планета в доме','planetInSign',SG), ('Планета в доме','Аспекты','planetInHouse',None)]:
    sec = section(title, nxt)
    for part in re.split(r'\n### ', sec)[1:]:
        pname = part.split('\n')[0].strip(); pid = PL[pname]; res[key][pid] = {}
        c = cells_of(part)
        for i,x in enumerate(c):
            k = x.split('\n')[-1].strip()
            base = re.sub(r'\s*\(.*\)$','',k)
            if KEYS and base in KEYS and i+1 < len(c): res[key][pid][KEYS[base]] = {'text': c[i+1], 'note': (re.search(r'\((.*)\)$',k) or [None,None])[1]}
            if not KEYS and re.fullmatch(r'\d{1,2}', k) and i+1 < len(c): res[key][pid][k] = {'text': c[i+1]}
# Аспекты
AS = {'Соединение':'conjunction','Секстиль':'sextile','Квадрат':'square','Трин':'trine','Оппозиция':'opposition'}
c = cells_of(section('Аспекты','Где источники расходятся'))
for i,x in enumerate(c):
    k = x.split('\n')[-1].strip()
    if k in AS and i+3 < len(c) and AS[k] not in res['aspects']: res['aspects'][AS[k]] = {'ptolemy': c[i+2], 'text': c[i+3]}
json.dump(res, open(sys.argv[2],'w',encoding='utf-8'), ensure_ascii=False, indent=1)
print({k: (len(v) if isinstance(v,dict) else '') for k,v in res.items()}, {p: len(v) for p,v in res['planetInSign'].items()}, {p: len(v) for p,v in res['planetInHouse'].items()})
