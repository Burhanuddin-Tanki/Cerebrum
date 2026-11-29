import { isAdmin } from '../_lib/admin.js'

export default function handler(req, res) {
  if (!isAdmin(req)) return res.status(401).json({ error: 'unauthorized' })
  return res.status(200).json({ data: { ok: true } })
}
