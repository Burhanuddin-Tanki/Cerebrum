import { getUser, db } from './_lib/supabase.js'
import { awardAchievements } from './_lib/achievements.js'
import { computeStreak } from '../src/lib/time.js'

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })

  const user = await getUser(req)
  if (!user) return res.status(401).json({ error: 'unauthorized' })

  try {
    // Catches milestones that depend on time passing or on attempts made before a badge existed.
    await awardAchievements(user.id)
    const [attempts, achievements] = await Promise.all([
      db(
        `quiz_attempts?student_id=eq.${user.id}&select=id,subject,unit,quiz_type,topic,score,attempted_at&order=attempted_at.desc&limit=5000`
      ),
      db(`achievements?student_id=eq.${user.id}&select=achievement_key,earned_at&order=earned_at.asc`),
    ])
    return res.status(200).json({
      data: {
        attempts,
        streak: computeStreak(attempts.map((a) => a.attempted_at)),
        achievements: achievements.map((a) => ({ key: a.achievement_key, earnedAt: a.earned_at })),
      },
    })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ error: 'Could not load your progress' })
  }
}
