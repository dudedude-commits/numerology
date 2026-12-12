/**
 * Поиск населённого пункта по названию (офлайн, только сервер — база ~11 МБ).
 * Данные: GeoNames cities1000, CC BY 4.0 (нужна ссылка на geonames.org на сайте).
 * Импорт отдельно от движка: import { searchPlaces } from '@numerology/engine/geo'
 */
import db from './cities.json' with { type: 'json' }

export interface Place {
  id: number
  /** Русское название, если есть, иначе международное */
  name: string
  nameEn: string
  country: string
  countryRu: string
  region: string
  /** Код региона GeoNames admin1 (для США — двухбуквенный код штата, напр. 'OK') */
  regionCode?: string
  lat: number; lon: number
  timeZone: string
  population: number
}
type Row = [number, string, string, string, string, number, number, number, number, string, string]
const D = db as unknown as { timeZones: string[]; rows: Row[] }
const KZ: Record<string, string> = { ә: 'а', ғ: 'г', қ: 'к', ң: 'н', ө: 'о', ұ: 'у', ү: 'у', һ: 'х', і: 'и' }
const norm = (s: string) => s.toLowerCase().replace(/[әғқңөұүһі]/g, (c) => KZ[c]).replace(/ё/g, 'е').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`ʼ]/g, '').replace(/[\s\-\u2010-\u2015\u2212.,]+/g, ' ').trim()
let index: { keys: string[]; row: Row }[] | null = null
function build() {
  index = D.rows.map((r) => ({ row: r, keys: [...new Set([r[1], r[2], ...r[9].split('|')].filter(Boolean).map(norm))] }))
}
let regionNames: Intl.DisplayNames | null = null, regionNamesEn: Intl.DisplayNames | null = null
const countryRu = (cc: string) => { try { regionNames ??= new Intl.DisplayNames(['ru'], { type: 'region' }); return regionNames.of(cc) ?? cc } catch { return cc } }
const countryEn = (cc: string) => { try { regionNamesEn ??= new Intl.DisplayNames(['en'], { type: 'region' }); return regionNamesEn.of(cc) ?? cc } catch { return cc } }
const COUNTRY_ALIASES: Record<string, string> = { 'czech republic': 'CZ', чехия: 'CZ', usa: 'US', сша: 'US', us: 'US', uk: 'GB', england: 'GB', scotland: 'GB', wales: 'GB', англия: 'GB', великобритания: 'GB', россия: 'RU', рф: 'RU' }
/** Совпадает ли уточнение («OK», «Oklahoma», «USA», «Россия», «Свердловская») с пунктом. */
function qualifierMatches(q: string, r: Row): boolean {
  if (COUNTRY_ALIASES[q] === r[3] || q === r[3].toLowerCase()) return true
  if (r[10] && q === r[10].toLowerCase()) return true
  const reg = norm(r[4]); if (reg && (reg === q || reg.startsWith(q + ' ') || (q.length >= 4 && reg.startsWith(q)))) return true
  const c1 = norm(countryRu(r[3])), c2 = norm(countryEn(r[3]))
  return c1 === q || c2 === q || (q.length >= 4 && (c1.startsWith(q) || c2.startsWith(q)))
}
const toPlace = (r: Row): Place => ({ id: r[0], name: r[2] || r[1], nameEn: r[1], country: r[3], countryRu: countryRu(r[3]), region: r[4], regionCode: r[10] || undefined, lat: r[5], lon: r[6], timeZone: D.timeZones[r[7]], population: r[8] })

/**
 * Ищет по началу названия (русского, международного или альтернативного). Порядок: точное совпадение,
 * затем начало слова; внутри — по населению. country — фильтр по коду ISO (например 'RU').
 */
const ALIASES: Record<string, string> = { 'питер': 'санкт петербург', 'спб': 'санкт петербург', 'мск': 'москва', 'екб': 'екатеринбург', 'нск': 'новосибирск', 'ленинград': 'санкт петербург', 'свердловск': 'екатеринбург', 'горький': 'нижний новгород', 'куйбышев': 'самара', 'сталинград': 'волгоград', 'алма ата': 'алматы', 'фрунзе': 'бишкек',
  // казахские названия, которые не сводятся к русским заменой букв
  'караганды': 'караганда', 'оскемен': 'усть каменогорск', 'орал': 'уральск', 'туркистан': 'туркестан', 'петропавл': 'петропавловск', 'нур султан': 'астана', 'акмола': 'астана', 'целиноград': 'астана',
  'конаев': 'капшагай', 'балкаш': 'балхаш', 'житикара': 'джетыгара', 'шардара': 'чардара', 'шу': 'чу', 'емби': 'эмба', 'уржар': 'урджар', 'ерейментау': 'ерментау', 'степногор': 'степногорск', 'айтеке би': 'новоказалинск', 'тулкибас': 'тюлькубас', 'шолаккорган': 'чулаккурган', 'арыс': 'арись', 'ленгир': 'ленгер', 'саркант': 'сарканд',
  // привычные латинские написания
  'karaganda': 'karagandy', 'oskemen': 'ust kamenogorsk', 'semipalatinsk': 'semey', 'aktyubinsk': 'aktobe', 'alma ata': 'almaty', 'nur sultan': 'astana', 'akmola': 'astana', 'uralsk': 'oral', 'chimkent': 'shymkent' }
export function searchPlaces(query: string, limit = 10, opts: { country?: string } = {}): Place[] {
  // «Город, регион, страна»: первая часть — название, остальные — уточнения (штат/область/страна/район).
  const parts = query.split(/[,;]/).map(norm).filter(Boolean)
  // «Freiberg (Pribor)» — второе название в скобках тоже ищем
  const paren = (query.split(/[,;]/)[0] ?? '').match(/\(([^)]+)\)/)
  let q = norm((query.split(/[,;]/)[0] ?? '').replace(/\([^)]*\)/g, ' ')); if (q.length < 2) return []
  const q2 = paren ? norm(paren[1]) : null
  const quals = parts.slice(1)
  q = ALIASES[q] ? norm(ALIASES[q]) : q
  if (!index) build()
  const hits: { row: Row; score: number; qm: number }[] = []
  for (const { keys, row } of index!) {
    if (opts.country && row[3] !== opts.country) continue
    let rank = 9
    for (const qq of q2 ? [q, q2] : [q]) for (const k of keys) { if (k === qq) { rank = 0; break } if (k.startsWith(qq)) rank = Math.min(rank, 1.2); else if (k.includes(' ' + qq)) rank = Math.min(rank, 2.4) }
    if (rank < 9) hits.push({ row, score: rank - 0.6 * Math.log10(row[8] + 1), qm: quals.filter((x) => qualifierMatches(x, row)).length })
  }
  // уточнение, которому не соответствует ни один кандидат (например район «Queens»), не мешает поиску
  return hits.sort((a, b) => b.qm - a.qm || a.score - b.score).slice(0, limit).map((h) => toPlace(h.row))
}
/** Ближайший населённый пункт к координатам (для подсказки часового пояса). */
export function nearestPlace(lat: number, lon: number): Place {
  let best: Row = D.rows[0], bd = Infinity
  const cl = Math.cos(lat * Math.PI / 180)
  for (const r of D.rows) { const dy = r[5] - lat, dx = (r[6] - lon) * cl; const d = dx * dx + dy * dy; if (d < bd) { bd = d; best = r } }
  return toPlace(best)
}
/** Пункт по id GeoNames (для проверки выбора из подсказок на сервере). */
export function placeById(id: number): Place | null {
  const r = D.rows.find((x) => x[0] === id)
  return r ? toPlace(r) : null
}
export const GEO_ATTRIBUTION = 'Данные о населённых пунктах: GeoNames (geonames.org), лицензия CC BY 4.0'
