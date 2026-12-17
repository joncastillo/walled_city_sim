import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Short showers of sparks from a faulty fitting. Origin at the fault, front towards +Z.
export function sparks(count = 110, seed = 5) {
  const g = new T.Group(), r = random(seed)
  const positions = new T.BufferAttribute(new Float32Array(count * 6), 3), colors = new T.BufferAttribute(new Float32Array(count * 6), 3)
  positions.setUsage(T.DynamicDrawUsage)
  colors.setUsage(T.DynamicDrawUsage)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', positions)
  geometry.setAttribute('color', colors)
  const lines = new T.LineSegments(geometry, new T.LineBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false }))
  lines.frustumCulled = false
  // Hairline trails vanish at a distance, so each bit also carries a glowing head.
  const dot = canvasMap(32, 32, c => {
    const soft = c.createRadialGradient(16, 16, 1, 16, 16, 16)
    soft.addColorStop(0, '#ffffff')
    soft.addColorStop(.35, '#ffffffb0')
    soft.addColorStop(1, '#ffffff00')
    c.fillStyle = soft
    c.fillRect(0, 0, 32, 32)
  })
  const heads = new T.Points(geometry, new T.PointsMaterial({ map: dot, size: .024, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false }))
  heads.frustumCulled = false
  const lamp = new T.PointLight('#a9cfff', 0, 2.8, 1.7)
  lamp.position.z = .12
  g.add(lines, heads, lamp)
  const bits = Array.from({ length: count }, () => ({ v: new T.Vector3(), life: 0, born: 0 }))
  let next = .8, burst = -9
  function throwBits(time: number) {
    burst = time
    for (const bit of bits) {
      const force = .25 + r() ** 2
      bit.v.set((r() - .5) * 1.9 * force, (r() * 1.9 - .45) * force, (.2 + r() * .9) * force)
      bit.life = .22 + r() * .6
      bit.born = time + r() * .34
    }
  }
  return {
    model: g,
    update(time: number) {
      if (time > next) {
        throwBits(time)
        // Usually a lone crackle, now and then a quick second one.
        next = time + (r() < .3 ? .4 : 2.4 + r() * 4.5)
      }
      const since = time - burst
      lines.visible = heads.visible = since < .95
      lamp.intensity = since < .3 ? 2.2 * (1 - since / .3) * (.55 + .45 * Math.sin(since * 90)) : 0
      if (!lines.visible) return
      for (const [i, { v, life, born }] of bits.entries()) {
        const age = time - born, alive = age > 0 && age < life ? 1 - age / life : 0
        for (const end of [0, 1]) {
          const t = Math.max(0, age - end * .035)
          positions.setXYZ(i * 2 + end, v.x * t, v.y * t - 4.9 * t * t, v.z * t)
          colors.setXYZ(i * 2 + end, 6 * alive, 4.4 * alive ** 1.5, 2.6 * alive ** 3)
        }
      }
      positions.needsUpdate = colors.needsUpdate = true
    },
  }
}
