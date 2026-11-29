import { Link } from 'react-router-dom'

export default function SubjectCard({ subject, to, percent, className = '' }) {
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
      <div className="subject-meta">
        <span>{subject.units.length} units</span>
        {percent != null && <span>{percent}% attempted</span>}
      </div>
      {percent != null && (
        <div className="meter" aria-hidden="true">
          <span style={{ width: `${percent}%` }} />
        </div>
      )}
    </Link>
  )
}
