import { supabase } from './supabaseClient'

export async function apiFetch(path, options = {}) {
  const {
    data: { session },
  } = await supabase.auth.getSession()

  const res = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}),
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
