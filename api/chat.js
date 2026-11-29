import { getUser, db } from './_lib/supabase.js'
import { runLLM } from './_lib/generate.js'
import { SUBJECTS, subjectId, getTopics, availableQuizTypes } from '../src/constants/syllabus.js'

const LIMIT_PER_HOUR = 10
const WINDOW_MS = 3600000
const MAX_TURNS = 8
const MAX_CHARS = 2000

let siteMap
function buildSiteMap() {
  if (siteMap) return siteMap
  const lines = [
    'General pages: /dashboard (subjects, study plan, streak), /progress (activity calendar, achievements, full quiz history).',
  ]
  for (const s of SUBJECTS) {
    const sid = subjectId(s)
    lines.push(`\n${s.code} = ${s.fullName}: /subject/${sid}`)
    for (const u of s.units) {
      lines.push(` Unit ${u.unit} "${u.title}"`)
      for (const qt of availableQuizTypes(s, u.unit)) {
        lines.push(`  ${qt.label} list: /subject/${sid}/${u.unit}/${qt.id}`)
        for (const t of getTopics(s, u.unit, qt.id)) lines.push(`   - ${t.name} -> /quiz/${sid}/${u.unit}/${qt.id}/${t.id}`)
      }
    }
  }
  return (siteMap = lines.join('\n'))
}

async function consumeQuota(userId, retry = true) {
  const now = Date.now()
  const [row] = await db(`cere_usage?student_id=eq.${userId}&select=window_start,count`)
  if (!row || now - new Date(row.window_start).getTime() >= WINDOW_MS) {
    await db('cere_usage?on_conflict=student_id', {
      method: 'POST',
      body: { student_id: userId, window_start: new Date(now).toISOString(), count: 1 },
      prefer: 'resolution=merge-duplicates,return=minimal',
    })
    return { ok: true }
  }
  if (row.count >= LIMIT_PER_HOUR) {
    return { ok: false, retryAt: new Date(new Date(row.window_start).getTime() + WINDOW_MS).toISOString() }
  }
  // Conditional update so two parallel messages can't both use the last slot.
  const updated = await db(`cere_usage?student_id=eq.${userId}&count=eq.${row.count}`, {
    method: 'PATCH',
    body: { count: row.count + 1 },
    prefer: 'return=representation',
  })
  if (updated.length) return { ok: true }
  return retry ? consumeQuota(userId, false) : { ok: false, retryAt: null }
}

function systemPrompt(recent, page) {
  const history = recent.length
    ? recent.map((a) => `- ${a.subject} Unit ${a.unit} ${a.quiz_type}: "${a.topic}" scored ${a.score}%`).join('\n')
    : '- No quizzes yet.'
  return `You are Cere, the friendly study buddy inside Cerebrum, a quiz website for first-semester B.Tech CS/IT students at Symbiosis University of Applied Sciences, Indore.
You help with exactly two things: (1) finding things on Cerebrum and deciding what to study next, (2) short, clear explanations of topics in the syllabus below.

Rules:
- Answer exactly what was asked, first. Be warm and brief: about 100 words at most unless the student asks for a detailed explanation.
- Don't open with a greeting once the conversation has started. Only bring up the student's scores when they ask what to study, how they're doing, or when it directly helps the answer.
- Prefer linking straight to a quiz (/quiz/...) when recommending a topic.
- To point somewhere, use a markdown link with an exact path from the site map, like [COA Unit 3 practicals](/subject/coa/3/practical). Never invent paths and never link to external websites.
- Recommend quizzes from the student's results: retake topics under 60%, move on from topics above 80%, and suggest untouched topics in the same unit.
- If asked about anything unrelated to studying or Cerebrum, kindly steer back.
- You only see this student's own results listed below. You cannot see other students' data.
- Plain text only. You may use **bold** and short "- " lists. No headings, tables or HTML.

Student's recent quizzes (newest first):
${history}

Student is currently on page: ${page}

Site map (every valid path):
${buildSiteMap()}`
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const user = await getUser(req)
  if (!user) return res.status(401).json({ error: 'unauthorized' })

  const { messages, page } = req.body || {}
  const turns = (Array.isArray(messages) ? messages : [])
    .filter((m) => (m?.role === 'user' || m?.role === 'assistant') && typeof m.text === 'string' && m.text.trim())
    .slice(-MAX_TURNS)
    .map((m) => ({ role: m.role, text: m.text.slice(0, MAX_CHARS) }))
  if (!turns.length || turns[turns.length - 1].role !== 'user') {
    return res.status(400).json({ error: 'Send a message to Cere' })
  }

  try {
    const quota = await consumeQuota(user.id)
    if (!quota.ok) return res.status(429).json({ error: 'rate_limited', retryAt: quota.retryAt })

    const recent = await db(
      `quiz_attempts?student_id=eq.${user.id}&select=subject,unit,quiz_type,topic,score&order=attempted_at.desc&limit=5`
    )
    const safePage = typeof page === 'string' && page.startsWith('/') ? page.slice(0, 200) : '/dashboard'
    const reply = await runLLM({ system: systemPrompt(recent, safePage), messages: turns, temperature: 0.6 }, (text) => {
      if (!text.trim()) throw new Error('Empty reply')
      return text.trim()
    })
    return res.status(200).json({ data: { reply } })
  } catch (err) {
    console.error('Cere failed:', err.message)
    return res.status(502).json({ error: 'cere_unavailable' })
  }
}
