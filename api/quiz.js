import { getUser, db, eq } from './_lib/supabase.js'
import { generateQuestions } from './_lib/generate.js'
import { getSubject, getUnit, findTopic, QUIZ_TARGETS } from '../src/constants/syllabus.js'

const MAX_GENERATION_ROUNDS = 3
const PUBLIC_FIELDS = 'id,type,question,options,difficulty'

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
  const key = { subject: subject.code, unit: unitNumber, quiz_type: type, topic: topic.name }
  const filter = `subject=${eq(key.subject)}&unit=eq.${unitNumber}&quiz_type=${eq(type)}&topic=${eq(key.topic)}`
  const target = QUIZ_TARGETS[type]
  const fetchRows = () => db(`questions?${filter}&select=${PUBLIC_FIELDS}`)

  let rows
  try {
    rows = await fetchRows()
  } catch (err) {
    console.error(err)
    return res.status(500).json({ error: 'Could not load questions' })
  }

  // LLMs often return fewer questions than asked, so top up until each type hits its target.
  for (let round = 0; round < MAX_GENERATION_ROUNDS; round++) {
    const need = {
      mcq: Math.max(target.mcq - rows.filter((r) => r.type === 'mcq').length, 0),
      subjective: Math.max(target.subjective - rows.filter((r) => r.type === 'subjective').length, 0),
    }
    if (need.mcq === 0 && need.subjective === 0) break

    try {
      const generated = await generateQuestions({
        subjectName: subject.name,
        unit: unitNumber,
        unitTitle: getUnit(subject, unitNumber).title,
        quizType: type,
        topic: topic.name,
        mcq: need.mcq,
        subjective: need.subjective,
        avoid: rows.map((r) => r.question).slice(0, 40),
      })

      const seen = new Set(rows.map((r) => r.question.toLowerCase()))
      const fresh = []
      for (const q of generated) {
        const k = q.question.toLowerCase()
        if (seen.has(k) || need[q.type] <= 0) continue
        seen.add(k)
        need[q.type]--
        fresh.push({ ...key, ...q })
      }

      if (fresh.length) {
        await db('questions?on_conflict=subject,unit,quiz_type,topic,question', {
          method: 'POST',
          body: fresh,
          prefer: 'resolution=ignore-duplicates,return=minimal',
        })
      }
      rows = await fetchRows()
    } catch (err) {
      console.error(`Generation round ${round + 1} failed for ${subject.code} U${unitNumber} ${type} "${topic.name}":`, err.message)
      if (rows.length === 0) return res.status(502).json({ error: 'generation_failed' })
      break
    }
  }

  if (rows.length === 0) return res.status(502).json({ error: 'generation_failed' })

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
