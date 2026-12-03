// src/__tests__/components/QuizView.test.tsx
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QuizView } from '../../components/quiz/QuizView'

describe('QuizView', () => {
  beforeEach(() => window.localStorage.clear())

  it('問題が表示され、正解入力で「正解!」が表示される', async () => {
    const onJudged = vi.fn()
    render(<QuizView onJudged={onJudged} />)
    // 問題文 a × b = ? から a, b を抽出
    const problemText = screen.getByText(/×/).textContent as string
    const [a, b] = problemText.match(/\d+/g)!.map(Number)
    const answer = a * b

    const input = screen.getByLabelText('答えの入力欄')
    await userEvent.type(input, String(answer))
    fireEvent.keyDown(input, { key: 'Enter' })

    expect(await screen.findByText('正解! 🎉')).toBeInTheDocument()
    expect(onJudged).toHaveBeenCalledWith(true, expect.objectContaining({ a: expect.any(Number), b: expect.any(Number) }))
  })

  it('不正解時はインド式解説が表示される', async () => {
    render(<QuizView onJudged={vi.fn()} />)
    const input = screen.getByLabelText('答えの入力欄')
    await userEvent.type(input, '9999'.slice(0, 3)) // 3桁制限で999
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(await screen.findByText(/不正解/)).toBeInTheDocument()
    expect(screen.getByText('インド式（縦・交差法）')).toBeInTheDocument()
  })

  it('「次の問題へ」で新しい問題に切り替わる', async () => {
    render(<QuizView onJudged={vi.fn()} />)
    const input = screen.getByLabelText('答えの入力欄')
    await userEvent.type(input, '999')
    fireEvent.keyDown(input, { key: 'Enter' })
    const nextBtn = await screen.findByText('次の問題へ')
    fireEvent.click(nextBtn)
    expect(screen.getByLabelText('答えの入力欄')).toHaveValue('')
  })
})

describe('QuizView: キーボード操作', () => {
  beforeEach(() => window.localStorage.clear())

  it('マウント時に入力欄へフォーカスされる', () => {
    render(<QuizView onJudged={vi.fn()} />)
    expect(screen.getByLabelText('答えの入力欄')).toHaveFocus()
  })

  it('数字キーと Enter だけで連続して解け、次の問題でも入力欄にフォーカスが戻る', async () => {
    const user = userEvent.setup()
    render(<QuizView onJudged={vi.fn()} />)

    for (let round = 0; round < 2; round++) {
      const [a, b] = (screen.getByText(/×/).textContent as string).match(/\d+/g)!.map(Number)
      await user.keyboard(`${a * b}{Enter}`)
      expect(await screen.findByText('正解! 🎉')).toBeInTheDocument()
      // 自動で次の問題へ進み、入力欄が空でフォーカスされている
      await waitFor(() => expect(screen.queryByText('正解! 🎉')).not.toBeInTheDocument(), {
        timeout: 2000,
      })
      const input = screen.getByLabelText('答えの入力欄')
      expect(input).toHaveValue('')
      expect(input).toHaveFocus()
    }
  }, 15000)

  it('不正解のときは自動で進まず、Enter で次へ進める', async () => {
    const user = userEvent.setup()
    render(<QuizView onJudged={vi.fn()} />)
    await user.keyboard('999{Enter}')
    expect(await screen.findByText(/不正解/)).toBeInTheDocument()
    await new Promise((r) => setTimeout(r, 1200))
    expect(screen.getByText(/不正解/)).toBeInTheDocument()
    expect(screen.getByText('次の問題へ')).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(screen.getByLabelText('答えの入力欄')).toHaveFocus()
  }, 15000)
})
