/**
 * Западная (пифагорейская) нумерология: числа по дате и по имени, пиннаклы, вызовы, личные циклы.
 * Алгоритмы — по Х. Джордан («The Romance in Your Name», 1965) и Ф. Кэмпбелл («Your Days Are Numbered», 1931).
 */
import { reduce, toSingle, digitSum, DEFAULT_MASTERS, type Reduced } from './core.js'
import { parseName, type NameOptions } from './name.js'

export interface DateParts { year: number; month: number; day: number }
export interface PyOptions extends NameOptions {
  masters?: number[]
  /** Способ ЖП: по компонентам (день, месяц, год отдельно) или сумма всех цифр сразу */
  lifePathMethod?: 'components' | 'allDigits'
}

export function lifePath(d: DateParts, o: PyOptions = {}): Reduced & { parts?: { day: Reduced; month: Reduced; year: Reduced } } {
  const m = o.masters ?? [...DEFAULT_MASTERS]
  if (o.lifePathMethod === 'allDigits') {
    const s = digitSum(d.day) + digitSum(d.month) + digitSum(d.year)
    return reduce(s, m)
  }
  const day = reduce(d.day, m), month = reduce(d.month, m), year = reduce(d.year, m)
  const r = reduce(day.value + month.value + year.value, m)
  return { ...r, trace: `${day.value} + ${month.value} + ${year.value} = ${r.trace}`, karmicDebt: [...new Set([...day.karmicDebt, ...month.karmicDebt, ...year.karmicDebt, ...r.karmicDebt])], parts: { day, month, year } }
}

type Filter = 'all' | 'vowels' | 'consonants'
/** Число имени: каждое слово сводится отдельно, затем суммируется и сводится (метод Джордан). */
export function nameNumber(name: string, filter: Filter, o: PyOptions = {}): Reduced & { words: { text: string; sum: number; reduced: number }[] } {
  const m = o.masters ?? [...DEFAULT_MASTERS]
  const p = parseName(name, o)
  const words = p.words.map((w) => {
    const sum = w.letters.filter((l) => filter === 'all' || (filter === 'vowels' ? l.vowel : !l.vowel)).reduce((a, l) => a + l.value, 0)
    return { text: w.text, sum, reduced: reduce(sum, m).value, debt: reduce(sum, m).karmicDebt }
  }).filter((w) => w.sum > 0)
  const total = words.reduce((a, w) => a + w.reduced, 0)
  const r = reduce(total, m)
  return { ...r, karmicDebt: [...new Set([...words.flatMap((w) => w.debt), ...r.karmicDebt])], trace: words.map((w) => `${w.text} ${w.sum}→${w.reduced}`).join('; ') + ` ⇒ ${r.trace}`, words: words.map(({ text, sum, reduced }) => ({ text, sum, reduced })) }
}

export interface Pinnacle { number: number; challenge: number; fromAge: number; toAge: number | null }
export function pinnaclesAndChallenges(d: DateParts, o: PyOptions = {}): { pinnacles: Pinnacle[] } {
  const m = o.masters ?? [...DEFAULT_MASTERS]
  const M = reduce(d.month, m).value, D = reduce(d.day, m).value, Y = reduce(d.year, m).value
  const p1 = reduce(M + D, m).value, p2 = reduce(D + Y, m).value, p3 = reduce(p1 + p2, m).value, p4 = reduce(M + Y, m).value
  const sm = toSingle(M), sd = toSingle(D), sy = toSingle(Y)
  const c1 = Math.abs(sm - sd), c2 = Math.abs(sd - sy), c3 = Math.abs(c1 - c2), c4 = Math.abs(sm - sy)
  const lp = toSingle(lifePath(d, o).value)
  const end1 = 36 - lp
  return { pinnacles: [
    { number: p1, challenge: c1, fromAge: 0, toAge: end1 },
    { number: p2, challenge: c2, fromAge: end1 + 1, toAge: end1 + 9 },
    { number: p3, challenge: c3, fromAge: end1 + 10, toAge: end1 + 18 },
    { number: p4, challenge: c4, fromAge: end1 + 19, toAge: null },
  ] }
}

export function personalYear(d: DateParts, year: number, o: PyOptions = {}): Reduced {
  const m = o.masters ?? [11, 22]
  const r = reduce(reduce(d.day, m).value + reduce(d.month, m).value + reduce(year, m).value, m)
  return r
}
export const personalMonth = (py: number, month: number) => reduce(toSingle(py) + month, [11, 22]).value
export const personalDay = (pm: number, day: number) => reduce(toSingle(pm) + reduce(day, []).value, [11, 22]).value
export const universalYear = (year: number) => reduce(year, [11, 22]).value

export interface PythagoreanReport {
  lifePath: ReturnType<typeof lifePath>
  birthday: { value: number; raw: number }
  expression: ReturnType<typeof nameNumber>
  soulUrge: ReturnType<typeof nameNumber>
  personality: ReturnType<typeof nameNumber>
  maturity: Reduced
  karmicLessons: number[]
  hiddenPassion: number[]
  karmicDebts: number[]
  pinnacles: Pinnacle[]
  /** Проверка: Душа + Личность ≡ Выражение (после редукции) */
  integrityOk: boolean
  alphabet: string
}

export function pythagoreanReport(fullName: string, d: DateParts, o: PyOptions = {}): PythagoreanReport {
  const m = o.masters ?? [...DEFAULT_MASTERS]
  const lp = lifePath(d, o)
  const expression = nameNumber(fullName, 'all', o)
  const soulUrge = nameNumber(fullName, 'vowels', o)
  const personality = nameNumber(fullName, 'consonants', o)
  const maturity = reduce(lp.value + expression.value, m)
  const parsed = parseName(fullName, o)
  const counts = new Array(10).fill(0)
  for (const w of parsed.words) for (const l of w.letters) counts[l.value]++
  const karmicLessons = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => counts[n] === 0)
  const max = Math.max(...counts.slice(1))
  const hiddenPassion = max > 0 ? [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => counts[n] === max) : []
  const karmicDebts = [...new Set([...lp.karmicDebt, ...expression.karmicDebt, ...soulUrge.karmicDebt, ...personality.karmicDebt, ...maturity.karmicDebt, ...reduce(d.day, []).chain.filter((x) => [13, 14, 16, 19].includes(x))])].sort((a, b) => a - b)
  const integrityOk = toSingle(soulUrge.value + personality.value) === toSingle(expression.value)
  return {
    lifePath: lp, birthday: { value: reduce(d.day, m).value, raw: d.day }, expression, soulUrge, personality, maturity,
    karmicLessons, hiddenPassion, karmicDebts, pinnacles: pinnaclesAndChallenges(d, o).pinnacles, integrityOk, alphabet: parsed.alphabet.name,
  }
}
