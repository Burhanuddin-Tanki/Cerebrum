import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import AppShell, { Crumbs } from '../components/AppShell'
import { getSubject, getUnit, findTopic, subjectId, QUIZ_TYPES } from '../constants/syllabus'
import { apiFetch } from '../lib/apiClient'

const LOADING_LINES = [
  'Checking the question bank…',
  'Writing fresh questions just for this topic…',
  'Mixing easy, medium and spicy ones…',
  'Double-checking the answers…',
  'Almost there…',
]

export default function Quiz() {
  const { subjectId: id, unit: unitParam, quizType, topicId } = useParams()
  const navigate = useNavigate()
  const subject = getSubject(id)
  const unit = getUnit(subject, unitParam)
  const type = QUIZ_TYPES.find((q) => q.id === quizType)
  const topic = subject && unit && type ? findTopic(subject, unit.unit, quizType, topicId) : null
  const hasTopic = Boolean(topic)

  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [line, setLine] = useState(0)
  const latestRequest = useRef(0)
  const startedAt = useRef(0)

  const load = useCallback(async () => {
    if (!hasTopic) return
    const requestId = ++latestRequest.current
    setStatus('loading')
    setError('')
    try {
      const params = new URLSearchParams({ subject: id, unit: unitParam, type: quizType, topic: topicId })
      const result = await apiFetch(`/api/quiz?${params}`)
      if (requestId !== latestRequest.current) return
      if (result.error) {
        setError(
          result.error === 'generation_failed'
            ? "We couldn't write questions for this topic right now. Give it another try in a moment."
            : result.error
        )
        setStatus('error')
        return
      }
      setQuestions(result.data.questions)
      setAnswers({})
      startedAt.current = Date.now()
      setStatus('ready')
    } catch {
      if (requestId !== latestRequest.current) return
      setError('Could not reach the server. Check your connection and try again.')
      setStatus('error')
    }
  }, [hasTopic, id, unitParam, quizType, topicId])

  useEffect(() => {
    load()
    return () => {
      latestRequest.current++
    }
  }, [load])

  useEffect(() => {
    if (status !== 'loading') return
    const timer = setInterval(() => setLine((l) => Math.min(l + 1, LOADING_LINES.length - 1)), 2500)
    return () => {
      clearInterval(timer)
      setLine(0)
    }
  }, [status])

  if (!topic) {
    return (
      <AppShell>
        <div className="empty card">
          <h2>Topic not found</h2>
          <Link to="/dashboard" className="btn btn-primary">
            Back to subjects
          </Link>
        </div>
      </AppShell>
    )
  }

  const answeredCount = questions.filter((q) => (answers[q.id] || '').trim()).length
  const allAnswered = questions.length > 0 && answeredCount === questions.length

  async function handleSubmit() {
    if (!allAnswered) return
    setStatus('submitting')
    setError('')
    try {
      const result = await apiFetch('/api/attempt', {
        method: 'POST',
        body: JSON.stringify({
          subject: id,
          unit: unit.unit,
          quizType,
          topicId,
          answers,
          durationSeconds: (Date.now() - startedAt.current) / 1000,
        }),
      })
      if (result.error) throw new Error(result.error)
      navigate(`/report/${result.data.id}`, { state: { newAchievements: result.data.newAchievements || [] } })
    } catch (err) {
      setError(err.message || 'Could not save your quiz. Try submitting again.')
      setStatus('ready')
    }
  }

  const listPath = `/subject/${subjectId(subject)}/${unit.unit}/${quizType}`

  return (
    <AppShell>
      <Crumbs
        items={[
          { label: 'Subjects', to: '/dashboard' },
          { label: subject.code, to: `/subject/${subjectId(subject)}` },
          { label: `Unit ${unit.unit} · ${type.label}`, to: listPath },
          { label: topic.code || 'Quiz' },
        ]}
      />
      <section className="quiz-head" style={{ '--c': subject.color }}>
        <p className="eyebrow">
          {type.emoji} {type.label} {topic.code ? `· ${topic.code}` : ''}
        </p>
        <h1>{topic.label}</h1>
      </section>

      {status === 'loading' && (
        <div className="loading card">
          <span className="loading-brain" aria-hidden="true">
            🧠
          </span>
          <p className="loading-line" aria-live="polite">
            {LOADING_LINES[line]}
          </p>
          <small className="muted">The first person to open a topic waits a few seconds while questions are created.</small>
        </div>
      )}

      {status === 'error' && (
        <div className="empty card">
          <span className="loading-brain" aria-hidden="true">
            😵‍💫
          </span>
          <p>{error}</p>
          <div className="row-gap">
            <button type="button" className="btn btn-primary" onClick={load}>
              Try again
            </button>
            <Link to={listPath} className="btn btn-secondary">
              Back to topics
            </Link>
          </div>
        </div>
      )}

      {(status === 'ready' || status === 'submitting') && (
        <>
          <ol className="questions">
            {questions.map((q, i) => (
              <li key={q.id} className="q-card card">
                <div className="q-meta">
                  <span className="q-number">Q{i + 1}</span>
                  <span className={`pill pill-${q.difficulty}`}>{q.difficulty}</span>
                  {q.type === 'subjective' && <span className="pill">written</span>}
                </div>
                <p className="q-text">{q.question}</p>
                {q.type === 'mcq' ? (
                  <div className="options" role="radiogroup" aria-label={`Question ${i + 1}`}>
                    {q.options.map((opt, j) => {
                      const selected = answers[q.id] === opt
                      return (
                        <button
                          key={j}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          className={`option ${selected ? 'option-selected' : ''}`}
                          onClick={() => setAnswers((a) => ({ ...a, [q.id]: opt }))}
                        >
                          <span className="option-letter">{'ABCD'[j]}</span>
                          <span className="option-text">{opt}</span>
                        </button>
                      )
                    })}
                  </div>
                ) : (
                  <textarea
                    className="answer-box"
                    rows={5}
                    placeholder="Write your answer. You'll compare it with a model answer after submitting."
                    value={answers[q.id] || ''}
                    onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
                  />
                )}
              </li>
            ))}
          </ol>

          <div className="submit-bar">
            <div className="submit-progress">
              <span>
                {answeredCount}/{questions.length} answered
              </span>
              <div className="meter" aria-hidden="true">
                <span style={{ width: `${(answeredCount / questions.length) * 100}%` }} />
              </div>
            </div>
            {error && <span className="submit-error">{error}</span>}
            <button type="button" className="btn btn-primary" disabled={!allAnswered || status === 'submitting'} onClick={handleSubmit}>
              {status === 'submitting' ? 'Saving…' : allAnswered ? 'Submit quiz' : 'Answer all to submit'}
            </button>
          </div>
        </>
      )}
    </AppShell>
  )
}
