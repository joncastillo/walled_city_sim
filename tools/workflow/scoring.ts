import { execFile } from 'node:child_process'
import { createReadStream, existsSync } from 'node:fs'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'
import { objectServer } from './object-server'

const types = { jpg:'image/jpeg', jpeg:'image/jpeg', webp:'image/webp', png:'image/png',
  mp3:'audio/mpeg', ogg:'audio/ogg', wav:'audio/wav', mp4:'video/mp4', webm:'video/webm', gif:'image/gif' }
const scene = fileURLToPath(new URL('./scene.py', import.meta.url))

// No database paths or private media in the production bundle.
export function scoring(): Plugin {
  const media = new Map<string,string>()
  return {
    name: 'scene-scoring',
    apply: 'serve',
    configureServer(server) {
      objectServer(server, scene)
      server.middlewares.use('/__scene', async (req, res) => {
        res.setHeader('Cache-Control', 'no-store')
        const deny = () => { res.statusCode = 404; res.end() }
        if (process.env.SCENE_PRIVATE !== '1' || req.method !== 'GET' ||
            !/^(localhost|127\.0\.0\.1):\d+$/.test(req.headers.host || '') ||
            req.headers['sec-fetch-site'] !== 'same-origin') return deny()
        const url = new URL(req.url || '/', 'http://localhost')
        if (url.pathname === '/report' || url.pathname === '/daily') {
          try {
            const { stdout } = await promisify(execFile)('python',
              [scene, url.pathname === '/daily' ? 'daily-web' : 'web', url.searchParams.get('scene') || ''], { maxBuffer: 16*1024*1024 })
            const { files, data } = JSON.parse(stdout)
            for (const [id, path] of Object.entries(files)) media.set(id, String(path))
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify(data))
          } catch { deny() }
          return
        }
        const id = url.pathname.slice(1)
        let path = media.get(id)
        if (path && !existsSync(path)) {
          try {
            const result = await promisify(execFile)('python', [scene, 'media', id])
            path = JSON.parse(result.stdout)
          } catch { return deny() }
        }
        const type = path && types[path.split('.').pop()?.toLowerCase() as keyof typeof types]
        if (!type || !path) return deny()
        res.setHeader('Content-Type', type)
        res.setHeader('X-Content-Type-Options','nosniff')
        createReadStream(path).on('error', deny).pipe(res)
      })
    },
  }
}
