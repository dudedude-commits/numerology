import fs from 'node:fs'
import { bodyPosition } from '../dist/astro/bodies.js'
const ref = JSON.parse(fs.readFileSync(new URL('./chiron-ref.json', import.meta.url)))
const d180 = (a, b) => { let d = (a - b) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d }
const rows = ref.map(([jd, lon, lat, sp]) => { const p = bodyPosition('chiron', jd); return [2000 + (jd - 2451545) / 365.25, Math.abs(d180(p.lon, lon) * 3600), Math.abs(p.lat - lat) * 3600] })
for (const [lo, hi] of [[1800, 1900], [1900, 2050], [2050, 2200]]) {
  const s = rows.filter((r) => r[0] >= lo && r[0] < hi); const v = s.map((r) => r[1]).sort((a, b) => a - b)
  console.log(`Хирон ${lo}–${hi}: долгота среднее ${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2)}″, 95% ${v[Math.floor(v.length * 0.95)].toFixed(2)}″, макс ${v[v.length - 1].toFixed(2)}″ (n=${v.length})`)
}
