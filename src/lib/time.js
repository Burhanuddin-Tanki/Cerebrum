const IST = 'Asia/Kolkata'

export const istDate = (value) => new Date(value).toLocaleDateString('en-CA', { timeZone: IST })

export const istHour = (value) =>
  Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: IST }).format(new Date(value)))

export const dayNumber = (isoDate) =>
  Date.UTC(Number(isoDate.slice(0, 4)), Number(isoDate.slice(5, 7)) - 1, Number(isoDate.slice(8, 10))) / 86400000

export const isoFromDayNumber = (n) => new Date(n * 86400000).toISOString().slice(0, 10)

// A streak survives until the end of the day after the last quiz.
export function computeStreak(timestamps, now = new Date()) {
  const days = [...new Set(timestamps.map(istDate))].map(dayNumber).sort((a, b) => a - b)
  let longest = 0
  let run = 0
  let prev = null
  for (const d of days) {
    run = prev !== null && d === prev + 1 ? run + 1 : 1
    longest = Math.max(longest, run)
    prev = d
  }
  const today = dayNumber(istDate(now))
  const set = new Set(days)
  const end = set.has(today) ? today : set.has(today - 1) ? today - 1 : null
  let current = 0
  if (end !== null) while (set.has(end - current)) current++
  return { current, longest, activeToday: set.has(today) }
}
