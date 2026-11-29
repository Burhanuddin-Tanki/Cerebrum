import { db, eq } from './supabase.js'
import { generateQuestions } from './generate.js'
import { getUnit, QUIZ_TARGETS } from '../../src/constants/syllabus.js'

const MAX_GENERATION_ROUNDS = 3

export const topicFilter = (subjectCode, unit, quizType, topicName) =>
  `subject=${eq(subjectCode)}&unit=eq.${Number(unit)}&quiz_type=${eq(quizType)}&topic=${eq(topicName)}`

export class GenerationError extends Error {}

// Tops up a topic until each question type reaches its target. LLMs often return
// fewer questions than asked, so this runs several rounds before giving up.
export async function fillTopic({ subject, unitNumber, quizType, topic, fields = 'id,type,question,options,difficulty' }) {
  const key = { subject: subject.code, unit: unitNumber, quiz_type: quizType, topic: topic.name }
  const filter = topicFilter(subject.code, unitNumber, quizType, topic.name)
  const target = QUIZ_TARGETS[quizType]
  const fetchRows = () => db(`questions?${filter}&select=${fields}&order=created_at.asc`)

  let rows = await fetchRows()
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
        quizType,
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
      console.error(`Generation round ${round + 1} failed for ${subject.code} U${unitNumber} ${quizType} "${topic.name}":`, err.message)
      if (rows.length === 0) throw new GenerationError(err.message)
      break
    }
  }
  if (rows.length === 0) throw new GenerationError('No questions generated')
  return rows
}
