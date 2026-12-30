// Whoever Mei walks up to has something to say. They turn to her, the two of them talk line by line, and it is
// ready again once she has walked away and come back. Lines are in chats.json, keyed by "place|cast name".
import * as T from 'three'
import chats from './chats.json'
import { language, subtitles, choice, type Tongue } from './language'
import { people } from '../../../engine/entities'
import { fetchVoice, speak, voiceTurn } from '../../../engine/voice'
import { mouthAt, spoken, type Cue } from '../../components/characters/people/mouth'

type Line = { who: string, expression: string, en: string, yue: string, tl: string, hi: string }
type Talk = { id: string, lines: Line[] }
const talks = chats as Record<string, Talk[]>
const speech = ['aa', 'e', 'i', 'o', 'u', 'pp', 'ff', 'dd', 'kk', 'ch', 'ss', 'nn']
const names: Record<string, string> = { 'shop-noodle-maker': 'Noodle maker', 'home-mum': 'Mum', 'shop-barber': 'Barber', 'shop-customer': 'Customer' }

let busy = false
export const chatting = () => busy

// Where a figure is: the nearest tag or name on it or above it.
function placeOf(node: T.Object3D) {
  for (let o: T.Object3D | null = node; o; o = o.parent) {
    const found = o.userData.doc ?? (o !== node ? o.name : '')
    if (found) return found as string
  }
  return ''
}

// One figure's lips, brows and head. Values are put back when the talk ends.
function performer(node: T.Object3D) {
  const faces: T.Mesh[] = []
  node.traverse(o => { if ((o as T.Mesh).morphTargetDictionary) faces.push(o as T.Mesh) })
  const bones = ['neck', 'head'].map(name => node.getObjectByName(name)).filter(Boolean) as T.Object3D[]
  const base = bones.map(b => b.quaternion.clone()), written = bones.map(b => b.quaternion.clone())
  const before = faces.map(f => [...f.morphTargetInfluences!])
  const euler = new T.Euler(0, 0, 0, 'YXZ'), at = new T.Vector3(), from = new T.Vector3()
  let weight = 0
  return {
    head: (out: T.Vector3) => (bones.at(-1) ?? node).getWorldPosition(out),
    // toward: the other person's head in the world, or null to turn back.
    update(dt: number, toward: T.Vector3 | null, mouth: Record<string, number> | null) {
      weight = T.MathUtils.damp(weight, toward ? 1 : 0, 4, dt)
      for (const [i, bone] of bones.entries()) {
        // Their own movement rewrites a bone each frame; a still figure keeps what was written here.
        if (!bone.quaternion.equals(written[i])) base[i].copy(bone.quaternion)
        bone.quaternion.copy(base[i])
      }
      if (toward && bones.length) {
        node.worldToLocal(at.copy(toward))
        node.worldToLocal(bones.at(-1)!.getWorldPosition(from))
        at.sub(from)
        // Figures face -z. No head turns further than the shoulders allow.
        const yaw = T.MathUtils.clamp(Math.atan2(-at.x, -at.z), -1.1, 1.1)
        for (const [i, bone] of bones.entries()) {
          euler.setFromQuaternion(base[i])
          euler.y += (yaw / bones.length - euler.y) * weight
          bone.quaternion.setFromEuler(euler)
        }
      }
      bones.forEach((bone, i) => written[i].copy(bone.quaternion))
      if (!mouth) return
      for (const face of faces) {
        const keys = face.morphTargetDictionary!, values = face.morphTargetInfluences!
        for (const key of speech) if (key in keys) values[keys[key]] = mouth[key] ?? 0
        for (const [key, value] of [['smile', .25], ['brows', .15 + .25 * (mouth.aa ?? 0)], ['cheeks', .15]] as const)
          if (key in keys) values[keys[key]] = Math.max(values[keys[key]], value)
      }
    },
    close() {
      faces.forEach((face, i) => face.morphTargetInfluences!.splice(0, before[i].length, ...before[i]))
    },
    get settled() { return weight < .02 },
  }
}

export function chat(scene: T.Scene, mei: T.Object3D, intersections: (ray: T.Raycaster) => T.Intersection[], begin: () => void) {
  const box = document.createElement('div')
  box.id = 'chat'
  box.hidden = true
  box.setAttribute('aria-live', 'polite')
  document.querySelector('main')!.append(box)
  const voice = voiceTurn()
  const hers = performer(mei)
  // Who has spoken and not yet been walked away from, and how often each has spoken.
  const done = new Set<T.Object3D>(), times = new Map<T.Object3D, number>()
  let current: { node: T.Object3D, theirs: ReturnType<typeof performer>, talk: Talk, line: number } | undefined
  let clock = () => 0, cues: Cue[] = [], seconds = 0, quiet = 2, look = 0, ticket = 0
  const releasing: ReturnType<typeof performer>[] = []
  const eye = new T.Vector3(), other = new T.Vector3(), ray = new T.Raycaster()

  function shown(node: T.Object3D | null) {
    for (; node; node = node.parent) {
      if (!node.visible) return false
      if (node === scene) return true
    }
    return false
  }
  const inside = (o: T.Object3D | null, node: T.Object3D) => { for (; o; o = o.parent) if (o === node) return true; return false }
  // No talking through walls or floors.
  function clear(node: T.Object3D) {
    ray.ray.origin.copy(eye)
    ray.ray.direction.subVectors(other, eye).normalize()
    ray.far = eye.distanceTo(other) - .22
    return !intersections(ray).some(hit => {
      if (inside(hit.object, node) || inside(hit.object, mei) || !shown(hit.object)) return false
      const m = (hit.object as T.Mesh).material
      const material = Array.isArray(m) ? m[hit.face?.materialIndex ?? 0] : m
      return material.visible && !material.transparent
    })
  }

  function say() {
    const { talk, line } = current!, spokenLine = talk.lines[line]
    const words = spokenLine[language() as 'en'] ?? spokenLine.en
    const name = spokenLine.who === 'mei' ? 'Mei' : names[placeOf(current!.node)] ?? 'Neighbour'
    box.textContent = name + ': ' + subtitles({ ...spokenLine, de: spokenLine.en, fr: spokenLine.en, es: spokenLine.en })
    box.hidden = false
    const made = spoken(words)
    let started = performance.now()
    clock = () => (performance.now() - started) / 1000
    cues = made.cues
    seconds = made.seconds + .7
    const turn = ++ticket
    if (choice.value === 'off') return
    const url = (code: string) => import.meta.env.BASE_URL + 'narration/chat-' + talk.id + '-' + line + '-' + code + '.mp3'
    // Hold the lips until the recording is ready, then stretch them over its length.
    seconds = Infinity
    cues = []
    void fetchVoice(url(language())).catch(() => fetchVoice(url('en'))).then(sound => {
      if (turn !== ticket) return
      const stretch = sound.duration / made.seconds
      cues = made.cues.map(([t, shape, strength]) => [t * stretch, shape, strength])
      seconds = sound.duration + .45
      clock = speak(sound)
    }).catch(() => {
      if (turn !== ticket) return
      cues = made.cues
      seconds = made.seconds + .7
      started = performance.now()
    })
  }
  function stop() {
    if (!current) return
    ticket++
    voice.release()
    box.hidden = true
    current.theirs.close()
    hers.close()
    releasing.push(current.theirs)
    current = undefined
    busy = false
    quiet = 1.5
  }

  function seek() {
    let best: T.Object3D | undefined, nearest = 1.8
    for (const node of people) {
      if (node === mei) continue
      node.getWorldPosition(other)
      const flat = Math.hypot(other.x - mei.position.x, other.z - mei.position.z)
      if (done.has(node)) { if (flat > 3.2) done.delete(node); continue }
      if (flat > nearest || Math.abs(other.y - mei.position.y) > .9 || !shown(node) || !talks[placeOf(node) + '|' + node.userData.entity.name]) continue
      ;(node.getObjectByName('head') ?? node).getWorldPosition(other)
      if (!clear(node)) continue
      best = node
      nearest = flat
    }
    if (!best || !voice.take()) return
    const list = talks[placeOf(best) + '|' + best.userData.entity.name]
    const count = times.get(best) ?? 0
    times.set(best, count + 1)
    // Neighbours of one kind start on different talks, told apart by where they stand.
    best.getWorldPosition(other)
    const first = Math.abs(Math.round(other.x * 3 + other.z * 5))
    current = { node: best, theirs: performer(best), talk: list[(first + count) % list.length], line: 0 }
    done.add(best)
    busy = true
    begin()
    say()
  }

  return {
    stop,
    nearbyDialogue(tongue: Tongue) {
      const found = new Map<string, { id: string, speaker: string, text: string }>()
      for (const node of people) {
        if (node === mei || !shown(node)) continue
        node.getWorldPosition(other)
        if (Math.abs(other.y - mei.position.y) > .9 || Math.hypot(other.x - mei.position.x, other.z - mei.position.z) > 4) continue
        const place = placeOf(node), list = talks[place + '|' + node.userData.entity.name] ?? []
        for (const talk of list) for (const [i, line] of talk.lines.entries()) {
          const text = (line as Partial<Record<Tongue, string>>)[tongue]
          if (!text?.trim()) continue
          const id = talk.id + '-' + i
          found.set(id, { id, speaker: line.who === 'mei' ? 'Mei' : names[place] ?? 'Neighbour', text })
        }
      }
      return [...found.values()]
    },
    update(dt: number) {
      eye.copy(mei.position).y += 1.15
      // Uncle Keung's own talk in the power cut has the floor.
      const taken = document.querySelector<HTMLElement>('#talk')?.hidden === false
      if (!current) {
        for (let i = releasing.length - 1; i >= 0; i--) {
          releasing[i].update(dt, null, null)
          if (releasing[i].settled) releasing.splice(i, 1)
        }
        hers.update(dt, null, null)
        if (!taken && (quiet -= dt) <= 0 && (look -= dt) <= 0) { look = .3; seek() }
        return
      }
      const { node, theirs } = current
      node.getWorldPosition(other)
      if (taken || Math.hypot(other.x - mei.position.x, other.z - mei.position.z) > 3.4 || !shown(node)) return stop()
      const shapes: Record<string, number> = {}
      if (cues.length) mouthAt(cues, clock(), shapes)
      const hersTurn = current.talk.lines[current.line].who === 'mei'
      const head = theirs.head(new T.Vector3())
      theirs.update(dt, eye, hersTurn ? {} : shapes)
      hers.update(dt, head, hersTurn ? shapes : {})
      if (clock() < seconds) return
      if (++current.line < current.talk.lines.length) say()
      else stop()
    },
  }
}
