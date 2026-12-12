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

/** Календарная дата по JD (Meeus, гл. 7). */
export function calendarFromJD(jd: number, calendar: Calendar = 'gregorian'): { year: number; month: number; day: number; hour: number; minute: number; second: number } {
  const z0 = jd + 0.5
  const Z = Math.floor(z0); const F = z0 - Z
  let A = Z
  const useGreg = calendar === 'gregorian' || (calendar === 'auto' && Z >= 2299161)
  if (useGreg) { const alpha = Math.floor((Z - 1867216.25) / 36524.25); A = Z + 1 + alpha - Math.floor(alpha / 4) }
  const B = A + 1524; const C = Math.floor((B - 122.1) / 365.25); const D = Math.floor(365.25 * C); const E = Math.floor((B - D) / 30.6001)
  const dayF = B - D - Math.floor(30.6001 * E) + F
  const month = E < 14 ? E - 1 : E - 13
  const year = month > 2 ? C - 4716 : C - 4715
  const day = Math.floor(dayF)
  let secs = Math.round((dayF - day) * 86400 * 1000) / 1000
  const hour = Math.floor(secs / 3600); secs -= hour * 3600
  const minute = Math.floor(secs / 60); const second = secs - minute * 60
  return { year, month, day, hour, minute, second }
}

/** Десятичный год для ΔT. */
export function decimalYear(jd: number): number { return 2000 + (jd - 2451545.0) / 365.25 }

/**
 * ΔT = TT − UT в секундах.
 * 1620–2032: таблица (IERS/USNO наблюдения и прогноз), вне — полиномы Эспенака–Меёса (NASA, 2006).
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
    // экстраполяция за концом таблицы: тренд +0.25 с/год, плавно переходящий к параболе Моррисона–Стефенсон к 2150 г.
    const tEnd = table[table.length - 1], x = y - last, span = 2150 - last
    const far = -20 + 32 * ((2150 - 1820) / 100) ** 2
    const c = (far - tEnd - 0.25 * span) / (span * span)
    return tEnd + 0.25 * x + c * x * x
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
  const asUtc = Date.UTC(year, Number(p.month) - 1, Number(p.day), Number(p.hour), Number(p.minute), Number(p.second))
  const d = new Date(utcMs); const base = utcMs - d.getUTCMilliseconds()
  return Math.round((asUtc - base) / 1000) / 60
}

export interface UtcResolution { jdUT: number; offsetMinutes: number; warnings: string[] }

/**
 * Перевод местного гражданского времени (григорианский календарь) в UT.
 * Либо timeZone (IANA, напр. 'Europe/Moscow' — учитывает декретное и летнее время, LMT),
 * либо явное смещение utcOffsetHours (восток +).
 */
export function localToUT(t: LocalDateTime, zone: { timeZone?: string; utcOffsetHours?: number }): UtcResolution {
  const warnings: string[] = []
  const sec = t.second ?? 0
  const wallMs = Date.UTC(0, t.month - 1, t.day, t.hour, t.minute, 0) + sec * 1000
  // Date.UTC трактует годы 0..99 как 1900+; поправляем вручную
  const wall = new Date(wallMs); wall.setUTCFullYear(t.year); const wallUtcMs = wall.getTime()
  let offset: number
  if (zone.utcOffsetHours !== undefined) offset = zone.utcOffsetHours * 60
  else if (zone.timeZone) {
    // итерация: offset(wall - offset)
    const o1 = tzOffsetMinutes(wallUtcMs, zone.timeZone)
    const o2 = tzOffsetMinutes(wallUtcMs - o1 * 60000, zone.timeZone)
    offset = o2
    if (o1 !== o2) {
      const o3 = tzOffsetMinutes(wallUtcMs - o2 * 60000, zone.timeZone)
      if (o3 !== o2) warnings.push('Указанное время не существует (переход на летнее время); использовано смещение ' + o2 / 60 + ' ч')
    }
    // неоднозначность (осенний переход): проверить смещение на час раньше/позже
    const alt = [tzOffsetMinutes(wallUtcMs - o2 * 60000 - 3600000, zone.timeZone), tzOffsetMinutes(wallUtcMs - o2 * 60000 + 3600000, zone.timeZone)]
    for (const a of alt) if (a !== offset && tzOffsetMinutes(wallUtcMs - a * 60000, zone.timeZone) === a)
      warnings.push(`Время неоднозначно (перевод часов): возможны смещения ${offset / 60} и ${a / 60} ч; выбрано ${offset / 60}`)
  } else throw new Error('Нужен timeZone или utcOffsetHours')
  const utcMs = wallUtcMs - offset * 60000
  return { jdUT: utcMs / 86400000 + 2440587.5, offsetMinutes: offset, warnings }
}
