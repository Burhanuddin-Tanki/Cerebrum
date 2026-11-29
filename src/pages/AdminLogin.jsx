import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiFetch } from '../lib/apiClient'

export default function AdminLogin() {
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const result = await apiFetch('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ password }),
      })

      if (result?.data?.ok) {
        navigate('/admin/panel')
      } else {
        setError(result?.error || 'Access denied.')
        setLoading(false)
      }
    } catch {
      setError('Network error — please try again.')
      setLoading(false)
    }
  }

  return (
    <div className="page-center">
      <div className="auth-box">
        <span className="logo">⚡ Cerebrum</span>
        <h1>Admin access</h1>
        <p className="subtitle">Restricted to administrators.</p>
        <div className="card">
          {error && <div className="error-msg">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="password">Admin password</label>
              <input
                id="password"
                type="password"
                placeholder="Enter admin password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoFocus
              />
            </div>
            <button type="submit" disabled={loading}>
              {loading ? 'Verifying…' : 'Log in'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
