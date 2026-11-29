import { isAdmin } from '../_lib/admin.js'
import { fillTopic, GenerationError } from '../_lib/questionBank.js'
import { getSubject, findTopic, QUIZ_TARGETS } from '../../src/constants/syllabus.js'

export default async function handler(req, res) {
  if (!isAdmin(req)) return res.status(401).json({ error: 'unauthorized' })
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { subject: subjectParam, unit, quizType, topicId } = req.body || {}
  const subject = getSubject(subjectParam)
  const topic = subject && QUIZ_TARGETS[quizType] ? findTopic(subject, unit, quizType, topicId) : null
  if (!topic) return res.status(400).json({ error: 'Topic not found' })

  try {
    const rows = await fillTopic({ subject, unitNumber: Number(unit), quizType, topic, fields: 'id,type,question' })
    const target = QUIZ_TARGETS[quizType]
    const mcq = rows.filter((r) => r.type === 'mcq').length
    const subjective = rows.filter((r) => r.type === 'subjective').length
    return res.status(200).json({
      data: { mcq, subjective, complete: mcq >= target.mcq && subjective >= target.subjective },
    })
  } catch (err) {
    if (err instanceof GenerationError) return res.status(502).json({ error: 'generation_failed' })
    console.error(err)
    return res.status(500).json({ error: 'Seeding failed' })
  }
}
