/**
 * Город рождения. Поиск — по базе GeoNames движка (/api/places), на сервере выбор проверяется по id.
 * Координаты — центр пункта, зона — IANA (движок сам учитывает историю поясов и летнее время).
 */
import type { Lang } from '@/i18n'

export interface City { id: number; name: string; region: string; lat: number; lon: number; tz: string }

interface PlaceLike { id: number; name: string; nameEn: string; country: string; countryRu: string; region: string; lat: number; lon: number; timeZone: string }

const names: Partial<Record<Lang, Intl.DisplayNames>> = {}
const countryName = (cc: string, lang: Lang) => { try { return (names[lang] ??= new Intl.DisplayNames([lang], { type: 'region' })).of(cc) ?? cc } catch { return cc } }

/** Области Казахстана по-русски и по-казахски (в базе GeoNames они только по-английски) */
const KZ_REGIONS: Record<string, [string, string]> = {
  'Aktobe': ['Актюбинская область', 'Ақтөбе облысы'],
  'Almaty': ['Алматы', 'Алматы'],
  'Almaty Region': ['Алматинская область', 'Алматы облысы'],
  'Aqmola': ['Акмолинская область', 'Ақмола облысы'],
  'Astana': ['Астана', 'Астана'],
  'Atyrau Oblisi': ['Атырауская область', 'Атырау облысы'],
  'Baikonur': ['Байконур', 'Байқоңыр'],
  'East Kazakhstan': ['Восточно-Казахстанская область', 'Шығыс Қазақстан облысы'],
  'Karaganda': ['Карагандинская область', 'Қарағанды облысы'],
  'Kostanay': ['Костанайская область', 'Қостанай облысы'],
  'Kyzylorda': ['Кызылординская область', 'Қызылорда облысы'],
  'Mangystau': ['Мангистауская область', 'Маңғыстау облысы'],
  'North Kazakhstan': ['Северо-Казахстанская область', 'Солтүстік Қазақстан облысы'],
  'Pavlodar Region': ['Павлодарская область', 'Павлодар облысы'],
  'Shymkent': ['Шымкент', 'Шымкент'],
  'Turkistan': ['Туркестанская область', 'Түркістан облысы'],
  'West Kazakhstan': ['Западно-Казахстанская область', 'Батыс Қазақстан облысы'],
  'Zhambyl': ['Жамбылская область', 'Жамбыл облысы'],
}

/** Подпись под городом: «область, страна». Области вне Казахстана показываем, только если в базе они на нужном алфавите. */
function regionLabel(p: PlaceLike, lang: Lang, name: string): string {
  const country = lang === 'ru' ? p.countryRu : countryName(p.country, lang)
  let region = ''
  if (p.region && p.region !== p.nameEn) {
    const cyr = /[а-яё]/i.test(p.region)
    if (p.country === 'KZ' && lang !== 'en') region = KZ_REGIONS[p.region]?.[lang === 'kk' ? 1 : 0] ?? ''
    else if (lang === 'en') region = cyr ? '' : p.region
    else region = cyr ? p.region : ''
  }
  return region && region !== name ? `${region}, ${country}` : country
}

export function toCity(p: PlaceLike, lang: Lang): City {
  const name = lang === 'en' ? p.nameEn : p.name
  return { id: p.id, name, region: regionLabel(p, lang, name), lat: p.lat, lon: p.lon, tz: p.timeZone }
}

/** Алматы: для примера разбора и неба над городом */
export const ALMATY = { id: 1526384, name: 'Алматы', nameEn: 'Almaty', lat: 43.2567, lon: 76.9286, tz: 'Asia/Almaty' }
