import registry from '../data/curriculum_registry.json' with { type: 'json' }

const LOOK = {
  AM: { emoji: '🧮', color: '#FFC83D', tagline: 'Matrices, numerical methods, ODEs & Boolean algebra' },
  WT: { emoji: '🌐', color: '#4DA3FF', tagline: 'Internet, HTML, CSS, JavaScript & PHP' },
  COA: { emoji: '🖥️', color: '#9B7BFF', tagline: 'How computers really work inside' },
  PCC: { emoji: '💻', color: '#FF6B6B', tagline: 'From printf to classes and files' },
  SE: { emoji: '🧩', color: '#FF7AC6', tagline: 'Process models, UML, design & testing' },
  AIE: { emoji: '🤖', color: '#3DDC97', tagline: 'ML, prompt engineering & MongoDB' },
}

export const QUIZ_TYPES = [
  { id: 'theory', label: 'Theory', emoji: '📘', key: 'theory_topics' },
  { id: 'practical', label: 'Practical', emoji: '🧪', key: 'practical_tasks' },
  { id: 'skill', label: 'Skill', emoji: '🛠️', key: 'skill_tasks' },
]

function split(min) {
  const subjective = Math.round(min / 4)
  return { mcq: min - subjective, subjective }
}

export const QUIZ_TARGETS = {
  theory: split(registry.minimums.theory_topic_quiz),
  practical: split(registry.minimums.practical_task_quiz),
  skill: split(registry.minimums.skill_task_quiz),
}

export const SUBJECTS = registry.subjects.map((s) => ({
  code: s.id,
  name: s.name,
  fullName: s.full_name,
  ...LOOK[s.id],
  units: s.units,
}))

export const subjectId = (subject) => subject.code.toLowerCase()

export function getSubject(id) {
  return SUBJECTS.find((s) => subjectId(s) === String(id).toLowerCase()) || null
}

export function getSubjectByCode(code) {
  return SUBJECTS.find((s) => s.code === code) || null
}

export function getUnit(subject, unitNumber) {
  return subject?.units.find((u) => u.unit === Number(unitNumber)) || null
}

// Topic `name` is the stable key stored in the questions and quiz_attempts tables.
export function getTopics(subject, unitNumber, quizType) {
  const unit = getUnit(subject, unitNumber)
  const type = QUIZ_TYPES.find((q) => q.id === quizType)
  if (!unit || !type) return []
  return (unit[type.key] || []).map((item) => {
    const code = quizType === 'theory' ? null : item.id.split('-').pop()
    return {
      id: item.id.toLowerCase(),
      code,
      label: item.title,
      name: code ? `${code}: ${item.title}` : item.title,
      tool: item.tool || null,
    }
  })
}

export function findTopic(subject, unitNumber, quizType, topicId) {
  return getTopics(subject, unitNumber, quizType).find((t) => t.id === String(topicId).toLowerCase()) || null
}

export function findTopicByName(subject, unitNumber, quizType, name) {
  return getTopics(subject, unitNumber, quizType).find((t) => t.name === name) || null
}

export function availableQuizTypes(subject, unitNumber) {
  return QUIZ_TYPES.filter((qt) => getTopics(subject, unitNumber, qt.id).length > 0)
}

export function allTopicKeys(subject) {
  return subject.units.flatMap((u) =>
    QUIZ_TYPES.flatMap((qt) => getTopics(subject, u.unit, qt.id).map((t) => `${u.unit}|${qt.id}|${t.name}`))
  )
}
