// src/hooks/useStats.ts
import { useCallback, useMemo } from 'react'
import { useLocalStorage } from './useLocalStorage'
import { EMPTY_STATS, recordPairResult, sanitizeStats, type PairStats } from '../domain/stats'

export const STATS_STORAGE_KEY = 'kuku19:stats:v1'

export const useStats = () => {
  const [raw, setRaw] = useLocalStorage<unknown>(STATS_STORAGE_KEY, EMPTY_STATS)
  const stats = useMemo<PairStats>(() => sanitizeStats(raw), [raw])

  const recordPair = useCallback(
    (a: number, b: number, isCorrect: boolean) => {
      setRaw((prev: unknown) => recordPairResult(sanitizeStats(prev), a, b, isCorrect))
    },
    [setRaw],
  )

  return { stats, recordPair } as const
}
