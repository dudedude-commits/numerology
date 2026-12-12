/** Сборка натальной карты: светила, дома, аспекты, достоинства, секта, жребии, фаза Луны. */
import { bodyPosition, PLANETS, type BodyId, type BodyPosition } from './bodies.js'
import { computeHouses, houseOf, gast, type HouseSystem, type HousesResult } from './houses.js'
import { findAspects, type Aspect, type AspectOptions } from './aspects.js'
import { julianDay, calendarFromJD, localToUT, deltaT, type Calendar } from './time.js'
import { norm360, norm180 } from './math.js'
import { signOf, elementOf, modalityOf, essentialDignity, formatDeg, SIGN_RU, BODY_RU, DOMICILE, type Sign, type Element, type Modality, type DignityKind } from './zodiac.js'

export interface BirthInput {
  year: number; month: number; day: number
  /** Если время неизвестно — не указывайте hour/minute и поставьте timeUnknown: true */
  hour?: number; minute?: number; second?: number
  timeUnknown?: boolean
  /** Календарь даты: 'gregorian' (по умолчанию) или 'julian' (старый стиль, Россия до 14.02.1918) */
  calendar?: Calendar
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
  time: { jdUT: number; jdTT: number; deltaTsec: number; utcISO: string; utcOffsetMinutes: number; localSiderealTimeDeg: number }
  points: ChartPoint[]
  houses: HousesResult | null
  angles: { asc: ChartPoint; mc: ChartPoint } | null
  aspects: Aspect[]
  sect: 'day' | 'night' | null
  lots: { fortune: number; spirit: number } | null
  chartRuler: BodyId | null
  moonPhase: { angle: number; name: string; illumination: number }
  balance: { elements: Record<Element, number>; modalities: Record<Modality, number> }
  warnings: string[]
}

const MOON_PHASES = ['Новолуние', 'Растущий серп', 'Первая четверть', 'Растущая Луна', 'Полнолуние', 'Убывающая Луна', 'Последняя четверть', 'Убывающий серп']

/** Перевод входных данных во время UT / TT. */
export function resolveTime(b: BirthInput): { jdUT: number; offsetMinutes: number; warnings: string[] } {
  const warnings: string[] = []
  const hour = b.timeUnknown ? 12 : (b.hour ?? 12), minute = b.timeUnknown ? 0 : (b.minute ?? 0), second = b.timeUnknown ? 0 : (b.second ?? 0)
  if (b.timeUnknown) warnings.push('Время рождения неизвестно: взят полдень, дома и Асцендент не рассчитываются, положение Луны известно с точностью ±7°.')
  let { year, month, day } = b
  if (b.calendar === 'julian') {
    // переводим дату старого стиля в григорианскую для работы с часовыми поясами
    const g = calendarFromJD(julianDay(year, month, day, 'julian'), 'gregorian'); year = g.year; month = g.month; day = g.day
  }
  const r = localToUT({ year, month, day, hour, minute, second }, { timeZone: b.timeZone, utcOffsetHours: b.utcOffsetHours })
  if (!b.calendar && b.year < 1918 && b.timeZone && /^(Europe\/(Moscow|Kiev|Kyiv|Minsk|Samara|Volgograd|Kaliningrad|Kirov|Astrakhan|Saratov|Ulyanovsk|Simferopol)|Asia\/)/.test(b.timeZone))
    warnings.push('Дата до 1918 г.: если она записана по старому стилю (юлианский календарь), укажите calendar: "julian".')
  return { jdUT: r.jdUT, offsetMinutes: r.offsetMinutes, warnings: [...warnings, ...r.warnings] }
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
  const options = { houseSystem: o.houseSystem ?? 'placidus', node: o.node ?? 'true', lilith: o.lilith ?? 'mean' } as Required<Omit<ChartOptions, 'aspects'>>
  if (!(b.lat >= -90 && b.lat <= 90 && b.lon >= -180 && b.lon <= 360)) throw new Error('Некорректные координаты')
  const t = resolveTime(b)
  const jdUT = t.jdUT, dT = deltaT(jdUT), jdTT = jdUT + dT / 86400
  const warnings = [...t.warnings]
  const houses = b.timeUnknown ? null : computeHouses(jdUT, b.lat, b.lon, options.houseSystem)
  if (houses) warnings.push(...houses.warnings)
  const ids: BodyId[] = [...PLANETS, options.node === 'true' ? 'trueNode' : 'meanNode']
  if (options.lilith !== 'none') ids.push(options.lilith === 'true' ? 'trueLilith' : 'meanLilith')
  const cusps = houses?.cusps ?? null
  const points = ids.map((id) => toPoint(bodyPosition(id, jdTT), cusps))
  for (const p of points) if (p.warnings) warnings.push(...p.warnings)
  const get = (id: BodyId) => points.find((p) => p.id === id)!
  const sun = get('sun'), moon = get('moon')
  let angles: NatalChart['angles'] = null, sect: NatalChart['sect'] = null, lots: NatalChart['lots'] = null, chartRuler: BodyId | null = null
  if (houses) {
    const mk = (id: string, name: string, lon: number): ChartPoint => ({ ...toPoint({ id: id as BodyId, lon, lat: 0, dist: 0, speed: 0, retrograde: false }, cusps), name, dignity: undefined })
    angles = { asc: mk('asc', 'Асцендент', houses.asc), mc: mk('mc', 'Середина неба (MC)', houses.mc) }
    // секта: Солнце над горизонтом (дома 7–12) — дневная карта
    const sunAbove = norm360(sun.lon - houses.asc) > 180
    sect = sunAbove ? 'day' : 'night'
    const fortune = sect === 'day' ? norm360(houses.asc + moon.lon - sun.lon) : norm360(houses.asc + sun.lon - moon.lon)
    const spirit = sect === 'day' ? norm360(houses.asc + sun.lon - moon.lon) : norm360(houses.asc + moon.lon - sun.lon)
    lots = { fortune, spirit }
    chartRuler = DOMICILE[signOf(houses.asc)]
  }
  const elong = norm360(moon.lon - sun.lon)
  const moonPhase = { angle: elong, name: MOON_PHASES[Math.floor(((elong + 22.5) % 360) / 45)], illumination: (1 - Math.cos(elong * Math.PI / 180)) / 2 }
  const aspPoints = points.map((p) => ({ id: p.id, lon: p.lon, speed: p.speed }))
  const aspPts: { id: string; lon: number; speed: number }[] = aspPoints
  if (angles) aspPts.push({ id: 'asc', lon: angles.asc.lon, speed: 0 }, { id: 'mc', lon: angles.mc.lon, speed: 0 })
  const aspects = findAspects(aspPts, o.aspects).filter((a) => !((a.a === 'asc' && a.b === 'mc') || (a.a.includes('Node') && a.b.includes('Lilith'))))
  const elements = { fire: 0, earth: 0, air: 0, water: 0 } as Record<Element, number>
  const modalities = { cardinal: 0, fixed: 0, mutable: 0 } as Record<Modality, number>
  const weight: Partial<Record<string, number>> = { sun: 2, moon: 2, asc: 2 }
  for (const p of [...points.filter((p) => PLANETS.includes(p.id)), ...(angles ? [angles.asc] : [])]) {
    const w = weight[p.id] ?? 1; elements[p.element] += w; modalities[p.modality] += w
  }
  const c = calendarFromJD(jdUT)
  const utcISO = `${String(c.year).padStart(4, '0')}-${String(c.month).padStart(2, '0')}-${String(c.day).padStart(2, '0')}T${String(c.hour).padStart(2, '0')}:${String(c.minute).padStart(2, '0')}:${String(Math.floor(c.second)).padStart(2, '0')}Z`
  return {
    input: b, options,
    time: { jdUT, jdTT, deltaTsec: dT, utcISO, utcOffsetMinutes: t.offsetMinutes, localSiderealTimeDeg: norm360(gast(jdUT) + b.lon) },
    points, houses, angles, aspects, sect, lots, chartRuler, moonPhase, balance: { elements, modalities }, warnings,
  }
}
export const _n = norm180
