import { SUBJECTS, QUIZ_TYPES, getTopics, getSubjectByCode, findTopicByName, subjectId } from '../constants/syllabus'
import { topicKey, scoreTone } from '../hooks/useProgress'

export const WEAK = 60
export const STRONG = 80
export const SKIP = 90

// Per-topic history from newest-first attempts; scores end up oldest-first.
export function topicStats(attempts) {
  const map = new Map()
  for (const a of [...attempts].reverse()) {
    const key = topicKey(a.subject, a.unit, a.quiz_type, a.topic)
    const s = map.get(key) || { subject: a.subject, unit: a.unit, quizType: a.quiz_type, topic: a.topic, scores: [] }
    s.scores.push(a.score)
    s.lastAt = a.attempted_at
    s.lastId = a.id
    map.set(key, s)
  }
  for (const s of map.values()) {
    s.latest = s.scores[s.scores.length - 1]
    s.count = s.scores.length
  }
  return map
}

export const isSkippable = (s) => s.scores.filter((x) => x >= SKIP).length >= 2 && s.latest >= SKIP

export function quizPath(subject, unit, quizType, topicId) {
  return `/quiz/${subjectId(subject)}/${unit}/${quizType}/${topicId}`
}

export function statLink(s) {
  const subject = getSubjectByCode(s.subject)
  const topic = subject && findTopicByName(subject, s.unit, s.quizType, s.topic)
  return topic ? quizPath(subject, s.unit, s.quizType, topic.id) : null
}

export function unitStats(subject, stats) {
  return subject.units.map((u) => {
    const items = QUIZ_TYPES.flatMap((qt) =>
      getTopics(subject, u.unit, qt.id).map((t) => ({
        ...t,
        quizType: qt.id,
        stat: stats.get(topicKey(subject.code, u.unit, qt.id, t.name)),
      }))
    )
    const attempted = items.filter((i) => i.stat)
    const avg = attempted.length ? Math.round(attempted.reduce((n, i) => n + i.stat.latest, 0) / attempted.length) : null
    return { unit: u.unit, title: u.title, total: items.length, attempted: attempted.length, avg, tone: avg == null ? null : scoreTone(avg), items }
  })
}

export function subjectSummary(subject, stats) {
  const units = unitStats(subject, stats)
  const total = units.reduce((n, u) => n + u.total, 0)
  const scored = units.flatMap((u) => u.items.filter((i) => i.stat))
  const avg = scored.length ? Math.round(scored.reduce((n, i) => n + i.stat.latest, 0) / scored.length) : null
  return { percent: total ? Math.round((scored.length / total) * 100) : 0, avg, units }
}

export const focusList = (stats) => [...stats.values()].filter((s) => s.latest < WEAK).sort((a, b) => a.latest - b.latest)
export const skipList = (stats) => [...stats.values()].filter(isSkippable)

// Heuristic: ~45 min per weak topic, ~15 min per middling one, per unit, capped at 4 hrs.
export function studyPlan(stats) {
  const plan = []
  for (const subject of SUBJECTS) {
    for (const u of unitStats(subject, stats)) {
      const weak = u.items.filter((i) => i.stat && i.stat.latest < WEAK)
      const okay = u.items.filter((i) => i.stat && i.stat.latest >= WEAK && i.stat.latest <= STRONG)
      if (!weak.length && !okay.length) continue
      const hours = Math.min(4, Math.max(0.5, Math.round((weak.length * 0.75 + okay.length * 0.25) * 2) / 2))
      const first = weak[0] || okay[0]
      plan.push({ subject, unit: u, weak, okay, hours, link: quizPath(subject, u.unit, first.quizType, first.id) })
    }
  }
  return plan.sort((a, b) => b.hours - a.hours || b.weak.length - a.weak.length).slice(0, 4)
}

export function nextUp(stats) {
  const recent = [...stats.values()].sort((a, b) => (a.lastAt < b.lastAt ? 1 : -1))[0]
  const subjects = recent ? [getSubjectByCode(recent.subject), ...SUBJECTS] : SUBJECTS
  for (const subject of subjects) {
    for (const u of unitStats(subject, stats)) {
      const item = u.items.find((i) => !i.stat)
      if (item) return { subject, unit: u, item, link: quizPath(subject, u.unit, item.quizType, item.id) }
    }
  }
  return null
}

export function reportInsights(report, stats) {
  const subject = getSubjectByCode(report.subject)
  const stat = stats.get(topicKey(report.subject, report.unit, report.quizType, report.topic))
  const previous = stat && stat.count > 1 ? stat.scores[stat.scores.length - 2] : null
  const unit = subject ? unitStats(subject, stats).find((u) => u.unit === report.unit) : null
  const others = unit ? unit.items.filter((i) => i.name !== report.topic) : []

  const byDifficulty = ['easy', 'medium', 'hard'].map((level) => {
    const items = report.items.filter((i) => i.difficulty === level && (i.type === 'mcq' || i.selfMark))
    const right = items.filter((i) => (i.type === 'mcq' ? i.correct : i.selfMark === 'got_it')).length
    return { level, right, total: items.length }
  })

  const sameType = others.filter((i) => i.quizType === report.quizType)
  const order = unit ? unit.items.filter((i) => i.quizType === report.quizType).map((i) => i.name) : []
  const after = sameType.filter((i) => order.indexOf(i.name) > order.indexOf(report.topic))
  const notStrong = (i) => !i.stat || i.stat.latest <= STRONG
  const next = after.find(notStrong) || others.find(notStrong) || null

  return {
    subject,
    previous,
    skippable: stat ? isSkippable(stat) : false,
    byDifficulty,
    strong: others.filter((i) => i.stat && i.stat.latest > STRONG),
    weak: others.filter((i) => i.stat && i.stat.latest < WEAK),
    next: next && subject ? { ...next, link: quizPath(subject, report.unit, next.quizType, next.id) } : null,
  }
}
