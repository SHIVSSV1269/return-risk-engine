import { useEffect, useRef } from 'react'

const RISK_COLORS = {
  Low: '#10b981',
  Medium: '#f59e0b',
  High: '#ef4444',
}

function getRiskColor(score) {
  if (score >= 65) return '#ef4444'
  if (score >= 35) return '#f59e0b'
  return '#10b981'
}

export default function RiskGauge({ score = 0, riskLevel = 'Low', size = 180, animated = true }) {
  const circleRef = useRef(null)
  const radius = (size - 20) / 2
  const circumference = 2 * Math.PI * radius
  // Only sweep 75% of the circle (270 degrees) for gauge look
  const sweepRatio = 0.75
  const strokeDasharray = circumference * sweepRatio
  const offset = strokeDasharray - (score / 100) * strokeDasharray
  const color = getRiskColor(score)

  useEffect(() => {
    if (!animated) return
    if (circleRef.current) {
      circleRef.current.style.transition = 'none'
      circleRef.current.style.strokeDashoffset = strokeDasharray
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (circleRef.current) {
            circleRef.current.style.transition = 'stroke-dashoffset 1.2s cubic-bezier(0.4, 0, 0.2, 1)'
            circleRef.current.style.strokeDashoffset = offset
          }
        })
      })
    }
  }, [score, offset, strokeDasharray, animated])

  const cx = size / 2
  const cy = size / 2
  // Rotate so gap is at the bottom
  const rotation = 135

  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} style={{ overflow: 'visible' }}>
        <defs>
          <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#ef4444" />
          </linearGradient>
          <filter id="gaugeShadow">
            <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor={color} floodOpacity="0.6" />
          </filter>
        </defs>

        {/* Background track */}
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth={12}
          strokeDasharray={`${strokeDasharray} ${circumference}`}
          strokeLinecap="round"
          transform={`rotate(${rotation}, ${cx}, ${cy})`}
        />

        {/* Active arc */}
        <circle
          ref={circleRef}
          cx={cx}
          cy={cy}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={12}
          strokeDasharray={`${strokeDasharray} ${circumference}`}
          strokeDashoffset={animated ? strokeDasharray : offset}
          strokeLinecap="round"
          transform={`rotate(${rotation}, ${cx}, ${cy})`}
          filter="url(#gaugeShadow)"
          style={{ transition: animated ? undefined : 'none' }}
        />

        {/* Score text */}
        <text
          x={cx}
          y={cy - 8}
          textAnchor="middle"
          fill={color}
          fontSize={size * 0.2}
          fontWeight="800"
          fontFamily="Inter, sans-serif"
        >
          {Math.round(score)}
        </text>
        <text
          x={cx}
          y={cy + size * 0.12}
          textAnchor="middle"
          fill="rgba(255,255,255,0.5)"
          fontSize={size * 0.075}
          fontWeight="500"
          fontFamily="Inter, sans-serif"
        >
          RISK SCORE
        </text>

        {/* Min/Max labels */}
        <text
          x={cx - radius * 0.85}
          y={cy + radius * 0.72}
          textAnchor="middle"
          fill="rgba(255,255,255,0.3)"
          fontSize={size * 0.065}
          fontFamily="Inter, sans-serif"
        >
          0
        </text>
        <text
          x={cx + radius * 0.85}
          y={cy + radius * 0.72}
          textAnchor="middle"
          fill="rgba(255,255,255,0.3)"
          fontSize={size * 0.065}
          fontFamily="Inter, sans-serif"
        >
          100
        </text>
      </svg>
    </div>
  )
}
