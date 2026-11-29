import { Link, NavLink, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'

export default function AppShell({ children }) {
  const navigate = useNavigate()

  async function handleLogout() {
    await supabase.auth.signOut()
    navigate('/')
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="container topbar-inner">
          <Link to="/dashboard" className="brand">
            <span aria-hidden="true">🧠</span> <span className="brand-text">Cerebrum</span>
          </Link>
          <nav className="topbar-nav">
            <NavLink to="/dashboard" className="topbar-link">
              Dashboard
            </NavLink>
            <NavLink to="/progress" className="topbar-link">
              Progress
            </NavLink>
            <button type="button" className="btn btn-small btn-secondary" onClick={handleLogout}>
              Log out
            </button>
          </nav>
        </div>
      </header>
      <main className="container page">{children}</main>
    </div>
  )
}

export function Crumbs({ items }) {
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      {items.map((item, i) => (
        <span key={i}>
          {item.to ? <Link to={item.to}>{item.label}</Link> : <span aria-current="page">{item.label}</span>}
          {i < items.length - 1 && <span className="crumbs-sep">/</span>}
        </span>
      ))}
    </nav>
  )
}
