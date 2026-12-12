// Converts public scientific series (VSOP87D, ELP/MPP02-DE405, Meeus Pluto, IAU1980 nutation, ΔT)
// from the MIT-licensed `astronomia` package into compact JSON used by our own evaluators.
// Usage: node scripts/build-data.mjs <path-to-astronomia> [vsopThreshold] [elpThreshold]
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url'
const root = process.argv[2]; const vth = Number(process.argv[3] ?? 1e-9); const eth = Number(process.argv[4] ?? 1e-5)
const out = path.resolve('src/astro/data'); fs.mkdirSync(out, { recursive: true })
const imp = async (p) => (await import(pathToFileURL(path.join(root, p)).href)).default
const r = (x, d = 11) => Number(x.toPrecision(d))
let stats = {}
for (const pl of ['mercury','venus','earth','mars','jupiter','saturn','uranus','neptune']) {
  const m = await imp(`data/vsop87D${pl}.js`); const o = {}
  let kept = 0, total = 0
  for (const c of ['L','B','R']) { o[c] = []
    for (const a of Object.keys(m[c]).sort()) {
      const rows = m[c][a]; total += rows.length
      // amplitude scaled for |T|<=3 centuries (1700..2300) – conservative truncation
      const k = rows.filter(([A]) => Math.abs(A) * Math.pow(3, Number(a)) >= vth).map(([A,B,C]) => [r(A), r(B), r(C,14)])
      kept += k.length; o[c][Number(a)] = k }
  }
  stats[pl] = `${kept}/${total}`
  fs.writeFileSync(path.join(out, `vsop87d-${pl}.json`), JSON.stringify(o))
}
{ const m = await imp('data/elpMppDe.js'); const o = { W1: m.W1 }; let kept = 0, total = 0
  for (const c of ['L','B','R']) { o[c] = []
    const th = c === 'R' ? eth * 1 : eth  // L,B in arcsec, R in km
    for (const a of Object.keys(m[c]).sort()) { const rows = m[c][a]; total += rows.length
      const k = rows.filter((row) => Math.abs(row[0]) * Math.pow(3, Number(a)) >= th).map(row => row.map(x => r(x, 14)))
      kept += k.length; o[c][Number(a)] = k } }
  stats.moon = `${kept}/${total}`
  fs.writeFileSync(path.join(out, 'elpmpp02.json'), JSON.stringify(o)) }
{ // Meeus ch.37 Pluto table and IAU1980 nutation table — parsed from source text
  const src = fs.readFileSync(path.join(root, 'src/pluto.js'), 'utf8')
  const rows = [...src.matchAll(/new Pt\(([^)]*)\)/g)].map(m => m[1].split(',').map(Number))
  fs.writeFileSync(path.join(out, 'pluto-meeus37.json'), JSON.stringify(rows)); stats.pluto = rows.length
  const ns = fs.readFileSync(path.join(root, 'src/nutation.js'), 'utf8')
  const block = ns.slice(ns.indexOf('const table22A')); const tab = block.slice(block.indexOf('['), block.indexOf(']\n  ]') + 4)
  const nrows = JSON.parse(tab.replace(/\s+/g,'').replace(/,?\]\]?$/, ']]')); fs.writeFileSync(path.join(out, 'nutation-iau1980.json'), JSON.stringify(nrows)); stats.nutation = nrows.length }
{ const dt = (await import(pathToFileURL(path.join(root, 'src/deltat.js')).href)).default.deltaT
  const tbl = []; for (let y = 1620; y <= 2031.5; y += 0.5) tbl.push(Number(dt(y).toFixed(3)))
  fs.writeFileSync(path.join(out, 'deltat.json'), JSON.stringify({ first: 1620, step: 0.5, table: tbl })) }
console.log(stats)
