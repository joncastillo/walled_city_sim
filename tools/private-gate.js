// Serves the site as before, but anything under /private/ (research photographs shown to the owner only) needs the
// password held in the PRIVATE_PASSWORD secret. With no secret set, those files are not served at all.
export default {
  async fetch(request, env) {
    let path
    try { path = decodeURIComponent(new URL(request.url).pathname) } catch { return new Response('Bad request', { status: 400 }) }
    if (!/private/i.test(path)) return env.ASSETS.fetch(request)
    const want = env.PRIVATE_PASSWORD
    if (!want) return new Response('Not found', { status: 404 })
    let given = ''
    try { given = atob((request.headers.get('Authorization') || '').replace(/^Basic /, '')).replace(/^[^:]*:/, '') } catch { /* not base64 */ }
    if (given !== want) return new Response('Password needed', { status: 401, headers: { 'WWW-Authenticate': 'Basic realm="Private references", charset="UTF-8"', 'Cache-Control': 'no-store' } })
    if (path === '/private/unlock') return Response.redirect(new URL('/progress/#scoring', request.url), 302)
    const found = await env.ASSETS.fetch(request)
    const headers = new Headers(found.headers)
    headers.set('Cache-Control', 'private, no-store')
    headers.set('X-Robots-Tag', 'noindex, nofollow')
    return new Response(found.body, { status: found.status, headers })
  },
}
