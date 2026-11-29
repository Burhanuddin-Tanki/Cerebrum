import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import AppShell, { Crumbs } from '../components/AppShell'
import AchievementOverlay from '../components/AchievementOverlay'
import { findTopicByName, subjectId, QUIZ_TYPES } from '../constants/syllabus'
import { apiFetch } from '../lib/apiClient'
import { supabase } from '../lib/supabaseClient'
import { markSeen } from '../lib/seenAchievements'
import { scoreTone, formatDate, useProgress } from '../hooks/useProgress'
import { topicStats, reportInsights, quizPath, statLink } from '../lib/insights'

const VERDICT = {
  good: { title: 'Strong! 💪', text: 'You know this topic well.' },
  okay: { title: 'Getting there 👍', text: 'Solid base, a few gaps to close.' },
  weak: { title: 'Needs another pass 📚', text: "Revise this one and try again. That's how it sticks." },
}

export default function Report() {
  const { attemptId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(null)
  const [unlocked, setUnlocked] = useState(() => location.state?.newAchievements || [])
  const { attempts } = useProgress()

  useEffect(() => {
    apiFetch(`/api/attempt?id=${encodeURIComponent(attemptId)}`)
      .then((r) => (r.error ? setError(r.error) : setReport(r.data)))
      .catch(() => setError('Could not reach the server'))
  }, [attemptId])

  const closeOverlay = useCallback(() => {
    const shown = unlocked
    supabase.auth.getSession().then(({ data }) => markSeen(data.session?.user?.id, shown))
    setUnlocked([])
    if (location.state) navigate(location.pathname, { replace: true, state: null })
  }, [unlocked, location.pathname, location.state, navigate])

  // Keep the live score in topic stats so advice reflects self-marks made on this page.
  const stats = useMemo(
    () => topicStats(report ? attempts.map((a) => (a.id === report.id ? { ...a, score: report.score } : a)) : attempts),
    [attempts, report]
  )
  const insight = useMemo(() => (report ? reportInsights(report, stats) : null), [report, stats])

  async function mark(questionId, value) {
    setSaving(questionId)
    try {
      const r = await apiFetch('/api/attempt', {
        method: 'PATCH',
        body: JSON.stringify({ id: attemptId, marks: { [questionId]: value } }),
      })
      if (r.error) throw new Error(r.error)
      setReport((rep) => ({
        ...rep,
        score: r.data.score,
        items: rep.items.map((i) => (i.id === questionId ? { ...i, selfMark: value } : i)),
      }))
      if (r.data.newAchievements?.length) setUnlocked(r.data.newAchievements)
    } catch (err) {
      setError(err.message || 'Could not save that mark')
    } finally {
      setSaving(null)
    }
  }

  if (error && !report) {
    return (
      <AppShell>
        <div className="empty card">
          <h2>{error === 'Attempt not found' ? 'Report not found' : 'Something went wrong'}</h2>
          <p className="muted">{error}</p>
          <Link to="/dashboard" className="btn btn-primary">
            Back to subjects
          </Link>
        </div>
      </AppShell>
    )
  }

  if (!report) {
    return (
      <AppShell>
        <div className="loading card">
          <span className="loading-brain" aria-hidden="true">
            📊
          </span>
          <p className="loading-line">Crunching your results…</p>
        </div>
      </AppShell>
    )
  }

  const { subject } = insight
  const type = QUIZ_TYPES.find((q) => q.id === report.quizType)
  const topic = subject && findTopicByName(subject, report.unit, report.quizType, report.topic)
  const retake = topic ? quizPath(subject, report.unit, report.quizType, topic.id) : null
  const mcqs = report.items.filter((i) => i.type === 'mcq')
  const written = report.items.filter((i) => i.type === 'subjective')
  const mcqCorrect = mcqs.filter((i) => i.correct).length
  const gotIt = written.filter((i) => i.selfMark === 'got_it').length
  const pending = written.filter((i) => !i.selfMark).length
  const missed = mcqs.length - mcqCorrect
  const tone = scoreTone(report.score)
  const listPath = subject ? `/subject/${subjectId(subject)}/${report.unit}/${report.quizType}` : '/dashboard'
  const delta = insight.previous != null ? report.score - insight.previous : null

  const actions = []
  if (pending) actions.push({ text: `Mark your ${pending} written ${pending === 1 ? 'answer' : 'answers'} to finish your score.`, href: '#written', label: 'Mark now' })
  if (report.score < 60 && retake) actions.push({ text: 'Revise this topic, then retake the quiz.', to: retake, label: 'Retake' })
  else if (missed) actions.push({ text: `Review the ${missed} ${missed === 1 ? 'question' : 'questions'} you missed below.`, href: '#review', label: 'Review' })
  if (report.score > 80 && insight.next) actions.push({ text: `Move on to "${insight.next.label}".`, to: insight.next.link, label: 'Next topic' })
  else if (report.score >= 60 && insight.next) actions.push({ text: `When you're ready, try "${insight.next.label}".`, to: insight.next.link, label: 'Try it' })
  insight.weak.slice(0, 2).forEach((w) =>
    actions.push({ text: `Revisit "${w.label}" in this unit (scored ${w.stat.latest}%).`, to: statLink(w.stat), label: 'Revisit' })
  )
  if (insight.skippable) actions.push({ text: "You've scored 90%+ here twice. Safe to skip this topic when you revise." })

  return (
    <AppShell>
      {unlocked.length > 0 && <AchievementOverlay keys={unlocked} onClose={closeOverlay} />}
      <Crumbs
        items={[
          { label: 'Subjects', to: '/dashboard' },
          ...(subject ? [{ label: subject.code, to: `/subject/${subjectId(subject)}` }] : []),
          { label: `Unit ${report.unit} · ${type?.label || report.quizType}`, to: listPath },
          { label: 'Report' },
        ]}
      />

      <section className={`score-hero card tone-${tone}`}>
        <div className="score-ring" style={{ '--score': report.score }}>
          <span>{report.score}%</span>
        </div>
        <div className="score-copy">
          <p className="eyebrow">
            {report.subject} · Unit {report.unit} · {type?.label} · {formatDate(report.attemptedAt)}
          </p>
          <h1>{report.topic}</h1>
          <p className="verdict">
            <b>{VERDICT[tone].title}</b> {VERDICT[tone].text}
            {delta != null && (
              <span className={`pill ${delta >= 0 ? 'pill-good' : 'pill-weak'}`}>
                {delta >= 0 ? '▲' : '▼'} {Math.abs(delta)} pts vs last time
              </span>
            )}
          </p>
          <div className="row-gap">
            {retake && (
              <Link to={retake} className="btn btn-primary">
                Retake quiz
              </Link>
            )}
            <Link to={listPath} className="btn btn-secondary">
              Back to topics
            </Link>
          </div>
        </div>
      </section>

      {error && <div className="error-msg">{error}</div>}

      <div className="breakdown-grid">
        <div className="card mini-stat">
          <small>Multiple choice</small>
          <b>
            {mcqCorrect}/{mcqs.length}
          </b>
          <span>correct</span>
        </div>
        {written.length > 0 && (
          <div className="card mini-stat">
            <small>Written answers</small>
            <b>
              {gotIt}/{written.length}
            </b>
            <span>{pending ? `${pending} still to mark` : 'got it'}</span>
          </div>
        )}
        <div className="card mini-stat diff-stat">
          <small>By difficulty</small>
          {insight.byDifficulty
            .filter((d) => d.total)
            .map((d) => (
              <div key={d.level} className="diff-row">
                <span className={`pill pill-${d.level}`}>{d.level}</span>
                <div className="meter">
                  <span style={{ width: `${(d.right / d.total) * 100}%` }} />
                </div>
                <b>
                  {d.right}/{d.total}
                </b>
              </div>
            ))}
        </div>
      </div>

      <section className="card next-card">
        <h2>👉 What to do next</h2>
        <ol className="action-list">
          {actions.map((a, i) => (
            <li key={i}>
              <span>{a.text}</span>
              {a.to && (
                <Link to={a.to} className="btn btn-small btn-secondary">
                  {a.label}
                </Link>
              )}
              {a.href && (
                <a href={a.href} className="btn btn-small btn-secondary">
                  {a.label}
                </a>
              )}
            </li>
          ))}
          {actions.length === 0 && <li>Great work. Pick any topic you haven't tried yet.</li>}
        </ol>
        {(insight.strong.length > 0 || insight.weak.length > 0) && (
          <div className="unit-snapshot">
            <h3>
              In Unit {report.unit} so far
            </h3>
            <div className="chip-row">
              {insight.strong.map((s) => (
                <span key={s.id} className="pill pill-good">
                  💪 {s.label} · {s.stat.latest}%
                </span>
              ))}
              {insight.weak.map((s) => (
                <span key={s.id} className="pill pill-weak">
                  ⚠️ {s.label} · {s.stat.latest}%
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      {written.length > 0 && (
        <>
          <h2 className="section-title" id="written">
            Written answers {pending > 0 && <span className="pill pill-okay">{pending} to mark</span>}
          </h2>
          <ol className="questions">
            {written.map((item) => (
              <li key={item.id} className="q-card card">
                <p className="q-text">{item.question}</p>
                <div className="compare">
                  <div className="compare-box">
                    <small>Your answer</small>
                    <p>{item.answer}</p>
                  </div>
                  <div className="compare-box compare-model">
                    <small>Model answer</small>
                    <p>{item.correct_answer}</p>
                  </div>
                </div>
                <div className="mark-row">
                  <span className="muted">How did you do?</span>
                  <button
                    type="button"
                    className={`btn btn-small mark-btn ${item.selfMark === 'got_it' ? 'mark-good' : ''}`}
                    disabled={saving === item.id}
                    onClick={() => mark(item.id, 'got_it')}
                  >
                    ✓ Got it
                  </button>
                  <button
                    type="button"
                    className={`btn btn-small mark-btn ${item.selfMark === 'needs_work' ? 'mark-bad' : ''}`}
                    disabled={saving === item.id}
                    onClick={() => mark(item.id, 'needs_work')}
                  >
                    ✗ Needs work
                  </button>
                </div>
              </li>
            ))}
          </ol>
        </>
      )}

      <h2 className="section-title" id="review">
        Multiple choice review
      </h2>
      <ol className="questions">
        {mcqs.map((item) => (
          <li key={item.id} className={`q-card card ${item.correct ? 'q-right' : 'q-wrong'}`}>
            <div className="q-meta">
              <span className={`pill ${item.correct ? 'pill-good' : 'pill-weak'}`}>{item.correct ? '✓ Correct' : '✗ Wrong'}</span>
              <span className={`pill pill-${item.difficulty}`}>{item.difficulty}</span>
            </div>
            <p className="q-text">{item.question}</p>
            <div className="options">
              {item.options.map((opt, j) => {
                const isAnswer = opt === item.correct_answer
                const isPicked = opt === item.answer
                return (
                  <div
                    key={j}
                    className={`option option-static ${isAnswer ? 'option-correct' : ''} ${isPicked && !isAnswer ? 'option-wrong' : ''}`}
                  >
                    <span className="option-letter">{'ABCD'[j]}</span>
                    <span className="option-text">{opt}</span>
                    {isPicked && <span className="option-tag">your pick</span>}
                  </div>
                )
              })}
            </div>
            {item.explanation && <p className="explanation">💡 {item.explanation}</p>}
          </li>
        ))}
      </ol>
    </AppShell>
  )
}
