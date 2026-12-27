import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A narrow steel door left ajar on a lit room, as at the right of public/references/city3.jpg: orange light and a
// hung cloth in the gap, a broken pane of hammered glass in the leaf and close bars over it. It stands less than
// 12 cm proud of its wall, so the room is painted, not built. Faces +z, origin on the floor under the middle.
function steel(seed: number) {
  const map = canvasMap(256, 512, c => {
    const r = random(seed)
    c.fillStyle = '#23323b'; c.fillRect(0, 0, 256, 512)
    for (let i = 0; i < 110; i++) { c.fillStyle = i % 4 === 0 ? '#6b3a1e66' : i % 4 === 1 ? '#8fb0bc26' : '#06080a4a'; c.fillRect(r() * 256, r() * 512, 2 + r() * 14, 8 + r() * r() * 150) }
    for (let i = 0; i < 1800; i++) { c.fillStyle = r() < .6 ? '#00000050' : '#b8ccd030'; c.fillRect(r() * 256, r() * 512, 1.5, 1.5) }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.4, roughness: .5, metalness: .45 })
}

export function ajarDoor({ width = .46, high = 2.02, seed = 17 } = {}) {
  const g = new T.Group(), r = random(seed), iron = steel(seed)
  const room = new T.Mesh(new T.PlaneGeometry(width, high), new T.MeshBasicMaterial({ map: canvasMap(128, 512, c => {
    const glow = c.createRadialGradient(92, 150, 8, 80, 200, 300)
    glow.addColorStop(0, '#f2a052'); glow.addColorStop(.35, '#a4511f'); glow.addColorStop(1, '#1c0d06')
    c.fillStyle = glow; c.fillRect(0, 0, 128, 512)
    c.fillStyle = '#2a140880'; c.fillRect(0, 300, 128, 12); c.fillRect(20, 312, 60, 200)
  }) }))
  room.position.set(0, high / 2, .008)
  g.add(room)
  // A cloth over a cord inside, hanging in folds.
  const cloth = new T.PlaneGeometry(.17, .56, 12, 10), at = cloth.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), down = .5 - at.getY(i) / .56
    at.setXYZ(i, x * (1 - .18 * down), at.getY(i) - (down > .9 ? Math.sin(x * 60) * .02 : 0), Math.sin(x * 90) * .012 * (.3 + down))
  }
  cloth.computeVertexNormals()
  const hung = new T.Mesh(cloth, new T.MeshStandardMaterial({ color: '#c4582a', emissive: '#4a1a08', roughness: 1, side: T.DoubleSide }))
  hung.position.set(width * .24, high - .46, .03)
  g.add(hung)
  rod(g, [0, high - .175, .03], [width / 2, high - .17, .03], .004, '#1a1410')
  for (const s of [-1, 1]) box(g, [s * (width / 2 + .032), (high + .08) / 2, .035], [.064, high + .08, .07], iron)
  box(g, [0, high + .05, .035], [width + .14, .07, .08], iron)
  box(g, [0, .025, .045], [width + .12, .05, .09], '#3c3a35')
  // The leaf, hung on the left jamb and pushed a little way out. It covers two thirds of the opening.
  const leaf = new T.Group()
  leaf.position.set(-width / 2, 0, .045)
  leaf.rotation.y = -.16
  g.add(leaf)
  const w = width * .68
  for (const x of [.022, w - .022]) box(leaf, [x, high / 2, 0], [.044, high - .02, .034], iron)
  for (const y of [.05, .5, 1.02, 1.3, high - .04]) box(leaf, [w / 2, y, 0], [w, .075, .036], iron)
  box(leaf, [w / 2, .53, -.006], [w - .06, .94, .014], iron)
  // The pane: hammered glass, the lower corner knocked out of it.
  const glass = canvasMap(128, 128, c => {
    const q = random(seed + 9)
    c.fillStyle = '#4c5c62'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 420; i++) { c.fillStyle = q() < .5 ? '#c8dce040' : '#0a121650'; c.beginPath(); c.ellipse(q() * 128, q() * 128, 2 + q() * 5, 1.5 + q() * 4, q() * 3, 0, 7); c.fill() }
  })
  const shape = new T.Shape([[0, .09], [.3, 0], [.55, .06], [1, 0], [1, 1], [0, 1]].map(([u, v]) => new T.Vector2((u - .5) * (w - .09), (v - .5) * .21)))
  const pane = new T.ShapeGeometry(shape), uv = pane.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / (w - .09) + .5, uv.getY(i) / .21 + .5)
  const glazed = new T.Mesh(pane, new T.MeshStandardMaterial({ map: glass, bumpMap: glass, bumpScale: 3, roughness: .15, metalness: .2, transparent: true, opacity: .86, side: T.DoubleSide }))
  glazed.position.set(w / 2, 1.16, .006)
  leaf.add(glazed)
  for (let x = .075; x < w - .05; x += .042) rod(leaf, [x, 1.33, .008], [x + (r() - .5) * .006, high - .08, .008], .0065, iron, 6)
  box(leaf, [w - .065, 1.02, .03], [.07, .03, .02], '#77807e')
  for (const y of [.3, high - .3]) rod(leaf, [0, y - .045, .012], [0, y + .045, .012], .014, '#5a6468', 8)
  return g
}
