import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Short showers of sparks from a faulty fitting. Origin at the fault, front towards +Z.
export function sparks(count = 70, seed = 5, drop = 1.7) {
  const g = new T.Group(), r = random(seed)
  // Each spark is a slim spindle of hot metal stretched along its path, with a soft bloom at its head.
  const additive = { transparent: true, blending: T.AdditiveBlending, depthWrite: false }
  const streaks = new T.InstancedMesh(new T.OctahedronGeometry(1, 0), new T.MeshBasicMaterial(additive), count)
  streaks.instanceMatrix.setUsage(T.DynamicDrawUsage)
  streaks.frustumCulled = false
  const heads = new T.BufferAttribute(new Float32Array(count * 3), 3), warmth = new T.BufferAttribute(new Float32Array(count * 3), 3)
  heads.setUsage(T.DynamicDrawUsage)
  warmth.setUsage(T.DynamicDrawUsage)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', heads)
  geometry.setAttribute('color', warmth)
  function soft(inner: string, outer: string) {
    return canvasMap(64, 64, c => {
      const fade = c.createRadialGradient(32, 32, 1, 32, 32, 32)
      fade.addColorStop(0, inner)
      fade.addColorStop(1, outer)
      c.fillStyle = fade
      c.fillRect(0, 0, 64, 64)
    })
  }
  const blooms = new T.Points(geometry, new T.PointsMaterial({ map: soft('#ffffffff', '#ff7a1a00'), size: .016, vertexColors: true, ...additive }))
  blooms.frustumCulled = false
  // The arc itself: forked white-blue filaments that take a new shape every frame, round a small hot core.
  const forks = [0, 1, 2, 3].map(n => canvasMap(256, 256, c => {
    const q = random(seed * 17 + n)
    const core = c.createRadialGradient(128, 128, 2, 128, 128, 60)
    core.addColorStop(0, '#ffffffff')
    core.addColorStop(.18, '#cfe0ffb0')
    core.addColorStop(1, '#4a7bff00')
    c.fillStyle = core
    c.fillRect(0, 0, 256, 256)
    c.shadowColor = '#5c86ff'
    c.shadowBlur = 9
    c.lineCap = 'round'
    for (let i = 0; i < 7; i++) {
      let x = 128, y = 128, a = q() * 6.3
      for (let k = 0; k < 7; k++) {
        c.strokeStyle = k < 3 ? '#ffffff' : '#bcd2ff'
        c.lineWidth = Math.max(1, 5 - k * .7)
        c.beginPath()
        c.moveTo(x, y)
        a += (q() - .5) * 1.7
        c.lineTo(x += Math.cos(a) * (8 + q() * 12), y += Math.sin(a) * (8 + q() * 12))
        c.stroke()
      }
    }
  }))
  const arc = new T.Sprite(new T.SpriteMaterial({ map: forks[0], color: new T.Color(2.6, 3, 4.6), blending: T.AdditiveBlending, depthWrite: false }))
  arc.position.z = .025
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
  const smoke = [0, 1, 2, 3].map(() => new T.Sprite(new T.SpriteMaterial({ map: wisp, color: '#77716a', transparent: true, depthWrite: false })))
  const lamp = new T.PointLight('#b9d4ff', 0, 3.4, 1.6)
  lamp.position.z = .12
  g.add(streaks, blooms, arc, lamp, ...smoke)
  const thread = smoke.pop()!
  const at = new T.Object3D(), along = new T.Vector3(), tail = new T.Vector3(), up = new T.Vector3(0, 1, 0), tone = new T.Color()
  for (let i = 0; i < count; i++) streaks.setColorAt(i, tone.set(0))
  streaks.visible = blooms.visible = false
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
        const size = .07 + r() * .09
        arc.scale.set(size * (.8 + r() * .4), size * (.6 + r() * .4), 1)
        arc.material.map = forks[Math.floor(r() * forks.length)]
        arc.material.rotation = r() * 6.28
      }
      // The falling metal keeps a little warm light going after the arc has stopped.
      lamp.intensity = crackle ? 2.6 + r() * 3 : since < .9 ? .5 * (1 - since / .9) : 0
      lamp.color.set(crackle ? '#b9d4ff' : '#ffa050')
      // A thin thread of smoke never quite stops rising from the burnt ends.
      const drift = (time * .34) % 1
      thread.position.set(Math.sin(time * 1.7 + drift * 5) * .014 * drift, .03 + drift * .2, .035)
      thread.scale.set(.025 + drift * .05, .07 + drift * .1, 1)
      thread.material.opacity = .22 * Math.sin(drift * Math.PI)
      for (const [i, puff] of smoke.entries()) {
        const age = since - i * .16
        puff.visible = age > 0 && age < 2
        if (!puff.visible) continue
        puff.position.set(Math.sin(age * 3 + i) * .03, .04 + age * .2, .04)
        puff.scale.set(.05 + age * .08, .12 + age * .2, 1)
        puff.material.opacity = .6 * Math.min(1, age * 5) * (1 - age / 2)
      }
      streaks.visible = blooms.visible = since < 1.8
      if (!streaks.visible) return struck
      for (const [i, { v, life, born }] of bits.entries()) {
        const age = time - born, alive = age > 0 && age < life ? 1 - age / life : 0
        // The head, then where it was one camera exposure earlier.
        for (const [end, point] of [at.position, tail].entries()) {
          const t = Math.max(0, age - end * .022)
          const drag = (1 - Math.exp(-2.2 * t)) / 2.2
          point.set(v.x * drag, fall(v.y, t), v.z * drag)
        }
        const length = along.subVectors(at.position, tail).length()
        heads.setXYZ(i, at.position.x, alive ? at.position.y : -999, at.position.z)
        warmth.setXYZ(i, 2.4 * alive ** .5, 1.1 * alive ** 1.4, .5 * alive ** 3)
        at.position.add(tail).multiplyScalar(.5)
        at.quaternion.setFromUnitVectors(up, length > 1e-5 ? along.divideScalar(length) : up)
        const thick = alive ? .0011 + .0009 * alive : 0
        at.scale.set(thick, Math.max(length / 2, thick), thick)
        at.updateMatrix()
        streaks.setMatrixAt(i, at.matrix)
        streaks.setColorAt(i, tone.setRGB(7 * alive ** .5, 5 * alive ** 1.4, 3.4 * alive ** 3))
      }
      streaks.instanceMatrix.needsUpdate = heads.needsUpdate = warmth.needsUpdate = true
      streaks.instanceColor!.needsUpdate = true
      return struck
    },
  }
}
