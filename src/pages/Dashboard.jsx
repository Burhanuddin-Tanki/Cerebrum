import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import AppShell from '../components/AppShell'
import SubjectCard from '../components/SubjectCard'
import AchievementOverlay from '../components/AchievementOverlay'
import { SUBJECTS, subjectId } from '../constants/syllabus'
import { ACHIEVEMENTS } from '../constants/achievements'
import { useProgress, scoreTone, formatDate } from '../hooks/useProgress'
import { topicStats, subjectSummary, studyPlan, focusList, skipList, nextUp, statLink } from '../lib/insights'
import { supabase } from '../lib/supabaseClient'
import { markSeen, unseenRecent } from '../lib/seenAchievements'

const hrs = (h) => `${h} ${h === 1 ? 'hr' : 'hrs'}`
const names = (items) => items.map((i) => i.label).join(', ')

export default function Dashboard() {
  const { attempts, streak, achievements, loading, error } = useProgress()
  const [user, setUser] = useState(null)
  const [overlayClosed, setOverlayClosed] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user || null))
  }, [])

  const name = user?.user_metadata?.full_name?.split(' ')[0] || user?.email?.split('@')[0] || ''
  const unseen = useMemo(() => (loading ? [] : unseenRecent(user?.id, achievements)), [loading, user, achievements])
  const closeOverlay = () => {
    markSeen(user?.id, unseen)
    setOverlayClosed(true)
  }

  const stats = useMemo(() => topicStats(attempts), [attempts])
  const plan = useMemo(() => studyPlan(stats), [stats])
  const focus = useMemo(() => focusList(stats), [stats])
  const skip = useMemo(() => skipList(stats), [stats])
  const next = useMemo(() => nextUp(stats), [stats])
  const earned = new Set(achievements.map((a) => a.key))
  const avg = attempts.length ? Math.round(attempts.reduce((sum, a) => sum + a.score, 0) / attempts.length) : null
  const dash = (v) => (loading ? '–' : v)

  return (
    <AppShell>
      {!overlayClosed && unseen.length > 0 && <AchievementOverlay keys={unseen} onClose={closeOverlay} />}
      <section className="page-head">
        <p className="eyebrow">Dashboard</p>
        <h1>Hey {name || 'there'} 👋</h1>
        <p className="muted">Here's where you stand and what to study next.</p>
      </section>

      <div className="stats stats-4">
        <div className="stat card" style={{ '--c': 'var(--coral)' }}>
          <b>🔥 {dash(streak.current)}</b>
          <span>day streak · best {dash(streak.longest)}</span>
        </div>
        <div className="stat card" style={{ '--c': 'var(--sun)' }}>
          <b>{dash(attempts.length)}</b>
          <span>{attempts.length === 1 ? 'quiz taken' : 'quizzes taken'}</span>
        </div>
        <div className="stat card" style={{ '--c': 'var(--sky)' }}>
          <b>{dash(stats.size)}</b>
          <span>{stats.size === 1 ? 'topic attempted' : 'topics attempted'}</span>
        </div>
        <div className="stat card" style={{ '--c': 'var(--mint)' }}>
          <b>{loading || avg == null ? '–' : `${avg}%`}</b>
          <span>average score</span>
        </div>
      </div>

      {error && <div className="error-msg">{error}</div>}

      {!loading && (
        <div className="plan-grid">
          <section className="card plan-card">
            <h2>📅 Your study plan</h2>
            {attempts.length === 0 ? (
              <p className="muted">Take your first quiz and your study plan will show up here.</p>
            ) : plan.length === 0 ? (
              <p>Nothing shaky right now. You're in great shape! 🎉</p>
            ) : (
              <ul className="plan-list">
                {plan.map((p) => (
                  <li key={`${p.subject.code}-${p.unit.unit}`}>
                    <span className="plan-hours" style={{ background: p.subject.color }}>
                      ~{hrs(p.hours)}
                    </span>
                    <div className="plan-body">
                      <b>
                        {p.subject.code} Unit {p.unit.unit} · {p.unit.title}
                      </b>
                      <small>
                        {p.weak.length > 0 && `Weak: ${names(p.weak)}`}
                        {p.weak.length > 0 && p.okay.length > 0 && ' · '}
                        {p.okay.length > 0 && `Shaky: ${names(p.okay)}`}
                      </small>
                    </div>
                    <Link to={p.link} className="btn btn-small btn-secondary">
                      Start
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {skip.length > 0 && (
              <p className="plan-skip">
                ✅ Safe to skip in revision: {skip.map((s) => s.topic).join(', ')}. You've scored 90%+ on them at least twice.
              </p>
            )}
            {next && (
              <Link to={next.link} className="plan-next">
                <span>Next new topic</span>
                <b>
                  {next.subject.code} U{next.unit.unit} · {next.item.label}
                </b>
                <span aria-hidden="true">→</span>
              </Link>
            )}
          </section>

          <section className="card plan-card">
            <h2>🎯 Focus</h2>
            {focus.length ? (
              <ul className="mini-list">
                {focus.slice(0, 5).map((s) => (
                  <li key={`${s.subject}${s.unit}${s.quizType}${s.topic}`}>
                    <Link to={statLink(s) || '/dashboard'}>{s.topic}</Link>
                    <span className="pill pill-weak">{s.latest}%</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">No topics under 60%. Keep it up!</p>
            )}
            <h2 className="mt">⏭️ Skip</h2>
            {skip.length ? (
              <ul className="mini-list">
                {skip.slice(0, 5).map((s) => (
                  <li key={`${s.subject}${s.unit}${s.quizType}${s.topic}`}>
                    <span>{s.topic}</span>
                    <span className="pill pill-good">{s.latest}%</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">Score 90%+ on a topic twice and it shows up here.</p>
            )}
          </section>
        </div>
      )}

      <h2 className="section-title">Your subjects</h2>
      <div className="subject-grid">
        {SUBJECTS.map((s) => {
          const summary = loading ? null : subjectSummary(s, stats)
          return (
            <SubjectCard
              key={s.code}
              subject={s}
              to={`/subject/${subjectId(s)}`}
              percent={summary?.percent}
              avg={summary?.avg}
              units={summary?.units}
            />
          )
        })}
      </div>

      <h2 className="section-title">
        Achievements <span className="pill">{earned.size}/{ACHIEVEMENTS.length}</span>
        <Link to="/progress" className="section-link">
          See all →
        </Link>
      </h2>
      <div className="badge-strip">
        {ACHIEVEMENTS.map((a) => (
          <span key={a.key} className={`badge-mini ${earned.has(a.key) ? 'badge-earned' : ''}`} title={`${a.name}: ${a.rule}`}>
            {a.emoji}
          </span>
        ))}
      </div>

      {attempts.length > 0 && (
        <>
          <h2 className="section-title">
            Recent quizzes
            <Link to="/progress#history" className="section-link">
              Full history →
            </Link>
          </h2>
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
