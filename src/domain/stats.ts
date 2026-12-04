// src/domain/stats.ts
// 式ごとの正解数・誤答数。a×b と b×a は同じ暗記内容なので a ≤ b に正規化したキーで管理する。
export type PairStat = {
  readonly correct: number
  readonly wrong: number
}

export type PairStats = Readonly<Record<string, PairStat>>

export type Weakness = 'none' | 'good' | 'fair' | 'weak'

export const EMPTY_STATS: PairStats = {}

export const pairKey = (a: number, b: number): string =>
  a <= b ? `${a}x${b}` : `${b}x${a}`

const isNonNegativeInteger = (v: unknown): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0

export const recordPairResult = (
  stats: PairStats,
  a: number,
  b: number,
  isCorrect: boolean,
): PairStats => {
  const key = pairKey(a, b)
  const prev = stats[key] ?? { correct: 0, wrong: 0 }
  return {
    ...stats,
    [key]: isCorrect
      ? { correct: prev.correct + 1, wrong: prev.wrong }
      : { correct: prev.correct, wrong: prev.wrong + 1 },
  }
}

/** pairKey が生成する正規形（a ≤ b の `AxB`）かどうか。 */
const isCanonicalPairKey = (key: string): boolean => {
  const m = /^(\d+)x(\d+)$/.exec(key)
  return m !== null && Number(m[1]) <= Number(m[2])
}

/** 保存データから形の正しいエントリだけを取り出す（壊れた値は捨てる）。 */
export const sanitizeStats = (value: unknown): PairStats => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return EMPTY_STATS
  const result: Record<string, PairStat> = {}
  for (const [key, stat] of Object.entries(value)) {
    if (!isCanonicalPairKey(key)) continue
    if (typeof stat !== 'object' || stat === null) continue
    const { correct, wrong } = stat as Record<string, unknown>
    if (isNonNegativeInteger(correct) && isNonNegativeInteger(wrong)) {
      result[key] = { correct, wrong }
    }
  }
  return result
}

const MAX_WEIGHT = 20

/** 出題の重み。誤答が多いほど大きく、正解が増えると下がる（最小 1）。 */
export const pairWeight = (stat: PairStat | undefined): number => {
  if (!stat) return 1
  return Math.min(MAX_WEIGHT, 1 + Math.max(0, 3 * stat.wrong - stat.correct))
}

/** 九九表の色付け用の苦手度。誤答率で判定する。 */
export const weakness = (stat: PairStat | undefined): Weakness => {
  if (!stat) return 'none'
  const attempts = stat.correct + stat.wrong
  if (attempts === 0) return 'none'
  if (stat.wrong === 0) return 'good'
  return stat.wrong / attempts >= 0.5 ? 'weak' : 'fair'
}
