import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { box, random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// The upper room of a double-height shop, closed off by curtains in a run of low arches: dark varnished timber,
// cream panels over each arch and pleated cloth behind (after P17). Origin on the wall below the middle of the
// run, the front faces +z; x is along the wall and y is the height above the floor.
export type CurtainedArches = {
  // Clear openings, left to right.
  bays: [number, number][]
  sill: number, spring: number, crown: number, head: number
  // How far the timber runs past the outer posts, to meet the side walls.
  ends: [number, number]
  seed?: number
}

// Lift gives shaded cloth and timber a little of its colour back, as the rest of a fitted room has.
const own = (o: T.MeshStandardMaterialParameters, lift = .08) => {
  const m = new T.MeshStandardMaterial(o)
  if (o.map) { m.emissive = m.color.clone(); m.emissiveMap = o.map; m.emissiveIntensity = lift }
  return m
}
let kit: { timber: T.Material, cream: T.Material, cloth: T.Material, lace: T.Material, dark: T.Material } | undefined
function finishes() {
  if (kit) return kit
  const timber = canvasMap(256, 256, c => {
    const r = random(61)
    c.fillStyle = '#4a2418'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 190; i++) {
      c.strokeStyle = r() < .6 ? 'rgba(22,8,4,.45)' : 'rgba(150,84,48,.3)'
      c.lineWidth = .6 + r() * 2.4
      const x = r() * 256
      c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + r() * 14 - 7, 90, x + r() * 14 - 7, 170, x, 256); c.stroke()
    }
  })
  const cream = canvasMap(256, 256, c => {
    const r = random(62)
    c.fillStyle = '#d9cfae'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 700; i++) { c.fillStyle = i % 3 ? 'rgba(120,96,50,.07)' : 'rgba(255,250,232,.14)'; c.beginPath(); c.arc(r() * 256, r() * 256, 1 + r() * r() * 12, 0, 7); c.fill() }
  })
  // A woven beige with a small sprigged figure, darker where hands draw it aside.
  const cloth = canvasMap(256, 512, c => {
    const r = random(63)
    c.fillStyle = '#b4a47e'
    c.fillRect(0, 0, 256, 512)
    for (let y = 0; y < 512; y += 3) { c.fillStyle = 'rgba(60,52,34,.12)'; c.fillRect(0, y, 256, 1) }
    for (let x = 0; x < 256; x += 3) { c.fillStyle = 'rgba(236,228,204,.1)'; c.fillRect(x, 0, 1, 512) }
    for (let y = 10; y < 512; y += 22) for (let x = 8 + (y / 22 % 2) * 11; x < 256; x += 22) {
      c.fillStyle = 'rgba(222,213,184,.45)'
      for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(x + Math.cos(k * 1.57) * 3, y + Math.sin(k * 1.57) * 3, 1.8, 0, 7); c.fill() }
    }
    const foot = c.createLinearGradient(0, 400, 0, 512)
    foot.addColorStop(0, 'rgba(70,56,30,0)'); foot.addColorStop(1, 'rgba(70,56,30,.3)')
    c.fillStyle = foot; c.fillRect(0, 400, 256, 112)
    for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(80,66,40,.08)'; c.fillRect(r() * 256, r() * 512, 2 + r() * 14, 2 + r() * 6) }
  })
  const lace = canvasMap(256, 64, c => {
    c.fillStyle = '#c3bba0'
    c.fillRect(0, 0, 256, 44)
    for (let x = 0; x <= 256; x += 16) { c.beginPath(); c.arc(x, 44, 9, 0, Math.PI); c.fill() }
    c.globalCompositeOperation = 'destination-out'
    for (let x = 4; x < 256; x += 8) for (let y = 8; y < 42; y += 9) { c.beginPath(); c.arc(x + (y % 2) * 4, y, 2.2, 0, 7); c.fill() }
    for (let x = 0; x <= 256; x += 16) { c.beginPath(); c.arc(x, 46, 3, 0, 7); c.fill() }
  })
  return kit = {
    timber: own({ map: timber, roughness: .28 }, .05),
    cream: own({ map: cream, roughness: .75 }),
    cloth: own({ map: cloth, roughness: .92, side: T.DoubleSide }, .15),
    lace: own({ map: lace, roughness: .95, alphaTest: .5, side: T.DoubleSide }),
    dark: new T.MeshStandardMaterial({ color: '#17110b', roughness: 1 }),
  }
}

export function curtainedArches({ bays, sill, spring, crown, head, ends, seed = 17 }: CurtainedArches) {
  const g = new T.Group(), r = random(seed), { timber, cream, cloth, lace, dark } = finishes()
  const parts = new Map<T.Material, T.BufferGeometry[]>()
  const keep = (m: T.Material, geo: T.BufferGeometry) => { (parts.get(m) ?? parts.set(m, []).get(m)!).push(geo.index ? geo.toNonIndexed() : geo) }
  const post = (x: number, y0: number, y1: number) => {
    keep(timber, new T.BoxGeometry(.074, y1 - y0, .06).translate(x, (y0 + y1) / 2, .17))
    // A raised bead down its middle.
    keep(timber, new T.CylinderGeometry(.012, .012, y1 - y0, 10).translate(x, (y0 + y1) / 2, .202))
  }
  const rail = (x0: number, x1: number, y: number, high: number, deep: number, z: number) => keep(timber, new T.BoxGeometry(x1 - x0, high, deep).translate((x0 + x1) / 2, y, z))
  for (const [i, [x0, x1]] of bays.entries()) {
    const mid = (x0 + x1) / 2, half = (x1 - x0) / 2
    const arch = (x: number) => spring + (crown - spring) * Math.max(0, 1 - Math.abs((x - mid) / half) ** 2.2) ** .55
    // The cream panel over the arch, up to the head beam.
    const shape = new T.Shape()
    shape.moveTo(x0, head)
    for (let k = 0; k <= 40; k++) { const x = x0 + (x1 - x0) * k / 40; shape.lineTo(x, arch(x)) }
    shape.lineTo(x1, head)
    keep(cream, new T.ExtrudeGeometry(shape, { depth: .024, bevelEnabled: false }).translate(0, 0, .135))
    const curve = new T.CatmullRomCurve3(Array.from({ length: 41 }, (_, k) => { const x = x0 + half * (1 - Math.cos(k / 40 * Math.PI)); return new T.Vector3(x, arch(x), .166) }))
    keep(timber, new T.TubeGeometry(curve, 64, .017, 8))
    // Two halves of curtain, gathered in deep uneven pleats; where they meet one stands a little open.
    const gap = i === 0 ? .15 : .008, open = x0 + (x1 - x0) * (i === 0 ? .9 : .42 + r() * .16)
    for (const [a, b] of [[x0, open - gap / 2], [open + gap / 2, x1]]) {
      const wide = b - a, high = crown - sill + .03
      const geo = new T.PlaneGeometry(wide, 1, Math.max(12, Math.round(wide * 110)), 14), at = geo.attributes.position, uv = geo.attributes.uv
      const phase = r() * 6
      for (let k = 0; k < at.count; k++) {
        const x = a + uv.getX(k) * wide, down = 1 - uv.getY(k), top = arch(x) + .012
        const y = top - down * (top - sill)
        const fold = Math.sin(x * 52 + phase + Math.sin(x * 13 + phase) * 1.7)
        const z = .08 + Math.sign(fold) * Math.abs(fold) ** .7 * (.016 + down * .016) + Math.sin(x * 9 + phase) * .008 * down
        at.setXYZ(k, x, y + (down === 1 ? Math.abs(fold) * .012 : 0), z)
        uv.setXY(k, x * 1.6, (y - sill) / high)
      }
      geo.computeVertexNormals()
      keep(cloth, geo)
    }
    // A lace edging follows the arch in front of the cloth.
    const frill = new T.PlaneGeometry(x1 - x0, 1, 60, 1), at = frill.attributes.position, uv = frill.attributes.uv
    for (let k = 0; k < at.count; k++) {
      const x = x0 + uv.getX(k) * (x1 - x0), v = uv.getY(k)
      at.setXYZ(k, x, arch(x) - (1 - v) * .085, .122 + Math.sin(x * 52) * .006 * (1 - v))
      uv.setXY(k, x * 4, v)
    }
    frill.computeVertexNormals()
    keep(lace, frill)
  }
  const first = bays[0][0] - .037, last = bays[bays.length - 1][1] + .037
  for (const x of [first, ...bays.slice(1).map((b, i) => (bays[i][1] + b[0]) / 2), last]) post(x, sill - .04, head + .2)
  // Sill, head beam with its mouldings, and the run out to the side walls.
  rail(ends[0], ends[1], sill - .045, .075, .2, .1)
  rail(ends[0], ends[1], sill + .002, .022, .225, .112)
  rail(ends[0], ends[1], head + .055, .11, .19, .095)
  for (const [y, deep] of [[head + .004, .215], [head + .115, .23]]) rail(ends[0], ends[1], y, .018, deep, deep / 2)
  keep(cream, new T.BoxGeometry(ends[1] - ends[0], .12, .03).translate((ends[0] + ends[1]) / 2, head + .185, .135))
  for (const [x0, x1] of [[ends[0], first], [last, ends[1]]]) if (x1 - x0 > .02) keep(cream, new T.BoxGeometry(x1 - x0, head - sill, .024).translate((x0 + x1) / 2, (head + sill) / 2, .147))
  for (const [material, list] of parts) {
    const mesh = new T.Mesh(mergeGeometries(list)!, material)
    mesh.castShadow = mesh.receiveShadow = true
    g.add(mesh)
    for (const geo of list) geo.dispose()
  }
  // The unlit room behind.
  box(g, [(first + last) / 2, (sill + head) / 2, .012], [last - first, head - sill, .006], dark)
  return g
}
