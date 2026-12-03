// src/domain/scoring.ts
export const MAX_RECENT = 10

export type ScoreState = {
  readonly recent: ReadonlyArray<boolean>
  readonly combo: number
  readonly bestCombo: number
}

export const INITIAL_SCORE: ScoreState = {
  recent: [],
  combo: 0,
  bestCombo: 0,
}

export const recordAnswer = (state: ScoreState, isCorrect: boolean): ScoreState => {
  const recent = [...state.recent, isCorrect].slice(-MAX_RECENT)
  const combo = isCorrect ? state.combo + 1 : 0
  const bestCombo = Math.max(state.bestCombo, combo)
  return { recent, combo, bestCombo }
}

export const accuracy = (state: ScoreState): number => {
  if (state.recent.length === 0) return 0
  const correct = state.recent.filter(Boolean).length
  return Math.round((correct / state.recent.length) * 100)
}

const isNonNegativeInteger = (v: unknown): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0

export const isScoreState = (value: unknown): value is ScoreState => {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return (
    Array.isArray(v.recent) &&
    v.recent.every((r) => typeof r === 'boolean') &&
    isNonNegativeInteger(v.combo) &&
    isNonNegativeInteger(v.bestCombo)
  )
}
