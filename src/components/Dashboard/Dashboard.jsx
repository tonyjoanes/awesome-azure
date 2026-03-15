import { Link } from 'react-router-dom'
import clusters, { getModuleById } from '../../data/clusters'
import ProgressBar from '../ProgressBar/ProgressBar'

export default function Dashboard({ progressApi }) {
  const { progress } = progressApi
  const allModules = clusters.flatMap(c => c.modules)
  const totalModules = allModules.length
  const completedCount = progress.completedModules.length
  const overallPct = totalModules > 0 ? Math.round((completedCount / totalModules) * 100) : 0

  const lastModule = progress.lastAccessedModule
    ? getModuleById(progress.lastAccessedModule)
    : null

  // Find recommended next: first incomplete module whose prerequisites are met
  function findRecommended() {
    for (const cluster of clusters) {
      for (const mod of cluster.modules) {
        if (progressApi.isComplete(mod.id)) continue
        const prereqsMet = (mod.prerequisites || []).every(p => progressApi.isComplete(p))
        if (prereqsMet) return { module: mod, cluster }
      }
    }
    return null
  }

  const recommended = findRecommended()

  return (
    <div className="p-6 max-w-5xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <div className="text-text-dim text-sm mb-1">[DASHBOARD]</div>
        <h1 className="text-2xl font-bold text-green-neon glow-green mb-2">
          Azure Mastery
        </h1>
        <p className="text-text-muted text-sm">
          Learn Azure through the Northwind Industries migration story.
        </p>
      </div>

      {/* Overall Progress */}
      <div className="bg-terminal-surface border border-terminal-border rounded-lg p-4 mb-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-text-dim uppercase tracking-wider">[OVERALL PROGRESS]</span>
          <span className="text-green-neon text-sm font-bold">{completedCount}/{totalModules} modules</span>
        </div>
        <ProgressBar value={overallPct} />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        {lastModule && (
          <div className="bg-terminal-surface border border-terminal-border rounded-lg p-4">
            <div className="text-text-dim text-xs mb-2">[CONTINUE WHERE YOU LEFT OFF]</div>
            <div className="text-slate-200 text-sm font-medium mb-1">{lastModule.module.title}</div>
            <div className="text-text-muted text-xs mb-3">{lastModule.cluster.title}</div>
            <Link
              to={`/module/${lastModule.module.id}`}
              className="inline-flex items-center gap-1 text-green-neon text-xs hover:underline"
            >
              ▸ Resume module
            </Link>
          </div>
        )}

        {recommended && (
          <div className="bg-terminal-surface border border-green-neon/20 rounded-lg p-4">
            <div className="text-green-neon text-xs mb-2">[RECOMMENDED NEXT]</div>
            <div className="text-slate-200 text-sm font-medium mb-1">{recommended.module.title}</div>
            <div className="text-text-muted text-xs mb-1">{recommended.cluster.title}</div>
            <div className="text-text-dim text-xs mb-3">
              {recommended.module.difficulty === 'fundamentals' ? '[FUNDAMENTALS]' :
               recommended.module.difficulty === 'intermediate' ? '[INTERMEDIATE]' : '[ADVANCED]'}
              {' · '}{recommended.module.readingTime}
            </div>
            <Link
              to={`/module/${recommended.module.id}`}
              className="inline-flex items-center gap-1 text-green-neon text-xs hover:underline"
            >
              ▸ Start module
            </Link>
          </div>
        )}
      </div>

      {/* Clusters Grid */}
      <div className="mb-4">
        <div className="text-text-dim text-xs uppercase tracking-wider mb-4">[TOPIC CLUSTERS]</div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {clusters.map(cluster => {
            const { done, total } = progressApi.getClusterProgress(cluster.modules)
            const pct = total > 0 ? Math.round((done / total) * 100) : 0

            return (
              <Link
                key={cluster.id}
                to={`/cluster/${cluster.id}`}
                className="bg-terminal-surface border border-terminal-border rounded-lg p-4 hover:border-green-neon/40 transition-colors group block"
              >
                <div className="flex items-start gap-3 mb-3">
                  <span className="text-2xl">{cluster.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-slate-200 text-sm font-medium group-hover:text-green-neon transition-colors truncate">
                      {cluster.title}
                    </div>
                    <div className="text-text-dim text-xs mt-0.5">
                      {total} module{total !== 1 ? 's' : ''}
                    </div>
                  </div>
                </div>
                <p className="text-text-muted text-xs mb-3 leading-relaxed line-clamp-2">
                  {cluster.description}
                </p>
                {total > 0 && (
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-text-dim">{done}/{total} complete</span>
                      <span style={{ color: cluster.colour }}>{pct}%</span>
                    </div>
                    <ProgressBar value={pct} colour={cluster.colour} />
                  </div>
                )}
                {total === 0 && (
                  <div className="text-text-dim text-xs">[COMING SOON]</div>
                )}
              </Link>
            )
          })}
        </div>
      </div>
    </div>
  )
}
