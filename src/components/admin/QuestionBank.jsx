import { useCallback, useEffect, useRef, useState } from 'react'
import { SUBJECTS, subjectId, getSubject, getTopics, availableQuizTypes, QUIZ_TARGETS } from '../../constants/syllabus'
import QuestionEditor from './QuestionEditor'

const STATUS_LABEL = { pending: '⏳ generating', done: '✅ done', failed: '❌ failed' }

function ConfirmButton({ label, confirmLabel, onConfirm, className = '' }) {
  const [armed, setArmed] = useState(false)
  if (!armed) {
    return (
      <button type="button" className={`btn btn-small btn-secondary ${className}`} onClick={() => setArmed(true)}>
        {label}
      </button>
    )
  }
  return (
    <span className="confirm-group">
      <button
        type="button"
        className="btn btn-small btn-danger"
        onClick={() => {
          setArmed(false)
          onConfirm()
        }}
      >
        {confirmLabel}
      </button>
      <button type="button" className="btn btn-small btn-secondary" onClick={() => setArmed(false)}>
        Keep
      </button>
    </span>
  )
}

export default function QuestionBank({ api }) {
  const [subjectKey, setSubjectKey] = useState('am')
  const [unit, setUnit] = useState(1)
  const [quizType, setQuizType] = useState('theory')
  const [counts, setCounts] = useState({})
  const [selectedId, setSelectedId] = useState(null)
  const [questions, setQuestions] = useState(null)
  const [editing, setEditing] = useState(null)
  const [seedStatus, setSeedStatus] = useState({})
  const [bulkRunning, setBulkRunning] = useState(false)
  const [message, setMessage] = useState('')
  const stopBulk = useRef(false)
  const countsRequest = useRef(0)
  const questionsRequest = useRef(0)

  const subject = getSubject(subjectKey)
  const types = availableQuizTypes(subject, unit)
  const type = types.some((t) => t.id === quizType) ? quizType : types[0]?.id
  const topics = getTopics(subject, unit, type)
  const selected = topics.find((t) => t.id === selectedId) || null
  const target = QUIZ_TARGETS[type]
  const total = target.mcq + target.subjective
  const countFor = (t) => counts[`${type}|${t.name}`] || { mcq: 0, subjective: 0 }
  const isComplete = (t) => countFor(t).mcq >= target.mcq && countFor(t).subjective >= target.subjective
  const missing = topics.filter((t) => !isComplete(t))
  const topicQuery = (t) =>
    new URLSearchParams({ subject: subjectKey, unit: String(unit), quizType: type, topicId: t.id }).toString()

  // Filters change faster than responses arrive; only the newest request may update state.
  const loadCounts = useCallback(async () => {
    const id = ++countsRequest.current
    const r = await api(`/api/admin/questions?subject=${subjectKey}&unit=${unit}`)
    if (id === countsRequest.current && r && !r.error) setCounts(r.data.counts)
  }, [api, subjectKey, unit])

  const loadQuestions = useCallback(
    async (t) => {
      const id = ++questionsRequest.current
      const r = await api(`/api/admin/questions?${topicQuery(t)}`)
      if (id !== questionsRequest.current || !r) return
      if (r.error) setMessage(r.error)
      else setQuestions(r.data.questions)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [api, subjectKey, unit, type]
  )

  useEffect(() => {
    setCounts({})
    loadCounts()
    setSelectedId(null)
    setQuestions(null)
    setEditing(null)
  }, [loadCounts, type])

  useEffect(() => {
    setQuestions(null)
    setEditing(null)
    if (selected) loadQuestions(selected)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId])

  async function seed(t) {
    setSeedStatus((s) => ({ ...s, [t.id]: 'pending' }))
    const r = await api('/api/admin/seed', {
      method: 'POST',
      body: JSON.stringify({ subject: subjectKey, unit, quizType: type, topicId: t.id }),
    })
    const ok = r && !r.error
    setSeedStatus((s) => ({ ...s, [t.id]: ok ? 'done' : 'failed' }))
    await loadCounts()
    if (ok && selectedId === t.id) loadQuestions(t)
    return ok
  }

  async function seedAllMissing() {
    setBulkRunning(true)
    stopBulk.current = false
    for (const t of missing) {
      if (stopBulk.current) break
      await seed(t)
    }
    setBulkRunning(false)
  }

  async function saveQuestion(payload) {
    const isNew = editing === 'new'
    const r = await api('/api/admin/questions', {
      method: isNew ? 'POST' : 'PATCH',
      body: JSON.stringify(
        isNew
          ? { subject: subjectKey, unit, quizType: type, topicId: selected.id, question: payload }
          : { id: editing, question: payload }
      ),
    })
    if (!r) return 'Session expired'
    if (r.error) return r.error
    setEditing(null)
    setMessage(isNew ? 'Question added.' : 'Question updated.')
    await Promise.all([loadQuestions(selected), loadCounts()])
    return null
  }

  async function deleteQuestion(id) {
    const r = await api(`/api/admin/questions?id=${id}`, { method: 'DELETE' })
    if (r && !r.error) {
      setMessage('Question deleted.')
      await Promise.all([loadQuestions(selected), loadCounts()])
    }
  }

  async function deleteAll() {
    const r = await api(`/api/admin/questions?${topicQuery(selected)}`, { method: 'DELETE' })
    if (r && !r.error) {
      setMessage(`Deleted ${r.data.deleted} questions.`)
      setSeedStatus(({ [selected.id]: _cleared, ...rest }) => rest)
      await Promise.all([loadQuestions(selected), loadCounts()])
    }
  }

  return (
    <div>
      <div className="admin-filters card">
        <label>
          Subject
          <select value={subjectKey} onChange={(e) => setSubjectKey(e.target.value)}>
            {SUBJECTS.map((s) => (
              <option key={s.code} value={subjectId(s)}>
                {s.code} · {s.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Unit
          <select value={unit} onChange={(e) => setUnit(Number(e.target.value))}>
            {subject.units.map((u) => (
              <option key={u.unit} value={u.unit}>
                Unit {u.unit} · {u.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Quiz type
          <select value={type} onChange={(e) => setQuizType(e.target.value)}>
            {types.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {message && (
        <div className="info-msg admin-flash" onClick={() => setMessage('')}>
          {message}
        </div>
      )}

      <div className="admin-grid">
        <section className="card admin-topics">
          <div className="admin-topics-head">
            <h3>
              Topics <span className="pill">{topics.length - missing.length}/{topics.length} complete</span>
            </h3>
            {bulkRunning ? (
              <button type="button" className="btn btn-small btn-secondary" onClick={() => (stopBulk.current = true)}>
                Stop after current
              </button>
            ) : (
              missing.length > 0 && (
                <button type="button" className="btn btn-small btn-primary" onClick={seedAllMissing}>
                  Generate all missing ({missing.length})
                </button>
              )
            )}
          </div>
          <ul>
            {topics.map((t) => {
              const c = countFor(t)
              const have = c.mcq + c.subjective
              const status = seedStatus[t.id]
              return (
                <li key={t.id} className={`admin-topic ${selectedId === t.id ? 'admin-topic-active' : ''}`}>
                  <button type="button" className="admin-topic-main" onClick={() => setSelectedId(t.id)}>
                    {t.code && <b>{t.code}</b>} {t.label}
                  </button>
                  <span className={`pill ${isComplete(t) ? 'pill-good' : have ? 'pill-okay' : ''}`}>
                    {have}/{total}
                  </span>
                  {status && <span className={`seed-status seed-${status}`}>{STATUS_LABEL[status]}</span>}
                  {!isComplete(t) && status !== 'pending' && (
                    <button type="button" className="btn btn-small btn-secondary" disabled={bulkRunning} onClick={() => seed(t)}>
                      Generate
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        </section>

        <section className="card admin-questions">
          {!selected ? (
            <p className="muted">Pick a topic to see, edit or add its questions.</p>
          ) : (
            <>
              <div className="admin-questions-head">
                <div>
                  <p className="eyebrow">
                    {subject.code} · Unit {unit} · {type}
                  </p>
                  <h3>{selected.name}</h3>
                </div>
                <div className="row-gap">
                  <button type="button" className="btn btn-small btn-primary" onClick={() => setEditing('new')} disabled={editing === 'new'}>
                    + Add question
                  </button>
                  {questions?.length > 0 && (
                    <ConfirmButton label={`Delete all ${questions.length}`} confirmLabel="Yes, delete all" onConfirm={deleteAll} />
                  )}
                </div>
              </div>

              {editing === 'new' && <QuestionEditor onSave={saveQuestion} onCancel={() => setEditing(null)} />}

              {questions === null ? (
                <p className="muted">Loading…</p>
              ) : questions.length === 0 ? (
                <p className="muted">No questions yet. Generate them or add one manually.</p>
              ) : (
                <ol className="admin-q-list">
                  {questions.map((q, i) =>
                    editing === q.id ? (
                      <li key={q.id}>
                        <QuestionEditor initial={q} onSave={saveQuestion} onCancel={() => setEditing(null)} />
                      </li>
                    ) : (
                      <li key={q.id} className="admin-q card">
                        <div className="q-meta">
                          <span className="q-number">Q{i + 1}</span>
                          <span className={`pill pill-${q.difficulty}`}>{q.difficulty}</span>
                          <span className="pill">{q.type === 'mcq' ? 'MCQ' : 'written'}</span>
                          <span className="admin-q-actions">
                            <button type="button" className="btn btn-small btn-secondary" onClick={() => setEditing(q.id)}>
                              Edit
                            </button>
                            <ConfirmButton label="Delete" confirmLabel="Confirm delete" onConfirm={() => deleteQuestion(q.id)} />
                          </span>
                        </div>
                        <p className="q-text">{q.question}</p>
                        {q.type === 'mcq' ? (
                          <ul className="admin-options">
                            {q.options.map((o, j) => (
                              <li key={j} className={o === q.correct_answer ? 'admin-correct' : ''}>
                                <b>{'ABCD'[j]}.</b> {o} {o === q.correct_answer && '✓'}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="admin-model">
                            <b>Model answer:</b> {q.correct_answer}
                          </p>
                        )}
                        {q.explanation && <p className="muted admin-expl">💡 {q.explanation}</p>}
                      </li>
                    )
                  )}
                </ol>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  )
}
