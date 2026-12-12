import 'server-only'
import { digitSum, reduce, textsFor } from '@numerology/engine'
import type { Lang } from '@/i18n'

/**
 * Общий ритм дня, месяца и года: универсальные числа календарной даты (одни для всех).
 * День — сумма всех цифр даты, месяц — число года плюс месяц, год — сумма цифр года.
 * Мастер-числа 11 и 22 не сворачиваются. Дата берётся по Алматы.
 */
const MASTERS = [11, 22] as const
export type Rhythm = { date: { d: number; m: number; y: number }; day: number; month: number; year: number; kw: Record<'day' | 'month' | 'year', string> }

export function almatyToday(now = new Date()) {
  const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Almaty', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now).split('-').map(Number)
  return { y, m, d }
}

export function rhythm(lang: Lang, now = new Date()): Rhythm {
  const date = almatyToday(now)
  const year = reduce(digitSum(date.y), MASTERS).value
  const month = reduce(reduce(year, []).value + date.m, MASTERS).value
  const day = reduce(digitSum(date.d) + digitSum(date.m) + digitSum(date.y), MASTERS).value
  const nums = textsFor(lang).numerology.numbers as Record<string, { keywords: string }>
  const kw = (n: number) => nums[String(n)]?.keywords ?? ''
  return { date, day, month, year, kw: { day: kw(day), month: kw(month), year: kw(year) } }
}
