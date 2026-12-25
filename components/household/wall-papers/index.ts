// Lucky papers that hang on shop and home walls: the diamond fuk paper with its incense shelf, a framed blessing card
// and red-ink paper slips. Metres; each faces +Z with the wall behind it at z 0. The lettering comes from the picture
// files beside this module (guide.mjs draws the flat guides).
import * as T from 'three'
import { box, random, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { glossy } from '../../../materials/shop-reflection'
import { frameBrass, mouldedFrame } from './frame'
import { knotTassel, silkCord } from './tassel'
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

// What has collected on the card and its pane: paper browned from the edges in, foxing spots, dust lying along the
// bottom of the glass and one wiped smear.
let age: T.MeshStandardMaterial | undefined
function glassGrime() {
  return age ??= new T.MeshStandardMaterial({ roughness: .9, transparent: true, depthWrite: false, map: canvasMap(256, 344, c => {
    const r = random(1989)
    for (const [x, y, dx, dy, reach, tone] of [[0, 0, 1, 0, 30, '74'], [256, 0, -1, 0, 24, '60'], [0, 0, 0, 1, 26, '48'], [0, 344, 0, -1, 64, '90']] as const) {
      const fade = c.createLinearGradient(x, y, x + dx * reach, y + dy * reach)
      fade.addColorStop(0, '#6a4618' + tone)
      fade.addColorStop(1, '#6a461800')
      c.fillStyle = fade
      c.fillRect(0, 0, 256, 344)
    }
    for (let i = 0; i < 110; i++) {
      c.fillStyle = i % 3 ? '#7a481c58' : '#4a2a1070'
      c.beginPath()
      c.arc(r() * 256, 344 - r() ** 1.7 * 344, .4 + r() ** 3 * 4, 0, 6.3)
      c.fill()
    }
    for (let i = 0; i < 900; i++) {
      c.fillStyle = '#b8a88834'
      c.fillRect(r() * 256, 344 - r() ** 3 * 46, 1 + r(), 1)
    }
    // One wipe of a sleeve has thinned the film.
    c.filter = 'blur(9px)'
    c.strokeStyle = '#e8e4d80e'
    c.lineCap = 'round'
    c.lineWidth = 30
    c.beginPath()
    c.moveTo(150, 250)
    c.quadraticCurveTo(195, 212, 232, 205)
    c.stroke()
  }) })
}

// A framed calendar card for a family's safety: dark moulded wood with a beaded brass edge, the card behind a pane,
// hung by a cord from a brass eye with a red knot and tassel below. The origin is the middle of the card; the eye is
// centred `h / 2 + .046` above it.
export function blessingCard() {
  const g = new T.Group(), w = .172, h = .232
  const card = new T.Mesh(sheet(w + .008, h + .008, 5, () => 0), printed(blessingPicture, .7))
  g.add(card)
  g.add(mouldedFrame(w, h))
  const grime = new T.Mesh(new T.PlaneGeometry(w, h), glassGrime())
  grime.position.z = .0058
  g.add(grime)
  const pane = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshPhongMaterial({ color: '#c8d8d4', transparent: true, opacity: .07,
    depthWrite: false, shininess: 120, specular: 0x777777 }))
  pane.position.z = .0065
  g.add(pane)
  const brass = frameBrass()
  // Brass pins at the mitres.
  for (const x of [-1, 1]) for (const y of [-1, 1]) rod(g, [x * (w / 2 + .013), y * (h / 2 + .013), .01], [x * (w / 2 + .013), y * (h / 2 + .013), .0165], .0028, brass, 8)
  const top = h / 2 + .02
  const ring = (radius: number, y: number, x = 0, z = 0) => {
    const m = new T.Mesh(new T.TorusGeometry(radius, .0012, 6, 14), brass)
    m.position.set(x, y, z)
    g.add(m)
  }
  // A cord knotted through two screw eyes in the top rail, drawn up to the hanging eye.
  for (const x of [-.066, .066]) {
    rod(g, [x, top - .004, 0], [x, top + .002, 0], .0013, brass, 6)
    ring(.0036, top + .0045, x)
    g.add(silkCord([[x, top + .0065, 0], [x / 2, top + .0132, 0], [0, top + .021, 0]], .0012))
    // The knotted end hangs short of the frame.
    g.add(silkCord([[x, top + .007, 0], [x * 1.06, top + .004, .003], [x * 1.09, top - .004, .006]], .0008))
  }
  ring(.006, top + .026)
  const tassel = knotTassel(brass)
  tassel.position.set(0, -top + .002, .006)
  g.add(tassel)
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
    rod(g, [-.068, y, .006], [.068, y, .006], .0065, wood, 10)
    for (const s of [-1, 1]) rod(g, [s * .068, y, .006], [s * .078, y, .006], .0085, wood, 10)
  }
  const nail = h / 2 + .06
  for (const s of [-1, 1]) rod(g, [s * .056, h / 2 + .006, .008], [0, nail, .007], .0011, '#8a7a58', 4)
  rod(g, [0, nail, 0], [0, nail + .002, .013], .0028, '#35302a', 6)
  return g
}
