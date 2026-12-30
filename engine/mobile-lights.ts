import * as T from 'three'
import { fixtureShadows } from './fixture-shadows.ts'

// Part of the street is built after play has begun. A lamp that comes with it would raise the light count, and
// Three.js would then build every shader again: on 2026-12-24 one street lamp cost 214 shaders, nine seconds
// into play. A lamp tells here when it is put into its group, so that the pool can take it in before it is drawn.
const newcomers = new Set<T.PointLight>()
T.PointLight.prototype.dispatchEvent = function (this: T.PointLight, event: { type: string }) {
  if (event.type === 'added') newcomers.add(this)
  T.EventDispatcher.prototype.dispatchEvent.call(this, event as never)
} as typeof T.PointLight.prototype.dispatchEvent

// Lamps of a place that is taken out of the scene again.
const gone = new Set<T.Object3D>()
export function forgetLamps(root: T.Object3D) {
  root.traverse(one => { if (one instanceof T.PointLight) { newcomers.delete(one); gone.add(one) } })
}

// A fixed light count avoids recompiling materials when crossing a doorway.
export function mobileLights(scene: T.Scene, limit = 9, shadow?: (lamp: T.PointLight) => void,
  fixturePower = 1) {
  const sources: { light: T.PointLight, score: number }[] = []
  scene.traverse(object => {
    if (object instanceof T.PointLight && object.visible) {
      sources.push({light: object, score:0})
      object.visible = false
    }
  })
  newcomers.clear()
  function takeIn() {
    for (const light of newcomers) {
      let root: T.Object3D = light
      while (root.parent) root = root.parent
      // Its group is not in the scene yet. Ask again next frame.
      if (root !== scene) continue
      newcomers.delete(light)
      if (light.userData.pool || !light.visible || sources.some(source => source.light === light)) continue
      sources.push({light, score:0})
      light.visible = false
    }
  }
  const pool = sources.slice(0,limit).map(() => {
    const lamp = new T.PointLight()
    lamp.userData.pool = true
    scene.add(lamp)
    return lamp
  })
  const select = shadow ? fixtureShadows(scene, pool, shadow) : undefined
  const position = new T.Vector3()
  const forward = new T.Vector3()
  const focus = new T.Vector3()
  return (camera:T.Camera) => {
    if (newcomers.size) takeIn()
    if (gone.size) {
      for (let i = sources.length - 1; i >= 0; i--) if (gone.has(sources[i].light)) sources.splice(i, 1)
      gone.clear()
    }
    camera.getWorldDirection(forward)
    focus.copy(forward).multiplyScalar(1.85).add(camera.position)
    for (const source of sources) {
      const l = source.light
      l.getWorldPosition(position)
      const d = Math.min(position.distanceTo(focus), position.distanceTo(camera.position)+.75)
      const fade = l.distance ? 1-T.MathUtils.smoothstep(d, l.distance*.65, l.distance+2) : 1
      const ahead = position.sub(camera.position).dot(forward)
      const depth = ahead > 2 && ahead < 20 && position.lengthSq()-ahead*ahead < 6
      source.score = (fade + (depth ? .72 : .01))*l.intensity/(1+d*d)
    }
    sources.sort((a,b) => b.score-a.score)
    select?.(sources, camera.position)
    for (const [i, lamp] of pool.entries()) {
      if (!sources[i]) { lamp.intensity = 0; continue }
      const {light,score} = sources[i]
      light.getWorldPosition(lamp.position)
      lamp.userData.sky = light.userData.sky
      lamp.userData.fill = light.userData.fill
      lamp.color.copy(light.color)
      const gain = light.userData.fixture || light.userData.roomFixture ? fixturePower : 1
      lamp.intensity = score > 0 ? light.intensity * gain : 0
      lamp.distance = light.distance
      lamp.decay = light.decay
    }
  }
}
