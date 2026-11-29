import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { istDate, dayNumber, isoFromDayNumber } from '../lib/time'
import { scoreTone } from '../hooks/useProgress'

const DAYS = 90

function level(count) {
  if (count === 0) return 0
  if (count === 1) return 1
  if (count === 2) return 2
  return 3
}

const label = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })

export default function Heatmap({ attempts }) {
  const [selected, setSelected] = useState(null)

  const { cells, byDay, columns } = useMemo(() => {
    const byDay = new Map()
    for (const a of attempts) {
      const d = istDate(a.attempted_at)
      byDay.set(d, [...(byDay.get(d) || []), a])
    }
    const today = dayNumber(istDate(new Date()))
    const start = today - (DAYS - 1)
    const mondayOffset = (new Date(start * 86400000).getUTCDay() + 6) % 7
    const cells = []
    for (let i = 0; i < mondayOffset; i++) cells.push(null)
    for (let d = start; d <= today; d++) {
      const iso = isoFromDayNumber(d)
      cells.push({ iso, count: byDay.get(iso)?.length || 0 })
    }
    return { cells, byDay, columns: Math.ceil(cells.length / 7) }
  }, [attempts])

  const active = cells.filter((c) => c && c.count > 0).length
  const dayAttempts = selected ? byDay.get(selected) || [] : []

  return (
    <div className="heatmap card">
      <div className="heatmap-head">
        <h3>Last 90 days</h3>
        <span className="muted">
          {active} active {active === 1 ? 'day' : 'days'}
        </span>
      </div>
      <div className="heatmap-grid" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }} role="grid" aria-label="Quiz activity calendar">
        {cells.map((c, i) =>
          c ? (
            <button
              key={c.iso}
              type="button"
              className={`heat heat-${level(c.count)} ${selected === c.iso ? 'heat-selected' : ''}`}
              aria-label={`${label(c.iso)}: ${c.count} ${c.count === 1 ? 'quiz' : 'quizzes'}`}
              title={`${label(c.iso)}: ${c.count} ${c.count === 1 ? 'quiz' : 'quizzes'}`}
              onClick={() => setSelected(selected === c.iso ? null : c.iso)}
            />
          ) : (
            <span key={`pad-${i}`} className="heat heat-pad" aria-hidden="true" />
          )
        )}
      </div>
      <div className="heatmap-legend" aria-hidden="true">
        <span>Less</span>
        {[0, 1, 2, 3].map((l) => (
          <span key={l} className={`heat heat-${l}`} />
        ))}
        <span>More</span>
      </div>

      {selected && (
        <div className="heatmap-day">
          <b>{label(selected)}</b>
          {dayAttempts.length ? (
            <ul>
              {dayAttempts.map((a) => (
                <li key={a.id}>
                  <Link to={`/report/${a.id}`}>
                    {a.subject} U{a.unit} · {a.topic}
                  </Link>
                  <span className={`pill pill-${scoreTone(a.score)}`}>{a.score}%</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">No quizzes this day.</p>
          )}
        </div>
      )}
    </div>
  )
}
