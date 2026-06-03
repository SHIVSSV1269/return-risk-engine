import { useEffect, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, AreaChart, Area
} from 'recharts'
import { BarChart3, PieChart as PieIcon, TrendingUp, Package } from 'lucide-react'
import { getStats, getPredictions } from '../api/client'

const CHART_COLORS = ['#8b5cf6', '#3b82f6', '#06b6d4', '#10b981', '#f59e0b', '#ec4899', '#a855f7']

const REASON_FALLBACK = [
  { name: 'Defective / Damaged', value: 28 },
  { name: 'Does not fit / Size issue', value: 24 },
  { name: 'Not as described', value: 19 },
  { name: 'Wrong item received', value: 13 },
  { name: 'Changed mind', value: 10 },
  { name: 'Better price elsewhere', value: 6 },
]

const HISTOGRAM_FALLBACK = [
  { range: '0–10', count: 8 },
  { range: '10–20', count: 14 },
  { range: '20–30', count: 19 },
  { range: '30–40', count: 22 },
  { range: '40–50', count: 18 },
  { range: '50–60', count: 15 },
  { range: '60–70', count: 11 },
  { range: '70–80', count: 8 },
  { range: '80–90', count: 5 },
  { range: '90–100', count: 3 },
]

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{
        background: '#1e293b',
        border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: 10,
        padding: '10px 14px',
        fontSize: 13,
      }}>
        <p style={{ color: '#94a3b8', marginBottom: 4 }}>{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color || '#8b5cf6', fontWeight: 600 }}>
            {p.name}: {typeof p.value === 'number' ? p.value.toFixed(1) : p.value}
          </p>
        ))}
      </div>
    )
  }
  return null
}

const CustomPieLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, name }) => {
  if (percent < 0.06) return null
  const RADIAN = Math.PI / 180
  const radius = innerRadius + (outerRadius - innerRadius) * 0.6
  const x = cx + radius * Math.cos(-midAngle * RADIAN)
  const y = cy + radius * Math.sin(-midAngle * RADIAN)
  return (
    <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={600}>
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  )
}

function buildHistogram(predictions) {
  const bins = Array.from({ length: 10 }, (_, i) => ({
    range: `${i * 10}–${(i + 1) * 10}`,
    count: 0,
  }))
  predictions.forEach((p) => {
    const idx = Math.min(Math.floor(p.risk_score / 10), 9)
    bins[idx].count++
  })
  return bins
}

function buildReasonDist(predictions) {
  const counts = {}
  predictions.forEach((p) => {
    if (p.predicted_reasons) {
      p.predicted_reasons.forEach((r) => {
        counts[r] = (counts[r] || 0) + 1
      })
    }
  })
  return Object.entries(counts)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
}

function buildTopHighRisk(predictions) {
  return [...predictions]
    .filter((p) => p.risk_level === 'High')
    .sort((a, b) => b.risk_score - a.risk_score)
    .slice(0, 8)
}

export default function Analytics() {
  const [stats, setStats] = useState(null)
  const [predictions, setPredictions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const [statsData, predsData] = await Promise.all([
          getStats(),
          getPredictions(1, 200),
        ])
        setStats(statsData)
        setPredictions(predsData.items || [])
      } catch {
        // Use fallback data
        setStats({
          category_risk: [
            { category: 'Electronics', avg_risk: 58.3 },
            { category: 'Clothing', avg_risk: 62.1 },
            { category: 'Footwear', avg_risk: 60.5 },
            { category: 'Home & Kitchen', avg_risk: 34.2 },
            { category: 'Books', avg_risk: 18.7 },
            { category: 'Jewelry', avg_risk: 52.4 },
            { category: 'Sports', avg_risk: 41.8 },
            { category: 'Beauty', avg_risk: 36.0 },
          ],
        })
        setPredictions([])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const histogram = predictions.length > 0 ? buildHistogram(predictions) : HISTOGRAM_FALLBACK
  const reasonDist = predictions.length > 0 ? buildReasonDist(predictions) : REASON_FALLBACK
  const topHighRisk = buildTopHighRisk(predictions)
  const categoryRisk = stats?.category_risk || []

  if (loading) {
    return (
      <div className="empty-state">
        <div className="loading-spinner" style={{ width: 40, height: 40, borderWidth: 3 }} />
        <p>Loading analytics…</p>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          <span className="gradient-text">Analytics</span> Deep Dive
        </h1>
        <p className="page-subtitle">Comprehensive return risk analysis across categories and reasons</p>
      </div>

      {/* Row 1: Category Bar + Reason Pie */}
      <div className="grid-2" style={{ marginBottom: 24 }}>
        {/* Category-wise Return Rate */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Category-Wise Return Risk</div>
              <div className="card-subtitle">Average risk score by product category</div>
            </div>
            <BarChart3 size={18} style={{ color: '#8b5cf6' }} />
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart
              data={categoryRisk}
              margin={{ top: 4, right: 8, left: -10, bottom: 50 }}
              layout="vertical"
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 11 }} />
              <YAxis
                type="category"
                dataKey="category"
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                width={120}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="avg_risk" name="Avg Risk" radius={[0, 4, 4, 0]}>
                {categoryRisk.map((entry, index) => (
                  <Cell
                    key={index}
                    fill={
                      entry.avg_risk >= 65 ? '#ef4444'
                      : entry.avg_risk >= 35 ? '#f59e0b'
                      : '#10b981'
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Reason Distribution */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Return Reason Distribution</div>
              <div className="card-subtitle">Predicted reasons across all assessments</div>
            </div>
            <PieIcon size={18} style={{ color: '#3b82f6' }} />
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={reasonDist}
                cx="50%"
                cy="45%"
                outerRadius={100}
                innerRadius={50}
                dataKey="value"
                labelLine={false}
                label={<CustomPieLabel />}
              >
                {reasonDist.map((entry, index) => (
                  <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value, name) => [value, name]}
                contentStyle={{
                  background: '#1e293b',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: 10,
                }}
                itemStyle={{ color: '#f8fafc' }}
                labelStyle={{ color: '#94a3b8' }}
              />
              <Legend
                layout="vertical"
                align="right"
                verticalAlign="middle"
                iconType="circle"
                iconSize={8}
                formatter={(value) => (
                  <span style={{ color: '#94a3b8', fontSize: 11 }}>{value}</span>
                )}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Row 2: Histogram */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-header">
          <div>
            <div className="card-title">Risk Score Distribution</div>
            <div className="card-subtitle">Histogram of risk scores across all predictions</div>
          </div>
          <TrendingUp size={18} style={{ color: '#06b6d4' }} />
        </div>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart
            data={histogram}
            margin={{ top: 4, right: 8, left: -10, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="range" tick={{ fill: '#64748b', fontSize: 11 }} />
            <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="count" name="Orders" radius={[4, 4, 0, 0]}>
              {histogram.map((entry, index) => {
                const rangeStart = index * 10
                const color = rangeStart >= 65 ? '#ef4444' : rangeStart >= 35 ? '#f59e0b' : '#10b981'
                return <Cell key={index} fill={color} />
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 24, marginTop: 12 }}>
          {[
            { label: 'Low Risk (0–34)', color: '#10b981' },
            { label: 'Medium Risk (35–64)', color: '#f59e0b' },
            { label: 'High Risk (65–100)', color: '#ef4444' },
          ].map(({ label, color }) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#64748b' }}>
              <div style={{ width: 10, height: 10, borderRadius: 2, background: color }} />
              {label}
            </div>
          ))}
        </div>
      </div>

      {/* Row 3: High Risk Orders Table */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Top High-Risk Orders</div>
            <div className="card-subtitle">Orders with the highest predicted return risk</div>
          </div>
          <Package size={18} style={{ color: '#ef4444' }} />
        </div>
        {topHighRisk.length === 0 ? (
          <div className="empty-state" style={{ padding: '40px 20px' }}>
            <span className="empty-state-icon">📊</span>
            <p>No high-risk predictions yet. Run predictions to see data here.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Risk Score</th>
                  <th>Risk Level</th>
                  <th>Top Predicted Reason</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {topHighRisk.map((pred) => (
                  <tr key={pred.id}>
                    <td>#{pred.order_id}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ width: 80, height: 4, background: 'rgba(255,255,255,0.06)', borderRadius: 2 }}>
                          <div style={{
                            height: '100%',
                            width: `${pred.risk_score}%`,
                            background: '#ef4444',
                            borderRadius: 2,
                          }} />
                        </div>
                        <span style={{ fontWeight: 700, color: '#ef4444' }}>{pred.risk_score.toFixed(1)}</span>
                      </div>
                    </td>
                    <td><span className={`risk-badge ${pred.risk_level}`}>{pred.risk_level}</span></td>
                    <td style={{ color: '#94a3b8', fontSize: 13 }}>
                      {pred.predicted_reasons?.[0] || '—'}
                    </td>
                    <td style={{ color: '#64748b', fontSize: 12 }}>
                      {pred.created_at ? new Date(pred.created_at).toLocaleDateString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
