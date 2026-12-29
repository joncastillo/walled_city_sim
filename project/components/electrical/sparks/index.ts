import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

const step = 1 / 120, steps = 156 // Longest life, 1.25 s, and one exposure past it.

// Where one drop of metal goes, sampled every step: it falls, loses speed to the air, bounces off the floor and
// off the top or side of anything solid, and comes to rest there.
function trace(path: Float32Array, from: number, v: T.Vector3, drop: number, solids: T.Box3[]) {
  const p = new T.Vector3(), next = new T.Vector3()
  for (let k = 0; k < steps; k++) {
    p.toArray(path, from + k * 3)
    v.y -= 9.8 * step
    v.x *= 1 - 2.2 * step
    v.z *= 1 - 2.2 * step
    next.copy(p).addScaledVector(v, step)
    if (next.y < -drop) land(-drop)
    for (const box of solids) {
      if (!box.containsPoint(next)) continue
      if (p.y >= box.max.y) land(box.max.y)
      else if (p.y <= box.min.y) { next.y = box.min.y; v.y *= -.3 }
      else if (p.x <= box.min.x || p.x >= box.max.x) { next.x = p.x; v.x *= -.3 }
      else if (p.z <= box.min.z || p.z >= box.max.z) { next.z = p.z; v.z *= -.3 }
    }
    p.copy(next)
  }
  function land(y: number) {
    next.y = y
    v.y = v.y < -.5 ? -v.y * .3 : 0
    const grip = v.y ? .7 : .9
    v.x *= grip
    v.z *= grip
  }
}

// Short showers of sparks from a faulty fitting. Origin at the fault, front towards +Z. The floor is `drop` below,
// and `solids` are the things round it, in the same frame, that the hot metal must not pass through.
// The optional gap runs from the emitting tip to the other contact, in metres.
export function sparks(count = 70, seed = 5, drop = 1.7, solids: T.Box3[] = [], gap = new T.Vector3(.025, -.02, 0)) {
  const g = new T.Group(), r = random(seed)
  // Each spark is a slim spindle of hot metal stretched along its path, with a soft bloom at its head.
  const additive = { transparent: true, blending: T.AdditiveBlending, depthWrite: false }
  // Local +Y is the leading end. Let the trail fade to red over the exposure.
  const trail = new T.CylinderGeometry(1, .14, 2, 6, 3)
  const vertices = trail.attributes.position
  const heat = new T.BufferAttribute(new Float32Array(vertices.count * 3), 3)
  for (let i = 0; i < vertices.count; i++) {
    const t = (vertices.getY(i) + 1) / 2
    heat.setXYZ(i, t, t * t, t ** 3)
  }
  trail.setAttribute('color', heat)
  const streaks = new T.InstancedMesh(trail, new T.MeshBasicMaterial({ ...additive, vertexColors: true }), count)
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
  const blooms = new T.Points(geometry, new T.PointsMaterial({
    map: soft('#ffffffff', '#ff7a1a00'), size: .016, vertexColors: true, ...additive,
  }))
  blooms.frustumCulled = false
  // Pin both ends to the copper. Only the hot gas between them bows out and wanders.
  const jitter = random(seed * 17)
  const filaments = Array.from({ length: 12 }, () => {
    const bend = (jitter() - .5) * .012
    const points = Array.from({ length: 11 }, (_, i) => {
      const t = i / 10, bow = 4 * t * (1 - t)
      const point = gap.clone().multiplyScalar(t)
      point.x += bow * (bend + (jitter() - .5) * .004)
      point.y += bow * (.002 + (jitter() - .5) * .003)
      point.z += bow * (.003 + jitter() * .005)
      return point
    })
    return new T.TubeGeometry(new T.CatmullRomCurve3(points), 24, .00072, 6)
  })
  const core = new T.Mesh(filaments[0], new T.MeshBasicMaterial({ color: new T.Color(3, 4, 6), ...additive }))
  const halo = new T.Sprite(new T.SpriteMaterial({ map: soft('#ebf6ffed', '#305aff00'), ...additive }))
  halo.position.copy(gap).multiplyScalar(.5)
  halo.position.z += .005
  const arc = new T.Group()
  arc.add(core, halo)
  arc.visible = false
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
  lamp.position.copy(halo.position)
  lamp.position.z += .065
  g.add(streaks, blooms, arc, lamp, ...smoke)
  const thread = smoke.pop()!
  const at = new T.Object3D(), along = new T.Vector3(), tail = new T.Vector3(), up = new T.Vector3(0, 1, 0), tone = new T.Color()
  for (let i = 0; i < count; i++) streaks.setColorAt(i, tone.set(0))
  streaks.visible = blooms.visible = false
  const bits = Array.from({ length: count }, () => ({ life: 0, born: 0 }))
  const paths = new Float32Array(count * steps * 3), v = new T.Vector3(), from = new T.Vector3()
  let next = .8, burst = -9
  function throwBits(time: number) {
    burst = time
    for (const [i, bit] of bits.entries()) {
      // Mostly slow droplets that fall, with a few fast ones that fly clear.
      const force = .15 + r() ** 3 * 1.6
      v.set((r() - .5) * 2 * force, (r() - .35) * 1.5 * force, (.15 + r()) * force)
      bit.life = .15 + r() ** 2 * 1.1
      bit.born = time + r() ** 2 * .45
      trace(paths, i * steps * 3, v, drop, solids)
    }
  }
  // Where spark i was, t seconds after it left the fault.
  function sample(i: number, t: number, out: T.Vector3) {
    const k = Math.min(t / step, steps - 1.001), low = Math.floor(k), at = (i * steps + low) * 3
    return out.fromArray(paths, at).lerp(from.fromArray(paths, at + 3), k - low)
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
        core.geometry = filaments[Math.floor(r() * filaments.length)]
        halo.scale.setScalar(.055 + r() * .046)
      }
      // The falling metal keeps a little warm light going after the arc has stopped.
      lamp.intensity = crackle ? 1.1 + r() * 1.7 : .18 * Math.max(0, 1 - since / .85) ** 2
      lamp.color.set(crackle ? '#b9d4ff' : '#ffa050')
      // A thin thread of smoke never quite stops rising from the burnt ends.
      const drift = (time * .34) % 1
      thread.position.set(Math.sin(time * 1.7 + drift * 5) * .014 * drift, .03 + drift * .2, .055)
      thread.scale.set(.025 + drift * .05, .07 + drift * .1, 1)
      thread.material.opacity = .22 * Math.sin(drift * Math.PI)
      for (const [i, puff] of smoke.entries()) {
        const age = since - i * .16
        puff.visible = age > 0 && age < 2
        if (!puff.visible) continue
        puff.position.set(Math.sin(age * 3 + i) * .03, .04 + age * .2, .06)
        puff.scale.set(.05 + age * .08, .12 + age * .2, 1)
        puff.material.opacity = .6 * Math.min(1, age * 5) * (1 - age / 2)
      }
      streaks.visible = blooms.visible = since < 1.8
      if (!streaks.visible) return struck
      for (const [i, { life, born }] of bits.entries()) {
        const age = time - born, alive = age > 0 && age < life ? 1 - age / life : 0
        // The head, then where it was one camera exposure earlier.
        for (const [end, point] of [at.position, tail].entries()) {
          sample(i, Math.max(0, age - end * .022), point)
        }
        const length = along.subVectors(at.position, tail).length()
        heads.setXYZ(i, at.position.x, alive ? at.position.y : -999, at.position.z)
        warmth.setXYZ(i, 2.4 * alive ** .5, 1.1 * alive ** 1.4, .5 * alive ** 3)
        at.position.add(tail).multiplyScalar(.5)
        at.quaternion.setFromUnitVectors(up, length > 1e-5 ? along.divideScalar(length) : up)
        const thick = alive ? .00055 + .0008 * alive : 0
        at.scale.set(thick, Math.max(length / 2, thick), thick)
        at.updateMatrix()
        streaks.setMatrixAt(i, at.matrix)
        streaks.setColorAt(i, tone.setRGB(4 * alive ** .5, 1.6 * alive ** 1.6, .65 * alive ** 4))
      }
      streaks.instanceMatrix.needsUpdate = heads.needsUpdate = warmth.needsUpdate = true
      streaks.instanceColor!.needsUpdate = true
      return struck
    },
  }
}
