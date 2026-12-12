/**
 * Вычисление рядов VSOP87D (Bretagnon & Francou 1988, Bureau des Longitudes / IMCCE):
 * гелиоцентрические L, B (рад), R (а.е.) относительно средней эклиптики и равноденствия даты.
 */
import mercury from './data/vsop87d-mercury.json' with { type: 'json' }
import venus from './data/vsop87d-venus.json' with { type: 'json' }
import earth from './data/vsop87d-earth.json' with { type: 'json' }
import mars from './data/vsop87d-mars.json' with { type: 'json' }
import jupiter from './data/vsop87d-jupiter.json' with { type: 'json' }
import saturn from './data/vsop87d-saturn.json' with { type: 'json' }
import uranus from './data/vsop87d-uranus.json' with { type: 'json' }
import neptune from './data/vsop87d-neptune.json' with { type: 'json' }
import { normRad } from './math.js'

type Series = number[][][]
interface VsopData { L: Series; B: Series; R: Series }
export type VsopBody = 'mercury' | 'venus' | 'earth' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune'
const DATA: Record<VsopBody, VsopData> = { mercury, venus, earth, mars, jupiter, saturn, uranus, neptune } as unknown as Record<VsopBody, VsopData>

function evalSeries(s: Series, tau: number): number {
  let total = 0, tp = 1
  for (let a = 0; a < s.length; a++) {
    const rows = s[a]; let sum = 0
    if (rows) for (let i = rows.length - 1; i >= 0; i--) { const r = rows[i]; sum += r[0] * Math.cos(r[1] + r[2] * tau) }
    total += sum * tp; tp *= tau
  }
  return total
}
/** jde — TT. Возвращает [L, B, R]. */
export function vsop87d(body: VsopBody, jde: number): [number, number, number] {
  const tau = (jde - 2451545.0) / 365250
  const d = DATA[body]
  return [normRad(evalSeries(d.L, tau)), evalSeries(d.B, tau), evalSeries(d.R, tau)]
}
