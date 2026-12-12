/**
 * Книжные примеры из присланного набора эталонов (validate/etalons/*.csv): Чейро 1926, Декоз, Кэмпбелл 1931,
 * Баллиетт 1908, Александров, разборы метода Ладини. Здесь только случаи, где правило движка совпадает со школой
 * примера; расхождения школ разобраны в validate/etalons/REPORT.md.
 */
import { describe, it, expect } from 'vitest'
import { chaldeanName, cheiro, nameNumber, lifePath, pinnaclesAndChallenges, pythagoreanReport, attitudeNumber, psychomatrix, destinyMatrix, destinyMatrixFull, destinyMatrixCouple } from '../src/index.js'

const ch = (n: string) => { const r = chaldeanName(n); return [r.compound, r.single] }
describe('Чейро, Book of Numbers (1926): составное число имени', () => {
  it.each([
    ['John Smith', 17, 8], ['Lloyd George', 16, 7], ['David Lloyd George', 23, 5], ['George Washington', 11, 2],
    ['Melba', 15, 6], ['Nellie Melba', 10, 1], ['Dame Nellie Melba', 15, 6], ['Abraham Lincoln', 16, 7],
    ['Woodrow Wilson', 10, 1], ['Herbert Clark Hoover', 14, 5], ['Herbert Hoover', 12, 3], ['Franklin Delano Roosevelt', 22, 4],
    ['Napoleon Buonaparte', 10, 1], ['Napoleon Bonaparte', 13, 4], ['John C. Smith', 20, 2],
  ])('%s → %i/%i', (n, c, s) => expect(ch(n)).toEqual([c, s]))
  it('простое число имени и сочетание с числом рождения', () => {
    expect(cheiro('Abraham Lincoln', { year: 1809, month: 2, day: 12 })).toMatchObject({ birth: 3, combined: 10 })
    expect(cheiro('Warren G. Harding', { year: 1865, month: 11, day: 2 })).toMatchObject({ name: { single: 9 }, birth: 2, combined: 11 })
    expect(cheiro('Theodore Roosevelt', { year: 1858, month: 10, day: 27 })).toMatchObject({ name: { single: 9 }, birth: 9, combined: 18 })
    expect(cheiro('Calvin Coolidge', { year: 1872, month: 7, day: 4 })).toMatchObject({ name: { single: 7 }, birth: 4, combined: 11 })
    expect(cheiro('Woodrow Wilson', { year: 1856, month: 12, day: 28 }).birth).toBe(1)
    expect(cheiro('Franklin Delano Roosevelt', { year: 1882, month: 1, day: 30 }).birth).toBe(3)
    expect(cheiro('George Washington', { year: 1732, month: 2, day: 22 }).birth).toBe(4)
  })
})

describe('Декоз, Numerology: Key to Your Inner Self и worldnumerology.com', () => {
  const lp = (y: number, m: number, d: number) => lifePath({ year: y, month: m, day: d })
  it('жизненный путь', () => {
    expect(lp(1964, 12, 25)).toMatchObject({ value: 3, chain: [12, 3] })
    expect(lp(1948, 5, 29)).toMatchObject({ value: 11, chain: [38, 11] })
    expect(lp(1949, 5, 15).value).toBe(7)
    expect(lp(1990, 8, 12)).toMatchObject({ value: 3, karmicDebt: [] })   // год 1990 → 19 — не долг ЖП
    expect(lp(1983, 11, 22)).toMatchObject({ value: 9, chain: [36, 9] })
    expect(lp(1998, 10, 15)).toMatchObject({ value: 7, chain: [16, 7], karmicDebt: [16] })
  })
  it('пиннаклы 15.05.1949: 11, 11, 22, 1; первый до 29 лет', () => {
    const p = pinnaclesAndChallenges({ year: 1949, month: 5, day: 15 }).pinnacles
    expect(p.map((x) => x.number)).toEqual([11, 11, 22, 1])
    expect(p[0].toAge).toBe(29); expect(p[1].fromAge).toBe(29)
  })
  it('Thomas John Hancock: выражение 25/7, личность 14/5 (долг 14), душа 20/2', () => {
    const e = nameNumber('Thomas John Hancock', 'all'), p = nameNumber('Thomas John Hancock', 'consonants'), s = nameNumber('Thomas John Hancock', 'vowels')
    expect([e.chain[0], e.value]).toEqual([25, 7])
    expect([p.chain[0], p.value, p.karmicDebt]).toEqual([14, 5, [14]])
    expect(s.value).toBe(2)
    expect(nameNumber('John Hancock', 'vowels').value).toBe(4)
  })
  it('Tom Cruise (Thomas Cruise Mapother): выражение 31/4 без долга 13', () => {
    const e = nameNumber('Thomas Cruise Mapother', 'all')
    expect([e.chain[0], e.value, e.karmicDebt]).toEqual([31, 4, []])
  })
  it('число отношения 28.11: 39 → 12 → 3', () => expect(attitudeNumber({ year: 2000, month: 11, day: 28 }).value).toBe(3))
  it('правило Y: Mary, Bryan, первая Y в Sydney — гласные; Kay, Yolanda, вторая Y в Sydney — согласные', () => {
    const v = (n: string) => nameNumber(n, 'vowels').words[0].sum
    expect(v('Mary')).toBe(1 + 7); expect(v('Bryan')).toBe(7 + 1); expect(v('Sydney')).toBe(7 + 5)
    expect(v('Kay')).toBe(1); expect(v('Yolanda')).toBe(6 + 1 + 1)
  })
})

describe('Кэмпбелл, Your Days Are Numbered (1931)', () => {
  it('Amelia Clare Bronn: душа 19/1, «спящее я» 16/7, выражение 17/8', () => {
    const n = 'Amelia Clare Bronn'
    expect([nameNumber(n, 'vowels').chain[0], nameNumber(n, 'vowels').value]).toEqual([19, 1])
    expect([nameNumber(n, 'consonants').chain[0], nameNumber(n, 'consonants').value]).toEqual([16, 7])
    expect([nameNumber(n, 'all').chain[0], nameNumber(n, 'all').value]).toEqual([17, 8])
  })
  it('ЖП: Вашингтон 2 + 22 + 4 = 28 → 1 (без долга 13 от года), Гувер 11', () => {
    const w = lifePath({ year: 1732, month: 2, day: 22 })
    expect([w.parts!.month.value, w.parts!.day.value, w.parts!.year.value, w.chain[0], w.value, w.karmicDebt]).toEqual([2, 22, 4, 28, 1, []])
    expect(lifePath({ year: 1874, month: 8, day: 10 }).value).toBe(11)
  })
  it('псевдонимы: Sarah Bernhardt 11, Rosine Bernard 7, Mary Pickford 4, Gladys Smith 11', () => {
    expect(nameNumber('Sarah Bernhardt', 'all').value).toBe(11)
    expect(nameNumber('Rosine Bernard', 'all').value).toBe(7)
    expect(nameNumber('Sarah Bernhardt', 'vowels').value).toBe(8)
    expect(nameNumber('Rosine Bernard', 'vowels').value).toBe(8)
    expect(nameNumber('Mary Pickford', 'all').value).toBe(4)
    expect(nameNumber('Mary Pickford', 'vowels').value).toBe(5)
    expect(nameNumber('Gladys Smith', 'all').value).toBe(11)
  })
})

describe('Баллиетт, The Philosophy of Numbers (1908)', () => {
  it.each([['Henry Elder', 6], ['John', 2], ['Sarah', 2], ['Mary', 3], ['Patterson', 11], ['Jones', 9], ['William', 7], ['Bartlett', 8], ['George Frederick Handel', 9], ['Washington', 4], ['D. Y. Butcher', 7], ['David', 22]])(
    '%s → %i', (n, v) => expect(nameNumber(n as string, 'all').value).toBe(v))
  it('Washington: гласные a, o, i = 7; Henry Elder рожд. 17.01.1872 → 9; «духовный день рождения» 01.03.1883 → 6', () => {
    expect(nameNumber('Washington', 'vowels').value).toBe(7)
    expect(lifePath({ year: 1872, month: 1, day: 17 }).value).toBe(9)
    expect(lifePath({ year: 1883, month: 3, day: 1 }).value).toBe(6)
  })
})

describe('Александров, психоматрица', () => {
  it('15.04.1972: рабочие 29, 11, 27, 9; квадрат 1111, 4, 77 / 222, 5, — / —, —, 999', () => {
    const p = psychomatrix({ year: 1972, month: 4, day: 15 })
    expect(p.working).toEqual([29, 11, 27, 9])
    expect([1, 4, 7, 2, 5, 8, 3, 6, 9].map((k) => p.cellStrings[k])).toEqual(['1111', '4', '77', '222', '5', '—', '—', '—', '999'])
  })
  it('10.05.2000 (классика): 8, 8, 6, 6', () => expect(psychomatrix({ year: 2000, month: 5, day: 10 }).working).toEqual([8, 8, 6, 6]))
  it('09.01.2000: отрицательное третье число сохраняет знак и даёт предупреждение', () => {
    const p = psychomatrix({ year: 2000, month: 1, day: 9 })
    expect(p.working).toEqual([12, 3, -6, 6]); expect(p.warnings.length).toBe(1)
  })
})

describe('Матрица судьбы (метод Ладини): разборы с опубликованными числами', () => {
  const core = (y: number, m: number, d: number) => { const x = destinyMatrixFull({ year: y, month: m, day: d }); return [x.A, x.B, x.C, x.D, x.E, x.F, x.G, x.H, x.I] }
  it('24.11.1993', () => expect(core(1993, 11, 24)).toEqual([6, 11, 22, 12, 6, 17, 6, 7, 18]))
  it('18.04.1982', () => expect(core(1982, 4, 18)).toEqual([18, 4, 20, 6, 12, 22, 6, 8, 6]))
  it('28.05.1985', () => expect(core(1985, 5, 28)).toEqual([10, 5, 5, 20, 4, 15, 10, 7, 3]))
  it('пара 18.04.1982 + 28.05.1985', () => expect(destinyMatrixCouple({ year: 1982, month: 4, day: 18 }, { year: 1985, month: 5, day: 28 })).toEqual({ A: 10, B: 9, C: 7, D: 8, E: 16, F: 10, G: 16, H: 15, I: 9 }))
  it('01.05.1969 (Ладини): A..E = 1/5/7/13/8, родовые 6/12/20/14, центр рода 7, небо 18, земля 8, личное 8', () => {
    const m = destinyMatrix({ year: 1969, month: 5, day: 1 })
    expect([m.A, m.B, m.C, m.D, m.E]).toEqual([1, 5, 7, 13, 8])
    expect(m.ancestral).toEqual({ AB: 6, BC: 12, CD: 20, DA: 14 }); expect(m.ancestralCenter).toBe(7)
    expect([m.sky, m.earth, m.personalPurpose]).toEqual([18, 8, 8])
  })
  it('15.06.1985 (сайт Ладини, шаг 2): 8', () => expect(destinyMatrix({ year: 1985, month: 6, day: 15 }).D).toBe(8))
})

describe('Кармические долги — только из итоговых цепочек пяти основных чисел', () => {
  it('IVAN PETROV 15.07.1985: долгов нет (слово IVAN = 19 и зрелость 16 не считаются)', () => {
    expect(pythagoreanReport('IVAN PETROV', { year: 1985, month: 7, day: 15 }).karmicDebts).toEqual([])
  })
  it('01.01.1990: ЖП 3 без долга 19', () => expect(pythagoreanReport('ANNA', { year: 1990, month: 1, day: 1 }).karmicDebts).toEqual([]))
})
