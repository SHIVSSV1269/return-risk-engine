import { useState } from 'react'
import { Zap, AlertCircle, CheckCircle, ChevronDown } from 'lucide-react'
import RiskGauge from '../components/RiskGauge'
import FeatureImportance from '../components/FeatureImportance'
import { predictReturnRisk } from '../api/client'

const CATEGORIES = [
  'Electronics', 'Clothing', 'Footwear', 'Home & Kitchen',
  'Books', 'Toys & Games', 'Beauty & Personal Care',
  'Sports & Outdoors', 'Automotive', 'Jewelry',
]

const DEFAULT_FORM = {
  product_category: 'Electronics',
  customer_return_rate: '0.15',
  product_price: '299.99',
  seller_rating: '4.2',
  avg_review_score: '3.8',
  purchase_quantity: '1',
  days_since_purchase: '1',
}

const SAMPLE_PRESETS = [
  {
    label: '🔴 High Risk Sample',
    data: {
      product_category: 'Clothing',
      customer_return_rate: '0.45',
      product_price: '89.99',
      seller_rating: '2.8',
      avg_review_score: '2.5',
      purchase_quantity: '3',
      days_since_purchase: '2',
    },
  },
  {
    label: '🟡 Medium Risk Sample',
    data: {
      product_category: 'Electronics',
      customer_return_rate: '0.20',
      product_price: '499.99',
      seller_rating: '3.9',
      avg_review_score: '3.6',
      purchase_quantity: '1',
      days_since_purchase: '5',
    },
  },
  {
    label: '🟢 Low Risk Sample',
    data: {
      product_category: 'Books',
      customer_return_rate: '0.05',
      product_price: '24.99',
      seller_rating: '4.8',
      avg_review_score: '4.7',
      purchase_quantity: '1',
      days_since_purchase: '3',
    },
  },
]

export default function Predict() {
  const [form, setForm] = useState(DEFAULT_FORM)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handlePreset = (preset) => {
    setForm(preset.data)
    setResult(null)
    setError(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setResult(null)

    try {
      const payload = {
        product_category: form.product_category,
        customer_return_rate: parseFloat(form.customer_return_rate),
        product_price: parseFloat(form.product_price),
        seller_rating: parseFloat(form.seller_rating),
        avg_review_score: parseFloat(form.avg_review_score),
        purchase_quantity: parseInt(form.purchase_quantity, 10),
        days_since_purchase: parseInt(form.days_since_purchase, 10),
      }
      const data = await predictReturnRisk(payload)
      setResult(data)
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
        'Failed to connect to the backend. Make sure the server is running on port 8000.'
      )
    } finally {
      setLoading(false)
    }
  }

  const riskColor = result
    ? result.risk_level === 'High' ? '#ef4444'
      : result.risk_level === 'Medium' ? '#f59e0b'
      : '#10b981'
    : '#8b5cf6'

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <h1 className="page-title">
          <span className="gradient-text">Predict</span> Return Risk
        </h1>
        <p className="page-subtitle">
          Enter order details to get an instant ML-powered return risk assessment
        </p>
      </div>

      {/* Quick presets */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 24, flexWrap: 'wrap' }}>
        {SAMPLE_PRESETS.map((preset) => (
          <button
            key={preset.label}
            className="btn btn-outline"
            style={{ fontSize: 12, padding: '8px 16px' }}
            onClick={() => handlePreset(preset)}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="grid-2">
        {/* Form */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Order Features</div>
              <div className="card-subtitle">Fill in the order details for prediction</div>
            </div>
            <Zap size={18} style={{ color: '#8b5cf6' }} />
          </div>

          {error && <div className="error-banner">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
              {/* Product Category */}
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label">Product Category</label>
                <select
                  name="product_category"
                  className="form-select"
                  value={form.product_category}
                  onChange={handleChange}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              {/* Customer Return Rate */}
              <div className="form-group">
                <label className="form-label">Customer Return Rate</label>
                <input
                  name="customer_return_rate"
                  type="number"
                  min="0"
                  max="1"
                  step="0.01"
                  className="form-input"
                  value={form.customer_return_rate}
                  onChange={handleChange}
                  required
                />
                <span className="form-hint">Historical return rate (0.0 – 1.0)</span>
              </div>

              {/* Product Price */}
              <div className="form-group">
                <label className="form-label">Product Price ($)</label>
                <input
                  name="product_price"
                  type="number"
                  min="0.01"
                  step="0.01"
                  className="form-input"
                  value={form.product_price}
                  onChange={handleChange}
                  required
                />
              </div>

              {/* Seller Rating */}
              <div className="form-group">
                <label className="form-label">Seller Rating</label>
                <input
                  name="seller_rating"
                  type="number"
                  min="1"
                  max="5"
                  step="0.1"
                  className="form-input"
                  value={form.seller_rating}
                  onChange={handleChange}
                  required
                />
                <span className="form-hint">1.0 – 5.0 stars</span>
              </div>

              {/* Avg Review Score */}
              <div className="form-group">
                <label className="form-label">Avg Review Score</label>
                <input
                  name="avg_review_score"
                  type="number"
                  min="1"
                  max="5"
                  step="0.1"
                  className="form-input"
                  value={form.avg_review_score}
                  onChange={handleChange}
                  required
                />
                <span className="form-hint">1.0 – 5.0 stars</span>
              </div>

              {/* Purchase Quantity */}
              <div className="form-group">
                <label className="form-label">Purchase Quantity</label>
                <input
                  name="purchase_quantity"
                  type="number"
                  min="1"
                  step="1"
                  className="form-input"
                  value={form.purchase_quantity}
                  onChange={handleChange}
                  required
                />
              </div>

              {/* Days Since Purchase */}
              <div className="form-group">
                <label className="form-label">Days Since Purchase</label>
                <input
                  name="days_since_purchase"
                  type="number"
                  min="0"
                  step="1"
                  className="form-input"
                  value={form.days_since_purchase}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
              style={{ width: '100%', height: 48, fontSize: 15 }}
            >
              {loading ? (
                <>
                  <div className="loading-spinner" />
                  Analyzing Risk…
                </>
              ) : (
                <>
                  <Zap size={16} />
                  Predict Return Risk
                </>
              )}
            </button>
          </form>
        </div>

        {/* Result Panel */}
        <div>
          {!result && !loading && (
            <div className="card" style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 420 }}>
              <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                <div style={{ fontSize: 64, marginBottom: 16, opacity: 0.3 }}>🎯</div>
                <p style={{ fontSize: 16, fontWeight: 600, marginBottom: 8, color: 'var(--text-secondary)' }}>
                  Ready to Analyze
                </p>
                <p style={{ fontSize: 14 }}>
                  Fill in order details and click Predict to see the AI-powered return risk assessment
                </p>
              </div>
            </div>
          )}

          {loading && (
            <div className="card" style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 420 }}>
              <div className="loading-spinner" style={{ width: 48, height: 48, borderWidth: 4, marginBottom: 16 }} />
              <p style={{ color: 'var(--text-secondary)', fontSize: 15 }}>Running ML Model…</p>
              <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 6 }}>Random Forest + Feature Analysis</p>
            </div>
          )}

          {result && (
            <div className="result-card">
              <div className="result-header">
                <div className="result-title">Risk Assessment Result</div>
                <span className={`risk-badge ${result.risk_level}`} style={{ fontSize: 13, padding: '6px 16px' }}>
                  {result.risk_level === 'High' ? '🔴' : result.risk_level === 'Medium' ? '🟡' : '🟢'} {result.risk_level} Risk
                </span>
              </div>

              {/* Gauge */}
              <div className="gauge-section">
                <RiskGauge
                  score={result.risk_score}
                  riskLevel={result.risk_level}
                  size={200}
                  animated={true}
                />
                <div className="gauge-info">
                  <div className={`gauge-risk-score ${result.risk_level}`}>
                    {result.risk_score.toFixed(1)}
                    <span style={{ fontSize: 20, fontWeight: 400 }}>/100</span>
                  </div>
                  <div className="gauge-label">Return Probability Score</div>
                  <div style={{
                    padding: '10px 16px',
                    background: result.risk_level === 'High' ? 'rgba(239,68,68,0.1)' : result.risk_level === 'Medium' ? 'rgba(245,158,11,0.1)' : 'rgba(16,185,129,0.1)',
                    border: `1px solid ${riskColor}30`,
                    borderRadius: 10,
                    fontSize: 13,
                    color: riskColor,
                    fontWeight: 500,
                    lineHeight: 1.5,
                  }}>
                    {result.risk_level === 'High'
                      ? '⚠️ This order has a high probability of being returned. Immediate intervention recommended.'
                      : result.risk_level === 'Medium'
                      ? '📋 Moderate return risk detected. Consider proactive customer outreach.'
                      : '✅ Low return risk. This order is unlikely to be returned.'}
                  </div>
                </div>
              </div>

              {/* Predicted Reasons */}
              {result.predicted_reasons?.length > 0 && (
                <div style={{ marginBottom: 24 }}>
                  <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.8px', fontSize: 11 }}>
                    Predicted Return Reasons
                  </h3>
                  <div className="reasons-list">
                    {result.predicted_reasons.map((reason, i) => (
                      <div key={i} className="reason-item">
                        <div className="reason-dot" />
                        {reason}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Feature Importances */}
              {result.feature_importances && (
                <FeatureImportance importances={result.feature_importances} />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
