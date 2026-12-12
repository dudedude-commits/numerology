import 'server-only'
import { periodForecast, interpretForecast, type ForecastText, type NatalChart } from '@numerology/engine'
import { almatyToday } from './rhythm'
import type { Topic } from './quiz'
import type { Lang } from '@/i18n'

export interface ForecastPair { week: ForecastText; month: ForecastText; noHouses: boolean }

/** Прогноз от сегодняшнего дня (по Алматы, UTC+5) на 7 и 30 дней. Пересчитывается при каждом открытии разбора. */
export function forecasts(chart: NatalChart, birthDate: { year: number; month: number; day: number }, lang: Lang, focus: Topic, now = new Date()): ForecastPair {
  const t = almatyToday(now)
  const base = { from: { year: t.y, month: t.m, day: t.d }, birthDate, utcOffsetHours: 5 }
  const w = periodForecast(chart, { ...base, days: 7 })
  const m = periodForecast(chart, { ...base, days: 30 })
  return { week: interpretForecast(w, { locale: lang, focus }), month: interpretForecast(m, { locale: lang, focus }), noHouses: w.noHouses }
}
