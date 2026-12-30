import { createReadStream } from 'node:fs'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import type { IncomingMessage } from 'node:http'
import type { ViteDevServer } from 'vite'

const exec = promisify(execFile)
const max = 160 * 1024 * 1024
const mime = new Map(Object.entries({
  '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.png':'image/png',
  '.webp':'image/webp', '.avif':'image/avif', '.glb':'model/gltf-binary',
  '.tif':'image/tiff', '.tiff':'image/tiff', '.gif':'image/gif', '.bmp':'image/bmp',
}))

export function localReview(req: IncomingMessage) {
  const host = req.headers.host || ''
  return process.env.SCENE_PRIVATE === '1' && /^(localhost|127\.0\.0\.1):\d+$/.test(host) &&
    req.headers['sec-fetch-site'] === 'same-origin' &&
    (req.method === 'GET' || req.headers.origin === 'http://' + host)
}

async function receive(req: IncomingMessage) {
  const length = Number(req.headers['content-length'])
  if (!Number.isSafeInteger(length) || length < 1 || length > max) throw Error('size')
  const chunks: Buffer[] = []
  let total = 0
  for await (const chunk of req) {
    total += chunk.length
    if (total > length) throw Error('size')
    chunks.push(chunk)
  }
  if (length !== total) throw Error('size')
  return Buffer.concat(chunks)
}

export function objectServer(server: ViteDevServer, scene: string) {
  const allowed = new Set<string>()
  let writing = false
  const previews = new Map<string,string>()
  // Two decoders at most, even when several tabs share this local server.
  let active = 0
  const waiting: Array<() => void> = []
  async function media(id: string, hash: string, size: string, stale: () => boolean) {
    const key = hash + ':' + size
    const cached = previews.get(key)
    if (cached) return cached
    if (active >= 2) await new Promise<void>(resolve => waiting.push(resolve))
    else active++
    try {
      if (stale()) return null
      const path: string = await command('object-media',id,hash,size)
      if (size === 'thumb' || size === 'preview') previews.set(key,path)
      return path
    } finally {
      const next = waiting.shift()
      if (next) next()
      else active--
    }
  }
  function allow(value: unknown) {
    if (!value || typeof value !== 'object') return
    if ('asset' in value && 'hash' in value && typeof value.asset === 'string' &&
        typeof value.hash === 'string') allowed.add(value.asset + ':' + value.hash)
    Object.values(value).forEach(allow)
  }
  async function command(...args: string[]) {
    const { stdout } = await exec('python', [scene,...args], { maxBuffer: 4*1024*1024, windowsHide:true })
    return JSON.parse(stdout)
  }
  server.middlewares.use('/__scene/objects', async (req,res) => {
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Cross-Origin-Resource-Policy','same-origin')
    const deny = (status = 404) => { res.statusCode = status; res.end() }
    if (!localReview(req) || (req.url?.length || 0) > 2048) return deny()
    const { pathname, searchParams } = new URL(req.url || '/', 'http://localhost')
    const json = (data: unknown) => {
      res.setHeader('Content-Type','application/json')
      res.end(JSON.stringify(data))
    }
    try {
      if (req.method === 'GET' && pathname === '/version') {
        const { stdout } = await exec('git', ['rev-parse','HEAD'])
        return json({ version: stdout.trim() })
      }
      if (req.method === 'GET' && pathname === '/query') {
        const args = Object.fromEntries(searchParams)
        if (!args.scene || !args.op) return deny(400)
        const result = await command('object-query', JSON.stringify(args))
        allow(result)
        return json(result)
      }
      if (req.method === 'GET' && pathname === '/media') {
        const id = searchParams.get('asset') || '', hash = searchParams.get('hash') || ''
        if (!allowed.has(id + ':' + hash)) return deny()
        const size = searchParams.get('size') || 'view'
        if (!/^(view|preview|thumb|original|pixel-\d{1,5}-\d{1,5})$/.test(size)) return deny(400)
        const path = await media(id,hash,size,() => res.destroyed)
        if (!path || res.destroyed) return
        const type = mime.get(extname(path).toLowerCase())
        if (!type) return deny()
        if (size === 'original') res.setHeader('Content-Disposition',
          'attachment; filename="kowloon-' + hash.slice(0,16) + extname(path) + '"')
        res.setHeader('Content-Type',type)
        createReadStream(path).on('error', () => deny()).pipe(res)
        return
      }
      if (req.method !== 'POST' || pathname !== '/capture' ||
          req.headers['content-type'] !== 'application/zip') return deny()
      if (writing) return deny(409)
      writing = true
      try {
        const raw = await receive(req)
        const dir = await mkdtemp(join(tmpdir(), 'object-review-'))
        try {
          const path = join(dir,'capture.zip')
          await writeFile(path, raw)
          return json(await command('object-capture', path))
        } finally {
          await rm(dir, { recursive: true, force: true })
        }
      } finally {
        writing = false
      }
    } catch {
      // No command line, local paths or credentials in the response.
      deny(422)
    }
  })
}
