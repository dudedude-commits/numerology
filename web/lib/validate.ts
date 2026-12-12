import type { OrderInput } from './orders'
import { CITIES } from './cities'

export function parseBirth(x: unknown): OrderInput | string {
  if (!x || typeof x !== 'object') return 'Нет данных рождения'
  const o = x as Record<string, unknown>
  const fullName = String(o.fullName ?? '').trim().slice(0, 120)
  if (fullName.split(/\s+/).length < 2) return 'Нужны имя и фамилия'
  const y = Number(o.year), m = Number(o.month), d = Number(o.day)
  if (!(y >= 1900 && y <= new Date().getFullYear() && m >= 1 && m <= 12 && d >= 1 && d <= 31)) return 'Неверная дата рождения'
  const timeUnknown = !!o.timeUnknown
  const hour = timeUnknown ? undefined : Number(o.hour), minute = timeUnknown ? undefined : Number(o.minute)
  if (!timeUnknown && !(hour! >= 0 && hour! <= 23 && minute! >= 0 && minute! <= 59)) return 'Неверное время рождения'
  const city = CITIES.find((c) => c.name === o.city)
  if (!city) return 'Город не найден в списке'
  return { fullName, sex: o.sex === 'male' ? 'male' : 'female', year: y, month: m, day: d, hour, minute, timeUnknown, city: city.name, lat: city.lat, lon: city.lon, tz: city.tz, question: '' }
}

export const toEngineInput = (i: OrderInput) => ({
  fullName: i.fullName, sex: i.sex,
  birth: { year: i.year, month: i.month, day: i.day, hour: i.hour, minute: i.minute, timeUnknown: i.timeUnknown, timeZone: i.tz, lat: i.lat, lon: i.lon, placeName: i.city },
})
