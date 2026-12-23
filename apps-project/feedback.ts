// A player reports a bug, a wrong scene or a wrong line at the spot where Mei stands. The owner reviews each report before it is used.
// See docs-project/contributors.md.
import './feedback.css'

const api = '/api/contribute/'
const saved = (key: string) => { try { return localStorage.getItem(key) } catch { return null } }

async function send(path: string, body: object, token?: string | null) {
  const found = await fetch(api + path, { method: 'POST', body: JSON.stringify(body),
    headers: { 'content-type': 'application/json', ...(token && { authorization: 'Bearer ' + token }) } })
  const data = await found.json()
  if (!found.ok) throw Error(data.error)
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
    // The same name and token as the contributor page, when this browser has joined there.
    field('name').hidden = !!saved('contribute-token')
    field('name').required = !saved('contribute-token')
    dialog.showModal()
  }
  dialog.querySelector<HTMLButtonElement>('button[value=cancel]')!.onclick = () => dialog.close()
  // Typing must not walk Mei.
  dialog.addEventListener('keydown', event => event.stopPropagation())
  form.onsubmit = async event => {
    event.preventDefault()
    status.textContent = 'Sending...'
    try {
      let token = saved('contribute-token')
      if (!token) {
        const made = await send('join', { name: field('name').value })
        token = made.token as string
        localStorage.setItem('contribute-token', token)
        localStorage.setItem('contribute-name', made.name)
      }
      await send('notes', { ...here, category: category.value, text: text.value, basis: basis.value, source: source.hidden ? '' : source.value }, token)
      form.reset()
      status.textContent = 'Sent. Thank you. We check every report before using it.'
      setTimeout(() => dialog.close(), 1800)
    } catch (error) {
      status.textContent = (error as Error).message
    }
  }
}
