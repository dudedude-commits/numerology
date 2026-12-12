import { describe, it, expect } from 'vitest'
import { pythagoreanReport, lifePath, personalYear, personalMonth, universalYear, pinnaclesAndChallenges } from '../src/numerology/pythagorean.js'
import { chaldeanName, vedic, kuaNumber, psychomatrix, destinyMatrix, loShu } from '../src/numerology/schools.js'
import { reduce, reduceArcana } from '../src/numerology/core.js'
import { transliterateICAO } from '../src/numerology/alphabets.js'
const D = { year: 1985, month: 7, day: 15 }

describe('Эталон из базы знаний: IVAN PETROV, 15.07.1985', () => {
  const r = pythagoreanReport('IVAN PETROV', D)
  it('жизненный путь 9', () => expect(r.lifePath.value).toBe(9))
  it('выражение 7 (IVAN 19→1, PETROV 33)', () => { expect(r.expression.value).toBe(7); expect(r.expression.words.map((w) => w.reduced)).toEqual([1, 33]) })
  it('душа 3, личность 4, зрелость 7', () => { expect(r.soulUrge.value).toBe(3); expect(r.personality.value).toBe(4); expect(r.maturity.value).toBe(7) })
  it('кармические уроки 3 и 8; кармических долгов у пяти основных чисел нет (ревью: IVAN = 19 и зрелость 16 — не долги)', () => { expect(r.karmicLessons).toEqual([3, 8]); expect(r.karmicDebts).toEqual([]); expect(r.expression.words.find((w) => w.text === 'IVAN')!.karmicDebt).toEqual([19]) })
  it('скрытая страсть — ничья 4, 5, 9', () => expect(r.hiddenPassion).toEqual([4, 5, 9]))
  it('пиннаклы 4, 11, 6, 3; вызовы 1, 1, 0, 2; периоды до 27, 28–36, 37–45, 46+', () => {
    const p = r.pinnacles
    expect(p.map((x) => x.number)).toEqual([4, 11, 6, 3]); expect(p.map((x) => x.challenge)).toEqual([1, 1, 0, 2])
    expect(p.map((x) => x.toAge)).toEqual([27, 36, 45, null])
  })
  it('целостность душа + личность = выражение', () => expect(r.integrityOk).toBe(true))
  it('личный год 2027 = 6, универсальный 2027 → 11 → 2 (циклы однозначные, как у Декоза)', () => { expect(personalYear(D, 2027).value).toBe(6); expect(universalYear(2027)).toBe(2) })
  it('личный год 02.01 в 2024 = 2, с опцией cycleMasters = 11', () => { expect(personalYear({ year: 1990, month: 1, day: 2 }, 2024).value).toBe(2); expect(personalYear({ year: 1990, month: 1, day: 2 }, 2024, { cycleMasters: [11, 22] }).value).toBe(11) })
  it('личный месяц сводит номер месяца: год 9 + ноябрь (11 → 2) = 11 → 2', () => { expect(personalMonth(9, 11)).toBe(2) })
})
describe('Русская таблица: ИВАН ПЕТРОВ', () => {
  it('ИВАН 11, ПЕТРОВ 35→8, выражение 1', () => {
    const r = pythagoreanReport('ИВАН ПЕТРОВ', D)
    expect(r.expression.words.map((w) => [w.sum, w.reduced])).toEqual([[11, 11], [35, 8]])
    expect(r.expression.value).toBe(1)
  })
  it('Ё = 7, с опцией Ё→Е = 6', () => {
    expect(pythagoreanReport('ЁЖ', D).expression.words[0].sum).toBe(15)
    expect(pythagoreanReport('ЁЖ', D, { yoAsYe: true }).expression.words[0].sum).toBe(14)
  })
})
describe('Расхождения школ', () => {
  it('29.02.1980: по компонентам 22, суммой цифр 4', () => {
    expect(lifePath({ year: 1980, month: 2, day: 29 }).value).toBe(22)
    expect(lifePath({ year: 1980, month: 2, day: 29 }, { lifePathMethod: 'allDigits' }).value).toBe(4)
  })
  it('арканы: 27 → 9 суммой цифр, → 5 вычитанием 22', () => { expect(reduceArcana(27)).toBe(9); expect(reduceArcana(27, 'minus22')).toBe(5) })
  it('мастер-числа сохраняются', () => { expect(reduce(29).value).toBe(11); expect(reduce(1984).chain).toEqual([1984, 22]) })
})
describe('Халдейская, ведическая, Куа, Ло Шу', () => {
  it('Чейро: IVAN 13 → 4 + PETROV 32 → 5 = 9 (слова сводятся по отдельности; сырой итог 45 — в rawTotal)', () => { const c = chaldeanName('IVAN PETROV'); expect([c.compound, c.single, c.rawTotal]).toEqual([9, 9, 45]) })
  it('муланк 6, бхагьянк 9', () => { const v = vedic(D); expect([v.mulank, v.bhagyank]).toEqual([6, 9]) })
  it('Куа 1985: мужчина 6, женщина 9', () => { expect(kuaNumber(1985, 'male').kua).toBe(6); expect(kuaNumber(1985, 'female').kua).toBe(9) })
  it('Куа 2001 (формула 2000-х): мужчина 8, женщина 7', () => { expect(kuaNumber(2001, 'male').kua).toBe(8); expect(kuaNumber(2001, 'female').kua).toBe(7) })
  it('Куа: 5 заменяется на 2 у мужчин и 8 у женщин', () => {
    for (let y = 1900; y < 2100; y++) { expect(kuaNumber(y, 'male').kua).not.toBe(5); expect(kuaNumber(y, 'female').kua).not.toBe(5) }
  })
  it('до Личунь — предыдущий год', () => expect(kuaNumber(1985, 'male', true).solarYear).toBe(1984))
  it('Ло Шу: пустые 2, 3, 4, 6', () => expect(loShu(D).missing).toEqual([2, 3, 4, 6]))
})
describe('Психоматрица Александрова', () => {
  const p = psychomatrix(D)
  it('рабочие числа 36, 9, 34, 7', () => expect(p.working).toEqual([36, 9, 34, 7]))
  it('ячейки 11 — 33 4 55 6 77 8 99', () => expect(Object.values(p.cellStrings)).toEqual(['11', '—', '33', '4', '55', '6', '77', '8', '99']))
  it('инвариант: сумма ячеек = число ненулевых цифр', () => {
    for (let y = 1900; y <= 2030; y += 7) for (let m = 1; m <= 12; m += 5) for (let d = 1; d <= 28; d += 9) {
      const q = psychomatrix({ year: y, month: m, day: d })
      const digits = `${String(d).padStart(2, '0')}${String(m).padStart(2, '0')}${y}${q.working.map((x) => Math.abs(x)).join('')}`.split('').filter((c) => c !== '0').length
      expect(Object.values(q.cells).reduce((a, b) => a + b, 0)).toBe(digits)
    }
  })
})
describe('Матрица судьбы', () => {
  const m = destinyMatrix(D)
  it('A15 B7 C5 D9 E9', () => expect([m.A, m.B, m.C, m.D, m.E]).toEqual([15, 7, 5, 9, 9]))
  it('родовые 22, 12, 14, 6; небо 16, земля 20, предназначение 9', () => {
    expect(Object.values(m.ancestral)).toEqual([22, 12, 14, 6]); expect([m.sky, m.earth, m.personalPurpose]).toEqual([16, 20, 9])
  })
  it('все арканы в 1..22 на всех датах 1900–2030', () => {
    for (let y = 1900; y <= 2030; y++) for (let mo = 1; mo <= 12; mo++) for (const d of [1, 9, 19, 22, 23, 29, 31]) {
      const x = destinyMatrix({ year: y, month: mo, day: d })
      for (const v of [x.A, x.B, x.C, x.D, x.E, x.sky, x.earth, x.personalPurpose, ...Object.values(x.ancestral)]) { expect(v).toBeGreaterThanOrEqual(1); expect(v).toBeLessThanOrEqual(22) }
    }
  })
})
describe('Инварианты пифагорейской системы', () => {
  it('душа + личность ≡ выражение (mod 9) на случайных именах', () => {
    const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < 500; i++) {
      const name = Array.from({ length: 3 }, () => Array.from({ length: 3 + Math.floor(rnd() * 6) }, () => L[Math.floor(rnd() * 26)]).join('')).join(' ')
      expect(pythagoreanReport(name, D).integrityOk).toBe(true)
    }
  })
  it('транслитерация ICAO: ЩУКИНА ЮЛИЯ → SHCHUKINA IULIIA', () => expect(transliterateICAO('Щукина Юлия')).toBe('SHCHUKINA IULIIA'))
  it('пиннаклы для ЖП 11 используют 36 − 2', () => { const p = pinnaclesAndChallenges({ year: 2000, month: 8, day: 1 }); expect(p.pinnacles[0].toAge).toBe(36 - 2) })
})
