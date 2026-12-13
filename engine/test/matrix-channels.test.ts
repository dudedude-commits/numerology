import { describe, it, expect } from 'vitest'
import { destinyMatrixFull } from '../src/index.js'

describe('матрица судьбы: хвост и каналы', () => {
  it('кармический хвост записан как середина-край-угол: край = середина + угол', () => {
    const x = destinyMatrixFull({ year: 1990, month: 5, day: 14 })
    const [mid, edge, d] = x.karmicTail
    expect(d).toBe(x.D)
    expect(mid).toBe(x.rays.D.mid)
    expect(edge).toBe(x.rays.D.edge)
  })
  it('центры каналов считаются от точки равновесия', () => {
    for (const dt of [{ year: 1960, month: 3, day: 8 }, { year: 1985, month: 12, day: 31 }, { year: 2001, month: 7, day: 19 }]) {
      const x = destinyMatrixFull(dt)
      const r = (n: number) => { while (n > 22) n = String(n).split('').reduce((a, c) => a + Number(c), 0); return n }
      expect(x.channels.balance).toBe(r(x.channels.love + x.channels.money))
      expect(x.channels.heart).toBe(r(x.channels.balance + x.channels.love))
      expect(x.channels.dollar).toBe(r(x.channels.balance + x.channels.money))
    }
  })
})
