import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// The plan only locates the gaps. Keep the inferred runoff on the raised paving
// in build.ts (top .09 m, back edge z 1.2), clear of the lower alley floor.
const paving = .09

function runoff(seed: number) {
  const r = random(seed)
  const map = canvasMap(384, 256, c => {
    // From the left elbow towards the grate. Break up the drying edge.
    for (let i = 0; i < 125; i++) {
      const t = r(), spread = .18 + t * .82
      const x = 64 + 172 * t + (r() - .5) * 130 * spread
      const y = 136 - 28 * t + (r() - .5) * 114 * spread
      const radius = 9 + r() * 40
      const stain = c.createRadialGradient(x, y, 0, x, y, radius)
      stain.addColorStop(0, 'rgba(38,34,24,.22)')
      stain.addColorStop(1, 'rgba(45,43,29,0)')
      c.fillStyle = stain
      c.fillRect(x - radius, y - radius, 2 * radius, 2 * radius)
    }
    c.globalCompositeOperation = 'destination-out'
    c.fillStyle = 'rgba(0,0,0,.24)'
    for (let i = 0; i < 7000; i++) c.fillRect(r() * 384, r() * 256, 1 + r() * 2, 1)
  })
  const film = new T.Mesh(new T.PlaneGeometry(.96, .64).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ map, roughness: .24, transparent: true, depthWrite: false }))
  film.position.set(-.24, paving + .001, .87)
  return film
}

function grating(seed: number) {
  const r = random(seed)
  const map = canvasMap(192, 192, c => {
    c.fillStyle = '#62564a'
    c.fillRect(0, 0, 192, 192)
    for (let i = 0; i < 3200; i++) {
      c.fillStyle = i % 2 ? 'rgba(39,33,28,.36)' : 'rgba(158,77,37,.35)'
      c.fillRect(r() * 192, r() * 192, 1 + r() ** 4 * 13, 1 + r() * 4)
    }
  })
  const iron = new T.MeshStandardMaterial({ map, metalness: .46, roughness: .58, bumpMap: map, bumpScale: .001 })
  const parts: T.BufferGeometry[] = []
  function bar(x: number, z: number, width: number, depth: number, height: number) {
    const casting = new RoundedBoxGeometry(width, height, depth, 1, .002)
    const uv = casting.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + x * 4, uv.getY(i) + z * 3)
    parts.push(casting.translate(x, height / 2, z))
  }
  for (const side of [-1, 1]) {
    bar(side * .149, 0, .022, .36, .016)
    bar(0, side * .169, .275, .022, .016)
  }
  for (let i = -4; i <= 4; i++) bar(0, i * .035, .275, .015, .014)
  const frame = new T.Mesh(mergeGeometries(parts)!, iron)
  frame.position.set(-.14, paving + .003, .98)
  // A dark silt bed just below the open slots, above the uncut pavement.
  const bed = new T.Mesh(new T.PlaneGeometry(.318, .358).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ map, color: '#34322c', roughness: .32 }))
  bed.position.y = -.0008
  frame.add(bed)
  return frame
}

function fragments(seed: number, low: boolean) {
  const r = random(seed)
  const pieces: T.BufferGeometry[] = []
  // Scatter by the walls, excluding the pipe bends and previously placed chips.
  for (const side of [-1, 1]) {
    const placed: { x: number, z: number, radius: number }[] = []
    for (let attempt = 0; attempt < 80 && placed.length < (low ? 5 : 12); attempt++) {
      const radius = .007 + .025 * r() ** 2
      const x = side * (.49 + .22 * Math.sqrt(r()))
      const z = .39 + .77 * r()
      if (Math.abs(z - (side < 0 ? .91 : .76)) < radius + (side < 0 ? .075 : .04)) continue
      if (placed.some(p => Math.hypot(x - p.x, z - p.z) < radius + p.radius + .003)) continue
      placed.push({ x, z, radius })
      const h = radius * (.42 + r() * .54)
      const chip = new T.CylinderGeometry(.74, 1, 1, 5).toNonIndexed()
      const p = chip.getAttribute('position'), colors = []
      const clay = new T.Color(r() < .3 ? '#94654d' : '#88462e')
      for (let i = 0; i < p.count; i++) {
        const dx = p.getX(i), dz = p.getZ(i), top = p.getY(i) > 0
        const scale = radius * (.83 + .16 * Math.sin(7 * dx + 3 * dz))
        p.setXYZ(i, dx * scale, top ? h * (1 + .4 * dx - .24 * dz) : 0, dz * scale)
        const shade = top ? 1 + .32 * dz : .45
        colors.push(clay.r * shade, clay.g * shade, clay.b * shade)
      }
      chip.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
      chip.computeVertexNormals()
      chip.rotateY(r() * 6.28)
      chip.translate(x, paving + .0015, z)
      pieces.push(chip)
    }
  }
  return new T.Mesh(mergeGeometries(pieces)!, new T.MeshStandardMaterial({ vertexColors: true, roughness: .93 }))
}

export function mouthDrain(x: number, seed: number, low: boolean) {
  const detail = new T.Group()
  detail.position.x = x
  detail.add(runoff(seed), grating(seed), fragments(seed, low))
  return detail
}
