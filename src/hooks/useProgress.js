import { useEffect, useState } from 'react'
import { apiFetch } from '../lib/apiClient'

export const topicKey = (subjectCode, unit, quizType, topicName) => `${subjectCode}|${unit}|${quizType}|${topicName}`

export function useProgress() {
  const [state, setState] = useState({ attempts: [], loading: true, error: '' })

  useEffect(() => {
    let alive = true
    apiFetch('/api/progress')
      .then((r) => {
        if (!alive) return
        setState(r.error ? { attempts: [], loading: false, error: r.error } : { attempts: r.data, loading: false, error: '' })
      })
      .catch(() => alive && setState({ attempts: [], loading: false, error: 'Could not reach the server' }))
    return () => {
      alive = false
    }
  }, [])

  return state
}

// Attempts arrive newest-first, so the first one seen per topic is the latest.
export function latestByTopic(attempts) {
  const map = new Map()
  for (const a of attempts) {
    const key = topicKey(a.subject, a.unit, a.quiz_type, a.topic)
    const entry = map.get(key)
    if (entry) entry.count++
    else map.set(key, { ...a, count: 1 })
  }
  return map
}

export function scoreTone(score) {
  if (score >= 80) return 'good'
  if (score >= 60) return 'okay'
  return 'weak'
}

export function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })
}
