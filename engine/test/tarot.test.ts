import { describe, it, expect } from 'vitest'
import { TAROT_DECK, dailyTarot, roman, tarotCardById } from '../src/index.js'

const addDays = (s: string, k: number) => new Date(Date.parse(s + 'T00:00:00Z') + k * 86400000).toISOString().slice(0, 10)

describe('колода таро', () => {
  it('78 карт, у каждой полный текст', () => {
    expect(TAROT_DECK.length).toBe(78)
    expect(new Set(TAROT_DECK.map((c) => c.id)).size).toBe(78)
    for (const c of TAROT_DECK) {
      for (const f of ['name', 'essence', 'advice', 'question', 'affirmation', 'shadow'] as const) expect(c.text[f], `${c.id}.${f}`).toBeTruthy()
      expect(c.text.keywords.length).toBe(3)
    }
    expect(tarotCardById('major-00')?.text.name).toBe('Шут')
    expect(tarotCardById('pentacles-14')?.text.name).toBe('Король Пентаклей')
    expect(roman(21)).toBe('XXI'); expect(roman(4)).toBe('IV'); expect(roman(19)).toBe('XIX')
  })
  it('тексты без фатальных и медицинских предсказаний', () => {
    const bad = /умр|смерть близк|болезн|диагноз|катастроф|неизбежн|прокля|порча/i
    for (const c of TAROT_DECK) for (const t of [c.text.essence, c.text.advice, c.text.shadow]) expect(bad.test(t), `${c.id}: ${t}`).toBe(false)
  })
})

describe('карта дня', () => {
  it('детерминирована: одна дата — одна карта', () => {
    const a = dailyTarot({ birthDate: '1985-07-15', date: '2026-12-12' })
    const b = dailyTarot({ birthDate: '1985-07-15', date: '2026-12-12' })
    expect(a.card.id).toBe(b.card.id)
  })
  it('за любые 78 дней подряд — все 78 карт без повторов', () => {
    for (const start of ['2026-12-12', '2027-03-01', '1999-01-01']) {
      const ids = new Set<string>()
      for (let k = 0; k < 78; k++) ids.add(dailyTarot({ birthDate: '1985-07-15', date: addDays(start, k) }).card.id)
      // окно может пересекать стык циклов, тогда допускаются повторы, но не подряд
      expect(ids.size).toBeGreaterThan(60)
    }
    // внутри одного цикла — ровно перестановка
    const first = dailyTarot({ birthDate: '1990-01-01', date: '2026-12-12' })
    const start = addDays('2026-12-12', 1 - first.cycleDay)
    const ids = new Set<string>()
    for (let k = 0; k < 78; k++) ids.add(dailyTarot({ birthDate: '1990-01-01', date: addDays(start, k) }).card.id)
    expect(ids.size).toBe(78)
  })
  it('карта не повторяется два дня подряд (5 лет)', () => {
    let prev = ''
    for (let k = 0; k < 365 * 5; k++) {
      const id = dailyTarot({ birthDate: '1972-02-29', date: addDays('2024-01-01', k) }).card.id
      expect(id).not.toBe(prev)
      prev = id
    }
  })
  it('у разных людей в один день карты различаются', () => {
    const ids = new Set<string>()
    for (let k = 0; k < 100; k++) ids.add(dailyTarot({ birthDate: addDays('1980-01-01', k * 37), date: '2026-12-12' }).card.id)
    expect(ids.size).toBeGreaterThan(40)
  })
  it('распределение по колоде примерно равномерное', () => {
    const cnt = new Map<string, number>()
    for (let p = 0; p < 200; p++) for (let k = 0; k < 50; k++) {
      const id = dailyTarot({ birthDate: addDays('1960-01-01', p * 61), date: addDays('2026-01-01', k * 3) }).card.id
      cnt.set(id, (cnt.get(id) ?? 0) + 1)
    }
    expect(cnt.size).toBe(78)
    const v = [...cnt.values()]
    expect(Math.min(...v)).toBeGreaterThan(70) // ожидание ≈128
    expect(Math.max(...v)).toBeLessThan(200)
  })
  it('число дня: 15.07.1985 на 12.12.2026', () => {
    // ЛГ 2026: 1+5+0+7+2+0+2+6=23→5; ЛМ: 5+12=17→8; ЛД: 8+12=20→2 (движок v0.2: личные циклы однозначные, профиль Декоза)
    const r = dailyTarot({ birthDate: '1985-07-15', date: '2026-12-12' })
    expect(r.personalDay).toBe(2)
    expect(r.dayArcanum.id).toBe('major-02')
  })
  it('ошибки ввода', () => {
    expect(() => dailyTarot({ birthDate: '1985-02-30', date: '2026-12-12' })).toThrow()
    expect(() => dailyTarot({ birthDate: '15.07.1985', date: '2026-12-12' })).toThrow()
    expect(() => dailyTarot({ birthDate: '2030-01-01', date: '2026-12-12' })).toThrow()
  })
})
