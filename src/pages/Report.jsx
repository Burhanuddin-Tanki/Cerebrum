import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import AppShell, { Crumbs } from '../components/AppShell'
import { getSubjectByCode, findTopicByName, subjectId, QUIZ_TYPES } from '../constants/syllabus'
import { apiFetch } from '../lib/apiClient'
import { scoreTone, formatDate } from '../hooks/useProgress'

function nextStep(score, pending) {
  if (pending > 0) return 'Mark your written answers below to finish your score.'
  if (score >= 80) return 'Strong result. You can move on to the next topic.'
  if (score >= 60) return 'Decent. Review the questions you missed, then try the next topic.'
  return 'This topic needs another pass. Revise it and retake the quiz.'
}

export default function Report() {
  const { attemptId } = useParams()
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(null)

  useEffect(() => {
    apiFetch(`/api/attempt?id=${encodeURIComponent(attemptId)}`)
      .then((r) => (r.error ? setError(r.error) : setReport(r.data)))
      .catch(() => setError('Could not reach the server'))
  }, [attemptId])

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

  const subject = getSubjectByCode(report.subject)
  const type = QUIZ_TYPES.find((q) => q.id === report.quizType)
  const topic = subject && findTopicByName(subject, report.unit, report.quizType, report.topic)
  const mcqs = report.items.filter((i) => i.type === 'mcq')
  const written = report.items.filter((i) => i.type === 'subjective')
  const mcqCorrect = mcqs.filter((i) => i.correct).length
  const pending = written.filter((i) => !i.selfMark).length
  const tone = scoreTone(report.score)
  const listPath = subject ? `/subject/${subjectId(subject)}/${report.unit}/${report.quizType}` : '/dashboard'

  return (
    <AppShell>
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
            {report.subject} · Unit {report.unit} · {formatDate(report.attemptedAt)}
          </p>
          <h1>{report.topic}</h1>
          <div className="score-chips">
            <span className="pill">
              MCQ {mcqCorrect}/{mcqs.length} correct
            </span>
            {written.length > 0 && (
              <span className="pill">
                Written {written.filter((i) => i.selfMark === 'got_it').length}/{written.length} got it
              </span>
            )}
          </div>
          <p className="next-step">{nextStep(report.score, pending)}</p>
          <div className="row-gap">
            {topic && (
              <Link to={`/quiz/${subjectId(subject)}/${report.unit}/${report.quizType}/${topic.id}`} className="btn btn-primary">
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

      {written.length > 0 && (
        <>
          <h2 className="section-title">Written answers {pending > 0 && <span className="pill pill-okay">{pending} to mark</span>}</h2>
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

      <h2 className="section-title">Multiple choice review</h2>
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
