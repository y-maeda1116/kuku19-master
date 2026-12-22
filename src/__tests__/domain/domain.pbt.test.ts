// プロパティベーステスト（fast-check）。
// 別途の検証で確かめた性質を、実装そのものに対して繰り返し確かめる。
import { describe, expect, it } from 'vitest'
import * as fc from 'fast-check'
import { MAX_RECENT, recordAnswer, type ScoreState } from '../../domain/scoring'
import {
  pairKey,
  pairWeight,
  recordPairResult,
  weakness,
  type PairStat,
  type PairStats,
  type Weakness,
} from '../../domain/stats'
import { generateProblem, MAX_FACTOR, MIN_FACTOR } from '../../domain/multiplication'

const NUM_RUNS = 500

// 境界（重み 19/20/21 の手前後、誤答率ちょうど 0.5、0 回）を混ぜた件数
const count = fc.oneof(
  { weight: 3, arbitrary: fc.integer({ min: 0, max: 12 }) },
  { weight: 2, arbitrary: fc.integer({ min: 0, max: 100 }) },
  { weight: 1, arbitrary: fc.integer({ min: 0, max: 1_000_000 }) },
)
const stat: fc.Arbitrary<PairStat> = fc.record({ correct: count, wrong: count })
// 重みの上限（19・20・21）と誤答率 0.5 の境界を狙った組
const edgeStat: fc.Arbitrary<PairStat> = fc
  .tuple(fc.integer({ min: 0, max: 8 }), fc.integer({ min: -2, max: 2 }), fc.constantFrom('w20', 'half'))
  .map(([w, d, kind]) =>
    kind === 'w20'
      ? { wrong: w, correct: Math.max(0, 3 * w - 19 + d) }
      : { wrong: w, correct: Math.max(0, w + d) },
  )
const anyStat = fc.oneof({ weight: 3, arbitrary: stat }, { weight: 2, arbitrary: edgeStat })

const factor = fc.integer({ min: MIN_FACTOR, max: MAX_FACTOR })
const anyInt = fc.oneof(factor, fc.integer({ min: 0, max: 30 }), fc.integer({ min: -5, max: 100 }))

describe('pairKey / recordPairResult', () => {
  it('a×b と b×a は同じキーで、小さい方が先', () => {
    fc.assert(
      fc.property(anyInt, anyInt, (a, b) => {
        expect(pairKey(a, b)).toBe(pairKey(b, a))
        expect(pairKey(a, b)).toBe(`${Math.min(a, b)}x${Math.max(a, b)}`)
      }),
      { numRuns: NUM_RUNS },
    )
  })

  it('記録も a×b と b×a で同じ結果になる', () => {
    fc.assert(
      fc.property(factor, factor, fc.boolean(), anyStat, (a, b, ok, s) => {
        const stats: PairStats = { [pairKey(a, b)]: s }
        expect(recordPairResult(stats, a, b, ok)).toEqual(recordPairResult(stats, b, a, ok))
      }),
      { numRuns: NUM_RUNS },
    )
  })
})

// モデル（素朴な書き方）
const modelWeight = (c: number, w: number): number => Math.min(20, 1 + Math.max(0, 3 * w - c))
const modelWeakness = (c: number, w: number): Weakness => {
  if (c + w === 0) return 'none'
  if (w === 0) return 'good'
  return 2 * w >= c + w ? 'weak' : 'fair'
}
const rank: Record<Weakness, number> = { none: 0, good: 1, fair: 2, weak: 3 }

describe('pairWeight', () => {
  it('モデルと一致し、1〜20 に収まる', () => {
    fc.assert(
      fc.property(anyStat, (s) => {
        const w = pairWeight(s)
        expect(w).toBe(modelWeight(s.correct, s.wrong))
        expect(w).toBeGreaterThanOrEqual(1)
        expect(w).toBeLessThanOrEqual(20)
      }),
      { numRuns: NUM_RUNS },
    )
    expect(pairWeight(undefined)).toBe(1)
  })

  it('誤答が増えると下がらず、正解が増えると上がらない', () => {
    fc.assert(
      fc.property(anyStat, (s) => {
        expect(pairWeight(s)).toBeLessThanOrEqual(pairWeight({ ...s, wrong: s.wrong + 1 }))
        expect(pairWeight({ ...s, correct: s.correct + 1 })).toBeLessThanOrEqual(pairWeight(s))
      }),
      { numRuns: NUM_RUNS },
    )
  })
})

describe('weakness', () => {
  it('モデルと一致する', () => {
    fc.assert(
      fc.property(anyStat, (s) => {
        expect(weakness(s)).toBe(modelWeakness(s.correct, s.wrong))
      }),
      { numRuns: NUM_RUNS },
    )
    expect(weakness(undefined)).toBe('none')
  })

  it('一度でも答えた後は、誤答が増えても苦手度は悪くならない（逆には動かない）', () => {
    fc.assert(
      fc.property(anyStat, (s) => {
        fc.pre(s.correct + s.wrong > 0)
        expect(rank[weakness(s)]).toBeLessThanOrEqual(rank[weakness({ ...s, wrong: s.wrong + 1 })])
      }),
      { numRuns: NUM_RUNS },
    )
  })
})

describe('recordAnswer', () => {
  const comboAndBest = fc.oneof(
    fc.integer({ min: 0, max: 15 }),
    fc.integer({ min: 0, max: 1_000_000 }),
  )
  // 保存データが壊れていても（11 件以上・コンボ > 最高）、1 回答えれば守られる
  const anyState: fc.Arbitrary<ScoreState> = fc.record({
    recent: fc.array(fc.boolean(), { maxLength: 25 }),
    combo: comboAndBest,
    bestCombo: comboAndBest,
  })
  const answers = fc.array(fc.boolean(), { maxLength: 40 })

  it('1 回答えた後は、前の状態によらず直近 10 件以下・コンボ ≤ 最高コンボ', () => {
    fc.assert(
      fc.property(anyState, fc.boolean(), (s, ok) => {
        const next = recordAnswer(s, ok)
        expect(next.recent.length).toBeLessThanOrEqual(MAX_RECENT)
        expect(next.combo).toBeLessThanOrEqual(next.bestCombo)
        expect(next.bestCombo).toBeGreaterThanOrEqual(s.bestCombo)
        expect(next.recent[next.recent.length - 1]).toBe(ok)
        expect(next.combo).toBe(ok ? s.combo + 1 : 0)
      }),
      { numRuns: NUM_RUNS },
    )
  })

  it('何回続けても守られ、直近は末尾 10 件のモデルと一致する', () => {
    fc.assert(
      fc.property(answers, (list) => {
        let s: ScoreState = { recent: [], combo: 0, bestCombo: 0 }
        let combo = 0
        let best = 0
        list.forEach((ok, i) => {
          s = recordAnswer(s, ok)
          combo = ok ? combo + 1 : 0
          best = Math.max(best, combo)
          expect(s.recent).toEqual(list.slice(Math.max(0, i + 1 - 10), i + 1))
          expect(s.combo).toBe(combo)
          expect(s.bestCombo).toBe(best)
        })
      }),
      { numRuns: NUM_RUNS },
    )
  })
})

describe('generateProblem（重み付き出題）', () => {
  const D = 2 ** 20
  // 乱数は 2^-20 刻み（重みの合計との積が厳密に計算できる）。0 と最大値を多めに混ぜる
  const r1 = fc.oneof(
    { weight: 4, arbitrary: fc.integer({ min: 0, max: D - 1 }).map((m) => m / D) },
    { weight: 1, arbitrary: fc.constantFrom(0, (D - 1) / D) },
  )
  const r2 = fc.constantFrom(0, 0.25, 0.4999999, 0.5, 0.5000001, 0.99)
  const statsArb: fc.Arbitrary<PairStats> = fc
    .array(
      fc.tuple(factor, factor, anyStat),
      { maxLength: 30 },
    )
    .map((entries) => Object.fromEntries(entries.map(([a, b, s]) => [pairKey(a, b), s])))
  const previousArb = fc.option(
    fc.oneof(
      fc.record({ a: factor, b: factor }),
      fc.record({ a: fc.integer({ min: 0, max: 30 }), b: fc.integer({ min: 0, max: 30 }) }),
    ),
    { nil: undefined },
  )

  type P = { a: number; b: number }
  const modelCandidates = (previous?: P): P[] => {
    const list: P[] = []
    for (let a = 11; a <= 19; a++) for (let b = a; b <= 19; b++) list.push({ a, b })
    return list.filter((p) => !(previous && pairKey(p.a, p.b) === pairKey(previous.a, previous.b)))
  }
  const seq = (...values: number[]) => {
    let i = 0
    return () => values[i++ % values.length]
  }

  it('区間モデルと一致する（roll が [前までの合計, +重み) にある候補が選ばれ、表示順は rng で決まる）', () => {
    fc.assert(
      fc.property(r1, r2, statsArb, previousArb, (x, y, stats, previous) => {
        const cands = modelCandidates(previous)
        
        // 記録なしは重み 1（correct=0, wrong=0 と同じ）
        const weights = cands.map((p) => {
          const s = stats[pairKey(p.a, p.b)] ?? { correct: 0, wrong: 0 }
          return modelWeight(s.correct, s.wrong)
        })
        const total = weights.reduce((a, b) => a + b, 0)
        // 整数で厳密に比べる: x = m / D なので roll = m * total / D
        const m = x * D
        let idx = -1
        let acc = 0
        for (let i = 0; i < cands.length; i++) {
          if (m * total < (acc + weights[i]) * D) {
            idx = i
            break
          }
          acc += weights[i]
        }
        expect(idx).toBeGreaterThanOrEqual(0) // 0 ≤ roll < 合計 なら必ず止まる
        const got = generateProblem(seq(x, y), stats, previous)
        const exp = cands[idx]
        const swapped = !(y < 0.5)
        expect(got).toEqual({
          a: swapped ? exp.b : exp.a,
          b: swapped ? exp.a : exp.b,
          answer: exp.a * exp.b,
        })
      }),
      { numRuns: NUM_RUNS },
    )
  })

  it('区間の境界ちょうど（roll が整数）でも、モデルどおり次の候補に移る', () => {
    fc.assert(
      fc.property(fc.nat(), statsArb, previousArb, fc.nat(), (seed, stats, previous, k) => {
        const cands = modelCandidates(previous)
        const weights = cands.map((p) => pairWeight(stats[pairKey(p.a, p.b)]))
        const total = weights.reduce((a, b) => a + b, 0)
        const n = (seed * 7 + k) % total
        const x = n / total
        fc.pre(x * total === n) // 浮動小数点で厳密に n になる場合だけ
        let acc = 0
        let idx = 0
        while (acc + weights[idx] <= n) acc += weights[idx++]
        const got = generateProblem(seq(x, 0), stats, previous)
        expect(got.a).toBe(cands[idx].a)
        expect(got.b).toBe(cands[idx].b)
      }),
      { numRuns: NUM_RUNS },
    )
  })

  it('直前の式は（a×b でも b×a でも）出ない。範囲外の式だけが出ることもない', () => {
    fc.assert(
      fc.property(fc.array(fc.double({ min: 0, max: 1, maxExcluded: true, noNaN: true }), { minLength: 2, maxLength: 8 }), statsArb, previousArb, (rs, stats, previous) => {
        const got = generateProblem(seq(...rs), stats, previous)
        for (const v of [got.a, got.b]) {
          expect(v).toBeGreaterThanOrEqual(MIN_FACTOR)
          expect(v).toBeLessThanOrEqual(MAX_FACTOR)
        }
        expect(got.answer).toBe(got.a * got.b)
        if (previous) expect(pairKey(got.a, got.b)).not.toBe(pairKey(previous.a, previous.b))
      }),
      { numRuns: NUM_RUNS },
    )
  })

  it('どの式も選ばれうる（重みが最大でも最小でも、全 45 組、直前を除けば 44 組）', () => {
    fc.assert(
      fc.property(statsArb, previousArb, (stats, previous) => {
        const cands = modelCandidates(previous)
        const weights = cands.map((p) => pairWeight(stats[pairKey(p.a, p.b)]))
        const total = weights.reduce((a, b) => a + b, 0)
        // 各候補の区間の先頭と、末尾の 1 つ手前の整数（roll）を狙う
        const seen = new Set<string>()
        let acc = 0
        cands.forEach((p, i) => {
          for (const n of [acc, acc + weights[i] - 1]) {
            const x = n / total
            if (x * total !== n) continue
            const got = generateProblem(seq(x, 0), stats, previous)
            expect(pairKey(got.a, got.b)).toBe(pairKey(p.a, p.b))
            seen.add(pairKey(p.a, p.b))
          }
          acc += weights[i]
        })
        expect(seen.size).toBeGreaterThan(cands.length / 2)
      }),
      { numRuns: 200 },
    )
  })

  it('rng が 1 に近くても（浮動小数の丸め）、範囲内のどれかが返る', () => {
    const nearOne = 1 - Number.EPSILON / 2
    const cases: PairStats[] = [{}, { '11x11': { correct: 0, wrong: 100 } }]
    for (const stats of cases) {
      const got = generateProblem(seq(nearOne, 0), stats)
      expect(got.a).toBeGreaterThanOrEqual(MIN_FACTOR)
      expect(got.b).toBeLessThanOrEqual(MAX_FACTOR)
    }
  })
})
