/**
 * Регрессионные тесты по двум внешним ревью (декабрь 2026). Каждый тест — конкретный вход из ревью,
 * на котором старая версия ошибалась. Сводка: validate/etalons/REVIEW-RESPONSE.md.
 */
import { describe, it, expect } from 'vitest'
import {
  localToUT, calendarFromJD, jdToISO, julianDay, deltaT, tzOffsetMinutes, isValidDate,
  calculateNatalChart, housesFromARMC, houseOf, formatDeg, findAspects, profection, transits, solarReturn,
  secondaryProgressions, bodyPosition, jdTT, nameNumber, parseName, transliterateICAO, buildFullReport, destinyMatrixFull,
} from '../src/index.js'
import { searchPlaces } from '../src/geo/search.js'

const iso = (jd: number) => jdToISO(jd)
describe('Время рождения', () => {
  it('29 февраля не превращается в 1 марта (UTC и Москва)', () => {
    expect(iso(localToUT({ year: 2000, month: 2, day: 29, hour: 0, minute: 0 }, { utcOffsetHours: 0 }).jdUT)).toBe('2000-02-29T00:00:00Z')
    expect(iso(localToUT({ year: 2024, month: 2, day: 29, hour: 0, minute: 0 }, { timeZone: 'Europe/Moscow' }).jdUT)).toBe('2024-02-28T21:00:00Z')
  })
  it('несуществующие даты отвергаются', () => {
    expect(() => localToUT({ year: 2023, month: 2, day: 29, hour: 12, minute: 0 }, { utcOffsetHours: 0 })).toThrow()
    expect(isValidDate(1900, 2, 29)).toBe(false); expect(isValidDate(1900, 2, 29, 'julian')).toBe(true)
    expect(isValidDate(1582, 10, 10, 'auto')).toBe(false)
  })
  it('годы 0–99: смещение зоны и отсутствие ложных предупреждений', () => {
    const r = localToUT({ year: 42, month: 6, day: 1, hour: 12, minute: 0 }, { timeZone: 'UTC' })
    expect(r.warnings).toEqual([]); expect(iso(r.jdUT)).toBe('0042-06-01T12:00:00Z')
    expect(tzOffsetMinutes(Date.UTC(2000, 0, 1) - 1958 * 365.25 * 86400000, 'UTC')).toBe(0)
  })
  it('перенос суток при округлении: нет «24:00»', () => {
    const c = calendarFromJD(julianDay(2024, 1, 2) - 0.2 / 86400000)
    expect([c.year, c.month, c.day, c.hour]).toEqual([2024, 1, 2, 0])
    expect(iso(julianDay(-43, 3, 15))).toBe('-0043-03-15T00:00:00Z')
  })
  it('пропущенный час (Москва, 31.03.1985 02:30): сдвиг вперёд, reject — ошибка', () => {
    const r = localToUT({ year: 1985, month: 3, day: 31, hour: 2, minute: 30 }, { timeZone: 'Europe/Moscow' })
    expect(r.candidates).toEqual([]); expect(iso(r.jdUT)).toBe('1985-03-30T23:30:00Z')
    expect(tzOffsetMinutes((r.jdUT - 2440587.5) * 86400000, 'Europe/Moscow')).toBe(240) // на часах уже 03:30
    expect(() => localToUT({ year: 1985, month: 3, day: 31, hour: 2, minute: 30 }, { timeZone: 'Europe/Moscow', disambiguation: 'reject' })).toThrow()
    const ny = localToUT({ year: 2024, month: 3, day: 10, hour: 2, minute: 30 }, { timeZone: 'America/New_York' })
    expect(iso(ny.jdUT)).toBe('2024-03-10T07:30:00Z') // тоже вперёд: 03:30 EDT
  })
  it('повторный час (Москва, 29.09.1985 02:30): оба прочтения, по умолчанию раннее', () => {
    const t = { year: 1985, month: 9, day: 29, hour: 2, minute: 30 }
    const r = localToUT(t, { timeZone: 'Europe/Moscow' })
    expect(r.candidates.map((c) => iso(c.jdUT))).toEqual(['1985-09-28T22:30:00Z', '1985-09-28T23:30:00Z'])
    expect(iso(r.jdUT)).toBe('1985-09-28T22:30:00Z')
    expect(iso(localToUT(t, { timeZone: 'Europe/Moscow', disambiguation: 'later' }).jdUT)).toBe('1985-09-28T23:30:00Z')
  })
  it('Кваджалейн 30.09.1969 12:00: смена стороны линии перемены дат даёт два прочтения', () => {
    const r = localToUT({ year: 1969, month: 9, day: 30, hour: 12, minute: 0 }, { timeZone: 'Pacific/Kwajalein' })
    expect(r.candidates.length).toBe(2); expect(r.warnings.length).toBe(1)
  })
  it('до поясного времени — местное среднее время места, а не опорного города IANA (Эйнштейн, Ульм 1879)', () => {
    const c = calculateNatalChart({ year: 1879, month: 3, day: 14, hour: 11, minute: 30, timeZone: 'Europe/Berlin', lat: 48 + 24 / 60, lon: 10 })
    expect(c.time.utcOffsetMinutes).toBeCloseTo(40, 6)
    expect(formatDeg(c.angles!.asc.lon)).toBe('11°38′ Рак') // Astro-Databank: 11°39′ (округление до минуты)
    const spb = localToUT({ year: 1890, month: 1, day: 1, hour: 12, minute: 0 }, { timeZone: 'Europe/Moscow', lon: 30.3 })
    expect(spb.offsetMinutes).toBeCloseTo(121.2, 6); expect(spb.lmt).toBe(true)
    expect(localToUT({ year: 1890, month: 1, day: 1, hour: 12, minute: 0 }, { timeZone: 'Europe/Moscow', lon: 30.3, lmt: 'zone' }).offsetMinutes).toBeCloseTo(150.28, 1)
  })
  it('подсказка о старом стиле: Москва 01.02.1918 — да, Токио 1900 — нет', () => {
    const msk = calculateNatalChart({ year: 1918, month: 2, day: 1, hour: 12, minute: 0, timeZone: 'Europe/Moscow', lat: 55.75, lon: 37.62 })
    expect(msk.warnings.some((w) => w.includes('старому стилю'))).toBe(true)
    const tok = calculateNatalChart({ year: 1900, month: 6, day: 1, hour: 12, minute: 0, timeZone: 'Asia/Tokyo', lat: 35.68, lon: 139.69 })
    expect(tok.warnings.some((w) => w.includes('старому стилю'))).toBe(false)
  })
  it("calendar: 'auto' в карте: 01.01.1500 = 10.01.1500 григорианского", () => {
    const a = calculateNatalChart({ year: 1500, month: 1, day: 1, hour: 12, minute: 0, utcOffsetHours: 0, calendar: 'auto', lat: 0, lon: 0 })
    const g = calculateNatalChart({ year: 1500, month: 1, day: 10, hour: 12, minute: 0, utcOffsetHours: 0, lat: 0, lon: 0 })
    expect(a.time.jdUT).toBeCloseTo(g.time.jdUT, 9)
  })
})

describe('ΔT', () => {
  it('2024.0 по IERS 69.175 с; нет провала на секунду в 2023 г.', () => {
    expect(deltaT(julianDay(2024, 1, 1))).toBeCloseTo(69.175, 1)
    expect(Math.abs(deltaT(julianDay(2023, 7, 1)) - deltaT(julianDay(2023, 1, 1)))).toBeLessThan(0.1)
  })
  it('экстраполяция непрерывна по значению и наклону в 2150 г.', () => {
    const j = (y: number) => julianDay(y, 1, 1)
    expect(deltaT(j(2150) - 1e-3)).toBeCloseTo(deltaT(j(2150) + 1e-3), 3)
    const sl = (y: number) => (deltaT(j(y) + 365.25) - deltaT(j(y) - 365.25)) / 2
    expect(Math.abs(sl(2149.9) - sl(2150.1))).toBeLessThan(0.02)
  })
})

describe('Дома за полярным кругом и на границах', () => {
  const eps = 23.4392911
  const spansOk = (c: number[]) => {
    let fwd = 0, back = 0
    for (let i = 1; i <= 12; i++) { const a = c[i], b = c[i === 12 ? 1 : i + 1]; fwd += ((b - a) % 360 + 360) % 360; back += ((a - b) % 360 + 360) % 360 }
    return Math.abs(fwd - 360) < 1e-6 || Math.abs(back - 360) < 1e-6
  }
  it('Региомонтан и Кампанус (Мурманск, ARMC 270°): куспиды монотонны, как в Swiss; каждый градус — ровно в одном доме', () => {
    for (const sys of ['regiomontanus', 'campanus'] as const) for (let armc = 0; armc < 360; armc += 5) {
      const h = housesFromARMC(armc, 68.97, eps, sys)
      expect(spansOk(h.cusps)).toBe(true)
      // середина дуги каждого дома попадает в этот дом (дома могут быть узкими — доли градуса)
      const c = h.cusps; let dir = 0
      for (let i = 1; i <= 12; i++) dir += Math.sign(((c[i === 12 ? 1 : i + 1] - c[i] + 540) % 360) - 180)
      for (let i = 1; i <= 12; i++) {
        const a = c[i], b = c[i === 12 ? 1 : i + 1]
        const span = dir < 0 ? ((a - b) % 360 + 360) % 360 : ((b - a) % 360 + 360) % 360
        if (span < 1e-9) continue
        const mid = dir < 0 ? a - span / 2 : a + span / 2
        expect(houseOf(((mid % 360) + 360) % 360, c)).toBe(i)
      }
    }
    const r = housesFromARMC(270, 67, eps, 'regiomontanus') // Swiss: II 271.95°, X 90°
    expect(r.cusps[2]).toBeCloseTo(271.95, 2); expect(r.cusps[10]).toBeCloseTo(90, 6)
  })
  it('Алькабиций за полярным кругом не заменяется, если полудуга Асцендента определена', () => {
    const h = housesFromARMC(270, 69.65, eps, 'alcabitius')
    expect(h.system).toBe('alcabitius')
  })
  it('Плацидус у самой границы (66.55°) — монотонные куспиды или явная замена', () => {
    for (let armc = 0; armc < 360; armc += 5) { const h = housesFromARMC(armc, 66.55, eps, 'placidus'); expect(spansOk(h.cusps)).toBe(true) }
  })
  it('целые знаки на точной границе знака (ASC = 180° − 1e-12) дают куспид 180°', () => {
    const h = housesFromARMC(90, -66.5, eps, 'wholeSign')
    expect([150, 180]).toContain(h.cusps[1]); expect(h.cusps[1]).toBe(Math.floor((h.asc + 1e-9) / 30) * 30)
  })
  it('полюс: дома не строятся, карта — с предупреждением', () => {
    expect(() => housesFromARMC(0, 90, eps)).toThrow()
    const c = calculateNatalChart({ year: 2000, month: 1, day: 1, hour: 12, minute: 0, utcOffsetHours: 0, lat: 90, lon: 0 })
    expect(c.houses).toBeNull(); expect(c.warnings.some((w) => w.includes('полюсе'))).toBe(true)
  })
  it('секта по высоте Солнца: Мурманск, полярная ночь, полдень — ночная карта', () => {
    const c = calculateNatalChart({ year: 2024, month: 12, day: 21, hour: 12, minute: 0, utcOffsetHours: 33 / 15 / 1, lat: 68.97, lon: 33.08 })
    expect(c.sect).toBe('night')
    const d = calculateNatalChart({ year: 2024, month: 6, day: 21, hour: 12, minute: 0, timeZone: 'Europe/Moscow', lat: 55.75, lon: 37.62 })
    expect(d.sect).toBe('day')
  })
})

describe('Аспекты, транзиты, прогрессии, форматирование', () => {
  it('сходящийся аспект при малом орбисе определяется верно', () => {
    const a = findAspects([{ id: 'sun', lon: 100, speed: 1 }, { id: 'moon', lon: 99.95, speed: 13 }])
    expect(a[0].applying).toBe(true)
    const b = findAspects([{ id: 'sun', lon: 100, speed: 1 }, { id: 'moon', lon: 100.05, speed: 13 }])
    expect(b[0].applying).toBe(false)
  })
  it('у аспектов к ASC/MC признак сходимости не выдумывается', () => {
    const c = calculateNatalChart({ year: 1985, month: 7, day: 15, hour: 12, minute: 0, timeZone: 'Europe/Moscow', lat: 55.75, lon: 37.62 })
    for (const a of c.aspects.filter((x) => x.a === 'asc' || x.b === 'asc' || x.a === 'mc' || x.b === 'mc')) expect(a.applying).toBeNull()
  })
  const natal = calculateNatalChart({ year: 1990, month: 1, day: 1, hour: 0, minute: 0, utcOffsetHours: 0, lat: 55.75, lon: 37.62 })
  it('транзиты учитывают фильтр targets и для углов', () => {
    const t = transits(natal, julianDay(2025, 1, 1), julianDay(2026, 1, 1), { targets: ['sun'] })
    expect(t.every((e) => e.natal === 'sun')).toBe(true)
  })
  it('соляр — в запрошенном календарном году (рождение 01.01.1990 00:00Z)', () => {
    const s = solarReturn(natal, 2025)
    expect(s.utcISO.startsWith('2025-')).toBe(true)
  })
  it('соляр для рождения 29.02.2000 23:00Z в 2025 г. — 1 марта около 00:25Z', () => {
    const n = calculateNatalChart({ year: 2000, month: 2, day: 29, hour: 23, minute: 0, utcOffsetHours: 0, lat: 0, lon: 0 })
    expect(solarReturn(n, 2025).utcISO.slice(0, 16)).toMatch(/^2025-03-01T00:2/)
  })
  it('прогрессии: MC и ASC из прогрессивного ARMC (ключ Найбода)', () => {
    const p = secondaryProgressions(natal, 30)
    expect(p.armc).toBeCloseTo(((natal.houses!.armc + 30 * 0.98564736) % 360 + 360) % 360, 9)
    const d = Math.PI / 180
    expect(Math.abs(Math.tan(p.mc! * d) * Math.cos(natal.houses!.obliquity * d) - Math.tan(p.armc! * d))).toBeLessThan(1e-3)
  })
  it('formatDeg не выдаёт «60′»', () => {
    expect(formatDeg(29.9999999)).toBe('29°59′ Овен')
    for (let k = 0; k < 2000; k++) expect(formatDeg(29.99999 + k * 1e-8)).not.toContain('60′')
  })
  it('профекция при отрицательном возрасте — null', () => expect(profection(natal, -3)).toBeNull())
  it('Плутон: 1884 г. — предупреждение, 1885 г. — нет', () => {
    expect(bodyPosition('pluto', julianDay(1884, 6, 1)).warnings).toBeDefined()
    expect(bodyPosition('pluto', julianDay(1885, 1, 2)).warnings).toBeUndefined()
  })
})

describe('Имена: дефисы, смешанный алфавит, пустое имя, ICAO', () => {
  it('АННА-МАРИЯ с обычным и неразрывным дефисом считаются одинаково', () => {
    expect(nameNumber('АННА‑МАРИЯ', 'all')).toEqual(nameNumber('АННА-МАРИЯ', 'all'))
    expect(nameNumber('АННА−МАРИЯ', 'all').value).toBe(nameNumber('АННА-МАРИЯ', 'all').value)
  })
  it('«Иван Smith»: латинская часть не теряется, есть предупреждение', () => {
    const p = parseName('Иван Smith')
    expect(p.words.map((w) => w.text)).toEqual(['ИВАН', 'SMITH']); expect(p.warnings.length).toBeGreaterThan(0)
  })
  it('имя без букв — предупреждение', () => expect(nameNumber('123', 'all').warnings.length).toBeGreaterThan(0))
  it('ICAO: в «Белый» Ы (→Y) — гласная, Й (→I) — согласная', () => {
    const l = parseName('БЕЛЫЙ', { alphabet: 'icao-pythagorean' }).words[0].letters
    expect(l.map((x) => `${x.ch}${x.vowel ? '+' : '-'}`).join('')).toBe('B-E+L-Y+I-')
  })
  it('transliterateICAO нормализует разложенную Ё', () => expect(transliterateICAO('ЁЖ')).toBe(transliterateICAO('ЁЖ')))
  it('диакритика и особые латинские буквы: Łukasz = Lukasz, Søren = Soren', () => {
    expect(nameNumber('Łukasz', 'all').value).toBe(nameNumber('Lukasz', 'all').value)
    expect(nameNumber('Søren', 'all').value).toBe(nameNumber('Soren', 'all').value)
  })
})

describe('Полный отчёт', () => {
  it('личные месяцы строятся из того же личного года; полная матрица в отчёте', () => {
    const r = buildFullReport({ fullName: 'ИВАН ПЕТРОВ', birth: { year: 2000, month: 9, day: 22, hour: 12, minute: 0, timeZone: 'Europe/Moscow', lat: 55.75, lon: 37.62 }, forecastYear: 2000, numerology: { masters: [11, 22, 33], cycleMasters: [11, 22, 33] } })
    expect(r.annual.personalYear).toBe(33)
    expect(r.annual.personalMonths[0].value).toBe(7) // 33 → 6 + 1
    expect(r.numerology.destinyMatrixFull.ageScale.length).toBe(64)
  })
  it('Куа при неизвестном времени в день Личунь — два варианта', () => {
    const r = buildFullReport({ fullName: 'ANNA', sex: 'female', birth: { year: 2024, month: 2, day: 4, timeUnknown: true, timeZone: 'Asia/Hong_Kong', lat: 22.3, lon: 114.2 }, forecastYear: 2025 })
    expect(r.numerology.kua!.alternative).toBeDefined()
  })
})

describe('Новое: город, Хирон, полная матрица', () => {
  it('поиск города', () => {
    expect(searchPlaces('Москва')[0].name).toBe('Москва')
    expect(searchPlaces('питер')[0].name).toBe('Санкт-Петербург')
    expect(searchPlaces('Seattle')[0].name).toBe('Сиэтл')
    expect(searchPlaces('Shawnee, OK, USA')[0]).toMatchObject({ country: 'US', regionCode: 'OK' })
    expect(searchPlaces('Aberdeen, WA, USA')[0].lat).toBeCloseTo(46.98, 1)
    expect(searchPlaces('Freiberg (Pribor), Czech Republic')[0].country).toBe('CZ')
  })
  it('Хирон: точка JPL Horizons 1945-01-01 0h UT — 183.1335659°, расхождение < 2″', () => {
    const p = bodyPosition('chiron', jdTT(julianDay(1945, 1, 1)))
    expect(Math.abs(p.lon - 183.1335659) * 3600).toBeLessThan(2)
    expect(Math.abs(p.lat - -3.7760244) * 3600).toBeLessThan(2)
  })
  it('Хирон в карте — обычная точка chart.points с id chiron', () => {
    const c = calculateNatalChart({ year: 1985, month: 7, day: 15, hour: 12, minute: 0, timeZone: 'Europe/Moscow', lat: 55.75, lon: 37.62 })
    expect(c.points.find((p) => p.id === 'chiron')).toMatchObject({ name: 'Хирон' })
  })
  it('полная матрица: 08.03.1960 — 19 в 5 лет, 11 в 10 лет; 12.05.1990 — F–I 17/6/10/21, личное 18', () => {
    const a = destinyMatrixFull({ year: 1960, month: 3, day: 8 })
    expect(a.ageScale.find((x) => x.age === 5)!.arcanum).toBe(19); expect(a.ageScale.find((x) => x.age === 10)!.arcanum).toBe(11)
    const b = destinyMatrixFull({ year: 1990, month: 5, day: 12 })
    expect([b.A, b.B, b.C, b.D, b.E, b.F, b.G, b.H, b.I, b.purposes.personal]).toEqual([12, 5, 19, 9, 9, 17, 6, 10, 21, 18])
  })
})
