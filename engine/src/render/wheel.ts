/** SVG-колесо натальной карты (без зависимостей). Асцендент слева, как принято. Второе кольцо — соляр/транзиты. */
import type { NatalChart } from '../astro/chart.js'
import { ASPECTS } from '../astro/aspects.js'
import { SIGNS, SIGN_GLYPH, BODY_GLYPH, elementOf } from '../astro/zodiac.js'
import type { BodyId } from '../astro/bodies.js'

export interface WheelOptions { size?: number; outer?: { lon: number; id: BodyId }[]; title?: string; theme?: 'light' | 'dark' }
const EL_COLOR = { fire: '#e4572e', earth: '#6a994e', air: '#e9b44c', water: '#3a86ff' }

export function renderWheel(ch: NatalChart, o: WheelOptions = {}): string {
  const S = o.size ?? 640, c = S / 2
  const dark = o.theme === 'dark'
  const fg = dark ? '#e8e6f0' : '#1f1d2b', bg = dark ? '#14121c' : '#fffdf8', mute = dark ? '#5d5a70' : '#b9b4a6'
  const asc = ch.houses?.asc ?? 0
  // экранный угол: Асцендент на 180° (слева), долгота растёт против часовой
  const ang = (lon: number) => ((180 + lon - asc) * Math.PI) / 180
  const pt = (lon: number, r: number) => [c + r * Math.cos(ang(lon)), c - r * Math.sin(ang(lon))]
  const R0 = S * 0.44, R1 = S * 0.375, R2 = S * 0.30, R3 = S * 0.20, Rout = o.outer ? S * 0.325 : R2
  const f = (n: number) => n.toFixed(1)
  const parts: string[] = []
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${S}" height="${S}" font-family="'DejaVu Sans','Segoe UI Symbol',sans-serif">`)
  parts.push(`<rect width="${S}" height="${S}" fill="${bg}"/>`)
  parts.push(`<circle cx="${c}" cy="${c}" r="${R0}" fill="none" stroke="${fg}" stroke-width="1.5"/><circle cx="${c}" cy="${c}" r="${R1}" fill="none" stroke="${fg}"/><circle cx="${c}" cy="${c}" r="${R3}" fill="none" stroke="${mute}"/>`)
  if (o.outer) parts.push(`<circle cx="${c}" cy="${c}" r="${Rout}" fill="none" stroke="${mute}" stroke-dasharray="3 3"/>`)
  // знаки
  SIGNS.forEach((s, i) => {
    const a0 = i * 30, a1 = a0 + 30
    const [x0, y0] = pt(a0, R0), [x1, y1] = pt(a0, R1)
    parts.push(`<line x1="${f(x0)}" y1="${f(y0)}" x2="${f(x1)}" y2="${f(y1)}" stroke="${fg}"/>`)
    const [gx, gy] = pt(a0 + 15, (R0 + R1) / 2)
    parts.push(`<text x="${f(gx)}" y="${f(gy)}" font-size="${S * 0.04}" text-anchor="middle" dominant-baseline="central" fill="${EL_COLOR[elementOf(s)]}">${SIGN_GLYPH[s]}︎</text>`)
    for (let d = a0 + 5; d < a1; d += 5) { const [a, b] = pt(d, R1), [e, g] = pt(d, R1 + (d % 10 === 0 ? 8 : 4)); parts.push(`<line x1="${f(a)}" y1="${f(b)}" x2="${f(e)}" y2="${f(g)}" stroke="${mute}"/>`) }
  })
  // дома
  if (ch.houses) {
    for (let i = 1; i <= 12; i++) {
      const lon = ch.houses.cusps[i]; const axis = i === 1 || i === 4 || i === 7 || i === 10
      const [x0, y0] = pt(lon, R1), [x1, y1] = pt(lon, R3)
      parts.push(`<line x1="${f(x0)}" y1="${f(y0)}" x2="${f(x1)}" y2="${f(y1)}" stroke="${axis ? fg : mute}" stroke-width="${axis ? 2 : 1}"/>`)
      const next = ch.houses.cusps[i % 12 + 1]; const mid = lon + (((next - lon) % 360 + 360) % 360) / 2
      const [nx, ny] = pt(mid, R3 + S * 0.016)
      parts.push(`<text x="${f(nx)}" y="${f(ny)}" font-size="${S * 0.022}" text-anchor="middle" dominant-baseline="central" fill="${mute}">${i}</text>`)
    }
    for (const [lab, lon] of [['ASC', ch.houses.asc], ['MC', ch.houses.mc]] as const) { const [x, y] = pt(lon, R0 + S * 0.03); parts.push(`<text x="${f(x)}" y="${f(y)}" font-size="${S * 0.022}" text-anchor="middle" dominant-baseline="central" fill="${fg}" font-weight="bold">${lab}</text>`) }
  }
  // планеты с раздвижкой
  const place = (items: { lon: number; id: BodyId; retro?: boolean }[], r: number, minGap: number) => {
    const sorted = [...items].sort((a, b) => a.lon - b.lon).map((p) => ({ ...p, disp: p.lon }))
    for (let it = 0; it < 30; it++) for (let i = 0; i < sorted.length; i++) {
      const a = sorted[i], b = sorted[(i + 1) % sorted.length]; if (a === b) continue
      const gap = ((b.disp - a.disp) % 360 + 360) % 360
      if (gap < minGap) { const push = (minGap - gap) / 2; a.disp -= push; b.disp += push }
    }
    for (const p of sorted) {
      const [x, y] = pt(p.disp, r), [tx, ty] = pt(p.lon, R1), [mx, my] = pt(p.disp, r + S * 0.03)
      parts.push(`<line x1="${f(tx)}" y1="${f(ty)}" x2="${f(mx)}" y2="${f(my)}" stroke="${mute}" stroke-width="0.6"/>`)
      parts.push(`<text x="${f(x)}" y="${f(y)}" font-size="${S * 0.038}" text-anchor="middle" dominant-baseline="central" fill="${fg}">${BODY_GLYPH[p.id]}︎</text>`)
      const [lx, ly] = pt(p.disp, r - S * 0.045)
      parts.push(`<text x="${f(lx)}" y="${f(ly)}" font-size="${S * 0.019}" text-anchor="middle" dominant-baseline="central" fill="${mute}">${Math.floor(p.lon % 30)}°${p.retro ? 'R' : ''}</text>`)
    }
  }
  place(ch.points.map((p) => ({ lon: p.lon, id: p.id, retro: p.retrograde && !p.id.includes('Node') })), o.outer ? S * 0.275 : S * 0.30, 7)
  if (o.outer) place(o.outer, S * 0.35, 6)
  // аспекты
  const lonOf = (id: string) => id === 'asc' ? ch.houses?.asc : id === 'mc' ? ch.houses?.mc : ch.points.find((p) => p.id === id)?.lon
  for (const a of ch.aspects) {
    if (!ASPECTS[a.kind].major || a.kind === 'conjunction' || /Node|Lilith/.test(a.a + a.b)) continue
    const la = lonOf(a.a), lb = lonOf(a.b); if (la === undefined || lb === undefined) continue
    const [x0, y0] = pt(la, R3 - 2), [x1, y1] = pt(lb, R3 - 2)
    const col = ASPECTS[a.kind].nature === 'tense' ? '#d62839' : '#2a9d8f'
    parts.push(`<line x1="${f(x0)}" y1="${f(y0)}" x2="${f(x1)}" y2="${f(y1)}" stroke="${col}" stroke-width="${(0.6 + 1.6 * a.exactness).toFixed(2)}" opacity="0.8"/>`)
  }
  if (o.title) parts.push(`<text x="${c}" y="${S * 0.985}" font-size="${S * 0.025}" text-anchor="middle" fill="${fg}">${o.title.replace(/[<&>]/g, '')}</text>`)
  parts.push('</svg>')
  return parts.join('\n')
}
