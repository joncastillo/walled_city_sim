import { photos } from '../progress/references.js'
import scripts from '../game/location-photos/lines.json'
import './location-photos.css'

const clips = import.meta.glob<string>('../game/location-photos/voices/*.mp3', { eager: true, query: '?url', import: 'default' })
const entries = new Map(scripts.map(script => {
  const id = script.with
  const photo = photos.find(p => p.src.split('/').pop()?.split('.')[0] === id)!
  return [id, { ...photo, id, commentary: script.lines[0].en, clip: clips[`../game/location-photos/voices/${id}-0-en.mp3`] }]
}))

export function locationPhotos(onOpen: () => void) {
  const tray = document.querySelector<HTMLElement>('#photo-tray')!
  const toggle = document.querySelector<HTMLSelectElement>('#photo-setting')!
  const dialog = document.querySelector<HTMLDialogElement>('#photo-view')!
  const image = dialog.querySelector('img')!
  const title = dialog.querySelector('h2')!
  const source = dialog.querySelector('a')!
  const words = dialog.querySelector('p')!
  const audio = dialog.querySelector('audio')!
  const tongue = document.querySelector<HTMLSelectElement>('#tongue')!
  let nearby: string[] = []
  toggle.hidden = false
  try { if (localStorage.getItem('location-photos') === 'off') toggle.value = 'off' } catch {}
  function render() {
    tray.replaceChildren()
    const ids = toggle.value === 'on' ? nearby : []
    tray.hidden = !ids.length
    for (const id of ids) {
      const entry = entries.get(id)!
      const button = document.createElement('button')
      button.type = 'button'
      button.setAttribute('aria-label', 'View photo: ' + entry.title)
      const thumb = new Image()
      thumb.alt = ''
      thumb.src = '/references/thumb-' + id + '.webp'
      button.append(thumb)
      button.onclick = () => {
        image.src = entry.src
        image.alt = title.textContent = entry.title
        source.textContent = entry.credit + ' / ' + entry.year
        source.href = entry.source
        words.textContent = entry.commentary
        onOpen()
        dialog.showModal()
        if (tongue.value !== 'off') {
          audio.src = entry.clip
          void audio.play().catch(() => {})
        }
      }
      tray.append(button)
    }
  }
  toggle.onchange = () => {
    try { localStorage.setItem('location-photos', toggle.value) } catch {}
    render()
  }
  dialog.querySelector('button')!.onclick = () => dialog.close()
  dialog.onclose = () => {
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
    image.removeAttribute('src')
  }
  dialog.addEventListener('keydown', e => e.stopPropagation())
  return {
    get open() { return dialog.open },
    has: (id: string) => entries.has(id),
    update(ids: string[]) {
      const next = [...new Set(ids)].filter(id => entries.has(id)).slice(0, 3)
      if (next.length === nearby.length && next.every((id, i) => id === nearby[i])) return
      nearby = next
      render()
    },
  }
}
