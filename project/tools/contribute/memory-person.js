// Ask Cloudflare Turnstile whether a person sent a memory. A doubt never turns the sender away: it is noted for the owner,
// because an old phone or a blocked script can also fail. Without the two settings every memory counts as 'unknown'.
const VERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

export const siteKey = env => env.TURNSTILE_SECRET && env.TURNSTILE_SITE_KEY || null

export async function personCheck(env, token) {
  if (!siteKey(env)) return 'unknown'
  if (!token) return 'doubtful'
  try {
    const answer = await fetch(VERIFY, { method: 'POST', signal: AbortSignal.timeout(5000),
      headers: { 'content-type': 'application/json' }, body: JSON.stringify({ secret: env.TURNSTILE_SECRET, response: token }) })
    if (!answer.ok) return 'unknown'
    return (await answer.json()).success === true ? 'likely' : 'doubtful'
  } catch { return 'unknown' }
}
