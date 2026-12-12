/**
 * Луна по теории ELP/MPP02 (Chapront & Francou 2003), версия, подогнанная к JPL DE405.
 * Ряды: V, U в угловых секундах, r в км; фазы — полиномы по T (юлианские столетия от J2000).
 * Ряды отнесены к средней эклиптике даты и неподвижной точке отсчёта γ'2000; для равноденствия
 * даты прибавляется общая прецессия по долготе pA (5029.0966″ − 0.29965″ — поправка под DE405,
 * по документации ELP/MPP02).
 */
import elp from './data/elpmpp02.json' with { type: 'json' }
import { ARCSEC, horner, normRad, sphToRect, type Vec3 } from './math.js'
const E = elp as unknown as { W1: number[]; L: number[][][]; B: number[][][]; R: number[][][] }

function sum(s: number[][][], T: number): number {
  let total = 0, tp = 1
  for (let a = 0; a < s.length; a++) {
    const rows = s[a]; let acc = 0
    if (rows) for (let i = rows.length - 1; i >= 0; i--) {
      const r = rows[i]
      const ph = r[1] + T * (r[2] + T * (r[3] + T * (r[4] + T * r[5])))
      acc += r[0] * Math.sin(ph)
    }
    total += acc * tp; tp *= T
  }
  return total
}
/** Геоцентрические координаты Луны на средней эклиптике и равноденствии даты: [lon рад, lat рад, r км]. */
export function moonOfDate(jde: number): [number, number, number] {
  const T = (jde - 2451545) / 36525
  const V = horner(T, E.W1) + sum(E.L, T) * ARCSEC
  const U = sum(E.B, T) * ARCSEC
  const r = sum(E.R, T)
  const pA = horner(T, [0, 5029.0966 - 0.29965, 1.112, 0.000077, -0.00002353]) * ARCSEC
  return [normRad(V + pA), U, r]
}
/**
 * То же без общей прецессии: долгота от неподвижной точки γ'2000 на средней эклиптике даты. Эта система почти
 * инерциальна (вращение эклиптики ~0.5″/год против 50″/год у равноденствия), поэтому скорость Луны для
 * оскулирующих элементов дифференцируется в ней. Возвращает и pA для перехода к равноденствию даты.
 */
export function moonFixedFrame(jde: number): { lon: number; lat: number; r: number; pA: number } {
  const T = (jde - 2451545) / 36525
  const V = horner(T, E.W1) + sum(E.L, T) * ARCSEC
  return { lon: normRad(V), lat: sum(E.B, T) * ARCSEC, r: sum(E.R, T), pA: horner(T, [0, 5029.0966 - 0.29965, 1.112, 0.000077, -0.00002353]) * ARCSEC }
}
export function moonRectOfDate(jde: number): Vec3 { const [l, b, r] = moonOfDate(jde); return sphToRect(l, b, r) }
