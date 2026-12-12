/**
 * Западная (пифагорейская) нумерология: числа по дате и по имени, пиннаклы, вызовы, личные циклы.
 * Профиль расчёта — Х. Декоз (worldnumerology.com; «Numerology: Key to Your Inner Self»): ЖП по компонентам
 * с мастер-числами 11/22/33, имя — пословно, личные циклы однозначные. Сверено с книжными примерами Декоза
 * и Кэмпбелл (validate/etalons). Расхождения школ (Баллиетт, Кэмпбелл, Джордан) вынесены в опции.
 */
import { reduce, toSingle, digitSum, DEFAULT_MASTERS, type Reduced } from './core.js'
import { parseName, type NameOptions } from './name.js'

export interface DateParts { year: number; month: number; day: number }
export interface PyOptions extends NameOptions {
  masters?: number[]
  /** Способ ЖП: по компонентам (день, месяц, год отдельно) или сумма всех цифр сразу */
  lifePathMethod?: 'components' | 'allDigits'
  /** Мастер-числа в личных годе/месяце/дне. По умолчанию [] — однозначные 1..9, как у Декоза */
  cycleMasters?: number[]
}

export function lifePath(d: DateParts, o: PyOptions = {}): Reduced & { parts?: { day: Reduced; month: Reduced; year: Reduced } } {
  const m = o.masters ?? [...DEFAULT_MASTERS]
  if (o.lifePathMethod === 'allDigits') {
    const s = digitSum(d.day) + digitSum(d.month) + digitSum(d.year)
    return reduce(s, m)
  }
  const day = reduce(d.day, m), month = reduce(d.month, m), year = reduce(d.year, m)
  const r = reduce(day.value + month.value + year.value, m)
  // кармический долг ЖП — только из цепочки самого ЖП (сумма компонентов), а не из свёртки года отдельно
  return { ...r, trace: `${day.value} + ${month.value} + ${year.value} = ${r.trace}`, parts: { day, month, year } }
}

type Filter = 'all' | 'vowels' | 'consonants'
/** Число имени: каждое слово сводится отдельно, затем суммируется и сводится (метод Джордан). */
export function nameNumber(name: string, filter: Filter, o: PyOptions = {}): Reduced & { words: { text: string; sum: number; reduced: number; karmicDebt: number[] }[]; warnings: string[] } {
  const m = o.masters ?? [...DEFAULT_MASTERS]
  const p = parseName(name, o)
  const words = p.words.map((w) => {
    const sum = w.letters.filter((l) => filter === 'all' || (filter === 'vowels' ? l.vowel : !l.vowel)).reduce((a, l) => a + l.value, 0)
    return { text: w.text, sum, reduced: reduce(sum, m).value, debt: reduce(sum, m).karmicDebt }
  }).filter((w) => w.sum > 0)
  const total = words.reduce((a, w) => a + w.reduced, 0)
  const r = reduce(total, m)
  // долг показателя — только из его итоговой цепочки; долги отдельных слов — в words[].karmicDebt
  return { ...r, trace: words.map((w) => `${w.text} ${w.sum}→${w.reduced}`).join('; ') + ` ⇒ ${r.trace}`, words: words.map(({ text, sum, reduced, debt }) => ({ text, sum, reduced, karmicDebt: debt })), warnings: p.warnings }
}

/** Период действует с дня рождения fromAge (включительно) до дня рождения toAge (не включая): [fromAge, toAge). */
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
    { number: p2, challenge: c2, fromAge: end1, toAge: end1 + 9 },
    { number: p3, challenge: c3, fromAge: end1 + 9, toAge: end1 + 18 },
    { number: p4, challenge: c4, fromAge: end1 + 18, toAge: null },
  ] }
}

/** Личный год: день + месяц + календарный год, каждый сведён, затем сумма сведена (Декоз: результат 1..9). */
export function personalYear(d: DateParts, year: number, o: PyOptions = {}): Reduced {
  const m = o.cycleMasters ?? []
  return reduce(reduce(d.day, m).value + reduce(d.month, m).value + reduce(year, m).value, m)
}
/** Личный месяц: личный год + номер месяца (сведённый), сумма сведена. */
export const personalMonth = (py: number, month: number, masters: number[] = []) => reduce(reduce(py, masters).value + reduce(month, masters).value, masters).value
/** Личный день: личный месяц + день месяца (сведённый), сумма сведена. */
export const personalDay = (pm: number, day: number, masters: number[] = []) => reduce(reduce(pm, masters).value + reduce(day, masters).value, masters).value
export const universalYear = (year: number) => reduce(year, []).value

export interface PythagoreanReport {
  lifePath: ReturnType<typeof lifePath>
  birthday: { value: number; raw: number }
  expression: ReturnType<typeof nameNumber>
  soulUrge: ReturnType<typeof nameNumber>
  personality: ReturnType<typeof nameNumber>
  maturity: Reduced
  karmicLessons: number[]
  hiddenPassion: number[]
  /** Кармические долги пяти основных чисел (ЖП, день рождения, выражение, душа, личность) — из их итоговых цепочек */
  karmicDebts: number[]
  /** Откуда взялся каждый долг */
  karmicDebtSources: { number: number; source: 'lifePath' | 'birthday' | 'expression' | 'soulUrge' | 'personality' }[]
  warnings: string[]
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
  const bday = reduce(d.day, m)
  const karmicDebtSources = ([['lifePath', lp], ['birthday', bday], ['expression', expression], ['soulUrge', soulUrge], ['personality', personality]] as const)
    .flatMap(([source, r]) => r.karmicDebt.map((number) => ({ number, source })))
  const karmicDebts = [...new Set(karmicDebtSources.map((x) => x.number))].sort((a, b) => a - b)
  const integrityOk = toSingle(soulUrge.value + personality.value) === toSingle(expression.value)
  return {
    lifePath: lp, birthday: { value: reduce(d.day, m).value, raw: d.day }, expression, soulUrge, personality, maturity,
    karmicLessons, hiddenPassion, karmicDebts, karmicDebtSources, warnings: expression.warnings, pinnacles: pinnaclesAndChallenges(d, o).pinnacles, integrityOk, alphabet: parsed.alphabet.name,
  }
}

/** Число отношения (Attitude) по Декозу: месяц + день рождения, сведённые вместе (11 + 28 = 39 → 12 → 3). */
export const attitudeNumber = (d: DateParts, o: PyOptions = {}) => reduce(d.month + d.day, o.masters ?? [...DEFAULT_MASTERS])
