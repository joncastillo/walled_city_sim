import * as T from 'three'
import { fetchVoice, silence, speak, wake } from '../../engine/voice'
import type { Person } from '../../components/characters/people'
import type { Cue } from '../../components/characters/people/mouth'

export type Tongue = 'yue' | 'en'
export type Voice = { url: string, seconds: number, cues: Cue[] }
export type Line = { by: string, yue: string, en: string, voice: Record<Tongue, Voice> }
export type Scene = { with: string, name: string, lines: Line[], greeting?: Line[], room?: string, onComplete?: () => void }
export type Speaker = { person: Person, model: T.Object3D, attend?: (on: boolean) => void, portrait?: T.Vector3 }

// Nearby people offer a chat. Words, subtitles, voice and camera follow one line at a time.
export function dialogue(camera: T.PerspectiveCamera, player: string, cast: Record<string, Speaker>, scenes: Scene[], busy = () => false) {
  const main = document.querySelector('main')!
  const ask = document.createElement('button')
  ask.id = 'talk'
  ask.hidden = true
  const caption = document.createElement('div')
  caption.id = 'caption'
  caption.hidden = true
  caption.setAttribute('aria-live', 'polite')
  const spoken = document.createElement('strong'), meaning = document.createElement('span')
  caption.append(spoken, meaning)
  main.append(ask, caption)

  let near: Scene | null = null, scene: Scene | null = null
  const greeted = new Set<Scene>()
  let closeUp = false
  let pause = 0
  let index = 0, left = 0
  const from = new T.Vector3(), to = new T.Vector3(), side = new T.Vector3()
  const normalView = camera.fov
  const choice = document.querySelector<HTMLSelectElement>('#tongue')!
  choice.value = localStorage.getItem('tongue') ?? 'yue'
  choice.onchange = () => {
    localStorage.setItem('tongue', choice.value)
    choice.blur()
    if (scene) void line()
  }

  let turn = 0
  async function line() {
    const muted = choice.value === 'off', current = ++turn
    const tongue: Tongue = choice.value === 'en' ? 'en' : 'yue'
    const { by, yue, en, voice } = scene!.lines[index]
    const { url, seconds, cues } = voice[tongue]
    for (const { person } of Object.values(cast)) person.hush()
    silence()
    spoken.textContent = tongue === 'en' ? en : yue
    meaning.textContent = tongue === 'en' ? yue : en
    left = Infinity
    // Without sound the same timing still moves the lips and subtitles.
    const sound = muted ? null : await Promise.race([fetchVoice(url).catch(() => null), new Promise<null>(done => setTimeout(done, 4000, null))])
    if (!scene || current !== turn) return
    const quiet = performance.now()
    cast[by].person.say(cues, sound ? speak(sound) : () => (performance.now() - quiet) / 1000)
    left = seconds + .45
    const after = scene.lines[index + 1]
    if (after && !muted) void fetchVoice(after.voice[tongue].url).catch(() => {})
  }
  function next() {
    if (!scene) return
    if (++index < scene.lines.length) void line()
    else {
      const complete = scene.onComplete
      stop()
      complete?.()
    }
  }
  function stop() {
    if (!scene) return
    cast[scene.with].attend?.(false)
    for (const { person } of Object.values(cast)) person.hush()
    silence()
    turn++
    scene = null
    caption.hidden = true
    camera.fov = normalView
    camera.updateProjectionMatrix()
  }
  function begin(mode: "greeting" | "click" | "key") {
    if (scene && !closeUp && mode === "click") stop()
    if (!near || scene || busy()) return
    wake()
    closeUp = mode === "click"
    scene = mode === "greeting"
      ? { with: near.with, name: near.name, room: near.room, lines: near.greeting! }
      : { ...near }
    greeted.add(near)
    index = 0
    cast[scene.with].attend?.(true)
    ask.hidden = true
    caption.hidden = false
    void line()
  }
  ask.onclick = () => { ask.blur(); begin("click") }
  caption.onclick = next
  window.addEventListener('keydown', e => {
    if (e.repeat || e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
    if (e.code === 'KeyT') scene ? next() : begin("key")
    if (e.code === 'Escape') stop()
  })

  const headOf = (name: string, at: T.Vector3) => {
    cast[name].person.head.getWorldPosition(at).y += .1
    return at
  }
  return {
    stop,
    pick(ray: T.Raycaster) {
      if (!near || (scene && (closeUp || scene.onComplete)) || busy()) return
      const speakers = new Set([near.with, ...near.lines.map(l => l.by)])
      speakers.delete(player)
      for (const id of speakers) if (ray.intersectObject(cast[id].model).length) return () => begin("click")
    },
    // The other person while talking, for the player to face.
    facing(at: T.Vector3) {
      if (!scene) return null
      const by = scene.lines[index].by
      return headOf(by === player ? scene.with : by, at)
    },
    update(dt: number, walking: boolean, room: string) {
      if (scene && (scene.room ? scene.room !== room : walking)) stop()
      if (scene && (left -= dt) <= 0) next()
      if (scene) return
      if (busy()) { ask.hidden = true; return }
      headOf(player, from)
      const previous = near
      near = scenes.find(s => s.room ? s.room === room : headOf(s.with, to).distanceTo(from) < 1.9) ?? null
      pause = walking || near !== previous ? 0 : pause + dt
      if (near?.greeting?.length && !greeted.has(near) && (near.room || pause >= .35)) {
        begin("greeting")
        return
      }
      if (ask.hidden === !!near) ask.hidden = !near
      if (near && ask.textContent !== 'Talk to ' + near.name) ask.textContent = 'Talk to ' + near.name
    },
    // Frame whoever is speaking from just beside the listener.
    frame(walking: boolean) {
      if (!scene) return false
      if (!closeUp) return true
      if (walking) {
        camera.fov = normalView
        camera.updateProjectionMatrix()
        return true
      }
      const by = scene.lines[index].by
      const listener = by === player ? scene.with : player
      headOf(by, to)
      headOf(listener, from)
      side.subVectors(from, to).setY(0)
      const reach = T.MathUtils.clamp(side.length() * .78, .66, .95)
      // Step through the listener when they stand too close for a clear view.
      cast[by].model.visible = true
      cast[listener].model.visible = side.length() - reach > .48
      side.normalize()
      camera.position.copy(to).addScaledVector(side, reach)
      camera.position.x += side.z * .16
      camera.position.z -= side.x * .16
      camera.position.y = to.y + (from.y - to.y) * .25
      const portrait = cast[by].portrait
      if (portrait) camera.position.copy(to).add(portrait)
      camera.lookAt(to.x, to.y - .045, to.z)
      if (camera.fov !== 40) {
        camera.fov = 40
        camera.updateProjectionMatrix()
      }
      return true
    },
  }
}
