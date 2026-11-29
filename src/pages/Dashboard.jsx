import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'

export default function Dashboard() {
  const navigate = useNavigate()

  async function handleLogout() {
    await supabase.auth.signOut()
    navigate('/')
  }

  return (
    <div style={{ minHeight: '100vh', padding: '2rem 1rem' }}>
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem' }}>
          <span className="logo" style={{ marginBottom: 0 }}>⚡ Cerebrum</span>
          <button type="button" className="btn-secondary" onClick={handleLogout}>Log out</button>
        </div>
        <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🧠</div>
          <h2 style={{ fontSize: '1.4rem', marginBottom: '0.5rem' }}>Dashboard coming in Epic 2</h2>
          <p style={{ color: 'var(--muted)' }}>
            Subjects, units, quizzes and performance tracking will appear here.
          </p>
        </div>
      </div>
    </div>
  )
}
