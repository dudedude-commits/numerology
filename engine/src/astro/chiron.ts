/**
 * Хирон (2060): таблица гелиоцентрических положений из собственного численного интегрирования
 * (scripts/build-chiron.mjs: элементы JPL SBDB + возмущения Юпитера, Сатурна, Урана, Нептуна).
 * Интервал 1800–2200; между узлами (10 сут) — интерполяция Лагранжа по 8 точкам.
 */
import tab from './data/chiron.json' with { type: 'json' }
import { rectToSph } from './math.js'
import { precessEclipticFromJ2000 } from './precession.js'
const T = tab as unknown as { start: number; step: number; xyz: number[] }
const N = T.xyz.length / 3
export const CHIRON_VALID = { from: T.start + 4 * T.step, to: T.start + (N - 5) * T.step }

export function chironHelioJ2000Rect(jde: number): [number, number, number] {
  const x = (jde - T.start) / T.step
  let i0 = Math.floor(x) - 3
  i0 = Math.max(0, Math.min(N - 8, i0))
  const out: [number, number, number] = [0, 0, 0]
  for (let i = i0; i < i0 + 8; i++) {
    let w = 1
    for (let j = i0; j < i0 + 8; j++) if (j !== i) w *= (x - j) / (i - j)
    out[0] += w * T.xyz[3 * i]; out[1] += w * T.xyz[3 * i + 1]; out[2] += w * T.xyz[3 * i + 2]
  }
  return out
}
/** Гелиоцентрические сферические координаты на эклиптике даты: [lon рад, lat рад, r а.е.]. */
export function chironHelioOfDate(jde: number): [number, number, number] {
  const [l, b, r] = rectToSph(chironHelioJ2000Rect(jde))
  const [lp, bp] = precessEclipticFromJ2000(l, b, jde)
  return [lp, bp, r]
}
