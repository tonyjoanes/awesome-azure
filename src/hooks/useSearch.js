import { useMemo } from 'react'
import clusters from '../data/clusters'

function buildIndex(clusterList) {
  const index = []
  for (const cluster of clusterList) {
    for (const mod of cluster.modules) {
      index.push({
        moduleId: mod.id,
        clusterId: cluster.id,
        clusterTitle: cluster.title,
        title: mod.title,
        subtitle: mod.subtitle || '',
        body: '',
        section: null,
      })
      for (const section of (mod.sections || [])) {
        index.push({
          moduleId: mod.id,
          clusterId: cluster.id,
          clusterTitle: cluster.title,
          title: mod.title,
          subtitle: mod.subtitle || '',
          body: section.body || '',
          section: section.heading,
        })
        for (const callout of (section.callouts || [])) {
          index.push({
            moduleId: mod.id,
            clusterId: cluster.id,
            clusterTitle: cluster.title,
            title: mod.title,
            subtitle: mod.subtitle || '',
            body: callout.text || '',
            section: section.heading,
          })
        }
      }
    }
  }
  return index
}

function excerpt(text, query, maxLen = 120) {
  const lower = text.toLowerCase()
  const idx = lower.indexOf(query.toLowerCase())
  if (idx === -1) return text.slice(0, maxLen) + '...'
  const start = Math.max(0, idx - 40)
  const end = Math.min(text.length, idx + query.length + 80)
  return (start > 0 ? '...' : '') + text.slice(start, end) + (end < text.length ? '...' : '')
}

export function useSearch(query) {
  const index = useMemo(() => buildIndex(clusters), [])

  const results = useMemo(() => {
    if (!query || query.trim().length < 2) return []
    const q = query.trim().toLowerCase()
    const seen = new Set()
    const out = []
    for (const entry of index) {
      const searchable = `${entry.title} ${entry.subtitle} ${entry.section || ''} ${entry.body}`.toLowerCase()
      if (searchable.includes(q)) {
        const key = `${entry.moduleId}::${entry.section}`
        if (!seen.has(key)) {
          seen.add(key)
          out.push({
            moduleId: entry.moduleId,
            clusterId: entry.clusterId,
            clusterTitle: entry.clusterTitle,
            title: entry.title,
            section: entry.section,
            snippet: excerpt(entry.body || entry.subtitle || entry.title, query),
          })
        }
      }
      if (out.length >= 20) break
    }
    return out
  }, [query, index])

  return results
}
