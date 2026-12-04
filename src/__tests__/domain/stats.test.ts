import { describe, it, expect } from 'vitest'
import {
  EMPTY_STATS,
  pairKey,
  pairWeight,
  recordPairResult,
  sanitizeStats,
  weakness,
} from '../../domain/stats'

describe('stats domain', () => {
  it('pairKey は a×b と b×a で同じキーになる', () => {
    expect(pairKey(13, 17)).toBe('13x17')
    expect(pairKey(17, 13)).toBe('13x17')
  })

  it('recordPairResult は正解・誤答を式ごとに数え、元の値を変更しない', () => {
    const s1 = recordPairResult(EMPTY_STATS, 12, 15, true)
    const s2 = recordPairResult(s1, 15, 12, false)
    expect(s2['12x15']).toEqual({ correct: 1, wrong: 1 })
    expect(s1['12x15']).toEqual({ correct: 1, wrong: 0 })
    expect(EMPTY_STATS).toEqual({})
  })

  it('pairWeight は誤答で増え、正解で下がり、1 未満・上限超えにならない', () => {
    expect(pairWeight(undefined)).toBe(1)
    expect(pairWeight({ correct: 0, wrong: 1 })).toBe(4)
    expect(pairWeight({ correct: 3, wrong: 1 })).toBe(1)
    expect(pairWeight({ correct: 100, wrong: 0 })).toBe(1)
    expect(pairWeight({ correct: 0, wrong: 1000 })).toBe(20)
  })

  it('weakness は誤答率で段階分けする', () => {
    expect(weakness(undefined)).toBe('none')
    expect(weakness({ correct: 0, wrong: 0 })).toBe('none')
    expect(weakness({ correct: 3, wrong: 0 })).toBe('good')
    expect(weakness({ correct: 3, wrong: 1 })).toBe('fair')
    expect(weakness({ correct: 1, wrong: 1 })).toBe('weak')
  })

  it('sanitizeStats は不正な値・エントリを捨てる', () => {
    expect(sanitizeStats(null)).toEqual({})
    expect(sanitizeStats('x')).toEqual({})
    expect(sanitizeStats([1, 2])).toEqual({})
    expect(
      sanitizeStats({
        '12x13': { correct: 2, wrong: 1 },
        '12x14': { correct: -1, wrong: 0 },
        '12x15': { correct: 1 },
        '12x16': null,
      }),
    ).toEqual({ '12x13': { correct: 2, wrong: 1 } })
  })

  it('sanitizeStats は pairKey の形式でないキーを捨てる', () => {
    const ok = { correct: 1, wrong: 1 }
    expect(
      sanitizeStats(
        JSON.parse(
          '{"12x13":{"correct":1,"wrong":1},"13x12":{"correct":1,"wrong":1},"abc":{"correct":1,"wrong":1},"12x":{"correct":1,"wrong":1},"x12":{"correct":1,"wrong":1},"12x13x14":{"correct":1,"wrong":1},"-1x2":{"correct":1,"wrong":1},"__proto__":{"correct":1,"wrong":1}}',
        ),
      ),
    ).toEqual({ '12x13': ok })
  })
})
