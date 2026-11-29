import jwt from 'jsonwebtoken'

function parseCookies(cookieHeader) {
  if (!cookieHeader) return {}
  return Object.fromEntries(
    cookieHeader.split(';').map((c) => {
      const [k, ...v] = c.trim().split('=')
      return [k, v.join('=')]
    })
  )
}

export default function handler(req, res) {
  const cookies = parseCookies(req.headers.cookie)
  const token = cookies.admin_token

  if (!token) {
    return res.status(401).json({ error: 'unauthorized' })
  }

  try {
    jwt.verify(token, process.env.ADMIN_JWT_SECRET)
    return res.status(200).json({ data: { ok: true } })
  } catch {
    return res.status(401).json({ error: 'unauthorized' })
  }
}
