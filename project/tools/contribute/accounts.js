// Sign-in for contributors through the accounts shared by the owner's sites (D1 shared-accounts, binding ACCOUNTS):
// a username or email with a password, or Google. The formats match the other sites (PBKDF2-SHA256 with 100,000 rounds,
// base64 salt and hash, a session kept as its SHA-256, times in epoch seconds), so one account works on all of them.
// This service only adds and reads rows there. See docs/contributors.md.
const ITERATIONS = 100000, SESSION_DAYS = 90, TRIES = 12, WINDOW = 600
const NAME = /^[A-Za-z0-9_-]{3,20}$/
const GOOGLE = { ask: 'https://accounts.google.com/o/oauth2/v2/auth', token: 'https://oauth2.googleapis.com/token', issuers: ['https://accounts.google.com', 'accounts.google.com'] }

const json = (body, status = 200, headers = {}) => Response.json(body, { status, headers: { 'cache-control': 'no-store', ...headers } })
const fail = (status, error) => { throw Object.assign(new Error(error), { status }) }
const text = value => new TextEncoder().encode(value)
const b64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)))
const unb64 = value => Uint8Array.from(atob(value), char => char.charCodeAt(0))
const web = value => value.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const unweb = value => atob(value.replace(/-/g, '+').replace(/_/g, '/'))
const hex = bytes => [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, '0')).join('')
const sha = async value => hex(await crypto.subtle.digest('SHA-256', text(value)))
const random = () => web(b64(crypto.getRandomValues(new Uint8Array(32))))
const read = (request, name) => (request.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + name + '=([A-Za-z0-9._-]+)'))?.[1] || null
// A page on plain http is only ever this computer during development.
const cookie = (request, name, value, seconds, path = '/', site = 'Strict') =>
  name + '=' + value + '; Path=' + path + '; HttpOnly; SameSite=' + site + '; Max-Age=' + seconds + (new URL(request.url).protocol === 'https:' ? '; Secure' : '')

async function hashPassword(password, salt) {
  const key = await crypto.subtle.importKey('raw', text(password), 'PBKDF2', false, ['deriveBits'])
  return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS }, key, 256)
}

function same(a, b) {
  const x = new Uint8Array(a), y = new Uint8Array(b)
  let diff = x.length ^ y.length
  for (let i = 0; i < x.length && i < y.length; i++) diff |= x[i] ^ y[i]
  return diff === 0
}

// The form an email is matched on: lowercase, and for Gmail without dots and +tags, as the other sites store it.
export function emailKey(email) {
  if (typeof email !== 'string') return null
  const whole = email.trim().toLowerCase(), at = whole.lastIndexOf('@')
  if (at < 1 || at === whole.length - 1 || whole.length > 320 || /\s/.test(whole)) return null
  let local = whole.slice(0, at), domain = whole.slice(at + 1)
  if (domain === 'googlemail.com') domain = 'gmail.com'
  if (domain === 'gmail.com') local = local.split('+')[0].replace(/\./g, '')
  return local && domain.includes('.') ? local + '@' + domain : null
}

// A count of sign-in and sign-up tries per address, to slow password guessing.
async function limited(request, env, now) {
  const key = 'kowloon:' + (request.headers.get('cf-connecting-ip') || 'unknown')
  const row = await env.ACCOUNTS.prepare('select count, window_start from attempts where key=?').bind(key).first()
  if (!row || row.window_start < now - WINDOW) {
    await env.ACCOUNTS.prepare('insert into attempts(key,count,window_start) values(?,1,?) on conflict(key) do update set count=1, window_start=excluded.window_start').bind(key, now).run()
    return false
  }
  if (row.count >= TRIES) return true
  await env.ACCOUNTS.prepare('update attempts set count=count+1 where key=?').bind(key).run()
  return false
}

async function start(request, env, now, user, status = 200) {
  const token = random()
  await env.ACCOUNTS.prepare('insert into sessions(token_hash,user_id,expires_at) values(?,?,?)').bind(await sha(token), user.id, now + SESSION_DAYS * 86400).run()
  return json({ name: user.username }, status, { 'set-cookie': cookie(request, 'kowloon_session', token, SESSION_DAYS * 86400) })
}

export function isSiteAdmin(env, accountId) {
  return Boolean(accountId && String(accountId) === env.KOWLOON_ADMIN_USER_ID)
}

// The person a request's session cookie belongs to, or null.
export async function signedIn(request, env, at) {
  const token = env.ACCOUNTS && read(request, 'kowloon_session')
  return token ? env.ACCOUNTS.prepare('select u.id, u.username from sessions s join users u on u.id=s.user_id where s.token_hash=? and s.expires_at>?')
    .bind(await sha(token), Math.floor(Date.parse(at) / 1000)).first() : null
}

async function create(env, now, { username, salt = '', hash = '', email = null, subject = null }) {
  if (!NAME.test(username || '')) fail(400, 'Pick a username of 3 to 20 letters, digits, - or _')
  if (await env.ACCOUNTS.prepare('select 1 from users where username=?').bind(username).first()) fail(409, 'That username is taken')
  const key = emailKey(email)
  try {
    const made = await env.ACCOUNTS.prepare('insert into users(username,salt,hash,created_at,email,email_key,google_subject) values(?,?,?,?,?,?,?)')
      .bind(username, salt, hash, now, key ? email.trim() : null, key, subject).run()
    return { id: made.meta.last_row_id, username }
  } catch { fail(409, 'That username or email is taken') }
}

// What Google told us about a new person, kept in a signed cookie while they choose a username.
async function sign(env, payload) {
  const body = web(btoa(JSON.stringify(payload)))
  const key = await crypto.subtle.importKey('raw', text(env.GOOGLE_CLIENT_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return body + '.' + web(b64(await crypto.subtle.sign('HMAC', key, text(body))))
}
async function unsign(env, value, now) {
  if (!value || !env.GOOGLE_CLIENT_SECRET) return null
  try {
    const payload = JSON.parse(unweb(value.split('.')[0]))
    return same(text(await sign(env, payload)), text(value)) && payload.until > now ? payload : null
  } catch { return null }
}

const back = (request, mark) => new URL('/progress/contributions.html' + mark, request.url).toString()
const redirect = (to, cookies = []) => {
  const headers = new Headers({ location: to, 'cache-control': 'no-store' })
  for (const one of cookies) headers.append('set-cookie', one)
  return new Response(null, { status: 302, headers })
}

async function google(request, env, url, now) {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return redirect(back(request, '#google=off'))
  const here = '/api/contribute/account', landing = new URL(here + '/google/callback', request.url).toString()
  if (!url.pathname.endsWith('/callback')) {
    const state = random()
    const ask = GOOGLE.ask + '?' + new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: landing, response_type: 'code', scope: 'openid email profile', state, prompt: 'select_account' })
    return redirect(ask, [cookie(request, 'kowloon_oauth', state, 600, here, 'Lax')])
  }
  const state = url.searchParams.get('state'), code = url.searchParams.get('code')
  if (!code || !state || state !== read(request, 'kowloon_oauth')) return redirect(back(request, '#google=failed'))
  const traded = await fetch(GOOGLE.token, { method: 'POST', body: new URLSearchParams({ code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: landing, grant_type: 'authorization_code' }) })
  const answer = await traded.json().catch(() => ({}))
  let told = null
  try { told = JSON.parse(unweb(answer.id_token.split('.')[1])) } catch { /* No usable answer. */ }
  // The answer came straight from Google over TLS, so its audience, issuer and expiry are checked and its signature is not.
  if (!traded.ok || !told?.sub || told.aud !== env.GOOGLE_CLIENT_ID || !GOOGLE.issuers.includes(told.iss) || told.exp <= now) return redirect(back(request, '#google=failed'))
  const clear = cookie(request, 'kowloon_oauth', '', 0, here, 'Lax'), verified = told.email_verified === true || told.email_verified === 'true'
  let user = await env.ACCOUNTS.prepare('select id, username from users where google_subject=?').bind(told.sub).first()
  // Only an email Google has verified may link to an existing account, or anyone could claim one by its address.
  const key = verified ? emailKey(told.email) : null
  if (!user && key) {
    user = await env.ACCOUNTS.prepare('select id, username from users where email_key=? and google_subject is null').bind(key).first()
    if (user) await env.ACCOUNTS.prepare('update users set google_subject=? where id=? and google_subject is null').bind(told.sub, user.id).run()
  }
  if (!user) {
    const waiting = await sign(env, { sub: told.sub, email: verified ? told.email : null, until: now + 900 })
    return redirect(back(request, '#choose-name'), [clear, cookie(request, 'kowloon_google', waiting, 900, here, 'Lax')])
  }
  const session = await start(request, env, now, user)
  return redirect(back(request, ''), [clear, session.headers.get('set-cookie')])
}

// Answers the account routes. Returns nothing for any other address.
export async function accounts(request, env, path, at) {
  if (!path.startsWith('account/')) return
  if (!env.ACCOUNTS) fail(503, 'Sign-in is not connected yet')
  const now = Math.floor(Date.parse(at) / 1000), url = new URL(request.url), route = request.method + ' ' + path.slice(8)
  if (route === 'GET google' || route === 'GET google/callback') return google(request, env, url, now)
  if (request.method !== 'POST') return
  const body = await request.json().catch(() => ({}))
  if (route === 'POST logout') {
    const token = read(request, 'kowloon_session')
    if (token) await env.ACCOUNTS.prepare('delete from sessions where token_hash=?').bind(await sha(token)).run()
    return json({ done: true }, 200, { 'set-cookie': cookie(request, 'kowloon_session', '', 0) })
  }
  if (route === 'POST google/name') {
    const waiting = await unsign(env, read(request, 'kowloon_google'), now)
    if (!waiting) fail(401, 'Start again with Sign in with Google')
    if (await env.ACCOUNTS.prepare('select 1 from users where google_subject=?').bind(waiting.sub).first()) fail(409, 'That Google account already has a username. Sign in with Google again')
    const made = await start(request, env, now, await create(env, now, { username: body.username, email: waiting.email, subject: waiting.sub }), 201)
    made.headers.append('set-cookie', cookie(request, 'kowloon_google', '', 0, '/api/contribute/account', 'Lax'))
    return made
  }
  if (route !== 'POST signup' && route !== 'POST login') return
  if (await limited(request, env, now)) fail(429, 'Too many tries. Wait ten minutes and try again')
  const password = typeof body.password === 'string' ? body.password : ''
  if (route === 'POST signup') {
    if (password.length < 8 || password.length > 200) fail(400, 'The password needs at least 8 characters')
    const salt = crypto.getRandomValues(new Uint8Array(16))
    return start(request, env, now, await create(env, now, { username: body.username, salt: b64(salt), hash: b64(await hashPassword(password, salt)) }), 201)
  }
  const login = typeof body.login === 'string' ? body.login.trim() : ''
  const key = login.includes('@') ? emailKey(login) : null
  const user = key ? await env.ACCOUNTS.prepare('select id, username, salt, hash from users where email_key=?').bind(key).first()
    : NAME.test(login) ? await env.ACCOUNTS.prepare('select id, username, salt, hash from users where username=?').bind(login).first() : null
  // Hash even when there is no such account, or it has no password, so every answer takes as long.
  const hash = await hashPassword(password.slice(0, 200), user?.salt ? unb64(user.salt) : new Uint8Array(16))
  if (!user || !user.hash || !same(hash, unb64(user.hash))) fail(401, 'Wrong username or password')
  return start(request, env, now, user)
}
