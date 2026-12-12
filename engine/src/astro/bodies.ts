/**
 * Видимые геоцентрические положения светил: эклиптика и истинное равноденствие даты
 * (учтены время прохождения света, годичная аберрация, нутация) — так же, как в астрологических
 * программах (Astro.com и др.).
 */
import { vsop87d, type VsopBody } from './vsop87.js'
import { moonOfDate, moonFixedFrame } from './moon.js'
import { plutoHelioOfDate, PLUTO_VALID } from './pluto.js'
import { chironHelioOfDate, CHIRON_VALID } from './chiron.js'
import { nutation } from './nutation.js'
import { ARCSEC, C_AU_PER_DAY, AU_KM, DEG, RAD, horner, norm360, sphToRect, rectToSph, sub, add, scale, dot, len, cross, type Vec3 } from './math.js'

export type BodyId = 'sun' | 'moon' | 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune' | 'pluto' | 'chiron'
  | 'meanNode' | 'trueNode' | 'meanLilith' | 'trueLilith'
export const PLANETS: BodyId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto']
export const MINOR: BodyId[] = ['chiron']
export const POINTS: BodyId[] = ['meanNode', 'trueNode', 'meanLilith', 'trueLilith']

export interface BodyPosition {
  id: BodyId
  /** Эклиптическая долгота, градусы 0..360 */
  lon: number
  /** Эклиптическая широта, градусы */
  lat: number
  /** Расстояние: а.е. (для Луны тоже в а.е.; для узлов/Лилит — 0) */
  dist: number
  /** Скорость по долготе, градусы/сутки */
  speed: number
  retrograde: boolean
  warnings?: string[]
}

/** Поправка перехода VSOP87 (динамическая система) → FK5, Meeus 32.3. lon, lat в рад. */
function fk5(L: number, B: number, jde: number): [number, number] {
  const T = (jde - 2451545) / 36525
  const lp = L - (1.397 * T + 0.00031 * T * T) * DEG
  const dL = (-0.09033 + 0.03916 * (Math.cos(lp) + Math.sin(lp)) * Math.tan(B)) * ARCSEC
  const dB = 0.03916 * (Math.cos(lp) - Math.sin(lp)) * ARCSEC
  return [L + dL, B + dB]
}
function helio(body: VsopBody | 'pluto' | 'chiron', jde: number): Vec3 {
  if (body === 'pluto') { const [l, b, r] = plutoHelioOfDate(jde); return sphToRect(l, b, r) }
  if (body === 'chiron') { const [l, b, r] = chironHelioOfDate(jde); return sphToRect(l, b, r) }
  const [L, B, R] = vsop87d(body, jde)
  const [l, b] = fk5(L, B, jde)
  return sphToRect(l, b, R)
}
const PREC_RATE = 5028.796195 / 36525 * ARCSEC // общая прецессия по долготе, рад/сут
const rotZ = (v: Vec3, a: number): Vec3 => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a), v[2]]
function earthVel(jde: number): Vec3 {
  const h = 0.005
  return scale(sub(helio('earth', jde + h), helio('earth', jde - h)), 1 / (2 * h))
}
/** Видимый геоцентрический вектор (эклиптика даты, без нутации), а.е. */
function apparentVector(body: BodyId, jde: number): Vec3 {
  if (body === 'moon') {
    // геоцентрическое время света ~1.3 с; годичная аберрация для Луны компенсируется (общее движение с Землёй)
    let [l, b, r] = moonOfDate(jde)
    const tau = r / 299792.458 / 86400
    ;[l, b, r] = moonOfDate(jde - tau)
    return sphToRect(l, b, r / AU_KM)
  }
  const E = helio('earth', jde)
  let g: Vec3
  if (body === 'sun') g = scale(E, -1)
  else {
    const b = body as VsopBody | 'pluto' | 'chiron'
    let tau = 0
    g = sub(helio(b, jde), E)
    // положение планеты в момент излучения дано в эклиптике даты jde − τ: доворачиваем на прецессию за τ
    // (вокруг полюса эклиптики, 50.29″/год; для Плутона это до 0.04″), чтобы вычитать векторы в одной системе
    for (let i = 0; i < 3; i++) { tau = len(g) / C_AU_PER_DAY; g = sub(rotZ(helio(b, jde - tau), PREC_RATE * tau), E) }
  }
  // годичная аберрация (релятивистски первого порядка): u' = u + v/c − (u·v/c) u
  const v = scale(earthVel(jde), 1 / C_AU_PER_DAY)
  const d = len(g); const u = scale(g, 1 / d)
  const up = add(u, sub(v, scale(u, dot(u, v))))
  return scale(up, d / len(up))
}

const T_ = (jde: number) => (jde - 2451545) / 36525
/** Средний восходящий узел Луны (Meeus 47.7), градусы, без нутации. */
export function meanNodeLon(jde: number): number {
  const T = T_(jde); return norm360(horner(T, [125.0445479, -1934.1362891, 0.0020754, 1 / 467441, -1 / 60616000]))
}
/** Средний апогей Луны (Лилит) = средний перигей + 180° (Meeus 47, ELP-2000/82), градусы, по орбите. */
export function meanLilithLon(jde: number): number {
  const T = T_(jde); return norm360(horner(T, [83.3532465, 4069.0137287, -0.01032, -1 / 80053, 1 / 18999000]) + 180)
}
/**
 * Оскулирующие элементы орбиты Луны: истинный узел и истинный (оскулирующий) апогей.
 * Положение и скорость берутся в одной почти инерциальной системе (ELP без общей прецессии, от γ'2000),
 * скорость — пятиточечной разностью 4-го порядка; к итоговым долготам прибавляется прецессия pA.
 * (Раньше скорость дифференцировалась в прецессирующей системе с разностью 2-го порядка — ошибка апогея до ~25″.)
 */
function osculating(jde: number): { node: number; apogee: number; apoLat: number } {
  const h = 0.01
  const r0 = (t: number) => { const m = moonFixedFrame(t); return sphToRect(m.lon, m.lat, m.r) }
  const r = r0(jde)
  const v = scale(add(sub(r0(jde - 2 * h), r0(jde + 2 * h)), scale(sub(r0(jde + h), r0(jde - h)), 8)), 1 / (12 * h)) // км/сут
  const pA = moonFixedFrame(jde).pA * RAD
  const hv = cross(r, v)
  const node = norm360(Math.atan2(hv[0], -hv[1]) * RAD + pA)
  const mu = (398600.4418 + 4902.800066) * 86400 * 86400 // км³/сут²
  const evec = sub(scale(cross(v, hv), 1 / mu), scale(r, 1 / len(r)))
  const [el, eb] = rectToSph(evec) // направление перигея
  return { node, apogee: norm360(el * RAD + 180 + pA), apoLat: -eb * RAD }
}

function rawLon(body: BodyId, jde: number): { lon: number; lat: number; dist: number } {
  const dpsi = nutation(jde)[0]
  switch (body) {
    case 'meanNode': return { lon: norm360(meanNodeLon(jde) + dpsi), lat: 0, dist: 0 }
    case 'meanLilith': {
      // средний апогей лежит на средней орбите (наклон 5.145°) — проецируем на эклиптику
      const om = meanNodeLon(jde), inc = 5.1453964 * DEG
      const u = (meanLilithLon(jde) - om) * DEG
      const lon = om + Math.atan2(Math.sin(u) * Math.cos(inc), Math.cos(u)) * RAD
      return { lon: norm360(lon + dpsi), lat: Math.asin(Math.sin(u) * Math.sin(inc)) * RAD, dist: 0 }
    }
    case 'trueNode': return { lon: norm360(osculating(jde).node + dpsi), lat: 0, dist: 0 }
    case 'trueLilith': { const o = osculating(jde); return { lon: norm360(o.apogee + dpsi), lat: o.apoLat, dist: 0 } }
    default: {
      const g = apparentVector(body, jde)
      const [l, b, r] = rectToSph(g)
      return { lon: norm360(l * RAD + dpsi), lat: b * RAD, dist: r }
    }
  }
}

/** Видимое положение светила/точки на момент jde (TT). */
export function bodyPosition(body: BodyId, jde: number): BodyPosition {
  const p = rawLon(body, jde)
  const h = body === 'moon' || body === 'trueNode' || body === 'trueLilith' ? 0.02 : 0.1
  let d = rawLon(body, jde + h).lon - rawLon(body, jde - h).lon
  if (d > 180) d -= 360; if (d < -180) d += 360
  const speed = d / (2 * h)
  const res: BodyPosition = { id: body, lon: p.lon, lat: p.lat, dist: p.dist, speed, retrograde: speed < 0 }
  if (body === 'pluto' && (jde < PLUTO_VALID.from || jde >= PLUTO_VALID.to))
    res.warnings = ['Плутон: дата вне интервала 1885–2099, точность снижена']
  if (body === 'chiron' && (jde < CHIRON_VALID.from || jde > CHIRON_VALID.to))
    res.warnings = ['Хирон: дата вне интервала 1800–2200, положение не определено точно']
  return res
}
/** Быстрая видимая долгота без скорости (для поиска моментов). */
export function apparentLongitude(body: BodyId, jde: number): number { return rawLon(body, jde).lon }
