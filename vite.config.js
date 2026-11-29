import fs from 'node:fs'
import path from 'node:path'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Dev only: serve api/*.js through the same handlers Vercel runs in production.
function localApi() {
  return {
    name: 'local-vercel-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url.startsWith('/api/')) return next()
        const url = new URL(req.url, 'http://localhost')
        const file = path.join(server.config.root, `${url.pathname}.js`)
        res.status = (code) => {
          res.statusCode = code
          return res
        }
        res.json = (payload) => {
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(payload))
        }
        if (!fs.existsSync(file)) return res.status(404).json({ error: 'Not found' })
        try {
          let raw = ''
          for await (const chunk of req) raw += chunk
          req.query = Object.fromEntries(url.searchParams)
          req.body = raw ? JSON.parse(raw) : undefined
          const mod = await server.ssrLoadModule(file)
          await mod.default(req, res)
        } catch (err) {
          console.error(err)
          if (!res.writableEnded) res.status(500).json({ error: 'Local API error' })
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  Object.assign(process.env, loadEnv(mode, process.cwd(), ''))
  return { plugins: [react(), localApi()] }
})
