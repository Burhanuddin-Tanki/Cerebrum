import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import AppShell, { Crumbs } from '../components/AppShell'
import { getSubject, getUnit, getTopics, subjectId, QUIZ_TYPES, availableQuizTypes } from '../constants/syllabus'
import { useProgress, latestByTopic, topicKey, scoreTone, formatDate } from '../hooks/useProgress'

export default function TopicList() {
  const { subjectId: id, unit: unitParam, quizType } = useParams()
  const subject = getSubject(id)
  const unit = getUnit(subject, unitParam)
  const type = QUIZ_TYPES.find((q) => q.id === quizType)
  const topics = subject && unit && type ? getTopics(subject, unit.unit, quizType) : []
  const { attempts, loading } = useProgress()
  const latest = useMemo(() => latestByTopic(attempts), [attempts])

  if (!topics.length) {
    return (
      <AppShell>
        <div className="empty card">
          <h2>Nothing here</h2>
          <p className="muted">This unit doesn't have that quiz type.</p>
          <Link to={subject ? `/subject/${subjectId(subject)}` : '/dashboard'} className="btn btn-primary">
            Go back
          </Link>
        </div>
      </AppShell>
    )
  }

  const base = `/subject/${subjectId(subject)}`

  return (
    <AppShell>
      <Crumbs
        items={[
          { label: 'Subjects', to: '/dashboard' },
          { label: subject.code, to: base },
          { label: `Unit ${unit.unit} · ${type.label}` },
        ]}
      />
      <section className="page-head">
        <p className="eyebrow" style={{ color: 'var(--ink)' }}>
          <span className="dot" style={{ background: subject.color }} /> {subject.name} · Unit {unit.unit}
        </p>
        <h1>{unit.title}</h1>
        <div className="tabs">
          {availableQuizTypes(subject, unit.unit).map((qt) => (
            <Link key={qt.id} to={`${base}/${unit.unit}/${qt.id}`} className={`tab ${qt.id === quizType ? 'tab-active' : ''}`}>
              {qt.emoji} {qt.label}
            </Link>
          ))}
        </div>
      </section>

      <ol className="topic-list">
        {topics.map((t, i) => {
          const last = latest.get(topicKey(subject.code, unit.unit, quizType, t.name))
          return (
            <li key={t.id}>
              <Link to={`/quiz/${subjectId(subject)}/${unit.unit}/${quizType}/${t.id}`} className="topic-row card">
                <span className="topic-index" style={{ background: subject.color }}>
                  {t.code || i + 1}
                </span>
                <span className="topic-main">
                  <b>{t.label}</b>
                  {t.tool && <small>Tool: {t.tool}</small>}
                </span>
                {loading ? (
                  <span className="pill">…</span>
                ) : last ? (
                  <span className={`pill pill-${scoreTone(last.score)}`}>
                    {last.score}% · {formatDate(last.attempted_at)}
                  </span>
                ) : (
                  <span className="pill">Not attempted</span>
                )}
                <span className="topic-go" aria-hidden="true">
                  →
                </span>
              </Link>
            </li>
          )
        })}
      </ol>
    </AppShell>
  )
}
