// Lucky papers that hang on shop and home walls: the diamond fuk paper with its incense shelf, a framed blessing card
// and red-ink paper slips. Metres; each faces +Z with the wall behind it at z 0. The lettering comes from the picture
// files beside this module (guide.mjs draws the flat guides).
import * as T from 'three'
import { box, random, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { glossy } from '../../../materials/shop-reflection'
import fukPicture from './fuk.webp?url'
import blessingPicture from './blessing.webp?url'
import slipsPicture from './ink-slips.webp?url'

const pictures = new Map<string, T.MeshStandardMaterial>()
function printed(url: string, roughness = .82) {
  let made = pictures.get(url)
  if (!made) {
    const map = new T.TextureLoader().load(url)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    // The rooms these hang in are dim: a trace of its own light keeps the lettering legible.
    pictures.set(url, made = new T.MeshStandardMaterial({ map, roughness, side: T.DoubleSide,
      emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .04 }))
  }
  return made
}

// A thin sheet with real shape: cockled where the paste dried, its edges not quite straight. `lift` says how far a
// point (u, v from -.5 to .5) stands off the wall; `uv` says which part of the picture it shows.
function sheet(w: number, h: number, seed: number, lift: (u: number, v: number) => number, uv?: (x: number, y: number) => [number, number]) {
  const shape = new T.PlaneGeometry(w, h, 16, 24), at = shape.attributes.position, map = shape.attributes.uv, r = random(seed)
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / w, v = at.getY(i) / h
    let x = u * w, y = v * h
    if (Math.abs(u) > .499) x += (r() - .5) * .0024
    if (Math.abs(v) > .499) y += (r() - .5) * .0024
    at.setXYZ(i, x, y, .0014 + .0007 * Math.sin(u * 23 + v * 9 + seed) * Math.sin(v * 17 - u * 5) + lift(u, v))
    if (uv) map.setXY(i, ...uv(x, y))
  }
  shape.computeVertexNormals()
  return shape
}

// The soft shade a sheet or frame throws on the wall just below it.
let shade: T.MeshBasicMaterial | undefined
function shadow(g: T.Object3D, w: number, h: number, drop: number, turn = 0) {
  shade ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasMap(64, 64, c => {
    c.filter = 'blur(4px)'
    c.fillStyle = 'rgba(0,0,0,.5)'
    c.fillRect(8, 8, 48, 48)
  }) })
  const m = new T.Mesh(new T.PlaneGeometry(w * 64 / 48, h * 64 / 48), shade)
  m.position.set(.003, -drop, .0002)
  m.rotation.z = turn
  g.add(m)
}

// A square of red paper pasted up on its corner; `side` is the square's edge. The lowest corner has come unstuck.
export function fukPaper(side = .19) {
  const g = new T.Group(), diagonal = side * Math.SQRT2
  const turned = sheet(side, side, 41, (u, v) => {
    // In the sheet's own axes the corner (-.5, -.5) becomes the lowest point once turned.
    const peel = Math.max(0, (-u - v - .62) / .38)
    return peel * peel * .022
  }, (x, y) => [.5 + (x - y) * Math.SQRT1_2 / diagonal, .5 + (x + y) * Math.SQRT1_2 / diagonal])
  turned.rotateZ(Math.PI / 4)
  g.add(new T.Mesh(turned, printed(fukPicture)))
  shadow(g, side, side, .009, Math.PI / 4)
  // Old brown paste has bled out at the three corners still stuck down.
  const paste = new T.MeshStandardMaterial({ color: '#8d7441', roughness: .5 })
  for (const [x, y] of [[0, 1], [-1, 0], [1, 0]]) {
    const blob = new T.Mesh(new T.CircleGeometry(.007, 9), paste)
    blob.position.set(x * (diagonal / 2 - .006), y * (diagonal / 2 - .006), .0026)
    blob.scale.set(1, .7, 1)
    g.add(blob)
  }
  return g
}

// A little bracket shelf with a tin of burnt-down joss sticks, to stand under a lucky paper. Origin at the shelf top.
export function jossShelf() {
  const g = new T.Group(), r = random(77)
  const tin = glossy({ color: '#8d2a1e' }, .4), rim = glossy({ color: '#a89a72' }, .5)
  const ash = new T.MeshStandardMaterial({ color: '#9a958a', roughness: 1 }), stick = new T.MeshStandardMaterial({ color: '#b08a4a', roughness: .9 })
  const dyed = new T.MeshStandardMaterial({ color: '#a5321f', roughness: .8 })
  box(g, [0, -.007, .037], [.18, .014, .074], '#5b4330')
  for (const x of [-.065, .065]) {
    rod(g, [x, -.058, .003], [x, -.014, .056], .0035, '#35302a', 6)
    rod(g, [x, -.064, .003], [x, -.01, .003], .003, '#35302a', 6)
  }
  rod(g, [0, 0, .038], [0, .052, .038], .027, tin, 20)
  for (const y of [.003, .051]) {
    const ring = new T.Mesh(new T.TorusGeometry(.027, .0022, 6, 24), rim)
    ring.position.set(0, y, .038)
    ring.rotation.x = Math.PI / 2
    g.add(ring)
  }
  const bed = new T.Mesh(new T.CircleGeometry(.025, 20), ash)
  bed.position.set(0, .0525, .038)
  bed.rotation.x = -Math.PI / 2
  g.add(bed)
  for (let i = 0; i < 9; i++) {
    const x = (r() - .5) * .028, z = .038 + (r() - .5) * .024, lean = (r() - .5) * .04, tall = .045 + r() * .06
    const top: [number, number, number] = [x + lean, .052 + tall, z + (r() - .5) * .02]
    rod(g, [x, .052, z], [(x + top[0]) / 2, (.052 + top[1]) / 2, (z + top[2]) / 2], .0016, dyed, 5)
    rod(g, [(x + top[0]) / 2, (.052 + top[1]) / 2, (z + top[2]) / 2], top, .0011, i % 3 ? stick : ash, 5)
  }
  // Fallen ash on the board.
  for (let i = 0; i < 14; i++) box(g, [(r() - .5) * .15, .0008, .012 + r() * .055], [.002 + r() * .006, .0012, .002 + r() * .004], ash)
  return g
}

// Four mitred rails of one moulded section. `steps` run from the outer back edge inwards: [inset, height].
function rails(w: number, h: number, steps: [number, number][], material: T.Material) {
  const corners = ([inset, z]: [number, number]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [x * (w / 2 - inset), y * (h / 2 - inset), z])
  const points: number[] = [], uv: number[] = []
  for (let i = 1; i < steps.length; i++) {
    const a = corners(steps[i - 1]), b = corners(steps[i])
    for (let s = 0; s < 4; s++) {
      const n = (s + 1) % 4
      points.push(...a[s], ...a[n], ...b[n], ...a[s], ...b[n], ...b[s])
      uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1)
    }
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shape.computeVertexNormals()
  return new T.Mesh(shape, material)
}

// A framed calendar card for a family's safety: dark moulded wood with a gilt inner bead, the card behind a pane,
// hung by a cord from a brass eye with a red knot and tassel below. The origin is the middle of the card.
export function blessingCard() {
  const g = new T.Group(), w = .172, h = .232
  const wood = glossy({ color: '#4a2a18' }, .3), gilt = glossy({ color: '#b08c40' }, .55)
  const card = new T.Mesh(sheet(w + .008, h + .008, 5, () => 0), printed(blessingPicture, .7))
  g.add(card)
  g.add(rails(w + .04, h + .04, [[0, -.006], [0, .009], [.003, .014], [.007, .015], [.011, .01], [.015, .008]], wood))
  g.add(rails(w + .01, h + .01, [[0, .008], [.0015, .012], [.0035, .012], [.005, .003]], gilt))
  box(g, [0, 0, -.006], [w + .036, h + .036, .004], '#6a5436')
  const pane = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshPhongMaterial({ color: '#c8d8d4', transparent: true, opacity: .07,
    depthWrite: false, shininess: 120, specular: 0x777777 }))
  pane.position.z = .0065
  g.add(pane)
  // Brass pins at the mitres.
  for (const x of [-1, 1]) for (const y of [-1, 1]) rod(g, [x * (w / 2 + .013), y * (h / 2 + .013), .01], [x * (w / 2 + .013), y * (h / 2 + .013), .0165], .0028, gilt, 8)
  const top = h / 2 + .02
  for (const x of [-.066, .066]) rod(g, [x, top - .002, 0], [0, top + .028, 0], .0017, '#2a241c', 5)
  const eye = new T.Mesh(new T.TorusGeometry(.006, .0016, 6, 14), gilt)
  eye.position.y = top + .03
  g.add(eye)
  const silk = new T.MeshStandardMaterial({ color: '#b0261a', roughness: .45 })
  rod(g, [0, -top, .004], [0, -top - .026, .006], .0016, silk, 6)
  // The knot: loops of cord on a square, over a bound tassel head.
  const knot = -top - .04
  for (const [x, y] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
    const loop = new T.Mesh(new T.TorusGeometry(.008, .0022, 6, 16), silk)
    loop.position.set(x * .01, knot + y * .01, .006)
    g.add(loop)
  }
  box(g, [0, knot, .006], [.016, .016, .007], silk).rotation.z = Math.PI / 4
  rod(g, [0, knot - .018, .006], [0, knot - .032, .006], .0062, silk, 10)
  rod(g, [0, knot - .022, .006], [0, knot - .025, .006], .0068, gilt, 10)
  const r = random(19)
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, d = .005 * Math.sqrt(r())
    rod(g, [Math.cos(a) * d, knot - .03, .006 + Math.sin(a) * d], [Math.cos(a) * d * 2.4 + (r() - .5) * .003, knot - .084 - r() * .008, .006 + Math.sin(a) * d * 1.6], .0007, silk, 3)
  }
  return g
}

// One of three paper slips (0, 1, 2) hung from a nail on twine between two turned rods. The origin is its middle.
export function inkSlip(n: 0 | 1 | 2) {
  const g = new T.Group(), w = .13, h = .28
  // The paper hangs a little slack between the rods and its long edges curl forward.
  const paper = sheet(w, h, 43 + n * 2, (u, v) => .006 * (1 - 4 * v * v) * (.4 + .2 * n) + .012 * Math.max(0, Math.abs(u) - .36) * (1 - 2 * Math.abs(v)))
  const uv = paper.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setX(i, (n + uv.getX(i)) / 3)
  const front = new T.Mesh(paper, printed(slipsPicture, .9))
  front.position.z = .002
  g.add(front)
  shadow(g, w, h, .012)
  const wood = glossy({ color: '#4a3320' }, .2)
  for (const e of [-1, 1]) {
    const y = e * (h / 2 + .004)
    rod(g, [-.074, y, .006], [.074, y, .006], .0065, wood, 10)
    for (const s of [-1, 1]) rod(g, [s * .074, y, .006], [s * .086, y, .006], .0085, wood, 10)
  }
  const nail = h / 2 + .06
  for (const s of [-1, 1]) rod(g, [s * .062, h / 2 + .006, .008], [0, nail, .007], .0011, '#8a7a58', 4)
  rod(g, [0, nail, 0], [0, nail + .002, .013], .0028, '#35302a', 6)
  return g
}
