// src/hooks/useQuiz.ts
import { useCallback, useEffect, useRef, useState } from 'react'
import { generateProblem, type QuizProblem } from '../domain/multiplication'
import { EMPTY_STATS, type PairStats } from '../domain/stats'

export type QuizPhase = 'answering' | 'revealed'

const MAX_DIGITS = 3

/** 正解時に次の問題へ自動で進むまでの待ち時間（ミリ秒） */
export const AUTO_ADVANCE_MS = 800

export const useQuiz = (
  onJudged?: (isCorrect: boolean, problem: QuizProblem) => void,
  stats: PairStats = EMPTY_STATS,
) => {
  const statsRef = useRef(stats)
  useEffect(() => {
    statsRef.current = stats
  }, [stats])

  const [problem, setProblem] = useState<QuizProblem>(() => generateProblem(Math.random, stats))
  const [phase, setPhase] = useState<QuizPhase>('answering')
  const [userAnswer, setUserAnswer] = useState('')
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null)

  const inputDigit = useCallback(
    (digit: string) => {
      if (phase !== 'answering') return
      setUserAnswer((prev) => {
        if (prev.length >= MAX_DIGITS) return prev
        return prev === '0' ? digit : prev + digit
      })
    },
    [phase],
  )

  const clearAnswer = useCallback(() => {
    if (phase !== 'answering') return
    setUserAnswer('')
  }, [phase])

  const setAnswer = useCallback(
    (value: string) => {
      if (phase !== 'answering') return
      const digits = value.replace(/[^0-9]/g, '').slice(0, MAX_DIGITS)
      setUserAnswer(digits)
    },
    [phase],
  )

  const submit = useCallback(() => {
    if (phase !== 'answering') return
    if (userAnswer === '') return
    const correct = Number(userAnswer) === problem.answer
    setIsCorrect(correct)
    setPhase('revealed')
    onJudged?.(correct, problem)
  }, [phase, userAnswer, problem, onJudged])

  const next = useCallback(() => {
    setProblem((prev) => generateProblem(Math.random, statsRef.current, prev))
    setUserAnswer('')
    setIsCorrect(null)
    setPhase('answering')
  }, [])

  // 正解時は少し待って自動で次へ（誤答時は解説を読んでから手動で進む）
  useEffect(() => {
    if (phase !== 'revealed' || isCorrect !== true) return
    const timer = setTimeout(next, AUTO_ADVANCE_MS)
    return () => clearTimeout(timer)
  }, [phase, isCorrect, next])

  return {
    problem,
    phase,
    userAnswer,
    isCorrect,
    inputDigit,
    clearAnswer,
    setAnswer,
    submit,
    next,
  } as const
}
