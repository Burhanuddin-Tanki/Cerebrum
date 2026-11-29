import { useEffect, useState } from 'react'
import { achievementByKey } from '../../constants/achievements'
import { scoreTone, formatDate, formatDateTime } from '../../hooks/useProgress'

export default function StudentSearch({ api }) {
  const [query, setQuery] = useState('')
  const [students, setStudents] = useState(null)
  const [detail, setDetail] = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(false)

  useEffect(() => {
    let alive = true
    const timer = setTimeout(async () => {
      const r = await api(`/api/admin/students?q=${encodeURIComponent(query)}`)
      if (alive && r && !r.error) setStudents(r.data.students)
    }, 300)
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [api, query])

  async function open(id) {
    setLoadingDetail(true)
    const r = await api(`/api/admin/students?id=${id}`)
    if (r && !r.error) setDetail(r.data)
    setLoadingDetail(false)
  }

  if (detail) {
    const { student, attempts, streak, achievements } = detail
    const avg = attempts.length ? Math.round(attempts.reduce((n, a) => n + a.score, 0) / attempts.length) : null
    return (
      <div>
        <button type="button" className="btn btn-small btn-secondary" onClick={() => setDetail(null)}>
          ← Back to results
        </button>
        <section className="card admin-student-head">
          <h2>{student.name || student.email}</h2>
          <p className="muted">
            {student.email} · joined {formatDate(student.joinedAt)}
            {student.lastSignInAt && ` · last sign-in ${formatDateTime(student.lastSignInAt)}`}
          </p>
          <div className="score-chips">
            <span className="pill">{attempts.length} quizzes</span>
            <span className="pill">avg {avg ?? '–'}%</span>
            <span className="pill">🔥 {streak.current} day streak (best {streak.longest})</span>
            <span className="pill">
              🎖️ {achievements.length} {achievements.length === 1 ? 'badge' : 'badges'}
            </span>
          </div>
          {achievements.length > 0 && (
            <p className="admin-badges">
              {achievements.map((k) => {
                const a = achievementByKey(k)
                return a ? (
                  <span key={k} title={a.rule}>
                    {a.emoji} {a.name}
                  </span>
                ) : null
              })}
            </p>
          )}
        </section>
        <div className="card admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Subject</th>
                <th>Unit</th>
                <th>Type</th>
                <th>Topic</th>
                <th>Score</th>
              </tr>
            </thead>
            <tbody>
              {attempts.map((a) => (
                <tr key={a.id}>
                  <td>{formatDateTime(a.attempted_at)}</td>
                  <td>{a.subject}</td>
                  <td>{a.unit}</td>
                  <td>{a.quiz_type}</td>
                  <td>{a.topic}</td>
                  <td>
                    <span className={`pill pill-${scoreTone(a.score)}`}>{a.score}%</span>
                  </td>
                </tr>
              ))}
              {attempts.length === 0 && (
                <tr>
                  <td colSpan={6} className="muted">
                    No quizzes taken yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="admin-filters card">
        <label style={{ flex: 1 }}>
          Search students
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Email or name" autoFocus />
        </label>
      </div>
      <div className="card admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Quizzes</th>
              <th>Avg</th>
              <th>Last quiz</th>
            </tr>
          </thead>
          <tbody>
            {students === null && (
              <tr>
                <td colSpan={5} className="muted">
                  Loading…
                </td>
              </tr>
            )}
            {students?.length === 0 && (
              <tr>
                <td colSpan={5} className="muted">
                  No students match "{query}".
                </td>
              </tr>
            )}
            {students?.map((s) => (
              <tr key={s.id} className="admin-row-link" onClick={() => open(s.id)}>
                <td>
                  <button type="button" className="link-btn" onClick={() => open(s.id)} disabled={loadingDetail}>
                    {s.name || '—'}
                  </button>
                </td>
                <td>{s.email}</td>
                <td>{s.quizzes}</td>
                <td>{s.avg != null ? `${s.avg}%` : '–'}</td>
                <td>{s.lastQuizAt ? formatDate(s.lastQuizAt) : '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
