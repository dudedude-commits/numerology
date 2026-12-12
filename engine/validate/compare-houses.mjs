import fs from 'node:fs'
import { computeHouses } from '../dist/astro/houses.js'
const ref = JSON.parse(fs.readFileSync(new URL('./reference.json', import.meta.url)))
const d180 = (a, b) => { let d = (a - b) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d }
const stat = {}; const put = (k, v) => { (stat[k] ??= []).push(Math.abs(v)) }
const worst = {}
for (const r of ref) for (const [sys, h] of Object.entries(r.houses)) {
  if (h.error) continue
  const m = computeHouses(r.jd_ut, r.lat, r.lon, sys)
  put('ARMC', d180(m.armc, h.armc) * 3600); put('ASC', d180(m.asc, h.asc) * 3600); put('MC', d180(m.mc, h.mc) * 3600)
  if (sys === 'placidus') put('Vertex', d180(m.vertex, h.vertex) * 3600)
  for (let i = 1; i <= 12; i++) { const e = Math.abs(d180(m.cusps[i], h.cusps[i - 1]) * 3600); put(sys, e); if (!worst[sys] || e > worst[sys].e) worst[sys] = { e, i, lat: r.lat, mine: m.cusps[i], swe: h.cusps[i - 1] } }
}
console.log('показатель (″) | среднее | 95% | максимум')
for (const [k, v] of Object.entries(stat)) { v.sort((a, b) => a - b); console.log(k, '|', (v.reduce((a, b) => a + b, 0) / v.length).toFixed(3), '|', v[Math.floor(v.length * 0.95)].toFixed(3), '|', v[v.length - 1].toFixed(3)) }
if (process.argv[2]) console.log(worst)
