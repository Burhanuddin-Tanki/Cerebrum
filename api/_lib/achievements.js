import { db } from './supabase.js'
import { SUBJECTS, allTopicKeys } from '../../src/constants/syllabus.js'
import { istHour, computeStreak } from '../../src/lib/time.js'

const WEEK_MS = 7 * 86400000
const keyOf = (a) => `${a.subject}|${a.unit}|${a.quiz_type}|${a.topic}`

export function earnedKeys(attempts) {
  const earned = new Set()
  if (!attempts.length) return earned
  earned.add('first_spark')

  const times = attempts.map((a) => new Date(a.attempted_at).getTime())
  for (let i = 0; i < attempts.length; i++) {
    const topics = new Set()
    for (let j = i; j < attempts.length && times[j] - times[i] < WEEK_MS; j++) topics.add(keyOf(attempts[j]))
    if (topics.size >= 5) {
      earned.add('on_a_roll')
      break
    }
  }

  if (attempts.some((a) => a.score >= 90)) earned.add('big_brain')
  if (attempts.some((a) => a.score === 100)) earned.add('perfectionist')
  if (attempts.some((a) => { const h = istHour(a.attempted_at); return h >= 23 || h < 4 })) earned.add('night_owl')
  if (attempts.some((a) => Number(a.duration) > 0 && Number(a.duration) < 180 && a.score >= 60)) earned.add('speed_runner')

  const failed = new Set()
  for (const a of attempts) {
    const k = keyOf(a)
    if (a.score >= 80 && failed.has(k)) earned.add('comeback_kid')
    if (a.score < 60) failed.add(k)
  }

  const { longest } = computeStreak(attempts.map((a) => a.attempted_at))
  if (longest >= 3) earned.add('streak_starter')
  if (longest >= 7) earned.add('week_warrior')
  if (longest >= 14) earned.add('fortnight_fighter')

  const done = new Set(attempts.map(keyOf))
  let allSubjects = true
  for (const subject of SUBJECTS) {
    const keys = allTopicKeys(subject).map((k) => `${subject.code}|${k}`)
    if (subject.units.some((u) => keys.filter((k) => k.startsWith(`${subject.code}|${u.unit}|`)).every((k) => done.has(k)))) {
      earned.add('unit_commander')
    }
    if (keys.every((k) => done.has(k))) earned.add('subject_conqueror')
    else allSubjects = false
  }
  if (allSubjects) earned.add('the_completionist')

  return earned
}

export async function awardAchievements(userId) {
  try {
    const [attempts, existing] = await Promise.all([
      db(
        `quiz_attempts?student_id=eq.${userId}&select=subject,unit,quiz_type,topic,score,attempted_at,duration:answers->duration_seconds&order=attempted_at.asc&limit=5000`
      ),
      db(`achievements?student_id=eq.${userId}&select=achievement_key`),
    ])
    const have = new Set(existing.map((e) => e.achievement_key))
    const fresh = [...earnedKeys(attempts)].filter((k) => !have.has(k))
    if (fresh.length) {
      await db('achievements?on_conflict=student_id,achievement_key', {
        method: 'POST',
        body: fresh.map((achievement_key) => ({ student_id: userId, achievement_key })),
        prefer: 'resolution=ignore-duplicates,return=minimal',
      })
    }
    return fresh
  } catch (err) {
    console.error('Achievement check failed:', err.message)
    return []
  }
}
