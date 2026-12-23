// Off-site copies of the scene database, sent by the TX2 every hour. See docs-project/scene-database.md#backups.
// The key can add and read copies. It cannot delete: old database copies leave by the bucket's own 30 day rule.
const NAME = /^(db\/scenes-\d{8}\.sqlite\.gz|files\/[0-9a-f]{64})$/
const reply = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

export async function backup(request, env) {
  if (!env.BACKUPS || !env.BACKUP_KEY) return reply({ error: 'Backups are not set up' }, 503)
  if (request.headers.get('authorization') !== 'Bearer ' + env.BACKUP_KEY) return reply({ error: 'Wrong key' }, 401)
  const url = new URL(request.url), name = decodeURIComponent(url.pathname.replace(/^\/api\/backup\/?/, ''))
  if (request.method === 'GET' && !name) {
    const found = await env.BACKUPS.list({ prefix: url.searchParams.get('prefix') || '', cursor: url.searchParams.get('cursor') || undefined, limit: 1000 })
    return reply({ objects: found.objects.map(item => ({ name: item.key, size: item.size, at: item.uploaded })), cursor: found.truncated ? found.cursor : null })
  }
  if (!NAME.test(name)) return reply({ error: 'Unknown name' }, 400)
  if (request.method === 'PUT') {
    // A file is named after its content, so one that is already kept is never written again.
    if (name.startsWith('files/') && await env.BACKUPS.head(name)) return reply({ name, kept: true })
    const saved = await env.BACKUPS.put(name, request.body)
    return reply({ name, size: saved.size }, 201)
  }
  if (request.method === 'GET') {
    const found = await env.BACKUPS.get(name)
    if (!found) return reply({ error: 'No such copy' }, 404)
    return new Response(found.body, { headers: { 'content-type': 'application/octet-stream', 'cache-control': 'no-store' } })
  }
  return reply({ error: 'Unknown request' }, 405)
}
