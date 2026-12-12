# Оскулирующий узел/апогей Луны по JPL DE421 (геометрические r,v, эклиптика даты) vs Swiss Ephemeris
import json, os, sys, numpy as np, swisseph as swe
from skyfield.api import load_file, load
from skyfield.framelib import ecliptic_frame
import skyfield_data
eph = load_file(os.path.join(os.path.dirname(skyfield_data.__file__), 'data', 'de421.bsp'))
ts = load.timescale(builtin=True)
ref = json.load(open('validate/reference.json'))
mus = {'E+M': (398600.4418+4902.800066), 'E': 398600.4418}
res = []
for r in ref[:60]:
    t = ts.tt_jd(r['jd_tt'])
    pos = (eph['moon'] - eph['earth']).at(t)
    p = pos.frame_xyz_and_velocity(ecliptic_frame)
    rv = p[0].km; vv = p[1].km_per_s*86400
    h = np.cross(rv, vv)
    node = np.degrees(np.arctan2(h[0], -h[1])) % 360
    out = {'node': node}
    for k, mu in mus.items():
        mu *= 86400**2
        e = np.cross(vv, h)/mu - rv/np.linalg.norm(rv)
        out['apo_'+k] = (np.degrees(np.arctan2(e[1], e[0])) + 180) % 360
    dpsi = swe.nut  if False else None
    x,_ = swe.calc(r['jd_tt'], swe.TRUE_NODE, swe.FLG_MOSEPH); y,_ = swe.calc(r['jd_tt'], swe.OSCU_APOG, swe.FLG_MOSEPH)
    xn,_ = swe.calc(r['jd_tt'], swe.TRUE_NODE, swe.FLG_MOSEPH|swe.FLG_NONUT); yn,_ = swe.calc(r['jd_tt'], swe.OSCU_APOG, swe.FLG_MOSEPH|swe.FLG_NONUT)
    d = lambda a,b: ((a-b+180)%360-180)*3600
    res.append([d(out['node'], xn[0]), d(out['apo_E+M'], yn[0]), d(out['apo_E'], yn[0]), d(x[0],xn[0])])
a = np.abs(np.array(res)); print('mean |JPLnode-SWE|, |JPLapo(E+M)-SWE|, |JPLapo(E)-SWE|, nutation part ″:', a.mean(0).round(2), a.max(0).round(2))
