import { websiteContributor } from './contribute/api.js'
import { adminPage } from './site-admin.js'

async function videoResponse(request, response, assets) {
  if (response.status !== 200 || !response.body) return response
  const headers = new Headers(response.headers)
  const match = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') || '')
  const validator = request.headers.get('if-range')
  const matches = !validator || (!validator.startsWith('W/') &&
    (validator === headers.get('etag') || validator === headers.get('last-modified')))
  if (!match || (!match[1] && !match[2]) || !matches) return response
  const index = await assets.fetch(new Request(new URL('/site-video-sizes.json', request.url)))
  const files = index.ok ? await index.json() : {}
  const length = files[new URL(request.url).pathname]
  if (!Number.isSafeInteger(length) || length < 1) return response

  const start = match[1] ? Number(match[1]) : Math.max(0, length - Number(match[2]))
  const end = match[1] && match[2] ? Math.min(Number(match[2]), length - 1) : length - 1
  if (start > end) {
    await response.body.cancel()
    return new Response(null, { status: 416, headers: { 'content-range': 'bytes */' + length } })
  }
  headers.set('content-range', 'bytes ' + start + '-' + end + '/' + length)
  headers.set('accept-ranges', 'bytes')
  headers.set('cache-control', 'no-store')
  headers.set('content-length', String(end - start + 1))
  const reader = response.body.getReader()
  let offset = 0
  const body = new ReadableStream({
    async pull(controller) {
      while (true) {
        const { done, value } = await reader.read()
        if (done) {
          controller.close()
          return
        }
        const from = Math.max(0, start - offset)
        const to = Math.min(value.length, end + 1 - offset)
        offset += value.length
        if (from >= to) continue
        controller.enqueue(value.subarray(from, to))
        if (offset > end) {
          controller.close()
          await reader.cancel()
        }
        return
      }
    },
    cancel: reason => reader.cancel(reason),
  })
  const { readable, writable } = new FixedLengthStream(end - start + 1)
  body.pipeTo(writable).catch(() => {})
  return new Response(readable, { status: 206, headers })
}

const scenePrefix = '/unreal-scene/'
const sceneChunk = /^chunks\/-?\d+_-?\d+_-?\d+-[a-f0-9]{64}\.glb$/
const scenePicture = /^pictures\/[a-f0-9]{20}\.(?:png|webp)$/

async function unrealScene(request, env, path) {
  const manifest = path === 'manifest.json'
  const chunk = sceneChunk.test(path)
  if (!manifest && !chunk && !scenePicture.test(path)) return new Response(null, { status: 404 })
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(null, { status: 405, headers: { allow: 'GET, HEAD' } })
  }
  const head = request.method === 'HEAD'
  const file = await env.UNREAL_SCENE[head ? 'head' : 'get']('unreal/' + path)
  if (!file) return new Response(null, { status: 404 })
  const type = manifest ? 'application/json' : chunk ? 'model/gltf-binary' : path.endsWith('.png') ? 'image/png' : 'image/webp'
  return new Response(head ? null : file.body, { headers: {
    'content-type': type,
    'content-length': String(file.size),
    'cache-control': manifest ? 'no-cache' : 'public, max-age=31536000, immutable',
    'x-content-type-options': 'nosniff',
    etag: file.httpEtag,
  } })
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname === '/admin' || url.pathname === '/admin/') return adminPage(request, env)
    if (url.pathname === '/fleet' || url.pathname === '/fleet/') {
      return Response.redirect(new URL('/progress/gpus.html', url), 302)
    }
    if (url.pathname.startsWith(scenePrefix)) return unrealScene(request, env, url.pathname.slice(scenePrefix.length))
    const contributor = await websiteContributor(request, env)
    if (contributor) return contributor
    const welcome = url.pathname === '/' && !url.search
    const log = url.pathname === '/development_log'
    const moved = ['/progress', '/progress/', '/progress/index.html', '/development_log/'].includes(url.pathname)
    const sitePath = log || moved || url.pathname === '/contribute.py' ||
      url.pathname.startsWith('/progress/') || url.pathname.startsWith('/site-assets/')
    if ((request.method !== 'GET' && request.method !== 'HEAD') || (!welcome && !sitePath)) return env.GAME.fetch(request)
    if (moved) return Response.redirect(new URL('/development_log' + url.search, url), 308)
    const video = url.pathname.startsWith('/progress/renderer-comparison/') && url.pathname.endsWith('.mp4')
    const page = welcome ? '/progress/welcome' : log ? '/progress/' : null
    let asset = page ? new Request(new URL(page, url), request) : request
    if (video && request.headers.has('range')) {
      const headers = new Headers(request.headers)
      headers.delete('range')
      headers.delete('if-range')
      asset = new Request(request, { headers })
    }
    const response = await env.ASSETS.fetch(asset)
    if (response.status === 404) return env.GAME.fetch(request)
    if (video) return videoResponse(request, response, env.ASSETS)
    return response
  },
}
