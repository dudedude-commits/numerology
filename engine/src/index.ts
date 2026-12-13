/**
 * Публичный API движка. Без внешних зависимостей; одинаково работает в Node.js и браузере.
 * Точность (сверено с JPL DE421, 1900–2050): Солнце и планеты ≤ 2.4″, Луна ≤ 0.1″, Хирон ≤ 0.4″ (к Swiss/seas_18),
 * дома — совпадение со Swiss Ephemeris в пределах 2.5″, включая полярные широты. 45 эталонных карт Astro-Databank
 * совпадают до округления в 1′ (validate/compare-etalons.mjs).
 */
export * from './deep.js'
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
export * from './i18n.js'
export { textsFor } from './texts.js'
import { calculateNatalChart, gregorianDate, type BirthInput, type ChartOptions } from './astro/chart.js'
import { solarReturn, profection, transits, solarReturnJD } from './astro/annual.js'
import { pythagoreanReport, personalYear, personalMonth, type PyOptions } from './numerology/pythagorean.js'
import { chaldeanName, cheiro, vedic, loShu, kuaNumber, psychomatrix, destinyMatrix, destinyMatrixFull } from './numerology/schools.js'
import { interpretChart, interpretNumerology, disclaimerFor } from './interpret.js'
import type { Locale } from './i18n.js'
import { julianDay } from './astro/time.js'

export const ENGINE_VERSION = '0.2.0'

export interface FullReportInput {
  /** ФИО (как при рождении). Кириллица → русская таблица, латиница → пифагорейская */
  fullName: string
  birth: BirthInput
  sex?: 'male' | 'female'
  /** Год для годового прогноза (по умолчанию текущий) */
  forecastYear?: number
  chart?: ChartOptions
  numerology?: PyOptions
  /** Язык подписей и текстов трактовок: 'ru' (по умолчанию), 'kk', 'en'. На расчёты не влияет */
  locale?: Locale
}

/** Полный разбор: натальная карта, годовая карта, нумерология всех школ, тексты. */
export function buildFullReport(inp: FullReportInput) {
  const chart = calculateNatalChart(inp.birth, inp.chart)
  const year = inp.forecastYear ?? new Date().getUTCFullYear()
  // нумерология считается по григорианской дате (для старого стиля цифры другие — это отмечается в warnings)
  const d = gregorianDate(inp.birth)
  const warnings: string[] = []
  if (inp.birth.calendar === 'julian' || (inp.birth.calendar === 'auto' && (d.year !== inp.birth.year || d.month !== inp.birth.month || d.day !== inp.birth.day)))
    warnings.push(`Дата по старому стилю ${inp.birth.day}.${inp.birth.month}.${inp.birth.year} переведена в григорианскую ${d.day}.${d.month}.${d.year}; нумерология считается по григорианской дате.`)
  const py = pythagoreanReport(inp.fullName, d, inp.numerology)
  // граница китайского солнечного года — момент Личунь (Солнце на 315°)
  const lichun = solarReturnJD(315, d.year, 2, 4)
  let kua: (ReturnType<typeof kuaNumber> & { alternative?: ReturnType<typeof kuaNumber> }) | undefined
  if (inp.sex) {
    kua = kuaNumber(d.year, inp.sex, chart.time.jdUT < lichun)
    // без времени рождения момент известен с точностью ±14 ч (полдень местного времени ± пояса)
    if (inp.birth.timeUnknown && Math.abs(chart.time.jdUT - lichun) < 0.6) {
      kua = { ...kua, alternative: kuaNumber(d.year, inp.sex, !(chart.time.jdUT < lichun)) }
      warnings.push('Рождение в день Личунь, время неизвестно: число Куа зависит от часа рождения — приведены оба варианта.')
    }
  }
  const startJD = julianDay(year, 1, 1), endJD = julianDay(year + 1, 1, 1)
  const age = year - d.year
  const pyVal = personalYear(d, year, inp.numerology).value
  const cm = inp.numerology?.cycleMasters ?? []
  const psy = psychomatrix(d)
  warnings.push(...py.warnings, ...psy.warnings)
  const annual = {
    year,
    personalYear: pyVal,
    personalMonths: Array.from({ length: 12 }, (_, i) => ({ month: i + 1, value: personalMonth(pyVal, i + 1, cm) })),
    solarReturn: solarReturn(chart, year),
    profection: age >= 0 ? profection(chart, age) : null,
    transits: transits(chart, startJD, endJD),
  }
  return {
    engineVersion: ENGINE_VERSION,
    locale: inp.locale ?? 'ru',
    disclaimer: disclaimerFor(inp.locale),
    chart,
    annual,
    numerology: { date: d, pythagorean: py, chaldean: chaldeanName(inp.fullName), cheiro: cheiro(inp.fullName, d), vedic: vedic(d, inp.fullName), loShu: loShu(d), kua, psychomatrix: psy, destinyMatrix: destinyMatrix(d), destinyMatrixFull: destinyMatrixFull(d) },
    warnings: [...chart.warnings, ...warnings],
    text: [...interpretChart(chart, { locale: inp.locale }), interpretNumerology(py, { locale: inp.locale })],
  }
}
export * from './render/wheel.js'
export * from './tarot/deck.js'
export * from './tarot/daily.js'
export * from './forecast/period.js'
export * from './forecast/interpret.js'
