import jwt from 'jsonwebtoken'

export default function handler(req, res) {
  if (req.method === 'DELETE') {
    res.setHeader('Set-Cookie', 'admin_token=; HttpOnly; Path=/; Max-Age=0; SameSite=Strict; Secure')
    return res.status(200).json({ data: { ok: true } })
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { password } = req.body || {}

  if (!password || password !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Access denied' })
  }

  if (!process.env.ADMIN_JWT_SECRET) {
    return res.status(500).json({ error: 'Server misconfigured' })
  }

  const token = jwt.sign({ role: 'admin' }, process.env.ADMIN_JWT_SECRET, {
    expiresIn: '4h',
  })

  res.setHeader(
    'Set-Cookie',
    `admin_token=${token}; HttpOnly; Path=/; Max-Age=14400; SameSite=Strict; Secure`
  )

  return res.status(200).json({ data: { ok: true } })
}
