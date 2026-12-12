/** Халдейская, ведическая, Ло Шу (с числом Куа), психоматрица Александрова, матрица судьбы (ядро). */
import { reduce, digitSum, reduceArcana } from './core.js'
import { parseName } from './name.js'
import { CHALDEAN } from './alphabets.js'
import type { DateParts } from './pythagorean.js'

/* ---------- Халдейская (Чейро, 1926) ---------- */
export function chaldeanName(name: string): { compound: number; single: number; words: { text: string; sum: number }[]; trace: string } {
  const p = parseName(name, { alphabet: 'chaldean' })
  const words = p.words.map((w) => ({ text: w.text, sum: w.letters.reduce((a, l) => a + l.value, 0) }))
  const compound = words.reduce((a, w) => a + w.sum, 0)
  const single = reduce(compound, []).value
  return { compound, single, words, trace: words.map((w) => `${w.text}=${w.sum}`).join(' + ') + ` = ${compound}/${single}` }
}
export const chaldeanBirthNumber = (d: DateParts) => reduce(d.day, []).value
void CHALDEAN

/* ---------- Ведическая ---------- */
export const VEDIC_PLANET: Record<number, string> = { 1: 'Солнце (Сурья)', 2: 'Луна (Чандра)', 3: 'Юпитер (Гуру)', 4: 'Раху', 5: 'Меркурий (Будха)', 6: 'Венера (Шукра)', 7: 'Кету', 8: 'Сатурн (Шани)', 9: 'Марс (Мангала)' }
export function vedic(d: DateParts, name?: string) {
  const mulank = reduce(d.day, []).value
  const all = digitSum(d.day) + digitSum(d.month) + digitSum(d.year)
  const bhagyank = reduce(all, []).value
  return { mulank, mulankPlanet: VEDIC_PLANET[mulank], bhagyank, bhagyankPlanet: VEDIC_PLANET[bhagyank], bhagyankSum: all, nameNumber: name ? chaldeanName(name) : undefined }
}

/* ---------- Ло Шу ---------- */
export const LOSHU_LAYOUT = [[4, 9, 2], [3, 5, 7], [8, 1, 6]]
export const LOSHU_ARROWS: { id: string; cells: number[]; ru: string }[] = [
  { id: 'mental', cells: [4, 9, 2], ru: 'Плоскость мысли (4-9-2)' },
  { id: 'emotional', cells: [3, 5, 7], ru: 'Плоскость чувств (3-5-7)' },
  { id: 'practical', cells: [8, 1, 6], ru: 'Практическая плоскость (8-1-6)' },
  { id: 'thought', cells: [4, 3, 8], ru: 'Стрела мысли (4-3-8)' },
  { id: 'will', cells: [9, 5, 1], ru: 'Стрела воли (9-5-1)' },
  { id: 'action', cells: [2, 7, 6], ru: 'Стрела действия (2-7-6)' },
  { id: 'determination', cells: [4, 5, 6], ru: 'Стрела решимости (4-5-6)' },
  { id: 'spirituality', cells: [2, 5, 8], ru: 'Стрела духовности (2-5-8)' },
]
export function loShu(d: DateParts) {
  const digits = `${String(d.day).padStart(2, '0')}${String(d.month).padStart(2, '0')}${d.year}`.split('').map(Number).filter((x) => x > 0)
  const counts: Record<number, number> = {}; for (let i = 1; i <= 9; i++) counts[i] = 0
  for (const x of digits) counts[x]++
  const arrows = LOSHU_ARROWS.map((a) => ({ ...a, state: a.cells.every((c) => counts[c] > 0) ? 'full' as const : a.cells.every((c) => counts[c] === 0) ? 'empty' as const : 'partial' as const }))
  return { counts, missing: Object.keys(counts).map(Number).filter((k) => counts[k] === 0), arrows }
}
/**
 * Число Куа (фэншуй). Год — по китайскому солнечному календарю: граница — момент Личунь
 * (Солнце на 315° эклиптики), который передаётся в beforeLichun (вычисляется астрономическим модулем).
 */
export function kuaNumber(year: number, sex: 'male' | 'female', beforeLichun = false): { kua: number; solarYear: number; group: 'east' | 'west' } {
  const y = beforeLichun ? year - 1 : year
  const r = ((y % 9) + 9) % 9
  let k: number
  if (sex === 'male') { k = (11 - r) % 9; if (k === 0) k = 9; if (k === 5) k = 2 }
  else { k = (r + 4) % 9; if (k === 0) k = 9; if (k === 5) k = 8 }
  return { kua: k, solarYear: y, group: [1, 3, 4, 9].includes(k) ? 'east' : 'west' }
}

/* ---------- Психоматрица (квадрат Пифагора по А. Ф. Александрову) ---------- */
export const PSY_CELLS: Record<number, string> = { 1: 'Характер, воля', 2: 'Энергия', 3: 'Интерес к познанию', 4: 'Здоровье (по традиции)', 5: 'Логика, интуиция', 6: 'Труд, мастерство', 7: 'Талант, удача', 8: 'Долг, ответственность', 9: 'Память, ум' }
export const PSY_LINES: { id: string; cells: number[]; ru: string }[] = [
  { id: 'row147', cells: [1, 4, 7], ru: 'Целеустремлённость' }, { id: 'row258', cells: [2, 5, 8], ru: 'Семья' }, { id: 'row369', cells: [3, 6, 9], ru: 'Стабильность, привычки' },
  { id: 'col123', cells: [1, 2, 3], ru: 'Самооценка' }, { id: 'col456', cells: [4, 5, 6], ru: 'Быт, заработок' }, { id: 'col789', cells: [7, 8, 9], ru: 'Талант' },
  { id: 'diag159', cells: [1, 5, 9], ru: 'Духовность' }, { id: 'diag357', cells: [3, 5, 7], ru: 'Темперамент' },
]
export function psychomatrix(d: DateParts, variant: 'classic' | 'plus19' = 'classic') {
  const dateDigits = `${d.day}${String(d.month).padStart(2, '0')}${d.year}`.split('').map(Number)
  const all = `${String(d.day).padStart(2, '0')}${String(d.month).padStart(2, '0')}${d.year}`.split('').map(Number)
  const w1 = all.reduce((a, b) => a + b, 0)
  const w2 = digitSum(w1)
  const firstDayDigit = String(d.day).split('').map(Number).find((x) => x > 0)!
  const w3 = variant === 'plus19' && d.year >= 2000 ? w1 + 19 : w1 - 2 * firstDayDigit
  const w4 = digitSum(w3)
  const pool = [...all, ...String(w1).split('').map(Number), ...String(w2).split('').map(Number), ...String(Math.abs(w3)).split('').map(Number), ...String(w4).split('').map(Number)].filter((x) => x > 0)
  const cells: Record<number, number> = {}; for (let i = 1; i <= 9; i++) cells[i] = 0
  for (const x of pool) cells[x]++
  const lines = PSY_LINES.map((l) => ({ ...l, count: l.cells.reduce((a, c) => a + cells[c], 0) }))
  void dateDigits
  return { working: [w1, w2, w3, w4], cells, cellStrings: Object.fromEntries(Object.entries(cells).map(([k, v]) => [k, v ? k.repeat(v) : '—'])), lines, variant: variant === 'plus19' && d.year >= 2000 ? 'plus19' : 'classic' }
}

/* ---------- Матрица судьбы (Н. Ладини, 2006) — базовые точки ---------- */
export function destinyMatrix(d: DateParts, method: 'digits' | 'minus22' = 'digits') {
  const r = (n: number) => reduceArcana(n, method)
  const A = r(d.day), B = r(d.month), C = r(digitSum(d.year))
  const D = r(A + B + C), E = r(A + B + C + D)
  const AB = r(A + B), BC = r(B + C), CD = r(C + D), DA = r(D + A)
  const sky = r(B + D), earth = r(A + C)
  return { A, B, C, D, E, ancestral: { AB, BC, CD, DA }, sky, earth, personalPurpose: r(sky + earth), method }
}
