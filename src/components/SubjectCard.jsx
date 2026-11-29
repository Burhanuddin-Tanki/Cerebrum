import { Link } from 'react-router-dom'

export default function SubjectCard({ subject, to, percent, avg, units, className = '' }) {
  return (
    <Link to={to} className={`subject-card ${className}`} style={{ '--c': subject.color }}>
      <div className="subject-card-top">
        <span className="subject-emoji" aria-hidden="true">
          {subject.emoji}
        </span>
        <span className="subject-code">{subject.code}</span>
      </div>
      <h3>{subject.name}</h3>
      <p>{subject.tagline}</p>
      {units && (
        <div className="unit-dots" aria-label="Unit strength">
          {units.map((u) => (
            <span key={u.unit} className={`unit-dot ${u.tone ? `tone-${u.tone}` : ''}`} title={`Unit ${u.unit}${u.avg != null ? `: ${u.avg}%` : ': not started'}`}>
              {u.unit}
            </span>
          ))}
        </div>
      )}
      <div className="subject-meta">
        <span>{percent != null ? `${percent}% attempted` : `${subject.units.length} units`}</span>
        {avg != null && <span>avg {avg}%</span>}
      </div>
      {percent != null && (
        <div className="meter" aria-hidden="true">
          <span style={{ width: `${percent}%` }} />
        </div>
      )}
    </Link>
  )
}
