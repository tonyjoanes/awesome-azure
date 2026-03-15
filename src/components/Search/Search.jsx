import { useState, useEffect } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { useSearch } from '../../hooks/useSearch'

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState(searchParams.get('q') || '')
  const results = useSearch(searchParams.get('q') || '')

  function handleSubmit(e) {
    e.preventDefault()
    if (query.trim()) {
      setSearchParams({ q: query.trim() })
    }
  }

  return (
    <div className="p-6 max-w-3xl mx-auto animate-fade-in">
      <div className="text-text-dim text-xs mb-4">[SEARCH]</div>

      <form onSubmit={handleSubmit} className="mb-6">
        <div className="flex items-center gap-2">
          <div className="flex-1 flex items-center bg-terminal-surface border border-terminal-border rounded-lg px-3 py-2">
            <span className="text-text-dim text-sm mr-2">⌕</span>
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search modules, concepts, KQL queries..."
              autoFocus
              className="bg-transparent text-sm text-slate-200 placeholder-text-dim outline-none flex-1"
            />
          </div>
          <button
            type="submit"
            className="bg-green-neon text-terminal text-xs font-bold px-4 py-2 rounded hover:bg-green-neon/90 transition-colors"
          >
            Search
          </button>
        </div>
      </form>

      {searchParams.get('q') && (
        <>
          <div className="text-text-dim text-xs mb-4">
            {results.length} result{results.length !== 1 ? 's' : ''} for "
            <span className="text-slate-300">{searchParams.get('q')}</span>"
          </div>

          {results.length === 0 ? (
            <div className="bg-terminal-surface border border-terminal-border rounded-lg p-6 text-center">
              <div className="text-text-dim text-sm">[NO RESULTS]</div>
              <p className="text-text-muted text-xs mt-2">Try different keywords or browse clusters.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {results.map((result, i) => (
                <Link
                  key={i}
                  to={`/module/${result.moduleId}`}
                  className="block bg-terminal-surface border border-terminal-border rounded-lg p-4 hover:border-green-neon/40 transition-colors group"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="text-text-dim text-xs mb-1">{result.clusterTitle}</div>
                      <div className="text-slate-200 text-sm font-medium group-hover:text-green-neon transition-colors mb-1">
                        {result.title}
                      </div>
                      {result.section && (
                        <div className="text-text-muted text-xs mb-2">
                          § {result.section}
                        </div>
                      )}
                      {result.snippet && (
                        <div className="text-text-dim text-xs leading-relaxed line-clamp-2">
                          {result.snippet}
                        </div>
                      )}
                    </div>
                    <span className="text-text-dim text-xs group-hover:text-green-neon transition-colors flex-shrink-0">▸</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>
      )}

      {!searchParams.get('q') && (
        <div className="text-text-muted text-sm">
          <p>Search across all module content — scenarios, explanations, code examples, and quick references.</p>
          <div className="mt-4 text-xs text-text-dim space-y-1">
            <div>▸ Try: "private endpoint DNS"</div>
            <div>▸ Try: "cold start"</div>
            <div>▸ Try: "dead letter"</div>
            <div>▸ Try: "managed identity"</div>
            <div>▸ Try: "naming convention"</div>
          </div>
        </div>
      )}
    </div>
  )
}
