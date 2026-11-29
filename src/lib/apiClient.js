export async function apiFetch(path, options = {}) {
  const res = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  })
  const text = await res.text()
  try {
    return JSON.parse(text)
  } catch {
    return { error: `Server error (${res.status})` }
  }
}
