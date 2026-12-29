import * as T from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { random, rod, wire, type XYZ } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// A porcelain cut-out (rewireable fuse) on a timber block, with the lead that feeds it and two tails to the drop.
// Built facing +x with its back on the wall at x = 0 and its middle at the origin. The pattern (a base with deep
// terminal hoods and a bridge carrier with a finger grip), its sizes and its wear are inferred; no reference shows it.
export type CutOut = {
  // Where the two tails finish, from the middle of the block.
  to: XYZ
  // How far above the middle of the block the supply lead goes back into the wall, through a porcelain bush.
  rise: number
  // How far a short tail may swing sideways. Keep it small where an insulator stands close beside.
  swing?: number
  // A pulled carrier leaves the brass contacts and a strand of fuse wire showing.
  pulled?: boolean
  seed: number
}

// The porcelain and timber pictures are laid once across the whole fitting, so dirt lies where it would settle.
const FACE = { porcelain: [.09, .18], timber: [.12, .19] } as const

// Old glazed porcelain: cream, fine crazing, soot gathered to the ends, a thumbed grip and chips to the biscuit.
// 'rough' draws the matching shine: the glaze stays glossy where it is clean.
function glazePicture(rough: boolean) {
  const r = random(1958)
  const map = canvasMap(256, 512, c => {
    c.fillStyle = rough ? '#343434' : '#d6d1bf'; c.fillRect(0, 0, 256, 512)
    const blot = (x: number, y: number, size: number, color: string) => {
      const soft = c.createRadialGradient(x, y, 0, x, y, size)
      soft.addColorStop(0, color); soft.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'))
      c.fillStyle = soft; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    const dirt = (a: number) => rough ? `rgba(170,170,170,${a})` : `rgba(82,66,42,${a})`
    for (let i = 0; i < 60; i++) blot(r() * 256, r() * 512, 10 + r() * 46, dirt(.05 + r() * .12))
    // Soot along the foot and the head, and round the edges.
    for (let i = 0; i < 70; i++) blot(r() * 256, i % 3 ? 512 - r() * r() * 110 : r() * r() * 70, 8 + r() * 30, dirt(.1 + r() * .18))
    for (let i = 0; i < 80; i++) blot(i % 2 ? 18 + r() * 24 : 238 - r() * 24, r() * 512, 6 + r() * 16, dirt(.08 + r() * .16))
    // Fly specks and paint flecks.
    for (let i = 0; i < 420; i++) {
      c.fillStyle = dirt(.2 + r() * .55)
      c.beginPath(); c.arc(r() * 256, r() * 512, .4 + r() * r() * 1.9, 0, 7); c.fill()
    }
    // Crazing: thin, wandering and broken.
    c.strokeStyle = rough ? 'rgba(150,150,150,.5)' : 'rgba(96,76,48,.36)'; c.lineWidth = .8
    for (let i = 0; i < 70; i++) {
      let x = r() * 256, y = r() * 512, way = r() * 7
      c.beginPath(); c.moveTo(x, y)
      for (let k = 0; k < 7; k++) { way += (r() - .5) * 1.5; c.lineTo(x += Math.cos(way) * 7, y += Math.sin(way) * 7) }
      c.stroke()
    }
    // Chips off the corners of the hoods, down to the unglazed body.
    for (const [x, y] of [[40, 58], [214, 446], [52, 470], [206, 170]]) {
      c.fillStyle = rough ? '#e6e6e6' : '#8f7d5e'
      c.beginPath()
      for (let k = 0; k < 9; k++) {
        const a = k / 9 * Math.PI * 2, d = 4 + r() * 9
        c[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, y + Math.sin(a) * d * .8)
      }
      c.fill()
    }
  })
  if (rough) map.colorSpace = T.NoColorSpace
  return map
}
let glaze: T.MeshStandardMaterial | undefined
// The same glaze serves the insulators on the lane walls.
export const porcelainGlaze = () =>
  glaze ??= new T.MeshStandardMaterial({ map: glazePicture(false), roughnessMap: glazePicture(true), roughness: .9 })

function finishes() {
  const r = random(1959)
  const timber = canvasMap(256, 384, c => {
    c.fillStyle = '#4e321e'; c.fillRect(0, 0, 256, 384)
    // Grain runs up the board, bending round a knot.
    for (let i = 0; i < 130; i++) {
      let x = r() * 256
      c.strokeStyle = r() < .65 ? `rgba(24,13,6,${.18 + r() * .4})` : `rgba(160,116,72,${.1 + r() * .25})`
      c.lineWidth = .6 + r() * r() * 3
      c.beginPath(); c.moveTo(x, 0)
      for (let y = 24; y <= 408; y += 24) {
        const near = Math.exp(-(((y - 270) / 45) ** 2)) * Math.exp(-(((x - 46) / 40) ** 2))
        c.lineTo(x += (r() - .5) * 3 + (x > 46 ? 9 : -9) * near * (y < 270 ? 1 : -1), y)
      }
      c.stroke()
    }
    for (let k = 4; k > 0; k--) {
      c.fillStyle = k % 2 ? '#24140a' : '#4a2d18'
      c.beginPath(); c.ellipse(46, 270, k * 2.4, k * 4.4, 0, 0, 7); c.fill()
    }
    // Varnish rubbed pale along the arrises, soot at the head, damp at the foot, plaster splashes.
    for (let i = 0; i < 240; i++) {
      c.fillStyle = `rgba(170,140,100,${.12 + r() * .4})`
      const along = r(), in_ = r() * r() * 11
      if (i % 2) c.fillRect(i % 4 === 1 ? in_ : 256 - in_, along * 384, 1 + r() * 2, 2 + r() * 12)
      else c.fillRect(along * 256, i % 4 ? in_ : 384 - in_, 2 + r() * 12, 1 + r() * 2)
    }
    for (const [y, color] of [[0, '20,16,12'], [384, '30,20,10']] as const) {
      const fade = c.createLinearGradient(0, y, 0, y ? 290 : 80)
      fade.addColorStop(0, `rgba(${color},.6)`); fade.addColorStop(1, `rgba(${color},0)`)
      c.fillStyle = fade; c.fillRect(0, y ? 290 : 0, 256, 94)
    }
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(178,168,146,${r() * .35})`; c.fillRect(r() * 256, r() * 384, .5 + r() * r() * 5, .5 + r() * 2) }
  })
  // Damp off the block: brown runs that fade down the wall, ringed with soot where the box sits.
  const runs = canvasMap(128, 256, c => {
    for (let i = 0; i < 26; i++) {
      const x = 28 + r() * 70, long = 50 + r() * 190, run = c.createLinearGradient(0, 40, 0, 40 + long)
      run.addColorStop(0, `rgba(74,45,22,${.18 + r() * .3})`); run.addColorStop(1, 'rgba(74,45,22,0)')
      c.fillStyle = run; c.fillRect(x, 40, 1 + r() * 5, long)
    }
    const soot = c.createRadialGradient(64, 56, 10, 64, 56, 62)
    soot.addColorStop(0, 'rgba(24,19,13,.55)'); soot.addColorStop(1, 'rgba(24,19,13,0)')
    c.fillStyle = soot; c.fillRect(0, 0, 128, 128)
  })
  // Cotton braid over rubber: a fine weave, greyed with dust in patches.
  const braid = canvasMap(128, 64, c => {
    c.fillStyle = '#b4b4b4'; c.fillRect(0, 0, 128, 64)
    for (let x = -64; x < 128; x += 8) for (const way of [-1, 1]) {
      c.strokeStyle = way > 0 ? 'rgba(40,40,40,.5)' : 'rgba(255,255,255,.4)'; c.lineWidth = 2
      c.beginPath(); c.moveTo(x, way > 0 ? 0 : 64); c.lineTo(x + 64, way > 0 ? 64 : 0); c.stroke()
    }
    for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(255,244,214,${r() * .35})`; c.fillRect(r() * 128, r() * 64, 2 + r() * 14, 1 + r() * 6) }
  })
  const cable = (color: string) => new T.MeshStandardMaterial({ color, map: braid, bumpMap: braid, bumpScale: .6, roughness: .55 })
  const porcelain = porcelainGlaze().clone()
  porcelain.vertexColors = true
  return {
    porcelain,
    timber: new T.MeshStandardMaterial({ map: timber, bumpMap: timber, bumpScale: .8, roughness: .5, vertexColors: true }),
    brass: new T.MeshStandardMaterial({ color: '#94773c', roughness: .38, metalness: .8 }),
    iron: new T.MeshStandardMaterial({ color: '#5d3d29', roughness: .7, metalness: .45 }),
    hollow: new T.MeshStandardMaterial({ color: '#15120e', roughness: .9 }),
    stain: new T.MeshStandardMaterial({ map: runs, transparent: true, depthWrite: false, roughness: 1 }),
    rubber: new T.MeshStandardMaterial({ color: '#342e28', roughness: .68, vertexColors: true }),
    black: cable('#3d3a35'),
    red: cable('#85463a'),
  }
}
let made: ReturnType<typeof finishes> | undefined

// Crease the normals, lay the picture across the whole face and grey the ledges where dust lies.
function weather(shape: T.BufferGeometry, [wide, tall]: readonly [number, number]) {
  const geometry = toCreasedNormals(shape, .9)
  const { position, normal, uv } = geometry.attributes
  const color = new Float32Array(position.count * 3)
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), side = Math.abs(normal.getZ(i)) > .6
    uv.setXY(i, (position.getZ(i) + (side ? x : 0)) / wide + .5, position.getY(i) / tall + .5)
    const up = Math.max(0, normal.getY(i)), under = Math.max(0, -normal.getY(i))
    color.set([1 - up * .42 - under * .2, 1 - up * .47 - under * .22, 1 - up * .56 - under * .25], i * 3)
  }
  geometry.setAttribute('color', new T.BufferAttribute(color, 3))
  return geometry
}

// A rounded block standing out from the wall between x = back and x = back + deep, with eased edges.
// 'wells' are round holes right through it, at [z, y from its middle].
function slab(g: T.Object3D, back: number, deep: number, wide: number, tall: number, corner: number,
  material: T.Material, y = 0, wells: [number, number][] = [], face: readonly [number, number] = FACE.porcelain) {
  const bevel = Math.min(.0042, deep / 4), w = wide / 2 - bevel, h = tall / 2 - bevel, c = Math.min(corner, w, h)
  const s = new T.Shape()
  s.moveTo(-w + c, -h)
  s.lineTo(w - c, -h); s.quadraticCurveTo(w, -h, w, -h + c)
  s.lineTo(w, h - c); s.quadraticCurveTo(w, h, w - c, h)
  s.lineTo(-w + c, h); s.quadraticCurveTo(-w, h, -w, h - c)
  s.lineTo(-w, -h + c); s.quadraticCurveTo(-w, -h, -w + c, -h)
  // The shape's own x turns to -z.
  for (const [z, at] of wells) s.holes.push(new T.Path().absarc(-z, at, .0125, 0, Math.PI * 2, true))
  const shape = new T.ExtrudeGeometry(s, { depth: deep - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 8 })
  shape.rotateY(Math.PI / 2)
  shape.translate(back + bevel, y, 0)
  g.add(new T.Mesh(weather(shape, face), material))
}

// The same from a side outline of [x, y] points, run across the fitting: it gives the carrier its profile.
function moulded(g: T.Object3D, outline: [number, number][], wide: number, material: T.Material) {
  const bevel = .0028
  const s = new T.Shape(outline.map(([x, y]) => new T.Vector2(x, y)))
  const shape = new T.ExtrudeGeometry(s, { depth: wide - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 3 })
  shape.translate(0, 0, bevel - wide / 2)
  g.add(new T.Mesh(weather(shape, FACE.porcelain), material))
}

// A domed, slotted screw head seated on a face at x.
function screw(g: T.Object3D, x: number, y: number, z: number, turn: number, head: T.Material, slot: T.Material) {
  const dome = new T.LatheGeometry([[0, -.001], [.0058, -.001], [.0056, .0016], [.0042, .0032], [.002, .004], [0, .0042]]
    .map(([r, h]) => new T.Vector2(r, h)), 16)
  dome.rotateZ(-Math.PI / 2)
  const mesh = new T.Mesh(toCreasedNormals(dome, .9), head)
  mesh.position.set(x, y, z)
  g.add(mesh)
  const cut = new T.Mesh(new T.BoxGeometry(.0016, .0017, .0096), slot)
  cut.position.set(x + .0039, y, z)
  cut.rotation.x = turn
  g.add(cut)
}

// A rolled lip against the hood, a narrower neck and a worn rim around the braid.
// The bore stays clear of the straight first length of cable.
function ferrule(g: T.Group, end: number, z: number, radius: number, rubber: T.Material) {
  const bore = radius + .0003
  const profile = [
    [bore, 0], [.009, 0], [.0098, .0008], [.0098, .0026], [.009, .0035],
    [.0081, .0038], [.0076, .011], [.0079, .0116], [.0079, .013], [.0072, .0137],
    [bore, .0137], [bore, 0],
  ]
  const shape = new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), 16)
  const { position } = shape.attributes
  const colors = []
  for (let i = 0; i < position.count; i++) {
    const h = position.getY(i)
    const dust = h < .0037 ? .52 : h < .0115 ? .8 : 1.25 + .24 * Math.sin(i * 13 + z * 400)
    colors.push(dust, dust, dust * .94)
  }
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const sleeve = new T.Mesh(shape, rubber)
  sleeve.position.set(.0535, end * .0722, z)
  if (end < 0) sleeve.rotation.x = Math.PI
  g.add(sleeve)
}

// Bend one length of iron around the lead and take both legs back to the plaster.
function staple(g: T.Group, y: number, z: number, iron: T.Material) {
  const path = new T.CurvePath<T.Vector3>()
  const foot = (side: number) => new T.Vector3(.0005, y, z + side * .0083)
  const arch = Array.from({ length: 9 }, (_, i) => {
    const a = i * Math.PI / 8
    return new T.Vector3(.011 + .0083 * Math.sin(a), y, z + .0083 * Math.cos(a))
  })
  path.add(new T.LineCurve3(foot(1), arch[0]))
  path.add(new T.CatmullRomCurve3(arch))
  path.add(new T.LineCurve3(arch[8], foot(-1)))
  g.add(new T.Mesh(new T.TubeGeometry(path, 20, .002, 8), iron))
}

// A braided cable. Its weave is kept to true size along the run.
function cable(g: T.Object3D, points: XYZ[], radius: number, material: T.Material) {
  const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
  const geometry = new T.TubeGeometry(path, points.length * 10, radius, 8)
  const uv = geometry.attributes.uv, turns = path.getLength() / .03
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * turns)
  g.add(new T.Mesh(geometry, material))
}

export function cutOut({ to, rise, swing, pulled = false, seed }: CutOut) {
  const m = made ??= finishes()
  const g = new T.Group(), r = random(seed)

  // The wall under it, stained, then the block it is screwed to.
  const stain = new T.Mesh(new T.PlaneGeometry(.15, .34), m.stain)
  stain.position.set(.002, -.1, 0)
  stain.rotation.y = Math.PI / 2
  g.add(stain)
  slab(g, .003, .02, .12, .19, .008, m.timber, 0, [], FACE.timber)
  for (const y of [-.082, .082]) for (const z of [-.046, .046]) screw(g, .023, y, z, r() * Math.PI, m.iron, m.hollow)

  // The porcelain base, then a hood at each end with its two terminal screws sunk in wells.
  slab(g, .023, .02, .066, .144, .012, m.porcelain)
  for (const end of [-1, 1]) {
    slab(g, .0425, .022, .074, .035, .011, m.porcelain, end * .0545, [[-.018, 0], [.018, 0]])
    // A brass terminal pillar brings each screw up to where a driver reaches it.
    for (const z of [-.018, .018]) {
      rod(g, [.0432, end * .0545, z], [.0555, end * .0545, z], .0068, m.brass, 12)
      screw(g, .0564, end * .0545, z, r() * Math.PI, m.brass, m.hollow)
    }
  }
  if (pulled) {
    // The sprung contacts the carrier pushes into, each a pair of brass leaves.
    for (const y of [-.024, .024]) {
      for (const z of [-.017, -.011, .011, .017]) {
        const leaf = new T.Mesh(new T.BoxGeometry(.018, .013, .0018), m.brass)
        leaf.position.set(.0515, y, z)
        g.add(leaf)
      }
      screw(g, .043, y, 0, r() * Math.PI, m.brass, m.hollow)
    }
    // The blown strand, still under its screw.
    wire(g, [[.047, .024, 0], [.052, .008, .004], [.048, -.004, .009]], .0007, m.brass)
  } else {
    // The pull-out carrier: a bridge with a shoulder at each end and an arched grip to get a finger under.
    moulded(g, [[.043, -.0345], [.058, -.0345], [.064, -.029], [.064, .029], [.058, .0345], [.043, .0345]], .054, m.porcelain)
    moulded(g, [[.061, -.025], [.072, -.023], [.083, -.015], [.087, 0], [.083, .015], [.072, .023], [.061, .025],
      [.061, .014], [.071, .011], [.075, 0], [.071, -.011], [.061, -.014]], .03, m.porcelain)
  }

  // The supply lead: out of the head, over to the wall, up under iron staples and in through a porcelain bush.
  const side = r() < .5 ? -1 : 1, mouth = rise + .024, long = rise > .25
  const runZ = side * .01
  ferrule(g, 1, 0, .006, m.rubber)
  cable(g, [
    [.0535, .0722, 0], [.0535, .087, 0], [.0535, .095, 0], [.045, .109, side * .002],
    [.02, .119, side * .008], [.011, .132, runZ], [.011, .137, runZ],
    [.011, rise - .014, runZ], [.011, rise - .009, runZ], [.023, mouth - .016, runZ],
    [.022, mouth - .007, runZ], [.016, mouth - .001, runZ], [.01, mouth, runZ], [.001, mouth, runZ],
  ], .006, m.black)
  for (const y of long ? [.15, rise * .82] : [.141]) staple(g, y, runZ, m.iron)
  const flange = new T.LatheGeometry([[.0075, .001], [.0185, .001], [.0185, .004], [.015, .0085], [.0095, .01], [.0075, .007], [.0075, .001]]
    .map(([r, h]) => new T.Vector2(r, h)), 20)
  flange.rotateZ(-Math.PI / 2)
  const bush = new T.Mesh(weather(flange, FACE.porcelain), m.porcelain)
  bush.position.set(0, mouth, runZ)
  g.add(bush)
  // Two tails from the foot, each with its own slack, into the head of the drop or the top of a cabinet.
  const [x, y, z] = to, loose = y > -.4, tight = swing === 0
  for (const [i, s] of [-1, 1].entries()) {
    const startZ = s * .018
    ferrule(g, -1, startZ, .0052, m.rubber)
    const points: XYZ[] = [[.0535, -.0722, startZ], [.0535, -.087, startZ], [.0535, -.1, startZ]]
    // A long fall keeps to the wall; a short one loops freely.
    if (!loose) for (const t of [.25, .5, .75]) points.push([.012 + r() * .006, -.1 + (y + .1) * t, s * .016 + z * t + (r() - .5) * .02])
    else points.push([x * .45 + .03 + r() * .025, y * .6 - r() * .03, z + s * (tight ? .0155 : .0175 + r() * (swing ?? .02))])
    // Into the head from above, one each side of the iron arm that carries the drop.
    if (loose) points.push([x - .012, y + .045, z + s * (tight ? .0155 : .023)], [x, y - .012, z + s * (tight ? .0155 : .02)])
    else points.push([x, y + .04, z + s * .008], [x, y + .024, z + s * .008], [x, y, z + s * .008])
    cable(g, points, .0052, i ? m.red : m.black)
  }
  // Three turns of tape around the pair. The oval bore clears both jackets.
  if (!loose) {
    const profile = [[.008, .001], [.009, .001]]
    for (const h of [.001, .007, .013]) profile.push([.0095, h + .001], [.0093, h + .0055], [.009, h + .006])
    profile.push([.008, .019], [.008, .001])
    const wrap = new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), 24)
    wrap.scale(1, 1, 2)
    const tape = new T.Mesh(wrap, m.hollow)
    tape.position.set(x, y, z)
    g.add(tape)
  }
  return g
}
