"""Эталоны для сверки движка.
1) JPL DE421 через Skyfield (видимые координаты, эклиптика и равноденствие даты) — 1900..2050.
2) Swiss Ephemeris (Moshier) — то же, что использует Astro.com: планеты, узлы, Лилит, дома.
Запуск: python validate/gen_reference.py N SEED > validate/reference.json
"""
import sys, json, random, os
import swisseph as swe
from skyfield.api import load_file, load
from skyfield.framelib import ecliptic_frame
import skyfield_data
N = int(sys.argv[1]) if len(sys.argv) > 1 else 300
random.seed(int(sys.argv[2]) if len(sys.argv) > 2 else 1)
eph = load_file(os.path.join(os.path.dirname(skyfield_data.__file__), 'data', 'de421.bsp'))
ts = load.timescale(builtin=True)
earth = eph['earth']
names = {'sun':'sun','moon':'moon','mercury':'mercury','venus':'venus','mars':'mars barycenter','jupiter':'jupiter barycenter','saturn':'saturn barycenter','uranus':'uranus barycenter','neptune':'neptune barycenter','pluto':'pluto barycenter'}
sweids = {'sun':swe.SUN,'moon':swe.MOON,'mercury':swe.MERCURY,'venus':swe.VENUS,'mars':swe.MARS,'jupiter':swe.JUPITER,'saturn':swe.SATURN,'uranus':swe.URANUS,'neptune':swe.NEPTUNE,'pluto':swe.PLUTO,
          'meanNode':swe.MEAN_NODE,'trueNode':swe.TRUE_NODE,'meanLilith':swe.MEAN_APOG,'trueLilith':swe.OSCU_APOG}
hsys = {'placidus':b'P','koch':b'K','regiomontanus':b'R','campanus':b'C','porphyry':b'O','equal':b'A','wholeSign':b'W','alcabitius':b'B'}
out = []
jd0 = 2415020.5 + 1; jd1 = 2469807.5 - 1   # 1900..2050
for i in range(N):
    jd_ut = random.uniform(jd0, jd1)
    lat = random.uniform(-65, 65); lon = random.uniform(-180, 180)
    t = ts.ut1_jd(jd_ut)
    rec = {'jd_ut': jd_ut, 'jd_tt': t.tt, 'deltaT_skyfield': (t.tt - jd_ut)*86400, 'deltaT_swe': swe.deltat(jd_ut)*86400, 'lat': lat, 'lon': lon, 'jpl': {}, 'swe': {}, 'houses': {}}
    for k, n in names.items():
        a = earth.at(t).observe(eph[n]).apparent()
        la, lo, d = a.frame_latlon(ecliptic_frame)
        rec['jpl'][k] = [lo.degrees, la.degrees, d.au]
    for k, sid in sweids.items():
        x, _ = swe.calc(t.tt, sid, swe.FLG_MOSEPH | swe.FLG_SPEED)
        rec['swe'][k] = [x[0], x[1], x[2], x[3]]
    # оскулирующие узел и апогей по JPL (r,v Луны в истинной эклиптике даты — Skyfield ecliptic_frame уже с нутацией)
    import numpy as np
    pv = (eph['moon'] - eph['earth']).at(t).frame_xyz_and_velocity(ecliptic_frame)
    rv = pv[0].km; vv = pv[1].km_per_s * 86400; hv = np.cross(rv, vv)
    mu = (398600.4418 + 4902.800066) * 86400**2
    ev = np.cross(vv, hv) / mu - rv / np.linalg.norm(rv)
    xn, _ = swe.calc(t.tt, swe.MEAN_NODE, swe.FLG_MOSEPH); xnn, _ = swe.calc(t.tt, swe.MEAN_NODE, swe.FLG_MOSEPH | swe.FLG_NONUT)
    dpsi = xn[0] - xnn[0]
    rec['jpl_osc'] = {'trueNode': np.degrees(np.arctan2(hv[0], -hv[1])) % 360, 'trueLilith': (np.degrees(np.arctan2(ev[1], ev[0])) + 180) % 360}
    for k, c in hsys.items():
        try:
            cusps, ascmc = swe.houses_ex(jd_ut, lat, lon, c, swe.FLG_MOSEPH)
            rec['houses'][k] = {'cusps': list(cusps), 'asc': ascmc[0], 'mc': ascmc[1], 'armc': ascmc[2], 'vertex': ascmc[3]}
        except Exception as e:
            rec['houses'][k] = {'error': str(e)}
    out.append(rec)
json.dump(out, sys.stdout)
