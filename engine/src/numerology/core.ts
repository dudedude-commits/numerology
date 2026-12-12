/** Ядро нумерологии: сумма цифр, редукция с мастер-числами, флаги кармических долгов, трасса вычислений. */
export interface Reduced {
  /** Итоговое значение */
  value: number
  /** Промежуточные суммы, начиная с исходного числа, напр. [1985, 23, 5] */
  chain: number[]
  /** Кармические долги (13, 14, 16, 19), встретившиеся в цепочке */
  karmicDebt: number[]
  /** Человекочитаемая запись */
  trace: string
}
export const DEFAULT_MASTERS = [11, 22, 33] as const
export const KARMIC_DEBTS = [13, 14, 16, 19]
export const digitSum = (n: number): number => String(Math.abs(Math.trunc(n))).split('').reduce((a, d) => a + Number(d), 0)
/** Сводит число к 1..9, сохраняя мастер-числа из списка masters. */
export function reduce(n: number, masters: readonly number[] = DEFAULT_MASTERS): Reduced {
  const chain = [n]
  let v = n
  while (v > 9 && !masters.includes(v)) { v = digitSum(v); chain.push(v) }
  const karmicDebt = chain.filter((x) => KARMIC_DEBTS.includes(x))
  const trace = chain.map((x, i) => (i === 0 ? String(x) : `${String(chain[i - 1]).split('').join('+')}=${x}`)).join(' → ')
  return { value: v, chain, karmicDebt, trace }
}
/** Сведение к 1..22 (арканы): сумма цифр, пока больше 22 (по умолчанию) или вычитание 22. */
export function reduceArcana(n: number, method: 'digits' | 'minus22' = 'digits'): number {
  let v = n
  if (v <= 0) return 22
  while (v > 22) v = method === 'digits' ? digitSum(v) : v - 22
  return v
}
/** Число без мастер-чисел (для пиннаклов, вызовов). */
export const toSingle = (n: number) => reduce(n, []).value
