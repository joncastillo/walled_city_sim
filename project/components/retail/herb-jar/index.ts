import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { glossy } from '../../../materials/shop-reflection'
import { jarLid } from '../jar-lid'

// Herb and sweet jars. Metres, origin at the base centre, label faces +Z.
export type Fill = { name: string, ground: string, pieces: string[], long: number, wide: number }
export const herbs: Fill[] = [
  { name: '\u{7576}\u{6b78}', ground: '#5d3f22', pieces: ['#b08a55', '#8b6234', '#c7a873'], long: 22, wide: 7 },
  { name: '\u{67b8}\u{675e}', ground: '#5a150e', pieces: ['#c2371f', '#99261a', '#d8602c'], long: 9, wide: 5 },
  { name: '\u{83ca}\u{82b1}', ground: '#6e5a24', pieces: ['#e3c65a', '#f1e2a2', '#b98f2c'], long: 8, wide: 8 },
  { name: '\u{8333}\u{82d3}', ground: '#9d9178', pieces: ['#e8dfc8', '#d6c9a8', '#f4eedd'], long: 14, wide: 13 },
  { name: '\u{9673}\u{76ae}', ground: '#3c1d0c', pieces: ['#8d4a1c', '#63300f', '#ad6a2e'], long: 20, wide: 11 },
  { name: '\u{9ec3}\u{82aa}', ground: '#8a6c34', pieces: ['#d9bd7c', '#efd9a2', '#a98a4a'], long: 26, wide: 6 },
]

const cache = new Map<string, T.Material>()
const once = (key: string, make: () => T.Material) => cache.get(key) ?? cache.set(key, make()).get(key)!

// Cut and dried pieces heaped against the glass, painted once for each herb.
const contents = (fill: Fill) => once('fill' + fill.name, () => {
  const r = random(fill.name.charCodeAt(0))
  const map = canvasMap(256, 256, c => {
    c.fillStyle = fill.ground
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 620; i++) {
      c.save()
      c.translate(r() * 256, r() * 256)
      c.rotate(r() * 6.3)
      c.fillStyle = '#00000066'
      c.fillRect(-fill.long / 2 + 2, -fill.wide / 2 + 3, fill.long, fill.wide)
      c.fillStyle = fill.pieces[Math.floor(r() * fill.pieces.length)]
      c.beginPath()
      c.ellipse(0, 0, fill.long * (.35 + r() * .3), fill.wide * (.35 + r() * .25), 0, 0, 6.3)
      c.fill()
      c.restore()
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(2, 1)
  return new T.MeshLambertMaterial({ map })
})

// A square red paper label, written downwards and rubbed at the corners.
const label = (name: string) => once('label' + name, () => new T.MeshLambertMaterial({ map: canvasMap(128, 192, c => {
  const r = random(name.charCodeAt(1) * 7)
  c.fillStyle = '#a32a1e'
  c.fillRect(0, 0, 128, 192)
  c.strokeStyle = '#d9b25c'
  c.lineWidth = 5
  c.strokeRect(9, 9, 110, 174)
  c.fillStyle = '#17100a'
  c.textAlign = 'center'
  c.font = 'bold 70px "KaiTi","Noto Serif CJK TC",serif'
  for (const [i, letter] of [...name].entries()) c.fillText(letter, 64, 86 + i * 76)
  for (let i = 0; i < 240; i++) {
    c.fillStyle = r() < .5 ? '#d8c9a044' : '#2a150a44'
    c.fillRect(r() * 128, r() * 192, 1 + r() * 4, 1 + r() * 3)
  }
}), side: T.DoubleSide }))

// Painted tin, rubbed bright in places. The rust map used on street metal reads as pitting at this size.
const tin = (paint: string) => once('tin' + paint, () => {
  const r = random(17)
  const map = canvasMap(256, 64, c => {
    c.fillStyle = paint
    c.fillRect(0, 0, 256, 64)
    for (let i = 0; i < 150; i++) {
      c.fillStyle = i % 5 ? '#f3d9b01c' : '#2a100840'
      c.fillRect(r() * 256, r() * 64, 2 + r() * 16, 1)
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: .42, metalness: .3, envMapIntensity: .5 })
})

// Loose pieces over the top of the heap, so it breaks up into things and not a painted cone.
const chip = new T.IcosahedronGeometry(.5, 0)
function heapTop(g: T.Group, radius: number, top: number, fill: Fill) {
  const r = random(fill.name.charCodeAt(0) + Math.round(top * 1000))
  for (let i = 0; i < 64; i++) {
    const colour = fill.pieces[i % fill.pieces.length]
    const piece = new T.Mesh(chip, once('chip' + colour, () => new T.MeshLambertMaterial({ color: colour, flatShading: true })))
    const a = r() * 6.3, d = Math.sqrt(r()) * radius * .84
    // Follow the cone of the fill underneath: flat to .6 of the radius at the rim, peaked in the middle.
    const rise = top + (d < radius * .6 ? radius * (.2 - .1 * d / radius) : radius * .14 * (.93 * radius - d) / (.33 * radius))
    piece.position.set(Math.cos(a) * d, rise + r() * .004, Math.sin(a) * d)
    piece.scale.set(fill.long * .00085, fill.wide * .00055, fill.wide * .0008)
    piece.rotation.set((r() - .5) * .9, r() * 6.3, (r() - .5) * .9)
    g.add(piece)
  }
}

const glass = () => once('glass', () => glossy({ color: '#cfe4dc', transparent: true, opacity: .2, depthWrite: false, side: T.FrontSide }, .5))
const lathe = (profile: number[][], material: T.Material, sides = 28) =>
  new T.Mesh(new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), sides), material)

function paperLabel(g: T.Group, radius: number, y: number, name: string) {
  const arc = 1.15
  const paper = new T.Mesh(new T.CylinderGeometry(radius, radius, radius * 1.25, 10, 1, true, -arc / 2, arc), label(name))
  paper.position.y = y
  g.add(paper)
}

// A wide mouthed glass jar with its herbs inside and a tin screw lid.
export function glassJar(radius: number, height: number, fill: Fill, level = .72, lid = '#8e2a1f') {
  const g = new T.Group(), r = radius, h = height
  const top = h * level
  g.add(lathe([[0, .006], [r * .9, .006], [r * .93, .02], [r * .93, top], [r * .6, top + r * .14], [0, top + r * .2]], contents(fill)))
  g.add(lathe([[r * .8, 0], [r * .96, .004], [r, .022], [r, h * .8], [r * .96, h * .86], [r * .74, h * .93], [r * .72, h]], glass()))
  heapTop(g, r, top, fill)
  paperLabel(g, r * 1.006, h * .42, fill.name)
  const cap = jarLid(r * .76, .032, tin(lid))
  cap.position.y = h - .006
  g.add(cap)
  return g
}

// A glazed ginger jar with painted bands and a domed lid.
const glaze = (colour: string) => once('glaze' + colour, () => {
  const r = random(colour.charCodeAt(2) * 31)
  const map = canvasMap(512, 256, c => {
    c.fillStyle = colour
    c.fillRect(0, 0, 512, 256)
    c.strokeStyle = c.fillStyle = '#233f75'
    for (const [y, tall] of [[24, 9], [44, 3], [208, 3], [224, 10]]) c.fillRect(0, y, 512, tall)
    for (let x = 0; x < 512; x += 64) {
      c.lineWidth = 3
      c.beginPath()
      for (let a = 0; a < 15; a += .3) c.lineTo(x + 32 + Math.cos(a) * a * 1.9, 128 + Math.sin(a) * a * 2.5)
      c.stroke()
      for (let k = 0; k < 9; k++) {
        c.beginPath()
        c.ellipse(x + r() * 64, 66 + r() * 124, 3 + r() * 8, 2 + r() * 4, r() * 3, 0, 6.3)
        c.fill()
      }
    }
    for (let i = 0; i < 500; i++) {
      c.fillStyle = '#4a3a2030'
      c.fillRect(r() * 512, r() * 256, 1 + r() * 3, 1 + r() * 3)
    }
  })
  return glossy({ map }, .1)
})

export function porcelainJar(radius: number, height: number, name: string, colour = '#d9ded3') {
  const g = new T.Group(), r = radius, h = height, skin = glaze(colour)
  const belly = new T.SplineCurve([[.66, .012], [.82, .09], [.95, .24], [1, .46], [.96, .64], [.82, .76], [.6, .82], [.48, .845]]
    .map(([x, y]) => new T.Vector2(r * x, h * y)))
  const body = [[0, 0], [r * .62, 0], ...belly.getPoints(28).map(p => [p.x, p.y]), [r * .48, h * .88], [0, h * .88]]
  g.add(lathe(body, skin, 48))
  g.add(lathe([[r * .56, h * .86], [r * .58, h * .9], [r * .46, h * .955], [r * .16, h * .975], [r * .13, h * .985], [r * .17, h], [0, h * 1.01]], skin, 48))
  // The paper is pasted to the belly, so it takes the same curve.
  const pasted = belly.getPoints(120).filter(p => p.y > h * .21 && p.y < h * .71)
  const arc = 1.15
  g.add(new T.Mesh(new T.LatheGeometry(pasted.map(p => new T.Vector2(p.x + .0012, p.y)), 14, -arc / 2, arc), label(name)))
  return g
}
