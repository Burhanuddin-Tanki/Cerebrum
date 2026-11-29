import { getUser, db, eq, inList } from './_lib/supabase.js'
import { getSubject, findTopic, QUIZ_TARGETS } from '../src/constants/syllabus.js'
import { awardAchievements } from './_lib/achievements.js'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const MARKS = ['got_it', 'needs_work']

function computeScore(items) {
  if (!items.length) return 0
  const earned = items.filter((i) => (i.type === 'mcq' ? i.correct : i.self_mark === 'got_it')).length
  return Math.round((earned / items.length) * 100)
}

async function loadOwnAttempt(id, userId) {
  if (!UUID.test(id || '')) return null
  const rows = await db(`quiz_attempts?id=eq.${id}&student_id=eq.${userId}&select=*`)
  return rows[0] || null
}

async function createAttempt(req, res, user) {
  const { subject: subjectParam, unit, quizType, topicId, answers, durationSeconds } = req.body || {}
  const subject = getSubject(subjectParam)
  const topic = subject && QUIZ_TARGETS[quizType] ? findTopic(subject, unit, quizType, topicId) : null
  if (!topic) return res.status(400).json({ error: 'Unknown topic' })

  const ids = Object.keys(answers || {}).filter((id) => UUID.test(id))
  if (!ids.length || ids.length > 60) return res.status(400).json({ error: 'No answers submitted' })

  const questions = await db(
    `questions?id=${inList(ids)}&subject=${eq(subject.code)}&unit=eq.${Number(unit)}&quiz_type=${eq(quizType)}&topic=${eq(topic.name)}&select=id,type,correct_answer`
  )
  if (questions.length !== ids.length) return res.status(400).json({ error: 'Some questions do not belong to this quiz' })

  const byId = Object.fromEntries(questions.map((q) => [q.id, q]))
  const items = ids.map((id) => {
    const q = byId[id]
    const answer = String(answers[id] ?? '').slice(0, 5000)
    return {
      question_id: id,
      type: q.type,
      answer,
      correct: q.type === 'mcq' ? answer === q.correct_answer : null,
      self_mark: null,
    }
  })

  const [row] = await db('quiz_attempts?select=id', {
    method: 'POST',
    prefer: 'return=representation',
    body: {
      student_id: user.id,
      subject: subject.code,
      unit: Number(unit),
      quiz_type: quizType,
      topic: topic.name,
      score: computeScore(items),
      answers: {
        items,
        duration_seconds: Number.isFinite(durationSeconds) ? Math.min(Math.max(Math.round(durationSeconds), 0), 86400) : null,
      },
    },
  })
  const newAchievements = await awardAchievements(user.id)
  return res.status(201).json({ data: { id: row.id, newAchievements } })
}

async function getAttempt(req, res, user) {
  const attempt = await loadOwnAttempt(req.query.id, user.id)
  if (!attempt) return res.status(404).json({ error: 'Attempt not found' })

  const items = attempt.answers?.items || []
  const questions = items.length
    ? await db(
        `questions?id=${inList(items.map((i) => i.question_id))}&select=id,type,question,options,correct_answer,explanation,difficulty`
      )
    : []
  const byId = Object.fromEntries(questions.map((q) => [q.id, q]))

  return res.status(200).json({
    data: {
      id: attempt.id,
      subject: attempt.subject,
      unit: attempt.unit,
      quizType: attempt.quiz_type,
      topic: attempt.topic,
      score: attempt.score,
      attemptedAt: attempt.attempted_at,
      items: items
        .filter((i) => byId[i.question_id])
        .map((i) => ({ ...byId[i.question_id], answer: i.answer, correct: i.correct, selfMark: i.self_mark })),
    },
  })
}

async function markAttempt(req, res, user) {
  const { id, marks } = req.body || {}
  const attempt = await loadOwnAttempt(id, user.id)
  if (!attempt) return res.status(404).json({ error: 'Attempt not found' })

  const items = (attempt.answers?.items || []).map((i) => {
    const mark = marks?.[i.question_id]
    return i.type === 'subjective' && MARKS.includes(mark) ? { ...i, self_mark: mark } : i
  })
  const score = computeScore(items)

  await db(`quiz_attempts?id=eq.${attempt.id}&student_id=eq.${user.id}`, {
    method: 'PATCH',
    prefer: 'return=minimal',
    body: { score, answers: { ...attempt.answers, items } },
  })
  const newAchievements = await awardAchievements(user.id)
  return res.status(200).json({ data: { score, newAchievements } })
}

export default async function handler(req, res) {
  const user = await getUser(req)
  if (!user) return res.status(401).json({ error: 'unauthorized' })

  try {
    if (req.method === 'GET') return await getAttempt(req, res, user)
    if (req.method === 'POST') return await createAttempt(req, res, user)
    if (req.method === 'PATCH') return await markAttempt(req, res, user)
    return res.status(405).json({ error: 'Method not allowed' })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ error: 'Something went wrong saving your quiz' })
  }
}
