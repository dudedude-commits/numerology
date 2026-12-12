/** Тексты прогноза на период: события, дни, темы. Расчёт — period.ts; фразы — texts/forecast.json. */
import { textsFor } from '../texts.js'
import { BODY_SHORT, ANGLE_NAMES, ASPECT_NAMES, SIGN_NAMES, SIGN_IN, type Locale } from '../i18n.js'
import { ASPECTS } from '../astro/aspects.js'
import { BODY_GLYPH } from '../astro/zodiac.js'
import { FORECAST_TOPICS, type PeriodForecast, type ForecastEvent, type ForecastTopic } from './period.js'

export interface ForecastEventText { date: string; label: string; text: string; nature: ForecastEvent['nature']; background?: boolean }
export interface ForecastDayText { date: string; weekday: number; personalDay: number; moonSign: string; text: string; tone: 'good' | 'hard' | 'even'; events: ForecastEventText[] }
export interface ForecastTopicText { topic: ForecastTopic; title: string; tone: string; toneKey: string; text: string; best: string[]; careful: string[]; events: ForecastEventText[] }
export interface ForecastText {
  months: { year: number; month: number; value: number; text: string }[]
  /** Главные события периода по весу (до 6) */
  highlights: ForecastEventText[]
  days: ForecastDayText[]
  topics: ForecastTopicText[]
  source: string
  disclaimer: string
}

const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '')
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function interpretForecast(f: PeriodForecast, o: { locale?: Locale; focus?: ForecastTopic } = {}): ForecastText {
  const loc = o.locale ?? 'ru', X = textsFor(loc).forecast
  const name = (id: string) => (id === 'asc' ? ANGLE_NAMES[loc].asc : id === 'mc' ? ANGLE_NAMES[loc].mcShort : (BODY_SHORT[loc] as Record<string, string>)[id] ?? id)
  const glyph = (id: string) => (BODY_GLYPH as Record<string, string>)[id] ?? (id === 'asc' ? 'ASC' : id === 'mc' ? 'MC' : '')
  const evText = (e: ForecastEvent): ForecastEventText => {
    let label = '', text = ''
    if (e.kind === 'transit') {
      label = `${glyph(e.body)} ${name(e.body)} ${ASPECTS[e.aspect!].glyph} ${name(e.target)}`
      const own = X.transits?.[`${e.body}-${e.aspect}-${e.target}`] ?? X.transits?.[`${e.body}-${e.nature}-${e.target}`]
      text = own ?? `${X.bodyGives[e.body][e.nature]} ${fill(X.focus, { area: X.pointArea[e.target] ?? name(e.target) })}`
      if (e.background) text = fill(X.background, { body: name(e.body), aspect: ASPECT_NAMES[loc][e.aspect!], point: name(e.target), text })
    } else if (e.kind === 'lunation') {
      label = `☽ ${e.target === 'new' ? '●' : '○'}`
      const sign = SIGN_IN[loc][e.sign!]
      text = e.house ? fill(X.lunation[e.target], { area: X.houseArea[String(e.house)], sign }) : fill(X.lunationNoHouse[e.target], { sign })
    } else if (e.kind === 'station') {
      label = `${glyph(e.body)} ${name(e.body)} ${e.target === 'retro' ? '℞' : '→'}`
      text = fill(X.station[e.target], { body: name(e.body), sign: SIGN_IN[loc][e.sign!] })
    } else {
      label = `${glyph(e.body)} ${name(e.body)} → ${e.house}`
      text = fill(X.ingress, { body: name(e.body), area: X.houseArea[String(e.house)] })
    }
    return { date: e.date, label, text: cap(text), nature: e.nature, background: e.background }
  }
  const all = f.events.map(evText)
  const highlights = f.events.map((e, i) => [e, i] as const).filter(([e]) => e.kind !== 'ingress' || e.body === 'jupiter' || e.body === 'saturn')
    .sort((a, b) => b[0].weight - a[0].weight).slice(0, 6).sort((a, b) => a[0].jdUT - b[0].jdUT).map(([, i]) => all[i])
  const days: ForecastDayText[] = f.dayList.map((d) => ({
    date: d.date, weekday: d.weekday, personalDay: d.personalDay, moonSign: SIGN_NAMES[loc][d.moonSign],
    text: [X.personalDay[String(d.personalDay)], d.moonHouse ? X.moonHouse[String(d.moonHouse)] : ''].filter(Boolean).join(' '),
    tone: d.total > 0.35 ? 'good' : d.total < -0.35 ? 'hard' : 'even',
    events: d.events.map((i) => all[i]),
  }))
  const order = o.focus ? [o.focus, ...FORECAST_TOPICS.filter((t) => t !== o.focus)] : FORECAST_TOPICS
  const topics: ForecastTopicText[] = order.map((t) => {
    const T = f.topics[t], TT = X.topics[t]
    return { topic: t, title: TT.title, tone: X.tone[T.tone], toneKey: T.tone, text: TT[T.tone], best: T.best, careful: T.careful, events: T.events.slice(0, 4).sort((a, b) => f.events[a].jdUT - f.events[b].jdUT).map((i) => all[i]) }
  })
  return {
    months: f.personalMonths.map((m) => ({ ...m, text: X.personalMonth[String(m.value)] ?? '' })),
    highlights, days, topics, source: X.source, disclaimer: X.disclaimer,
  }
}
