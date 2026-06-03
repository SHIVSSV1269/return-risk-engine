import { BrowserRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom'
import { LayoutDashboard, Zap, BarChart3, ShieldAlert, Activity } from 'lucide-react'
import Dashboard from './pages/Dashboard'
import Predict from './pages/Predict'
import Analytics from './pages/Analytics'

function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-badge">
          <div className="logo-icon">🛡️</div>
          <div className="logo-text">
            <span className="logo-title">ReturnGuard AI</span>
            <span className="logo-subtitle">Risk Prediction Engine</span>
          </div>
        </div>
      </div>

      <nav className="sidebar-nav">
        <span className="nav-section-label">Main</span>

        <NavLink to="/" end className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
          <LayoutDashboard className="nav-icon" size={18} />
          Dashboard
        </NavLink>

        <NavLink to="/predict" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
          <Zap className="nav-icon" size={18} />
          Predict Risk
        </NavLink>

        <NavLink to="/analytics" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
          <BarChart3 className="nav-icon" size={18} />
          Analytics
        </NavLink>

        <span className="nav-section-label" style={{ marginTop: 16 }}>System</span>

        <a
          href="http://localhost:8000/docs"
          target="_blank"
          rel="noopener noreferrer"
          className="nav-link"
        >
          <Activity className="nav-icon" size={18} />
          API Docs
        </a>
      </nav>

      <div className="sidebar-footer">
        <div className="status-badge">
          <div className="status-dot" />
          <span>ML Engine Active</span>
        </div>
      </div>
    </aside>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="app-layout">
        <Sidebar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/predict" element={<Predict />} />
            <Route path="/analytics" element={<Analytics />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}
