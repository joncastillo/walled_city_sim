import * as T from 'three'
import { random } from '../../../../../engine/objects'

// Seconds since the trigger started moving. Skip the approach, the chat and the turn away.
const period = 2 * Math.PI / 6.5
function stroke(t: number) {
  const cycle = Math.floor(t / period)
  return (cycle >= 1 && cycle <= 3) || cycle === 7 || cycle === 8 ? t - cycle * period : -1
}

export function squeeze(t: number) {
  const age = stroke(t)
  return age < 0 ? 0 : Math.max(0, Math.sin(age * 6.5)) ** 3
}

// A soft edge and a small highlight on the upper shoulder of a drop.
function droplet() {
  const pixels = new Uint8Array(16 * 16 * 4)
  for (let i = 0; i < 256; i++) {
    const x = (i % 16 - 7.5) / 8, y = (Math.floor(i / 16) - 7.5) / 8
    const body = Math.max(0, 1 - x * x - y * y)
    const glint = Math.exp(-14 * ((x + .2) ** 2 + (y - .25) ** 2))
    pixels.set([255, 255, 255, 255 * body * (.48 + .52 * glint)], i * 4)
  }
  const map = new T.DataTexture(pixels, 16, 16)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

export function rollerMist() {
  const rand = random(631)
  const drops = Array.from({ length: 540 }, () => {
    const angle = rand() * Math.PI * 2, spread = .39 * Math.sqrt(rand())
    const weight = rand()
    return {
      start: .09 + .11 * (rand() + rand()),
      life: .082 + .055 * rand(),
      reach: .125 + .068 * weight + .018 * rand(),
      rise: spread * Math.cos(angle), side: spread * Math.sin(angle),
      opacity: .26 + .65 * weight ** 2,
    }
  })
  const geometry = new T.BufferGeometry()
  geometry.userData.live = true
  const positions = new T.BufferAttribute(new Float32Array(drops.length * 3), 3).setUsage(T.DynamicDrawUsage)
  const colours = new T.BufferAttribute(new Float32Array(drops.length * 4), 4).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position', positions)
  geometry.setAttribute('color', colours)
  geometry.boundingSphere = new T.Sphere(new T.Vector3(.11, 0, 0), .17)
  const puff = new T.Points(geometry, new T.PointsMaterial({
    map: droplet(), size: .004, vertexColors: true, transparent: true, depthWrite: false,
  }))
  puff.name = 'roller-mist'
  // sprayBottle's outlet is at z .0715, y .222 before the hand rotates and lowers it.
  puff.position.set(.072, .222 - .115, 0)
  puff.visible = false
  const at = new T.Vector3()
  // Evaluate directly from the beat so a backwards seek gives the same spray.
  function seek(t: number, centre: () => T.Vector3, radius: number) {
    const age = stroke(t)
    puff.visible = false
    if (age < .09 || age > .45) return
    const head = puff.worldToLocal(centre())
    // Rotate the spread for each squeeze, keeping gravity down.
    const turn = Math.floor(t / period) * 2.4
    const c = Math.cos(turn), s = Math.sin(turn)
    let count = 0
    for (const d of drops) {
      const u = (age - d.start) / d.life
      if (u <= 0 || u >= 1) continue
      const x = d.reach * u * (1.65 - .65 * u)
      at.set(x, x * (c * d.rise - s * d.side) - .026 * u * u, x * (s * d.rise + c * d.side))
      // Fade into the outer hair before a point can cross the head.
      const clear = T.MathUtils.smoothstep(at.distanceTo(head) - radius, .002, .018)
      if (!clear) continue
      const fade = clear * d.opacity * (1 - T.MathUtils.smoothstep(u, .48, 1))
      positions.setXYZ(count, at.x, at.y, at.z)
      colours.setXYZW(count++, .86, .92, .94, fade)
    }
    geometry.setDrawRange(0, count)
    puff.visible = count > 0
    positions.needsUpdate = colours.needsUpdate = true
  }
  return { puff, seek }
}
