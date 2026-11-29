import { Link } from 'react-router-dom'

export default function Home() {
  return (
    <div className="page-center">
      <div className="auth-box" style={{ textAlign: 'center' }}>
        <span className="logo">⚡ Cerebrum</span>
        <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Study smarter.</h1>
        <p style={{ color: 'var(--muted)', marginBottom: '2rem', lineHeight: 1.7 }}>
          AI-powered quizzes and performance analysis<br />for Sem 1 B.Tech CS/IT students.
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
          <Link to="/signup" style={{ flex: 1 }}>
            <button type="button" className="btn-primary">Get started</button>
          </Link>
          <Link to="/login" style={{ flex: 1 }}>
            <button type="button" className="btn-secondary" style={{ width: '100%' }}>Log in</button>
          </Link>
        </div>
      </div>
    </div>
  )
}
