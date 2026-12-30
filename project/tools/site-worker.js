import { websiteContributor } from './contribute/api.js'
import { NOTES } from '../progress/site-notes.js'

// The native reader uses plain text and opens the project page for links.
const projectNotes = NOTES.filter(note => ['status', 'priority', 'news'].includes(note.id))
  .map(({ title, words }) => ({ title, text: words.replace(/<[^>]+>/g, '').trim() }))

function news(method) {
  if (method !== 'GET' && method !== 'HEAD') return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } })
  return new Response(method === 'HEAD' ? null : JSON.stringify({ notes: projectNotes }), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=60' },
  })
}

async function sceneProgress(request, env) {
  if (!['GET', 'HEAD'].includes(request.method)) {
    return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } })
  }
  const file = await env.FILES.get('work/scene-progress.json')
  if (!file) return new Response(null, { status: 404 })
  return new Response(request.method === 'HEAD' ? null : file.body, { headers: {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'public, max-age=60',
    'x-content-type-options': 'nosniff',
  } })
}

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

const website = {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname === '/progress/news.json') return news(request.method)
    if (url.pathname === '/progress/scene-progress.json') return sceneProgress(request, env)
    // A missing website file normally falls back to the game, which may still have the retired page.
    if (/^\/progress\/gpus(?:\.html)?\/?$/.test(url.pathname)) return new Response(null, { status: 410 })
    if (url.pathname.startsWith(scenePrefix)) return unrealScene(request, env, url.pathname.slice(scenePrefix.length))
    const contributor = await websiteContributor(request, env)
    if (contributor) return contributor
    const welcome = url.pathname === '/' && !url.search
    const log = url.pathname === '/development_log'
    const moved = ['/progress', '/progress/', '/progress/index.html', '/development_log/'].includes(url.pathname)
    const sitePath = log || moved || url.pathname === '/contribute.py' ||
      url.pathname.startsWith('/progress/') || url.pathname.startsWith('/help-film/') || url.pathname.startsWith('/site-assets/')
    if ((request.method !== 'GET' && request.method !== 'HEAD') || (!welcome && !sitePath)) return env.GAME.fetch(request)
    if (/^\/progress\/reconstruction\/2026-12-31(?:\/index\.html|\/)?$/.test(url.pathname)) {
      return Response.redirect(new URL('/development_log#developer-notes/2026-12-31', url), 308)
    }
    if (moved) return Response.redirect(new URL('/development_log' + url.search, url), 308)
    const video = (url.pathname.startsWith('/progress/renderer-comparison/') || url.pathname.startsWith('/site-assets/')) &&
      url.pathname.endsWith('.mp4')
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

export default {
  async fetch(request, env, ctx) {
    const response = await website.fetch(request, env)
    if (env.VISITS && ctx) recordPageView(request, response, env.VISITS, ctx)
    return response
  },
}

function recordPageView(request, response, visits, ctx) {
  const url = new URL(request.url)
  if (url.hostname !== 'kowloon.joncastillo.dev' || request.method !== 'GET' || response.status !== 200) return
  if (!/^text\/html(?:;|$)/i.test(response.headers.get('content-type') ?? '')) return
  const destination = request.headers.get('sec-fetch-dest')
  if (destination && destination !== 'document') return
  if (request.headers.get('sec-purpose')?.includes('prefetch')) return

  const cf = request.cf ?? {}
  const bot = cf.verifiedBotCategory || (cf.botManagement?.verifiedBot ? 'verified' : '')
  const sql = 'INSERT INTO visits (site, at, ip, country, city, referrer, path, agent, network, asn, verified_bot) ' +
    'VALUES (?,?,?,?,?,?,?,?,?,?,?)'
  ctx.waitUntil(Promise.resolve().then(() => visits.prepare(sql).bind(
    url.hostname,
    Math.floor(Date.now() / 1000),
    request.headers.get('cf-connecting-ip') ?? '',
    String(cf.country ?? ''),
    String(cf.city ?? ''),
    (request.headers.get('referer') ?? '').slice(0, 500),
    url.pathname.slice(0, 300),
    (request.headers.get('user-agent') ?? '').slice(0, 300),
    String(cf.asOrganization ?? '').slice(0, 120),
    Number.isInteger(cf.asn) ? cf.asn : null,
    String(bot).slice(0, 60),
  ).run()).catch(() => console.error('Kowloon page view could not be recorded')))
}
