const key = (userId) => `cerebrum-seen-achievements:${userId}`
const RECENT_MS = 24 * 3600000

function read(userId) {
  try {
    return new Set(JSON.parse(localStorage.getItem(key(userId))) || [])
  } catch {
    return new Set()
  }
}

export function markSeen(userId, keys) {
  if (!userId) return
  const seen = read(userId)
  keys.forEach((k) => seen.add(k))
  try {
    localStorage.setItem(key(userId), JSON.stringify([...seen]))
  } catch {
    // storage blocked: the overlay may show again next visit, which is harmless
  }
}

// Recent-only so a new device doesn't replay every badge ever earned.
export function unseenRecent(userId, achievements) {
  if (!userId) return []
  const seen = read(userId)
  return achievements.filter((a) => !seen.has(a.key) && Date.now() - new Date(a.earnedAt).getTime() < RECENT_MS).map((a) => a.key)
}
