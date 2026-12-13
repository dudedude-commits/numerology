/** Сборка понятного разбора: числа и положения из движка + тексты из базы (с указанием источника). */
import { textsFor } from './texts.js'
import { deep } from './deep.js'
import { REPORT_UI, BODY_NAMES, SIGN_NAMES, DIGNITY_NAMES, ASPECT_NAMES, ANGLE_NAMES, type Locale } from './i18n.js'
import type { NatalChart } from './astro/chart.js'
import { ASPECTS, type AspectKind } from './astro/aspects.js'
import { signOf, formatDeg } from './astro/zodiac.js'
import type { PythagoreanReport } from './numerology/pythagorean.js'

export interface ReportItem { key: string; title: string; value?: string; text: string; source: string }
export interface ReportSection { id: string; title: string; intro?: string; items: ReportItem[] }
export interface InterpretOptions { locale?: Locale }
const CLASSIC = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn']
const OUTER = ['uranus', 'neptune', 'pluto']

export function interpretChart(ch: NatalChart, o: InterpretOptions = {}): ReportSection[] {
  const loc = o.locale ?? 'ru', U = REPORT_UI[loc], { classical: C, modern: M } = textsFor(loc), D = deep(loc)
  const BODY = BODY_NAMES[loc] as Record<string, string>, SIGN = SIGN_NAMES[loc], DIG = DIGNITY_NAMES[loc]
  const nameOf = (id: string) => (id === 'asc' ? ANGLE_NAMES[loc].asc : id === 'mc' ? ANGLE_NAMES[loc].mcShort : BODY[id] ?? id)
  const out: ReportSection[] = []
  const planets: ReportItem[] = []
  for (const p of ch.points) {
    const id = p.id.includes('Node') ? 'node' : p.id.includes('Lilith') ? 'lilith' : p.id
    const parts: string[] = []; let source = ''
    if (CLASSIC.includes(id)) {
      parts.push(C.planets[id].text)
      const s = D.planetSign(id, p.sign) ?? C.planetInSign[id]?.[p.sign]?.text; if (s) parts.push(`${U.inSign(BODY[p.id], SIGN[p.sign])}: ${s}`)
      if (p.house) { const h = D.planetHouse(id, p.house) ?? C.planetInHouse[id]?.[String(p.house)]?.text; if (h) parts.push(`${U.inHouseCap(p.house)}: ${h}`) }
      source = U.srcClassic
    } else {
      parts.push(M.planets[id].text)
      const s = D.planetSign(id, p.sign) ?? (OUTER.includes(id) ? M.planetInSign[id]?.[p.sign] : undefined); if (s) parts.push(`${U.inSign(BODY[p.id], SIGN[p.sign])}: ${s}`)
      if (p.house) { const h = D.planetHouse(id, p.house) ?? M.planetInHouse[id]?.[String(p.house)]; if (h) parts.push(`${U.inHouseCap(p.house)}: ${h}`) }
      source = U.srcModern
    }
    const dig = p.dignity && p.dignity.kinds[0] !== 'peregrine' ? `, ${p.dignity.kinds.map((k) => DIG[k]).join(', ')}` : ''
    planets.push({ key: p.id, title: BODY[p.id] ?? p.name, value: `${formatDeg(p.lon, SIGN)}${p.house ? `, ${U.house(p.house)}` : ''}${p.retrograde && !p.id.includes('Node') ? `, ${U.retro}` : ''}${dig}`, text: parts.join('\n\n'), source })
  }
  out.push({ id: 'planets', title: U.planets, intro: M.generationalNote, items: planets })
  if (ch.angles && ch.houses) {
    const s = signOf(ch.houses.asc)
    out.push({ id: 'angles', title: U.angles, items: [
      { key: 'asc', title: ANGLE_NAMES[loc].asc, value: formatDeg(ch.houses.asc, SIGN), text: D.asc(s) ? `${U.risingSign(SIGN[s])}\n\n${D.asc(s)}` : `${U.risingSign(SIGN[s])} ${C.signs[s].text} ${C.houses['1'].text}`, source: U.srcClassicShort },
      { key: 'mc', title: ANGLE_NAMES[loc].mc, value: formatDeg(ch.houses.mc, SIGN), text: D.mc(signOf(ch.houses.mc)) ?? C.houses['10'].text, source: U.srcClassicShort },
      ...Array.from({ length: 12 }, (_, i) => ({ key: `house${i + 1}`, title: cap(U.house(i + 1)), value: `${U.cusp} ${SIGN[signOf(ch.houses!.cusps[i + 1])]}`, text: C.houses[String(i + 1)].text, source: U.srcHouse(C.houses[String(i + 1)].valens, C.houses[String(i + 1)].lilly) })),
    ] })
  }
  const asp: ReportItem[] = ch.aspects.filter((a) => ASPECTS[a.kind].major).slice(0, 15).map((a) => ({
    key: `${a.a}-${a.b}-${a.kind}`, title: `${nameOf(a.a)} ${ASPECTS[a.kind].glyph} ${nameOf(a.b)}`,
    value: `${ASPECT_NAMES[loc][a.kind]}, ${U.orb} ${a.orb.toFixed(1)}°${a.applying === null ? '' : a.applying ? `, ${U.applying}` : `, ${U.separating}`}`,
    text: D.aspect(a.a, a.b, a.kind) ?? C.aspects[a.kind as AspectKind]?.text ?? M.minorAspects[a.kind], source: U.srcPtolemy,
  }))
  out.push({ id: 'aspects', title: U.aspects, items: asp })
  return out
}
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1)

export function interpretNumerology(r: PythagoreanReport, o: InterpretOptions = {}): ReportSection {
  const loc = o.locale ?? 'ru', U = REPORT_UI[loc], N = textsFor(loc).numerology, D = deep(loc)
  const item = (role: string, v: number, extra = ''): ReportItem => {
    const d = D.number(role, v)
    return { key: role, title: N.roles[role].title, value: String(v), text: d ? `${N.roles[role].intro}\n\n${d}${extra}` : `${N.roles[role].intro} ${N.numbers[String(v)]?.text ?? ''}${extra}`, source: U.srcWestern }
  }
  const items: ReportItem[] = [
    item('lifePath', r.lifePath.value), item('expression', r.expression.value), item('soulUrge', r.soulUrge.value),
    item('personality', r.personality.value), item('birthday', r.birthday.value), item('maturity', r.maturity.value),
  ]
  for (const d of r.karmicDebts) items.push({ key: `debt${d}`, title: U.karmicDebt(d), value: String(d), text: D.karmicDebt(d) ?? N.karmicDebt[String(d)], source: U.srcWesternShort })
  for (const l of r.karmicLessons) items.push({ key: `lesson${l}`, title: U.karmicLesson(l), value: String(l), text: D.karmicLesson(l) ?? N.karmicLesson[String(l)], source: U.srcWesternShort })
  return { id: 'numerology', title: U.numerology, intro: N.disclaimer, items }
}
export const DISCLAIMER = textsFor('ru').numerology.disclaimer as string
export const disclaimerFor = (locale: Locale = 'ru') => textsFor(locale).numerology.disclaimer as string
