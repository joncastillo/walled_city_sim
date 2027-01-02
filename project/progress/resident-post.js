// Send a memory of the lived-there page and take it back again.
import { personPass } from './resident-person.js'

const PLACE = '/api/contribute/memories'

export async function post(form, language) {
  form.set('language', language)
  const pass = await personPass()
  if (pass) form.set('cf-turnstile-response', pass)
  const answer = await fetch(PLACE, { method: 'POST', body: form })
  if (!answer.ok) throw Object.assign(new Error('Not sent'), { limit: answer.status === 429 })
  return answer.json()
}

// 'sent' is what post gave. Returns whether the memory is gone.
export async function takeBack(sent) {
  const answer = await fetch(PLACE + '/remove', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(sent),
  }).catch(() => null)
  return Boolean(answer?.ok)
}
