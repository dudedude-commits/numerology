// Рисует натальную карту на canvas: используется как текстура (гравировка) во всех направлениях.
import { SKY } from './sky.js'
export const SIGNS = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'].map((g) => g + '︎')
export const GLYPH = { sun: '☉', moon: '☽', mercury: '☿', venus: '♀', mars: '♂', jupiter: '♃', saturn: '♄', uranus: '♅', neptune: '♆', pluto: '♇', trueNode: '☊' }
export { SKY }

export function ang(lon) { return Math.PI - ((lon - SKY.asc) * Math.PI) / 180 } // ASC слева
export function xy(lon, r) { const a = ang(lon); return [r * Math.cos(a), r * Math.sin(a)] }

export function drawChart(size, o = {}) {
  const c = document.createElement('canvas'); c.width = c.height = size
  const g = c.getContext('2d'); const S = size / 1000
  const ink = o.ink ?? '#d8d2bf', ink2 = o.ink2 ?? 'rgba(216,210,191,.55)', ink3 = o.ink3 ?? 'rgba(216,210,191,.25)'
  const red = o.red ?? '#c23a36', soft = o.soft ?? 'rgba(216,210,191,.6)'
  if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, size, size) }
  g.translate(size / 2, size / 2); g.scale(S, S)
  const R = { out: 480, band: 410, planet: 345, deg: 304, inner: 272, house: 160 }
  const circle = (r, w, col) => { g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.lineWidth = w; g.strokeStyle = col; g.stroke() }
  const line = (a, b, w, col) => { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineWidth = w; g.strokeStyle = col; g.stroke() }
  circle(R.out, 2.4, ink); circle(R.out - 10, 1, ink2); circle(R.band, 1.8, ink); circle(R.inner, 1.2, ink3); circle(R.house, 1.2, ink3)
  for (let i = 0; i < 360; i++) { const L = i % 10 === 0 ? 16 : i % 5 === 0 ? 10 : 5; line(xy(i, R.band), xy(i, R.band - L), i % 5 ? 0.8 : 1.2, ink2) }
  g.textAlign = 'center'; g.textBaseline = 'middle'
  for (let i = 0; i < 12; i++) {
    line(xy(i * 30, R.band), xy(i * 30, R.out - 10), 1.2, ink2)
    const [x, y] = xy(i * 30 + 15, (R.band + R.out - 10) / 2)
    g.font = `40px "Noto Sans Symbols"`; g.fillStyle = ink; g.fillText(SIGNS[i], x, y)
  }
  SKY.cusps.forEach((c0, i) => {
    const axis = i % 3 === 0
    line(xy(c0, R.house), xy(c0, axis ? R.out + 4 : R.band), axis ? 2.2 : 1, axis ? ink : ink3)
    const nx = SKY.cusps[(i + 1) % 12]; const mid = c0 + ((((nx - c0) % 360) + 360) % 360) / 2
    const [x, y] = xy(mid, R.house + 20); g.font = `500 19px "Golos Text"`; g.fillStyle = ink2; g.fillText(String(i + 1), x, y)
  })
  const by = Object.fromEntries(SKY.pts.map((p) => [p.id, p]))
  for (const a of SKY.asp) {
    if (a.n === 'neutral') continue
    const p1 = xy(by[a.a].lon, R.inner - 4), p2 = xy(by[a.b].lon, R.inner - 4)
    g.beginPath(); g.moveTo(p1[0], p1[1]); g.quadraticCurveTo((p1[0] + p2[0]) * 0.42, (p1[1] + p2[1]) * 0.42, p2[0], p2[1])
    g.lineWidth = a.n === 'tense' ? 2.4 : 1.4; g.strokeStyle = a.n === 'tense' ? red : soft
    g.setLineDash(a.n === 'tense' ? [] : [3, 8]); g.stroke(); g.setLineDash([])
  }
  // разнести планеты
  const s = [...SKY.pts].sort((a, b) => a.lon - b.lon).map((p) => ({ p, a: p.lon }))
  for (let it = 0; it < 30; it++) for (let i = 0; i < s.length; i++) { const A = s[i], B = s[(i + 1) % s.length]; let gap = B.a - A.a; if (i === s.length - 1) gap += 360; if (gap < 9) { const d = (9 - gap) / 2; A.a -= d; B.a += d } }
  for (const { p, a } of s) {
    line(xy(p.lon, R.band), xy(p.lon, R.band - 22), 1.6, ink)
    const [x, y] = xy(a, R.planet); g.font = `48px "Noto Sans Symbols"`; g.fillStyle = o.planet ?? ink; g.fillText(GLYPH[p.id] ?? '•', x, y)
    const [dx, dy] = xy(a, R.deg); g.font = `500 17px "Golos Text"`; g.fillStyle = ink2; g.fillText(`${Math.floor(((p.lon % 30) + 30) % 30)}°`, dx, dy)
  }
  return c
}
