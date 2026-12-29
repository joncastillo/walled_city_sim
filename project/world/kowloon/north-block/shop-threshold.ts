import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../engine/objects'
import { stoneFinish } from '../../../components/props/worn-stone'
import { canvasMap } from '../../../materials/canvas-map'
import { fittings as clinic } from '../shops/dentist/plan'

// Bound the paving under each strip of stone. Both ends must clear the highest
// triangle crossing the strip, including peaks between the stone vertices.
function laneBed(room: T.Group, lane: T.Mesh, width: number, depth: number, steps: number) {
  const bed = new Float32Array(steps + 1)
  room.updateMatrix()
  const local = room.matrix.clone().invert()
  const geometry = lane.geometry
  const index = geometry.getIndex()!
  const positions = geometry.getAttribute('position')
  const p = new T.Vector3()
  const bounds = new T.Box3()
  for (let i = 0; i < index.count; i += 3) {
    bounds.makeEmpty()
    for (let j = 0; j < 3; j++) {
      bounds.expandByPoint(p.fromBufferAttribute(positions, index.getX(i + j)).applyMatrix4(local))
    }
    const { min, max } = bounds
    if (min.z > 0 || max.z < -depth) continue
    const first = Math.max(0, Math.floor((min.x / width + .5) * steps))
    const last = Math.min(steps, Math.ceil((max.x / width + .5) * steps))
    for (let k = first; k <= last; k++) bed[k] = Math.max(bed[k], max.y)
  }
  return bed
}

// A single cut stone with a rolled, chipped front edge. Keep the tread level
// across the uneven bedding and wear a shallow dip into the walking line.
function tread(width: number, depth: number, bed: Float32Array, seed: number) {
  const steps = bed.length - 1
  const top = Math.max(...bed) + .047
  const geo = new T.BoxGeometry(width, 1, depth, steps, 3, 8)
  const { position, normal, uv } = geo.attributes
  const colors = []
  const r = random(seed)
  const chips = Array.from({ length: Math.ceil(width * 4) }, () => ({
    x: (r() - .5) * width, radius: .014 + r() * .036, size: .003 + r() * .008
  }))
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const t = position.getY(i) + .5
    const z = position.getZ(i) + depth / 2
    const base = bed[Math.round((x / width + .5) * steps)] + .002
    const track = Math.exp(-((x / (width * .23)) ** 2))
    const lip = Math.max(0, 1 - z / .042)
    let chip = 0
    for (const c of chips) chip = Math.max(chip, c.size * (1 - Math.abs(x - c.x) / c.radius))
    const roll = lip * lip * t ** 4 * (.006 + chip * .7)
    const y = T.MathUtils.lerp(base, top - .006 * track * (1 - z / depth), t) - roll
    position.setXYZ(i, x, y, z + roll)
    const end = Math.abs(normal.getX(i)) > .5
    uv.setXY(i, (end ? z : x) * 3, (normal.getY(i) ? z : y) * 3)
    const shade = (.45 + .55 * t) * (.85 + .22 * track) * (1 - .24 * Math.exp((Math.abs(x) - width / 2) * 25))
    colors.push(shade, shade, shade)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  const stone = stoneFinish('#aba696', .68).clone()
  stone.vertexColors = true
  return new T.Mesh(geo, stone)
}

function shutterFinish(seed: number) {
  const r = random(seed)
  const map = canvasMap(256, 256, c => {
    c.fillStyle = '#566058'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 3600; i++) {
      c.fillStyle = i % 2 ? '#ebe6d222' : '#261c1733'
      c.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2)
    }
    for (let i = 0; i < 38; i++) {
      const x = r() * 256, y = r() * 256
      c.fillStyle = '#763c22a0'
      c.fillRect(x, y, 1 + r() * 5, 2 + r() * 3)
      c.fillStyle = '#a1512a55'
      c.fillRect(x, y, 1 + r() * 2, 4 + r() * 20)
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .35, roughness: .57, metalness: .42 })
}

// Inferred fittings in metres. +Z points indoors. The clinic's washing place
// occupies the left apron, so only the opening between the jambs takes a sill.
export function shopThreshold(room: T.Group, width: number, kind: 'store' | 'dentist', lane: T.Mesh, pavementTop: number) {
  const road = kind === 'dentist'
  const left = road ? clinic[0][1] : -width / 2 + .046
  const right = road ? clinic[1][0] : width / 2 - .046
  const span = right - left - .012
  const depth = .19
  const steps = Math.ceil(span / .015)
  // Include the guides in the lane survey, then trim back to the stone.
  const margin = 4
  const count = steps + 2 * margin
  const floor = road ? new Float32Array(count + 1).fill(pavementTop)
    : laneBed(room, lane, span * count / steps, depth + .005, count)
  const bed = floor.subarray(margin, -margin)
  const seed = Math.round(width * 1000)
  const sill = tread(span, depth, bed, seed)
  sill.position.set((left + right) / 2, 0, -depth - .005)
  room.add(sill)

  const tin = shutterFinish(seed)
  const face = road ? clinic[0][2] : 0
  function folded(x: number, y: number, z: number, w: number, h: number, d: number) {
    const geo = new RoundedBoxGeometry(w, h, d, 1, .004)
    const { position, uv } = geo.attributes
    for (let i = 0; i < position.count; i++) {
      const u = position.getX(i), v = position.getY(i), a = position.getZ(i)
      uv.setXY(i, (x + u + a) * 2, (y + v + a) * 2)
    }
    const mesh = new T.Mesh(geo, tin)
    mesh.position.set(x, y, face + z)
    room.add(mesh)
  }
  folded(0, 2.86, -.075, width - .008, .2, .14)
  for (const side of [-1, 1]) {
    const end = side < 0 ? floor.subarray(0, margin + 2) : floor.subarray(-margin - 2)
    const bottom = Math.max(...end) + .003
    const height = 2.758 - bottom
    const x = side * (width / 2 - .025)
    // Two folded lips leave a recessed slot for the shutter.
    folded(x, bottom + height / 2, -.031, .04, height, .05)
    for (const lip of [-1, 1]) folded(x + lip * .014, bottom + height / 2, -.063, .012, height, .012)
  }
}
