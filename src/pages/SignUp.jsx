import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'

export default function SignUp() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setInfo('')
    setLoading(true)

    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: name.trim() } },
    })

    if (signUpError) {
      const isDuplicate =
        signUpError.code === 'user_already_exists' ||
        signUpError.message?.toLowerCase().includes('already')
      setError(isDuplicate ? 'An account with this email already exists.' : signUpError.message)
      setLoading(false)
      return
    }

    // Email confirmation is disabled in Supabase — session is active immediately
    if (data.session) {
      navigate('/dashboard')
      return
    }

    // Fallback: email confirmation is still enabled in Supabase dashboard
    setInfo('Check your email to confirm your account, then log in.')
    setLoading(false)
  }

  return (
    <div className="page-center">
      <div className="auth-box">
        <Link to="/" className="logo" style={{ textDecoration: 'none' }}>🧠 Cerebrum</Link>
        <h1>Create account</h1>
        <p className="subtitle">Start acing your exams.</p>
        <div className="card">
          {error && <div className="error-msg">{error}</div>}
          {info && <div className="info-msg">{info}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="name">Full name</label>
              <input
                id="name"
                type="text"
                placeholder="Aryan Sharma"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                maxLength={80}
                autoComplete="name"
                autoFocus
              />
            </div>
            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                placeholder="you@college.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                placeholder="Min. 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
              />
            </div>
            <button type="submit" disabled={loading}>
              {loading ? 'Creating account…' : 'Sign up'}
            </button>
          </form>
        </div>
        <p className="auth-footer">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  )
}
