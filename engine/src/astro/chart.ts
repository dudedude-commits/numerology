/** Сборка натальной карты: светила, дома, аспекты, достоинства, секта, жребии, фаза Луны. */
import { bodyPosition, PLANETS, type BodyId, type BodyPosition } from './bodies.js'
import { computeHouses, houseOf, gast, type HouseSystem, type HousesResult } from './houses.js'
import { findAspects, type Aspect, type AspectOptions } from './aspects.js'
import { julianDay, calendarFromJD, localToUT, deltaT, jdToISO, isValidDate, type Calendar, type Disambiguation } from './time.js'
import { norm360, norm180 } from './math.js'
import { signOf, elementOf, modalityOf, essentialDignity, formatDeg, SIGN_RU, BODY_RU, DOMICILE, type Sign, type Element, type Modality, type DignityKind } from './zodiac.js'

export interface BirthInput {
  year: number; month: number; day: number
  /** Если время неизвестно — не указывайте hour/minute и поставьте timeUnknown: true */
  hour?: number; minute?: number; second?: number
  timeUnknown?: boolean
  /** Календарь даты: 'gregorian' (по умолчанию), 'julian' (старый стиль, Россия до 14.02.1918) или 'auto' (юлианский до 15.10.1582) */
  calendar?: Calendar
  /** Неоднозначное/несуществующее местное время при переводе часов (по умолчанию compatible) */
  disambiguation?: Disambiguation
  /** До введения поясного времени: auto — местное среднее время места по долготе, zone — как в базе IANA */
  lmt?: 'auto' | 'zone'
  /** IANA-зона, напр. 'Europe/Moscow' (учитывает историю поясов, декретное и летнее время) */
  timeZone?: string
  /** Либо явное смещение от UTC в часах (восток +) */
  utcOffsetHours?: number
  /** Широта (север +), долгота (восток +) */
  lat: number; lon: number
  placeName?: string
}
export interface ChartOptions {
  houseSystem?: HouseSystem
  node?: 'true' | 'mean'
  lilith?: 'mean' | 'true' | 'none'
  /** Показывать Хирон (по умолчанию да) */
  chiron?: boolean
  aspects?: AspectOptions
}
export interface ChartPoint extends BodyPosition {
  name: string; sign: Sign; signRu: string; degInSign: number; formatted: string
  house: number | null
  element: Element; modality: Modality
  dignity?: { kinds: DignityKind[]; score: number; term: string; face: string }
}
export interface NatalChart {
  input: BirthInput
  options: Required<Omit<ChartOptions, 'aspects'>>
  time: { jdUT: number; jdTT: number; deltaTsec: number; utcISO: string; utcOffsetMinutes: number; localSiderealTimeDeg: number
    /** Все прочтения местного времени при переводе часов (обычно одно) */
    candidates: { jdUT: number; offsetMinutes: number }[] }
  points: ChartPoint[]
  houses: HousesResult | null
  angles: { asc: ChartPoint; mc: ChartPoint } | null
  aspects: Aspect[]
  sect: 'day' | 'night' | null
  lots: { fortune: number; spirit: number } | null
  chartRuler: BodyId | null
  moonPhase: { angle: number; name: string; illumination: number; /** 0 новолуние … 7 убывающий серп; подписи на других языках — MOON_PHASE_NAMES */ phase: number }
  balance: { elements: Record<Element, number>; modalities: Record<Modality, number> }
  warnings: string[]
}

const MOON_PHASES = ['Новолуние', 'Растущий серп', 'Первая четверть', 'Растущая Луна', 'Полнолуние', 'Убывающая Луна', 'Последняя четверть', 'Убывающий серп']

/** Зоны, где до 14.02.1918 мог действовать старый стиль (Российская империя). Азия целиком не подходит: Токио, Пекин и т. п. */
const OLD_STYLE_ZONES = /^(Europe\/(Moscow|Kiev|Kyiv|Minsk|Samara|Volgograd|Kaliningrad|Kirov|Astrakhan|Saratov|Ulyanovsk|Simferopol|Chisinau|Riga|Tallinn|Vilnius|Helsinki|Warsaw|Zaporozhye|Uzhgorod)|Asia\/(Yekaterinburg|Omsk|Novosibirsk|Barnaul|Tomsk|Novokuznetsk|Krasnoyarsk|Irkutsk|Chita|Yakutsk|Khandyga|Vladivostok|Ust-Nera|Magadan|Sakhalin|Srednekolymsk|Kamchatka|Anadyr|Almaty|Qostanay|Aqtobe|Aqtau|Atyrau|Oral|Qyzylorda|Tashkent|Samarkand|Bishkek|Dushanbe|Ashgabat|Tbilisi|Yerevan|Baku))$/
/** Дата по григорианскому календарю (то, что идёт в расчёт и в нумерологию) для любого календаря ввода. */
export function gregorianDate(b: Pick<BirthInput, 'year' | 'month' | 'day' | 'calendar'>): { year: number; month: number; day: number } {
  const cal = b.calendar ?? 'gregorian'
  if (!isValidDate(b.year, b.month, b.day, cal === 'auto' ? 'auto' : cal)) throw new Error(`Несуществующая дата: ${b.day}.${b.month}.${b.year}`)
  if (cal === 'gregorian') return { year: b.year, month: b.month, day: b.day }
  const g = calendarFromJD(julianDay(b.year, b.month, b.day, cal), 'gregorian')
  return { year: g.year, month: g.month, day: g.day }
}
/** Перевод входных данных во время UT / TT. */
export function resolveTime(b: BirthInput): { jdUT: number; offsetMinutes: number; warnings: string[]; candidates: { jdUT: number; offsetMinutes: number }[] } {
  const warnings: string[] = []
  const hour = b.timeUnknown ? 12 : (b.hour ?? 12), minute = b.timeUnknown ? 0 : (b.minute ?? 0), second = b.timeUnknown ? 0 : (b.second ?? 0)
  if (b.timeUnknown) warnings.push('Время рождения неизвестно: взят полдень, дома и Асцендент не рассчитываются, положение Луны известно с точностью ±7°.')
  const g = gregorianDate(b)
  const r = localToUT({ ...g, hour, minute, second }, { timeZone: b.timeZone, utcOffsetHours: b.utcOffsetHours, disambiguation: b.disambiguation, lon: b.lon, lmt: b.lmt })
  const beforeReform = b.year < 1918 || (b.year === 1918 && (b.month === 1 || (b.month === 2 && b.day < 14)))
  if (!b.calendar && beforeReform && b.timeZone && OLD_STYLE_ZONES.test(b.timeZone))
    warnings.push('Дата до 14.02.1918: если она записана по старому стилю (юлианский календарь), укажите calendar: "julian".')
  return { jdUT: r.jdUT, offsetMinutes: r.offsetMinutes, warnings: [...warnings, ...r.warnings], candidates: r.candidates }
}

function toPoint(p: BodyPosition, cusps: number[] | null): ChartPoint {
  const sign = signOf(p.lon)
  const isTrad = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'].includes(p.id)
  return {
    ...p, name: BODY_RU[p.id], sign, signRu: SIGN_RU[sign], degInSign: p.lon % 30, formatted: formatDeg(p.lon),
    house: cusps ? houseOf(p.lon, cusps) : null, element: elementOf(sign), modality: modalityOf(sign),
    dignity: isTrad ? essentialDignity(p.id, p.lon) : undefined,
  }
}

export function calculateNatalChart(b: BirthInput, o: ChartOptions = {}): NatalChart {
  const options = { houseSystem: o.houseSystem ?? 'placidus', node: o.node ?? 'true', lilith: o.lilith ?? 'mean', chiron: o.chiron ?? true } as Required<Omit<ChartOptions, 'aspects'>>
  if (!(b.lat >= -90 && b.lat <= 90 && b.lon >= -180 && b.lon <= 360)) throw new Error('Некорректные координаты')
  const t = resolveTime(b)
  const jdUT = t.jdUT, dT = deltaT(jdUT), jdTT = jdUT + dT / 86400
  const warnings = [...t.warnings]
  const nearPole = Math.abs(b.lat) >= 89.99
  if (nearPole && !b.timeUnknown) warnings.push('На географическом полюсе горизонт совпадает с небесным экватором: Асцендент, MC и дома не определены.')
  const houses = b.timeUnknown || nearPole ? null : computeHouses(jdUT, b.lat, b.lon, options.houseSystem)
  if (houses) warnings.push(...houses.warnings)
  const ids: BodyId[] = [...PLANETS, ...(options.chiron ? ['chiron' as BodyId] : []), options.node === 'true' ? 'trueNode' : 'meanNode']
  if (options.lilith !== 'none') ids.push(options.lilith === 'true' ? 'trueLilith' : 'meanLilith')
  const cusps = houses?.cusps ?? null
  const points = ids.map((id) => toPoint(bodyPosition(id, jdTT), cusps))
  for (const p of points) if (p.warnings) warnings.push(...p.warnings)
  const get = (id: BodyId) => points.find((p) => p.id === id)!
  const sun = get('sun'), moon = get('moon')
  let angles: NatalChart['angles'] = null, sect: NatalChart['sect'] = null, lots: NatalChart['lots'] = null, chartRuler: BodyId | null = null
  if (houses) {
    const mk = (id: string, name: string, lon: number): ChartPoint => ({ ...toPoint({ id: id as BodyId, lon, lat: 0, dist: 0, speed: 0, retrograde: false }, cusps), name, dignity: undefined })
    // скорость углов не задаём в аспектах (их движение — суточное вращение, не орбитальное)
    angles = { asc: mk('asc', 'Асцендент', houses.asc), mc: mk('mc', 'Середина неба (MC)', houses.mc) }
    // секта: дневная карта, если центр Солнца над горизонтом (по высоте, а не по порядку долгот —
    // за полярным кругом в полярную ночь Солнце бывает на MC под горизонтом)
    const sunAbove = sunAltitude(sun.lon, sun.lat, houses.armc, houses.obliquity, b.lat) > 0
    sect = sunAbove ? 'day' : 'night'
    const fortune = sect === 'day' ? norm360(houses.asc + moon.lon - sun.lon) : norm360(houses.asc + sun.lon - moon.lon)
    const spirit = sect === 'day' ? norm360(houses.asc + sun.lon - moon.lon) : norm360(houses.asc + moon.lon - sun.lon)
    lots = { fortune, spirit }
    chartRuler = DOMICILE[signOf(houses.asc)]
  }
  const elong = norm360(moon.lon - sun.lon)
  const phase = Math.floor(((elong + 22.5) % 360) / 45)
  const moonPhase = { angle: elong, name: MOON_PHASES[phase], phase, illumination: (1 - Math.cos(elong * Math.PI / 180)) / 2 }
  const aspPoints = points.map((p) => ({ id: p.id, lon: p.lon, speed: p.speed }))
  const aspPts: { id: string; lon: number; speed?: number }[] = aspPoints
  if (angles) aspPts.push({ id: 'asc', lon: angles.asc.lon }, { id: 'mc', lon: angles.mc.lon })
  const aspects = findAspects(aspPts, o.aspects).filter((a) => !((a.a === 'asc' && a.b === 'mc') || (a.a.includes('Node') && a.b.includes('Lilith'))))
  const elements = { fire: 0, earth: 0, air: 0, water: 0 } as Record<Element, number>
  const modalities = { cardinal: 0, fixed: 0, mutable: 0 } as Record<Modality, number>
  const weight: Partial<Record<string, number>> = { sun: 2, moon: 2, asc: 2 }
  for (const p of [...points.filter((p) => PLANETS.includes(p.id)), ...(angles ? [angles.asc] : [])]) {
    const w = weight[p.id] ?? 1; elements[p.element] += w; modalities[p.modality] += w
  }
  const utcISO = jdToISO(jdUT)
  return {
    input: b, options,
    time: { jdUT, jdTT, deltaTsec: dT, utcISO, utcOffsetMinutes: t.offsetMinutes, localSiderealTimeDeg: norm360(gast(jdUT) + b.lon), candidates: t.candidates },
    points, houses, angles, aspects, sect, lots, chartRuler, moonPhase, balance: { elements, modalities }, warnings,
  }
}
/** Высота светила над горизонтом (°) по эклиптическим координатам, ARMC и широте. */
export function sunAltitude(lon: number, lat: number, armc: number, eps: number, geoLat: number): number {
  const r = Math.PI / 180
  const l = lon * r, b = lat * r, e = eps * r
  const ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l))
  const dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l))
  const H = armc * r - ra, f = geoLat * r
  return Math.asin(Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(H)) / r
}
export const _n = norm180
