"""Казахские буквы для Unbounded (шрифт заголовков).

В Unbounded нет Ә Ғ Қ Ң Ө Ұ Ү Һ (есть только І): браузер брал их из
другого шрифта, и заголовки на /kz выглядели лоскутными. Скрипт собирает
маленький дополнительный шрифт «Unbounded KZ» только с этими буквами,
нарисованными из деталей самого Unbounded (лицензия OFL 1.1 позволяет
производные шрифты):

  Ә ә  = Ə ə (латиница, есть в шрифте)      Ө ө = Ɵ ɵ
  Ү    = Y                                    һ   = h
  Һ    = Ч, повёрнутая на 180°
  ү    = v + ножка вниз (толщина основного штриха)
  Ғ ғ  = Г г + перекладина на стойке (толщина горизонтального штриха)
  Қ қ, Ң ң = К к, Н н + хвост как у Ц ц
  Ұ ұ  = Y ү + перекладина

Запуск (нужны fonttools, brotli, skia-pathops):
  curl -L -o /tmp/Unb.ttf 'https://raw.githubusercontent.com/google/fonts/main/ofl/unbounded/Unbounded%5Bwght%5D.ttf'
  python3 scripts/build-kz-font.py /tmp/Unb.ttf assets/fonts assets/og
"""
import sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.pointInsidePen import PointInsidePen
from fontTools.ttLib.removeOverlaps import removeOverlaps
from fontTools.subset import Subsetter, Options
import pathops

WEIGHTS = (200, 300, 400)
NEW = 'ӘәҒғҚқҢңӨөҰұҮүҺһ'


def runs(gs, name, y=None, x=None, lo=-400, hi=1200):
    """Отрезки «внутри контура» вдоль горизонтали y или вертикали x."""
    out, start, prev = [], None, False
    for t in range(lo, hi):
        p = PointInsidePen(gs, (t, y) if x is None else (x, t))
        gs[name].draw(p)
        if p.getResult() and not prev:
            start = t
        if not p.getResult() and prev:
            out.append((start, t))
        prev = p.getResult()
    return out


def build(src, w, outdir, ogdir=None):
    f = instantiateVariableFont(TTFont(src), {'wght': w}, updateFontNames=False)
    gs = f.getGlyphSet()
    cmap = f.getBestCmap()
    g = lambda ch: cmap[ord(ch)]
    hmtx = f['hmtx']
    cap = f['OS/2'].sCapHeight
    xh = f['OS/2'].sxHeight

    # толщины штрихов
    sl, sr = runs(gs, g('Н'), y=cap // 4)[0], runs(gs, g('Н'), y=cap // 4)[-1]
    stem = sr[1] - sr[0]
    hb = runs(gs, g('Н'), x=(sl[1] + sr[0]) // 2)[0]
    bar = hb[1] - hb[0]
    # глубина хвоста Ц
    tail_bottom = min(r[0] for r in runs(gs, g('Ц'), x=runs(gs, g('Ц'), y=-20)[0][0] + 2))
    ltail_bottom = min(r[0] for r in runs(gs, g('ц'), x=runs(gs, g('ц'), y=-20)[0][0] + 2))

    def rect(pen, x0, y0, x1, y1):  # по часовой (внешний контур TrueType)
        pen.moveTo((x0, y0)); pen.lineTo((x0, y1)); pen.lineTo((x1, y1)); pen.lineTo((x1, y0)); pen.closePath()

    def glyph(base, extra=None, transform=None, adv=None):
        rec = DecomposingRecordingPen(gs)
        gs[g(base)].draw(rec)
        tp = TTGlyphPen(None)
        rec.replay(TransformPen(tp, transform) if transform else tp)
        if extra:
            extra(tp)
        return tp.glyph(), adv if adv is not None else hmtx[g(base)][0]

    def tail(base, h):
        # хвост берём из Ц/ц как есть: часть контура ниже базовой линии
        src = 'Ц' if h == 'cap' else 'ц'
        cut = pathops.Path()
        rp = DecomposingRecordingPen(gs); gs[g(src)].draw(rp); rp.replay(cut.getPen())
        box = pathops.Path(); bp = box.getPen()
        tx = runs(gs, g(src), y=-20)[-1][0] - 2  # только хвост, без нижней перекладины
        bp.moveTo((tx, -600)); bp.lineTo((tx, 0)); bp.lineTo((3000, 0)); bp.lineTo((3000, -600)); bp.closePath()
        piece = pathops.op(cut, box, pathops.PathOp.INTERSECTION)
        src_right = runs(gs, g(src), y=10)[-1][1]  # правый край правой стойки Ц
        tgt_right = runs(gs, g(base), y=10)[-1][1]       # правый край ноги/стойки у базовой линии
        dx = tgt_right - src_right
        x1 = piece.bounds[2] + dx
        return lambda p: piece.draw(TransformPen(p, (1, 0, 0, 1, dx, 0))), x1

    def crossbar(base, y, ext):
        r = runs(gs, g(base), y=y)
        return lambda p: rect(p, r[0][0] - ext, y - bar // 2, r[0][1] + ext, y + bar // 2)

    made = {}
    made['Ә'] = glyph('Ə'); made['ә'] = glyph('ə')
    made['Ө'] = glyph('Ɵ'); made['ө'] = glyph('ɵ')
    made['Ү'] = glyph('Y'); made['һ'] = glyph('h')
    adv = hmtx[g('Ч')][0]
    made['Һ'] = glyph('Ч', transform=(-1, 0, 0, -1, adv, cap))
    # ү: v + ножка от вершины вниз
    vx = runs(gs, g('v'), y=6)
    cx = (vx[0][0] + vx[-1][1]) // 2
    made['ү'] = glyph('v', extra=lambda p: rect(p, cx - stem // 2, ltail_bottom, cx + stem // 2, 40))
    # Ғ ғ: перекладина на стойке
    made['Ғ'] = glyph('Г', extra=crossbar('Г', int(cap * 0.47), int(cap * 0.13)))
    made['ғ'] = glyph('г', extra=crossbar('г', int(xh * 0.47), int(xh * 0.16)))
    # Қ Ң қ ң: хвост справа
    for ch, h in (('Қ', 'cap'), ('Ң', 'cap'), ('қ', 'low'), ('ң', 'low')):
        base = {'Қ': 'К', 'Ң': 'Н', 'қ': 'к', 'ң': 'н'}[ch]
        ex, x1 = tail(base, h)
        made[ch] = glyph(base, extra=ex, adv=max(hmtx[g(base)][0], x1 + (hmtx[g(base)][0] - runs(gs, g(base), y=10)[-1][1])))
    # Ұ ұ: перекладина по ножке
    yy = int(cap * 0.3)
    ry = runs(gs, g('Y'), y=yy)[0]
    made['Ұ'] = glyph('Y', extra=lambda p: rect(p, ry[0] - int(cap * 0.17), yy - bar // 2, ry[1] + int(cap * 0.17), yy + bar // 2))
    ug, uadv = made['ү']
    ly = -int(abs(ltail_bottom) * 0.45)
    lx = (cx - stem // 2, cx + stem // 2)

    def ubar(p):
        ug.draw(p, f['glyf'])
        rect(p, lx[0] - int(xh * 0.2), ly - bar // 2, lx[1] + int(xh * 0.2), ly + bar // 2)
    tp = TTGlyphPen(None); ubar(tp)
    made['ұ'] = (tp.glyph(), uadv)

    order = f.getGlyphOrder()
    for ch, (gl, a) in made.items():
        name = f'uni{ord(ch):04X}'
        f['glyf'][name] = gl
        gl.recalcBounds(f['glyf'])
        hmtx[name] = (a, gl.xMin if gl.numberOfContours else 0)
        if name not in order:
            order.append(name)
        for t in f['cmap'].tables:
            if t.isUnicode():
                t.cmap[ord(ch)] = name
    f.setGlyphOrder(order)
    removeOverlaps(f, [f'uni{ord(c):04X}' for c in NEW])

    # только новые буквы — остальное браузер берёт из обычного Unbounded
    opts = Options(); opts.flavor = 'woff2'; opts.layout_features = []; opts.name_IDs = ['*']; opts.notdef_outline = False
    s = Subsetter(opts); s.populate(unicodes=[ord(c) for c in NEW]); s.subset(f)
    for rec in f['name'].names:
        if rec.nameID in (1, 4, 16):
            rec.string = 'Unbounded KZ'
        if rec.nameID == 6:
            rec.string = f'UnboundedKZ-W{w}'
    f.flavor = 'woff2'
    f.save(f'{outdir}/unbounded-kz-{w}.woff2')
    if w == 300 and ogdir:  # для OG-картинок (satori не читает woff2)
        f.flavor = None
        f.save(f'{ogdir}/UnboundedKZ-Light.ttf')
    print(w, 'stem', stem, 'bar', bar, 'ok')


if __name__ == '__main__':
    src, outdir = sys.argv[1], sys.argv[2]
    ogdir = sys.argv[3] if len(sys.argv) > 3 else None
    for w in WEIGHTS:
        build(src, w, outdir, ogdir)
