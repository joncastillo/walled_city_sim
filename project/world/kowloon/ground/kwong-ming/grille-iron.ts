import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// The ironwork of the stair grille: angle stiles, flat rails, round bars, a concrete sill, lugs to the
// jambs and a padlocked chain. It faces +z about its own middle plane, y = 0 at the floor, and fits an opening
// .56 wide and 2 high whose wall face stands `face` in front of that plane.
export const face = .0115
const wide = .56, high = 2
const rails = [.66, 1.56], rail = .019, head = 1.935, sill = .05, gap = .0003

// One sheet of old black paint over the whole grille, so rust gathers where water lies: the foot and the joints.
// With `finish` the same marks are painted as shine: green is roughness and blue is metal, so rust lies dull and
// the rubbed steel catches the light.
function ironPaint(seed: number, finish: boolean) {
  const map = canvasMap(256, 1024, c => {
    const r = random(seed), row = (y: number) => (1 - y / high) * 1024
    const pick = (colour: string, shine: string) => finish ? shine : colour
    const rust = '0,236,24', paint = '0,128,80', steel = '0,84,200'
    const blot = (x: number, y: number, R: number, tone: string) => {
      const g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, 'rgba(' + tone + ')'); g.addColorStop(1, 'rgba(' + tone.replace(/[^,]+$/, '0') + ')')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    c.fillStyle = pick('#29252a', 'rgb(' + paint + ')'); c.fillRect(0, 0, 256, 1024)
    for (let i = 0; i < 420; i++) blot(r() * 256, r() * 1024, 4 + r() * r() * 34,
      pick(['12,9,14,.6', '92,84,88,.34', '96,52,32,.42'][i % 3], [paint + ',.4', '0,190,50,.5', rust + ',.5'][i % 3]))
    for (const y of [sill, ...rails.flatMap(at => [at - rail, at + rail]), head])
      for (let i = 0; i < 46; i++) blot(r() * 256, row(y) + (r() - .3) * 26, 3 + r() * r() * 15, pick(i % 3 ? '126,62,30,.75' : '62,30,20,.8', rust + ',.8'))
    for (let i = 0; i < 260; i++) blot(r() * 256, 1024 - r() * r() * 190, 3 + r() * 15, pick(i % 3 ? '118,58,28,.7' : '164,96,52,.55', rust + ',.7'))
    // Hands on the bars by the chain have worn the paint to dull steel.
    for (let i = 0; i < 90; i++) blot(100 + r() * 90, row(1.08) + (r() - .5) * 120, 3 + r() * 9, pick('142,136,128,.4', steel + ',.55'))
    // Flakes where the paint has lifted: a brown primer lip round a core of rust, thickest toward the floor.
    for (let i = 0; i < 260; i++) {
      const x = r() * 256, y = i % 2 ? r() * 1024 : 1024 - r() * r() * 420, size = 1.2 + r() * r() * 5.5
      const rim = Array.from({ length: 7 }, (_, k) => { const a = k / 7 * Math.PI * 2, far = size * (.4 + r() * .8); return [Math.cos(a) * far * .8, Math.sin(a) * far * 1.4] })
      for (const [grow, tone] of [[1.45, pick('rgba(132,86,66,.85)', 'rgb(0,170,60)')], [1, pick(i % 3 ? '#5a2c18' : '#80461f', 'rgb(' + rust + ')')]] as const) {
        c.fillStyle = tone; c.beginPath()
        for (const [dx, dy] of rim) c.lineTo(x + dx * grow, y + dy * grow)
        c.fill()
      }
    }
    for (let i = 0; i < 5200; i++) {
      c.fillStyle = pick(['rgba(8,6,9,.6)', 'rgba(150,80,42,.55)', 'rgba(158,150,146,.3)'][i % 3], ['rgba(0,150,70,.5)', 'rgba(' + rust + ',.6)', 'rgba(' + steel + ',.4)'][i % 3])
      c.fillRect(r() * 256, r() * 1024, 1 + r() * 1.6, 1 + r() * r() * 5)
    }
  })
  if (finish) map.colorSpace = T.NoColorSpace
  return map
}

// Tarnish and scratches on small hardware: dark in blotches, a few bright nicks.
function tarnish(base: string, seed: number) {
  return canvasMap(128, 128, c => {
    const r = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 70; i++) {
      const x = r() * 128, y = r() * 128, R = 4 + r() * r() * 26, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, ['rgba(34,24,14,.7)', 'rgba(96,52,28,.55)', 'rgba(72,88,66,.4)'][i % 3]); g.addColorStop(1, 'rgba(70,46,28,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < 700; i++) {
      c.fillStyle = i % 3 ? 'rgba(20,14,10,.55)' : 'rgba(224,208,170,.45)'
      c.fillRect(r() * 128, r() * 128, 1 + r() * (i % 9 ? 1.5 : 9), 1)
    }
  })
}

function concrete(seed: number) {
  return canvasMap(512, 64, c => {
    const r = random(seed)
    c.fillStyle = '#6c6668'; c.fillRect(0, 0, 512, 64)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = ['rgba(30,24,28,.55)', 'rgba(180,172,160,.45)', 'rgba(72,52,40,.4)'][i % 3]
      c.fillRect(r() * 512, r() * 64, 1 + r() * r() * 6, 1 + r() * r() * 4)
    }
    // Rust has run from the foot of every upright and bar, and dirt lies packed against the floor.
    for (const x of [-.263, -.176, -.104, -.02, .074, .156, .257]) for (let i = 0; i < 9; i++) {
      const px = (x / .556 + .5) * 512 + (r() - .5) * 16, long = 14 + r() * 50, run = c.createLinearGradient(0, 0, 0, long)
      run.addColorStop(0, i % 3 ? 'rgba(122,60,26,.8)' : 'rgba(64,30,18,.8)'); run.addColorStop(1, 'rgba(122,70,36,0)')
      c.fillStyle = run; c.fillRect(px, 0, 1.5 + r() * 5, long)
    }
    const low = c.createLinearGradient(0, 30, 0, 64)
    low.addColorStop(0, 'rgba(18,12,12,0)'); low.addColorStop(1, 'rgba(18,12,12,.75)')
    c.fillStyle = low; c.fillRect(0, 30, 512, 34)
  })
}

// Form the bead and bar as one skin. A rail is thinner than the round stock,
// so pinch the toe of the bead in depth where it meets the flat.
function roundBar(x: number, bottom: number, top: number, bent: boolean, r: () => number) {
  const length = top - bottom, sides = 14
  const bow = bent ? new T.CatmullRomCurve3(
    [[0, 0], [.002, .3], [.017, .47], [.004, .66], [0, 1]].map(([dx, t]) => new T.Vector3(dx, t * length, 0))
  ) : undefined
  const spans = bent ? 28 : 1
  const rows = [0, .0016, .0034, .0055]
  for (let j = 1; j < spans; j++) rows.push(length * j / spans)
  rows.push(length - .0055, length - .0034, length - .0016, length)
  const bar = new T.CylinderGeometry(1, 1, 1, sides, rows.length - 1, true, Math.PI)
  const { position, uv } = bar.attributes
  const tint = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  bar.setAttribute('color', tint)
  const phases = [r() * 6, r() * 6]
  rows.forEach((down, row) => {
    const upper = down < length / 2, end = upper ? row : rows.length - 1 - row
    const phase = phases[upper ? 0 : 1], foot = !upper && bottom === sill
    const seatDepth = upper && top === head ? .0082 : .0044
    const shade = [.38, .64, .86][end] ?? 1
    const centre = x + (bow?.getPointAt(1 - down / length).x ?? 0)
    for (let j = 0; j <= sides; j++) {
      const i = row * (sides + 1) + j, angle = (j / sides - .5) * Math.PI * 2
      const ripple = .65 * Math.sin(angle * 3 + phase) + .35 * Math.sin(angle * 6 - phase)
      const bead = foot ? 0 : ([.0036, .0028, .0011][end] ?? 0) * (1 + .22 * ripple)
      const radius = .0075 + bead
      const depth = end === 0 && !foot ? seatDepth : radius
      const y = top - down + (bead && end ? .00042 * ripple : 0)
      position.setXYZ(i, centre + radius * Math.sin(angle), y, depth * Math.cos(angle))
      uv.setXY(i, .5 + (x + angle * .0075) / wide, y / high)
      tint.setXYZ(i, shade, shade * (1 - bead * 48), shade * (1 - bead * 87))
    }
  })
  bar.computeVertexNormals()
  // The two UV edges share a tangent.
  const normal = bar.attributes.normal
  for (let i = 0; i < position.count; i += sides + 1) {
    const n = new T.Vector3().fromBufferAttribute(normal, i)
    n.add(new T.Vector3().fromBufferAttribute(normal, i + sides)).normalize()
    for (const j of [i, i + sides]) normal.setXYZ(j, n.x, n.y, n.z)
  }
  return bar
}

export function grilleIron(o: T.Object3D, seed: number) {
  const r = random(seed)
  const map = ironPaint(seed + 1, false), shine = ironPaint(seed + 1, true)
  const paint = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.2, roughnessMap: shine, metalnessMap: shine, metalness: 1, roughness: 1 })
  const add = (geometry: T.BufferGeometry, material: T.Material) => {
    const mesh = new T.Mesh(geometry, material)
    o.add(mesh)
    return mesh
  }
  // The paint sheet is laid flat through the grille from the front.
  const iron = (geometry: T.BufferGeometry) => {
    const at = geometry.attributes.position, uv = geometry.attributes.uv
    // Depth is carried into the sheet too, or the sides of the flats would be drawn out into streaks.
    for (let i = 0; i < at.count; i++) {
      const z = at.getZ(i)
      const acrossTop = Math.abs(geometry.attributes.normal.getY(i)) > .7
      uv.setXY(i, (at.getX(i) + z) / wide + .5, (at.getY(i) + (acrossTop ? z : 0)) / high)
    }
    return add(geometry, paint)
  }
  // Rolled stock has no knife edges: every arris is eased, so it holds a thin line of light.
  const flat = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => {
    const w = x1 - x0 - gap * 2, h = y1 - y0 - gap * 2, d = z1 - z0
    return iron(new RoundedBoxGeometry(w, h, d, 2, Math.min(.0016, Math.min(w, h, d) * .3)).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
  }
  const dome = (x: number, y: number, z: number, radius: number) =>
    iron(new T.SphereGeometry(radius, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).translate(x, y, z))

  // Frame: two angle-iron stiles on the sill, a head rail across them and one upright between. Each angle turns
  // one flange to the lane and the other back along its jamb, so the rails run in behind the front flange.
  flat(-.278, -.248, sill, head, .0072, .0112)
  flat(-.278, -.274, sill, head, -.0112, .0071)
  flat(.238, .276, sill, head, .0072, .0112)
  flat(.272, .276, sill, head, -.0112, .0071)
  flat(-.032, -.008, sill, head, -.008, .008)
  flat(-.278, .276, head, head + .04, -.01, .01)
  for (const y of rails) {
    flat(-.274, -.032, y - rail, y + rail, -.0062, .0062)
    flat(-.008, .272, y - rail, y + rail, -.0062, .0062)
    dome(-.02, y, .008, .0075)
  }
  for (const x of [-.263, -.02, .257]) {
    dome(x, head + .02, .01, .007)
    // Flat tongues run up from the head rail into the underside of the opening, 1.99 m up.
    flat(x - .011, x + .011, head + .04, high - .0098, -.006, .006)
  }

  // Roll the paint around the stock with the join at the back. Keep the same
  // height on the paint sheet so the rust still follows the rails.
  const stock = paint.clone()
  stock.vertexColors = true
  const stops = [sill, ...rails.flatMap(y => [y - rail, y + rail]), head]
  for (const x of [-.176, -.104, .074, .156]) for (let i = 0; i < stops.length; i += 2) {
    add(roundBar(x, stops[i], stops[i + 1], x === -.104 && i === 2, r), stock)
  }

  // Flat lugs cross on to the face of each jamb, held by a round-headed nail.
  for (const s of [-1, 1]) for (const y of [.18, .84, 1.4, high - .16]) {
    flat(Math.min(s * .256, s * .34), Math.max(s * .256, s * .34), y - .016, y + .016, face + .0001, face + .0047)
    dome(s * .318, y, face + .0047, .0085)
  }

  // A concrete sill, its front arris broken away in places.
  const stone = concrete(seed + 2)
  // Keep a level seat under the iron. Only the projecting lip has spalled.
  const ledge = new T.BoxGeometry(.556, sill - gap, .027, 96, 1, 2).translate(0, (sill + gap) / 2, .0045)
  const at = ledge.attributes.position, tex = ledge.attributes.uv
  const wear = random(seed + 12)
  const chips = Array.from({ length: 13 }, () => ({
    x: (wear() - .5) * .54, width: .007 + wear() * .03, depth: .002 + wear() * .007
  }))
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), z = at.getZ(i)
    if (at.getY(i) < sill - .001) continue
    const loss = Math.max(0, ...chips.map(c => c.depth * (1 - Math.abs(x - c.x) / c.width)))
    if (z > .017) {
      at.setY(i, sill - .001 - loss * (.84 + .16 * Math.sin(x * 774)))
      at.setZ(i, .018 - loss * .32)
    } else if (z > 0) at.setZ(i, .013 - loss * .15)
    // Continue the runnels across the lip, without repeating the dirty floor band on top.
    if (ledge.attributes.normal.getY(i) > 0) tex.setY(i, 1 - (.018 - at.getZ(i)) / sill)
  }
  ledge.computeVertexNormals()
  add(ledge, new T.MeshStandardMaterial({ map: stone, bumpMap: stone, bumpScale: 2, roughness: .9 }))

  chain(o, r)

  // Old webs, grey with dust, sag across the corners behind the bars.
  const threads: number[] = [], z = -.011
  for (const [cx, cy, reach] of [[-.248, head, .2], [.238, head, .16], [-.248, 1.541, .1], [-.032, .641, .09]]) {
    const inward = cx < -.1 ? 1 : -1
    const spokes = Array.from({ length: 6 }, (_, i) => { const a = i / 5 * Math.PI / 2, far = reach * (.6 + r() * .6); return [cx + inward * Math.cos(a) * far, cy - Math.sin(a) * far] })
    for (const [x, y] of spokes) threads.push(cx, cy, z, x, y, z)
    for (const t of [.35, .6, .85]) for (let i = 0; i < 5; i++) {
      const [ax, ay] = spokes[i], [bx, by] = spokes[i + 1], k = t + (r() - .5) * .1
      const mx = cx + ((ax + bx) / 2 - cx) * k, my = cy + ((ay + by) / 2 - cy) * k - .012 * r()
      threads.push(cx + (ax - cx) * k, cy + (ay - cy) * k, z, mx, my, z, mx, my, z, cx + (bx - cx) * k, cy + (by - cy) * k, z)
    }
  }
  const webs = new T.BufferGeometry()
  webs.setAttribute('position', new T.Float32BufferAttribute(threads, 3))
  o.add(new T.LineSegments(webs, new T.LineBasicMaterial({ color: '#77737c', transparent: true, opacity: .24, depthWrite: false })))
}

// A link is bent from constant gauge wire. Shift the two half circles apart
// instead of stretching the wire at the ends.
function chainLink() {
  const link = new T.TorusGeometry(.008, .00185, 10, 32)
  link.rotateZ(Math.PI / 32)
  const { position } = link.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    position.setX(i, x + (x < 0 ? -.0052 : .0052))
  }
  return link
}

function chain(o: T.Object3D, r: () => number) {
  const loop = new T.CatmullRomCurve3([
    [.023, .986, .029], [.057, 1.011, .028], [.087, 1.064, .023], [.096, 1.084, 0],
    [.079, 1.091, -.021], [.025, 1.07, -.024], [-.025, 1.096, -.023], [-.056, 1.093, 0],
    [-.046, 1.069, .024], [-.009, 1.011, .028]
  ].map(([x, y, z]) => new T.Vector3(x, y, z)), true)
  const count = 22
  // Span each pair of joints with a straight link, even at the tight turns around the bars.
  const joints = Array.from({ length: count }, (_, i) => loop.getPointAt((i + .5) / count))
  const up = new T.Vector3(0, 1, 0)
  const link = chainLink()
  const worn = tarnish('#796f63', 31), brown = tarnish('#63402c', 32)
  const steel = new T.MeshStandardMaterial({ map: worn, bumpMap: worn, bumpScale: .28, metalness: .63, roughness: .38 })
  const rusty = new T.MeshStandardMaterial({ map: brown, bumpMap: brown, bumpScale: .7, metalness: .4, roughness: .7 })
  joints.forEach((end, i) => {
    const start = joints[(i + count - 1) % count]
    const along = end.clone().sub(start).normalize()
    const out = new T.Vector3().crossVectors(along, up).normalize()
    const across = i % 2 ? out : new T.Vector3().crossVectors(out, along)
    const mesh = new T.Mesh(link, r() < .3 ? rusty : steel)
    mesh.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(along, across, new T.Vector3().crossVectors(along, across)))
    mesh.position.lerpVectors(start, end, .5)
    o.add(mesh)
    if (!i) padlock(o, mesh.position, steel)
  })
}

function padlock(o: T.Object3D, centre: T.Vector3, steel: T.Material) {
  const lock = new T.Group()
  lock.position.copy(centre)
  lock.rotation.y = 1.04
  o.add(lock)
  const part = (geometry: T.BufferGeometry, material: T.Material) => lock.add(new T.Mesh(geometry, material))
  // The crown rests inside the bottom link. Stop the legs just above the bevelled case.
  part(new T.TorusGeometry(.011, .0026, 12, 24, Math.PI).translate(0, -.01425, 0), steel)
  for (const x of [-.011, .011]) {
    part(new T.CylinderGeometry(.0026, .0026, .0076, 12, 1, true).translate(x, -.01805, 0), steel)
  }
  const shape = new T.Shape()
  shape.moveTo(-.017, -.0245)
  shape.lineTo(.017, -.0245)
  shape.lineTo(.017, -.05)
  shape.quadraticCurveTo(.015, -.062, 0, -.063)
  shape.quadraticCurveTo(-.015, -.062, -.017, -.05)
  const skin = tarnish('#ac8949', 33)
  skin.repeat.set(25, 25)
  const brass = new T.MeshStandardMaterial({ map: skin, bumpMap: skin, bumpScale: .24, metalness: .6, roughness: .44 })
  const body = new T.ExtrudeGeometry(shape, { depth: .013, bevelThickness: .0025, bevelSize: .0025, bevelSegments: 4 })
  part(body.translate(0, 0, -.0065), brass)

  // A worn brass key plate with a stepped slot cut through to a dark backing.
  const plate = new T.Shape()
  plate.absarc(0, 0, .008, 0, Math.PI * 2, false)
  const slot = new T.Path()
  slot.moveTo(-.0012, .005)
  slot.lineTo(.0014, .005)
  slot.lineTo(.0014, .0008)
  slot.lineTo(.0006, .0008)
  slot.lineTo(.0006, -.0049)
  slot.lineTo(-.0017, -.0049)
  slot.lineTo(-.0017, -.0008)
  slot.lineTo(-.0012, -.0008)
  slot.closePath()
  plate.holes.push(slot)
  const rubbed = tarnish('#cfa967', 34)
  rubbed.repeat.set(46, 46)
  const lip = new T.MeshStandardMaterial({ map: rubbed, bumpMap: rubbed, bumpScale: .15, metalness: .68, roughness: .31 })
  const plug = new T.ExtrudeGeometry(plate, { depth: .0017, bevelThickness: .00024, bevelSize: .00024, bevelSegments: 2 })
  part(plug.translate(0, -.045, .00954), lip)
  const dark = new T.MeshStandardMaterial({ color: '#171210', roughness: .85 })
  part(new T.CircleGeometry(.0079, 32).translate(0, -.045, .00915), dark)
}
