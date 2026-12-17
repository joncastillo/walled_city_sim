import * as T from 'three'
import { silence, voice } from '../../engine/voice'
import type { Person } from '../../components/characters/people'

export type Line = { by: string, words: string, meaning: string }
export type Scene = { with: string, name: string, lines: Line[] }
export type Speaker = { person: Person, model: T.Object3D, pitch: number, attend?: (on: boolean) => void }

// Nearby people offer a chat. Words, subtitles, voice and camera follow one line at a time.
export function dialogue(camera: T.PerspectiveCamera, player: string, cast: Record<string, Speaker>, scenes: Scene[]) {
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
  let index = 0, left = 0
  const from = new T.Vector3(), to = new T.Vector3(), side = new T.Vector3()
  const normalView = camera.fov
  window.speechSynthesis?.getVoices()

  function line() {
    const { by, words, meaning: english } = scene!.lines[index]
    for (const [name, speaker] of Object.entries(cast)) if (name !== by) speaker.person.hush()
    cast[by].person.say(words)
    spoken.textContent = words
    meaning.textContent = english
    const current = index
    left = voice(words, 'zh-HK', cast[by].pitch, () => { if (scene && index === current) left = Math.min(left, .35) })
  }
  function next() {
    if (!scene) return
    if (++index < scene.lines.length) line()
    else stop()
  }
  function stop() {
    if (!scene) return
    cast[scene.with].attend?.(false)
    for (const { person } of Object.values(cast)) person.hush()
    silence()
    scene = null
    caption.hidden = true
    camera.fov = normalView
    camera.updateProjectionMatrix()
  }
  function begin() {
    if (!near || scene) return
    scene = near
    index = 0
    cast[scene.with].attend?.(true)
    ask.hidden = true
    caption.hidden = false
    line()
  }
  ask.onclick = () => { ask.blur(); begin() }
  caption.onclick = next
  window.addEventListener('keydown', e => {
    if (e.repeat || e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
    if (e.code === 'KeyT') scene ? next() : begin()
    if (e.code === 'Escape') stop()
  })

  const headOf = (name: string, at: T.Vector3) => {
    cast[name].person.head.getWorldPosition(at).y += .1
    return at
  }
  return {
    stop,
    // The other person while talking, for the player to face.
    facing(at: T.Vector3) { return scene ? headOf(scene.with, at) : null },
    update(dt: number) {
      if (scene && (left -= dt) <= 0) next()
      if (scene) return
      headOf(player, from)
      near = scenes.find(s => headOf(s.with, to).distanceTo(from) < 1.9) ?? null
      if (ask.hidden === !!near) ask.hidden = !near
      if (near && ask.textContent !== 'Talk to ' + near.name) ask.textContent = 'Talk to ' + near.name
    },
    // Frame whoever is speaking from just beside the listener.
    frame() {
      if (!scene) return false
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
      camera.lookAt(to.x, to.y - .045, to.z)
      if (camera.fov !== 40) {
        camera.fov = 40
        camera.updateProjectionMatrix()
      }
      return true
    },
  }
}
