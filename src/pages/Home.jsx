import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { SUBJECTS, subjectId } from '../constants/syllabus'
import SubjectCard from '../components/SubjectCard'
import { useReveal } from '../hooks/useReveal'

const STEPS = [
  { emoji: '🎯', title: 'Pick a topic', text: 'Every theory topic, practical and skill task from your Sem 1 curriculum, unit by unit.' },
  { emoji: '⚡', title: 'Take the quiz', text: '20 questions per theory topic: MCQs plus written answers, from easy to hard.' },
  { emoji: '📊', title: 'Know where you stand', text: 'See what you nailed, what you missed and exactly what to revise next.' },
]

export default function Home() {
  const openerRef = useRef(null)
  const [signedIn, setSignedIn] = useState(false)
  useReveal()

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) => setSignedIn(!!data.session))
      .catch(() => {})
  }, [])

  useEffect(() => {
    const el = openerRef.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    el.classList.add('opener--live')

    let frame = 0
    const update = () => {
      frame = 0
      const travel = el.offsetHeight - window.innerHeight
      const progress = travel > 0 ? Math.min(Math.max(-el.getBoundingClientRect().top / travel, 0), 1) : 1
      el.style.setProperty('--p', progress.toFixed(3))
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [])

  const startLink = signedIn ? '/dashboard' : '/signup'
  const subjectLink = (s) => (signedIn ? `/subject/${subjectId(s)}` : '/signup')

  return (
    <div className="home">
      <header className="home-nav">
        <div className="container topbar-inner">
          <Link to="/" className="brand">
            <span aria-hidden="true">🧠</span> Cerebrum
          </Link>
          <nav className="topbar-nav">
            {signedIn ? (
              <Link to="/dashboard" className="btn btn-small btn-primary">
                My dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="topbar-link">
                  Log in
                </Link>
                <Link to="/signup" className="btn btn-small btn-primary">
                  Sign up free
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <section className="opener" ref={openerRef}>
        <div className="opener-sticky">
          <div className="opener-stage">
            <p className="eyebrow">Sem 1 · B.Tech CS/IT</p>
            <h1 className="stage-title">
              Study smarter,
              <br />
              not harder.
            </h1>
            <p className="stage-lead">
              Quizzes for every topic in your syllabus, and a report card that tells you exactly what to study next.
            </p>
            <div className="bubbles" aria-hidden="true">
              {SUBJECTS.map((s, i) => (
                <span key={s.code} className="bubble" style={{ '--c': s.color, '--i': i }}>
                  <span className="bubble-emoji">{s.emoji}</span>
                  <b>{s.code}</b>
                </span>
              ))}
            </div>
            <div className="hero-ctas">
              <Link to={startLink} className="btn btn-primary btn-big">
                Start quizzing →
              </Link>
              <a href="#subjects" className="btn btn-secondary btn-big">
                See subjects
              </a>
            </div>
          </div>

          <div className="door door-left" aria-hidden="true">
            <span className="door-word">Cere</span>
          </div>
          <div className="door door-right" aria-hidden="true">
            <span className="door-word">brum</span>
          </div>
          <div className="seam-badge" aria-hidden="true">
            <span>🧠</span>
            <small>scroll to open</small>
          </div>
        </div>
      </section>

      <section id="subjects" className="container home-section">
        <div className="section-head reveal">
          <p className="eyebrow">Six subjects · 30 units</p>
          <h2>Pick your battlefield</h2>
        </div>
        <div className="subject-grid">
          {SUBJECTS.map((s, i) => (
            <div key={s.code} className="reveal" style={{ '--delay': `${i * 70}ms` }}>
              <SubjectCard subject={s} to={subjectLink(s)} />
            </div>
          ))}
        </div>
      </section>

      <section className="container home-section">
        <div className="section-head reveal">
          <p className="eyebrow">How it works</p>
          <h2>Three steps. Zero guesswork.</h2>
        </div>
        <div className="steps">
          {STEPS.map((step, i) => (
            <div key={step.title} className="step card reveal" style={{ '--delay': `${i * 90}ms` }}>
              <span className="step-emoji" aria-hidden="true">
                {step.emoji}
              </span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </div>
          ))}
        </div>
        <div className="cta-band reveal">
          <h2>Your exams won't wait. Neither should you.</h2>
          <Link to={startLink} className="btn btn-primary btn-big">
            {signedIn ? 'Go to my subjects →' : 'Create a free account →'}
          </Link>
        </div>
      </section>

      <footer className="home-footer container">Made for Symbiosis University of Applied Sciences, Indore · Cerebrum</footer>
    </div>
  )
}
