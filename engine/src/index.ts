/**
 * Публичный API движка. Без внешних зависимостей; одинаково работает в Node.js и браузере.
 * Точность (сверено с JPL DE421, 1900–2050): Солнце и планеты ≤ 1.5″ (Нептун ≤ 2.4″), Луна ≤ 0.1″,
 * дома — совпадение со Swiss Ephemeris в пределах ~1″.
 */
export * from './astro/time.js'
export * from './astro/bodies.js'
export * from './astro/houses.js'
export * from './astro/aspects.js'
export * from './astro/zodiac.js'
export * from './astro/chart.js'
export * from './astro/annual.js'
export * from './numerology/core.js'
export * from './numerology/alphabets.js'
export * from './numerology/name.js'
export * from './numerology/pythagorean.js'
export * from './numerology/schools.js'
export * from './interpret.js'
import { calculateNatalChart, type BirthInput, type ChartOptions } from './astro/chart.js'
import { solarReturn, profection, transits, solarReturnJD } from './astro/annual.js'
import { pythagoreanReport, personalYear, personalMonth, type PyOptions } from './numerology/pythagorean.js'
import { chaldeanName, vedic, loShu, kuaNumber, psychomatrix, destinyMatrix } from './numerology/schools.js'
import { interpretChart, interpretNumerology, DISCLAIMER } from './interpret.js'
import { julianDay, calendarFromJD } from './astro/time.js'

export const ENGINE_VERSION = '0.1.0'

export interface FullReportInput {
  /** ФИО (как при рождении). Кириллица → русская таблица, латиница → пифагорейская */
  fullName: string
  birth: BirthInput
  sex?: 'male' | 'female'
  /** Год для годового прогноза (по умолчанию текущий) */
  forecastYear?: number
  chart?: ChartOptions
  numerology?: PyOptions
}

/** Полный разбор: натальная карта, годовая карта, нумерология всех школ, тексты. */
export function buildFullReport(inp: FullReportInput) {
  const chart = calculateNatalChart(inp.birth, inp.chart)
  const year = inp.forecastYear ?? new Date().getUTCFullYear()
  const d = (() => {
    if (inp.birth.calendar === 'julian') { const g = calendarFromJD(julianDay(inp.birth.year, inp.birth.month, inp.birth.day, 'julian')); return { year: g.year, month: g.month, day: g.day } }
    return { year: inp.birth.year, month: inp.birth.month, day: inp.birth.day }
  })()
  const py = pythagoreanReport(inp.fullName, d, inp.numerology)
  // граница китайского солнечного года — момент Личунь (Солнце на 315°)
  const lichun = solarReturnJD(315, d.year, 2, 4)
  const kua = inp.sex ? kuaNumber(d.year, inp.sex, chart.time.jdUT < lichun) : undefined
  const startJD = julianDay(year, 1, 1), endJD = julianDay(year + 1, 1, 1)
  const age = year - d.year
  const annual = {
    year,
    personalYear: personalYear(d, year, inp.numerology).value,
    personalMonths: Array.from({ length: 12 }, (_, i) => ({ month: i + 1, value: personalMonth(personalYear(d, year).value, i + 1) })),
    solarReturn: solarReturn(chart, year),
    profection: profection(chart, age),
    transits: transits(chart, startJD, endJD),
  }
  return {
    engineVersion: ENGINE_VERSION,
    disclaimer: DISCLAIMER,
    chart,
    annual,
    numerology: { pythagorean: py, chaldean: chaldeanName(inp.fullName), vedic: vedic(d, inp.fullName), loShu: loShu(d), kua, psychomatrix: psychomatrix(d), destinyMatrix: destinyMatrix(d) },
    text: [...interpretChart(chart), interpretNumerology(py)],
  }
}
export * from './render/wheel.js'
export * from './tarot/deck.js'
export * from './tarot/daily.js'
