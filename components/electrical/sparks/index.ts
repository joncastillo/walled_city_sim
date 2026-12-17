import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Short showers of sparks from a faulty fitting. Origin at the fault, front towards +Z.
export function sparks(count = 70, seed = 5, drop = 1.7) {
  const g = new T.Group(), r = random(seed)
  const positions = new T.BufferAttribute(new Float32Array(count * 6), 3), colors = new T.BufferAttribute(new Float32Array(count * 6), 3)
  positions.setUsage(T.DynamicDrawUsage)
  colors.setUsage(T.DynamicDrawUsage)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', positions)
  geometry.setAttribute('color', colors)
  const lines = new T.LineSegments(geometry, new T.LineBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false }))
  lines.frustumCulled = false
  function soft(inner: string, outer: string) {
    return canvasMap(64, 64, c => {
      const fade = c.createRadialGradient(32, 32, 1, 32, 32, 32)
      fade.addColorStop(0, inner)
      fade.addColorStop(1, outer)
      c.fillStyle = fade
      c.fillRect(0, 0, 64, 64)
    })
  }
  // The arc itself: a small blinding core that jumps about, and smoke that drifts off it.
  const arc = new T.Sprite(new T.SpriteMaterial({ map: soft('#ffffffff', '#4a7bff00'), color: new T.Color(3, 3.6, 5), blending: T.AdditiveBlending, depthWrite: false }))
  arc.position.z = .02
  // Smoke is dim and ragged, so it never reads as a light.
  const wisp = canvasMap(64, 128, c => {
    const jitter = random(seed + 31)
    for (let i = 0; i < 46; i++) {
      const up = i / 46, x = 32 + Math.sin(up * 9) * 13 * up + (jitter() - .5) * 14, y = 118 - up * 104
      const size = 3 + up * 9 + jitter() * 4
      const fade = c.createRadialGradient(x, y, 0, x, y, size)
      fade.addColorStop(0, 'rgba(255,255,255,' + (.2 - up * .12) + ')')
      fade.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = fade
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
  })
  const smoke = [0, 1, 2].map(() => new T.Sprite(new T.SpriteMaterial({ map: wisp, color: '#2e2b27', transparent: true, depthWrite: false })))
  const lamp = new T.PointLight('#b9d4ff', 0, 2.8, 1.7)
  lamp.position.z = .12
  g.add(lines, arc, lamp, ...smoke)
  const bits = Array.from({ length: count }, () => ({ v: new T.Vector3(), life: 0, born: 0 }))
  let next = .8, burst = -9
  function throwBits(time: number) {
    burst = time
    for (const bit of bits) {
      // Mostly slow droplets that fall, with a few fast ones that fly clear.
      const force = .15 + r() ** 3 * 1.6
      bit.v.set((r() - .5) * 2 * force, (r() - .35) * 1.5 * force, (.15 + r()) * force)
      bit.life = .15 + r() ** 2 * 1.1
      bit.born = time + r() ** 2 * .45
    }
  }
  // Height after t seconds, losing most of its speed on each bounce off the floor.
  function fall(speed: number, t: number) {
    let y = 0, v = speed, floor = -drop
    for (let hop = 0; hop < 3; hop++) {
      const hit = (v + Math.sqrt(v * v + 19.6 * (y - floor))) / 9.8
      if (t <= hit) return y + v * t - 4.9 * t * t
      t -= hit
      v = (9.8 * hit - v) * .3
      y = floor
    }
    return floor
  }
  return {
    model: g,
    // True on the frame a new burst starts, for its sound.
    update(time: number) {
      const struck = time > next
      if (struck) {
        throwBits(time)
        // Usually a lone crackle, now and then a quick second one.
        next = time + (r() < .3 ? .4 : 2.4 + r() * 4.5)
      }
      const since = time - burst
      const crackle = since < .42 && Math.sin(since * 137) + Math.sin(since * 61) > -.2
      arc.visible = crackle
      if (crackle) {
        const size = .035 + r() * .07
        arc.scale.set(size * (.6 + r()), size * (.4 + r() * .6), 1)
        arc.material.rotation = r() * 3.14
      }
      lamp.intensity = crackle ? 1.4 + r() * 1.8 : 0
      for (const [i, puff] of smoke.entries()) {
        const age = since - i * .16
        puff.visible = age > 0 && age < 2
        if (!puff.visible) continue
        puff.position.set(Math.sin(age * 3 + i) * .03, .04 + age * .2, .04)
        puff.scale.set(.05 + age * .08, .12 + age * .2, 1)
        puff.material.opacity = .55 * Math.min(1, age * 5) * (1 - age / 2)
      }
      lines.visible = since < 1.8
      if (!lines.visible) return struck
      for (const [i, { v, life, born }] of bits.entries()) {
        const age = time - born, alive = age > 0 && age < life ? 1 - age / life : 0
        for (const end of [0, 1]) {
          // The trail is the path covered in one camera exposure.
          const t = Math.max(0, age - end * .022)
          const drag = (1 - Math.exp(-2.2 * t)) / 2.2
          positions.setXYZ(i * 2 + end, v.x * drag, fall(v.y, t), v.z * drag)
          const dim = end ? .35 : 1
          colors.setXYZ(i * 2 + end, 7 * alive ** .5 * dim, 5 * alive ** 1.4 * dim, 3.4 * alive ** 3 * dim)
        }
      }
      positions.needsUpdate = colors.needsUpdate = true
      return struck
    },
  }
}
