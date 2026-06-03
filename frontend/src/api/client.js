import axios from 'axios'

const BASE_URL = 'http://localhost:8000'

const client = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor
client.interceptors.request.use(
  (config) => config,
  (error) => Promise.reject(error)
)

// Response interceptor
client.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error?.response?.data || error.message)
    return Promise.reject(error)
  }
)

// ── Prediction APIs ───────────────────────────────────────────────────────────

export const predictReturnRisk = async (payload) => {
  const response = await client.post('/predictions/predict', payload)
  return response.data
}

export const getPredictions = async (page = 1, size = 20, riskLevel = null) => {
  const params = { page, size }
  if (riskLevel) params.risk_level = riskLevel
  const response = await client.get('/predictions', { params })
  return response.data
}

export const getPredictionByOrder = async (orderId) => {
  const response = await client.get(`/predictions/${orderId}`)
  return response.data
}

export const getStats = async () => {
  const response = await client.get('/predictions/stats/summary')
  return response.data
}

// ── Orders APIs ───────────────────────────────────────────────────────────────

export const getOrders = async (page = 1, size = 20) => {
  const response = await client.get('/orders', { params: { page, size } })
  return response.data
}

export const createOrder = async (payload) => {
  const response = await client.post('/orders', payload)
  return response.data
}

// ── Products APIs ─────────────────────────────────────────────────────────────

export const getProducts = async (page = 1, size = 50) => {
  const response = await client.get('/products', { params: { page, size } })
  return response.data
}

// ── Customers APIs ────────────────────────────────────────────────────────────

export const getCustomers = async (page = 1, size = 50) => {
  const response = await client.get('/customers', { params: { page, size } })
  return response.data
}

// ── Health ────────────────────────────────────────────────────────────────────

export const checkHealth = async () => {
  const response = await client.get('/health')
  return response.data
}

export default client
