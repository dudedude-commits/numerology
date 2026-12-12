// Сверка домов за полярным кругом со Swiss Ephemeris (validate/polar_ref.py → polar-ref.json): 8 широт × 24 ARMC × 7 систем.
import { housesFromARMC } from '../dist/index.js'
import fs from 'node:fs'
const ref = JSON.parse(fs.readFileSync(new URL('./polar-ref.json', import.meta.url)))
const d = (a, b) => Math.abs(((a - b + 540) % 360) - 180) * 3600
const stats = {}
for (const r of ref) for (const sys of ['regiomontanus', 'campanus', 'alcabitius', 'placidus', 'koch', 'porphyry', 'wholeSign']) {
  if (!r[sys]) continue
  const h = housesFromARMC(r.armc, r.lat, 23.4392911, sys)
  const st = stats[sys] ??= { n: 0, max: 0, fallback: 0, swissDiffersSys: 0, worst: '' }
  if (h.system !== sys) { st.fallback++; continue }
  let m = 0; for (let i = 1; i <= 12; i++) m = Math.max(m, d(h.cusps[i], r[sys][i - 1]))
  m = Math.max(m, d(h.asc, r.asc))
  st.n++; if (m > st.max) { st.max = m; st.worst = `lat ${r.lat} armc ${r.armc}: ours ${h.cusps.slice(1).map(x=>x.toFixed(2)).join(',')} swe ${r[sys].map(x=>x.toFixed(2)).join(',')}` }
}
for (const [k, v] of Object.entries(stats)) console.log(k, 'n', v.n, 'fallback', v.fallback, 'max″', v.max.toFixed(3), v.max > 1 ? v.worst : '')
