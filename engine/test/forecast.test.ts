import { describe, it, expect } from 'vitest'
import { calculateNatalChart, periodForecast, interpretForecast, personalYear, personalMonth, personalDay, textsFor, FORECAST_TOPICS } from '../src/index.js'

const ch = calculateNatalChart({ year: 1985, month: 7, day: 15, hour: 14, minute: 30, utcOffsetHours: 4, lat: 55.75, lon: 37.62 })
const birthDate = { year: 1985, month: 7, day: 15 }
const month = periodForecast(ch, { from: { year: 2026, month: 12, day: 12 }, days: 30, birthDate, utcOffsetHours: 0 })

describe('прогноз на период', () => {
  it('новолуния, полнолуния и развороты — на известные даты (UTC)', () => {
    const lun = month.events.filter((e) => e.kind === 'lunation').map((e) => `${e.target} ${e.date}`)
    expect(lun).toEqual(['full 2026-12-24', 'new 2027-01-07'])
    const st = month.events.filter((e) => e.kind === 'station').map((e) => `${e.body} ${e.target} ${e.date}`)
    expect(st).toContain('mars retro 2027-01-10')
  })
  it('личные дни совпадают с нумерологией, все события внутри периода', () => {
    expect(month.dayList.length).toBe(30)
    for (const d of month.dayList) {
      const [y, m, dd] = d.date.split('-').map(Number)
      expect(d.personalDay).toBe(personalDay(personalMonth(personalYear(birthDate, y).value, m), dd))
    }
    for (const e of month.events) expect(e.date >= month.from && e.date <= month.to, e.date).toBe(true)
    for (const t of FORECAST_TOPICS) for (const d of [...month.topics[t].best, ...month.topics[t].careful]) expect(month.dayList.some((x) => x.date === d)).toBe(true)
  })
  it('без времени рождения дома не используются', () => {
    const c2 = calculateNatalChart({ year: 1985, month: 7, day: 15, timeUnknown: true, utcOffsetHours: 4, lat: 55.75, lon: 37.62 })
    const w = periodForecast(c2, { from: { year: 2026, month: 12, day: 12 }, days: 7, birthDate })
    expect(w.noHouses).toBe(true)
    expect(w.dayList.every((d) => d.moonHouse === null)).toBe(true)
    expect(w.events.some((e) => e.kind === 'ingress')).toBe(false)
  })
  it('тексты собираются на ru и en, ключи совпадают, без фатальных и медицинских предсказаний', () => {
    const keys = (o: any, p = ''): string[] => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v, `${p}${k}.`) : [`${p}${k}`]))
    expect(keys(textsFor('en').forecast).sort()).toEqual(keys(textsFor('ru').forecast).sort())
    const bad = /умр|смерть|болезн|диагноз|катастроф|неизбежн|прокля|порча|death|die |disease|diagnos|disaster|inevitabl|curse/i
    for (const loc of ['ru', 'en', 'kk'] as const) {
      const t = interpretForecast(month, { locale: loc, focus: 'love' })
      expect(t.topics[0].topic).toBe('love')
      const all = [...t.months.map((m) => m.text), ...t.highlights.map((h) => h.text), ...t.days.flatMap((d) => [d.text, ...d.events.map((e) => e.text)]), ...t.topics.flatMap((x) => [x.text, ...x.events.map((e) => e.text)])]
      for (const s of all) { expect(s, loc).toBeTruthy(); expect(s).not.toMatch(/\{\w+\}|undefined/); expect(bad.test(s), s).toBe(false) }
    }
  })
})
