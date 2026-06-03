import { useEffect, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, Area, AreaChart, Legend
} from 'recharts'
import {
  ShoppingCart, AlertTriangle, TrendingUp, DollarSign,
  RefreshCw, Package
} from 'lucide-react'
import { getStats } from '../api/client'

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

const FALLBACK_STATS = {
  total_orders: 80,
  total_predictions: 80,
  high_risk_count: 18,
  medium_risk_count: 32,
  low_risk_count: 30,
  avg_risk_score: 45.2,
  return_rate: 0.22,
  money_at_risk: 14820.50,
  category_risk: [
    { category: 'Electronics', avg_risk: 58.3, count: 12 },
    { category: 'Clothing', avg_risk: 62.1, count: 18 },
    { category: 'Footwear', avg_risk: 60.5, count: 10 },
    { category: 'Home & Kitchen', avg_risk: 34.2, count: 14 },
    { category: 'Books', avg_risk: 18.7, count: 6 },
    { category: 'Jewelry', avg_risk: 52.4, count: 8 },
    { category: 'Sports & Outdoors', avg_risk: 41.8, count: 12 },
  ],
  recent_predictions: [],
  risk_trend: Array.from({ length: 14 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (13 - i))
    return {
      date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      avg_risk: 30 + Math.random() * 40,
    }
  }),
}

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [refreshing, setRefreshing] = useState(false)

  const fetchStats = async () => {
    try {
      setRefreshing(true)
      const data = await getStats()
      setStats(data)
      setError(null)
    } catch (err) {
      setError('Backend not reachable. Showing demo data.')
      setStats(FALLBACK_STATS)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchStats()
  }, [])

  if (loading) {
    return (
      <div className="empty-state">
        <div className="loading-spinner" style={{ width: 40, height: 40, borderWidth: 3 }} />
        <p>Loading dashboard…</p>
      </div>
    )
  }

  const s = stats || FALLBACK_STATS

  const statCards = [
    {
      label: 'Total Orders',
      value: s.total_orders.toLocaleString(),
      icon: <ShoppingCart size={20} />,
      iconBg: 'rgba(59, 130, 246, 0.15)',
      iconColor: '#3b82f6',
      change: '+12% this month',
      trend: 'up',
    },
    {
      label: 'High Risk Orders',
      value: s.high_risk_count.toLocaleString(),
      icon: <AlertTriangle size={20} />,
      iconBg: 'rgba(239, 68, 68, 0.15)',
      iconColor: '#ef4444',
      change: `${s.total_predictions > 0 ? ((s.high_risk_count / s.total_predictions) * 100).toFixed(1) : 0}% of predictions`,
      trend: 'down',
    },
    {
      label: 'Avg Return Rate',
      value: `${(s.return_rate * 100).toFixed(1)}%`,
      icon: <TrendingUp size={20} />,
      iconBg: 'rgba(245, 158, 11, 0.15)',
      iconColor: '#f59e0b',
      change: `Avg risk: ${s.avg_risk_score.toFixed(1)}`,
      trend: 'up',
    },
    {
      label: 'Money at Risk',
      value: `$${(s.money_at_risk / 1000).toFixed(1)}k`,
      icon: <DollarSign size={20} />,
      iconBg: 'rgba(139, 92, 246, 0.15)',
      iconColor: '#8b5cf6',
      change: 'From high-risk orders',
      trend: 'down',
    },
  ]

  const barColor = (entry) => {
    if (entry.avg_risk >= 65) return '#ef4444'
    if (entry.avg_risk >= 35) return '#f59e0b'
    return '#10b981'
  }

  return (
    <div>
      {/* Header */}
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 className="page-title">
            Dashboard <span className="gradient-text">Overview</span>
          </h1>
          <p className="page-subtitle">Real-time return risk monitoring across all orders</p>
        </div>
        <button className="btn btn-outline" onClick={fetchStats} disabled={refreshing}>
          <RefreshCw size={14} className={refreshing ? 'spin' : ''} />
          Refresh
        </button>
      </div>

      {error && <div className="error-banner">⚠️ {error}</div>}

      {/* Stats Cards */}
      <div className="stats-grid">
        {statCards.map((card) => (
          <div key={card.label} className="stat-card">
            <div
              className="stat-icon-wrap"
              style={{ background: card.iconBg, color: card.iconColor }}
            >
              {card.icon}
            </div>
            <div className="stat-value">{card.value}</div>
            <div className="stat-label">{card.label}</div>
            <div className={`stat-change ${card.trend}`}>{card.change}</div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid-2" style={{ marginBottom: 24 }}>
        {/* Return Risk by Category */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Return Risk by Category</div>
              <div className="card-subtitle">Average risk score per product category</div>
            </div>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart
                data={s.category_risk}
                margin={{ top: 4, right: 8, left: -10, bottom: 40 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="category"
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  angle={-35}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} domain={[0, 100]} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="avg_risk" name="Avg Risk" radius={[4, 4, 0, 0]} fill="#8b5cf6">
                  {s.category_risk.map((entry, index) => (
                    <rect key={index} fill={barColor(entry)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Risk Trend */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Risk Score Trend</div>
              <div className="card-subtitle">Average prediction risk over last 14 days</div>
            </div>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart
                data={s.risk_trend}
                margin={{ top: 4, right: 8, left: -10, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="riskGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} domain={[0, 100]} />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="avg_risk"
                  name="Avg Risk"
                  stroke="#8b5cf6"
                  strokeWidth={2.5}
                  fill="url(#riskGrad)"
                  dot={false}
                  activeDot={{ r: 5, fill: '#8b5cf6' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Risk Distribution */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-header">
          <div>
            <div className="card-title">Risk Level Distribution</div>
            <div className="card-subtitle">Breakdown of predictions by risk level</div>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            {[
              { label: 'Low', count: s.low_risk_count, color: '#10b981' },
              { label: 'Medium', count: s.medium_risk_count, color: '#f59e0b' },
              { label: 'High', count: s.high_risk_count, color: '#ef4444' },
            ].map(({ label, count, color }) => (
              <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#94a3b8' }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: color }} />
                {label}: <strong style={{ color }}>{count}</strong>
              </div>
            ))}
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
          {[
            { label: 'Low Risk', count: s.low_risk_count, color: '#10b981', bg: 'rgba(16, 185, 129, 0.08)', pct: s.total_predictions > 0 ? (s.low_risk_count / s.total_predictions) * 100 : 0 },
            { label: 'Medium Risk', count: s.medium_risk_count, color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.08)', pct: s.total_predictions > 0 ? (s.medium_risk_count / s.total_predictions) * 100 : 0 },
            { label: 'High Risk', count: s.high_risk_count, color: '#ef4444', bg: 'rgba(239, 68, 68, 0.08)', pct: s.total_predictions > 0 ? (s.high_risk_count / s.total_predictions) * 100 : 0 },
          ].map(({ label, count, color, bg, pct }) => (
            <div key={label} style={{ background: bg, borderRadius: 12, padding: '20px 24px', border: `1px solid ${color}30` }}>
              <div style={{ fontSize: 32, fontWeight: 700, color, marginBottom: 4 }}>{count}</div>
              <div style={{ fontSize: 14, color: '#94a3b8', marginBottom: 12 }}>{label}</div>
              <div style={{ height: 4, background: 'rgba(255,255,255,0.06)', borderRadius: 2, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 2, transition: 'width 1s ease' }} />
              </div>
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 6 }}>{pct.toFixed(1)}% of total</div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Predictions Table */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Recent Predictions</div>
            <div className="card-subtitle">Latest return risk assessments</div>
          </div>
          <Package size={18} style={{ color: '#64748b' }} />
        </div>
        {s.recent_predictions.length === 0 ? (
          <div className="empty-state" style={{ padding: '40px 20px' }}>
            <span className="empty-state-icon">📦</span>
            <p>No predictions yet. Run a prediction to see results here.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Product</th>
                  <th>Customer</th>
                  <th>Risk Score</th>
                  <th>Risk Level</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {s.recent_predictions.map((pred) => (
                  <tr key={pred.prediction_id}>
                    <td style={{ color: '#64748b' }}>#{pred.order_id}</td>
                    <td>{pred.product_name}</td>
                    <td>{pred.customer_name}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{
                          width: 60,
                          height: 4,
                          background: 'rgba(255,255,255,0.06)',
                          borderRadius: 2,
                          overflow: 'hidden',
                        }}>
                          <div style={{
                            height: '100%',
                            width: `${pred.risk_score}%`,
                            background: pred.risk_score >= 65 ? '#ef4444' : pred.risk_score >= 35 ? '#f59e0b' : '#10b981',
                            borderRadius: 2,
                          }} />
                        </div>
                        <span style={{ fontSize: 13, fontWeight: 600 }}>{pred.risk_score.toFixed(1)}</span>
                      </div>
                    </td>
                    <td>
                      <span className={`risk-badge ${pred.risk_level}`}>{pred.risk_level}</span>
                    </td>
                    <td style={{ color: '#64748b', fontSize: 13 }}>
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
