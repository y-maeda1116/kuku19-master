// src/domain/multiplication.ts
import { EMPTY_STATS, pairKey, pairWeight, type PairStats } from './stats'

export const MIN_FACTOR = 11
export const MAX_FACTOR = 19

export type QuizProblem = {
  readonly a: number
  readonly b: number
  readonly answer: number
}

export type Rng = () => number

export const createProblem = (a: number, b: number): QuizProblem => ({
  a,
  b,
  answer: a * b,
})

type Pair = { readonly a: number; readonly b: number }

const allPairs: ReadonlyArray<Pair> = (() => {
  const pairs: Pair[] = []
  for (let a = MIN_FACTOR; a <= MAX_FACTOR; a++) {
    for (let b = a; b <= MAX_FACTOR; b++) pairs.push({ a, b })
  }
  return pairs
})()

/**
 * 問題を生成する。
 * - a×b と b×a は同じ式として扱い、a ≤ b の組から選ぶ（表示順だけ rng で入れ替える）
 * - 誤答の多い式ほど出やすい（stats による重み付け）
 * - previous と同じ式は除外する
 */
export const generateProblem = (
  rng: Rng = Math.random,
  stats: PairStats = EMPTY_STATS,
  previous?: Pair,
): QuizProblem => {
  const previousKey = previous ? pairKey(previous.a, previous.b) : null
  const candidates = allPairs.filter((p) => pairKey(p.a, p.b) !== previousKey)
  const weights = candidates.map((p) => pairWeight(stats[pairKey(p.a, p.b)]))
  const total = weights.reduce((sum, w) => sum + w, 0)

  let roll = rng() * total
  let chosen = candidates[candidates.length - 1]
  for (let i = 0; i < candidates.length; i++) {
    roll -= weights[i]
    if (roll < 0) {
      chosen = candidates[i]
      break
    }
  }

  return rng() < 0.5 ? createProblem(chosen.a, chosen.b) : createProblem(chosen.b, chosen.a)
}
