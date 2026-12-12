/**
 * Карта дня: детерминированный выбор одной из 78 карт по дате рождения и текущей дате.
 *
 * Как устроено. Для каждого человека колода тасуется заново каждые 78 дней (тасовка Фишера–Йетса
 * с сидом «дата рождения + номер цикла»), и день внутри цикла берёт свою позицию. Поэтому:
 *  - в один и тот же день у человека всегда одна и та же карта (перезагрузка страницы не меняет её);
 *  - за 78 дней подряд выпадает каждая карта ровно один раз, без повторов;
 *  - на стыке циклов карта не повторяется два дня подряд;
 *  - у разных людей в один день карты разные.
 * Карты всегда прямые: «карта дня» даёт установку, а не предупреждение.
 */
import { TAROT_DECK, tarotDeck, tarotDisclaimer, type TarotCard } from './deck.js'
import type { Locale } from '../i18n.js'
import { personalYear, personalMonth, personalDay } from '../numerology/pythagorean.js'

export interface DailyTarotInput {
  /** Дата рождения 'YYYY-MM-DD' */
  birthDate: string
  /** Местная дата человека 'YYYY-MM-DD' (берите из браузера, а не из UTC сервера) */
  date: string
  /** Язык текстов карты: 'ru' (по умолчанию), 'kk', 'en'. На выбор карты не влияет */
  locale?: Locale
}

export interface DailyTarotResult {
  date: string
  birthDate: string
  card: TarotCard
  /** Личное число дня (пифагорейская система, 1–9, 11, 22) */
  personalDay: number
  /** Старший аркан, соответствующий числу дня (1 Маг … 9 Отшельник, 11 Справедливость, 22 → Шут) */
  dayArcanum: TarotCard
  /** День внутри 78-дневного цикла (1..78): сколько карт колоды человек уже «прошёл» */
  cycleDay: number
  disclaimer: string
}

const N = 78
const DAY_MS = 86_400_000

function parseDate(s: string): { year: number; month: number; day: number; dayNumber: number } {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim())
  if (!m) throw new Error(`Дата должна быть в формате ГГГГ-ММ-ДД: ${s}`)
  const year = +m[1], month = +m[2], day = +m[3]
  const t = Date.UTC(year, month - 1, day)
  const d = new Date(t)
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) throw new Error(`Нет такой даты: ${s}`)
  return { year, month, day, dayNumber: Math.floor(t / DAY_MS) }
}

/** FNV-1a 32 бит — стабильный хеш строки. */
function fnv1a(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) }
  return h >>> 0
}
/** mulberry32 — маленький детерминированный ГПСЧ. */
function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const cache = new Map<string, number[]>()
/** Перестановка 0..77 для человека на цикл; первая карта цикла не совпадает с последней предыдущего. */
function cycleOrder(birthDate: string, cycle: number): number[] {
  const key = `${birthDate}#${cycle}`
  const hit = cache.get(key)
  if (hit) return hit
  const rnd = mulberry32(fnv1a(`tarot-day|${birthDate}|${cycle}`))
  const order = Array.from({ length: N }, (_, i) => i)
  for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]] }
  // Стык циклов: сравниваем с «сырой» перестановкой прошлого цикла (без этой же поправки — иначе рекурсия).
  if (cycle > 0) {
    const prevRnd = mulberry32(fnv1a(`tarot-day|${birthDate}|${cycle - 1}`))
    const prev = Array.from({ length: N }, (_, i) => i)
    for (let i = N - 1; i > 0; i--) { const j = Math.floor(prevRnd() * (i + 1)); [prev[i], prev[j]] = [prev[j], prev[i]] }
    if (order[0] === prev[N - 1]) [order[0], order[1]] = [order[1], order[0]]
  }
  if (cache.size > 500) cache.clear()
  cache.set(key, order)
  return order
}

const ARCANUM_FOR_NUMBER = (n: number, deck: readonly TarotCard[] = TAROT_DECK) => deck[n === 22 ? 0 : n]

export function dailyTarot(inp: DailyTarotInput): DailyTarotResult {
  const b = parseDate(inp.birthDate)
  const d = parseDate(inp.date)
  if (d.dayNumber < b.dayNumber) throw new Error('Дата дня раньше даты рождения')
  const birthKey = `${b.year}-${String(b.month).padStart(2, '0')}-${String(b.day).padStart(2, '0')}`
  // Отсчёт ведём от общей эпохи, а не от дня рождения: так «стык» не совпадает с днём рождения у всех одинаково.
  const n = d.dayNumber + 1_000_000 // сдвиг, чтобы даты до 1970 давали неотрицательный номер
  const cycle = Math.floor(n / N), pos = n % N
  const deck = tarotDeck(inp.locale)
  const card = deck[cycleOrder(birthKey, cycle)[pos]]
  const bp = { year: b.year, month: b.month, day: b.day }
  const py = personalYear(bp, d.year).value
  const pd = personalDay(personalMonth(py, d.month), d.day)
  return {
    date: inp.date.trim(),
    birthDate: birthKey,
    card,
    personalDay: pd,
    dayArcanum: ARCANUM_FOR_NUMBER(pd, deck),
    cycleDay: pos + 1,
    disclaimer: tarotDisclaimer(inp.locale),
  }
}
