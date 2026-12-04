import { describe, it, expect, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useStats } from '../../hooks/useStats'

describe('useStats', () => {
  beforeEach(() => window.localStorage.clear())

  it('回答結果を式ごとに記録して永続化する', () => {
    const { result } = renderHook(() => useStats())
    act(() => result.current.recordPair(13, 17, false))
    act(() => result.current.recordPair(17, 13, true))
    expect(result.current.stats['13x17']).toEqual({ correct: 1, wrong: 1 })
    expect(window.localStorage.getItem('kuku19:stats:v1')).toContain('13x17')
  })

  it('壊れた保存データは空として扱う', () => {
    window.localStorage.setItem('kuku19:stats:v1', '[1,2,3]')
    const { result } = renderHook(() => useStats())
    expect(result.current.stats).toEqual({})
    act(() => result.current.recordPair(11, 12, true))
    expect(result.current.stats['11x12']).toEqual({ correct: 1, wrong: 0 })
  })
})
