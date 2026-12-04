// src/App.tsx
import { useCallback, useState } from 'react'
import type { View } from './types'
import { Header } from './components/layout/Header'
import { NavBar } from './components/layout/NavBar'
import { TopMenu } from './components/layout/TopMenu'
import { QuizView } from './components/quiz/QuizView'
import { TableView } from './components/table/TableView'
import { ErrorBoundary } from './components/ErrorBoundary'
import { useScore } from './hooks/useScore'
import { useStats } from './hooks/useStats'
import type { QuizProblem } from './domain/multiplication'

function AppContent() {
  const [view, setView] = useState<View>('home')
  const { score, record } = useScore()
  const { stats, recordPair } = useStats()

  const handleJudged = useCallback(
    (isCorrect: boolean, problem: QuizProblem) => {
      record(isCorrect)
      recordPair(problem.a, problem.b, isCorrect)
    },
    [record, recordPair],
  )

  const navigate = useCallback((v: View) => setView(v), [])

  return (
    <div className="mx-auto flex h-full max-w-2xl flex-col bg-white">
      <Header score={score} />
      <main className="flex-1 overflow-y-auto">
        {view === 'home' && <TopMenu onNavigate={navigate} />}
        {view === 'quiz' && <QuizView onJudged={handleJudged} stats={stats} />}
        {view === 'table' && <TableView stats={stats} />}
      </main>
      <NavBar view={view} onChange={navigate} />
    </div>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  )
}
