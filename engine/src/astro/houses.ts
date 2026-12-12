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
/** Истинное звёздное время Гринвича (с уравнением равноденствий). */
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
  const armc = norm360(gast(jdUT) + lon)
  const warnings: string[] = []
  const mc = eclFromRA(armc, eps)
  let asc = eclFromOA(armc + 90, lat, eps)
  // Асцендент всегда в восточной половине относительно MC (для высоких широт формула может дать противоположную точку)
  if (Math.abs(lat) > 90 - eps && norm360(asc - mc) > 180) asc = norm360(asc + 180)
  // Вертекс: западная точка пересечения эклиптики с первым вертикалом (Асцендент для кошироты)
  let vtx = eclFromOA(armc - 90, lat >= 0 ? 90 - lat : -90 - lat, eps)
  if (Math.abs(((vtx - (asc + 180)) % 360 + 540) % 360 - 180) > 90) vtx = norm360(vtx + 180) // вертекс всегда на западной стороне
  const eastPoint = eclFromOA(armc + 90, 0, eps)
  let sys = system
  const polar = Math.abs(lat) > 90 - eps
  if (polar && (system === 'placidus' || system === 'koch' || system === 'alcabitius')) {
    warnings.push(`На широте ${lat.toFixed(2)}° система «${HOUSE_SYSTEM_NAMES[system]}» не строится (часть градусов эклиптики не восходит и не заходит). Использована система Порфирия.`)
    sys = 'porphyry'
  }
  const c: number[] = new Array(13).fill(0)
  c[1] = asc; c[10] = mc; c[7] = norm360(asc + 180); c[4] = norm360(mc + 180)
  const tanPhi = tand(lat)
  switch (sys) {
    case 'equal': for (let i = 1; i <= 12; i++) c[i] = norm360(asc + 30 * (i - 1)); break
    case 'wholeSign': for (let i = 1; i <= 12; i++) c[i] = norm360(Math.floor(asc / 30) * 30 + 30 * (i - 1)); break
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
      const solve = (fn: (dsa: number) => number, guess: number) => {
        let l = guess
        for (let k = 0; k < 60; k++) {
          const d = decl(l, eps)
          const x = -tanPhi * tand(d)
          const dsa = acosd(x) // дневная полудуга
          const ra = fn(dsa)
          const nl = eclFromRA(ra, eps)
          if (Math.abs(((nl - l + 540) % 360) - 180) < 1e-9) { l = nl; break }
          l = nl
        }
        return l
      }
      const q1 = norm360(asc - mc) / 3, q2 = norm360(mc + 180 - asc) / 3
      c[11] = solve((dsa) => armc + dsa / 3, norm360(mc + q1))
      c[12] = solve((dsa) => armc + 2 * dsa / 3, norm360(mc + 2 * q1))
      c[2] = solve((dsa) => armc + 180 - 2 * (180 - dsa) / 3, norm360(asc + q2))
      c[3] = solve((dsa) => armc + 180 - (180 - dsa) / 3, norm360(asc + 2 * q2))
      break
    }
  }
  if (sys !== 'equal' && sys !== 'wholeSign') {
    c[5] = norm360(c[11] + 180); c[6] = norm360(c[12] + 180); c[8] = norm360(c[2] + 180); c[9] = norm360(c[3] + 180)
  }
  return { system: sys, requested: sys !== system ? system : undefined, cusps: c, asc, mc, dsc: norm360(asc + 180), ic: norm360(mc + 180), armc, vertex: vtx, eastPoint, obliquity: eps, warnings }
}

/** Номер дома (1..12) для долготы lon по куспидам. */
export function houseOf(lon: number, cusps: number[]): number {
  for (let i = 1; i <= 12; i++) {
    const a = cusps[i], b = cusps[i === 12 ? 1 : i + 1]
    const span = norm360(b - a), off = norm360(lon - a)
    if (off < span) return i
  }
  return 1
}
export const _h = horner
