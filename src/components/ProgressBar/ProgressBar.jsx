export default function ProgressBar({ value = 0, colour = '#00ff9f', className = '' }) {
  const clamped = Math.max(0, Math.min(100, value))
  const filled = Math.round(clamped / 5)   // out of 20 blocks
  const empty = 20 - filled

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <span className="text-text-dim text-xs font-mono">[</span>
      <span className="text-xs font-mono" style={{ color: colour }}>
        {'█'.repeat(filled)}
      </span>
      <span className="text-text-dim text-xs font-mono">
        {'░'.repeat(empty)}
      </span>
      <span className="text-text-dim text-xs font-mono">]</span>
      <span className="text-xs font-mono" style={{ color: colour }}>{clamped}%</span>
    </div>
  )
}
