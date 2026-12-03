// src/__tests__/hooks/useQuiz.test.ts
import { describe, it, expect, vi, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useQuiz, AUTO_ADVANCE_MS } from '../../hooks/useQuiz'

describe('useQuiz', () => {
  it('初期状態は answering で問題を持つ', () => {
    const { result } = renderHook(() => useQuiz())
    expect(result.current.phase).toBe('answering')
    expect(result.current.userAnswer).toBe('')
    expect(result.current.isCorrect).toBeNull()
    expect(result.current.problem.answer).toBe(result.current.problem.a * result.current.problem.b)
  })

  it('inputDigit で入力が蓄積される', () => {
    const { result } = renderHook(() => useQuiz())
    act(() => result.current.inputDigit('1'))
    act(() => result.current.inputDigit('2'))
    expect(result.current.userAnswer).toBe('12')
  })

  it('clearAnswer で入力が消える', () => {
    const { result } = renderHook(() => useQuiz())
    act(() => result.current.inputDigit('1'))
    act(() => result.current.clearAnswer())
    expect(result.current.userAnswer).toBe('')
  })

  it('submit で判定され revealed に遷移。正解時 isCorrect=true', () => {
    const { result } = renderHook(() => useQuiz())
    const ans = String(result.current.problem.answer)
    for (const d of ans) act(() => result.current.inputDigit(d))
    act(() => result.current.submit())
    expect(result.current.phase).toBe('revealed')
    expect(result.current.isCorrect).toBe(true)
  })

  it('submit で不正解時 isCorrect=false', () => {
    const { result } = renderHook(() => useQuiz())
    const wrong = String(result.current.problem.answer + 1)
    for (const d of wrong) act(() => result.current.inputDigit(d))
    act(() => result.current.submit())
    expect(result.current.isCorrect).toBe(false)
  })

  it('onJudged コールバックが判定結果で呼ばれる', () => {
    const onJudged = vi.fn()
    const { result } = renderHook(() => useQuiz(onJudged))
    const ans = String(result.current.problem.answer)
    for (const d of ans) act(() => result.current.inputDigit(d))
    act(() => result.current.submit())
    expect(onJudged).toHaveBeenCalledWith(true, expect.objectContaining({ a: expect.any(Number), b: expect.any(Number) }))
  })

  it('空入力では送信できない', () => {
    const onJudged = vi.fn()
    const { result } = renderHook(() => useQuiz(onJudged))
    act(() => result.current.submit())
    expect(result.current.phase).toBe('answering')
    expect(onJudged).not.toHaveBeenCalled()
  })

  it('next で新問題に切り替わり answering に戻る', () => {
    const { result } = renderHook(() => useQuiz())
    // 正答して revealed にしてから next
    const ans = String(result.current.problem.answer)
    for (const d of ans) act(() => result.current.inputDigit(d))
    act(() => result.current.submit())
    expect(result.current.phase).toBe('revealed')
    act(() => result.current.next())
    expect(result.current.phase).toBe('answering')
    expect(result.current.userAnswer).toBe('')
    expect(result.current.isCorrect).toBeNull()
  })

  describe('正解時の自動送り', () => {
    afterEach(() => vi.useRealTimers())

    const answerWith = (result: { current: ReturnType<typeof useQuiz> }, value: string) => {
      for (const d of value) act(() => result.current.inputDigit(d))
      act(() => result.current.submit())
    }

    it('正解すると待ち時間のあとに自動で次の問題へ進む', () => {
      vi.useFakeTimers()
      const { result } = renderHook(() => useQuiz())
      const first = result.current.problem
      answerWith(result, String(first.answer))
      expect(result.current.phase).toBe('revealed')
      act(() => {
        vi.advanceTimersByTime(AUTO_ADVANCE_MS)
      })
      expect(result.current.phase).toBe('answering')
      expect(result.current.userAnswer).toBe('')
    })

    it('不正解のときは自動では進まない', () => {
      vi.useFakeTimers()
      const { result } = renderHook(() => useQuiz())
      answerWith(result, String(result.current.problem.answer + 1))
      act(() => {
        vi.advanceTimersByTime(AUTO_ADVANCE_MS * 5)
      })
      expect(result.current.phase).toBe('revealed')
    })

    it('次の問題は直前と同じ式にならない', () => {
      for (let i = 0; i < 30; i++) {
        const { result } = renderHook(() => useQuiz())
        const prev = result.current.problem
        act(() => result.current.next())
        const cur = result.current.problem
        const key = (p: { a: number; b: number }) => [p.a, p.b].sort().join('x')
        expect(key(cur)).not.toBe(key(prev))
      }
    })
  })
})
