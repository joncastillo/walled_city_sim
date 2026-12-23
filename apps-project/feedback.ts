// A player reports a mistake or a bug at the spot where Mei stands. The owner reviews each report before it is used.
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

export function feedback(where: () => { place: string, at: string }) {
  const dialog = document.querySelector<HTMLDialogElement>('#feedback')!, form = dialog.querySelector('form')!
  const status = dialog.querySelector<HTMLElement>('[role=status]')!, spot = dialog.querySelector('small')!
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement
  let here = where()
  document.querySelector<HTMLElement>('#feedback-open')!.onclick = event => {
    event.preventDefault()
    here = where()
    spot.textContent = here.place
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
      await send('notes', { place: here.place, at: here.at, text: field('text').value, basis: field('basis').value, source: field('source').value }, token)
      form.reset()
      status.textContent = 'Sent. Thank you. We check every report before using it.'
      setTimeout(() => dialog.close(), 1800)
    } catch (error) {
      status.textContent = (error as Error).message
    }
  }
}
