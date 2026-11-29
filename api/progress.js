import { getUser, db } from './_lib/supabase.js'

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })

  const user = await getUser(req)
  if (!user) return res.status(401).json({ error: 'unauthorized' })

  try {
    const attempts = await db(
      `quiz_attempts?student_id=eq.${user.id}&select=id,subject,unit,quiz_type,topic,score,attempted_at&order=attempted_at.desc&limit=2000`
    )
    return res.status(200).json({ data: attempts })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ error: 'Could not load your progress' })
  }
}
