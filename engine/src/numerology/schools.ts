/** Халдейская, ведическая, Ло Шу (с числом Куа), психоматрица Александрова, матрица судьбы (ядро). */
import { reduce, digitSum, reduceArcana } from './core.js'
import { parseName } from './name.js'
import type { DateParts } from './pythagorean.js'

/* ---------- Халдейская (Чейро, «Cheiro's Book of Numbers», 1926) ----------
 * Каждое слово сводится к однозначному числу, затем числа слов складываются: John 18→9 + Smith 17→8 = 17 → 8.
 * Если слово одно, составное число — сумма его букв (Melba = 15 → 6). Сверено с примерами книги (validate/etalons).
 */
export function chaldeanName(name: string): { compound: number; single: number; words: { text: string; sum: number; reduced: number }[]; rawTotal: number; trace: string; warnings: string[] } {
  const p = parseName(name, { alphabet: 'chaldean' })
  const words = p.words.map((w) => { const sum = w.letters.reduce((a, l) => a + l.value, 0); return { text: w.text, sum, reduced: reduce(sum, []).value } })
  const compound = words.length === 1 ? words[0].sum : words.reduce((a, w) => a + w.reduced, 0)
  const single = reduce(compound, []).value
  const rawTotal = words.reduce((a, w) => a + w.sum, 0)
  const trace = words.length === 1 ? `${words[0].text}=${compound} → ${single}` : words.map((w) => `${w.text}=${w.sum}→${w.reduced}`).join(' + ') + ` = ${compound} → ${single}`
  return { compound, single, words, rawTotal, trace, warnings: p.warnings }
}
/** Число рождения по Чейро — день месяца, сведённый к однозначному (22 → 4). */
export const chaldeanBirthNumber = (d: DateParts) => reduce(d.day, []).value
/** Сочетание по Чейро: простое число имени + число рождения (Линкольн: 7 + 3 = 10). */
export function cheiro(name: string, d: DateParts) {
  const n = chaldeanName(name), birth = chaldeanBirthNumber(d)
  const combined = n.single + birth
  return { name: n, birth, combined, combinedSingle: reduce(combined, []).value }
}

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
/**
 * Рабочие числа по А. Ф. Александрову: W1 — сумма цифр даты, W2 — сумма цифр W1, W3 = W1 − 2 × первая ненулевая
 * цифра дня, W4 — сумма цифр W3. Для дат 2000+ разность бывает отрицательной (09.01.2000: 12 − 18 = −6): у автора
 * правила для этого случая не нашлось, поэтому знак сохраняется в working, а в квадрат идут цифры модуля
 * (и выдаётся предупреждение). Вариант plus19 — адаптация последователей для «двухтысячников» (W3 = W1 + 19),
 * не авторский метод.
 */
export function psychomatrix(d: DateParts, variant: 'classic' | 'plus19' = 'classic') {
  const all = `${String(d.day).padStart(2, '0')}${String(d.month).padStart(2, '0')}${d.year}`.split('').map(Number)
  const w1 = all.reduce((a, b) => a + b, 0)
  const w2 = digitSum(w1)
  const firstDayDigit = String(d.day).split('').map(Number).find((x) => x > 0)!
  const use19 = variant === 'plus19' && d.year >= 2000
  const w3 = use19 ? w1 + 19 : w1 - 2 * firstDayDigit
  const w4 = digitSum(w3)
  const warnings: string[] = []
  if (w3 < 0) warnings.push(`Третье рабочее число отрицательное (${w3}): в квадрат взяты цифры модуля. Это соглашение движка, у А. Ф. Александрова правила для такого случая нет.`)
  if (w3 === 0) warnings.push('Третье рабочее число равно нулю: четвёртое тоже ноль.')
  const digits = [...all, ...String(w1).split(''), ...String(w2).split(''), ...String(Math.abs(w3)).split(''), ...String(w4).split('')].map(Number)
  const pool = digits.filter((x) => x > 0)
  const cells: Record<number, number> = {}; for (let i = 1; i <= 9; i++) cells[i] = 0
  for (const x of pool) cells[x]++
  const lines = PSY_LINES.map((l) => ({ ...l, count: l.cells.reduce((a, c) => a + cells[c], 0) }))
  return { working: [w1, w2, w3, w4], zeros: digits.filter((x) => x === 0).length, cells, cellStrings: Object.fromEntries(Object.entries(cells).map(([k, v]) => [k, v ? k.repeat(v) : '—'])), lines, variant: use19 ? 'plus19' : 'classic', warnings }
}

/* ---------- Матрица судьбы (Н. Ладини, 2006) — базовые точки ----------
 * method 'digits' — авторский: число больше 22 заменяется суммой его цифр. 'minus22' — вариант некоторых
 * последователей (вычитание 22), с методом автора не совпадает (01.05.1969: год 25 → 7, а не 3).
 */
export function destinyMatrix(d: DateParts, method: 'digits' | 'minus22' = 'digits') {
  const r = (n: number) => reduceArcana(n, method)
  const A = r(d.day), B = r(d.month), C = r(digitSum(d.year))
  const D = r(A + B + C), E = r(A + B + C + D)
  const AB = r(A + B), BC = r(B + C), CD = r(C + D), DA = r(D + A)
  const sky = r(B + D), earth = r(A + C)
  return { A, B, C, D, E, ancestral: { AB, BC, CD, DA }, ancestralCenter: r(AB + BC + CD + DA), sky, earth, personalPurpose: r(sky + earth), method }
}

/* ---------- Матрица судьбы: полная схема ----------
 * Источники правил (школа Н. Ладини, 2006; формулы сверены по открытым калькуляторам pawetta.com,
 * tarodestiny.ru, sutra.center, дек. 2026): у последователей метода варианты различаются, поэтому
 * спорные места (каналы денег и любви, состав кармического хвоста, таблица чакр) помечены и вынесены в данные.
 */
export interface DestinyMatrixFull {
  /** Личный (прямой) квадрат и центр */
  A: number; B: number; C: number; D: number; E: number
  /** Родовой (диагональный) квадрат: F = A+B, G = B+C, H = C+D, I = D+A */
  F: number; G: number; H: number; I: number
  /** Родовой центр: F + G + H + I (01.05.1969: 6 + 12 + 20 + 14 → 7) */
  ancestralCenter: number
  /** Точки на лучах от углов к центру: edge = угол + mid, mid = угол + центр, inner = mid + центр */
  rays: Record<'A' | 'B' | 'C' | 'D' | 'F' | 'G' | 'H' | 'I', { edge: number; mid: number; inner: number }>
  purposes: { sky: number; earth: number; personal: number; male: number; female: number; social: number; spiritual: number; planetary: number }
  /**
   * Канал отношений и денег. love и money — ВХОДЫ в каналы (середины лучей D и C: D + E, C + E, вариант pawetta.com),
   * balance — точка равновесия между ними (love + money), heart — центр линии отношений («сердце», balance + love),
   * dollar — центр денежной линии («$», balance + money).
   */
  channels: { love: number; money: number; balance: number; heart: number; dollar: number }
  /** Кармический хвост в принятой записи «середина-край-угол»: [луч D к центру (D + E), край луча, D]. Пример: 21-4-10, 18-9-9 */
  karmicTail: [number, number, number]
  /** Карта здоровья (чакры): физика — левая точка, энергия — правая, эмоции — их сумма */
  chakras: { name: string; physics: number; energy: number; emotions: number }[]
  chakraTotal: { physics: number; energy: number; emotions: number }
  /** Возрастная шкала: точка каждые 1.25 года от 0 до 78.75 */
  ageScale: { age: number; arcanum: number }[]
}
export function destinyMatrixFull(d: DateParts, method: 'digits' | 'minus22' = 'digits'): DestinyMatrixFull {
  const r = (n: number) => reduceArcana(n, method)
  const A = r(d.day), B = r(d.month), C = r(digitSum(d.year))
  const D = r(A + B + C), E = r(A + B + C + D)
  const F = r(A + B), G = r(B + C), H = r(C + D), I = r(D + A)
  const ray = (x: number) => { const mid = r(x + E); return { edge: r(x + mid), mid, inner: r(mid + E) } }
  const rays = { A: ray(A), B: ray(B), C: ray(C), D: ray(D), F: ray(F), G: ray(G), H: ray(H), I: ray(I) }
  const sky = r(B + D), earth = r(A + C), personal = r(sky + earth)
  const male = r(F + H), female = r(G + I), social = r(male + female)
  const spiritual = r(personal + social), planetary = r(social + spiritual)
  const love = r(D + E), money = r(C + E)
  const rows: [string, number, number][] = [
    ['Сахасрара', A, B], ['Аджна', rays.A.edge, rays.B.edge], ['Вишудха', rays.A.mid, rays.B.mid],
    ['Анахата', rays.A.inner, rays.B.inner], ['Манипура', E, E], ['Свадхистхана', rays.C.mid, rays.D.mid], ['Муладхара', C, D],
  ]
  const chakras = rows.map(([name, p, e]) => ({ name, physics: p, energy: e, emotions: r(p + e) }))
  const chakraTotal = { physics: r(chakras.reduce((s, c) => s + c.physics, 0)), energy: r(chakras.reduce((s, c) => s + c.energy, 0)), emotions: 0 }
  chakraTotal.emotions = r(chakraTotal.physics + chakraTotal.energy)
  // возрастная шкала: углы A(0) F(10) B(20) G(30) C(40) H(50) D(60) I(70) и снова A(80)
  const ring = [A, F, B, G, C, H, D, I, A]
  const ageScale: { age: number; arcanum: number }[] = []
  for (let k = 0; k < 8; k++) {
    const p0 = ring[k], p10 = ring[k + 1]
    const m5 = r(p0 + p10), m25 = r(p0 + m5), m75 = r(m5 + p10)
    const m125 = r(p0 + m25), m375 = r(m25 + m5), m625 = r(m5 + m75), m875 = r(m75 + p10)
    const base = k * 10
    ageScale.push(...[[0, p0], [1.25, m125], [2.5, m25], [3.75, m375], [5, m5], [6.25, m625], [7.5, m75], [8.75, m875]].map(([a, v]) => ({ age: base + a, arcanum: v })))
  }
  return { A, B, C, D, E, F, G, H, I, ancestralCenter: r(F + G + H + I), rays, purposes: { sky, earth, personal, male, female, social, spiritual, planetary }, channels: { love, money, balance: r(love + money), heart: r(r(love + money) + love), dollar: r(r(love + money) + money) }, karmicTail: [rays.D.mid, rays.D.edge, D], chakras, chakraTotal, ageScale }
}

/** Матрица пары: каждая точка — сумма соответствующих точек двух матриц, сведённая к аркану (по разбору 22energy.ru). */
export function destinyMatrixCouple(d1: DateParts, d2: DateParts, method: 'digits' | 'minus22' = 'digits') {
  const a = destinyMatrixFull(d1, method), b = destinyMatrixFull(d2, method)
  const r = (n: number) => reduceArcana(n, method)
  const k = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'] as const
  return Object.fromEntries(k.map((x) => [x, r(a[x] + b[x])])) as Record<typeof k[number], number>
}
