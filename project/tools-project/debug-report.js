// Debug reports from the game's "Send debug info" button. See docs-project/debug-reports.md.
// Anyone may send one. Only the TX2's key (the BACKUP_KEY secret) may list, read or remove them: a phone cannot
// reach the scene database on the TX2, so reports wait here until tools-project/debug-reports.py collects them.
const FOLDER = 'debug-reports/', LARGEST = 200 * 1024, MOST_A_DAY = 300
const NAME = /^\d{4}-\d{2}-\d{2}T\d{6}Z-[0-9a-f]{8}\.json$/
const reply = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

async function take(request, env) {
  const text = await request.text()
  if (text.length > LARGEST) return reply({ error: 'The report is too large' }, 413)
  let sent = null
  try { sent = JSON.parse(text) } catch { /* Refused below. */ }
  if (!sent || typeof sent !== 'object' || Array.isArray(sent)) return reply({ error: 'Not a report' }, 400)
  // A day's limit keeps a flood from filling the store.
  const now = new Date().toISOString(), day = now.slice(0, 10)
  const today = await env.FILES.list({ prefix: FOLDER + day, limit: MOST_A_DAY })
  if (today.objects.length >= MOST_A_DAY) return reply({ error: 'Too many reports today' }, 429)
  const id = crypto.randomUUID().replaceAll('-', '').slice(0, 8)
  const name = day + 'T' + now.slice(11, 19).replaceAll(':', '') + 'Z-' + id + '.json'
  await env.FILES.put(FOLDER + name, text, { httpMetadata: { contentType: 'application/json' } })
  return reply({ id }, 201)
}

export async function debugReport(request, env) {
  if (!env.FILES) return reply({ error: 'Debug reports are not set up' }, 503)
  const name = decodeURIComponent(new URL(request.url).pathname.replace(/^\/api\/debug-report\/?/, ''))
  if (request.method === 'POST' && !name) return take(request, env)
  if (!env.BACKUP_KEY || request.headers.get('authorization') !== 'Bearer ' + env.BACKUP_KEY) return reply({ error: 'Wrong key' }, 401)
  if (request.method === 'GET' && !name) {
    const found = await env.FILES.list({ prefix: FOLDER, limit: 1000 })
    return reply({ reports: found.objects.map(item => ({ name: item.key.slice(FOLDER.length), size: item.size })) })
  }
  if (!NAME.test(name)) return reply({ error: 'Unknown name' }, 400)
  if (request.method === 'GET') {
    const found = await env.FILES.get(FOLDER + name)
    return found ? new Response(found.body, { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } }) : reply({ error: 'No such report' }, 404)
  }
  if (request.method === 'DELETE') {
    await env.FILES.delete(FOLDER + name)
    return reply({ removed: name })
  }
  return reply({ error: 'Unknown request' }, 405)
}
