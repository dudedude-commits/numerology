/**
 * Прогноз на период (неделя, месяц): транзиты к натальной карте, Луна по домам, новолуния и полнолуния,
 * развороты Меркурия, Венеры и Марса, личные дни и месяцы нумерологии. Итог — оценки по темам
 * (любовь, работа, деньги, дом, здоровье, поездки, путь) с лучшими и «осторожными» днями.
 *
 * Правила, а не гадание: тема → дома и планеты, которые традиция с ней связывает (как в ответе на вопрос),
 * событие относится к теме, если касается её планет, управителя её дома или проходит через её дома.
 * Даты — по календарю места, где человек читает прогноз (смещение от UTC, по умолчанию Алматы, +5).
 */
import { bodyPosition, apparentLongitude, type BodyId } from '../astro/bodies.js'
import type { NatalChart } from '../astro/chart.js'
import { deltaT, julianDay, calendarFromJD } from '../astro/time.js'
import { houseOf } from '../astro/houses.js'
import { norm180, norm360 } from '../astro/math.js'
import { ASPECTS, type AspectKind } from '../astro/aspects.js'
import { DOMICILE, signOf, type Sign } from '../astro/zodiac.js'
import { personalYear, personalMonth, personalDay } from '../numerology/pythagorean.js'

export type ForecastTopic = 'love' | 'work' | 'money' | 'home' | 'health' | 'travel' | 'purpose'
export const FORECAST_TOPICS: ForecastTopic[] = ['love', 'work', 'money', 'home', 'health', 'travel', 'purpose']
/** Темы → дома и планеты-показатели (совпадает с логикой ответа на вопрос на сайте). */
export const TOPIC_RULES: Record<ForecastTopic, { houses: number[]; planets: string[]; days: number[] }> = {
  love: { houses: [7, 5], planets: ['venus', 'moon'], days: [2, 6, 3] },
  work: { houses: [10, 6], planets: ['sun', 'saturn', 'mars'], days: [1, 8, 4, 22] },
  money: { houses: [2, 8], planets: ['jupiter', 'venus'], days: [8, 4, 6] },
  home: { houses: [4], planets: ['moon'], days: [4, 6, 2] },
  health: { houses: [6, 1], planets: ['sun', 'mars'], days: [6, 4, 9] },
  travel: { houses: [9, 3], planets: ['jupiter', 'mercury'], days: [5, 3, 9] },
  purpose: { houses: [1, 10], planets: ['sun', 'trueNode'], days: [1, 7, 9, 11, 22] },
}
/** Естественные показатели тем у транзитной планеты (Венера — любовь и деньги и т. д.). */
const NATURAL: Partial<Record<BodyId, ForecastTopic[]>> = {
  venus: ['love', 'money'], jupiter: ['money', 'travel'], mars: ['work', 'health'], saturn: ['work'], mercury: ['travel', 'work'], sun: ['purpose'], moon: ['home'],
}

export type Nature = 'harmonious' | 'tense' | 'neutral'
export interface ForecastEvent {
  kind: 'transit' | 'ingress' | 'station' | 'lunation'
  /** Дата по местному календарю YYYY-MM-DD */
  date: string
  jdUT: number
  body: BodyId
  /** transit: натальная точка; ingress: номер натального дома; lunation: 'new' | 'full'; station: 'retro' | 'direct' */
  target: string
  aspect?: AspectKind
  /** Натальный дом, через который идёт событие (для новолуния, полнолуния, входа в дом и разворота) */
  house?: number
  sign?: Sign
  nature: Nature
  /** Медленная планета держится в орбисе весь период (фон), а не проходит точный аспект */
  background?: boolean
  weight: number
  topics: ForecastTopic[]
}
export interface ForecastDay {
  date: string
  weekday: number
  personalDay: number
  personalMonth: number
  moonSign: Sign
  /** Натальный дом, по которому идёт Луна (если известно время рождения) */
  moonHouse: number | null
  /** Оценка дня по темам: > 0 — легче, < 0 — напряжённее */
  score: Record<ForecastTopic, number>
  /** Общая оценка дня */
  total: number
  events: number[]
}
export interface TopicForecast {
  topic: ForecastTopic
  /** Сумма оценок за период */
  score: number
  tone: 'favorable' | 'mixed' | 'demanding' | 'quiet'
  best: string[]
  careful: string[]
  /** Индексы событий периода, относящихся к теме, по убыванию веса */
  events: number[]
}
export interface PeriodForecast {
  from: string; to: string; days: number
  utcOffsetHours: number
  personalYear: { year: number; value: number }[]
  personalMonths: { year: number; month: number; value: number }[]
  dayList: ForecastDay[]
  events: ForecastEvent[]
  topics: Record<ForecastTopic, TopicForecast>
  /** Время рождения неизвестно: дома не учитываются, темы — только по планетам */
  noHouses: boolean
}
export interface PeriodOptions {
  /** Первый день периода по местному календарю */
  from: { year: number; month: number; day: number }
  days: number
  /** Дата рождения по григорианскому календарю (для личных чисел) */
  birthDate: { year: number; month: number; day: number }
  /** Смещение местного времени читателя от UTC, часы (по умолчанию +5, Казахстан) */
  utcOffsetHours?: number
  cycleMasters?: number[]
}

const ut2tt = (jd: number) => jd + deltaT(jd) / 86400
const lonAt = (b: BodyId, jdUT: number) => apparentLongitude(b, ut2tt(jdUT))
const FAST: BodyId[] = ['sun', 'mercury', 'venus', 'mars']
const SLOW: BodyId[] = ['jupiter', 'saturn', 'uranus', 'neptune', 'pluto']
const TARGETS = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'trueNode', 'asc', 'mc']
const MAJOR: AspectKind[] = ['conjunction', 'sextile', 'square', 'trine', 'opposition']
const BODY_W: Partial<Record<BodyId, number>> = { sun: 1.2, mercury: 0.8, venus: 1, mars: 1.3, jupiter: 2, saturn: 2.2, uranus: 2, neptune: 1.8, pluto: 2 }
const TARGET_W: Record<string, number> = { sun: 1.5, moon: 1.5, asc: 1.4, mc: 1.4, venus: 1.1, mars: 1.1, mercury: 1, jupiter: 0.9, saturn: 0.9, uranus: 0.6, neptune: 0.6, pluto: 0.6, trueNode: 0.7 }
/** Соединение окрашивается самой планетой: Венера и Юпитер облегчают, Марс, Сатурн и Плутон нагружают. */
const CONJ: Partial<Record<BodyId, Nature>> = { venus: 'harmonious', jupiter: 'harmonious', sun: 'neutral', mercury: 'neutral', mars: 'tense', saturn: 'tense', pluto: 'tense', uranus: 'neutral', neptune: 'neutral' }
const natureOf = (b: BodyId, k: AspectKind): Nature => (k === 'conjunction' ? CONJ[b] ?? 'neutral' : (ASPECTS[k].nature as Nature))
const sgn = (n: Nature) => (n === 'harmonious' ? 1 : n === 'tense' ? -1 : 0.3)

const pad = (n: number) => String(n).padStart(2, '0')
function localDate(jdUT: number, off: number) { const c = calendarFromJD(jdUT + off / 24); return `${c.year}-${pad(c.month)}-${pad(c.day)}` }

export function periodForecast(natal: NatalChart, o: PeriodOptions): PeriodForecast {
  const off = o.utcOffsetHours ?? 5
  const cm = o.cycleMasters ?? []
  // полночь местного дня в UT
  const start = julianDay(o.from.year, o.from.month, o.from.day) - off / 24
  const end = start + o.days
  const cusps = natal.houses?.cusps ?? null
  const houseOfLon = (lon: number) => (cusps ? houseOf(lon, cusps) : null)
  const natalPts: { id: string; lon: number; house: number | null }[] = natal.points.filter((p) => TARGETS.includes(p.id)).map((p) => ({ id: p.id, lon: p.lon, house: p.house }))
  if (natal.houses) natalPts.push({ id: 'asc', lon: natal.houses.asc, house: 1 }, { id: 'mc', lon: natal.houses.mc, house: 10 })
  // управители домов тем (по знаку на куспиде)
  const rulerOf = (h: number) => (cusps ? DOMICILE[signOf(cusps[h])] : null)
  const topicsFor = (body: BodyId, target: string | null, house: number | null): ForecastTopic[] => {
    const s = new Set<ForecastTopic>(NATURAL[body] ?? [])
    for (const t of FORECAST_TOPICS) {
      const R = TOPIC_RULES[t]
      if (target && (R.planets.includes(target) || (target === 'mc' && t === 'work') || (target === 'asc' && t === 'purpose') || R.houses.some((h) => rulerOf(h) === target))) s.add(t)
      if (house && R.houses.includes(house)) s.add(t)
    }
    return [...s]
  }

  const events: ForecastEvent[] = []
  // 1. Точные транзиты быстрых и медленных планет к натальным точкам
  for (const b of [...FAST, ...SLOW]) {
    const step = FAST.includes(b) ? 0.25 : 1
    const samples: number[] = []
    for (let jd = start; jd <= end + step; jd += step) samples.push(lonAt(b, jd))
    for (const t of natalPts) for (const k of MAJOR) {
      const angs = ASPECTS[k].angle === 0 || ASPECTS[k].angle === 180 ? [ASPECTS[k].angle] : [ASPECTS[k].angle, -ASPECTS[k].angle]
      for (const ang of angs) {
        const f = (lon: number) => norm180(lon - t.lon - ang)
        for (let i = 0; i + 1 < samples.length; i++) {
          const a = f(samples[i]), c = f(samples[i + 1])
          if (Math.abs(a) < 20 && Math.abs(c) < 20 && (a === 0 || (a < 0 && c > 0) || (a > 0 && c < 0))) {
            let lo = start + i * step, hi = lo + step, fa = a
            for (let n = 0; n < 20; n++) { const mid = (lo + hi) / 2, fm = f(lonAt(b, mid)); if (Math.sign(fm) === Math.sign(fa)) { lo = mid; fa = fm } else hi = mid }
            const jd = (lo + hi) / 2
            if (jd < start || jd >= end) continue
            const nat = natureOf(b, k)
            events.push({ kind: 'transit', date: localDate(jd, off), jdUT: jd, body: b, target: t.id, aspect: k, house: t.house ?? undefined, nature: nat, weight: (BODY_W[b] ?? 1) * (TARGET_W[t.id] ?? 0.8), topics: topicsFor(b, t.id, t.house) })
          }
        }
      }
    }
  }
  // 2. Фон: медленная планета в орбисе 1.5° весь период без точного прохода
  const mid = (start + end) / 2
  for (const b of SLOW) {
    const lon = lonAt(b, mid)
    for (const t of natalPts) for (const k of MAJOR) {
      const orb = Math.abs(Math.abs(norm180(lon - t.lon)) - ASPECTS[k].angle)
      if (orb > 1.5) continue
      if (events.some((e) => e.kind === 'transit' && e.body === b && e.target === t.id && e.aspect === k)) continue
      const nat = natureOf(b, k)
      events.push({ kind: 'transit', date: localDate(start, off), jdUT: start, body: b, target: t.id, aspect: k, house: t.house ?? undefined, nature: nat, background: true, weight: (BODY_W[b] ?? 1) * (TARGET_W[t.id] ?? 0.8) * (1 - orb / 3), topics: topicsFor(b, t.id, t.house) })
    }
  }
  // 3. Вход быстрых планет и Юпитера/Сатурна в натальные дома
  if (cusps) for (const b of [...FAST, 'jupiter', 'saturn'] as BodyId[]) {
    let prev = houseOfLon(lonAt(b, start))!
    for (let jd = start + 0.5; jd < end; jd += 0.5) {
      const h = houseOfLon(lonAt(b, jd))!
      if (h !== prev) {
        events.push({ kind: 'ingress', date: localDate(jd, off), jdUT: jd, body: b, target: String(h), house: h, sign: signOf(lonAt(b, jd)), nature: b === 'venus' || b === 'jupiter' ? 'harmonious' : b === 'mars' || b === 'saturn' ? 'tense' : 'neutral', weight: (BODY_W[b] ?? 1) * 0.6, topics: topicsFor(b, null, h) })
        prev = h
      }
    }
  }
  // 4. Новолуния и полнолуния
  const elong = (jd: number) => norm360(lonAt('moon', jd) - lonAt('sun', jd))
  for (const [kind, ang] of [['new', 0], ['full', 180]] as const) {
    const g = (jd: number) => norm180(elong(jd) - ang)
    for (let jd = start; jd < end; jd += 0.5) {
      const a = g(jd), c = g(jd + 0.5)
      if (a < 0 && c >= 0 && c - a < 90) {
        let lo = jd, hi = jd + 0.5
        for (let n = 0; n < 25; n++) { const m = (lo + hi) / 2; if (g(m) < 0) lo = m; else hi = m }
        const t = (lo + hi) / 2, lon = lonAt('moon', t), h = houseOfLon(lon)
        events.push({ kind: 'lunation', date: localDate(t, off), jdUT: t, body: 'moon', target: kind, house: h ?? undefined, sign: signOf(lon), nature: kind === 'new' ? 'harmonious' : 'neutral', weight: 1.3, topics: topicsFor('moon', null, h) })
      }
    }
  }
  // 5. Развороты Меркурия, Венеры, Марса (смена знака скорости)
  for (const b of ['mercury', 'venus', 'mars'] as BodyId[]) {
    const v = (jd: number) => bodyPosition(b, ut2tt(jd)).speed
    for (let jd = start; jd < end; jd += 1) {
      const a = v(jd), c = v(jd + 1)
      if (Math.sign(a) !== Math.sign(c)) {
        let lo = jd, hi = jd + 1
        for (let n = 0; n < 20; n++) { const m = (lo + hi) / 2; if (Math.sign(v(m)) === Math.sign(a)) lo = m; else hi = m }
        const t = (lo + hi) / 2, lon = lonAt(b, t), h = houseOfLon(lon)
        events.push({ kind: 'station', date: localDate(t, off), jdUT: t, body: b, target: c < 0 ? 'retro' : 'direct', house: h ?? undefined, sign: signOf(lon), nature: c < 0 ? 'tense' : 'harmonious', weight: 1.4, topics: topicsFor(b, null, h) })
      }
    }
  }
  events.sort((x, y) => x.jdUT - y.jdUT || y.weight - x.weight)

  // Дни периода
  const dayList: ForecastDay[] = []
  const pyByYear = new Map<number, number>()
  const pyOf = (y: number) => { if (!pyByYear.has(y)) pyByYear.set(y, personalYear(o.birthDate, y, { cycleMasters: cm }).value); return pyByYear.get(y)! }
  const pms = new Map<string, { year: number; month: number; value: number }>()
  for (let i = 0; i < o.days; i++) {
    const jd0 = start + i, c = calendarFromJD(jd0 + off / 24 + 0.01)
    const date = `${c.year}-${pad(c.month)}-${pad(c.day)}`
    const py = pyOf(c.year), pm = personalMonth(py, c.month, cm), pd = personalDay(pm, c.day, cm)
    pms.set(`${c.year}-${c.month}`, { year: c.year, month: c.month, value: pm })
    const moonLon = lonAt('moon', jd0 + 0.5) // полдень местного дня
    const moonHouse = houseOfLon(moonLon)
    const score = Object.fromEntries(FORECAST_TOPICS.map((t) => [t, 0])) as Record<ForecastTopic, number>
    const idx: number[] = []
    events.forEach((e, k) => {
      if (e.background) return
      // влияние события: в день точности полностью, за день до и после — наполовину (у быстрых планет)
      const dd = Math.abs(e.jdUT - (jd0 + 0.5))
      const w = dd <= 0.5 ? 1 : dd <= 1.5 ? 0.5 : 0
      if (!w) return
      if (dd <= 0.5) idx.push(k)
      for (const t of e.topics) score[t] += sgn(e.nature) * e.weight * w
    })
    for (const t of FORECAST_TOPICS) {
      if (moonHouse && TOPIC_RULES[t].houses.includes(moonHouse)) score[t] += 0.6
      if (TOPIC_RULES[t].days.includes(pd)) score[t] += 0.5
    }
    const total = FORECAST_TOPICS.reduce((s, t) => s + score[t], 0) / FORECAST_TOPICS.length
    dayList.push({ date, weekday: new Date(Date.UTC(c.year, c.month - 1, c.day)).getUTCDay(), personalDay: pd, personalMonth: pm, moonSign: signOf(moonLon), moonHouse, score, total, events: idx })
  }

  // Темы
  const topics = {} as Record<ForecastTopic, TopicForecast>
  for (const t of FORECAST_TOPICS) {
    const evIdx = events.map((e, k) => [e, k] as const).filter(([e]) => e.topics.includes(t)).sort((a, b) => b[0].weight - a[0].weight).map(([, k]) => k)
    let pos = 0, neg = 0
    for (const k of evIdx) { const e = events[k], v = sgn(e.nature) * e.weight; if (v > 0) pos += v; else neg -= v }
    const score = pos - neg
    const tone: TopicForecast['tone'] = pos + neg < 1.5 ? 'quiet' : pos > neg * 1.6 ? 'favorable' : neg > pos * 1.6 ? 'demanding' : 'mixed'
    const n = o.days <= 7 ? 2 : 3
    const sorted = [...dayList].sort((a, b) => b.score[t] - a.score[t])
    const best = sorted.filter((d) => d.score[t] > 0.4).slice(0, n).map((d) => d.date).sort()
    const careful = [...sorted].reverse().filter((d) => d.score[t] < -0.4).slice(0, n).map((d) => d.date).sort()
    topics[t] = { topic: t, score, tone, best, careful, events: evIdx }
  }
  const years = [...new Set(dayList.map((d) => Number(d.date.slice(0, 4))))]
  return {
    from: dayList[0].date, to: dayList[dayList.length - 1].date, days: o.days, utcOffsetHours: off,
    personalYear: years.map((y) => ({ year: y, value: pyOf(y) })),
    personalMonths: [...pms.values()],
    dayList, events, topics, noHouses: !cusps,
  }
}
