import { db, inList } from '../_lib/supabase.js'
import { isAdmin } from '../_lib/admin.js'
import { computeStreak } from '../../src/lib/time.js'

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const PER_PAGE = 1000
const MAX_PAGES = 10
const MAX_RESULTS = 50

async function authAdmin(path) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/admin/${path}`, {
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
  })
  if (!res.ok) throw new Error(`Auth admin ${path.split('?')[0]} -> ${res.status}`)
  return res.json()
}

const profile = (u) => ({
  id: u.id,
  email: u.email,
  name: u.user_metadata?.full_name || '',
  joinedAt: u.created_at,
  lastSignInAt: u.last_sign_in_at || null,
})

async function search(req, res) {
  const q = String(req.query.q || '').trim().toLowerCase()
  const users = []
  for (let page = 1; page <= MAX_PAGES; page++) {
    const { users: batch = [] } = await authAdmin(`users?page=${page}&per_page=${PER_PAGE}`)
    users.push(...batch)
    if (batch.length < PER_PAGE) break
  }
  const matches = users
    .map(profile)
    .filter((u) => !q || u.email.toLowerCase().includes(q) || u.name.toLowerCase().includes(q))
    .sort((a, b) => (a.joinedAt < b.joinedAt ? 1 : -1))
    .slice(0, MAX_RESULTS)

  const attempts = matches.length
    ? await db(`quiz_attempts?student_id=${inList(matches.map((m) => m.id))}&select=student_id,score,attempted_at`)
    : []
  const stats = {}
  for (const a of attempts) {
    const s = (stats[a.student_id] = stats[a.student_id] || { quizzes: 0, total: 0, lastQuizAt: null })
    s.quizzes++
    s.total += a.score
    if (!s.lastQuizAt || a.attempted_at > s.lastQuizAt) s.lastQuizAt = a.attempted_at
  }
  return res.status(200).json({
    data: {
      students: matches.map((m) => {
        const s = stats[m.id]
        return { ...m, quizzes: s?.quizzes || 0, avg: s ? Math.round(s.total / s.quizzes) : null, lastQuizAt: s?.lastQuizAt || null }
      }),
    },
  })
}

async function detail(req, res) {
  const { id } = req.query
  if (!UUID.test(id)) return res.status(400).json({ error: 'Bad student id' })
  const [user, attempts, achievements] = await Promise.all([
    authAdmin(`users/${id}`),
    db(`quiz_attempts?student_id=eq.${id}&select=id,subject,unit,quiz_type,topic,score,attempted_at&order=attempted_at.desc&limit=5000`),
    db(`achievements?student_id=eq.${id}&select=achievement_key,earned_at&order=earned_at.asc`),
  ])
  return res.status(200).json({
    data: {
      student: profile(user),
      attempts,
      streak: computeStreak(attempts.map((a) => a.attempted_at)),
      achievements: achievements.map((a) => a.achievement_key),
    },
  })
}

export default async function handler(req, res) {
  if (!isAdmin(req)) return res.status(401).json({ error: 'unauthorized' })
  if (req.method !== 'GET') return res.status(405).json({ error: 'Read only' })
  try {
    return req.query.id ? await detail(req, res) : await search(req, res)
  } catch (err) {
    console.error(err)
    return res.status(500).json({ error: 'Could not load students' })
  }
}
