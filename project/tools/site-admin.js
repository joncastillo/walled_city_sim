import { isSiteAdmin, signedIn } from './contribute/accounts.js'

const headers = {
  'cache-control': 'private, no-store',
  'content-type': 'text/html; charset=utf-8',
  'referrer-policy': 'no-referrer',
  'x-content-type-options': 'nosniff',
}

export async function adminPage(request, env) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(null, { status: 405, headers: { ...headers, allow: 'GET, HEAD' } })
  }
  const user = await signedIn(request, env, new Date().toISOString())
  const admin = isSiteAdmin(env, user?.id) &&
    await env.DB.prepare('select 1 from contributors where user_id=? and blocked=0').bind(user.id).first()
  if (!admin) return new Response(null, { status: 403, headers })
  return new Response(request.method === 'HEAD' ? null : page, { headers })
}

const page = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Kowloon Admin</title>
  <style>
    :root { color-scheme: dark; }
    body { margin: 0; background: #151310; color: #f1e5cd; font: 1rem/1.55 system-ui, sans-serif; }
    main { max-width: 38rem; margin: 7vh auto; padding: 1.5rem; }
    h1 { font: 2rem Georgia, serif; }
    a { color: #edbc75; }
    nav { display: grid; gap: .6rem; }
    nav a { padding: .8rem 1rem; border: 1px solid #654f36; border-radius: .4rem; background: #2b241c; }
    code { overflow-wrap: anywhere; }
  </style>
</head>
<body><main>
  <a href="/">Back to Main Page</a>
  <h1>Admin tools</h1>
  <nav aria-label="Local admin tools">
    <a href="http://127.0.0.1:8791/fleet">Manage Vast rentals</a>
    <a href="http://127.0.0.1:8791/machines">Rented machines</a>
    <a href="http://127.0.0.1:8791/review">Review and merge patches</a>
  </nav>
  <p>Open these tools on the PC that runs them. From the project folder, start
    <code>python project/tools/rented-agents/merge_page.py</code>.</p>
</main></body></html>`
