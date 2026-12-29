import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { bakedMap } from '../../../materials/pbr/maps'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

// Pressed tea as a provisions shop keeps it: .15 x .041 x .1 bricks in folded paper, one unwrapped to show the
// leaf, and small upright paper parcels of fragrant tea. All stand on y = 0 with their faces toward +Z.

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

type XYZ = [number, number, number]
// Half sizes of the wrapped brick before its faces swell, the swell itself and the radius of its edges.
const HALF: XYZ = [.075, .01925, .05], SWELL = .0012, EDGE = .004

let prints: T.Material[] | undefined, paper: T.Material, wear: T.Material, leaf: T.Material

function materials() {
  if (prints) return
  const art = new T.MeshLambertMaterial({ map: bakedMap(maps, 'tea-wrappers', true) })
  // The same wrapper, yellowed by different amounts, so a stack does not read as copies.
  prints = ['#ffffff', '#e6d5b2', '#f3e6cc', '#d3bf9c'].map(tone => {
    const made = art.clone()
    made.color.set(tone)
    return made
  })

  // Coarse wrapping paper: fibres, foxing and the creases of folding.
  const grain = canvasMap(256, 256, c => {
    const r = random(2711)
    c.fillStyle = '#ece6da'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 2600; i++) {
      c.strokeStyle = i % 2 ? '#8a744c38' : '#ffffff55'
      c.lineWidth = .7
      const x = r() * 256, y = r() * 256, a = r() * 6.3, long = 2 + r() * 7
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * long, y + Math.sin(a) * long); c.stroke()
    }
    for (let i = 0; i < 60; i++) {
      c.fillStyle = `rgba(120,78,30,${.08 + r() * .22})`
      c.beginPath(); c.arc(r() * 256, r() * 256, .8 + r() ** 3 * 6, 0, 7); c.fill()
    }
    for (let i = 0; i < 14; i++) crease(c, r, r() * 256, r() * 256, 20 + r() * 80)
  })
  paper = new T.MeshStandardMaterial({ color: '#b99d64', map: grain, bumpMap: grain, bumpScale: 1.2, roughness: .86 })

  // Handling wear laid over the print, four different cells in one sheet.
  const marks = canvasMap(512, 512, c => {
    const r = random(9043)
    for (let cell = 0; cell < 4; cell++) {
      c.save()
      c.translate((cell % 2) * 256, Math.floor(cell / 2) * 256)
      c.beginPath(); c.rect(0, 0, 256, 256); c.clip()
      // Damp has left a tide mark on some.
      for (let i = 0; i < 1 + cell % 3; i++) {
        const x = r() * 256, y = r() * 256, wide = 22 + r() * 42
        c.fillStyle = '#6b451c2e'
        c.strokeStyle = '#59361466'
        c.lineWidth = 1.5
        c.beginPath()
        for (let k = 0; k <= 16; k++) {
          const a = k / 16 * 6.283, d = wide * (.75 + r() * .35)
          c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * .7)
        }
        c.closePath(); c.fill(); c.stroke()
      }
      for (let i = 0; i < 90; i++) {
        c.fillStyle = `rgba(70,45,18,${.1 + r() * .35})`
        c.beginPath(); c.arc(r() * 256, r() * 256, .5 + r() ** 3 * 4, 0, 7); c.fill()
      }
      for (let i = 0; i < 5; i++) crease(c, r, r() * 256, r() * 256, 30 + r() * 120)
      // Edges rubbed pale where the bricks slide against each other.
      for (let i = 0; i < 260; i++) {
        const along = r() * 256, inset = r() ** 2 * 9, side = i % 4
        const x = side < 2 ? along : side === 2 ? inset : 256 - inset
        const y = side > 1 ? along : side === 0 ? inset : 256 - inset
        c.fillStyle = `rgba(232,216,180,${.15 + r() * .5})`
        c.fillRect(x - 3, y - 1.5, 2 + r() * 7, 1 + r() * 3)
      }
      c.restore()
    }
  })
  wear = new T.MeshLambertMaterial({ map: marks, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })

  // Whole and broken leaf pressed flat into one another.
  const pressed = canvasMap(256, 192, c => {
    const r = random(515)
    c.fillStyle = '#1e140b'
    c.fillRect(0, 0, 256, 192)
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = ['#3c2814', '#52391a', '#2c2410', '#6a4a22', '#241a0c'][i % 5]
      c.beginPath(); c.ellipse(r() * 256, r() * 192, 3 + r() * 11, 1 + r() * 3, r() * 3.2, 0, 7); c.fill()
    }
    // Pale stalks show among the dark leaf.
    for (let i = 0; i < 90; i++) {
      c.strokeStyle = i % 3 ? '#8a6834' : '#a5834a'
      c.lineWidth = .8 + r()
      const x = r() * 256, y = r() * 192, a = r() * 6.3
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * (5 + r() * 12), y + Math.sin(a) * (5 + r() * 12)); c.stroke()
    }
  })
  leaf = new T.MeshStandardMaterial({ map: pressed, bumpMap: pressed, bumpScale: 3, roughness: .7 })
}

// A crease catches light on one side and holds dirt on the other.
function crease(c: CanvasRenderingContext2D, r: () => number, x: number, y: number, long: number) {
  const a = r() * 6.3, mid = (r() - .5) * 8
  const to = [x + Math.cos(a) * long, y + Math.sin(a) * long]
  for (const [shift, tone] of [[0, '#5a3c1c55'], [1.5, '#fff6e070']] as const) {
    c.strokeStyle = tone
    c.lineWidth = 1.3
    c.beginPath(); c.moveTo(x, y + shift)
    c.quadraticCurveTo((x + to[0]) / 2 + mid, (y + to[1]) / 2 - mid + shift, to[0], to[1] + shift)
    c.stroke()
  }
}

// Paper stretched over pressed tea bellies out in the middle of each face. The shift is continuous over the
// whole surface, so the print laid on the paper follows it exactly.
function swell(geometry: T.BufferGeometry) {
  const at = geometry.attributes.position, p = [0, 0, 0]
  for (let i = 0; i < at.count; i++) {
    p[0] = at.getX(i); p[1] = at.getY(i); p[2] = at.getZ(i)
    const u = p.map((v, k) => T.MathUtils.clamp(v / HALF[k], -1, 1))
    for (let k = 0; k < 3; k++) p[k] += SWELL * u[k] * (1 - u[(k + 1) % 3] ** 2) * (1 - u[(k + 2) % 3] ** 2)
    at.setXYZ(i, p[0], p[1], p[2])
  }
  return geometry
}

// A box with rounded edges and, unlike RoundedBoxGeometry, a grid across its faces that can be shaped.
// `cells` counts the divisions along each axis, six or more; the two outer ones on each side turn the edge.
function rounded(halves: XYZ, edge: number, cells: XYZ) {
  const geometry = new T.BoxGeometry(2, 2, 2, ...cells), at = geometry.attributes.position, normal = geometry.attributes.normal
  const p = new T.Vector3(), core = new T.Vector3()
  for (let i = 0; i < at.count; i++) {
    const unit = [at.getX(i), at.getY(i), at.getZ(i)].map((v, k) => {
      const half = cells[k] / 2, from = Math.abs(v) * half, flat = half - 2, inner = halves[k] - edge
      return Math.sign(v) * (from <= flat ? from / flat * inner : inner + (from - flat) / 2 * edge)
    })
    p.fromArray(unit)
    core.set(...halves.map((h, k) => T.MathUtils.clamp(unit[k], edge - h, h - edge)) as XYZ)
    p.sub(core).normalize()
    normal.setXYZ(i, p.x, p.y, p.z)
    p.multiplyScalar(edge).add(core)
    at.setXYZ(i, p.x, p.y, p.z)
  }
  return geometry
}

// One panel of the picture sheet, as [left, foot, right, top] in texture space.
function panel(w: number, h: number, [u0, v0, u1, v1]: number[], nx = 1, ny = 1) {
  const sheet = new T.PlaneGeometry(w, h, nx, ny), uv = sheet.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0))
  return sheet
}
const FOOT = 172 / 512
const FACE = [0, FOOT, 1, 1], PARCEL = [0, 0, .5, FOOT], END = [.5, 0, 1, FOOT]
// The front edge carries only the foot of the face print, folded over, at the same scale as the top.
const FOLD = [0, FOOT, 1, FOOT + (1 - FOOT) * .34]

function mesh(g: T.Group, geometry: T.BufferGeometry, material: T.Material, x = 0, y = 0, z = 0) {
  const made = new T.Mesh(geometry, material)
  made.position.set(x, y, z)
  g.add(made)
  return made
}

// One of the folded-in corners of the paper on an end: a flat triangle just proud of the print.
function flap(side: number, fold: number) {
  const x = side * (HALF[0] + .0007), h = HALF[1] - .003, w = HALF[2] - .004
  const corners = [[x, -h, fold * w], [x, h, fold * w], [x, 0, fold * w * .34]]
  if (side * fold > 0) corners.reverse()
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(corners.flat(), 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(corners.flatMap(([, y, z]) => [z * 8 + .5, y * 8 + .5]), 2))
  geometry.computeVertexNormals()
  return swell(geometry)
}

export function teaBrick(seed = 0) {
  materials()
  const g = new T.Group(), r = random(seed * 131 + 17)
  r()
  const print = prints![Math.floor(r() * prints!.length)]
  // No two wrappers were cut and pasted quite alike.
  const slip = () => {
    const u = r() * .015, v = r() * .015
    return (from: number[]) => {
      const w = from[2] - from[0], h = from[3] - from[1]
      return [from[0] + u * w, from[1] + v * h, from[2] - (.015 - u) * w, from[3] - (.015 - v) * h]
    }
  }
  const cut = slip()
  // Everything is built about the brick's middle, then lifted so the swollen foot touches y = 0.
  const body = new T.Group()
  body.position.y = HALF[1] + SWELL
  g.add(body)
  mesh(body, swell(rounded(HALF, EDGE, [12, 8, 10])), paper)
  const top = panel(.142, .092, cut(FACE), 10, 8).rotateX(-Math.PI / 2).translate(0, HALF[1] + .0003, 0)
  mesh(body, swell(top), print)
  const front = panel(.14, .03, cut(FOLD), 10, 4).translate(0, 0, HALF[2] + .0003)
  mesh(body, swell(front), print)
  // A different patch of the wear sheet on each face.
  const cell = Math.floor(r() * 4)
  const worn = (n: number) => {
    const u = (n % 2) / 2, v = Math.floor(n / 2) / 2
    return [u, v, u + .5, v + .5]
  }
  mesh(body, swell(panel(.142, .092, worn(cell), 10, 8).rotateX(-Math.PI / 2).translate(0, HALF[1] + .0005, 0)), wear)
  mesh(body, swell(panel(.14, .03, worn((cell + 1) % 4), 10, 4).translate(0, 0, HALF[2] + .0005)), wear)
  for (const s of [-1, 1]) {
    const end = panel(.09, .031, END, 6, 4).rotateY(s * Math.PI / 2).translate(s * (HALF[0] + .0003), 0, 0)
    mesh(body, swell(end), print)
    for (const fold of [-1, 1]) mesh(body, flap(s, fold), paper)
  }
  return g
}

// Breaks up a surface where the brick was prised apart, from `edge` along +X.
function broken(geometry: T.BufferGeometry, edge: number, depth: number) {
  const at = geometry.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    // Depends on position alone, so neighbouring faces stay joined. A slanted snap with loose clumps on it.
    const clump = Math.sin(Math.round(y * 4000) * 12.9898 + Math.round(z * 4000) * 78.233) * 43758.5453
    const rough = Math.sin(z * 95 + 1) * .7 + y * 25 + (clump - Math.floor(clump) - .5) * .8
    const near = T.MathUtils.smoothstep(x, edge - .012, edge)
    at.setXYZ(i, x + depth * rough * near, y, z + depth * .3 * rough * near)
  }
  geometry.computeVertexNormals()
  return geometry
}

// The unprinted side of the wrapper, also visible on loose torn pieces.
export function teaPaper() {
  materials()
  const sheet = paper.clone() as T.MeshStandardMaterial
  sheet.side = T.DoubleSide
  return sheet
}

// The sampling brick: paper opened flat under it, a corner broken off and crumbs left lying.
export function openTeaBrick(seed = 3) {
  materials()
  const g = new T.Group(), r = random(seed)
  const spread = new T.PlaneGeometry(.19, .135, 30, 22), at = spread.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i) / .095, y = at.getY(i) / .0675
    const curl = Math.max(0, Math.max(Math.abs(x), Math.abs(y)) - .7) * (.022 + .007 * Math.sin(x * 4 + y * 3) + .004 * Math.sin(x * 11 - y * 8))
    // The folds that wrapped the brick stay in the paper as ridges.
    const ridge = Math.max(0, 1 - Math.abs(Math.abs(x) - .62) * 14) + Math.max(0, 1 - Math.abs(Math.abs(y) - .66) * 11)
    at.setZ(i, curl + .0009 * ridge)
  }
  spread.computeVertexNormals()
  mesh(g, spread.rotateX(-Math.PI / 2), teaPaper(), 0, .0006)
  // The block rests on the paper; its far end is ragged.
  const block = rounded([.054, .0155, .044], .004, [16, 8, 14])
  mesh(g, broken(block, .054, .0045), leaf, -.014, .0165)
  const piece = rounded([.015, .0145, .025], .003, [8, 8, 12])
  // Turned so its ragged side faces the break it came from.
  mesh(g, broken(piece, .015, .004), leaf, .069, .0155, -.019).rotation.y = .5 + Math.PI
  const grit = new T.TetrahedronGeometry(1)
  for (let i = 0; i < 90; i++) {
    // Thickest by the break, thinning out across the paper.
    const d = r() ** 1.7, size = .0016 + r() ** 2 * .0032
    const crumb = mesh(g, grit.clone(), leaf, .044 + (r() - .3) * .05 * (.4 + d), .0012 + size * .25, .016 + (r() - .5) * .056)
    crumb.scale.set(size * (1 + r()), size * .5, size)
    crumb.rotation.y = r() * 6.3
  }
  // A few loose stalks.
  for (let i = 0; i < 9; i++) {
    const stalk = mesh(g, new T.CylinderGeometry(.0005, .0007, .008 + r() * .01, 4), leaf, .03 + r() * .038, .0022, -.004 + r() * .044)
    stalk.rotation.set(0, r() * 3.2, Math.PI / 2, 'YXZ')
  }
  grit.dispose()
  return g
}

// A paper parcel of fragrant tea, its top pressed together and folded over.
export function teaParcel() {
  materials()
  const g = new T.Group()
  const bag = rounded([.031, .0425, .019], .006, [8, 16, 8]), at = bag.attributes.position
  for (let i = 0; i < at.count; i++) {
    const y = at.getY(i), shut = T.MathUtils.smoothstep(y, .02, .0425)
    at.setXYZ(i, at.getX(i) * (1 - .04 * shut), y, at.getZ(i) * (1 - .82 * shut))
  }
  bag.computeVertexNormals()
  mesh(g, bag, paper, 0, .0425)
  mesh(g, panel(.05, .048, PARCEL), prints![2], 0, .036, .0193)
  // The pinched mouth, turned down toward the front.
  mesh(g, new RoundedBoxGeometry(.058, .012, .007, 1, .002), paper, 0, .0885)
  mesh(g, new RoundedBoxGeometry(.058, .014, .0022, 1, .001), paper, 0, .0885, .0058).rotation.x = -.3
  return g
}
