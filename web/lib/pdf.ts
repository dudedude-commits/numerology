import 'server-only'
import path from 'node:path'
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import PDFDocument from 'pdfkit'
import { ASPECT_NAMES, BODY_GLYPH, SIGN_GLYPH, SIGNS, elementOf } from '@numerology/engine'
import { report, toSky, deg } from './engine'
import { answerQuiz } from './answer'
import { toEngineInput } from './validate'
import type { OrderData } from './orders'
import type { Sky } from './sky'
import { getDict, INTL, type Lang } from '@/i18n'
import { forecastYear } from '@/components/ReadingView'

/**
 * PDF купленного разбора: обложка с натальной картой (знаки, градусные черточки, куспиды всех 12 домов,
 * планеты, аспекты), таблицы карты и весь текст разбора. Шрифты встраиваются (кириллица, казахские буквы, символы).
 */

const req = createRequire(import.meta.url)
// fontkit приходит вместе с pdfkit: нужен, чтобы для каждого знака выбрать шрифт, в котором он есть
const fontkit = req('fontkit') as { openSync(p: string): { hasGlyphForCodePoint(c: number): boolean } }

const A = path.join(process.cwd(), 'assets')
const FONT_FILES = {
  body: path.join(A, 'og/GolosText-Regular.ttf'),
  bold: path.join(A, 'pdf/GolosText-SemiBold.ttf'),
  head: path.join(A, 'og/Unbounded-Light.ttf'),
  headKz: path.join(A, 'og/UnboundedKZ-Light.ttf'),
  sym: path.join(A, 'pdf/NotoSansSymbols.ttf'),
  sym2: path.join(A, 'pdf/NotoSansSymbols2.ttf'),
} as const
type FontId = keyof typeof FONT_FILES
const CHAINS: Record<'body' | 'bold' | 'head', FontId[]> = {
  body: ['body', 'sym', 'sym2'],
  bold: ['bold', 'sym', 'sym2'],
  head: ['head', 'headKz', 'body', 'sym', 'sym2'],
}
let cover: Partial<Record<FontId, ReturnType<typeof fontkit.openSync>>> | null = null
function fonts() {
  if (!cover) {
    cover = {}
    for (const [k, f] of Object.entries(FONT_FILES)) if (existsSync(f)) cover[k as FontId] = fontkit.openSync(f)
  }
  return cover
}

/** Делит строку на куски по шрифтам: первый шрифт цепочки, где есть знак. Пробелы остаются в текущем куске. */
function runs(s: string, chain: FontId[]) {
  const fs = fonts(), out: { f: FontId; s: string }[] = []
  for (const ch of s.replace(/′/g, '’').replace(/︎/g, '')) {
    const cp = ch.codePointAt(0)!
    // пробелы — всегда основным шрифтом цепочки (в дорисованных шрифтах пробела нет или он другой ширины)
    const f: FontId = /\s/.test(ch) ? chain[0] : chain.find((id) => fs[id]?.hasGlyphForCodePoint(cp)) ?? chain[0]
    if (out.length && out[out.length - 1].f === f) out[out.length - 1].s += ch
    else out.push({ f, s: ch })
  }
  return out
}

// Палитра «Дым и созвездие»: тёмная обложка, светлые страницы текста (их удобно печатать)
const C = {
  night: '#0d0812', lilac: '#c8beff', star: '#ffe4b4', ember: '#ff786e', mist: '#8f86b8', line: '#3a3150',
  paper: '#fbf8f3', ink: '#1d1626', soft: '#5d5670', accent: '#5b4f9a', gold: '#a86f1c', rule: '#ddd5e8',
}
const EL = { fire: '#ff8a70', earth: '#b9d98b', air: '#ffe4b4', water: '#8fb8ff' }
const SYS: Record<Lang, Record<string, string>> = {
  ru: { placidus: 'Плацидус', porphyry: 'Порфирий', koch: 'Кох', equal: 'равнодомная', wholeSign: 'целые знаки' },
  kk: { placidus: 'Плацидус', porphyry: 'Порфирий', koch: 'Кох', equal: 'тең үйлер', wholeSign: 'тұтас белгілер' },
  en: { placidus: 'Placidus', porphyry: 'Porphyry', koch: 'Koch', equal: 'Equal', wholeSign: 'Whole Sign' },
}

const PAGE = { w: 595.28, h: 841.89, m: 56 }

export async function buildReadingPdf(data: OrderData, lang: Lang): Promise<Buffer> {
  const T = getDict(lang), t = T.reading, P = T.pdf
  const r = report({ ...toEngineInput(data.input), forecastYear: forecastYear() }, lang)
  const sky = toSky(r.chart, lang)
  const ans = answerQuiz(data.answers, r, lang)
  const i = data.input
  const born = `${String(i.day).padStart(2, '0')}.${String(i.month).padStart(2, '0')}.${i.year}${i.timeUnknown ? `, ${t.timeUnknown}` : `, ${String(i.hour).padStart(2, '0')}:${String(i.minute).padStart(2, '0')}`}, ${i.city}`
  const firstName = i.fullName.trim().split(/\s+/)[0]

  const doc = new PDFDocument({ size: 'A4', margins: { top: PAGE.m, bottom: PAGE.m + 10, left: PAGE.m, right: PAGE.m }, autoFirstPage: false, bufferPages: true, info: { Title: `${P.docTitle} · ${i.fullName}`, Author: T.meta.siteName } })
  for (const [k, f] of Object.entries(FONT_FILES)) if (existsSync(f)) doc.registerFont(k, f)
  const chunks: Buffer[] = []
  doc.on('data', (b: Buffer) => chunks.push(b))
  const done = new Promise<Buffer>((ok) => doc.on('end', () => ok(Buffer.concat(chunks))))

  let dark = true, ink: string = C.ink
  doc.on('pageAdded', () => {
    // фон страницы; цвет текста возвращаем явно — абзац может продолжаться с прошлой страницы
    doc.save().rect(0, 0, PAGE.w, PAGE.h).fill(dark ? C.night : C.paper).restore()
    doc.fillColor(ink)
  })
  const W = PAGE.w - 2 * PAGE.m

  /** Текст с подбором шрифта по знакам. Возвращает высоту. */
  const text = (s: string, o: { chain?: keyof typeof CHAINS; size: number; color: string; x?: number; y?: number; width?: number; align?: 'left' | 'center' | 'right' | 'justify'; gap?: number; lineGap?: number; spacing?: number }) => {
    const rs = runs(s, CHAINS[o.chain ?? 'body'])
    const opts = { width: o.width ?? W, align: o.align ?? 'left', lineGap: o.lineGap ?? o.size * 0.35, paragraphGap: 0, characterSpacing: o.spacing ?? 0 }
    ink = o.color
    doc.fillColor(o.color)
    rs.forEach((run, k) => {
      doc.font(run.f).fontSize(o.size)
      const cont = k < rs.length - 1
      if (k === 0 && (o.x !== undefined || o.y !== undefined)) doc.text(run.s, o.x ?? doc.x, o.y ?? doc.y, { ...opts, continued: cont })
      else doc.text(run.s, { ...opts, continued: cont })
    })
    doc.x = PAGE.m
    if (o.gap) doc.y += o.gap
  }
  /** Подпись по центру в точке (для круга); не двигает курсор. */
  const label = (s: string, x: number, y: number, size: number, color: string, chain: keyof typeof CHAINS = 'body') => {
    const sx = doc.x, sy = doc.y, w = size * Math.max(2, s.length) * 1.2
    const rs = runs(s, CHAINS[chain])
    doc.fillColor(color)
    if (rs.length === 1) doc.font(rs[0].f).fontSize(size).text(rs[0].s, x - w / 2, y - size * 0.62, { width: w, align: 'center', lineBreak: false })
    else {
      let total = 0
      for (const run of rs) total += doc.font(run.f).fontSize(size).widthOfString(run.s)
      let cx = x - total / 2
      for (const run of rs) { doc.font(run.f).fontSize(size).text(run.s, cx, y - size * 0.62, { lineBreak: false }); cx += doc.widthOfString(run.s) }
    }
    doc.x = sx; doc.y = sy
  }
  const ensure = (h: number) => { if (doc.y + h > PAGE.h - PAGE.m - 10) doc.addPage() }
  const h2 = (s: string) => { ensure(90); doc.y += 6; text(s, { chain: 'head', size: 17, color: C.accent, gap: 10, lineGap: 3 }) }
  const h3 = (s: string) => { ensure(70); text(s, { chain: 'bold', size: 12.5, color: C.ink, gap: 5 }) }
  const para = (s: string, o: { size?: number; color?: string } = {}) => text(s, { size: o.size ?? 10.8, color: o.color ?? C.ink, align: 'left', gap: 8, lineGap: 3.6 })
  const rule = () => { ensure(20); doc.save().moveTo(PAGE.m, doc.y + 4).lineTo(PAGE.m + W, doc.y + 4).lineWidth(0.6).strokeColor(C.rule).stroke().restore(); doc.y += 14 }

  // ───────────── 1. Обложка: натальная карта ─────────────
  doc.addPage()
  text(`${T.meta.siteName.toUpperCase()}  ·  ${t.methodLine}`, { size: 8.5, color: C.mist, y: PAGE.m - 12, spacing: 0.6, gap: 14 })
  text(t.h1(firstName), { chain: 'head', size: 24, color: C.lilac, lineGap: 4, gap: 8 })
  text(i.fullName, { chain: 'bold', size: 12, color: C.star, gap: 2 })
  text(born, { size: 10, color: C.mist })
  const top = doc.y + 18
  const bottomRoom = 74
  const R = Math.min(W / 2 - 22, (PAGE.h - top - bottomRoom - PAGE.m) / 2 - 22)
  const cx = PAGE.w / 2, cy = top + 22 + R
  drawWheel(doc, sky, cx, cy, R, label)
  // легенда
  let ly = cy + R + 34
  const lg = (x: number, col: string, s: string) => { doc.save().moveTo(x, ly + 5).lineTo(x + 22, ly + 5).lineWidth(1.4).strokeColor(col).stroke().restore(); text(s, { size: 8.5, color: C.mist, x: x + 28, y: ly, width: 200 }) }
  lg(PAGE.m, C.ember, P.tense); lg(PAGE.m + 170, C.lilac, P.soft)
  text(`R — ${P.retro}`, { size: 8.5, color: C.mist, x: PAGE.m + 330, y: ly, width: 180 })
  ly += 16
  text(r.chart.houses ? P.system(SYS[lang][r.chart.houses.system] ?? r.chart.houses.system) : P.noHouses, { size: 8.5, color: C.mist, x: PAGE.m, y: ly, width: W })

  // ───────────── 2. Карта в цифрах ─────────────
  dark = false
  doc.addPage()
  h2(P.chartTitle)
  const big3 = [
    { t: t.sun, v: deg(r.chart.points.find((p) => p.id === 'sun')!.lon, lang), s: t.sunSub },
    { t: t.moon, v: deg(r.chart.points.find((p) => p.id === 'moon')!.lon, lang), s: t.moonSub },
    ...(r.chart.houses ? [{ t: t.asc, v: deg(r.chart.houses.asc, lang), s: t.ascSub }] : []),
  ]
  for (const b of big3) { text(`${b.t}: ${b.v}. `, { chain: 'bold', size: 10.8, color: C.ink, gap: 1 }); para(b.s, { color: C.soft }) }
  text(t.personalYear(r.annual.year, r.annual.personalYear), { chain: 'bold', size: 10.8, color: C.ink, gap: 1 })
  para(ans.pyText.charAt(0).toUpperCase() + ans.pyText.slice(1) + '.', { color: C.soft })
  doc.y += 6

  // планеты
  h3(P.planets)
  const col = [PAGE.m, PAGE.m + 26, PAGE.m + 190, PAGE.m + 360]
  const row = (cells: string[], o: { bold?: boolean; color?: string } = {}) => {
    ensure(18); const y = doc.y
    cells.forEach((c, k) => k === 0 ? (c && label(c, col[0] + 8, y + 6, 11, C.accent)) : text(c, { chain: o.bold ? 'bold' : 'body', size: 9.8, color: o.color ?? C.ink, x: col[k], y, width: (col[k + 1] ?? PAGE.m + W) - col[k] - 6 }))
    doc.y = y + 17
  }
  row(['', P.colPlanet, P.colPos, r.chart.houses ? P.colHouse : ''], { bold: true, color: C.soft })
  for (const p of sky.points) row([BODY_GLYPH[p.id as keyof typeof BODY_GLYPH] ?? '', `${p.name}${p.retro ? ' R' : ''}`, p.deg, p.house ? String(p.house) : ''])
  doc.y += 8

  // дома
  if (sky.cusps) {
    h3(P.houses)
    ensure(6 * 17 + 10); const y0 = doc.y
    sky.cusps.forEach((lon, k) => {
      const c0 = k < 6 ? PAGE.m : PAGE.m + W / 2, y = y0 + (k % 6) * 17
      text(P.houseN(k + 1), { chain: 'bold', size: 9.8, color: C.accent, x: c0, y, width: 70 })
      text(deg(lon, lang), { size: 9.8, color: C.ink, x: c0 + 72, y, width: W / 2 - 80 })
    })
    doc.y = y0 + 6 * 17 + 8
  }

  // аспекты
  const asp = sky.aspects.filter((a) => !/Node|Lilith/.test(a.a + a.b))
  if (asp.length) {
    h3(P.aspects)
    const nm = (id: string) => sky.points.find((p) => p.id === id)?.name ?? id
    for (const a of asp) {
      ensure(15)
      text(`${nm(a.a)} — ${ASPECT_NAMES[lang][a.kind as keyof (typeof ASPECT_NAMES)['ru']]} — ${nm(a.b)} (${P.orb} ${Math.abs(a.orb).toFixed(1)}°)`, { size: 9.2, color: a.nature === 'tense' ? '#b0403a' : C.accent, gap: 3 })
    }
    doc.y += 6
  }

  // ───────────── 3. Ответ ─────────────
  doc.y += 8; rule()
  h2(t.about(ans.topicAcc))
  if (ans.heard.length) { text(t.yourAnswers, { chain: 'bold', size: 9.5, color: C.soft, gap: 3 }); for (const h of ans.heard) text(`·  ${h}`, { size: 9.5, color: C.soft, gap: 2 }); doc.y += 8 }
  for (const p of ans.paragraphs) para(p)
  if (ans.basis.length) { doc.y += 4; text(t.basis, { chain: 'bold', size: 9.5, color: C.soft, gap: 3 }); for (const b of ans.basis) text(`·  ${b}`, { size: 9.5, color: C.soft, gap: 2 }) }

  // год по месяцам
  doc.y += 10; rule()
  h2(t.yearByMonths(r.annual.year))
  para(t.yearByMonthsNote(r.annual.personalYear), { color: C.soft })
  ensure(60)
  const mw = W / 12, my = doc.y + 4
  r.annual.personalMonths.forEach((m, k) => {
    const x = PAGE.m + k * mw
    doc.save().roundedRect(x + 2, my, mw - 4, 46, 5).lineWidth(0.6).strokeColor(C.rule).stroke().restore()
    text(t.monthsShort[m.month - 1], { size: 8, color: C.soft, x: x + 2, y: my + 6, width: mw - 4, align: 'center' })
    text(String(m.value), { chain: 'head', size: 15, color: C.gold, x: x + 2, y: my + 20, width: mw - 4, align: 'center' })
  })
  doc.y = my + 60

  // ───────────── 4. Разделы трактовок ─────────────
  for (const s of r.text) {
    doc.y += 6; rule()
    h2(s.title)
    if (s.intro) para(s.intro, { color: C.soft })
    for (const it of s.items) {
      ensure(80)
      text(it.value ? `${it.title}  ·  ${it.value}` : it.title, { chain: 'bold', size: 11, color: C.ink, gap: 3 })
      para(it.text)
      if (it.source) text(it.source, { size: 8, color: C.soft, gap: 10 })
    }
  }
  doc.y += 8; rule()
  text(`${r.disclaimer} ${T.disclaimer}`, { size: 8.5, color: C.soft, lineGap: 2.5 })

  // колонтитулы
  const range = doc.bufferedPageRange()
  const made = new Date().toLocaleDateString(INTL[lang], { day: 'numeric', month: 'long', year: 'numeric' })
  for (let k = range.start; k < range.start + range.count; k++) {
    doc.switchToPage(k)
    const y = PAGE.h - PAGE.m + 18
    const savedBottom = doc.page.margins.bottom
    doc.page.margins.bottom = 0
    text(`${T.meta.siteName} · ${i.fullName} · ${made}`, { size: 7.5, color: k === 0 ? C.line : C.soft, x: PAGE.m, y, width: W - 40 })
    text(`${k + 1} / ${range.count}`, { size: 7.5, color: k === 0 ? C.line : C.soft, x: PAGE.m + W - 60, y, width: 60, align: 'right' })
    doc.page.margins.bottom = savedBottom
  }
  doc.end()
  return done
}

type Label = (s: string, x: number, y: number, size: number, color: string, chain?: 'body' | 'bold' | 'head') => void

/** Колесо: кольцо знаков с градусными черточками, куспиды 12 домов с градусами, планеты, линии аспектов. */
function drawWheel(doc: PDFKit.PDFDocument, sky: Sky, cx: number, cy: number, R: number, label: Label) {
  const asc = sky.asc ?? 0
  const ang = (lon: number) => ((180 + lon - asc) * Math.PI) / 180
  const pt = (lon: number, r: number): [number, number] => [cx + r * Math.cos(ang(lon)), cy - r * Math.sin(ang(lon))]
  const R0 = R, R1 = R * 0.84, RT = R1, R3 = R * 0.40
  const line = (a: [number, number], b: [number, number], color: string, w: number, op = 1) => { doc.save().moveTo(a[0], a[1]).lineTo(b[0], b[1]).lineWidth(w).strokeColor(color).strokeOpacity(op).stroke().restore() }
  const circle = (r: number, color: string, w: number, fill?: string) => { doc.save().circle(cx, cy, r).lineWidth(w); if (fill) doc.fillColor(fill).fillAndStroke(fill, color); else doc.strokeColor(color).stroke(); doc.restore() }

  // мягкое свечение
  for (let k = 6; k >= 1; k--) doc.save().circle(cx, cy, R0 + k * 5).fillColor(C.lilac).fillOpacity(0.012 * (7 - k)).fill().restore()
  circle(R0, C.lilac, 1.2, '#140d1d')
  circle(R1, C.lilac, 0.8)
  circle(R3, C.line, 0.8)

  // знаки
  SIGNS.forEach((s, k) => {
    const a0 = k * 30
    line(pt(a0, R0), pt(a0, R1), C.lilac, 0.8, 0.8)
    const [gx, gy] = pt(a0 + 15, (R0 + R1) / 2)
    label(SIGN_GLYPH[s], gx, gy, R * 0.07, EL[elementOf(s)])
  })
  // градусные черточки: каждый градус, длиннее на 5° и 10°
  for (let d = 0; d < 360; d++) {
    if (d % 30 === 0) continue
    const len = d % 10 === 0 ? R * 0.045 : d % 5 === 0 ? R * 0.03 : R * 0.015
    line(pt(d, RT), pt(d, RT - len), C.mist, d % 5 === 0 ? 0.6 : 0.35, 0.9)
  }

  // дома: куспиды всех 12 домов, оси толще, градус куспида снаружи круга
  if (sky.cusps) {
    sky.cusps.forEach((lon, k) => {
      const n = k + 1, axis = n === 1 || n === 4 || n === 7 || n === 10
      line(pt(lon, R1 - R * 0.05), pt(lon, R3), axis ? C.star : C.mist, axis ? 1.4 : 0.6, axis ? 0.95 : 0.75)
      if (axis) line(pt(lon, R0), pt(lon, R0 + R * 0.06), C.star, 1.4)
      const next = sky.cusps![(k + 1) % 12], span = ((next - lon) % 360 + 360) % 360
      const [nx, ny] = pt(lon + span / 2, R3 + R * 0.055)
      label(String(n), nx, ny, R * 0.042, C.mist)
      const l = ((lon % 360) + 360) % 360, deg = Math.floor(l % 30)
      const [dx, dy] = pt(lon, R0 + (axis ? R * 0.13 : R * 0.07))
      label(`${deg}°${SIGN_GLYPH[SIGNS[Math.floor(l / 30)]]}`, dx, dy, R * 0.04, axis ? C.star : C.mist)
    })
    const ax: [string, number][] = [['ASC', sky.cusps[0]], ['IC', sky.cusps[3]], ['DSC', sky.cusps[6]], ['MC', sky.cusps[9]]]
    for (const [s, lon] of ax) { const [x, y] = pt(lon, R0 + R * 0.13); label(s, x, y + (y > cy + R * 0.5 ? 1 : -1) * R * 0.065, R * 0.036, C.star, 'bold') }
  }

  // аспекты
  const pos = new Map(sky.points.map((p) => [p.id, p.lon]))
  for (const a of sky.aspects) {
    if (a.kind === 'conjunction' || /Node|Lilith/.test(a.a + a.b)) continue
    const la = pos.get(a.a), lb = pos.get(a.b); if (la === undefined || lb === undefined) continue
    const exact = Math.max(0, 1 - Math.abs(a.orb) / 8)
    line(pt(la, R3 - 2), pt(lb, R3 - 2), a.nature === 'tense' ? C.ember : C.lilac, 0.5 + 1.3 * exact, 0.45 + 0.45 * exact)
  }

  // планеты с раздвижкой
  const Rp = R * 0.66, gap = 8.5
  const items = [...sky.points].sort((a, b) => a.lon - b.lon).map((p) => ({ ...p, disp: p.lon }))
  for (let it = 0; it < 40; it++) for (let k = 0; k < items.length; k++) {
    const a = items[k], b = items[(k + 1) % items.length]; if (a === b) continue
    const g = ((b.disp - a.disp) % 360 + 360) % 360
    if (g < gap) { const push = (gap - g) / 2; a.disp -= push; b.disp += push }
  }
  for (const p of items) {
    line(pt(p.lon, R1), pt(p.lon, R1 - R * 0.05), C.star, 1.1)
    line(pt(p.lon, R1 - R * 0.05), pt(p.disp, Rp + R * 0.07), C.mist, 0.4, 0.7)
    doc.save().circle(...pt(p.lon, R3 - 2), 1.6).fillColor(C.star).fill().restore()
    const [x, y] = pt(p.disp, Rp)
    label(BODY_GLYPH[p.id as keyof typeof BODY_GLYPH] ?? '•', x, y, R * 0.075, C.star)
    const [lx, ly] = pt(p.disp, Rp - R * 0.1)
    label(`${Math.floor(((p.lon % 30) + 30) % 30)}°${p.retro ? 'R' : ''}`, lx, ly, R * 0.036, C.lilac)
  }
}
