import { anonymous, credentials } from './visit'
import * as T from 'three'
import { docParts, subjectAt } from '../../engine/tag'
import { language } from '../game/dialogue/language'
import { writtenNarrations } from '../game/documentary'
import { contributorPill } from '../progress/contributor-pill'
import type { CityGuide } from './city-guide'
import type { ReportObject } from './feedback'
import './object-metadata.css'

type Hit = T.Intersection<T.Object3D>
type Target = { hit: Hit, key?: string, name: string, part: number, root: T.Object3D }
type Line = { text: string, trigger?: string }
type Contributor = { shown: string, pic: string, colour: string }
type Metadata = { title: string | null, description: string | null, narrations: Line[], triggered: Line[], contributors: Contributor[] }

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text = '') {
  const node = document.createElement(tag)
  node.textContent = text
  return node
}

function bounds(target: Target, box: T.Box3) {
  const mesh = target.hit.object as T.Mesh, parts = docParts(mesh), hit = target.hit
  if (target.part === -1 && hit.instanceId == null) return box.setFromObject(target.root)
  const geometry = mesh.geometry, matrix = mesh.matrixWorld.clone()
  if (hit.instanceId != null && mesh instanceof T.InstancedMesh) {
    const instance = new T.Matrix4()
    mesh.getMatrixAt(hit.instanceId, instance)
    matrix.multiply(instance)
  }
  const start = target.part > 0 ? parts![target.part - 1][0] * 3 : 0
  const end = target.part >= 0 ? parts![target.part][0] * 3 : (geometry.index ?? geometry.attributes.position).count
  const vertex = new T.Vector3()
  box.makeEmpty()
  for (let at = start; at < end; at++) {
    mesh.getVertexPosition(geometry.index?.getX(at) ?? at, vertex)
    box.expandByPoint(vertex.applyMatrix4(matrix))
  }
  return box
}

function describe(hit: Hit, title: (id: string) => string | undefined): Target {
  const mesh = hit.object, face = hit.faceIndex ?? -1
  const part = face < 0 ? -1 : docParts(mesh)?.findIndex(([end]) => face < end) ?? -1
  const subject = subjectAt(mesh, hit.faceIndex ?? undefined)
  let root = mesh
  if (part < 0 && hit.instanceId == null) {
    for (let parent = mesh.parent; parent && !(parent instanceof T.Scene); parent = parent.parent) {
      if (parent.userData.doc && parent.userData.doc !== subject.id) break
      if (subject.id && parent.userData.doc === subject.id) { root = parent; break }
      if (!subject.id && parent.userData.entity?.kind === 'object') { root = parent; break }
    }
  }
  const label = subject.name || root.userData.entity?.name || root.name
  const key = subject.id || label?.trim().replace(/ +/g, '-').replace(/[^a-zA-Z0-9_./:-]/g, '') || undefined
  const name = (key && title(key)) || label || key || 'Scene object'
  return { hit, key, part, root, name }
}

function showMetadata(body: HTMLElement, data: Metadata, bundled: ReturnType<typeof writtenNarrations>,
  replay: (cue: string | number) => void, offline = false) {
  function lineText(tag: 'li' | 'p', line: Line) {
    const item = element(tag, line.trigger ? line.trigger + ' - ' + line.text : line.text)
    const source = line.trigger ? bundled?.triggered : bundled?.narrations
    const cue = source?.find(one => one.text === line.text)?.cue
    if (cue !== undefined) {
      const play = element('button', 'Play')
      play.type = 'button'
      play.onclick = () => replay(cue)
      item.append(' ', play)
    }
    return item
  }
  function lines(title: string, values: Line[]) {
    if (!values.length) return
    const list = element('ul')
    for (const line of values) list.append(lineText('li', line))
    body.append(element('h3', title), list)
  }

  // A successful response can contain only credits. The client already has the written cues.
  const words = data.narrations.length ? data.narrations : bundled?.narrations ?? []
  const triggered = data.triggered.length ? data.triggered : bundled?.triggered ?? []
  const description = data.description || words[0]?.text
  body.replaceChildren()
  if (description) body.append(element('h3', 'Description'), lineText('p', { text: description }))
  lines('Narrations', words.filter(line => line.text !== description))
  lines('Triggered narrations', triggered)
  if (data.contributors.length) {
    const people = element('div')
    people.className = 'object-contributors'
    people.append(...data.contributors.map(contributorPill))
    body.append(element('h3', 'Contributors'), people)
  }
  if (offline) body.append(element('p', 'Contributor credits temporarily unavailable.'))
  if (!body.childElementCount) body.append(element('p', 'There are no notes for this object yet.'))
}

export function objectMetadata(canvas: HTMLCanvasElement, camera: T.Camera, scene: T.Scene,
  surface: (ray: T.Raycaster) => Hit | undefined, title: (id: string) => string | undefined,
  reportObject: ReportObject, guide: CityGuide,
  replay: (id: string, cue: number | string) => void) {
  const card = document.querySelector<HTMLElement>('#guide-panel')!, scroll = card.querySelector('.guide-scroll')!
  const heading = guide.heading, body = card.querySelector<HTMLElement>('[data-object-body]')!
  const name = card.querySelector<HTMLElement>('[data-object-id]')!
  const accuracy = card.querySelector<HTMLButtonElement>('[data-object-accuracy]')!
  const bug = card.querySelector<HTMLButtonElement>('[data-object-report]')!
  if (anonymous) {
    accuracy.remove()
    bug.remove()
  }
  const distance = element('p')
  const ray = new T.Raycaster(), cursor = new T.Vector2(), box = new T.Box3()
  const outline = new T.Box3Helper(box, 0xffcf93)
  outline.visible = false
  outline.renderOrder = 20
  scene.add(outline)
  let active = false, hover: Target | undefined, request: AbortController | undefined
  const lastTransform = new T.Matrix4()
  let next = 0, over = false, selected: Target | undefined

  function highlight(target?: Target) {
    const old = hover || selected
    const same = target && old && target.root === old.root && target.part === old.part && target.hit.instanceId === old.hit.instanceId
    if (target && (!same || !outline.visible || !lastTransform.equals(target.root.matrixWorld))) {
      bounds(target, box).expandByScalar(.008)
      lastTransform.copy(target.root.matrixWorld)
    }
    outline.visible = Boolean(target && !box.isEmpty())
  }

  // With nothing chosen, the panel says how to choose.
  function clear() {
    request?.abort()
    selected = undefined
    heading.textContent = 'Look closer'
    body.replaceChildren(element('p', 'Click an object to see its details. Press F to return to the city.'))
    name.textContent = 'Click an object to inspect it.'
    accuracy.disabled = bug.disabled = true
    highlight(hover)
  }

  // Opening the page looks at whatever is in the middle of the view, as in the Unreal game.
  function activate(enabled: boolean) {
    if (active === enabled) return
    active = enabled
    canvas.toggleAttribute('data-object-target', enabled)
    hover = undefined
    over = false
    clear()
    if (!enabled) return
    camera.updateMatrixWorld()
    ray.setFromCamera(cursor.set(0, 0), camera)
    const ahead = target(ray)
    if (ahead) void open(ahead)
  }

  async function open(target: Target) {
    request?.abort()
    const loading = request = new AbortController()
    highlight(target)
    selected = target
    heading.textContent = target.name
    name.textContent = target.key ? 'Object ID: ' + target.key : 'This object has no ID.'
    accuracy.disabled = bug.disabled = false
    scroll.scrollTop = 0
    distance.textContent = target.hit.distance.toFixed(1) + ' m from the camera'
    body.replaceChildren(distance, element('p', 'Looking up details...'))
    if (!target.key) { body.replaceChildren(distance, element('p', 'This part of the scene has no recorded details yet.')); return }
    const bundled = writtenNarrations(target.key, language())
    const play = (cue: number | string) => replay(target.key!, cue)
    try {
      const key = encodeURIComponent(target.key)
      const url = '/api/contribute/object/' + key + '?language=' + language()
      const response = await fetch(url, { signal: loading.signal, credentials })
      if (!response.ok) throw new Error('Object details unavailable')
      const data: Metadata = await response.json()
      if (loading.signal.aborted) return
      heading.textContent = data.title || bundled?.title || target.name
      showMetadata(body, data, bundled, play)
      body.prepend(distance)
    } catch {
      if (loading.signal.aborted) return
      if (!bundled) { body.replaceChildren(distance, element('p', 'Object details are temporarily unavailable.')); return }
      heading.textContent = bundled.title
      showMetadata(body, { ...bundled, description: null, contributors: [] }, bundled, play, true)
      body.prepend(distance)
    }
  }

  function target(ray: T.Raycaster) {
    const hit = surface(ray)
    return hit ? describe(hit, title) : undefined
  }

  guide.onPage(page => activate(page === 'inspect'))
  function report(category: 'scene' | 'bug') {
    if (!selected) return
    const { key, hit } = selected, name = heading.textContent || selected.name
    guide.show()
    reportObject(name, key, hit.point, category)
  }
  accuracy.onclick = () => report('scene')
  bug.onclick = () => report('bug')
  canvas.addEventListener('pointermove', event => {
    if (!active) return
    const rect = canvas.getBoundingClientRect()
    cursor.set(2 * (event.clientX - rect.left) / rect.width - 1, 1 - 2 * (event.clientY - rect.top) / rect.height)
    over = !event.buttons && Math.abs(cursor.x) <= 1 && Math.abs(cursor.y) <= 1
  })
  canvas.addEventListener('pointerleave', () => { over = false; hover = undefined; highlight(selected) })

  return {
    get active() { return active },
    pick(ray: T.Raycaster) {
      const selected = target(ray)
      return selected ? () => void open(selected) : undefined
    },
    update() {
      if (!active || !over || performance.now() < next) return
      next = performance.now() + 125
      camera.updateMatrixWorld()
      ray.setFromCamera(cursor, camera)
      const aimed = target(ray)
      highlight(aimed || selected)
      hover = aimed
    },
  }
}
