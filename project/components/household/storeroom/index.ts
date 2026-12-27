// What fills a small store room: a timber rack, tied cartons, cloth bolts, glazed jars, an enamel wash basin and
// bundles of bristle and cane. All are built in code and textured.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { glossEnamel } from '../../../materials/enamel'
import { asCloth } from '../../../materials/grain'
import { weave } from '../cloth'

type Draw = (c: CanvasRenderingContext2D, r: () => number) => void

function put(g: T.Object3D, geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) {
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(x, y, z)
  g.add(mesh)
  return mesh
}

const made = new Map<string, T.MeshStandardMaterial>()
function painted(key: string, seed: number, roughness: number, draw: Draw) {
  let material = made.get(key)
  if (!material) {
    const r = random(seed)
    material = new T.MeshStandardMaterial({ roughness, map: canvasMap(256, 256, c => {
      draw(c, r)
      for (let i = 0; i < 1400; i++) {
        c.fillStyle = r() < .5 ? 'rgba(40,28,14,.16)' : 'rgba(235,220,190,.1)'
        c.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2)
      }
      for (let i = 0; i < 24; i++) {
        c.fillStyle = 'rgba(58,40,20,' + (.04 + r() * .08) + ')'
        c.beginPath()
        c.ellipse(r() * 256, r() * 256, 4 + r() * 26, 3 + r() * 16, r() * 3, 0, 7)
        c.fill()
      }
    }) })
    made.set(key, material)
  }
  return material
}

const fill = (c: CanvasRenderingContext2D, colour: string) => { c.fillStyle = colour; c.fillRect(0, 0, 256, 256) }

export const timber = () => painted('timber', 5, .7, (c, r) => {
  fill(c, '#6e4c2e')
  for (let i = 0; i < 130; i++) {
    c.strokeStyle = r() < .6 ? 'rgba(44,24,10,.5)' : 'rgba(176,136,90,.35)'
    c.lineWidth = .6 + r() * 2
    const y = r() * 256
    c.beginPath()
    c.moveTo(0, y)
    c.bezierCurveTo(70, y + r() * 14 - 7, 180, y + r() * 14 - 7, 256, y)
    c.stroke()
  }
})

const cardboard = (label: string) => painted('card' + label, 11 + label.length, .9, c => {
  fill(c, '#9c7748')
  c.fillStyle = 'rgba(190,160,100,.7)'
  c.fillRect(104, 0, 48, 256)
  c.fillStyle = 'rgba(70,40,20,.8)'
  c.textAlign = 'center'
  c.font = 'bold 42px "Microsoft JhengHei",serif'
  c.fillText(label, 128, 150)
  c.strokeStyle = 'rgba(70,40,20,.5)'
  c.strokeRect(36, 96, 184, 80)
})

// A carton tied with twine. Origin under its middle.
export function carton(w: number, h: number, d: number, label: string) {
  const g = new T.Group()
  put(g, new RoundedBoxGeometry(w, h, d, 2, .008), cardboard(label), 0, h / 2, 0)
  const twine = new T.MeshStandardMaterial({ color: '#c9b88c', roughness: 1 })
  put(g, new T.BoxGeometry(.008, h + .004, d + .004), twine, -w * .22, h / 2, 0)
  put(g, new T.BoxGeometry(w + .004, h + .004, .008), twine, 0, h / 2, d * .18)
  return g
}

// An open timber rack running along Z. Origin on the floor under its middle; shelf tops are at the given heights.
export function rack(length: number, depth = .4, heights = [.12, .62, 1.12, 1.62]) {
  const g = new T.Group(), wood = timber(), top = heights[heights.length - 1] + .22
  for (const y of heights) for (let k = 0; k < 3; k++)
    put(g, new T.BoxGeometry(depth / 3 - .008, .024, length), wood, (k - 1) * depth / 3, y - .012, 0)
  for (const x of [-depth / 2 + .018, depth / 2 - .018]) for (const z of [-length / 2 + .03, length / 2 - .03])
    put(g, new T.BoxGeometry(.036, top, .036), wood, x, top / 2, z)
  return g
}

// A bolt of cloth wound on a board, lying along X with its end showing.
export function bolt(colour: string, pattern: string, seed: number, length = .4, radius = .065) {
  const g = new T.Group()
  const face = painted('bolt' + colour + pattern, seed, 1, c => {
    fill(c, colour)
    c.fillStyle = pattern
    for (let y = 8; y < 256; y += 32) for (let x = (y % 64) / 2; x < 256; x += 32)
      if (seed % 2) c.fillRect(x, y, 9, 9)
      else c.fillRect(x, 0, 4, 256)
  }).clone()
  weave(asCloth(face), length, radius * 6.3)
  const roll = put(g, new T.CylinderGeometry(radius, radius, length, 24, 1, true), face, 0, radius, 0)
  roll.rotation.z = Math.PI / 2
  const end = painted('wound' + colour, seed + 1, 1, c => {
    fill(c, colour)
    c.strokeStyle = 'rgba(20,14,8,.35)'
    for (let k = 12; k < 130; k += 9) { c.beginPath(); c.arc(128, 128, k, 0, 7); c.stroke() }
  })
  for (const s of [-1, 1]) {
    put(g, new T.CircleGeometry(radius, 24), end, s * length / 2, radius, 0).rotation.y = s * Math.PI / 2
    put(g, new T.BoxGeometry(.018, radius * .5, radius * .22), cardboard(''), s * (length / 2 + .006), radius, 0)
  }
  return g
}

// A brown glazed storage jar with a wooden lid and a red paper label.
export function jar(height = .42, radius = .17) {
  const g = new T.Group()
  const glaze = painted('glaze', 23, .28, (c, r) => {
    fill(c, '#4a2c17')
    for (let i = 0; i < 50; i++) {
      c.fillStyle = r() < .5 ? 'rgba(120,76,30,.4)' : 'rgba(24,14,6,.4)'
      c.fillRect(r() * 256, r() * 90, 3 + r() * 9, 40 + r() * 140)
    }
  })
  put(g, new T.LatheGeometry([[0, 0], [.7, 0], [.95, .25], [1, .55], [.85, .82], [.6, .9], [.66, .97], [.55, 1], [0, 1]]
    .map(([x, y]) => new T.Vector2(x * radius, y * height)), 32), glaze, 0, 0, 0)
  put(g, new T.CylinderGeometry(radius * .7, radius * .72, .03, 28), timber(), 0, height + .012, 0)
  put(g, new T.SphereGeometry(.025, 12, 8), timber(), 0, height + .038, 0)
  const paper = painted('label', 31, .9, c => {
    fill(c, '#9f2a20')
    c.fillStyle = '#1d120a'
    c.textAlign = 'center'
    c.font = 'bold 150px serif'
    c.fillText('\u{6cb9}', 128, 180)
  })
  put(g, new T.CylinderGeometry(radius * 1.006, radius * 1.006, height * .24, 12, 1, true, -.4, .8), paper, 0, height * .52, 0)
  return g
}

// An enamel wash basin with water in it and a flannel over the rim.
export function enamelBasin(radius = .19) {
  const g = new T.Group(), white = glossEnamel('#dcd9c8', { chips: 1.8 })
  put(g, new T.LatheGeometry([[0, .004], [.66, .004], [.74, .012], [.98, .1], [1.08, .104], [1.07, .116], [.94, .112], [.7, .022], [0, .018]]
    .map(([x, y]) => new T.Vector2(x * radius, y)), 40), white, 0, 0, 0)
  put(g, new T.TorusGeometry(radius * 1.075, .004, 8, 40), new T.MeshStandardMaterial({ color: '#2b4a78', roughness: .3 }), 0, .11, 0).rotation.x = Math.PI / 2
  put(g, new T.CircleGeometry(radius * .84, 32), new T.MeshStandardMaterial({ color: '#8fa9a4', roughness: .08, transparent: true, opacity: .45 }), 0, .065, 0).rotation.x = -Math.PI / 2
  g.add(towel('#b9584f', 3, .14, .12, radius * 1.09, .118))
  return g
}

// A towel folded over a rail or rim that runs along Z at (x, y): a short flap inside and a longer one outside.
export function towel(colour: string, seed: number, width = .24, drop = .34, x = 0, y = 0) {
  const cloth = painted('towel' + colour, seed, 1, c => {
    fill(c, colour)
    c.fillStyle = 'rgba(245,240,225,.75)'
    for (const at of [176, 192, 214]) c.fillRect(0, at, 256, 7)
  }).clone()
  cloth.side = T.DoubleSide
  weave(asCloth(cloth), width, drop * 1.7)
  const geometry = new T.PlaneGeometry(1, 1, 16, 30), p = geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), t = p.getY(i) + .5, long = t > .4
    const fall = long ? (t - .4) / .6 * drop : (.4 - t) / .4 * drop * .65
    const out = (long ? 1 : -1) * (.014 * Math.min(1, fall * 30) + .007 * Math.sin(u * 19 + seed) * fall / drop)
    p.setXYZ(i, x + out, y + .006 - fall, u * width * (1 + .05 * Math.sin(fall * 17)))
  }
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, cloth)
}

// Bristle tied in bundles with red cord, standing. Origin under the middle.
export function bristles(seed: number, height = .16, radius = .045) {
  const g = new T.Group(), r = random(seed)
  const hair = painted('hair' + seed % 3, seed % 3 + 41, .75, (c, q) => {
    const colour = ['#3a2c20', '#b59a68', '#d9ccaa'][seed % 3]
    fill(c, colour)
    for (let x = 0; x < 256; x += 2) { c.fillStyle = q() < .5 ? 'rgba(20,12,6,.35)' : 'rgba(250,240,215,.25)'; c.fillRect(x, 0, 1, 256) }
  })
  for (let i = 0; i < 70; i++) {
    const a = r() * 6.3, d = Math.sqrt(r()) * radius, x = Math.cos(a) * d, z = Math.sin(a) * d
    rod(g, [x * .85, 0, z * .85], [x * 1.25, height * (.9 + r() * .14), z * 1.25], .006, hair, 4)
  }
  put(g, new T.CylinderGeometry(radius * 1.04, radius * 1.04, .022, 18, 1, true), painted('cord', 47, .8, c => fill(c, '#9a2d20')), 0, height * .34, 0)
  return g
}

// A tied bundle of cane stems standing on end.
export function canes(seed: number, length = 1.3, count = 34) {
  const g = new T.Group(), r = random(seed)
  const cane = painted('cane', 53, .5, (c, q) => {
    fill(c, '#b08f4e')
    for (let y = 30; y < 256; y += 60 + q() * 20) { c.fillStyle = 'rgba(70,46,16,.7)'; c.fillRect(0, y, 256, 5) }
  })
  for (let i = 0; i < count; i++) {
    const a = r() * 6.3, d = Math.sqrt(r()) * .08, x = Math.cos(a) * d, z = Math.sin(a) * d
    rod(g, [x, 0, z], [x * .8 + (r() - .5) * .03, length * (.86 + r() * .16), z * .8 + (r() - .5) * .03], .0085, cane, 7)
  }
  for (const y of [length * .25, length * .66])
    put(g, new T.TorusGeometry(.082, .007, 8, 24), painted('cord', 47, .8, c => fill(c, '#9a2d20')), 0, y, 0).rotation.x = Math.PI / 2
  return g
}

// A rolled straw sleeping mat, standing on end.
export function rolledMat(length = 1.25, radius = .085) {
  const g = new T.Group()
  const straw = painted('straw', 61, 1, (c, r) => {
    fill(c, '#a89458')
    for (let x = 0; x < 256; x += 5) { c.fillStyle = 'rgba(70,56,24,.45)'; c.fillRect(x, 0, 2, 256) }
    for (let i = 0; i < 300; i++) { c.fillStyle = 'rgba(235,214,150,.4)'; c.fillRect(r() * 256, r() * 256, 4, 2) }
    c.fillStyle = '#6d3b2a'
    c.fillRect(0, 6, 256, 12); c.fillRect(0, 238, 256, 12)
  })
  put(g, new T.CylinderGeometry(radius, radius, length, 28, 1, true), straw, 0, length / 2, 0)
  for (const k of [0, 1]) put(g, new T.RingGeometry(.012, radius, 28), straw, 0, k * length, 0).rotation.x = -Math.PI / 2
  for (const y of [length * .28, length * .72])
    put(g, new T.TorusGeometry(radius + .003, .006, 8, 28), cardboard(''), 0, y, 0).rotation.x = Math.PI / 2
  return g
}
