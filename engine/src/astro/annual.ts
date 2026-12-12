/**
 * Годовые техники: соляр (возвращение Солнца), профекции (Веттий Валент), вторичные прогрессии,
 * транзиты медленных планет к натальной карте с точными датами.
 */
import { bodyPosition, apparentLongitude, type BodyId } from './bodies.js'
import { calculateNatalChart, type NatalChart, type ChartOptions } from './chart.js'
import { deltaT, calendarFromJD, julianDay, isoYear } from './time.js'
import { housesFromARMC } from './houses.js'
import { nutation, meanObliquity } from './nutation.js'
import { norm180, norm360 } from './math.js'
import { ASPECTS, type AspectKind } from './aspects.js'
import { SIGNS, SIGN_RU, DOMICILE, signOf, type Sign } from './zodiac.js'

const ut2tt = (jd: number) => jd + deltaT(jd) / 86400
const sunLonUT = (jdUT: number) => apparentLongitude('sun', ut2tt(jdUT))

/** Момент (JD UT), когда видимое Солнце проходит долготу natalSunLon вблизи даты year-approxMonth-approxDay. */
export function solarReturnJD(natalSunLon: number, year: number, approxMonth: number, approxDay: number): number {
  let jd = julianDay(year, approxMonth, approxDay + 0.5)
  for (let i = 0; i < 20; i++) {
    const d = norm180(natalSunLon - sunLonUT(jd))
    jd += d / 0.98564736
    if (Math.abs(d) < 1e-8) break
  }
  return jd
}
/**
 * Соляр в календарном году year (UT): прохождение Солнцем натальной долготы, попадающее в этот год.
 * Ищется от годовщины по григорианской дате рождения (для 29.02 в невисокосный год — от 28.02); если найденный момент
 * выпал из года (рождение около 1 января), берётся соседнее прохождение.
 */
export function solarReturnInYear(natalSunLon: number, year: number, birthMonth: number, birthDay: number): number {
  const day = birthMonth === 2 && birthDay === 29 ? 28 : birthDay
  const start = julianDay(year, 1, 1), end = julianDay(year + 1, 1, 1)
  let jd = solarReturnJD(natalSunLon, year, birthMonth, day)
  if (jd < start) jd = solarReturnJD(natalSunLon, year, birthMonth, day + 365.2422)
  else if (jd >= end) jd = solarReturnJD(natalSunLon, year, birthMonth, day - 365.2422)
  return jd
}
export interface SolarReturn { jdUT: number; utcISO: string; chart: NatalChart }
/** Карта соляра на календарный год для места (по умолчанию — место рождения; многие астрологи берут место проживания). */
export function solarReturn(natal: NatalChart, year: number, place?: { lat: number; lon: number }, o?: ChartOptions): SolarReturn {
  const sun = natal.points.find((p) => p.id === 'sun')!.lon
  const g = calendarFromJD(natal.time.jdUT) // григорианская дата рождения в UT (вход мог быть по старому стилю)
  const jd = solarReturnInYear(sun, year, g.month, g.day)
  const c = calendarFromJD(jd)
  const pl = place ?? { lat: natal.input.lat, lon: natal.input.lon }
  const chart = calculateNatalChart({ year: c.year, month: c.month, day: c.day, hour: c.hour, minute: c.minute, second: c.second, utcOffsetHours: 0, lat: pl.lat, lon: pl.lon }, o ?? natal.options)
  return { jdUT: jd, utcISO: chart.time.utcISO, chart }
}

export interface Profection { age: number; sign: Sign; signRu: string; lord: BodyId; house: number }
/** Годовая профекция: от знака Асцендента на 1 знак за каждый прожитый год (Валент, Антология IV). */
export function profection(natal: NatalChart, age: number): Profection | null {
  if (!natal.houses || !Number.isInteger(age) || age < 0) return null
  const s0 = SIGNS.indexOf(signOf(natal.houses.asc))
  const sign = SIGNS[(s0 + age) % 12]
  return { age, sign, signRu: SIGN_RU[sign], lord: DOMICILE[sign], house: (age % 12) + 1 }
}

/**
 * Вторичные прогрессии: сутки после рождения = год жизни. Углы — по ключу Найбода: к ARMC прибавляется
 * 0°59′08.33″ за год (среднее суточное движение Солнца по прямому восхождению), MC и ASC вычисляются из
 * прогрессивного ARMC с наклоном эклиптики на прогрессивную дату.
 */
export function secondaryProgressions(natal: NatalChart, ageYears: number) {
  const pjd = natal.time.jdUT + ageYears // 1 сутки = 1 год
  const tt = ut2tt(pjd)
  const ids: BodyId[] = ['sun', 'moon', 'mercury', 'venus', 'mars']
  const points = ids.map((id) => ({ id, lon: bodyPosition(id, tt).lon }))
  let mc: number | null = null, asc: number | null = null, armc: number | null = null
  if (natal.houses) {
    armc = norm360(natal.houses.armc + ageYears * 0.98564736)
    const eps = meanObliquity(tt) + nutation(tt)[1]
    const h = housesFromARMC(armc, natal.input.lat, eps, 'porphyry')
    mc = h.mc; asc = h.asc
  }
  return { ageYears, progressedJD: pjd, points, armc, mc, asc }
}

export interface TransitEvent { transiting: BodyId; natal: string; aspect: AspectKind; jdUT: number; dateISO: string; retrogradePass: boolean }
/**
 * Точные транзиты за период [fromJD, toJD] (UT): медленные планеты к натальным точкам.
 * Поиск: шаг 1 сутки, смена знака отклонения → уточнение делением отрезка до ~1 минуты.
 */
export function transits(natal: NatalChart, fromJD: number, toJD: number, opts: { transiting?: BodyId[]; aspects?: AspectKind[]; targets?: string[] } = {}): TransitEvent[] {
  const trans = opts.transiting ?? ['jupiter', 'saturn', 'uranus', 'neptune', 'pluto']
  const kinds = opts.aspects ?? ['conjunction', 'sextile', 'square', 'trine', 'opposition']
  const want = (id: string) => !opts.targets || opts.targets.includes(id)
  const targets: { id: string; lon: number }[] = natal.points.filter((p) => want(p.id)).map((p) => ({ id: p.id, lon: p.lon }))
  if (natal.angles) for (const a of [natal.angles.asc, natal.angles.mc]) if (want(a.id)) targets.push({ id: a.id, lon: a.lon })
  const out: TransitEvent[] = []
  for (const tb of trans) {
    const step = tb === 'moon' ? 0.25 : tb === 'mars' || tb === 'sun' || tb === 'venus' || tb === 'mercury' ? 0.5 : 1
    const lonAt = (jd: number) => apparentLongitude(tb, ut2tt(jd))
    const samples: number[] = []
    for (let jd = fromJD; jd <= toJD + step; jd += step) samples.push(lonAt(jd))
    for (const t of targets) for (const k of kinds) {
      const angles = ASPECTS[k].angle === 0 || ASPECTS[k].angle === 180 ? [ASPECTS[k].angle] : [ASPECTS[k].angle, -ASPECTS[k].angle]
      for (const ang of angles) {
        const f = (lon: number) => norm180(lon - t.lon - ang)
        for (let i = 0; i + 1 < samples.length; i++) {
          const a = f(samples[i]), b = f(samples[i + 1])
          // пересечение нуля; точное попадание в узел сетки (a = 0) засчитывается один раз — на отрезке, где оно слева
          if (Math.abs(a) < 20 && Math.abs(b) < 20 && (a === 0 || (a < 0 && b > 0) || (a > 0 && b < 0))) {
            let lo = fromJD + i * step, hi = lo + step, fa = a
            for (let k2 = 0; k2 < 22; k2++) { const mid = (lo + hi) / 2; const fm = f(lonAt(mid)); if (Math.sign(fm) === Math.sign(fa)) { lo = mid; fa = fm } else hi = mid }
            const jd = (lo + hi) / 2
            if (jd < fromJD || jd > toJD) continue
            const c = calendarFromJD(jd)
            out.push({ transiting: tb, natal: t.id, aspect: k, jdUT: jd, dateISO: `${isoYear(c.year)}-${String(c.month).padStart(2, '0')}-${String(c.day).padStart(2, '0')}`, retrogradePass: bodyPosition(tb, ut2tt(jd)).speed < 0 })
          }
        }
      }
    }
  }
  return out.sort((x, y) => x.jdUT - y.jdUT)
}
