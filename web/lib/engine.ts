import 'server-only'
import { buildFullReport, calculateNatalChart, ASPECTS, type FullReportInput, type NatalChart } from '@numerology/engine'
import type { Sky } from './sky'

export type FullReport = ReturnType<typeof buildFullReport>
export { buildFullReport }

const SKIP = new Set(['meanNode', 'trueLilith'])

export function toSky(ch: NatalChart, label?: string): Sky {
  const points = ch.points.filter((p) => !SKIP.has(p.id)).map((p) => ({
    id: p.id, name: p.name, lon: p.lon, sign: p.sign, signRu: p.signRu, deg: p.formatted, house: p.house, retro: !!p.retrograde && !p.id.includes('Node'),
  }))
  const ids = new Set<string>(points.map((p) => p.id))
  return {
    points,
    cusps: ch.houses ? ch.houses.cusps.slice(1, 13) : null,
    asc: ch.houses ? ch.houses.asc : null,
    mc: ch.houses ? ch.houses.mc : null,
    aspects: ch.aspects
      .filter((a) => ASPECTS[a.kind].major && ids.has(a.a) && ids.has(a.b))
      .map((a) => ({ a: a.a, b: a.b, kind: a.kind, nature: ASPECTS[a.kind].nature, orb: a.orb })),
    moonPhase: ch.moonPhase.name,
    label,
  }
}

/** Небо этой минуты над Алматы — живые данные для первого экрана. */
export function skyNow(): Sky {
  const d = new Date()
  const ch = calculateNatalChart({
    year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(),
    hour: d.getUTCHours(), minute: d.getUTCMinutes(), utcOffsetHours: 0,
    lat: 43.2389, lon: 76.8897, placeName: 'Алматы',
  })
  return toSky(ch, 'небо этой минуты над Алматы')
}

export function report(input: FullReportInput) {
  return buildFullReport(input)
}
