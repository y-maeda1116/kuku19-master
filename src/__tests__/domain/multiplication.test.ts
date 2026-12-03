// src/__tests__/domain/multiplication.test.ts
import { describe, it, expect } from 'vitest'
import { EMPTY_STATS, pairKey, recordPairResult } from '../../domain/stats'
import { MIN_FACTOR, MAX_FACTOR, generateProblem, createProblem } from '../../domain/multiplication'

describe('multiplication domain', () => {
  it('範囲定数は11〜19', () => {
    expect(MIN_FACTOR).toBe(11)
    expect(MAX_FACTOR).toBe(19)
  })

  it('createProblem は a*b の答えを持つ', () => {
    expect(createProblem(12, 13)).toEqual({ a: 12, b: 13, answer: 156 })
  })

  it('generateProblem は範囲内の因子を生成する', () => {
    let seed = 0
    const rng = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648
      return seed / 2147483648
    }
    for (let i = 0; i < 50; i++) {
      const p = generateProblem(rng)
      expect(p.a).toBeGreaterThanOrEqual(MIN_FACTOR)
      expect(p.a).toBeLessThanOrEqual(MAX_FACTOR)
      expect(p.b).toBeGreaterThanOrEqual(MIN_FACTOR)
      expect(p.b).toBeLessThanOrEqual(MAX_FACTOR)
      expect(p.answer).toBe(p.a * p.b)
    }
  })

  it('rng が同じなら同じ問題を返す', () => {
    const fixed = () => 0.5
    expect(generateProblem(fixed)).toEqual(generateProblem(fixed))
  })
})

const makeRng = (seed: number) => () => {
  seed = (seed * 1103515245 + 12345) % 2147483648
  return seed / 2147483648
}

describe('generateProblem: 重み付けと重複回避', () => {
  it('a ≤ b に正規化した式は 45 通りで、表示順は入れ替わる', () => {
    const rng = makeRng(1)
    const keys = new Set<string>()
    let swapped = false
    for (let i = 0; i < 3000; i++) {
      const p = generateProblem(rng)
      keys.add(pairKey(p.a, p.b))
      if (p.a > p.b) swapped = true
    }
    expect(keys.size).toBe(45)
    expect(swapped).toBe(true)
  })

  it('誤答の多い式は、そうでない式より出題されやすい', () => {
    const stats = recordPairResult(recordPairResult(EMPTY_STATS, 13, 17, false), 17, 13, false)
    const rng = makeRng(42)
    let weak = 0
    let normal = 0
    for (let i = 0; i < 5000; i++) {
      const p = generateProblem(rng, stats)
      if (pairKey(p.a, p.b) === '13x17') weak++
      if (pairKey(p.a, p.b) === '12x15') normal++
    }
    expect(weak).toBeGreaterThan(normal * 3)
  })

  it('誤答の履歴がなければ偏らない（stats 空と同等）', () => {
    const rng = makeRng(7)
    const counts = new Map<string, number>()
    for (let i = 0; i < 9000; i++) {
      const p = generateProblem(rng, EMPTY_STATS)
      counts.set(pairKey(p.a, p.b), (counts.get(pairKey(p.a, p.b)) ?? 0) + 1)
    }
    for (const c of counts.values()) {
      expect(c).toBeGreaterThan(100)
      expect(c).toBeLessThan(300)
    }
  })

  it('直前と同じ式（a×b と b×a を含む）は連続しない', () => {
    const rng = makeRng(99)
    let prev = generateProblem(rng)
    for (let i = 0; i < 2000; i++) {
      const next = generateProblem(rng, EMPTY_STATS, prev)
      expect(pairKey(next.a, next.b)).not.toBe(pairKey(prev.a, prev.b))
      prev = next
    }
  })

  it('誤答が極端に多い式でも、直前なら出題されない', () => {
    let stats = EMPTY_STATS
    for (let i = 0; i < 10; i++) stats = recordPairResult(stats, 11, 19, false)
    const rng = makeRng(3)
    for (let i = 0; i < 500; i++) {
      const p = generateProblem(rng, stats, { a: 19, b: 11 })
      expect(pairKey(p.a, p.b)).not.toBe('11x19')
    }
  })
})
