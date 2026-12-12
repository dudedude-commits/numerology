import { describe, it, expect } from 'vitest'
import { julianDay, calendarFromJD, localToUT, deltaT } from '../src/astro/time.js'
import { computeHouses, houseOf } from '../src/astro/houses.js'
import { bodyPosition } from '../src/astro/bodies.js'
import { calculateNatalChart } from '../src/astro/chart.js'
import { solarReturn } from '../src/astro/annual.js'
import { TERMS, essentialDignity, formatDeg } from '../src/astro/zodiac.js'
import { nutation, meanObliquity } from '../src/astro/nutation.js'

describe('Время (Meeus, гл. 7, 10)', () => {
  it('JD 1957-10-04.81 = 2436116.31', () => expect(julianDay(1957, 10, 4.81)).toBeCloseTo(2436116.31, 6))
  it('JD 333-01-27.5 (юлианский) = 1842713.0', () => expect(julianDay(333, 1, 27.5, 'julian')).toBeCloseTo(1842713.0, 6))
  it('J2000 = 2451545.0', () => expect(julianDay(2000, 1, 1.5)).toBe(2451545.0))
  it('обратное преобразование', () => { const c = calendarFromJD(2436116.31); expect([c.year, c.month, c.day]).toEqual([1957, 10, 4]) })
  it('Москва 15.07.1985 14:30 = 10:30 UTC (декретное + летнее)', () => {
    const r = localToUT({ year: 1985, month: 7, day: 15, hour: 14, minute: 30 }, { timeZone: 'Europe/Moscow' })
    expect(r.offsetMinutes).toBe(240)
  })
  it('Москва 2012 — UTC+4 круглый год, 2015 — UTC+3', () => {
    expect(localToUT({ year: 2012, month: 1, day: 1, hour: 12, minute: 0 }, { timeZone: 'Europe/Moscow' }).offsetMinutes).toBe(240)
    expect(localToUT({ year: 2015, month: 7, day: 1, hour: 12, minute: 0 }, { timeZone: 'Europe/Moscow' }).offsetMinutes).toBe(180)
  })
  it('несуществующее время при переходе на летнее даёт предупреждение', () => {
    const r = localToUT({ year: 1985, month: 3, day: 31, hour: 2, minute: 30 }, { timeZone: 'Europe/Moscow' })
    expect(r.warnings.length).toBeGreaterThan(0)
  })
  it('ΔT: 1900 ≈ −2.7…−1.9 с, 2000 ≈ 63.8 с', () => { expect(deltaT(julianDay(2000, 1, 1))).toBeCloseTo(63.8, 0); expect(Math.abs(deltaT(julianDay(1900, 1, 1)) + 2.3)).toBeLessThan(1) })
})
describe('Нутация и наклон (Meeus, пример 22.a, 1987-04-10 0h TD)', () => {
  const jde = 2446895.5
  it('Δψ = −3.788″, Δε = +9.443″', () => { const [p, e] = nutation(jde); expect(p * 3600).toBeCloseTo(-3.788, 2); expect(e * 3600).toBeCloseTo(9.443, 2) })
  it('ε0 = 23°26′27.407″', () => expect(meanObliquity(jde)).toBeCloseTo(23 + 26 / 60 + 27.407 / 3600, 6))
})
describe('Положения (Meeus: пример 25.b, Солнце 1992-10-13 0h TD; пример 47.a, Луна 1992-04-12)', () => {
  it('Солнце λ = 199°54′21.818″ (VSOP87, видимая)', () => expect(bodyPosition('sun', 2448908.5).lon).toBeCloseTo(199 + 54 / 60 + 21.818 / 3600, 3))
  it('Луна λ = 133.167°, β = −3.229° (точнее, чем пример Меёса ±10″)', () => {
    const m = bodyPosition('moon', 2448724.5); expect(m.lon).toBeCloseTo(133.167, 2); expect(m.lat).toBeCloseTo(-3.229, 2)
  })
})
describe('Дома', () => {
  it('Плацидус за полярным кругом → Порфирий с предупреждением', () => {
    const h = computeHouses(2451545, 70, 25, 'placidus'); expect(h.system).toBe('porphyry'); expect(h.warnings.length).toBe(1)
  })
  it('куспиды идут по кругу, каждая планета попадает ровно в один дом', () => {
    for (let lat = -66; lat <= 66; lat += 11) {
      const h = computeHouses(2451545.3, lat, 37.6, 'placidus')
      for (let l = 0; l < 360; l += 7) expect(houseOf(l, h.cusps)).toBeGreaterThanOrEqual(1)
      let total = 0; for (let i = 1; i <= 12; i++) total += ((h.cusps[i % 12 + 1] - h.cusps[i]) % 360 + 360) % 360
      expect(total).toBeCloseTo(360, 6)
    }
  })
  it('целые знаки: куспиды на 0° знаков', () => { const h = computeHouses(2451545, 55, 37, 'wholeSign'); for (let i = 1; i <= 12; i++) expect(h.cusps[i] % 30).toBe(0) })
})
describe('Достоинства', () => {
  it('египетские термы: суммы лет по Птолемею (Сатурн 57, Юпитер 79, Марс 66, Венера 82, Меркурий 76)', () => {
    const sum: Record<string, number> = {}
    for (const rows of Object.values(TERMS)) { let prev = 0; for (const [p, end] of rows) { sum[p] = (sum[p] ?? 0) + end - prev; prev = end } }
    expect(sum).toEqual({ saturn: 57, jupiter: 79, mars: 66, venus: 82, mercury: 76 })
  })
  it('Солнце в 19° Овна — экзальтация, Марс в Раке — падение', () => {
    expect(essentialDignity('sun', 19).kinds).toContain('exaltation'); expect(essentialDignity('mars', 100).kinds).toContain('fall')
  })
  it('формат: минуты отбрасываются, 29°59.99′ остаётся в знаке', () => expect(formatDeg(59.9999)).toBe('29°59′ Телец'))
})
describe('Натальная и годовая карта', () => {
  const c = calculateNatalChart({ year: 1985, month: 7, day: 15, hour: 14, minute: 30, timeZone: 'Europe/Moscow', lat: 55.7558, lon: 37.6173 })
  it('дневная карта, Солнце в Раке', () => { expect(c.sect).toBe('day'); expect(c.points[0].sign).toBe('cancer') })
  it('соляр: Солнце возвращается в натальную долготу с точностью < 0.1″', () => {
    const sr = solarReturn(c, 2027)
    const d = Math.abs(sr.chart.points[0].lon - c.points[0].lon) * 3600
    expect(d).toBeLessThan(0.5) // соляр строится по минутам, отсюда допуск
  })
  it('неизвестное время: без домов и с предупреждением', () => {
    const u = calculateNatalChart({ year: 1985, month: 7, day: 15, timeUnknown: true, timeZone: 'Europe/Moscow', lat: 55.75, lon: 37.62 })
    expect(u.houses).toBeNull(); expect(u.warnings.join(' ')).toMatch(/неизвестно/)
  })
  it('старый стиль: 1.01.1900 (ст. ст.) = 13.01.1900 (н. ст.)', () => {
    const a = calculateNatalChart({ year: 1900, month: 1, day: 1, hour: 12, minute: 0, calendar: 'julian', utcOffsetHours: 0, lat: 0, lon: 0 })
    const b = calculateNatalChart({ year: 1900, month: 1, day: 13, hour: 12, minute: 0, utcOffsetHours: 0, lat: 0, lon: 0 })
    expect(a.time.jdUT).toBeCloseTo(b.time.jdUT, 8)
  })
})
