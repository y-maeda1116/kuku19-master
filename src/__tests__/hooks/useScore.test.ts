// src/__tests__/hooks/useScore.test.ts
import { describe, it, expect, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useScore } from '../../hooks/useScore'

describe('useScore', () => {
  beforeEach(() => window.localStorage.clear())

  it('初回は初期スコア', () => {
    const { result } = renderHook(() => useScore())
    expect(result.current.score.combo).toBe(0)
    expect(result.current.score.bestCombo).toBe(0)
    expect(result.current.score.recent).toEqual([])
  })

  it('record(true) でコンボが増え永続化される', () => {
    const { result } = renderHook(() => useScore())
    act(() => result.current.record(true))
    expect(result.current.score.combo).toBe(1)
    expect(result.current.score.bestCombo).toBe(1)
    const raw = window.localStorage.getItem('kuku19:score:v1')
    expect(raw).toContain('"combo":1')
  })

  it('record(false) でコンボがリセットされる', () => {
    const { result } = renderHook(() => useScore())
    act(() => result.current.record(true))
    act(() => result.current.record(false))
    expect(result.current.score.combo).toBe(0)
  })

  it('永続化された bestCombo を再読込する', () => {
    window.localStorage.setItem(
      'kuku19:score:v1',
      JSON.stringify({ recent: [true, false], combo: 0, bestCombo: 7 }),
    )
    const { result } = renderHook(() => useScore())
    expect(result.current.score.bestCombo).toBe(7)
  })
})

describe('useScore: 不正な保存データ', () => {
  beforeEach(() => window.localStorage.clear())

  const invalidValues: ReadonlyArray<[string, string]> = [
    ['空オブジェクト', '{}'],
    ['null', 'null'],
    ['文字列', '"x"'],
    ['recent が数値', '{"recent":1,"combo":0,"bestCombo":0}'],
    ['recent に非boolean', '{"recent":[1,"a"],"combo":0,"bestCombo":0}'],
    ['combo が負数', '{"recent":[],"combo":-1,"bestCombo":0}'],
    ['bestCombo が小数', '{"recent":[],"combo":0,"bestCombo":1.5}'],
  ]

  it.each(invalidValues)('%s の場合は初期スコアで起動する', (_name, raw) => {
    window.localStorage.setItem('kuku19:score:v1', raw)
    const { result } = renderHook(() => useScore())
    expect(result.current.score).toEqual({ recent: [], combo: 0, bestCombo: 0 })
    act(() => result.current.record(true))
    expect(result.current.score.combo).toBe(1)
  })
})
