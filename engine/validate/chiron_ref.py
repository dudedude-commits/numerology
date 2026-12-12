"""Эталон Хирона: Swiss Ephemeris с файлом seas_18.se1 (только для проверки, в продукт не входит)."""
import sys, json, random, swisseph as swe
swe.set_ephe_path(sys.argv[1])
random.seed(5); out = []
for i in range(400):
    jd = random.uniform(2378496.5 + 60, 2524593.5 - 60) if i % 2 else random.uniform(2415020.5, 2469807.5)
    x, _ = swe.calc(jd, swe.CHIRON, swe.FLG_SWIEPH | swe.FLG_SPEED)
    out.append([jd, x[0], x[1], x[3]])
json.dump(out, sys.stdout)
