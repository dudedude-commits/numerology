/**
 * Нутация: сокращённый ряд IAU 1980 в версии Меёса (63 члена из 106 полного ряда ERFA nut80; разница < 0.01″),
 * наклон эклиптики — полином Ласкара (1986). Meeus, гл. 22.
 */
import tab from './data/nutation-iau1980.json' with { type: 'json' }
import { DEG, ARCSEC, horner } from './math.js'
const rows = tab as number[][]

/** Возвращает [Δψ, Δε] в градусах. jde — юлианский эфемеридный день (TT). */
export function nutation(jde: number): [number, number] {
  const T = (jde - 2451545) / 36525
  const D = horner(T, [297.85036, 445267.11148, -0.0019142, 1 / 189474]) * DEG
  const M = horner(T, [357.52772, 35999.05034, -0.0001603, -1 / 300000]) * DEG
  const N = horner(T, [134.96298, 477198.867398, 0.0086972, 1 / 56250]) * DEG
  const F = horner(T, [93.27191, 483202.017538, -0.0036825, 1 / 327270]) * DEG
  const O = horner(T, [125.04452, -1934.136261, 0.0020708, 1 / 450000]) * DEG
  let dpsi = 0, deps = 0
  for (let i = rows.length - 1; i >= 0; i--) {
    const [d, m, n, f, o, s0, s1, c0, c1] = rows[i]
    const a = d * D + m * M + n * N + f * F + o * O
    dpsi += Math.sin(a) * (s0 + s1 * T)
    deps += Math.cos(a) * (c0 + c1 * T)
  }
  return [dpsi * 1e-4 / 3600, deps * 1e-4 / 3600]
}
/** Средний наклон эклиптики, градусы (Laskar, Meeus 22.3; точен в ±10000 лет). */
export function meanObliquity(jde: number): number {
  const U = (jde - 2451545) / 3652500
  const s = horner(U, [0, -4680.93, -1.55, 1999.25, -51.38, -249.67, -39.05, 7.12, 27.87, 5.79, 2.45])
  return 23 + 26 / 60 + 21.448 / 3600 + s / 3600
}
export function trueObliquity(jde: number): number { return meanObliquity(jde) + nutation(jde)[1] }
export const _unused = ARCSEC
