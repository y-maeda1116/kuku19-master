// src/components/quiz/AnswerInput.tsx
import { useEffect, useRef } from 'react'

type Props = {
  value: string
  onChange: (v: string) => void
  onSubmit: () => void
  disabled: boolean
}

// タッチ端末ではソフトキーボードがテンキーを隠すため、自動フォーカスはマウス等の端末に限る
const canAutoFocus = (): boolean =>
  typeof window.matchMedia !== 'function' || window.matchMedia('(pointer: fine)').matches

export const AnswerInput = ({ value, onChange, onSubmit, disabled }: Props) => {
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (!disabled && canAutoFocus()) inputRef.current?.focus()
  }, [disabled])
  const handleText = (v: string) => {
    if (disabled) return
    onChange(v.replace(/[^0-9]/g, '').slice(0, 3))
  }
  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        value={value}
        onChange={(e) => handleText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && value !== '') {
            // 送信後に「次の問題へ」ボタンへフォーカスが移るため、同じ Enter が
            // そのボタンを押下して即スキップしないよう既定動作を止める
            e.preventDefault()
            onSubmit()
          }
        }}
        disabled={disabled}
        placeholder="答えを入力"
        aria-label="答えの入力欄"
        className="w-full rounded-xl border border-slate-300 px-4 py-3 text-center text-2xl focus:border-[var(--color-accent)] focus:outline-none disabled:bg-slate-50"
      />
    </div>
  )
}
