import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ErrorBoundary } from '../../components/ErrorBoundary'
import App from '../../App'

let shouldThrow = true
const Bomb = () => {
  if (shouldThrow) throw new Error('boom')
  return <p>復旧しました</p>
}

describe('ErrorBoundary', () => {
  beforeEach(() => {
    window.localStorage.clear()
    shouldThrow = true
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => vi.restoreAllMocks())

  it('子がエラーを投げるとリセットボタンを表示する', () => {
    render(
      <ErrorBoundary>
        <Bomb />
      </ErrorBoundary>,
    )
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'データをリセットする' })).toBeInTheDocument()
  })

  it('リセットで kuku19: のデータだけ消えて再描画される', async () => {
    window.localStorage.setItem('kuku19:score:v1', '{"x":1}')
    window.localStorage.setItem('other:key', 'keep')
    render(
      <ErrorBoundary>
        <Bomb />
      </ErrorBoundary>,
    )
    shouldThrow = false
    await userEvent.click(screen.getByRole('button', { name: 'データをリセットする' }))
    expect(screen.getByText('復旧しました')).toBeInTheDocument()
    expect(window.localStorage.getItem('kuku19:score:v1')).toBeNull()
    expect(window.localStorage.getItem('other:key')).toBe('keep')
  })

  it('壊れた保存データでも App が起動する', () => {
    window.localStorage.setItem('kuku19:score:v1', '{"recent":1}')
    render(<App />)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
