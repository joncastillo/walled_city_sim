// A quiet check that a person is sending, without a puzzle. When it is off, slow or blocked the memory is sent without it.
const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit', PATIENCE = 6000
let ready

async function prepare() {
  const { siteKey } = await (await fetch('/api/contribute/memories/check')).json()
  if (!siteKey) return null
  await new Promise((done, failed) => document.head.append(Object.assign(document.createElement('script'),
    { src: SCRIPT, async: true, onload: done, onerror: failed })))
  return siteKey
}

export const preparePerson = () => ready ??= prepare().catch(() => null)

// Gives a pass to send along, or an empty text.
export async function personPass() {
  let widget, box
  const pass = (async () => {
    const sitekey = await preparePerson()
    if (!sitekey) return ''
    box = document.body.appendChild(document.createElement('div'))
    return new Promise(done => {
      widget = window.turnstile.render(box, { sitekey, appearance: 'interaction-only', callback: done, 'error-callback': () => done('') })
    })
  })().catch(() => '')
  const found = await Promise.race([pass, new Promise(done => setTimeout(done, PATIENCE, ''))])
  if (widget) window.turnstile.remove(widget)
  box?.remove()
  return found
}
