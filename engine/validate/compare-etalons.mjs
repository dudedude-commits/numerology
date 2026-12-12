// Сверка движка с эталонными картами из CSV (Astro-Databank / Astrotheme).
// Вход: гражданские дата/время/пояс/координаты — проверяется весь путь через публичный API.
import { readFileSync } from 'node:fs'
import { calculateNatalChart } from '../dist/index.js'
import { searchPlaces } from '../dist/geo/search.js'
const SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces']
const KEY = { 'Солнце':'sun','Sun':'sun','Луна':'moon','Moon':'moon','Асцендент':'asc','ASC (Placidus)':'asc','MC':'mc','MC (Placidus)':'mc' }
function parseVal(v) {
  let m = v.match(/^([A-Za-z]+)\s+(\d+)°(\d+)/); if (m) return SIGNS.indexOf(m[1]) * 30 + +m[2] + +m[3] / 60
  m = v.match(/^(\d+)°(\d+)['′]\s*([A-Za-z]+)/); if (m) return SIGNS.indexOf(m[3]) * 30 + +m[1] + +m[2] / 60
  return null
}
function parseCoord(s) { const m = s.match(/(\d+)([nsew])(\d+)/i); if (!m) return null; const v = +m[1] + +m[3] / 60; return /[sw]/i.test(m[2]) ? -v : v }
function parseOffset(s) { const m = s.match(/UTC([+-])(\d+):(\d+)(?::(\d+))?/); if (!m) return null; const v = +m[2] + +m[3] / 60 + (+(m[4] || 0)) / 3600; return m[1] === '-' ? -v : v }
const fmt = (d) => { const s = Math.floor(d / 30); const r = d - s * 30; return `${SIGNS[s]} ${Math.floor(r)}°${String(Math.floor((r % 1) * 60 + 1e-9)).padStart(2, '0')}′` }
const rows = []
for (const file of process.argv.slice(2)) {
  const lines = readFileSync(file, 'utf8').replace(/^﻿/, '').trim().split(/\r?\n/).slice(1)
  for (const l of lines) {
    const f = l.split(';'); if (f.length < 10) continue
    const [type, , , name, date, time, place, zone, what, val] = f
    if (!/^(А|натальная_карта)$/.test(type) || !KEY[what]) continue
    rows.push({ file: file.split('/').pop(), name, date, time, place, zone, key: KEY[what], val, ref: parseVal(val) })
  }
}
const groups = new Map(); for (const r of rows) { const k = r.file + '|' + r.name; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r) }
let worst = 0, n = 0, bad = []
for (const [k, rs] of groups) {
  const r0 = rs[0]; const [y, mo, d] = r0.date.split('-').map(Number); const [h, mi] = r0.time.split(':').map(Number)
  let lat, lon, placeNote = ''
  const parts = r0.place.split(',').map(s => s.trim())
  if (parts.length >= 2 && parseCoord(parts.at(-2)) !== null) { lat = parseCoord(parts.at(-2)); lon = parseCoord(parts.at(-1)) }
  else { const p = searchPlaces(r0.place, 1)[0]; if (!p) { console.log('не найден: ' + r0.place); continue }; lat = p.lat; lon = p.lon; placeNote = ` (геопоиск: ${p.name} ${p.lat.toFixed(2)},${p.lon.toFixed(2)})` }
  const chart = calculateNatalChart({ year: y, month: mo, day: d, hour: h, minute: mi, utcOffsetHours: parseOffset(r0.zone), lat, lon }, { houseSystem: 'placidus' })
  const got = { sun: chart.points.find(p => p.id === 'sun').lon, moon: chart.points.find(p => p.id === 'moon').lon, asc: chart.angles.asc.lon, mc: chart.angles.mc.lon }
  const line = []
  for (const r of rs) {
    const g = got[r.key]; const diff = ((g - r.ref + 540) % 360 - 180) * 60 // угловые минуты
    n++; worst = Math.max(worst, Math.abs(diff))
    line.push(`${r.key}=${fmt(g)} (эт. ${r.val.trim()}, Δ${diff >= 0 ? '+' : ''}${diff.toFixed(1)}′)`)
    if (Math.abs(diff) > 1.0) bad.push(`${r0.name} ${r.key}: Δ${diff.toFixed(1)}′`)
  }
  console.log(`${r0.file.slice(0, 4)} ${r0.name}${placeNote}: ${line.join('; ')}`)
}
console.log(`\nВсего сравнений: ${n}; максимум |Δ| = ${worst.toFixed(2)}′. Вне допуска 1′ (эталон округлён до минуты): ${bad.length}`)
for (const b of bad) console.log('  ' + b)
