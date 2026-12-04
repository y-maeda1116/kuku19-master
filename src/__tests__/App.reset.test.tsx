import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App'
import { SCORE_STORAGE_KEY } from '../hooks/useScore'

let quizShouldThrow = true
vi.mock('../components/quiz/QuizView', () => ({
  QuizView: () => {
    if (quizShouldThrow) throw new Error('boom')
    return <p>クイズ画面</p>
  },
}))

describe('App のデータリセット', () => {
  beforeEach(() => {
    window.localStorage.clear()
    quizShouldThrow = true
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => vi.restoreAllMocks())

  it('リセット後は useLocalStorage が消去後のストレージから再初期化され、スコアが初期値に戻る', async () => {
    window.localStorage.setItem(
      SCORE_STORAGE_KEY,
      JSON.stringify({ combo: 5, bestCombo: 7, recent: [true, true, false] }),
    )
    render(<App />)
    expect(screen.getByLabelText('現在のコンボ')).toHaveTextContent('5')

    await userEvent.click(screen.getByRole('button', { name: '練習' }))
    expect(screen.getByRole('alert')).toBeInTheDocument()

    quizShouldThrow = false
    await userEvent.click(screen.getByRole('button', { name: 'データをリセットする' }))

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByLabelText('現在のコンボ')).toHaveTextContent('0')
    expect(screen.getByLabelText('最高コンボ')).toHaveTextContent('0')
    const saved = JSON.parse(window.localStorage.getItem(SCORE_STORAGE_KEY) ?? 'null')
    expect(saved.combo).toBe(0)
    expect(saved.bestCombo).toBe(0)
  })
})
