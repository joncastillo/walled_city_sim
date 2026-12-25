// The owner's feedback chat on the public progress page. Every request needs the passcode
// (the FEEDBACK_KEY secret), so only the owner and the agent working for them can read or write.
import { contribute } from './contribute/api.js'
import { backup } from './backup.js'
import { debugReport } from './debug-report.js'

const reply = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname.startsWith('/api/contribute/')) return contribute(request, env)
    if (url.pathname === '/api/backup' || url.pathname.startsWith('/api/backup/')) return backup(request, env)
    if (url.pathname === '/api/debug-report' || url.pathname.startsWith('/api/debug-report/')) return debugReport(request, env)
    // The front door. The bare address shows the welcome page. The game opens at /play, and at / when the address
    // names a place or an option, so older links into the game keep working.
    if (url.pathname === '/' && !url.search) return env.ASSETS.fetch(new Request(new URL('/progress/welcome', url), request))
    // The old "Ways to help" page became part of the welcome page. Its links keep working: the browser carries the
    // #part of the address over, and the welcome page opens the matching popup.
    if (/^\/progress\/contribute(\.html)?$/.test(url.pathname)) return Response.redirect(new URL('/', url), 302)
    if (url.pathname === '/play') return env.ASSETS.fetch(new Request(new URL('/' + url.search, url), request))
    if (url.pathname !== '/api/feedback') return env.ASSETS.fetch(request)
    if (!env.FEEDBACK_KEY || request.headers.get('authorization') !== 'Bearer ' + env.FEEDBACK_KEY)
      return reply({ error: 'Wrong passcode' }, 401)
    if (request.method === 'POST') {
      const body = await request.json().catch(() => null)
      const text = String(body?.text || '').trim().slice(0, 2000)
      if (!text) return reply({ error: 'Empty message' }, 400)
      const at = new Date().toISOString()
      const message = { at, text, from: body.from === 'claude' ? 'claude' : 'owner', page: String(body.page || '').slice(0, 200), device: String(body.device || '').slice(0, 200) }
      await env.FEEDBACK.put('m:' + at + ':' + crypto.randomUUID().slice(0, 8), JSON.stringify(message))
      return reply(message, 201)
    }
    const { keys } = await env.FEEDBACK.list({ prefix: 'm:' })
    const messages = await Promise.all(keys.slice(-100).map(key => env.FEEDBACK.get(key.name, 'json')))
    return reply(messages.filter(Boolean))
  },
}
