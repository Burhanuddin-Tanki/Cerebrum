import { useEffect, useRef } from 'react'
import { achievementByKey } from '../constants/achievements'

const COLORS = ['#ffc83d', '#4da3ff', '#9b7bff', '#ff6b6b', '#ff7ac6', '#3ddc97']
const CONFETTI = Array.from({ length: 36 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: (i % 9) * 0.12,
  color: COLORS[i % COLORS.length],
  spin: (i * 53) % 360,
}))

export default function AchievementOverlay({ keys, onClose }) {
  const buttonRef = useRef(null)
  const badges = keys.map(achievementByKey).filter(Boolean)

  useEffect(() => {
    buttonRef.current?.focus()
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  if (!badges.length) return null

  return (
    <div className="unlock-backdrop" onClick={onClose}>
      <div className="confetti" aria-hidden="true">
        {CONFETTI.map((c, i) => (
          <span key={i} style={{ left: `${c.left}%`, animationDelay: `${c.delay}s`, background: c.color, '--spin': `${c.spin}deg` }} />
        ))}
      </div>
      <div
        className="unlock-card"
        role="dialog"
        aria-modal="true"
        aria-label="Achievement unlocked"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="eyebrow">{badges.length > 1 ? `${badges.length} achievements unlocked` : 'Achievement unlocked'}</p>
        <div className="unlock-badges">
          {badges.map((b, i) => (
            <div key={b.key} className="unlock-badge" style={{ animationDelay: `${0.15 + i * 0.15}s` }}>
              <span className="unlock-emoji" aria-hidden="true">
                {b.emoji}
              </span>
              <b>{b.name}</b>
              <small>{b.rule}</small>
            </div>
          ))}
        </div>
        <button ref={buttonRef} type="button" className="btn btn-primary btn-big" onClick={onClose}>
          Let's go!
        </button>
      </div>
    </div>
  )
}
