import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { bellSocket } from './stack'

// A cast iron soil pipe in a narrow slot between two walls: socketed lengths caulked with lead, a split holderbat
// under each socket, a bolted access door, and a branch out through each side wall. Origin at the foot on the
// pipe's axis, its front toward -z. 'gap' is the slot's width, 'wall' how far behind the axis the back wall stands.
// All of it is inferred.
type Slot = { gap: number, wall: number, height: number, seed: number }

const radius = .033
// The socket is shortened from the shared stack's, to suit this smaller pipe.
const squat = .62
const sockets = [.15, .98, 1.87, 2.42]

export function soilPipe({ gap, wall, height, seed }: Slot) {
  const g = new T.Group(), r = random(seed), side = gap / 2
  const iron: T.BufferGeometry[] = [], lead: T.BufferGeometry[] = [], cement: T.BufferGeometry[] = []
  const tube = (list: T.BufferGeometry[], a: T.Vector3, b: T.Vector3, size: number, sides = 20, open = false) => {
    const way = b.clone().sub(a)
    const shape = new T.CylinderGeometry(size, size, way.length(), sides, 1, open)
    shape.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.normalize()))
    list.push(shape.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2))
  }
  const at = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
  const ring = (list: T.BufferGeometry[], y: number, size: number, thick: number) =>
    list.push(new T.TorusGeometry(size, thick, 8, 28).rotateX(Math.PI / 2).translate(0, y, 0))
  // A six-sided bolt head facing out along the given bearing, 0 being the front.
  const bolt = (x: number, y: number, z: number, bearing = 0) => {
    const out = at(Math.sin(bearing), 0, -Math.cos(bearing))
    tube(iron, at(x, y, z), at(x, y, z).addScaledVector(out, .007), .0065, 6)
  }

  tube(iron, at(0, 0, 0), at(0, height, 0), radius, 24, true)
  // The casting's mould seams, down both flanks.
  for (const s of [-1, 1]) tube(iron, at(s * radius, 0, 0), at(s * radius, height, 0), .0022, 6)
  for (const y of sockets) {
    iron.push(bellSocket(radius).scale(1, squat, 1).translate(0, y, 0))
    // Lead poured into the mouth and set with a chisel, a little uneven.
    ring(lead, y + .07 * squat - .001, radius * 1.1, radius * .1)
    // The holderbat: a flat band split at two bolted ears, its stem run back to a plate screwed on the wall.
    const low = y - .085 * squat - .016
    tube(iron, at(0, low - .012, 0), at(0, low + .012, 0), radius + .0045, 24, true)
    for (const edge of [-.012, .012]) ring(iron, low + edge, radius + .003, .0018)
    for (const s of [-1, 1]) {
      const bearing = s * .95, x = Math.sin(bearing) * (radius + .009), z = -Math.cos(bearing) * (radius + .009)
      iron.push(new T.BoxGeometry(.008, .022, .016).rotateY(-bearing).translate(x, low, z))
      bolt(x + Math.sin(bearing) * .007, low, z - Math.cos(bearing) * .007, bearing)
    }
    tube(iron, at(0, low, radius), at(0, low, wall), .008, 8)
    iron.push(new T.BoxGeometry(gap - .008, .03, .006).translate(0, low, wall - .003))
    for (const s of [-1, 1]) bolt(s * (side - .011), low, wall - .006)
  }
  // The rodding door on its boss, held by a bolt at each end.
  const door = .56
  iron.push(new RoundedBoxGeometry(.042, .15, .02, 2, .008).translate(0, door, -radius + .003))
  iron.push(new RoundedBoxGeometry(.032, .116, .008, 2, .004).translate(0, door, -radius - .009))
  for (const dy of [-.047, .047]) bolt(0, door + dy, -radius - .012)
  // A branch from each washroom drops into the stack, with cement made good where it leaves the wall.
  for (const [s, y] of [[-1, .34], [1, .39]]) {
    const from = at(0, y, 0), to = at(s * (side + .006), y + .055, 0), along = to.clone().sub(from)
    tube(iron, from, to, .021, 16)
    tube(iron, from.clone().addScaledVector(along, .48), from.clone().addScaledVector(along, .68), .027, 16)
    cement.push(new T.CylinderGeometry(.031, .036, .006, 11).rotateZ(Math.PI / 2).translate(s * (side - .002), y + .052, 0))
  }
  // Where the pipe goes up through the slab, a rough collar of cement closes the hole.
  const haunch = new T.CylinderGeometry(side - .001, radius + .006, .026, 18, 1, true)
  const points = haunch.attributes.position
  for (let i = 0; i < points.count; i++) if (points.getY(i) < 0) points.setY(i, points.getY(i) - Math.abs(Math.sin(Math.atan2(points.getX(i), points.getZ(i)) * 4 + seed)) * .012)
  haunch.computeVertexNormals()
  cement.push(haunch.translate(0, height - .013, 0))

  const add = (shapes: T.BufferGeometry[], material: T.Material) => {
    const flat = shapes.map(s => s.index ? s.toNonIndexed() : s)
    g.add(new T.Mesh(mergeGeometries(flat), material))
  }
  const { map, bump } = paintwork(height, r)
  add(iron.map(shape => wrap(shape, height)), new T.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: .9, roughness: .56, metalness: .35 }))
  add(lead, new T.MeshStandardMaterial({ color: '#8d8a80', roughness: .62, metalness: .55 }))
  add(cement, new T.MeshStandardMaterial({ color: '#777262', roughness: .95 }))

  const stain = new T.Mesh(new T.PlaneGeometry(gap - .002, height), new T.MeshStandardMaterial({ map: runs(height, r), transparent: true,
    depthWrite: false, roughness: .6 }))
  stain.rotation.y = Math.PI
  stain.position.set(0, height / 2, wall - .0006)
  g.add(stain)
  return g
}

// Lays one picture round and up the whole pipe: u is the bearing, meeting at the back, and v the height.
function wrap(shape: T.BufferGeometry, height: number) {
  const flat = shape.index ? shape.toNonIndexed() : shape
  const points = flat.attributes.position, uv = flat.attributes.uv
  for (let i = 0; i < points.count; i += 3) {
    const u = [0, 1, 2].map(k => Math.atan2(points.getX(i + k), -points.getZ(i + k)) / (Math.PI * 2) + .5)
    // A triangle across the back would otherwise run the whole picture backwards.
    const split = Math.max(...u) - Math.min(...u) > .5
    for (let k = 0; k < 3; k++) uv.setXY(i + k, split && u[k] < .5 ? u[k] + 1 : u[k], points.getY(i + k) / height)
  }
  return flat
}

// Old black bitumen paint: run while wet, greyed with dust, broken to rust under each joint and at the damp foot.
function paintwork(height: number, r: () => number) {
  const w = 128, h = 1024, row = (y: number) => h * (1 - y / height)
  const flakes = Array.from({ length: 260 }, (_, i) => {
    const y = i < 150 ? sockets[i % sockets.length] - .06 - r() ** 2 * .2 : i < 220 ? r() ** 2 * .34 : r() * height
    return { x: r() * w, y: row(y), rx: 1 + r() ** 3 * 9, ry: 1 + r() ** 3 * 16, turn: r() * .6 - .3 }
  })
  const spot = (c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, turn: number, colour: string) => {
    c.fillStyle = colour
    // Drawn three times so that nothing is cut off where the picture meets itself.
    for (const shift of [-w, 0, w]) { c.beginPath(); c.ellipse(x + shift, y, rx, ry, turn, 0, 7); c.fill() }
  }
  const map = canvasMap(w, h, c => {
    c.fillStyle = '#47443d'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 520; i++) {
      c.fillStyle = r() < .55 ? '#0c0a0830' : '#a8a2901c'
      c.fillRect(r() * w, r() * h, 1 + r() * 2.5, 6 + r() ** 2 * 90)
    }
    for (const f of flakes) {
      spot(c, f.x, f.y, f.rx + 1.2, f.ry + 1.6, f.turn, '#1a1612b0')
      spot(c, f.x, f.y, f.rx, f.ry, f.turn, r() < .6 ? '#7c431f' : '#4e2a17')
      if (r() < .4) spot(c, f.x, f.y - f.ry * .3, f.rx * .5, f.ry * .4, f.turn, '#a96a30c0')
    }
    for (const y of sockets) for (let i = 0; i < 38; i++) {
      const top = row(y - .05 - r() * .03), long = 12 + r() ** 2 * 150, x = r() * w
      const run = c.createLinearGradient(0, top, 0, top + long)
      run.addColorStop(0, '#96501fb0'); run.addColorStop(1, '#96501f00')
      c.fillStyle = run
      c.fillRect(x, top, 1 + r() * 4, long)
    }
    // Lime crust left by the weep at the foot, and splashes from the mop.
    for (let i = 0; i < 260; i++) spot(c, r() * w, row(r() ** 3 * .2), .6 + r() * 2.4, .5 + r() * 2, 0, r() < .5 ? '#b9b39c90' : '#1c150d90')
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = r() < .5 ? '#d8d2bc30' : '#0a080660'
      c.fillRect(r() * w, r() * h, 1 + r(), 1 + r())
    }
  })
  const bump = canvasMap(w, h, c => {
    c.fillStyle = '#808080'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 5000; i++) {
      c.fillStyle = r() < .5 ? '#00000038' : '#ffffff38'
      c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2)
    }
    for (const f of flakes) spot(c, f.x, f.y, f.rx, f.ry, f.turn, '#404040c0')
  })
  bump.colorSpace = T.NoColorSpace
  map.wrapS = bump.wrapS = T.RepeatWrapping
  return { map, bump }
}

// What has run down the back wall from each joint and bracket, and the shade the pipe keeps behind it.
function runs(height: number, r: () => number) {
  const w = 64, h = 1024
  return canvasMap(w, h, c => {
    const shade = c.createLinearGradient(0, 0, w, 0)
    for (const [t, a] of [[0, .12], [.3, .5], [.5, .6], [.7, .5], [1, .12]]) shade.addColorStop(t, `rgba(10,8,5,${a})`)
    c.fillStyle = shade
    c.fillRect(0, 0, w, h)
    for (const y of sockets) for (let i = 0; i < 26; i++) {
      const top = h * (1 - (y - .07 - r() * .02) / height), long = 20 + r() ** 2 * 230
      // Heaviest at the sides, where the wall shows past the pipe.
      const x = r() < .5 ? r() * w * .28 : w - r() * w * .28
      const run = c.createLinearGradient(0, top, 0, top + long)
      run.addColorStop(0, i % 3 ? 'rgba(112,58,22,.65)' : 'rgba(46,34,18,.6)'); run.addColorStop(1, 'rgba(112,58,22,0)')
      c.fillStyle = run
      c.fillRect(x, top, 1 + r() * 4, long)
    }
    for (let i = 0; i < 420; i++) {
      c.fillStyle = i % 4 ? 'rgba(18,14,9,.45)' : 'rgba(62,70,40,.4)'
      c.fillRect(r() * w, h * (1 - r() ** 2.4 * .4 / height), 1 + r() * 5, 1 + r() * 7)
    }
  })
}
