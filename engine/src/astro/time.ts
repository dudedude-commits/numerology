/**
 * Время: юлианские дни, ΔT, перевод местного времени в UT.
 * Важно для России: даты до 14.02.1918 (н. ст.) обычно записаны по юлианскому календарю —
 * используйте calendar: 'julian'.
 */
import deltatData from './data/deltat.json' with { type: 'json' }
import { horner } from './math.js'

export type Calendar = 'gregorian' | 'julian' | 'auto'

/** Юлианский день по календарной дате (Meeus, гл. 7). day может быть дробным. */
export function julianDay(year: number, month: number, day: number, calendar: Calendar = 'gregorian'): number {
  let y = year, m = month
  if (m <= 2) { y -= 1; m += 12 }
  let useGreg = calendar === 'gregorian'
  if (calendar === 'auto') useGreg = year > 1582 || (year === 1582 && (month > 10 || (month === 10 && day >= 15)))
  let B = 0
  if (useGreg) { const A = Math.floor(y / 100); B = 2 - A + Math.floor(A / 4) }
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + B - 1524.5
}

/** Календарная дата по JD (Meeus, гл. 7). Время округляется до миллисекунды с переносом суток (без «24:00»). */
export function calendarFromJD(jd: number, calendar: Calendar = 'gregorian'): { year: number; month: number; day: number; hour: number; minute: number; second: number } {
  const z0 = jd + 0.5
  let Z = Math.floor(z0)
  let ms = Math.round((z0 - Z) * 86400000)
  if (ms >= 86400000) { Z += 1; ms -= 86400000 }
  let A = Z
  const useGreg = calendar === 'gregorian' || (calendar === 'auto' && Z >= 2299161)
  if (useGreg) { const alpha = Math.floor((Z - 1867216.25) / 36524.25); A = Z + 1 + alpha - Math.floor(alpha / 4) }
  const B = A + 1524; const C = Math.floor((B - 122.1) / 365.25); const D = Math.floor(365.25 * C); const E = Math.floor((B - D) / 30.6001)
  const day = B - D - Math.floor(30.6001 * E)
  const month = E < 14 ? E - 1 : E - 13
  const year = month > 2 ? C - 4716 : C - 4715
  const hour = Math.floor(ms / 3600000); ms -= hour * 3600000
  const minute = Math.floor(ms / 60000); const second = (ms - minute * 60000) / 1000
  return { year, month, day, hour, minute, second }
}
/** Год в формате ISO 8601: 4 цифры, со знаком для лет до н. э. (астрономический счёт: 0 = 1 до н. э.). */
export const isoYear = (y: number) => (y < 0 ? '-' : '') + String(Math.abs(y)).padStart(4, '0')
/** Момент JD (UT) как строка ISO 8601 с миллисекундами, если они есть. */
export function jdToISO(jd: number): string {
  const c = calendarFromJD(jd)
  const sec = Math.floor(c.second), msPart = Math.round((c.second - sec) * 1000)
  return `${isoYear(c.year)}-${String(c.month).padStart(2, '0')}-${String(c.day).padStart(2, '0')}T${String(c.hour).padStart(2, '0')}:${String(c.minute).padStart(2, '0')}:${String(sec).padStart(2, '0')}${msPart ? '.' + String(msPart).padStart(3, '0') : ''}Z`
}
/** Существует ли дата в календаре (високосность по выбранному календарю; 'auto' — пропуск 5–14.10.1582). */
export function isValidDate(year: number, month: number, day: number, calendar: Calendar = 'gregorian'): boolean {
  if (![year, month, day].every(Number.isInteger) || month < 1 || month > 12 || day < 1) return false
  const greg = calendar === 'gregorian' || (calendar === 'auto' && (year > 1582 || (year === 1582 && (month > 10 || (month === 10 && day >= 15)))))
  if (calendar === 'auto' && year === 1582 && month === 10 && day > 4 && day < 15) return false
  const leap = greg ? (year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)) : (((year % 4) + 4) % 4 === 0)
  const dim = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1]
  return day <= dim
}
/** Миллисекунды Unix для полей даты-времени, без особого поведения Date.UTC для годов 0–99. */
export function utcMsFromFields(year: number, month: number, day: number, hour = 0, minute = 0, second = 0): number {
  const d = new Date(0)
  d.setUTCFullYear(year, month - 1, day)
  d.setUTCHours(hour, minute, 0, 0)
  return d.getTime() + second * 1000
}

/** Десятичный год для ΔT. */
export function decimalYear(jd: number): number { return 2000 + (jd - 2451545.0) / 365.25 }

/**
 * ΔT = TT − UT1 в секундах. Модель:
 * до 1620 — полиномы Эспенака–Меёса (NASA, 2006); 1620–2025.5 — таблица наблюдений (USNO/IERS, с 2019 г. —
 * IERS finals2000A), 2026 — прогноз IERS; после — собственная экстраполяция: кубический сплайн Эрмита от последнего
 * значения (наклон по последним двум годам) к параболе Моррисона–Стефенсон −20 + 32u² в 2150 г. с совпадением
 * значения и наклона. Это прогноз: к 2050 г. неопределённость — секунды, к 2100 г. — десятки секунд.
 * UT1 и UTC не различаются (|UT1 − UTC| < 0.9 с — для натальной карты пренебрежимо).
 */
export function deltaT(jdUT: number): number {
  const y = decimalYear(jdUT)
  const { first, step, table } = deltatData as { first: number; step: number; table: number[] }
  const last = first + step * (table.length - 1)
  if (y >= first && y <= last) {
    const i = Math.min(Math.floor((y - first) / step), table.length - 2)
    const f = (y - first) / step - i
    return table[i] + (table[i + 1] - table[i]) * f
  }
  if (y < -500) { const u = (y - 1820) / 100; return -20 + 32 * u * u }
  if (y < 500) return horner(y / 100, [10583.6, -1014.41, 33.78311, -5.952053, -0.1798452, 0.022174192, 0.0090316521])
  if (y < 1600) return horner((y - 1000) / 100, [1574.2, -556.01, 71.23472, 0.319781, -0.8503463, -0.005050998, 0.0083572073])
  if (y < first) return horner(y - 1600, [120, -0.9808, -0.01532, 1 / 7129])
  if (y < 2150) {
    const n = table.length, y0 = last, v0 = table[n - 1], s0 = (table[n - 1] - table[n - 5]) / (4 * step)
    const y1 = 2150, u1 = (y1 - 1820) / 100, v1 = -20 + 32 * u1 * u1, s1 = 0.64 * u1
    const h = y1 - y0, x = (y - y0) / h
    const h00 = 2 * x ** 3 - 3 * x ** 2 + 1, h10 = x ** 3 - 2 * x ** 2 + x, h01 = -2 * x ** 3 + 3 * x ** 2, h11 = x ** 3 - x ** 2
    return h00 * v0 + h10 * h * s0 + h01 * v1 + h11 * h * s1
  }
  const u = (y - 1820) / 100; return -20 + 32 * u * u
}
export const jdTT = (jdUT: number) => jdUT + deltaT(jdUT) / 86400

export interface LocalDateTime { year: number; month: number; day: number; hour: number; minute: number; second?: number }

/** Смещение зоны (минуты к востоку от Гринвича) для момента UTC (мс) по базе IANA через Intl. */
export function tzOffsetMinutes(utcMs: number, timeZone: string): number {
  const dtf = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', era: 'short' })
  const p: Record<string, string> = {}
  for (const part of dtf.formatToParts(new Date(utcMs))) p[part.type] = part.value
  let year = Number(p.year); if (p.era && /B/.test(p.era)) year = 1 - year
  const asUtc = utcMsFromFields(year, Number(p.month), Number(p.day), Number(p.hour), Number(p.minute), Number(p.second))
  const d = new Date(utcMs); const base = utcMs - d.getUTCMilliseconds()
  return Math.round((asUtc - base) / 1000) / 60
}

export interface UtcResolution {
  jdUT: number; offsetMinutes: number; warnings: string[]
  /** Все допустимые прочтения местного времени (два — при осеннем переводе часов, ни одного — в «пропущенном» часе) */
  candidates: { jdUT: number; offsetMinutes: number }[]
  /** Смещение заменено местным средним временем по долготе (до введения поясного времени) */
  lmt?: boolean
}
/**
 * Что делать с неоднозначным или несуществующим временем (как в Temporal API):
 * compatible — при повторе раннее прочтение, в «пропущенном» часе — сдвиг вперёд на длину перевода;
 * earlier / later — раннее или позднее прочтение; reject — ошибка.
 */
export type Disambiguation = 'compatible' | 'earlier' | 'later' | 'reject'
export interface ZoneInput {
  timeZone?: string; utcOffsetHours?: number
  disambiguation?: Disambiguation
  /**
   * Долгота места (восток +). Если задана и на эту дату база IANA даёт для зоны местное среднее время её
   * опорного города (до введения поясного времени: Берлин для Ульма, Москва для Петербурга), берётся местное
   * среднее время самого места: долгота / 15.
   */
  lon?: number
  /** auto (по умолчанию) — заменять LMT опорного города на LMT места; zone — оставить как в базе IANA */
  lmt?: 'auto' | 'zone'
}
const HOUR = 3600000
/**
 * Перевод местного гражданского времени (григорианский календарь) в UT.
 * Либо timeZone (IANA, напр. 'Europe/Moscow' — учитывает декретное и летнее время),
 * либо явное смещение utcOffsetHours (восток +); если заданы оба, приоритет у utcOffsetHours.
 */
export function localToUT(t: LocalDateTime, zone: ZoneInput): UtcResolution {
  const warnings: string[] = []
  const sec = t.second ?? 0
  if (!isValidDate(t.year, t.month, t.day)) throw new Error(`Несуществующая дата: ${t.day}.${t.month}.${t.year}`)
  if (!(t.hour >= 0 && t.hour < 24 && t.minute >= 0 && t.minute < 60 && sec >= 0 && sec < 61)) throw new Error('Некорректное время')
  const wallUtcMs = utcMsFromFields(t.year, t.month, t.day, t.hour, t.minute, sec)
  const toJD = (ms: number) => ms / 86400000 + 2440587.5
  if (zone.utcOffsetHours !== undefined) {
    if (!Number.isFinite(zone.utcOffsetHours) || Math.abs(zone.utcOffsetHours) > 15) throw new Error('Некорректное смещение от UTC')
    if (zone.timeZone) warnings.push('Заданы и часовой пояс, и смещение: использовано смещение.')
    const offset = zone.utcOffsetHours * 60
    const jd = toJD(wallUtcMs - offset * 60000)
    return { jdUT: jd, offsetMinutes: offset, warnings, candidates: [{ jdUT: jd, offsetMinutes: offset }] }
  }
  if (!zone.timeZone) throw new Error('Нужен timeZone или utcOffsetHours')
  const tz = zone.timeZone
  // все смещения зоны в окне ±3 ч (переводы часов бывают до 2 ч, а смена суток на линии перемены дат — до 24 ч)
  const offs = new Set<number>()
  for (let k = -27; k <= 27; k += 1) offs.add(tzOffsetMinutes(wallUtcMs + k * HOUR, tz))
  const candidates = [...offs].filter((o) => tzOffsetMinutes(wallUtcMs - o * 60000, tz) === o)
    .map((o) => ({ jdUT: toJD(wallUtcMs - o * 60000), offsetMinutes: o })).sort((a, b) => a.jdUT - b.jdUT)
  const policy = zone.disambiguation ?? 'compatible'
  let chosen: { jdUT: number; offsetMinutes: number }
  const fmt = (o: number) => (o >= 0 ? '+' : '−') + (Math.abs(o) / 60).toFixed(2).replace(/\.?0+$/, '') + ' ч'
  if (candidates.length === 0) {
    if (policy === 'reject') throw new Error('Указанного местного времени не было (часы переводили вперёд)')
    // смещение до перевода: прочтение «как будто часы ещё не перевели» даёт момент на длину перевода позже
    const before = tzOffsetMinutes(wallUtcMs - 30 * HOUR, tz), after = tzOffsetMinutes(wallUtcMs + 30 * HOUR, tz)
    const o = policy === 'later' || policy === 'compatible' ? before : after
    chosen = { jdUT: toJD(wallUtcMs - o * 60000), offsetMinutes: o }
    warnings.push(`Указанного времени не существует (часы переводили вперёд). Взято смещение ${fmt(o)}: момент сдвинут ${o === before ? 'вперёд' : 'назад'} на длину перевода.`)
  } else if (candidates.length > 1) {
    if (policy === 'reject') throw new Error('Местное время неоднозначно (часы переводили назад)')
    chosen = policy === 'later' ? candidates[candidates.length - 1] : candidates[0]
    warnings.push(`Время неоднозначно (часы переводили назад): возможны смещения ${candidates.map((c) => fmt(c.offsetMinutes)).join(' и ')}; выбрано ${fmt(chosen.offsetMinutes)} (${policy === 'later' ? 'позднее' : 'раннее'} прочтение).`)
  } else chosen = candidates[0]
  // местное среднее время опорного города IANA → местное среднее время места
  let lmt = false
  if ((zone.lmt ?? 'auto') === 'auto' && zone.lon !== undefined) {
    const lmtZone = tzOffsetMinutes(utcMsFromFields(1800, 1, 1), tz)
    const o = chosen.offsetMinutes
    if (o === lmtZone && Math.abs(o % 15) > 1e-9) {
      const own = (((zone.lon + 540) % 360) - 180) * 4 // минуты
      chosen = { jdUT: toJD(wallUtcMs - own * 60000), offsetMinutes: own }
      lmt = true
      warnings.push(`На эту дату в зоне ${tz} действовало местное среднее время, а база IANA хранит его только для опорного города (${fmt(o)}). Использовано местное среднее время места по долготе: ${fmt(own)}. Если по документам действовало время столицы, укажите utcOffsetHours.`)
    }
  }
  return { jdUT: chosen.jdUT, offsetMinutes: chosen.offsetMinutes, warnings, candidates, lmt }
}
