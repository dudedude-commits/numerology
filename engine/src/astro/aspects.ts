/** Аспекты между точками карты. */
import { norm180 } from './math.js'
export type AspectKind = 'conjunction' | 'sextile' | 'square' | 'trine' | 'opposition' | 'semisextile' | 'semisquare' | 'sesquiquadrate' | 'quincunx' | 'quintile' | 'biquintile'
export const ASPECTS: Record<AspectKind, { angle: number; ru: string; glyph: string; major: boolean; nature: 'neutral' | 'harmonious' | 'tense' }> = {
  conjunction: { angle: 0, ru: 'соединение', glyph: '☌', major: true, nature: 'neutral' },
  sextile: { angle: 60, ru: 'секстиль', glyph: '⚹', major: true, nature: 'harmonious' },
  square: { angle: 90, ru: 'квадрат', glyph: '□', major: true, nature: 'tense' },
  trine: { angle: 120, ru: 'трин', glyph: '△', major: true, nature: 'harmonious' },
  opposition: { angle: 180, ru: 'оппозиция', glyph: '☍', major: true, nature: 'tense' },
  semisextile: { angle: 30, ru: 'полусекстиль', glyph: '⚺', major: false, nature: 'neutral' },
  semisquare: { angle: 45, ru: 'полуквадрат', glyph: '∠', major: false, nature: 'tense' },
  sesquiquadrate: { angle: 135, ru: 'полутораквадрат', glyph: '⚼', major: false, nature: 'tense' },
  quincunx: { angle: 150, ru: 'квинконс', glyph: '⚻', major: false, nature: 'tense' },
  quintile: { angle: 72, ru: 'квинтиль', glyph: 'Q', major: false, nature: 'harmonious' },
  biquintile: { angle: 144, ru: 'биквинтиль', glyph: 'bQ', major: false, nature: 'harmonious' },
}
export interface AspectPoint { id: string; lon: number; speed?: number }
export interface Aspect { a: string; b: string; kind: AspectKind; angle: number; orb: number; exactness: number; applying: boolean | null }
export interface AspectOptions { kinds?: AspectKind[]; orbs?: Partial<Record<AspectKind, number>>; luminaryBonus?: number }
export const DEFAULT_ORBS: Record<AspectKind, number> = { conjunction: 8, opposition: 8, trine: 7, square: 7, sextile: 5, semisextile: 2, semisquare: 2, sesquiquadrate: 2, quincunx: 3, quintile: 1.5, biquintile: 1.5 }

export function findAspects(points: AspectPoint[], opts: AspectOptions = {}): Aspect[] {
  const kinds = opts.kinds ?? ['conjunction', 'sextile', 'square', 'trine', 'opposition']
  const orbs = { ...DEFAULT_ORBS, ...(opts.orbs ?? {}) }
  const bonus = opts.luminaryBonus ?? 2
  const out: Aspect[] = []
  for (let i = 0; i < points.length; i++) for (let j = i + 1; j < points.length; j++) {
    const p = points[i], q = points[j]
    const sep = Math.abs(norm180(q.lon - p.lon))
    for (const k of kinds) {
      const lum = ['sun', 'moon'].includes(p.id) || ['sun', 'moon'].includes(q.id) ? bonus : 0
      const maxOrb = orbs[k] + (ASPECTS[k].major ? lum : 0)
      const orb = Math.abs(sep - ASPECTS[k].angle)
      if (orb <= maxOrb) {
        let applying: boolean | null = null
        if (p.speed !== undefined && q.speed !== undefined) {
          // знак производной орбиса: d|sep − угол|/dt = sign(sep − угол) · sign(d) · (vq − vp)
          const dd = norm180(q.lon - p.lon)
          const dSep = Math.sign(dd || 1) * (q.speed - p.speed)
          const dOrb = Math.sign(sep - ASPECTS[k].angle) * dSep
          applying = orb === 0 ? false : dOrb < 0
        }
        out.push({ a: p.id, b: q.id, kind: k, angle: ASPECTS[k].angle, orb, exactness: 1 - orb / maxOrb, applying })
      }
    }
  }
  return out.sort((x, y) => x.orb - y.orb)
}
