import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { extractCard } from './api/extract.ts'

/** Serves /api/extract in development, the same way the Vercel function does in production. */
function apiDev(env: Record<string, string>): Plugin {
  return {
    name: 'pakapp-api-dev',
    configureServer(server) {
      server.middlewares.use('/api/extract', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          return res.end()
        }
        let raw = ''
        req.on('data', (c) => (raw += c))
        req.on('end', async () => {
          let body: unknown = null
          try { body = JSON.parse(raw) } catch { /* handled as a bad request below */ }
          const r = await extractCard(body, env)
          res.statusCode = r.status
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(r.json))
        })
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  // Empty prefix loads server-only variables too. They are used here, never exposed to the client bundle.
  const env = loadEnv(mode, process.cwd(), '')
  return { plugins: [react(), tailwindcss(), apiDev(env)] }
})
