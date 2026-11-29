import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import AppShell, { Crumbs } from '../components/AppShell'
import { getSubject, subjectId, availableQuizTypes, getTopics } from '../constants/syllabus'
import { useProgress, latestByTopic, topicKey } from '../hooks/useProgress'

export default function Subject() {
  const { subjectId: id } = useParams()
  const subject = getSubject(id)
  const { attempts } = useProgress()
  const latest = useMemo(() => latestByTopic(attempts), [attempts])

  if (!subject) {
    return (
      <AppShell>
        <div className="empty card">
          <h2>Subject not found</h2>
          <Link to="/dashboard" className="btn btn-primary">
            Back to subjects
          </Link>
        </div>
      </AppShell>
    )
  }

  const totalTopics = subject.units.reduce((n, u) => n + u.theory_topics.length, 0)

  return (
    <AppShell>
      <Crumbs items={[{ label: 'Subjects', to: '/dashboard' }, { label: subject.code }]} />
      <section className="banner" style={{ '--c': subject.color }}>
        <span className="banner-emoji" aria-hidden="true">
          {subject.emoji}
        </span>
        <div>
          <p className="eyebrow">{subject.code}</p>
          <h1>{subject.fullName}</h1>
          <p>
            {subject.units.length} units · {totalTopics} theory topics
          </p>
        </div>
      </section>

      <div className="unit-grid">
        {subject.units.map((unit) => (
          <div key={unit.unit} className="unit-card card" style={{ '--c': subject.color }}>
            <span className="unit-number">Unit {unit.unit}</span>
            <h3>{unit.title}</h3>
            <div className="type-links">
              {availableQuizTypes(subject, unit.unit).map((qt) => {
                const topics = getTopics(subject, unit.unit, qt.id)
                const done = topics.filter((t) => latest.has(topicKey(subject.code, unit.unit, qt.id, t.name))).length
                return (
                  <Link key={qt.id} to={`/subject/${subjectId(subject)}/${unit.unit}/${qt.id}`} className="type-link">
                    <span>
                      {qt.emoji} {qt.label}
                    </span>
                    <small>
                      {done}/{topics.length} {qt.id === 'theory' ? 'topic' : 'task'}
                      {topics.length === 1 ? '' : 's'}
                    </small>
                  </Link>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </AppShell>
  )
}
