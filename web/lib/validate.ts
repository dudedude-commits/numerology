import { placeById } from '@numerology/engine/geo'
import type { OrderInput } from './orders'
import { getDict, type Lang } from '@/i18n'

export function parseBirth(x: unknown, lang: Lang = 'ru'): OrderInput | string {
  const E = getDict(lang).api
  if (!x || typeof x !== 'object') return E.noBirth
  const o = x as Record<string, unknown>
  const fullName = String(o.fullName ?? '').trim().slice(0, 120)
  if (fullName.split(/\s+/).length < 2) return E.needName
  const y = Number(o.year), m = Number(o.month), d = Number(o.day)
  if (!(y >= 1900 && y <= new Date().getFullYear() && m >= 1 && m <= 12 && d >= 1 && d <= 31)) return E.badDate
  const timeUnknown = !!o.timeUnknown
  const hour = timeUnknown ? undefined : Number(o.hour), minute = timeUnknown ? undefined : Number(o.minute)
  if (!timeUnknown && !(hour! >= 0 && hour! <= 23 && minute! >= 0 && minute! <= 59)) return E.badTime
  const place = Number.isInteger(o.placeId) ? placeById(o.placeId as number) : null
  if (!place) return E.noCity
  const city = typeof o.city === 'string' && o.city.trim() ? o.city.trim().slice(0, 80) : place.name
  return { fullName, sex: o.sex === 'male' ? 'male' : 'female', year: y, month: m, day: d, hour, minute, timeUnknown, city, placeId: place.id, lat: place.lat, lon: place.lon, tz: place.timeZone, question: '' }
}

export const toEngineInput = (i: OrderInput) => ({
  fullName: i.fullName, sex: i.sex,
  birth: { year: i.year, month: i.month, day: i.day, hour: i.hour, minute: i.minute, timeUnknown: i.timeUnknown, timeZone: i.tz, lat: i.lat, lon: i.lon, placeName: i.city },
})
