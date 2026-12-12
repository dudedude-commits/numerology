// Сверка положений светил с JPL DE421 (Skyfield) и Swiss Ephemeris. Требует npm run build.
import fs from 'node:fs'
import { bodyPosition, PLANETS, POINTS } from '../dist/astro/bodies.js'
import { deltaT } from '../dist/astro/time.js'
const ref = JSON.parse(fs.readFileSync(new URL('./reference.json', import.meta.url)))
const d180 = (a, b) => { let d = (a - b) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d }
const stat = {}
const put = (k, v) => { (stat[k] ??= []).push(Math.abs(v)) }
for (const r of ref) {
  put('ΔT vs swe, s', deltaT(r.jd_ut) - r.deltaT_swe)
  for (const b of [...PLANETS, ...POINTS]) {
    const p = bodyPosition(b, r.jd_tt)
    if (r.jpl[b]) { put(`${b} lon vs JPL ″`, d180(p.lon, r.jpl[b][0]) * 3600); put(`${b} lat vs JPL ″`, (p.lat - r.jpl[b][1]) * 3600) }
    if (r.jpl_osc?.[b] !== undefined) put(`${b} lon vs JPL-osc ″`, d180(p.lon, r.jpl_osc[b]) * 3600)
    put(`${b} lon vs SWE ″`, d180(p.lon, r.swe[b][0]) * 3600)
    put(`${b} speed vs SWE ″/d`, (p.speed - r.swe[b][3]) * 3600)
  }
}
const rows = Object.entries(stat).map(([k, v]) => { v.sort((a, b) => a - b); return [k, (v.reduce((a, b) => a + b, 0) / v.length).toFixed(3), v[Math.floor(v.length * 0.95)].toFixed(3), v[v.length - 1].toFixed(3)] })
console.log('показатель | среднее | 95% | максимум')
for (const r of rows) console.log(r.join(' | '))
