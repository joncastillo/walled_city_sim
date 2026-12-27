// What is rigged over the packing shop against the drips, after P36: sagging polythene, sacking and a
// striped nylon sheet slung from screw hooks in the ceiling, bamboo poles from wall to wall, bundles lashed
// to a short rack pole and a boxed timber beam.
// P36 shows the sheeting and beam. The nylon stripes, hooks, ties, rack and bundles are inferred.
import { T, box, rod, random, canvasMap, wire, place, crinkled } from './kit'
import { reclaimed } from '../../../../materials/reclaimed'
import { glossy, shopReflection } from '../../../../materials/shop-reflection'

type Kind = 'film' | 'sacking' | 'stripes'
type Point = [number, number, number]

// The underside of the ceiling over the shop.
const CEILING = 2.59

function skin(kind: Kind, seed: number) {
  const paint = (relief: boolean) => canvasMap(512, 512, c => {
    const r = random(seed * 47 + 5)
    // The film is painted with its own clearness: thin over most of it, clouded where creased and dirty.
    c.fillStyle = relief ? '#808080' : { film: '#56646418', sacking: '#8a7350', stripes: '#c8c6ba' }[kind]
    c.fillRect(0, 0, 512, 512)
    if (kind === 'stripes') {
      // Red and blue bands woven through white, the cheap nylon sheet of the period.
      if (!relief) for (let x = 0; x < 512; x += 128) {
        c.fillStyle = '#8c2a20'
        c.fillRect(x + 8, 0, 34, 512)
        c.fillStyle = '#23407c'
        c.fillRect(x + 58, 0, 46, 512)
        c.fillStyle = '#8c2a2080'
        c.fillRect(x + 112, 0, 6, 512)
      }
      for (let i = 0; i < 512; i += 5) {
        c.fillStyle = relief ? '#b0b0b0' : '#00000022'
        c.fillRect(i, 0, 2, 512)
        c.fillStyle = relief ? '#505050' : '#fff0d814'
        c.fillRect(0, i, 512, 2)
      }
    }
    if (kind === 'sacking') {
      // Coarse open hessian: uneven jute threads, over and under, with dark gaps between them.
      for (let y = 0; y < 512; y += 6) for (let x = 0; x < 512; x += 6) {
        const over = (x + y) / 6 % 2, shade = Math.floor(r() * 4)
        c.fillStyle = relief ? (over ? '#c8c8c8' : '#a4a4a4') : ['#9c845c', '#8a7350', '#776142', '#a89068'][shade]
        if (over) c.fillRect(x, y + 1, 6, 4)
        else c.fillRect(x + 1, y, 4, 6)
        c.fillStyle = relief ? '#202020' : '#2a1e10b0'
        c.fillRect(x + 5, y + 5, 1 + r(), 1 + r())
      }
      // Slubs where the yarn runs thick.
      for (let i = 0; i < 240; i++) {
        c.fillStyle = relief ? '#e0e0e0' : '#b8a07866'
        if (i % 2) c.fillRect(r() * 512, r() * 512, 14 + r() * 40, 3)
        else c.fillRect(r() * 512, r() * 512, 3, 14 + r() * 40)
      }
    }
    // Creases where the sheet has been folded and pulled.
    for (let i = 0; i < (kind === 'film' ? 90 : 46); i++) {
      let x = r() * 512, y = r() * 512
      const a = r() * 6.3
      c.strokeStyle = relief ? (i % 2 ? '#c0c0c070' : '#40404070') :
        kind === 'film' ? (i % 3 ? '#a8bcbc38' : '#d8e8e458') : (i % 2 ? '#ffffff20' : '#1c140c30')
      c.lineWidth = 1 + r() * (kind === 'film' ? 2.5 : 4)
      c.beginPath()
      c.moveTo(x, y)
      for (let k = 0; k < 5; k++) c.lineTo(x += Math.cos(a) * 24 + (r() - .5) * 18, y += Math.sin(a) * 24 + (r() - .5) * 18)
      c.stroke()
    }
    // The two old fold lines, square to the edges, from lying folded up.
    c.fillStyle = relief ? '#b8b8b8' : kind === 'film' ? '#b0c4c430' : '#1c140c24'
    c.fillRect(170, 0, 3, 512)
    c.fillRect(0, 262, 512, 3)
    if (relief) return
    if (kind === 'stripes') {
      c.globalCompositeOperation = 'multiply'
      c.drawImage(crinkled().image as CanvasImageSource, 0, 0, 512, 512)
      c.globalCompositeOperation = 'source-over'
    }
    // Black drip water and silt gathered in the belly, each pool with the dried rim it left.
    for (let i = 0; i < 70; i++) {
      const spread = i < 40 ? .28 : 1, x = 256 + (r() - .5) * 512 * spread, y = 256 + (r() - .5) * 512 * spread, reach = 6 + r() ** 2 * 62
      const silt = c.createRadialGradient(x, y, 0, x, y, reach)
      silt.addColorStop(0, '#1e160a68')
      silt.addColorStop(.82, '#3a2a1430')
      silt.addColorStop(.9, '#2a1c0a58')
      silt.addColorStop(1, '#3a2a1400')
      c.fillStyle = silt
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
    }
    // Fly specks and grit.
    for (let i = 0; i < 900; i++) {
      c.fillStyle = '#140e0670'
      c.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2)
    }
    if (kind === 'sacking') {
      // A patch of darker sack stitched over a tear.
      c.fillStyle = '#5c482cd8'
      c.fillRect(300, 90, 104, 82)
      c.strokeStyle = '#2a1c0c'
      c.lineWidth = 3
      c.setLineDash([9, 7])
      c.strokeRect(306, 96, 92, 70)
      c.setLineDash([])
    }
    // The turned hem round the edge and its row of stitches.
    if (kind !== 'film') {
      c.strokeStyle = '#1c140c58'
      c.lineWidth = 18
      c.strokeRect(9, 9, 494, 494)
      c.strokeStyle = '#e8dcc070'
      c.lineWidth = 2
      c.setLineDash([7, 5])
      c.strokeRect(16, 16, 480, 480)
      c.setLineDash([])
    }
  })
  const bumpMap = paint(true)
  bumpMap.colorSpace = T.NoColorSpace
  // Clear film adds its shine on top of what is behind it, however thin it is.
  if (kind === 'film') return new T.MeshPhongMaterial({ map: paint(false), bumpMap, bumpScale: 1.6, side: T.DoubleSide,
    shininess: 140, specular: '#b8c4c2', envMap: shopReflection(), combine: T.AddOperation, reflectivity: .09,
    transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor })
  return new T.MeshStandardMaterial({ map: paint(false), bumpMap, bumpScale: kind === 'sacking' ? 1.8 : .9, side: T.DoubleSide,
    roughness: kind === 'stripes' ? .45 : .96 })
}

// A sheet held by its four corners, about its own origin, u and v running from -1 to 1. It sags in the middle and
// along each edge, the edges draw in between the ties and folds fan out from each gathered corner.
function hung(w: number, d: number, sag: number, seed: number) {
  const phase = random(seed)() * 6
  return (u: number, v: number) => {
    const a = 1 - u * u, b = 1 - v * v
    let y = -sag * (.45 * a + .45 * b + .1 * a * b)
    for (const cu of [-1, 1]) for (const cv of [-1, 1]) {
      const reach = Math.hypot(u - cu, v - cv), angle = Math.atan2(Math.abs(v - cv), Math.abs(u - cu))
      y += .014 * Math.sin(angle * 13 + phase + cu * 2 + cv) * Math.min(1, reach * 5) * Math.max(0, 1 - reach / 1.2)
    }
    y += .004 * Math.sin(u * 11 + v * 7 + phase) * Math.sin(v * 13 - u * 5) * (a + b) / 2
    y += .012 * Math.sin((u - v) * 7 + phase) * Math.max(u * u * b, v * v * a)
    return new T.Vector3(u * w / 2 * (1 - .09 * b * u * u), y, -v * d / 2 * (1 - .09 * a * v * v))
  }
}

// A cloth surface from a function of u and v.
function cloth(at: (u: number, v: number) => T.Vector3, material: T.Material) {
  const shape = new T.PlaneGeometry(2, 2, 64, 64), points = shape.attributes.position
  for (let i = 0; i < points.count; i++) {
    const p = at(points.getX(i), points.getY(i))
    points.setXYZ(i, p.x, p.y, p.z)
  }
  shape.computeVertexNormals()
  return new T.Mesh(shape, material)
}

// The rolled hem, which gives the sheet its outline against the light.
function hem(at: (u: number, v: number) => T.Vector3, radius: number, material: T.Material) {
  const round: T.Vector3[] = []
  for (const [u0, v0, u1, v1] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]])
    for (let i = 0; i < 32; i++) round.push(at(u0 + (u1 - u0) * i / 32, v0 + (v1 - v0) * i / 32))
  return new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(round, true), 256, radius, 5, true), material)
}

// Loose yarns hanging from a torn edge of sacking.
function fray(g: T.Object3D, at: (u: number, v: number) => T.Vector3, seed: number, yarn: T.Material) {
  const r = random(seed)
  for (let i = 0; i < 70; i++) {
    const side = r() < .5 ? -1 : 1, along = r() * 1.9 - .95
    const p = i % 2 ? at(along, side) : at(side, along), drop = .008 + r() ** 2 * .045
    wire(g, [[p.x, p.y, p.z], [p.x + (r() - .5) * .006, p.y - drop * .6, p.z + (r() - .5) * .006], [p.x + (r() - .5) * .014, p.y - drop, p.z + (r() - .5) * .014]], .0009, yarn)
  }
}

// A screw eye in the ceiling: washer, shank and ring. The ring's foot is at CEILING - .039.
function hook(g: T.Object3D, x: number, z: number, iron: T.Material) {
  rod(g, [x, CEILING - .006, z], [x, CEILING - .001, z], .013, iron, 10)
  rod(g, [x, CEILING - .015, z], [x, CEILING - .006, z], .0032, iron, 8)
  place(g, new T.Mesh(new T.TorusGeometry(.0105, .0028, 6, 16), iron), x, CEILING - .0278, z, .5)
}

// A sheet in place. Each corner is gathered into a knot, with an ear of stuff left over, and a cord takes it up
// to its own hook.
function slung(g: T.Object3D, [x, y, z]: Point, w: number, d: number, sag: number, seed: number, material: T.Material, cord: T.Material, iron: T.Material, film = false) {
  const shape = hung(w, d, sag, seed)
  const at = (u: number, v: number) => shape(u, v).add(new T.Vector3(x, y, z))
  g.add(cloth(at, material), hem(at, film ? .0018 : .0038, material))
  for (const e of [-1, 1]) for (const f of [-1, 1]) {
    const cx = x + e * w / 2, cz = z + f * d / 2, hx = cx + e * .05, hz = cz + f * .06, top = CEILING - .039
    const out = new T.Vector3(e, -.5, f).normalize()
    const ear = place(g, new T.Mesh(new T.ConeGeometry(.01, .04, 7, 3), material), cx + out.x * .022, y + out.y * .022, cz + out.z * .022)
    ear.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), out)
    place(g, new T.Mesh(new T.SphereGeometry(.012, 10, 8), material), cx, y, cz)
    wire(g, [[cx, y, cz], [(cx + hx) / 2 + e * .006, (y + top) / 2, (cz + hz) / 2], [hx, top, hz]], .0028, cord)
    // Turns of cord round the gathered corner and above the knot at the ring.
    const up = new T.Vector3(hx - cx, top - y, hz - cz).normalize()
    for (const [from, k] of [[0, .012], [0, .019], [1, -.008], [1, -.015]]) {
      const turn = place(g, new T.Mesh(new T.TorusGeometry(.0045, .0022, 5, 10), cord),
        (from ? hx : cx) + up.x * k, (from ? top : y) + up.y * k, (from ? hz : cz) + up.z * k)
      turn.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), up)
    }
    // The tail of the knot.
    wire(g, [[hx, top - .006, hz], [hx + e * .009, top - .022, hz], [hx + e * .011, top - .05, hz + f * .004]], .0018, cord)
    hook(g, hx, hz, iron)
  }
  return at
}

export function packingPlastic(g: T.Object3D, left: number, right: number) {
  const r = random(363), film = skin('film', 1), sacking = skin('sacking', 2), stripes = skin('stripes', 3)
  const cord = glossy({ color: '#8a7448' }, .05), iron = glossy({ color: '#3a342c' }, .35)
  const yarn = new T.MeshStandardMaterial({ color: '#8a7350', roughness: .96 })
  const water = glossy({ color: '#565448' }, .55)

  slung(g, [-.9, 2.18, -1.92], .9, .9, .13, 3, stripes, cord, iron)
  const clear = [
    slung(g, [-.78, 2.24, -2.78], .8, .76, .12, 5, film, cord, iron, true),
    slung(g, [.06, 2.36, -1.75], .8, .76, .11, 13, film, cord, iron, true),
  ]
  // Drops hanging under the bellies of the clear sheets.
  for (const at of clear) for (let i = 0; i < 14; i++) {
    const p = at((r() - .5) * .7, (r() - .5) * .7)
    place(g, new T.Mesh(new T.SphereGeometry(.0024 + r() * .0018, 8, 6), water), p.x, p.y - .005, p.z).scale.y = 1.35
  }
  fray(g, slung(g, [-.98, 2.24, -3.62], .7, .8, .11, 9, sacking, cord, iron), 909, yarn)

  // A length of sacking hung on two nails against the partition, gathered into upright folds.
  const drape = (u: number, v: number) => {
    const down = (1 - v) / 2
    return new T.Vector3(
      left + .058 + .03 * (.5 + .5 * Math.sin(u * 10 + down * 2.4)) * Math.min(1, down * 3 + (1 - u * u) * .5),
      1.9 - down * .8 - .06 * (1 - u * u) * (1 - down) + .022 * Math.sin(u * 7 + 1) * down,
      -1.33 - u * .2 * (1 - .12 * Math.sin(down * Math.PI)))
  }
  g.add(cloth(drape, sacking), hem(drape, .0032, sacking))
  fray(g, drape, 911, yarn)
  for (const u of [-1, 1]) {
    const p = drape(u, 1)
    rod(g, [left + .02, p.y, p.z], [p.x + .006, p.y + .003, p.z], .0038, iron, 7)
    rod(g, [p.x + .006, p.y + .003, p.z], [p.x + .009, p.y + .0032, p.z], .0085, iron, 10)
  }

  // Bamboo poles from wall to wall, their nodes and the turns of cord that hold them.
  const bamboo = glossy({ color: '#7a5c2e' }, .25), node = glossy({ color: '#3e2c14' }, .2)
  for (const [z, y] of [[-1.4, 2.12], [-2.2, 2.2], [-3.1, 2.3]] as const) {
    rod(g, [left, y, z], [right, y + .08, z], .018, bamboo, 12)
    for (let t = .12; t < 1; t += .19) rod(g, [left + (right - left) * t, y + .08 * t, z], [left + (right - left) * t + .012, y + .08 * t + .0004, z], .021, node, 12)
    for (const t of [.03, .97]) for (let k = 0; k < 3; k++) place(g, new T.Mesh(new T.TorusGeometry(.022, .0035, 5, 14), node), left + (right - left) * t + k * .009, y + .08 * t, z, Math.PI / 2)
  }
  // Old flex and wire criss-crossing above it all, each end held by a cleat on the ceiling.
  for (let i = 0; i < 16; i++) {
    const a: Point = [left + .04 + r() * 1.9, CEILING - .012, -1 - r() * 2.6]
    const b: Point = [left + .2 + r() * 1.7, 2.44 + r() * .08, -1.2 - r() * 2.4]
    const c: Point = [left + .04 + r() * 1.9, CEILING - .012, -1.5 - r() * 2]
    wire(g, [a, b, c], .0022 + r() * .002, '#17130e')
    for (const end of [a, c]) box(g, [end[0], CEILING - .005, end[2]], [.022, .008, .012], iron)
  }

  // The boxed beam: three boards nailed up, their ends uneven, and a brace under it.
  const wood = [reclaimed(5), reclaimed(2), reclaimed(1)]
  box(g, [.08, 2.0, -3.0], [.82, .022, .5], wood[0])
  for (const [z, long, k] of [[-2.76, .8, 1], [-3.24, .84, 2]] as const) box(g, [.08, 2.1, z], [long, .2, .024], wood[k])
  for (const x of [-.28, .1, .46]) for (const z of [-2.746, -3.254]) rod(g, [x, 2.03, z], [x, 2.03, z + (z > -3 ? .004 : -.004)], .006, node, 6)
  box(g, [.42, 1.965, -2.75], [.56, .038, .09], wood[2]).rotation.z = -.35

  // A short rack pole under the striped sheet, on a nail at the wall and a cord at its free end, with sacking
  // bundles lashed beneath it.
  const rack = { y: 1.99, z: -2.1, from: left + .038, to: -.38 }
  rod(g, [rack.from, rack.y, rack.z], [rack.to, rack.y, rack.z], .014, bamboo, 12)
  rod(g, [left + .02, rack.y - .019, rack.z], [left + .075, rack.y - .019, rack.z], .0042, iron, 7)
  hook(g, rack.to - .02, rack.z, iron)
  wire(g, [[rack.to - .02, rack.y + .016, rack.z], [rack.to - .02, CEILING - .039, rack.z]], .0028, cord)
  const loop = (x: number) => place(g, new T.Mesh(new T.TorusGeometry(.0175, .0035, 6, 16), cord), x, rack.y, rack.z, Math.PI / 2)
  loop(rack.to - .02)
  for (const [x, size, yaw, seed] of [[-1.2, .1, .25, 91], [-.89, .095, -.3, 92], [-.6, .082, .15, 93]]) {
    bundle(g, x, rack.y - .022, rack.z, size, yaw, seed, sacking, cord)
    for (const e of [-.03, .03]) loop(x + e)
  }
}

// A lumpy roll of rags in sacking, cross-tied; the cords bite into the same surface the cloth follows. It hangs
// with its highest point under 'roof', taken up by two lashings.
function bundle(g: T.Object3D, x: number, roof: number, z: number, size: number, yaw: number, seed: number, cloth: T.Material, cord: T.Material) {
  const lump = (d: T.Vector3) => {
    d.normalize()
    const k = 1 + .14 * Math.sin(d.x * 4 + seed) * Math.sin(d.y * 5 + d.z * 3) + .09 * Math.sin(d.z * 7 - d.x * 5 + seed) + .05 * Math.sin(d.y * 13 + d.x * 11)
    const tie = 1 - .13 * Math.exp(-((d.x * 6) ** 2)) - .11 * Math.exp(-((d.z * 6) ** 2))
    // Creases dragged towards the ties.
    const crease = 1 + .018 * Math.sin(Math.atan2(d.z, d.y) * 17 + d.x * 6 + seed) * (1 - Math.abs(d.x))
    return new T.Vector3(d.x * 1.25, d.y * .82, d.z).multiplyScalar(size * k * tie * crease)
  }
  const shape = new T.SphereGeometry(1, 56, 40), at = shape.attributes.position, d = new T.Vector3()
  for (let i = 0; i < at.count; i++) {
    const p = lump(d.fromBufferAttribute(at, i))
    at.setXYZ(i, p.x, p.y, p.z)
  }
  shape.computeVertexNormals()
  shape.computeBoundingBox()
  const made = place(g, new T.Group(), x, roof - shape.boundingBox!.max.y - .006, z, yaw)
  made.add(new T.Mesh(shape, cloth))
  for (const across of [true, false]) {
    const points: Point[] = []
    for (let i = 0; i <= 32; i++) {
      const a = i / 32 * Math.PI * 2, p = lump(new T.Vector3(across ? 0 : Math.cos(a), Math.sin(a), across ? Math.cos(a) : 0)).multiplyScalar(1.015)
      points.push([p.x, p.y, p.z])
    }
    wire(made, points, .0042, cord)
  }
  // The neck of the sack, twisted up and tied off at one end.
  const end = lump(new T.Vector3(1, .15, 0))
  const neck = place(made, new T.Mesh(new T.CylinderGeometry(size * .2, size * .07, size * .3, 11, 2, true), cloth), end.x + size * .1, end.y, end.z)
  neck.rotation.z = Math.PI / 2
  place(made, new T.Mesh(new T.TorusGeometry(size * .085, .0032, 5, 12), cord), end.x + size * .23, end.y, end.z, Math.PI / 2)
  for (const e of [-.03, .03]) {
    const foot = lump(new T.Vector3(e / size, 1, 0)).applyAxisAngle(new T.Vector3(0, 1, 0), yaw).add(made.position)
    wire(g, [[foot.x, foot.y, foot.z], [x + e, roof + .006, z - .012]], .0034, cord)
  }
}
