// A player reports a bug, a wrong scene or a wrong line at the spot where Mei stands, and can click the exact thing
// they mean. The owner reviews each report before it is used. See docs/contributors.md.
import * as T from 'three'
import { anonymous } from './visit'
import { docOf, subjectAt } from '../../engine/tag'
import './feedback.css'
import './bug-kinds.css'
import { bugCards, bugKinds } from './bug-kinds'
import { choice, language, type Tongue } from '../game/dialogue/language'

const api = '/api/contribute/'

// The browser sends the session cookie of the signed-in person. See progress/contributor.js.
async function send(path: string, body: object) {
  const found = await fetch(api + path, { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } })
  const data = await found.json()
  if (!found.ok) throw Object.assign(Error(data.error), { status: found.status })
  return data
}

type Spot = { place: string, x: number, y: number, z: number, facing: number }
type Target = { tx: number, ty: number, tz: number, target: string }

function targetAt(position: T.Vector3, name: string, id?: string): Target {
  return { tx: +position.x.toFixed(2), ty: +position.y.toFixed(2), tz: +position.z.toFixed(2),
    target: name + (id && name !== id ? ' (' + id + ')' : '') }
}
// What the game lends for pointing: its picture, camera and scene, and the name of a tagged thing.
export type FeedbackLine = { id: string, speaker: string, text: string }
export type View = { canvas: HTMLCanvasElement, camera: T.Camera, scene: T.Scene, walker: T.Object3D,
  title: (id: string) => string | undefined, afterDraw: (capture: () => void) => void,
  nearbyDialogue: (tongue: Tongue) => FeedbackLine[] }
const asks = {
  bug: 'What went wrong, and what you were doing',
  scene: 'What is wrong here, or how it really looked',
  dialog: 'Tell us what the line should say',
}

function objectPreview(canvas: HTMLCanvasElement, camera: T.Camera, position: T.Vector3) {
  const at = position.clone().project(camera)
  if (![at.x, at.y, at.z].every(value => Math.abs(value) <= 1) || !canvas.width || !canvas.height) return
  const image = document.createElement('canvas')
  image.width = 320
  image.height = 240
  const cropWidth = Math.min(canvas.width, canvas.height * image.width / image.height) * .55
  const cropHeight = cropWidth * image.height / image.width
  const x = T.MathUtils.clamp(canvas.width * (at.x + 1) / 2 - cropWidth / 2, 0, canvas.width - cropWidth)
  const y = T.MathUtils.clamp(canvas.height * (1 - at.y) / 2 - cropHeight / 2, 0, canvas.height - cropHeight)
  const context = image.getContext('2d')
  if (!context) return
  context.drawImage(canvas, x, y, cropWidth, cropHeight, 0, 0, image.width, image.height)
  return image.toDataURL('image/webp', .8)
}

export type ReportObject = (name: string, id: string | undefined, position: T.Vector3, category: 'scene' | 'bug') => void

export function feedback(where: () => Spot, view: View): ReportObject {
  if (anonymous) {
    document.querySelector('#feedback-open')?.remove()
    document.querySelector('#feedback')?.remove()
    return () => {}
  }
  const dialog = document.querySelector<HTMLDialogElement>('#feedback')!, form = dialog.querySelector('form')!
  const status = dialog.querySelector<HTMLElement>('[role=status]')!, spot = dialog.querySelector('small')!
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement
  // A group of pills is a set of radio buttons, read as one value.
  const chosen = (name: string) => (form.elements.namedItem(name) as RadioNodeList).value
  const basis = form.querySelector<HTMLElement>('[data-for=basis]')!, text = field('text'), source = field('source')
  const sourceLabel = source.closest('label')!, sourceName = sourceLabel.querySelector('span')!
  const preview = form.querySelector<HTMLImageElement>('.feedback-preview')!
  const lines = form.querySelector<HTMLFieldSetElement>('.feedback-lines')!, lineList = lines.querySelector('div')!
  const aim = form.querySelector<HTMLButtonElement>('button[value=aim]')!, aimed = form.querySelector<HTMLElement>('.aim span')!
  const bugs = form.querySelector<HTMLElement>('.bugs')!
  bugCards(bugs)
  let here = where()
  let target: Target | null = null
  let capture = 0, languageNow = language(), choices: FeedbackLine[] = []
  // A red dot marks the clicked point while the dialog is open.
  const dot = new T.Mesh(new T.SphereGeometry(.035, 12, 8), new T.MeshBasicMaterial({ color: '#ff3b30', depthTest: false, transparent: true }))
  dot.renderOrder = 999
  function listDialogue() {
    languageNow = language()
    choices = view.nearbyDialogue(languageNow)
    lineList.replaceChildren()
    for (const line of choices) {
      const label = document.createElement('label'), radio = document.createElement('input'), words = document.createElement('span')
      radio.type = 'radio'
      radio.name = 'dialog-line'
      radio.value = line.id
      words.textContent = line.speaker + ': ' + line.text
      label.append(radio, words)
      lineList.append(label)
    }
    if (!choices.length) lineList.textContent = 'No nearby dialogue in this language.'
  }
  const ask = () => {
    const category = chosen('category') as keyof typeof asks
    const bug = category === 'bug', research = category === 'scene' && chosen('basis') === 'researched'
    const kind = bugKinds.find(([id]) => id === chosen('kind'))
    bugs.hidden = !bug
    // A bug report needs its kind, so one card has to be picked.
    for (const input of bugs.querySelectorAll('input')) input.required = bug
    text.placeholder = bug && kind ? kind[2] : asks[category]
    basis.hidden = category !== 'scene'
    sourceLabel.hidden = bug
    source.required = research
    sourceName.textContent = research ? 'Research source' : category === 'scene' ? 'Years you were there (optional)' : 'How you know (optional)'
    source.placeholder = research ? 'Source, page or link' : category === 'scene' ? 'For example, 1986 to 1989' : ''
    lines.hidden = category !== 'dialog'
    preview.hidden = !lines.hidden || !preview.hasAttribute('src')
  }
  const point = (found: typeof target) => {
    target = found
    const ticket = ++capture
    preview.hidden = true
    preview.removeAttribute('src')
    dot.removeFromParent()
    aim.textContent = found ? 'Point again' : 'Point at it'
    aimed.textContent = found ? 'Pointing at: ' + found.target : ''
    if (!found) return
    dot.position.set(found.tx, found.ty, found.tz)
    view.scene.add(dot)
    view.afterDraw(() => {
      if (ticket !== capture) return
      try {
        const image = objectPreview(view.canvas, view.camera, dot.position)
        if (!image) return
        preview.alt = 'Selected object in the game: ' + found.target
        preview.src = image
        preview.hidden = !lines.hidden
      } catch { /* The report can still be sent if the canvas is unavailable. */ }
    })
  }
  form.addEventListener('change', event => {
    if ((event.target as HTMLInputElement).name === 'category' && chosen('category') === 'dialog') listDialogue()
    ask()
  })
  choice.addEventListener('change', () => { if (!lines.hidden && dialog.open) listDialogue() })
  dialog.addEventListener('close', () => dot.removeFromParent())
  const open = () => {
    spot.textContent = here.place + ' / x ' + here.x + ', y ' + here.y + ', z ' + here.z
    ask()
    if (target) view.scene.add(dot)
    dialog.showModal()
  }
  const startReport = (found: Target | null) => {
    here = where()
    status.textContent = ''
    point(found)
    if (chosen('category') === 'dialog') listDialogue()
    open()
  }
  document.querySelector<HTMLElement>('#feedback-open')!.onclick = event => {
    event.preventDefault()
    startReport(null)
  }

  // Pointing: the dialog steps aside, the next click on the game picks the thing under it, and the dialog returns.
  const ray = new T.Raycaster()
  const shown = (node: T.Object3D | null) => { for (; node; node = node.parent) if (!node.visible) return false; return true }
  function pick(x: number, y: number) {
    const frame = view.canvas.getBoundingClientRect()
    ray.setFromCamera(new T.Vector2(2 * (x - frame.left) / frame.width - 1, 1 - 2 * (y - frame.top) / frame.height), view.camera)
    ray.layers.mask = view.camera.layers.mask
    const hit = ray.intersectObjects(view.scene.children, true).find(found => (found.object as T.Mesh).isMesh && found.object !== dot && shown(found.object))
    if (!hit) return null
    const id = subjectAt(hit.object, hit.faceIndex ?? undefined).id ?? docOf(hit.object as T.Mesh)
    // The name Mei uses for the thing when it has one, then its tag, then whatever the model calls it.
    let named = (id && view.title(id)) || id || ''
    for (let node: T.Object3D | null = hit.object; node; node = node.parent) if (node === view.walker) named = 'Mei'
    for (let node: T.Object3D | null = hit.object; node && node !== view.scene && !named; node = node.parent) named = node.userData.furnishing || node.userData.entity?.name || node.name
    return targetAt(hit.point, named || 'an unnamed part', id)
  }
  aim.onclick = () => {
    dialog.close()
    const sheet = document.createElement('div'), line = document.createElement('p'), cancel = document.createElement('button')
    sheet.id = 'feedback-aim'
    cancel.type = 'button'
    cancel.textContent = 'Cancel'
    line.append('Click the thing you mean.', cancel)
    sheet.append(line)
    const done = (found?: typeof target) => {
      sheet.remove()
      window.removeEventListener('keydown', escape, true)
      if (found !== undefined) point(found)
      open()
    }
    // The same key press would close the dialog again, so it is stopped here and the dialog returns a moment later.
    const escape = (event: KeyboardEvent) => { if (event.code === 'Escape') { event.stopPropagation(); event.preventDefault(); setTimeout(done, 0) } }
    cancel.onclick = event => { event.stopPropagation(); done() }
    sheet.onclick = event => {
      const found = pick(event.clientX, event.clientY)
      status.textContent = found ? '' : 'Nothing was under that click. Try again.'
      done(found ?? undefined)
    }
    window.addEventListener('keydown', escape, true)
    document.body.append(sheet)
  }

  dialog.querySelector<HTMLButtonElement>('button[value=cancel]')!.onclick = () => dialog.close()
  // Typing must not walk Mei.
  dialog.addEventListener('keydown', event => event.stopPropagation())
  form.onsubmit = async event => {
    event.preventDefault()
    status.textContent = 'Sending...'
    try {
      const kind = chosen('category') === 'bug' ? bugKinds.find(([id]) => id === chosen('kind')) : undefined
      const selected = lineList.querySelector<HTMLInputElement>('input:checked')
      const line = !lines.hidden && choices.find(line => line.id === selected?.value)
      const context = line ? `[${languageNow} | ${line.id}] ${line.speaker}: ${line.text}` : ''
      await send('notes', { ...here, ...target, category: chosen('category'), text: (kind ? '[' + kind[1] + '] ' : '') + text.value,
        basis: chosen('basis'), source: [context, sourceLabel.hidden ? '' : source.value.trim()].filter(Boolean).join('\n') })
      form.reset()
      ask()
      point(null)
      status.textContent = 'Sent. Thank you. We check every report before using it.'
      setTimeout(() => dialog.close(), 1800)
    } catch (error) {
      if ((error as { status?: number }).status !== 401) return void (status.textContent = (error as Error).message)
      // What was typed stays here while the person signs in on the other tab.
      const link = Object.assign(document.createElement('a'), { href: '/progress/contributions.html', target: '_blank', textContent: 'Sign in or make an account' })
      status.replaceChildren('You need to be signed in. ', link, ', then press Send again.')
    }
  }
  const request = new URLSearchParams(location.search)
  if (request.get('report') === 'unreal') {
    const id = request.get('object')?.trim()
    const terms = ['x', 'y', 'z', 'tx', 'ty', 'tz'].map(key => request.get(key))
    const [x, y, z, tx, ty, tz] = terms.map(Number)
    if (id && terms.every(term => term?.trim() && Number.isFinite(Number(term)))) {
      const categories = form.elements.namedItem('category') as RadioNodeList
      categories.value = 'bug'
      here = { place: 'Unreal', x, y, z, facing: 0 }
      target = { target: id, tx, ty, tz }
      aim.textContent = 'Point again'
      aimed.textContent = 'Pointing at: ' + id
      open()
    }
  }
  return (name, id, position, category) => {
    const categories = form.elements.namedItem('category') as RadioNodeList
    categories.value = category
    startReport(targetAt(position, name, id))
  }
}
