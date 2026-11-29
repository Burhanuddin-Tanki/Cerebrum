import jwt from 'jsonwebtoken'

function parseCookies(header) {
  if (!header) return {}
  return Object.fromEntries(
    header.split(';').map((c) => {
      const [k, ...v] = c.trim().split('=')
      return [k, v.join('=')]
    })
  )
}

export function isAdmin(req) {
  const token = parseCookies(req.headers.cookie).admin_token
  if (!token || !process.env.ADMIN_JWT_SECRET) return false
  try {
    return jwt.verify(token, process.env.ADMIN_JWT_SECRET).role === 'admin'
  } catch {
    return false
  }
}
