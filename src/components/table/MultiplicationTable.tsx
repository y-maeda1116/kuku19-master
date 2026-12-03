// src/components/table/MultiplicationTable.tsx
import { useState } from 'react'
import { MIN_FACTOR, MAX_FACTOR } from '../../domain/multiplication'
import { EMPTY_STATS, pairKey, weakness, type PairStats, type Weakness } from '../../domain/stats'
import { IndianMethodExplain } from '../quiz/IndianMethodExplain'

const factors = Array.from({ length: MAX_FACTOR - MIN_FACTOR + 1 }, (_, i) => MIN_FACTOR + i)

const weaknessClass: Record<Weakness, string> = {
  none: 'bg-slate-100 text-slate-700 hover:bg-slate-200',
  good: 'bg-green-100 text-slate-800 hover:bg-green-200',
  fair: 'bg-amber-100 text-slate-800 hover:bg-amber-200',
  weak: 'bg-red-200 text-slate-900 hover:bg-red-300',
}

const weaknessLabel: Record<Weakness, string> = {
  none: '未練習',
  good: 'とくい',
  fair: 'もう少し',
  weak: 'にがて',
}

type Props = { stats?: PairStats }

export const MultiplicationTable = ({ stats = EMPTY_STATS }: Props) => {
  const [selected, setSelected] = useState<{ a: number; b: number } | null>(null)

  return (
    <div className="px-2 py-4">
      <div className="overflow-x-auto">
        <table className="border-separate border-spacing-1">
          <thead>
            <tr>
              <th className="p-2" aria-label="掛け算の表" />
              {factors.map((b) => (
                <th key={b} className="p-2 text-sm font-bold text-slate-500">
                  {b}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {factors.map((a) => (
              <tr key={a}>
                <th className="p-2 text-sm font-bold text-slate-500">{a}</th>
                {factors.map((b) => {
                  const active =
                    selected !== null &&
                    (selected.a === a || selected.b === b || (selected.a === b && selected.b === a))
                  const exact = selected?.a === a && selected?.b === b
                  const level = weakness(stats[pairKey(a, b)])
                  return (
                    <td key={b}>
                      <button
                        onClick={() => setSelected({ a, b })}
                        title={weaknessLabel[level]}
                        data-weakness={level}
                        className={`h-12 w-14 rounded-lg text-sm font-medium transition ${
                          exact
                            ? 'bg-[var(--color-accent)] text-white'
                            : active
                              ? 'bg-indigo-100 text-slate-800'
                              : weaknessClass[level]
                        }`}
                      >
                        {a * b}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="mt-3 flex flex-wrap gap-3 px-1 text-xs text-slate-600" aria-label="色の見かた">
        {(['weak', 'fair', 'good', 'none'] as const).map((level) => (
          <li key={level} className="flex items-center gap-1">
            <span className={`inline-block h-3 w-3 rounded ${weaknessClass[level].split(' ')[0]}`} />
            {weaknessLabel[level]}
          </li>
        ))}
      </ul>

      {selected && (
        <div className="mt-4 rounded-xl bg-white p-4 shadow-sm">
          <p className="text-lg font-bold text-slate-800">
            {selected.a} × {selected.b} = {selected.a * selected.b}
          </p>
          <IndianMethodExplain a={selected.a} b={selected.b} />
        </div>
      )}
    </div>
  )
}
