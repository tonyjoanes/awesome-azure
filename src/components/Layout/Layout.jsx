import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import clusters from '../../data/clusters'

export default function Layout({ children, progressApi }) {
  const [searchQuery, setSearchQuery] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const location = useLocation()
  const navigate = useNavigate()

  function handleSearch(e) {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`)
      setSearchQuery('')
    }
  }

  return (
    <div className="flex h-screen bg-terminal text-slate-200 font-mono overflow-hidden">
      {/* Sidebar */}
      <aside
        className={`${sidebarOpen ? 'w-64' : 'w-0'} flex-shrink-0 transition-all duration-200 overflow-hidden border-r border-terminal-border flex flex-col`}
        style={{ background: '#0d0d14' }}
      >
        {/* Logo */}
        <div className="p-4 border-b border-terminal-border">
          <Link to="/" className="block">
            <div className="text-green-neon font-bold text-sm glow-green">
              <span className="text-text-dim">$ </span>azure-mastery
            </div>
            <div className="text-text-dim text-xs mt-1">// learn by doing</div>
          </Link>
        </div>

        {/* Search */}
        <div className="p-3 border-b border-terminal-border">
          <form onSubmit={handleSearch}>
            <div className="flex items-center bg-terminal-border rounded px-2 py-1">
              <span className="text-text-dim text-xs mr-1">⌕</span>
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="search modules..."
                className="bg-transparent text-xs text-slate-300 placeholder-text-dim outline-none flex-1 w-full"
              />
            </div>
          </form>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-2">
          <div className="px-3 pb-1">
            <Link
              to="/"
              className={`flex items-center gap-2 px-2 py-1.5 rounded text-xs transition-colors ${
                location.pathname === '/'
                  ? 'text-green-neon bg-green-neon/10'
                  : 'text-text-muted hover:text-slate-200 hover:bg-terminal-border'
              }`}
            >
              <span>⌂</span> Dashboard
            </Link>
          </div>

          <div className="px-3 pt-2">
            <div className="text-text-dim text-xs px-2 pb-1 uppercase tracking-wider">[clusters]</div>
            {clusters.map(cluster => {
              const { done, total } = progressApi.getClusterProgress(cluster.modules)
              const isActive = location.pathname.includes(`/cluster/${cluster.id}`) ||
                cluster.modules.some(m => location.pathname.includes(`/module/${m.id}`))

              return (
                <Link
                  key={cluster.id}
                  to={`/cluster/${cluster.id}`}
                  className={`flex items-center gap-2 px-2 py-1.5 rounded text-xs transition-colors mb-0.5 ${
                    isActive
                      ? 'text-green-neon bg-green-neon/10'
                      : 'text-text-muted hover:text-slate-200 hover:bg-terminal-border'
                  }`}
                >
                  <span className="text-sm">{cluster.icon}</span>
                  <span className="flex-1 truncate">{cluster.title}</span>
                  {total > 0 && (
                    <span className="text-text-dim text-xs">{done}/{total}</span>
                  )}
                </Link>
              )
            })}
          </div>
        </nav>

        {/* Footer */}
        <div className="p-3 border-t border-terminal-border">
          <div className="text-text-dim text-xs">
            <span className="text-green-neon">▸</span> northwind industries
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="flex items-center gap-3 px-4 py-2 border-b border-terminal-border flex-shrink-0" style={{ background: '#0d0d14' }}>
          <button
            onClick={() => setSidebarOpen(v => !v)}
            className="text-text-dim hover:text-slate-200 text-sm"
          >
            ☰
          </button>
          <Breadcrumb />
          <div className="ml-auto">
            <form onSubmit={handleSearch} className="hidden md:flex items-center gap-2">
              <div className="flex items-center bg-terminal-border rounded px-2 py-1">
                <span className="text-text-dim text-xs mr-1">⌕</span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="search..."
                  className="bg-transparent text-xs text-slate-300 placeholder-text-dim outline-none w-40"
                />
              </div>
            </form>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  )
}

function Breadcrumb() {
  const location = useLocation()
  const parts = location.pathname.split('/').filter(Boolean)

  if (parts.length === 0) {
    return <span className="text-text-dim text-xs">~/dashboard</span>
  }

  return (
    <span className="text-text-dim text-xs">
      ~/{parts.join('/')}
    </span>
  )
}
