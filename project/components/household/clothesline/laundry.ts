import * as T from 'three'
import { random, rod, wire } from '../../../../engine/objects'
import { suspend } from '../../../../engine/cloth'
import { lightGraphics } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'

const dyes = ['#d5c8ad', '#576a77', '#753a31', '#a68a57', '#737460', '#47545d', '#b29c93']
const stock = new Map<number, T.MeshStandardMaterial>()

function cotton(i: number) {
  let fabric = stock.get(i)
  if (fabric) return fabric
  const r = random(168 + i)
  const map = canvasMap(512, 512, c => {
    c.fillStyle = dyes[i % dyes.length]
    c.fillRect(0, 0, 512, 512)
    const stripe = i % 3 === 1
    if (stripe) {
      c.fillStyle = '#e5dfc992'
      for (let y = 0; y < 512; y += 32) {
        c.fillRect(0, y, 512, 7)
        c.fillRect(0, y + 9, 512, 2)
      }
    } else if (i % 3 === 0) {
      for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) {
        c.save()
        c.translate(17 + x * 64 + y % 2 * 28, 31 + y * 64)
        c.rotate(r() * 5)
        for (let p = 0; p < 5; p++) {
          c.fillStyle = p < 2 ? '#3c594989' : '#7f302c85'
          c.beginPath()
          c.ellipse(6, 0, 5, 2.8, .6, 0, Math.PI * 2)
          c.fill()
          c.rotate(1.257)
        }
        c.restore()
      }
    }
    for (let a = 0; a < 512; a += 2) {
      c.fillStyle = 'rgba(12,8,6,' + r() * .1 + ')'
      c.fillRect(0, a, 512, 1)
      c.fillStyle = 'rgba(254,245,220,' + r() * .12 + ')'
      c.fillRect(a, 0, 1, 512)
    }
    for (let a = 0; a < 10500; a++) {
      c.fillStyle = r() < .55 ? '#fff7df24' : '#30271e2f'
      c.fillRect(r() * 512, r() * 512, 1, 1 + r() * 4)
    }
  })
  fabric = new T.MeshStandardMaterial({ map, side: T.DoubleSide, roughness: .94, vertexColors: true })
  stock.set(i, fabric)
  return fabric
}

// A hanging strip narrows at the shoulder. Tension flattens the top edge.
function strip(parent: T.Object3D, w: number, h: number, i: number, shoulder = false, draw = 0) {
  const curtain = draw !== 0
  const cloth = new T.PlaneGeometry(w, h, curtain ? 70 : 14, curtain ? 26 : 11)
  const verts = cloth.attributes.position, uv = cloth.attributes.uv
  const colors = new Float32Array(verts.count * 3)
  for (let k = 0; k < verts.count; k++) {
    const u = uv.getX(k), v = 1 - uv.getY(k), edge = Math.abs(u - .5) * 2
    const a = curtain ? u * 62.83 + 1.32 * Math.sin(u * 13 + v * 2 + i) * v
      + .8 * Math.sin(7 * u + .7 * i) : u * 18 + Math.cos(v * 3 + i) * .82 + i
    const fold = Math.sin(a) + .28 * Math.cos(2.2 * a + v * 5)
    const width = shoulder ? (v < .32 ? 1 - .32 * v : .896 + .09 * v + .045 * Math.sin(v * 6 + i)) : 1
    const neck = shoulder ? (.034 * Math.exp(-edge * edge * 18) + .045 * edge) * (1 - v) : 0
    const sag = curtain ? .01 * (1 - Math.cos(u * 20 * Math.PI)) : 0
    const y = -h * v - neck - sag * (1 - v) + v * (.008 * Math.cos(a * .58) - .008)
    const z = fold * (curtain ? .021 : .009) * (.28 + .72 * Math.sin(v * 1.8)) + .003 * Math.sin(v * 13 + a)
    // Rings slide along the rod. The gathered cloth opens out below them.
    const gather = draw * (1 - .36 * v) * (draw > 0 ? 1-u : u)
    const hem = curtain ? v*v*(.038*Math.sin(5*u+i) + .016*Math.sin(14*u)) : 0
    verts.setXYZ(k, (u - .5) * w * width + gather, y + hem,
      curtain ? z * Math.min(1, v*13) + .018*v*Math.sin(10*u + i + v) : z)
    const seam = v > .95 || edge > .99 || v < .02
    const shade = (seam ? .61 : .9) + fold * .09 - .18 * (1 - v)
    colors.set([shade, shade, shade], k * 3)
    uv.setXY(k, u * w * 2.35, v * h * 2.35)
  }
  cloth.setAttribute('color', new T.BufferAttribute(colors, 3))
  cloth.computeVertexNormals()
  const panel = new T.Mesh(cloth, cotton(i))
  parent.add(panel)
  return panel
}

const metal = new T.MeshStandardMaterial({ color: '#696058', roughness: .54, metalness: .43 })
const bamboo = new T.MeshStandardMaterial({ color: '#927047', roughness: .73 })

// Shape cloth around a collapsed oval, leaving the hem open. The top
// follows a sloping hanger. Seams, cuffs and the button placket turn in.
function garment(item: T.Group, width: number, height: number, i: number, side = 0) {
  const sleeve = side !== 0
  const cloth = new T.PlaneGeometry(1, 1, sleeve ? 12 : lightGraphics ? 18 : 32, sleeve ? 6 : 14)
  const { position: p, uv } = cloth.attributes
  const colour = []
  for (let k = 0; k < p.count; k++) {
    const a = uv.getX(k) * Math.PI * 2, v = 1 - uv.getY(k)
    const q = Math.cos(a), b = Math.sin(a)
    const wrinkle = .004 * Math.sin(7 * a + 2 * v + i) + .002 * Math.cos(11 * a - 3 * v)
    const crease = Math.sin(3 * a + i + v * 5)
    const spread = 1 + v * (.05 * Math.cos(i + 3 * v) - .08 * Math.sin(4 * v))
    const x = (q * width * .5 + wrinkle) * spread
    const neck = sleeve ? 0 : .045 * Math.abs(q) + .028 * Math.exp(-q * q * 32)
    const y = -v * height - neck * (1 - v) + v * v * (.008 * crease - .009)
    const z = b * ((sleeve ? .013 : .019) + v * .006 + wrinkle)
      + (.011 * Math.cos(a * 6 + i + v * 3) + .004 * crease) * v
    p.setXYZ(k, x, y, z)
    const hem = v > .94 || v < .02 || !sleeve && Math.abs(q) < .03 && b > 0
    const shade = (hem ? .59 : .93) + 15 * wrinkle - .14 * (1 - v)
    colour.push(shade, shade, shade)
    uv.setXY(k, a * width * .92, y * 2.55)
  }
  cloth.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  cloth.computeVertexNormals()
  const panel = new T.Mesh(cloth, cotton(i))
  item.add(panel)
  if (sleeve) {
    panel.position.y = -.103
    panel.rotation.z = side * .22
  } else panel.position.y = -.06
  return panel
}

export function hangingLaundry(group: T.Object3D, kind: string, seed: number, detail = true) {
  group.clear()
  const curtain = kind === 'bedcurtain', pole = kind === 'clothespole'
  const top = curtain ? 1.92 : pole ? 2.12 : 2.05
  const half = curtain ? .59 : pole ? .75 : .8
  rod(group, [-half, top, 0], [half, top, 0], pole ? .015 : .006, pole ? bamboo : metal, 12)
  if (curtain) {
    const draw = [.41, -.18, .63][seed % 3]
    const drape = strip(group, 1.12, 1.575, [3, 6, 0][seed % 3], false, draw)
    drape.position.y = top - .024
    if (detail) suspend(drape, 1.12, 1.575, .035, .016, 1.5)
    for (let i = 0; i <= 10; i++) {
      const ring = new T.Mesh(new T.TorusGeometry(.017, .002, 5, 14), metal)
      ring.rotation.y = Math.PI / 2
      ring.position.set(-.56 + .112 * i + draw * (draw > 0 ? 1-i/10 : i/10), top - .01, 0)
      group.add(ring)
    }
    return
  }
  if (pole) for (const x of [-.71, .71]) rod(group, [x, top, 0], [x, 2.52, 0], .006, metal, 8)
  const r = random(seed * 671)
  const count = pole ? 5 : 4
  for (let j = 0; j < count; j++) {
    const item = new T.Group(), i = (j + seed + (detail ? Math.floor(seed / 7) : 0)) % 7
    group.add(item)
    item.position.set((j - (count - 1) / 2) * (pole ? .30 : .39), top, 0)
    item.rotation.y = (r() - .5) * (pole ? .66 : .31)
    const width = (pole ? .186 : .23) * (.91 + .12 * Math.sin(seed + j))
    const height = (pole ? .385 : .43) + .105 * r()
    wire(item, [[0, -.062, 0], [0, -.018, -.018], [0, .018, 0], [0, 0, .018]], .0023, metal)
    for (const sign of [-1, 1]) rod(item, [0, -.062, 0], [sign * width * .52, -.11, 0], .005, bamboo, 6)
    // On the bamboo pole a split wood peg holds each hanger against the draught.
    if (pole) for (const lean of [-1, 1]) rod(item, [.022, .032, lean * .016], [.022, -.03, lean * .004], .0045, bamboo, 5)
    const fabric = new T.Group()
    item.add(fabric)
    if (detail) suspend(fabric, width + .1, height + .09, .115, .018)
    if ((i + j) % 5 === 0) {
      for (const sign of [-1, 1]) strip(fabric, width * .47, height + .04, 5).position.set(sign * width * .25, -.11, 0)
      rod(item, [-width / 2, -.11, 0], [width / 2, -.11, 0], .004, metal, 6)
    } else {
      if (detail) {
        garment(fabric, width, height, i)
        for (const sign of [-1, 1]) {
          const sleeve = garment(fabric, .056, i % 3 ? .13 : .188, i, sign)
          sleeve.position.x = sign * (width * .5 - .017)
        }
        wire(item, [[-.039, -.076, .014], [0, -.089, .018], [.039, -.076, .014],
          [0, -.087, -.017], [-.039, -.076, .014]], .005, dyes[i])
        continue
      }
      strip(fabric, width, height, i, true).position.y = -.057
      for (const sign of [-1, 1]) {
        const sleeve = strip(fabric, .058, i % 3 ? .135 : .224, i)
        sleeve.position.set(sign * (width * .5 - .018), -.10, 0)
        sleeve.rotation.z = sign * (i % 3 ? .32 : .17)
      }
      wire(item, [[-.045, -.075, .002], [0, -.098, .003], [.045, -.075, .002]], .005, dyes[i])
    }
  }
}
