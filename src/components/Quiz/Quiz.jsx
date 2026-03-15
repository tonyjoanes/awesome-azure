import { useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { getModuleById } from '../../data/clusters'

export default function Quiz({ progressApi }) {
  const { moduleId } = useParams()
  const navigate = useNavigate()
  const found = getModuleById(moduleId)

  const [currentQ, setCurrentQ] = useState(0)
  const [selected, setSelected] = useState(null)
  const [revealed, setRevealed] = useState(false)
  const [answers, setAnswers] = useState([]) // array of { selected, correct }
  const [finished, setFinished] = useState(false)

  if (!found) {
    return <div className="p-6 text-text-muted">[ERROR] Module not found: {moduleId}</div>
  }

  const { module: mod, cluster } = found
  const questions = mod.quiz || []

  if (questions.length === 0) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <div className="text-text-muted text-sm">[QUIZ] No quiz questions for this module yet.</div>
        <Link to={`/module/${moduleId}`} className="text-green-neon text-xs mt-4 inline-block hover:underline">← Back to module</Link>
      </div>
    )
  }

  const q = questions[currentQ]
  const score = answers.filter(a => a.selected === a.correct).length

  function handleSelect(optionIdx) {
    if (revealed) return
    setSelected(optionIdx)
  }

  function handleReveal() {
    if (selected === null) return
    setRevealed(true)
  }

  function handleNext() {
    const newAnswers = [...answers, { selected, correct: q.correct }]
    setAnswers(newAnswers)

    if (currentQ + 1 >= questions.length) {
      const finalScore = newAnswers.filter(a => a.selected === a.correct).length
      progressApi.saveQuizScore(moduleId, finalScore, questions.length)
      setFinished(true)
    } else {
      setCurrentQ(currentQ + 1)
      setSelected(null)
      setRevealed(false)
    }
  }

  if (finished) {
    const finalScore = answers.filter(a => a.selected === a.correct).length
    const pct = Math.round((finalScore / questions.length) * 100)
    const passed = pct >= 80

    return (
      <div className="p-6 max-w-2xl mx-auto animate-fade-in">
        <div className="text-text-dim text-xs mb-2">[QUIZ COMPLETE]</div>
        <h2 className="text-xl font-bold text-slate-100 mb-1">{mod.title}</h2>

        <div
          className={`rounded-lg p-6 mb-6 text-center border ${passed ? 'border-green-neon/40 bg-green-neon/5' : 'border-red-error/40 bg-red-error/5'}`}
        >
          <div className="text-4xl font-bold mb-1" style={{ color: passed ? '#00ff9f' : '#ff4444' }}>
            {pct}%
          </div>
          <div className="text-text-muted text-sm mb-2">{finalScore} / {questions.length} correct</div>
          <div className={`text-sm font-medium ${passed ? 'text-green-neon' : 'text-red-error'}`}>
            {passed ? '✓ MODULE COMPLETE — 80% threshold met' : '✗ Score below 80% — try again'}
          </div>
        </div>

        {/* Per-question review */}
        <div className="space-y-3 mb-6">
          <div className="text-text-dim text-xs uppercase tracking-wider">[REVIEW]</div>
          {questions.map((question, i) => {
            const ans = answers[i]
            const correct = ans && ans.selected === ans.correct
            return (
              <div
                key={i}
                className={`rounded p-3 border text-xs ${correct ? 'border-green-neon/20 bg-green-neon/5' : 'border-red-error/20 bg-red-error/5'}`}
              >
                <div className="flex items-start gap-2">
                  <span style={{ color: correct ? '#00ff9f' : '#ff4444' }}>{correct ? '✓' : '✗'}</span>
                  <div>
                    <div className="text-slate-300 mb-1">{question.question}</div>
                    {!correct && ans && (
                      <div className="text-text-muted">
                        Your answer: <span className="text-red-error">{question.options[ans.selected]}</span>
                        <br />
                        Correct: <span className="text-green-neon">{question.options[question.correct]}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        <div className="flex gap-3">
          <button
            onClick={() => {
              setCurrentQ(0)
              setSelected(null)
              setRevealed(false)
              setAnswers([])
              setFinished(false)
            }}
            className="border border-terminal-border text-text-muted text-xs px-4 py-2 rounded hover:border-slate-400 hover:text-slate-200 transition-colors"
          >
            ↺ Retry Quiz
          </button>
          <Link
            to={`/module/${moduleId}`}
            className="bg-green-neon text-terminal text-xs font-bold px-4 py-2 rounded hover:bg-green-neon/90 transition-colors"
          >
            ← Back to Module
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-2xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="text-text-dim text-xs mb-2">
        <Link to={`/module/${moduleId}`} className="hover:text-slate-300">{mod.title}</Link>
        <span className="mx-2">/</span>
        <span>[QUIZ]</span>
      </div>

      {/* Progress */}
      <div className="flex items-center justify-between mb-6">
        <div className="text-slate-200 text-sm font-medium">
          Question {currentQ + 1} of {questions.length}
        </div>
        <div className="text-text-dim text-xs">
          Score: <span className="text-green-neon">{score}</span>/{currentQ}
        </div>
      </div>

      {/* Progress dots */}
      <div className="flex gap-1 mb-6">
        {questions.map((_, i) => {
          let colour = '#1e1e2e'
          if (i < answers.length) {
            colour = answers[i].selected === answers[i].correct ? '#00ff9f' : '#ff4444'
          } else if (i === currentQ) {
            colour = '#ffb800'
          }
          return <div key={i} className="h-1 flex-1 rounded" style={{ background: colour }} />
        })}
      </div>

      {/* Question type badge */}
      <div className="text-text-dim text-xs mb-3">
        [{q.type === 'scenario' ? 'SCENARIO' : 'CONCEPT CHECK'}]
      </div>

      {/* Question */}
      <div className="text-slate-100 text-sm leading-relaxed mb-6">
        {q.question}
      </div>

      {/* Options */}
      <div className="space-y-2 mb-6">
        {q.options.map((option, idx) => {
          let style = 'border-terminal-border text-text-muted hover:border-slate-400 hover:text-slate-200'

          if (revealed) {
            if (idx === q.correct) {
              style = 'border-green-neon bg-green-neon/10 text-green-neon'
            } else if (idx === selected && idx !== q.correct) {
              style = 'border-red-error bg-red-error/10 text-red-error'
            } else {
              style = 'border-terminal-border text-text-dim opacity-60'
            }
          } else if (selected === idx) {
            style = 'border-amber-warn text-amber-warn bg-amber-warn/5'
          }

          return (
            <button
              key={idx}
              onClick={() => handleSelect(idx)}
              className={`w-full text-left border rounded-lg px-4 py-3 text-xs transition-colors ${style}`}
            >
              <span className="text-text-dim mr-3">{String.fromCharCode(65 + idx)}.</span>
              {option}
            </button>
          )
        })}
      </div>

      {/* Explanation */}
      {revealed && (
        <div className="bg-terminal-surface border border-terminal-border rounded-lg p-4 mb-6 animate-fade-in">
          <div className="text-text-dim text-xs mb-2">[EXPLANATION]</div>
          <p className="text-slate-300 text-sm leading-relaxed">{q.explanation}</p>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-3">
        {!revealed ? (
          <button
            onClick={handleReveal}
            disabled={selected === null}
            className={`px-6 py-2 rounded text-xs font-bold transition-colors ${
              selected !== null
                ? 'bg-green-neon text-terminal hover:bg-green-neon/90'
                : 'bg-terminal-border text-text-dim cursor-not-allowed'
            }`}
          >
            Reveal Answer ▸
          </button>
        ) : (
          <button
            onClick={handleNext}
            className="bg-green-neon text-terminal px-6 py-2 rounded text-xs font-bold hover:bg-green-neon/90 transition-colors"
          >
            {currentQ + 1 >= questions.length ? 'Finish Quiz ▸' : 'Next Question ▸'}
          </button>
        )}
      </div>
    </div>
  )
}
