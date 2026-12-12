import 'server-only'
import { buildFullReport, calculateNatalChart, formatDeg, ASPECTS, BODY_NAMES, SIGN_NAMES, MOON_PHASE_NAMES, type FullReportInput, type NatalChart } from '@numerology/engine'
import type { Sky } from './sky'
import { getDict, type Lang } from '@/i18n'

export type FullReport = ReturnType<typeof buildFullReport>
export { buildFullReport }

const SKIP = new Set(['meanNode', 'trueLilith'])

/** Положение «21°26′ Близнецы» на нужном языке */
export const deg = (lon: number, lang: Lang) => formatDeg(lon, SIGN_NAMES[lang])

export function toSky(ch: NatalChart, lang: Lang = 'ru', label?: string): Sky {
  const names = BODY_NAMES[lang] as Record<string, string>
  const points = ch.points.filter((p) => !SKIP.has(p.id)).map((p) => ({
    id: p.id, name: names[p.id] ?? p.name, lon: p.lon, sign: p.sign, signRu: SIGN_NAMES[lang][p.sign], deg: deg(p.lon, lang), house: p.house, retro: !!p.retrograde && !p.id.includes('Node'),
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
    moonPhase: MOON_PHASE_NAMES[lang][ch.moonPhase.phase] ?? ch.moonPhase.name,
    label,
  }
}

/** Небо этой минуты над Алматы — живые данные для первого экрана. */
export function skyNow(lang: Lang = 'ru'): Sky {
  const d = new Date()
  const ch = calculateNatalChart({
    year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(),
    hour: d.getUTCHours(), minute: d.getUTCMinutes(), utcOffsetHours: 0,
    lat: 43.2389, lon: 76.8897, placeName: 'Алматы',
  })
  return toSky(ch, lang, getDict(lang).home.skyNowLabel)
}

export function report(input: FullReportInput, lang: Lang = 'ru') {
  return buildFullReport({ ...input, locale: lang })
}
