/** Сборка понятного разбора: числа и положения из движка + тексты из базы (с указанием источника). */
import classical from './texts/astro-classical.json' with { type: 'json' }
import modern from './texts/astro-modern.json' with { type: 'json' }
import num from './texts/numerology.json' with { type: 'json' }
import type { NatalChart } from './astro/chart.js'
import { ASPECTS, type AspectKind } from './astro/aspects.js'
import { BODY_RU, SIGN_RU, DIGNITY_RU, signOf } from './astro/zodiac.js'
import type { PythagoreanReport } from './numerology/pythagorean.js'

export interface ReportItem { key: string; title: string; value?: string; text: string; source: string }
export interface ReportSection { id: string; title: string; intro?: string; items: ReportItem[] }
const C = classical as any, M = modern as any, N = num as any
const CLASSIC = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn']
const OUTER = ['uranus', 'neptune', 'pluto']

export function interpretChart(ch: NatalChart): ReportSection[] {
  const out: ReportSection[] = []
  const planets: ReportItem[] = []
  for (const p of ch.points) {
    const id = p.id.includes('Node') ? 'node' : p.id.includes('Lilith') ? 'lilith' : p.id
    const parts: string[] = []; let source = ''
    if (CLASSIC.includes(id)) {
      parts.push(C.planets[id].text)
      const s = C.planetInSign[id]?.[p.sign]; if (s) parts.push(`${BODY_RU[p.id]} в знаке ${SIGN_RU[p.sign]}: ${s.text}`)
      if (p.house) { const h = C.planetInHouse[id]?.[String(p.house)]; if (h) parts.push(`В ${p.house}-м доме: ${h.text}`) }
      source = 'Классика: Птолемей, Валент, Фирмик, Лилли (пересказ)'
    } else {
      parts.push(M.planets[id].text)
      if (OUTER.includes(id)) { const s = M.planetInSign[id]?.[p.sign]; if (s) parts.push(`${BODY_RU[p.id]} в знаке ${SIGN_RU[p.sign]}: ${s}`) }
      if (p.house) { const h = M.planetInHouse[id]?.[String(p.house)]; if (h) parts.push(`В ${p.house}-м доме: ${h}`) }
      source = 'Астрология XX века (пересказ своими словами)'
    }
    const dig = p.dignity && p.dignity.kinds[0] !== 'peregrine' ? `, ${p.dignity.kinds.map((k) => DIGNITY_RU[k]).join(', ')}` : ''
    planets.push({ key: p.id, title: p.name, value: `${p.formatted}${p.house ? `, ${p.house} дом` : ''}${p.retrograde && !p.id.includes('Node') ? ', ретроградно' : ''}${dig}`, text: parts.join(' '), source })
  }
  out.push({ id: 'planets', title: 'Планеты и точки', intro: M.generationalNote, items: planets })
  if (ch.angles && ch.houses) {
    const s = signOf(ch.houses.asc)
    out.push({ id: 'angles', title: 'Асцендент и дома', items: [
      { key: 'asc', title: 'Асцендент', value: ch.angles.asc.formatted, text: `Знак на восходе — ${SIGN_RU[s]}. ${C.signs[s].text} ${C.houses['1'].text}`, source: 'Классика (пересказ)' },
      { key: 'mc', title: 'Середина неба (MC)', value: ch.angles.mc.formatted, text: C.houses['10'].text, source: 'Классика (пересказ)' },
      ...Array.from({ length: 12 }, (_, i) => ({ key: `house${i + 1}`, title: `${i + 1}-й дом`, value: `куспид ${SIGN_RU[signOf(ch.houses!.cusps[i + 1])]}`, text: C.houses[String(i + 1)].text, source: `Валент: ${C.houses[String(i + 1)].valens}; Лилли: ${C.houses[String(i + 1)].lilly}` })),
    ] })
  }
  const asp: ReportItem[] = ch.aspects.filter((a) => ASPECTS[a.kind].major).slice(0, 15).map((a) => ({
    key: `${a.a}-${a.b}-${a.kind}`, title: `${nameOf(a.a)} ${ASPECTS[a.kind].glyph} ${nameOf(a.b)}`,
    value: `${ASPECTS[a.kind].ru}, орбис ${a.orb.toFixed(1)}°${a.applying === null ? '' : a.applying ? ', сходящийся' : ', расходящийся'}`,
    text: C.aspects[a.kind as AspectKind]?.text ?? M.minorAspects[a.kind], source: 'Птолемей, Тетрабиблос I.13 (пересказ)',
  }))
  out.push({ id: 'aspects', title: 'Главные аспекты', items: asp })
  return out
}
const nameOf = (id: string) => (id === 'asc' ? 'Асцендент' : id === 'mc' ? 'MC' : (BODY_RU as any)[id] ?? id)

export function interpretNumerology(r: PythagoreanReport): ReportSection {
  const item = (role: string, v: number, extra = ''): ReportItem => ({ key: role, title: N.roles[role].title, value: String(v), text: `${N.roles[role].intro} ${N.numbers[String(v)]?.text ?? ''}${extra}`, source: 'Западная нумерология: Баллиетт 1908, Кэмпбелл 1931, Джордан 1965 (пересказ)' })
  const items: ReportItem[] = [
    item('lifePath', r.lifePath.value), item('expression', r.expression.value), item('soulUrge', r.soulUrge.value),
    item('personality', r.personality.value), item('birthday', r.birthday.value), item('maturity', r.maturity.value),
  ]
  for (const d of r.karmicDebts) items.push({ key: `debt${d}`, title: `Кармический долг ${d}`, value: String(d), text: N.karmicDebt[String(d)], source: 'Западная нумерология (пересказ)' })
  for (const l of r.karmicLessons) items.push({ key: `lesson${l}`, title: `Кармический урок ${l}`, value: String(l), text: N.karmicLesson[String(l)], source: 'Западная нумерология (пересказ)' })
  return { id: 'numerology', title: 'Нумерологический портрет', intro: N.disclaimer, items }
}
export const DISCLAIMER = N.disclaimer as string
