/**
 * Плутон: ряд Меёса (Astronomical Algorithms, 2-е изд., гл. 37; на основе DE200, 43 члена).
 * Точность ~1″ в интервале 1885–2099. Вне интервала — грубая экстраполяция с предупреждением.
 * Результат: гелиоцентрические эклиптические координаты J2000 (FK5) → прецессия на дату.
 */
import tab from './data/pluto-meeus37.json' with { type: 'json' }
import { DEG } from './math.js'
import { precessEclipticFromJ2000 } from './precession.js'
const rows = tab as number[][]
/** Интервал ряда [from, to): 1885-01-01 0h TT — 2100-01-01 0h TT (полуоткрытый) */
export const PLUTO_VALID = { from: 2409542.5 /* 1885-01-01 */, to: 2488069.5 /* 2100-01-01 */ }

export function plutoHelioJ2000(jde: number): [number, number, number] {
  const T = (jde - 2451545) / 36525
  const J = 34.35 + 3034.9057 * T, S = 50.08 + 1222.1138 * T, P = 238.96 + 144.96 * T
  let l = 0, b = 0, r = 0
  for (const [i, j, k, lA, lB, bA, bB, rA, rB] of rows) {
    const a = (i * J + j * S + k * P) * DEG
    const sa = Math.sin(a), ca = Math.cos(a)
    l += lA * sa + lB * ca; b += bA * sa + bB * ca; r += rA * sa + rB * ca
  }
  return [(l + 238.958116 + 144.96 * T) * DEG, (b - 3.908239) * DEG, r + 40.7241346]
}
export function plutoHelioOfDate(jde: number): [number, number, number] {
  const [l, b, r] = plutoHelioJ2000(jde)
  const [lp, bp] = precessEclipticFromJ2000(l, b, jde)
  return [lp, bp, r]
}
