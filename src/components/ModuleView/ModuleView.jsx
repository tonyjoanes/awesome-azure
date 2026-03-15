import { useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getModuleById } from '../../data/clusters'

export default function ModuleView({ progressApi }) {
  const { moduleId } = useParams()
  const found = getModuleById(moduleId)

  useEffect(() => {
    if (found) {
      progressApi.setLastAccessed(found.module.id, found.cluster.id)
    }
  }, [moduleId])

  if (!found) {
    return (
      <div className="p-6 text-text-muted">
        [ERROR] Module not found: {moduleId}
      </div>
    )
  }

  const { module: mod, cluster } = found
  const complete = progressApi.isComplete(mod.id)
  const score = progressApi.progress.quizScores[mod.id]

  const DIFFICULTY_LABELS = {
    fundamentals: '[FUNDAMENTALS]',
    intermediate: '[INTERMEDIATE]',
    advanced: '[ADVANCED]',
  }
  const DIFFICULTY_COLOURS = {
    fundamentals: '#00ff9f',
    intermediate: '#ffb800',
    advanced: '#ff4444',
  }

  return (
    <div className="p-6 max-w-3xl mx-auto animate-fade-in">
      {/* Breadcrumb */}
      <div className="text-text-dim text-xs mb-4 flex items-center gap-1 flex-wrap">
        <Link to="/" className="hover:text-slate-300">dashboard</Link>
        <span>/</span>
        <Link to={`/cluster/${cluster.id}`} className="hover:text-slate-300">{cluster.title}</Link>
        <span>/</span>
        <span className="text-slate-300">{mod.title}</span>
      </div>

      {/* Module Header */}
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-1 flex-wrap">
          <span
            style={{ color: DIFFICULTY_COLOURS[mod.difficulty] }}
            className="text-xs"
          >
            {DIFFICULTY_LABELS[mod.difficulty]}
          </span>
          <span className="text-text-dim text-xs">· {mod.readingTime}</span>
          {complete && <span className="text-green-neon text-xs">✓ COMPLETED</span>}
        </div>
        <h1 className="text-2xl font-bold text-slate-100 mb-1 typewriter-title">{mod.title}</h1>
        <div className="text-text-muted text-sm">{mod.subtitle}</div>

        {mod.prerequisites && mod.prerequisites.length > 0 && (
          <div className="mt-3 text-xs text-text-dim">
            Prerequisites:{' '}
            {mod.prerequisites.map((p, i) => (
              <span key={p}>
                <Link to={`/module/${p}`} className="text-amber-warn hover:underline">{p}</Link>
                {i < mod.prerequisites.length - 1 && ', '}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Scenario */}
      {mod.scenario && (
        <div className="bg-terminal-surface border border-blue-info/30 rounded-lg p-4 mb-6">
          <div className="text-blue-info text-xs mb-2">[SCENARIO] Northwind Industries</div>
          <p className="text-slate-300 text-sm leading-relaxed">{mod.scenario}</p>
        </div>
      )}

      {/* Sections */}
      {(mod.sections || []).map((section, idx) => (
        <SectionBlock key={idx} section={section} />
      ))}

      {/* War Stories */}
      {(mod.warStories || []).map((story, idx) => (
        <div key={idx} className="bg-terminal-surface border border-amber-warn/30 rounded-lg p-5 mb-6">
          <div className="text-amber-warn text-xs mb-2 glow-amber">[WAR STORY]</div>
          <h3 className="text-slate-100 font-semibold text-sm mb-3">{story.title}</h3>
          <div className="prose-terminal text-sm whitespace-pre-line">
            {story.body.split('\n').map((line, i) => {
              if (line.startsWith('```')) return null
              if (line.match(/^\*\*(.+)\*\*$/)) {
                return <p key={i} className="font-semibold text-green-neon">{line.replace(/\*\*/g, '')}</p>
              }
              return line ? <p key={i}>{formatInline(line)}</p> : <br key={i} />
            })}
          </div>
        </div>
      ))}

      {/* Quick Reference */}
      {mod.quickReference && mod.quickReference.length > 0 && (
        <div className="bg-terminal-surface border border-terminal-border rounded-lg p-5 mb-6">
          <div className="text-green-neon text-xs mb-3">[QUICK REFERENCE]</div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <tbody>
                {mod.quickReference.map((item, i) => (
                  <tr key={i} className="border-b border-terminal-border last:border-0">
                    <td className="py-2 pr-4 text-text-muted font-medium whitespace-nowrap">{item.label}</td>
                    <td className="py-2 text-green-neon font-mono">{item.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Quiz CTA */}
      <div className="bg-terminal-surface border border-green-neon/30 rounded-lg p-5 flex items-center justify-between">
        <div>
          <div className="text-green-neon text-xs mb-1">[QUIZ]</div>
          <div className="text-slate-200 text-sm">
            {complete ? (
              score ? `Last score: ${score.score}/${score.total} · ${Math.round(score.score/score.total*100)}%` : 'Module complete'
            ) : (
              `Test your knowledge — ${(mod.quiz || []).length} questions`
            )}
          </div>
        </div>
        <Link
          to={`/module/${mod.id}/quiz`}
          className="bg-green-neon text-terminal text-xs font-bold px-4 py-2 rounded hover:bg-green-neon/90 transition-colors"
        >
          {complete ? 'Retry Quiz' : 'Take Quiz'} ▸
        </Link>
      </div>
    </div>
  )
}

function SectionBlock({ section }) {
  return (
    <div className="mb-8 animate-fade-in">
      <h2 className="text-slate-100 font-semibold text-base mb-3 flex items-center gap-2">
        <span className="text-green-neon">▸</span>
        {section.heading}
      </h2>

      <div className="prose-terminal text-sm mb-4">
        {renderBody(section.body)}
      </div>

      {(section.callouts || []).map((callout, i) => (
        <CalloutBlock key={i} callout={callout} />
      ))}

      {(section.codeBlocks || []).map((block, i) => (
        <CodeBlock key={i} block={block} />
      ))}
    </div>
  )
}

function CalloutBlock({ callout }) {
  const configs = {
    tip: { label: '[TIP]', colour: '#00ff9f', bg: 'rgba(0,255,159,0.05)', border: 'rgba(0,255,159,0.3)' },
    gotcha: { label: '[GOTCHA]', colour: '#ffb800', bg: 'rgba(255,184,0,0.05)', border: 'rgba(255,184,0,0.3)' },
    war_story: { label: '[WAR STORY]', colour: '#ff4444', bg: 'rgba(255,68,68,0.05)', border: 'rgba(255,68,68,0.3)' },
  }
  const cfg = configs[callout.type] || configs.tip

  return (
    <div
      className="rounded-lg p-4 mb-4 text-sm"
      style={{ background: cfg.bg, border: `1px solid ${cfg.border}` }}
    >
      <span className="text-xs font-bold" style={{ color: cfg.colour }}>{cfg.label} </span>
      <span className="text-slate-300">{callout.text}</span>
    </div>
  )
}

function CodeBlock({ block }) {
  return (
    <div className="mb-4 rounded-lg overflow-hidden border border-terminal-border">
      <div className="flex items-center justify-between px-3 py-1.5 bg-terminal-border">
        <span className="text-text-dim text-xs">{block.title || 'Code'}</span>
        <span className="text-text-dim text-xs">{block.language}</span>
      </div>
      <pre
        className="p-4 overflow-x-auto text-xs leading-relaxed"
        style={{ background: '#080810', color: '#a8ff9f', fontFamily: 'monospace' }}
      >
        <code>{block.code}</code>
      </pre>
    </div>
  )
}

function renderBody(body) {
  if (!body) return null
  return body.split('\n').map((line, i) => {
    if (!line.trim()) return <br key={i} />
    return <p key={i}>{formatInline(line)}</p>
  })
}

function formatInline(text) {
  // Handle **bold** and `code` inline
  const parts = []
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g
  let last = 0
  let match

  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) {
      parts.push(text.slice(last, match.index))
    }
    const raw = match[0]
    if (raw.startsWith('**')) {
      parts.push(<strong key={match.index} className="text-green-neon">{raw.slice(2, -2)}</strong>)
    } else {
      parts.push(<code key={match.index} className="bg-terminal-border text-green-neon px-1 py-0.5 rounded text-xs">{raw.slice(1, -1)}</code>)
    }
    last = match.index + raw.length
  }

  if (last < text.length) {
    parts.push(text.slice(last))
  }

  return parts.length > 0 ? parts : text
}
