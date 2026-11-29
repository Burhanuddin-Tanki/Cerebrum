import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import AppShell from '../components/AppShell'
import Heatmap from '../components/Heatmap'
import { SUBJECTS, subjectId } from '../constants/syllabus'
import { ACHIEVEMENTS } from '../constants/achievements'
import { useProgress, scoreTone, formatDate, formatDateTime } from '../hooks/useProgress'
import { topicStats, subjectSummary } from '../lib/insights'

const PAGE = 20

export default function Progress() {
  const { attempts, streak, achievements, loading, error } = useProgress()
  const [shown, setShown] = useState(PAGE)
  const { hash } = useLocation()
  const stats = useMemo(() => topicStats(attempts), [attempts])
  const earned = new Map(achievements.map((a) => [a.key, a.earnedAt]))

  useEffect(() => {
    if (!loading && hash) document.querySelector(hash)?.scrollIntoView()
  }, [loading, hash])

  return (
    <AppShell>
      <section className="page-head">
        <p className="eyebrow">My progress</p>
        <h1>Streaks, badges & history</h1>
      </section>

      {error && <div className="error-msg">{error}</div>}

      <div className="stats">
        <div className="stat card" style={{ '--c': 'var(--coral)' }}>
          <b>🔥 {loading ? '–' : streak.current}</b>
          <span>
            current streak
            {!loading && streak.current > 0 && !streak.activeToday && ' · quiz today to keep it!'}
          </span>
        </div>
        <div className="stat card" style={{ '--c': 'var(--sun)' }}>
          <b>🏆 {loading ? '–' : streak.longest}</b>
          <span>longest streak (days)</span>
        </div>
        <div className="stat card" style={{ '--c': 'var(--grape)' }}>
          <b>
            🎖️ {earned.size}/{ACHIEVEMENTS.length}
          </b>
          <span>achievements</span>
        </div>
      </div>

      <h2 className="section-title">Activity</h2>
      <Heatmap attempts={attempts} />

      <h2 className="section-title">Achievements</h2>
      <div className="badge-grid">
        {ACHIEVEMENTS.map((a) => {
          const at = earned.get(a.key)
          return (
            <div key={a.key} className={`badge card ${at ? 'badge-earned' : 'badge-locked'}`}>
              <span className="badge-emoji" aria-hidden="true">
                {a.emoji}
              </span>
              <b>{a.name}</b>
              <small>{a.rule}</small>
              <span className="badge-state">{at ? `Earned ${formatDate(at)}` : '🔒 Locked'}</span>
            </div>
          )
        })}
      </div>

      <h2 className="section-title">Unit strength</h2>
      <div className="breakdown card">
        {SUBJECTS.map((s) => {
          const summary = subjectSummary(s, stats)
          return (
            <Link key={s.code} to={`/subject/${subjectId(s)}`} className="breakdown-row">
              <span className="breakdown-name">
                <span className="dot" style={{ background: s.color }} /> <b>{s.code}</b>
                <small>
                  {summary.percent}% done{summary.avg != null ? ` · avg ${summary.avg}%` : ''}
                </small>
              </span>
              <span className="breakdown-units">
                {summary.units.map((u) => (
                  <span key={u.unit} className={`unit-tile ${u.tone ? `tone-${u.tone}` : ''}`} title={u.title}>
                    <small>U{u.unit}</small>
                    <b>{u.avg != null ? `${u.avg}%` : '–'}</b>
                  </span>
                ))}
              </span>
            </Link>
          )
        })}
        <p className="legend muted">
          <span className="unit-tile tone-good" /> strong (over 80%) <span className="unit-tile tone-okay" /> okay{' '}
          <span className="unit-tile tone-weak" /> weak (under 60%)
        </p>
      </div>

      <h2 className="section-title" id="history">
        Quiz history <span className="pill">{attempts.length}</span>
      </h2>
      {attempts.length === 0 ? (
        <div className="empty card">
          <p>No quizzes yet.</p>
          <Link to="/dashboard" className="btn btn-primary">
            Pick a subject
          </Link>
        </div>
      ) : (
        <div className="list card">
          {attempts.slice(0, shown).map((a) => (
            <Link key={a.id} to={`/report/${a.id}`} className="list-row">
              <span className="list-main">
                <b>{a.topic}</b>
                <small>
                  {a.subject} · Unit {a.unit} · {a.quiz_type} · {formatDateTime(a.attempted_at)}
                </small>
              </span>
              <span className={`pill pill-${scoreTone(a.score)}`}>{a.score}%</span>
            </Link>
          ))}
          {attempts.length > shown && (
            <button type="button" className="btn btn-small btn-secondary list-more" onClick={() => setShown((n) => n + PAGE)}>
              Show more
            </button>
          )}
        </div>
      )}
    </AppShell>
  )
}
