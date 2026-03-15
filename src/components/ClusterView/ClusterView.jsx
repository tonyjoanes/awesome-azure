import { useParams, Link } from 'react-router-dom'
import clusters from '../../data/clusters'
import ProgressBar from '../ProgressBar/ProgressBar'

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

export default function ClusterView({ progressApi }) {
  const { clusterId } = useParams()
  const cluster = clusters.find(c => c.id === clusterId)

  if (!cluster) {
    return (
      <div className="p-6 text-text-muted">
        [ERROR] Cluster not found: {clusterId}
      </div>
    )
  }

  const { done, total } = progressApi.getClusterProgress(cluster.modules)
  const pct = total > 0 ? Math.round((done / total) * 100) : 0

  return (
    <div className="p-6 max-w-4xl mx-auto animate-fade-in">
      {/* Breadcrumb */}
      <div className="text-text-dim text-xs mb-4">
        <Link to="/" className="hover:text-slate-300">dashboard</Link>
        <span className="mx-2">/</span>
        <span className="text-slate-300">{cluster.title}</span>
      </div>

      {/* Header */}
      <div className="flex items-start gap-4 mb-6">
        <span className="text-4xl">{cluster.icon}</span>
        <div className="flex-1">
          <div className="text-text-dim text-xs mb-1">[CLUSTER]</div>
          <h1 className="text-xl font-bold text-slate-100 mb-1">{cluster.title}</h1>
          <p className="text-text-muted text-sm">{cluster.description}</p>
        </div>
      </div>

      {/* Progress */}
      {total > 0 && (
        <div className="bg-terminal-surface border border-terminal-border rounded-lg p-4 mb-6">
          <div className="flex justify-between text-xs mb-2">
            <span className="text-text-dim">[CLUSTER PROGRESS]</span>
            <span style={{ color: cluster.colour }}>{done}/{total} modules complete</span>
          </div>
          <ProgressBar value={pct} colour={cluster.colour} />
        </div>
      )}

      {/* Module List */}
      {total === 0 ? (
        <div className="bg-terminal-surface border border-terminal-border rounded-lg p-8 text-center">
          <div className="text-text-dim text-sm">[COMING SOON]</div>
          <p className="text-text-muted text-xs mt-2">Modules for this cluster are in development.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="text-text-dim text-xs uppercase tracking-wider mb-3">[MODULES]</div>
          {cluster.modules.map(mod => {
            const complete = progressApi.isComplete(mod.id)
            const score = progressApi.progress.quizScores[mod.id]
            const prereqsMet = (mod.prerequisites || []).every(p => progressApi.isComplete(p))
            const locked = !prereqsMet && (mod.prerequisites || []).length > 0

            return (
              <Link
                key={mod.id}
                to={`/module/${mod.id}`}
                className={`block bg-terminal-surface border rounded-lg p-4 transition-colors group ${
                  complete
                    ? 'border-green-neon/40 hover:border-green-neon/70'
                    : locked
                    ? 'border-terminal-border opacity-60'
                    : 'border-terminal-border hover:border-green-neon/30'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      {complete && <span className="text-green-neon text-xs">✓</span>}
                      {locked && <span className="text-text-dim text-xs">🔒</span>}
                      <span className={`text-sm font-medium ${complete ? 'text-green-neon' : 'text-slate-200 group-hover:text-green-neon'} transition-colors`}>
                        {mod.title}
                      </span>
                    </div>
                    <div className="text-text-muted text-xs mb-2">{mod.subtitle}</div>
                    <div className="flex items-center gap-3 text-xs">
                      <span style={{ color: DIFFICULTY_COLOURS[mod.difficulty] || '#9ca3af' }}>
                        {DIFFICULTY_LABELS[mod.difficulty] || mod.difficulty}
                      </span>
                      <span className="text-text-dim">· {mod.readingTime}</span>
                      {score && (
                        <span className="text-text-dim">
                          · quiz: {score.score}/{score.total}
                        </span>
                      )}
                    </div>
                    {locked && mod.prerequisites.length > 0 && (
                      <div className="text-text-dim text-xs mt-2">
                        Requires: {mod.prerequisites.join(', ')}
                      </div>
                    )}
                  </div>
                  <span className="text-text-dim text-xs group-hover:text-green-neon transition-colors">▸</span>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
