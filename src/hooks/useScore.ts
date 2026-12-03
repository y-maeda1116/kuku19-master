// src/hooks/useScore.ts
import { useCallback } from 'react'
import { useLocalStorage } from './useLocalStorage'
import { INITIAL_SCORE, isScoreState, recordAnswer, type ScoreState } from '../domain/scoring'

export const SCORE_STORAGE_KEY = 'kuku19:score:v1'

export const useScore = () => {
  const [score, setScore] = useLocalStorage<ScoreState>(
    SCORE_STORAGE_KEY,
    INITIAL_SCORE,
    isScoreState,
  )

  const record = useCallback(
    (isCorrect: boolean) => {
      setScore((prev) => recordAnswer(prev, isCorrect))
    },
    [setScore],
  )

  return { score, record } as const
}
