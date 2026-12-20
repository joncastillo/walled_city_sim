import * as T from 'three'

// A fixed light count avoids recompiling materials when crossing a doorway.
export function mobileLights(scene: T.Scene, limit = 9) {
  const sources: { light: T.PointLight, score: number }[] = []
  scene.traverse(object => {
    if (object instanceof T.PointLight && object.visible) {
      sources.push({light: object, score:0})
      object.visible = false
    }
  })
  const pool = sources.slice(0,limit).map(() => {
    const lamp = new T.PointLight()
    lamp.userData.pool = true
    scene.add(lamp)
    return lamp
  })
  const position = new T.Vector3()
  const forward = new T.Vector3()
  const focus = new T.Vector3()
  return (camera:T.Camera) => {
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
    for (const [i, lamp] of pool.entries()) {
      const {light,score} = sources[i]
      light.getWorldPosition(lamp.position)
      lamp.color.copy(light.color)
      lamp.intensity = score > 0 ? light.intensity : 0
      lamp.distance = light.distance
      lamp.decay = light.decay
    }
  }
}
