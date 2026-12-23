// A player reports a bug, a wrong scene or a wrong line at the spot where Mei stands. The owner reviews each report before it is used.
// See docs-project/contributors.md.
import './feedback.css'

const api = '/api/contribute/'

// The browser sends the session cookie of the signed-in person. See progress/contributor.js.
async function send(path: string, body: object) {
  const found = await fetch(api + path, { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } })
  const data = await found.json()
  if (!found.ok) throw Object.assign(Error(data.error), { status: found.status })
  return data
}

type Spot = { place: string, x: number, y: number, z: number, facing: number }
// What each category asks for: a hint for the text, then the source field and whether it is required.
const asks = {
  bug: ['What went wrong, and what you were doing', '', false],
  scene: ['What is wrong here, or how it really looked', 'Years you were there, or your sources', true],
  dialog: ['Which line is wrong, and what it should say', 'How you know (optional)', false],
} as const

export function feedback(where: () => Spot) {
  const dialog = document.querySelector<HTMLDialogElement>('#feedback')!, form = dialog.querySelector('form')!
  const status = dialog.querySelector<HTMLElement>('[role=status]')!, spot = dialog.querySelector('small')!
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement
  let here = where()
  const category = field('category'), text = field('text'), basis = field('basis'), source = field('source')
  const ask = () => {
    const [hint, wanted, needed] = asks[category.value as keyof typeof asks]
    text.placeholder = hint
    basis.hidden = category.value !== 'scene'
    source.hidden = !wanted
    source.required = needed
    source.placeholder = source.ariaLabel = wanted
  }
  category.onchange = ask
  document.querySelector<HTMLElement>('#feedback-open')!.onclick = event => {
    event.preventDefault()
    here = where()
    spot.textContent = here.place + ' / x ' + here.x + ', y ' + here.y + ', z ' + here.z
    ask()
    status.textContent = ''
    dialog.showModal()
  }
  dialog.querySelector<HTMLButtonElement>('button[value=cancel]')!.onclick = () => dialog.close()
  // Typing must not walk Mei.
  dialog.addEventListener('keydown', event => event.stopPropagation())
  form.onsubmit = async event => {
    event.preventDefault()
    status.textContent = 'Sending...'
    try {
      await send('notes', { ...here, category: category.value, text: text.value, basis: basis.value, source: source.hidden ? '' : source.value })
      form.reset()
      status.textContent = 'Sent. Thank you. We check every report before using it.'
      setTimeout(() => dialog.close(), 1800)
    } catch (error) {
      if ((error as { status?: number }).status !== 401) return void (status.textContent = (error as Error).message)
      // What was typed stays here while the person signs in on the other tab.
      const link = Object.assign(document.createElement('a'), { href: '/progress/contribute.html#account', target: '_blank', textContent: 'Sign in or make an account' })
      status.replaceChildren('You need to be signed in. ', link, ', then press Send again.')
    }
  }
}
