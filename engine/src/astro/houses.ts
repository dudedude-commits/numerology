/**
 * Звёздное время, углы карты и системы домов.
 * По умолчанию Плацидус; за полярным кругом (|φ| > 90° − ε), где Плацидус и Кох не строятся,
 * автоматически используется Порфирий с предупреждением.
 */
import { nutation, meanObliquity } from './nutation.js'
import { jdTT } from './time.js'
import { norm360, sind, cosd, tand, asind, acosd, atan2d, horner } from './math.js'

export type HouseSystem = 'placidus' | 'koch' | 'regiomontanus' | 'campanus' | 'porphyry' | 'equal' | 'wholeSign' | 'alcabitius'
export const HOUSE_SYSTEM_NAMES: Record<HouseSystem, string> = {
  placidus: 'Плацидус', koch: 'Кох', regiomontanus: 'Региомонтан', campanus: 'Кампанус',
  porphyry: 'Порфирий', equal: 'Равнодомная (от Асцендента)', wholeSign: 'Целые знаки', alcabitius: 'Алькабиций'
}

/** Среднее звёздное время Гринвича, градусы (IAU 1982, Meeus 12.4). jdUT — UT1≈UTC. */
export function gmst(jdUT: number): number {
  const T = (jdUT - 2451545) / 36525
  return norm360(280.46061837 + 360.98564736629 * (jdUT - 2451545) + 0.000387933 * T * T - T * T * T / 38710000)
}
/**
 * Истинное звёздное время Гринвича: GMST + Δψ·cos ε — приближение Меёса к уравнению равноденствий (без малых
 * членов ERFA eqeq94: 0.00264″ sin Ω + 0.000063″ sin 2Ω; расхождение с ERFA ≤ 0.004″).
 */
export function gast(jdUT: number): number {
  const jde = jdTT(jdUT)
  const [dpsi, deps] = nutation(jde)
  const eps = meanObliquity(jde) + deps
  return norm360(gmst(jdUT) + dpsi * cosd(eps))
}

export interface HousesResult {
  system: HouseSystem
  /** Запрошенная система, если пришлось заменить */
  requested?: HouseSystem
  /** cusps[1..12], cusps[0] не используется */
  cusps: number[]
  asc: number; mc: number; dsc: number; ic: number
  armc: number; vertex: number; eastPoint: number
  obliquity: number
  warnings: string[]
}

/** Точка эклиптики с прямым восхождением ra (по часовому кругу). */
const eclFromRA = (ra: number, eps: number) => norm360(atan2d(sind(ra), cosd(ra) * cosd(eps)))
/** Точка эклиптики, восходящая при косом восхождении oa для полюса pole (обобщённая формула Асцендента). */
function eclFromOA(oa: number, pole: number, eps: number): number {
  const r = oa - 90
  return norm360(atan2d(cosd(r), -(sind(r) * cosd(eps) + tand(pole) * sind(eps))))
}
const decl = (lon: number, eps: number) => asind(sind(eps) * sind(lon))

export function computeHouses(jdUT: number, lat: number, lon: number, system: HouseSystem = 'placidus'): HousesResult {
  const jde = jdTT(jdUT)
  const [, deps] = nutation(jde)
  const eps = meanObliquity(jde) + deps
  return housesFromARMC(norm360(gast(jdUT) + lon), lat, eps, system)
}
/** Дома по звёздному времени места (ARMC), широте и истинному наклону эклиптики. */
export function housesFromARMC(armc: number, lat: number, eps: number, system: HouseSystem = 'placidus'): HousesResult {
  if (!(Math.abs(lat) < 89.99)) throw new Error('На географическом полюсе горизонт совпадает с экватором: Асцендент и дома не определены')
  const warnings: string[] = []
  const mc = eclFromRA(armc, eps)
  let asc = eclFromOA(armc + 90, lat, eps)
  // Полярная зона (с допуском на округление): часть эклиптики не восходит. Как в Swiss Ephemeris, Асцендент берётся
  // в восточной половине относительно MC, а промежуточные куспиды систем, строящихся по косым восхождениям
  // (Региомонтан, Кампанус), разворачиваются вместе с ним — иначе куспиды идут в обратном порядке.
  const polar = Math.abs(lat) >= 90 - eps - 1e-9
  let flipped = false
  if (polar && norm360(asc - mc) > 180) { asc = norm360(asc + 180); flipped = true }
  // Вертекс: западная точка пересечения эклиптики с первым вертикалом (Асцендент для кошироты)
  let vtx = eclFromOA(armc - 90, lat >= 0 ? 90 - lat : -90 - lat, eps)
  if (Math.abs(((vtx - (asc + 180)) % 360 + 540) % 360 - 180) > 90) vtx = norm360(vtx + 180) // вертекс всегда на западной стороне
  const eastPoint = eclFromOA(armc + 90, 0, eps)
  let sys = system
  const fallback = (why: string) => {
    warnings.push(`На широте ${lat.toFixed(2)}° система «${HOUSE_SYSTEM_NAMES[system]}» не строится (${why}). Использована система Порфирия.`)
    sys = 'porphyry'
  }
  if (polar && (system === 'placidus' || system === 'koch')) fallback('часть градусов эклиптики не восходит и не заходит')
  // Алькабиций опирается только на полудугу Асцендента — за полярным кругом он вычислим, пока она определена
  if (polar && system === 'alcabitius' && Math.abs(tand(lat) * tand(decl(asc, eps))) > 1) fallback('у градуса Асцендента нет полудуги')
  const c: number[] = new Array(13).fill(0)
  c[1] = asc; c[10] = mc; c[7] = norm360(asc + 180); c[4] = norm360(mc + 180)
  const tanPhi = tand(lat)
  switch (sys) {
    case 'equal': for (let i = 1; i <= 12; i++) c[i] = norm360(asc + 30 * (i - 1)); break
    case 'wholeSign': { const s0 = Math.floor((asc + 1e-9) / 30) % 12; for (let i = 1; i <= 12; i++) c[i] = norm360(s0 * 30 + 30 * (i - 1)); break }
    case 'porphyry': {
      const q1 = norm360(asc - mc) / 3, q2 = norm360(mc + 180 - asc) / 3
      c[11] = norm360(mc + q1); c[12] = norm360(mc + 2 * q1)
      c[2] = norm360(asc + q2); c[3] = norm360(asc + 2 * q2)
      break
    }
    case 'regiomontanus': {
      c[11] = eclFromOA(armc + 30, atan2d(tanPhi * sind(30), 1), eps)
      c[12] = eclFromOA(armc + 60, atan2d(tanPhi * sind(60), 1), eps)
      c[2] = eclFromOA(armc + 120, atan2d(tanPhi * sind(60), 1), eps)
      c[3] = eclFromOA(armc + 150, atan2d(tanPhi * sind(30), 1), eps)
      break
    }
    case 'campanus': {
      // деление первого вертикала: H = 30°, 60°, 120°, 150° от меридиана
      const cusp = (H: number) => {
        const oaOff = atan2d(tand(H) * cosd(lat), 1)
        const off = H > 90 ? oaOff + 180 : oaOff
        const pole = asind(sind(lat) * sind(H))
        return eclFromOA(armc + off, pole, eps)
      }
      c[11] = cusp(30); c[12] = cusp(60); c[2] = cusp(120); c[3] = cusp(150)
      break
    }
    case 'alcabitius': {
      const dsa = 90 + asind(tanPhi * tand(decl(asc, eps))) // полудуга дневная Асцендента
      const nsa = 180 - dsa
      c[11] = eclFromRA(armc + dsa / 3, eps); c[12] = eclFromRA(armc + 2 * dsa / 3, eps)
      c[2] = eclFromRA(armc + 180 - 2 * nsa / 3, eps); c[3] = eclFromRA(armc + 180 - nsa / 3, eps)
      break
    }
    case 'koch': {
      // Кох: трисекция дневной полудуги градуса MC в косых восхождениях места рождения
      const ad3 = asind(tanPhi * tand(decl(mc, eps))) / 3
      c[11] = eclFromOA(armc + 30 - 2 * ad3, lat, eps)
      c[12] = eclFromOA(armc + 60 - ad3, lat, eps)
      c[2] = eclFromOA(armc + 120 + ad3, lat, eps)
      c[3] = eclFromOA(armc + 150 + 2 * ad3, lat, eps)
      break
    }
    case 'placidus': {
      // итерация по полудугам: куспид делит дневную/ночную полудугу своего градуса на трети
      let failed = false
      const solve = (fn: (dsa: number) => number, guess: number) => {
        let l = guess, ok = false
        for (let k = 0; k < 300; k++) {
          const x = -tanPhi * tand(decl(l, eps))
          if (Math.abs(x) > 1) break // градус не восходит — полудуги нет
          const nl = eclFromRA(fn(acosd(x)), eps)
          if (Math.abs(((nl - l + 540) % 360) - 180) < 1e-9) { l = nl; ok = true; break }
          l = nl
        }
        if (!ok) failed = true
        return l
      }
      const q1 = norm360(asc - mc) / 3, q2 = norm360(mc + 180 - asc) / 3
      c[11] = solve((dsa) => armc + dsa / 3, norm360(mc + q1))
      c[12] = solve((dsa) => armc + 2 * dsa / 3, norm360(mc + 2 * q1))
      c[2] = solve((dsa) => armc + 180 - 2 * (180 - dsa) / 3, norm360(asc + q2))
      c[3] = solve((dsa) => armc + 180 - (180 - dsa) / 3, norm360(asc + 2 * q2))
      if (failed) { // у самой границы полярного круга итерация может не сойтись
        fallback('итерация по полудугам не сходится у границы полярного круга')
        const q1p = norm360(asc - mc) / 3, q2p = norm360(mc + 180 - asc) / 3
        c[11] = norm360(mc + q1p); c[12] = norm360(mc + 2 * q1p); c[2] = norm360(asc + q2p); c[3] = norm360(asc + 2 * q2p)
      }
      break
    }
  }
  if (flipped && (sys === 'regiomontanus' || sys === 'campanus')) {
    // полярная конвенция Swiss Ephemeris: MC под горизонтом — куспид X берётся в IC, и дома идут по зодиаку в обратную сторону
    for (const i of [2, 3, 11, 12]) c[i] = norm360(c[i] + 180)
    c[10] = norm360(mc + 180); c[4] = mc
    warnings.push('За полярным кругом при MC под горизонтом дома этой системы идут по зодиаку в обратном порядке (конвенция Swiss Ephemeris).')
  }
  if (sys !== 'equal' && sys !== 'wholeSign') {
    c[5] = norm360(c[11] + 180); c[6] = norm360(c[12] + 180); c[8] = norm360(c[2] + 180); c[9] = norm360(c[3] + 180)
  }
  return { system: sys, requested: sys !== system ? system : undefined, cusps: c, asc, mc, dsc: norm360(asc + 180), ic: norm360(mc + 180), armc, vertex: vtx, eastPoint, obliquity: eps, warnings }
}

/** Номер дома (1..12) для долготы lon по куспидам; понимает и обратный порядок куспидов (полярные Региомонтан/Кампанус). */
export function houseOf(lon: number, cusps: number[]): number {
  let dir = 0
  for (let i = 1; i <= 12; i++) dir += Math.sign(((cusps[i === 12 ? 1 : i + 1] - cusps[i] + 540) % 360) - 180)
  const rev = dir < 0
  for (let i = 1; i <= 12; i++) {
    const a = cusps[i], b = cusps[i === 12 ? 1 : i + 1]
    const span = rev ? norm360(a - b) : norm360(b - a), off = rev ? norm360(a - lon) : norm360(lon - a)
    if (off < span || (span === 0 && off === 0)) return i
  }
  return 1
}
export const _h = horner
