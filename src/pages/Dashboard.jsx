import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import AppShell from '../components/AppShell'
import SubjectCard from '../components/SubjectCard'
import { SUBJECTS, subjectId, allTopicKeys } from '../constants/syllabus'
import { useProgress, latestByTopic, scoreTone, formatDate } from '../hooks/useProgress'
import { supabase } from '../lib/supabaseClient'

export default function Dashboard() {
  const { attempts, loading, error } = useProgress()
  const [name, setName] = useState('')

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setName(data.session?.user?.email?.split('@')[0] || ''))
  }, [])

  const latest = useMemo(() => latestByTopic(attempts), [attempts])

  const percentFor = (subject) => {
    const keys = allTopicKeys(subject)
    const done = keys.filter((k) => latest.has(`${subject.code}|${k}`)).length
    return keys.length ? Math.round((done / keys.length) * 100) : 0
  }

  const avg = attempts.length ? Math.round(attempts.reduce((sum, a) => sum + a.score, 0) / attempts.length) : null

  return (
    <AppShell>
      <section className="page-head">
        <p className="eyebrow">Dashboard</p>
        <h1>Hey {name || 'there'} 👋</h1>
        <p className="muted">Pick a subject and knock out a topic. Every quiz makes your report sharper.</p>
      </section>

      <div className="stats">
        <div className="stat card" style={{ '--c': 'var(--sun)' }}>
          <b>{loading ? '–' : attempts.length}</b>
          <span>{attempts.length === 1 ? 'quiz taken' : 'quizzes taken'}</span>
        </div>
        <div className="stat card" style={{ '--c': 'var(--sky)' }}>
          <b>{loading ? '–' : latest.size}</b>
          <span>{latest.size === 1 ? 'topic attempted' : 'topics attempted'}</span>
        </div>
        <div className="stat card" style={{ '--c': 'var(--mint)' }}>
          <b>{loading || avg == null ? '–' : `${avg}%`}</b>
          <span>average score</span>
        </div>
      </div>

      {error && <div className="error-msg">{error}</div>}

      <h2 className="section-title">Your subjects</h2>
      <div className="subject-grid">
        {SUBJECTS.map((s) => (
          <SubjectCard key={s.code} subject={s} to={`/subject/${subjectId(s)}`} percent={loading ? null : percentFor(s)} />
        ))}
      </div>

      {attempts.length > 0 && (
        <>
          <h2 className="section-title">Recent quizzes</h2>
          <div className="list card">
            {attempts.slice(0, 5).map((a) => (
              <Link key={a.id} to={`/report/${a.id}`} className="list-row">
                <span className="list-main">
                  <b>{a.topic}</b>
                  <small>
                    {a.subject} · Unit {a.unit} · {a.quiz_type} · {formatDate(a.attempted_at)}
                  </small>
                </span>
                <span className={`pill pill-${scoreTone(a.score)}`}>{a.score}%</span>
              </Link>
            ))}
          </div>
        </>
      )}
    </AppShell>
  )
}
