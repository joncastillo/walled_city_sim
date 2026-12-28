import { toBox } from '../../engine/ready-made'
import { dropKept, keptSizes } from '../../engine/kept-files'
import { locations } from '../world/kowloon/locations'
import { startAt } from '../world/kowloon/starts'
import { groupFiles, megabytes, type StreetFile } from './download-groups'
import './downloads.css'

// The menu's card of what this device keeps of the street (engine/kept-files.ts). The player ticks places to remove.
export function downloadsCard(files: StreetFile[]) {
  const open = document.querySelector<HTMLButtonElement>('#downloads-open')!, card = document.createElement('dialog')
  open.hidden = false
  card.id = 'downloads'
  card.setAttribute('aria-labelledby', 'downloads-title')
  card.innerHTML = `<form method="dialog"><h2 id="downloads-title">Downloads</h2>
    <p>Parts of the street kept on this device, so that they open faster next time.</p>
    <div class="list"></div><p role="status"></p>
    <div class="ends"><button type="button" class="remove">Remove</button><button>Close</button></div></form>`
  const list = card.querySelector('.list')!, status = card.querySelector('[role=status]')!
  const remove = card.querySelector<HTMLButtonElement>('.remove')!
  let groups: { name: string, addresses: string[] }[] | undefined, sizes = new Map<string, number>()

  function row(name: string, bytes: number) {
    const label = document.createElement('label'), box = document.createElement('input'), space = document.createElement('small')
    box.type = 'checkbox'
    space.textContent = megabytes(bytes)
    label.append(box, name, space)
    list.append(label)
    return box
  }
  async function draw() {
    sizes = await keptSizes()
    groups ??= groupFiles(files, locations.map(({ group, key }) => ({ group, at: startAt(key) })), toBox)
    const total = (addresses: string[]) => addresses.reduce((sum, one) => sum + (sizes.get(one) ?? 0), 0)
    const shown = groups.map(group => ({ ...group, bytes: total(group.addresses) })).filter(group => group.bytes)
    list.replaceChildren()
    remove.disabled = true
    if (!shown.length) {
      list.textContent = 'Nothing is kept now.'
      return
    }
    const all = row('All', shown.reduce((sum, group) => sum + group.bytes, 0)), boxes = shown.map(group => row(group.name, group.bytes))
    all.onchange = () => {
      for (const box of boxes) box.checked = all.checked
      remove.disabled = !all.checked
    }
    for (const box of boxes) box.onchange = () => {
      all.checked = boxes.every(one => one.checked)
      remove.disabled = !boxes.some(one => one.checked)
    }
    remove.onclick = async () => {
      const gone = shown.filter((_, i) => boxes[i].checked)
      remove.disabled = true
      status.textContent = 'Removing...'
      await dropKept(gone.flatMap(group => group.addresses))
      const freed = megabytes(gone.reduce((sum, group) => sum + group.bytes, 0))
      status.textContent = 'Removed ' + freed + '. It downloads again when you go there.'
      await draw()
    }
  }
  open.onclick = () => {
    status.textContent = ''
    list.textContent = 'Looking...'
    remove.disabled = true
    card.showModal()
    void draw()
  }
  card.onclick = event => { if (event.target === card) card.close() }
  // Keys typed on the card must not walk Mei.
  card.onkeydown = event => event.stopPropagation()
  document.body.append(card)
}
