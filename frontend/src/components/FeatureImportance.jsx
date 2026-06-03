import { useEffect, useRef } from 'react'

export default function FeatureImportance({ importances = {} }) {
  const entries = Object.entries(importances)
  if (entries.length === 0) return null

  const maxVal = Math.max(...entries.map(([, v]) => v), 0.001)

  const barColors = [
    '#8b5cf6', '#3b82f6', '#06b6d4', '#10b981',
    '#f59e0b', '#ec4899', '#a855f7', '#22d3ee',
  ]

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <h3 style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>
          Feature Importance
        </h3>
        <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
          Factors driving the return risk prediction
        </p>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {entries.map(([name, value], index) => {
          const pct = Math.round((value / maxVal) * 100)
          const color = barColors[index % barColors.length]
          return (
            <FeatureBar
              key={name}
              name={name}
              value={value}
              pct={pct}
              color={color}
              index={index}
            />
          )
        })}
      </div>
    </div>
  )
}

function FeatureBar({ name, value, pct, color, index }) {
  const fillRef = useRef(null)

  useEffect(() => {
    if (fillRef.current) {
      fillRef.current.style.width = '0%'
      const timer = setTimeout(() => {
        if (fillRef.current) {
          fillRef.current.style.width = `${pct}%`
        }
      }, 50 + index * 60)
      return () => clearTimeout(timer)
    }
  }, [pct, index])

  return (
    <div className="feature-bar">
      <div className="feature-name" title={name}>{name}</div>
      <div className="feature-bar-track">
        <div
          ref={fillRef}
          className="feature-bar-fill"
          style={{
            width: 0,
            background: `linear-gradient(90deg, ${color}99, ${color})`,
            transition: 'width 0.7s cubic-bezier(0.4, 0, 0.2, 1)',
          }}
        />
      </div>
      <div className="feature-value">{(value * 100).toFixed(1)}%</div>
    </div>
  )
}
