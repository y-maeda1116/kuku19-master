// src/components/ErrorBoundary.tsx
import { Component, Fragment, type ErrorInfo, type ReactNode } from 'react'

const STORAGE_PREFIX = 'kuku19:'

type Props = { children: ReactNode }
type State = { hasError: boolean; resetKey: number }

export const clearAppStorage = (): void => {
  try {
    const keys: string[] = []
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i)
      if (key !== null && key.startsWith(STORAGE_PREFIX)) keys.push(key)
    }
    keys.forEach((key) => window.localStorage.removeItem(key))
  } catch {
    // ストレージが使えない場合は何もしない
  }
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, resetKey: 0 }

  static getDerivedStateFromError(): Pick<State, 'hasError'> {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('予期しないエラーが発生しました', error, info.componentStack)
  }

  private handleReset = () => {
    clearAppStorage()
    // key を変えて子ツリーを再マウントし、useLocalStorage の初期化を消去後のストレージに対してやり直す
    this.setState((prev) => ({ hasError: false, resetKey: prev.resetKey + 1 }))
  }

  render() {
    if (!this.state.hasError) {
      return <Fragment key={this.state.resetKey}>{this.props.children}</Fragment>
    }
    return (
      <div role="alert" className="mx-auto flex max-w-md flex-col gap-4 p-6 text-center">
        <p className="text-lg font-bold text-slate-800">表示中に問題が起きました</p>
        <p className="text-sm text-slate-600">
          保存されているデータが壊れている可能性があります。リセットするとスコアが初期化されます。
        </p>
        <button
          type="button"
          onClick={this.handleReset}
          className="rounded-xl bg-[var(--color-accent)] px-4 py-3 font-bold text-white"
        >
          データをリセットする
        </button>
      </div>
    )
  }
}
