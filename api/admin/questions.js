import { db, eq } from '../_lib/supabase.js'
import { isAdmin } from '../_lib/admin.js'
import { topicFilter } from '../_lib/questionBank.js'
import { normalizeQuestion } from '../_lib/generate.js'
import { getSubject, findTopic, QUIZ_TARGETS } from '../../src/constants/syllabus.js'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const FIELDS = 'id,type,question,options,correct_answer,explanation,difficulty,created_at'
const INVALID =
  'Question is incomplete. It needs text and a correct answer; MCQs need 4 different options and the correct answer must be one of them.'

function resolveTopic({ subject, unit, quizType, topicId }) {
  const s = getSubject(subject)
  const topic = s && QUIZ_TARGETS[quizType] ? findTopic(s, unit, quizType, topicId) : null
  return topic ? { subject: s, unit: Number(unit), quizType, topic } : null
}

async function list(req, res) {
  const { subject, unit, quizType, topicId } = req.query
  const s = getSubject(subject)
  if (!s || !Number(unit)) return res.status(400).json({ error: 'Pick a subject and unit' })

  if (!topicId) {
    const rows = await db(`questions?subject=${eq(s.code)}&unit=eq.${Number(unit)}&select=quiz_type,topic,type`)
    const counts = {}
    for (const r of rows) {
      const k = `${r.quiz_type}|${r.topic}`
      counts[k] = counts[k] || { mcq: 0, subjective: 0 }
      counts[k][r.type]++
    }
    return res.status(200).json({ data: { counts } })
  }

  const t = resolveTopic(req.query)
  if (!t) return res.status(404).json({ error: 'Topic not found' })
  const questions = await db(`questions?${topicFilter(t.subject.code, t.unit, quizType, t.topic.name)}&select=${FIELDS}&order=created_at.asc`)
  return res.status(200).json({ data: { questions } })
}

async function create(req, res) {
  const t = resolveTopic(req.body || {})
  if (!t) return res.status(400).json({ error: 'Topic not found' })
  const q = normalizeQuestion(req.body.question)
  if (!q) return res.status(400).json({ error: INVALID })
  try {
    const [row] = await db(`questions?select=${FIELDS}`, {
      method: 'POST',
      prefer: 'return=representation',
      body: { subject: t.subject.code, unit: t.unit, quiz_type: t.quizType, topic: t.topic.name, ...q },
    })
    return res.status(201).json({ data: { question: row } })
  } catch (err) {
    if (err.message.includes('-> 409')) return res.status(409).json({ error: 'That exact question already exists for this topic.' })
    throw err
  }
}

async function update(req, res) {
  const { id, question } = req.body || {}
  if (!UUID.test(id || '')) return res.status(400).json({ error: 'Missing question id' })
  const q = normalizeQuestion(question)
  if (!q) return res.status(400).json({ error: INVALID })
  try {
    const rows = await db(`questions?id=eq.${id}&select=${FIELDS}`, { method: 'PATCH', prefer: 'return=representation', body: q })
    if (!rows.length) return res.status(404).json({ error: 'Question not found' })
    return res.status(200).json({ data: { question: rows[0] } })
  } catch (err) {
    if (err.message.includes('-> 409')) return res.status(409).json({ error: 'That exact question already exists for this topic.' })
    throw err
  }
}

async function remove(req, res) {
  const { id } = req.query
  if (id) {
    if (!UUID.test(id)) return res.status(400).json({ error: 'Bad question id' })
    const rows = await db(`questions?id=eq.${id}&select=id`, { method: 'DELETE', prefer: 'return=representation' })
    return res.status(200).json({ data: { deleted: rows.length } })
  }
  const t = resolveTopic(req.query)
  if (!t) return res.status(400).json({ error: 'Topic not found' })
  const rows = await db(`questions?${topicFilter(t.subject.code, t.unit, t.quizType, t.topic.name)}&select=id`, {
    method: 'DELETE',
    prefer: 'return=representation',
  })
  return res.status(200).json({ data: { deleted: rows.length } })
}

export default async function handler(req, res) {
  if (!isAdmin(req)) return res.status(401).json({ error: 'unauthorized' })
  try {
    if (req.method === 'GET') return await list(req, res)
    if (req.method === 'POST') return await create(req, res)
    if (req.method === 'PATCH') return await update(req, res)
    if (req.method === 'DELETE') return await remove(req, res)
    return res.status(405).json({ error: 'Method not allowed' })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ error: 'Question bank request failed' })
  }
}
