import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiFetch } from '../lib/apiClient'
import QuestionBank from '../components/admin/QuestionBank'
import StudentSearch from '../components/admin/StudentSearch'

const TABS = [
  { id: 'questions', label: '📚 Question bank' },
  { id: 'students', label: '👩‍🎓 Students' },
]

export default function AdminPanel() {
  const navigate = useNavigate()
  const [tab, setTab] = useState('questions')

  // Any 401 means the 4h admin session ran out.
  const api = useCallback(
    async (path, options) => {
      const r = await apiFetch(path, options).catch(() => ({ error: 'Could not reach the server' }))
      if (r.error === 'unauthorized') {
        navigate('/admin', { replace: true })
        return null
      }
      return r
    },
    [navigate]
  )

  async function logout() {
    await apiFetch('/api/admin/login', { method: 'DELETE' }).catch(() => {})
    navigate('/admin', { replace: true })
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="container topbar-inner">
          <span className="brand">
            <span aria-hidden="true">🧠</span> <span className="brand-text">Cerebrum</span> <span className="pill">Admin</span>
          </span>
          <nav className="topbar-nav">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`tab ${tab === t.id ? 'tab-active' : ''}`}
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </button>
            ))}
            <button type="button" className="btn btn-small btn-secondary" onClick={logout}>
              Log out
            </button>
          </nav>
        </div>
      </header>
      <main className="container page">{tab === 'questions' ? <QuestionBank api={api} /> : <StudentSearch api={api} />}</main>
    </div>
  )
}
