import { getUser } from './_lib/supabase.js'
import { fillTopic, GenerationError } from './_lib/questionBank.js'
import { getSubject, findTopic, QUIZ_TARGETS } from '../src/constants/syllabus.js'

function shuffle(list) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })

  const user = await getUser(req)
  if (!user) return res.status(401).json({ error: 'unauthorized' })

  const { subject: subjectParam, unit, type, topic: topicId } = req.query
  const subject = getSubject(subjectParam)
  const topic = subject && QUIZ_TARGETS[type] ? findTopic(subject, unit, type, topicId) : null
  if (!topic) return res.status(404).json({ error: 'Topic not found' })

  const unitNumber = Number(unit)
  let rows
  try {
    rows = await fillTopic({ subject, unitNumber, quizType: type, topic })
  } catch (err) {
    if (err instanceof GenerationError) return res.status(502).json({ error: 'generation_failed' })
    console.error(err)
    return res.status(500).json({ error: 'Could not load questions' })
  }

  const target = QUIZ_TARGETS[type]
  const mcqs = shuffle(rows.filter((r) => r.type === 'mcq')).slice(0, target.mcq)
  const written = shuffle(rows.filter((r) => r.type === 'subjective')).slice(0, target.subjective)

  return res.status(200).json({
    data: {
      subject: subject.code,
      unit: unitNumber,
      quizType: type,
      topic: topic.name,
      questions: [...mcqs, ...written],
    },
  })
}
