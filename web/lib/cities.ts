/**
 * Город рождения. Поиск — по базе GeoNames движка (/api/places), на сервере выбор проверяется по id.
 * Координаты — центр пункта, зона — IANA (движок сам учитывает историю поясов и летнее время).
 */
import type { Lang } from '@/i18n'

export interface City { id: number; name: string; region: string; lat: number; lon: number; tz: string }

interface PlaceLike { id: number; name: string; nameEn: string; country: string; countryRu: string; region: string; lat: number; lon: number; timeZone: string }

const countryEn = (cc: string) => { try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(cc) ?? cc } catch { return cc } }

export function toCity(p: PlaceLike, lang: Lang): City {
  const country = lang === 'en' ? countryEn(p.country) : p.countryRu
  const region = p.region && p.region !== p.nameEn ? `${p.region}, ${country}` : country
  return { id: p.id, name: lang === 'en' ? p.nameEn : p.name, region, lat: p.lat, lon: p.lon, tz: p.timeZone }
}

/** Алматы: для примера разбора и неба над городом */
export const ALMATY = { id: 1526384, name: 'Алматы', nameEn: 'Almaty', lat: 43.2567, lon: 76.9286, tz: 'Asia/Almaty' }
