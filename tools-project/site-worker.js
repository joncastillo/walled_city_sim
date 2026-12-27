export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const welcome = url.pathname === '/' && !url.search
    const sitePath = url.pathname === '/progress' || url.pathname.startsWith('/progress/') || url.pathname.startsWith('/site-assets/')
    if ((request.method !== 'GET' && request.method !== 'HEAD') || (!welcome && !sitePath)) return env.GAME.fetch(request)
    const asset = welcome ? new Request(new URL('/progress/welcome', url), request) : request
    const response = await env.ASSETS.fetch(asset)
    if (response.status === 404) return env.GAME.fetch(request)
    return response
  },
}
