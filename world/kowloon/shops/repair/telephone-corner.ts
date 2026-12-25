import * as T from 'three'
import { telephone } from '../../../../components/props/telephone'
import { shelfTag } from '../../../../components/retail/shelf-tag'
import { box, random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// The stall's telephone, lent out to neighbours: an ivory set on a lace-edged cloth, a coin tin for calls,
// the message pad and pencil, account books and the line running to its box on the wall. Stall frame.
export function telephoneCorner(g: T.Group) {
  const x = 2.86, y = .845, z = -5.1
  cloth(g, x, y + .0025, z)
  telephone(g, x, y + .0035, z, false, '#cfc3a0', false)
  // The number, on a card pinned to the bench edge below it.
  const slip = shelfTag('\u96fb\u8a71', '3-821 457', .12)
  slip.position.set(x, .835, -4.622)
  g.add(slip)
  rod(g, [x, .8625, -4.622], [x, .8625, -4.619], .0028, '#9a7c3c', 10)
  for (let i = 0; i < 3; i++) {
    const cover = i % 2 ? '#2c4a5a' : '#8a2a22'
    box(g, [2.665, .849 + i * .0125, -5.11], [.11, .0115, .17], cover).rotation.y = .06 * i
    box(g, [2.668, .849 + i * .0125, -5.107], [.111, .0075, .164], '#cfc4a2').rotation.y = .06 * i
  }
  pad(g, 2.99, .846, -4.95)
  // A slotted milk powder tin for the fifty cents a call.
  const tin = new T.MeshStandardMaterial({ color: '#b9b4a2', roughness: .34, metalness: .75 })
  rod(g, [2.705, .845, -4.95], [2.705, .93, -4.95], .032, tin, 24)
  rod(g, [2.705, .862, -4.95], [2.705, .913, -4.95], .0328, '#9a3226', 24)
  for (const at of [.848, .929]) rod(g, [2.705, at - .002, -4.95], [2.705, at + .002, -4.95], .0338, tin, 24)
  box(g, [2.705, .9312, -4.95], [.028, .001, .004], '#14110c').rotation.y = .5
  // The line, clipped up the wall to its connector box.
  wire(g, [[2.902, .8785, -5.193], [2.918, .855, -5.226], [2.99, .849, -5.245], [3.04, .849, -5.3], [3.04, 1.02, -5.316], [3.035, 1.12, -5.314]], .0032, '#b9b29c')
  box(g, [3.035, 1.14, -5.315], [.038, .05, .018], '#cfc8b4')
  rod(g, [3.035, 1.14, -5.308], [3.035, 1.14, -5.304], .004, '#77726a', 8)
}

// A white cloth gone the colour of tea, with a scalloped crochet border.
function cloth(g: T.Group, x: number, y: number, z: number) {
  const r = random(5303)
  const map = canvasMap(256, 224, c => {
    c.clearRect(0, 0, 256, 224)
    for (let i = 0; i < 256; i += 16) for (const [cx, cy] of [[i + 8, 10], [i + 8, 214]]) scallop(c, cx, cy)
    for (let i = 0; i < 224; i += 16) for (const [cx, cy] of [[10, i + 8], [246, i + 8]]) scallop(c, cx, cy)
    c.fillStyle = '#b5a783'
    c.fillRect(12, 12, 232, 200)
    c.strokeStyle = '#8d7f5e'
    c.lineWidth = 2
    for (let i = 24; i < 244; i += 12) { c.beginPath(); c.moveTo(i, 20); c.lineTo(i, 30); c.moveTo(i, 194); c.lineTo(i, 204); c.stroke() }
    c.strokeRect(34, 36, 188, 152)
    // The weave, then the two creases left from being folded in a drawer.
    for (let i = 13; i < 212; i += 3) { c.fillStyle = i % 2 ? '#fff4d41c' : '#4a3a1c1c'; c.fillRect(12, i, 232, 1) }
    for (let i = 13; i < 244; i += 3) { c.fillStyle = i % 2 ? '#fff4d414' : '#4a3a1c14'; c.fillRect(i, 12, 1, 200) }
    for (const [cx, cy, w, h] of [[92, 12, 2, 200], [12, 118, 232, 2]]) {
      c.fillStyle = '#6e5c3840'; c.fillRect(cx, cy, w, h)
      c.fillStyle = '#e6d8b048'; c.fillRect(cx + (w < h ? 2 : 0), cy + (w < h ? 0 : 2), w, h)
    }
    for (let i = 0; i < 18; i++) { c.fillStyle = `rgba(104,70,28,${.08 + r() * .14})`; c.beginPath(); c.arc(30 + r() * 196, 30 + r() * 164, 4 + r() * 18, 0, 7); c.fill() }
  })
  // Nearly flat under the set, so the feet and their shade lie on it; the loose border ripples and one corner lifts.
  const geometry = new T.PlaneGeometry(.3, .26, 30, 26).rotateX(-Math.PI / 2), at = geometry.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i), v = at.getZ(i)
    const loose = T.MathUtils.smoothstep(Math.max(Math.abs(u) / .15, Math.abs(v) / .13), .76, 1)
    const corner = Math.max(0, 1 - Math.hypot(u - .15, v - .13) / .06)
    at.setY(i, loose * (.0009 + .0008 * Math.sin(u * 140 + v * 90)) + corner * corner * .007)
  }
  geometry.computeVertexNormals()
  const sheet = new T.Mesh(geometry, new T.MeshStandardMaterial({ map, roughness: 1, alphaTest: .5, side: T.DoubleSide }))
  sheet.position.set(x, y, z)
  sheet.rotation.y = .07
  g.add(sheet)
}
function scallop(c: CanvasRenderingContext2D, x: number, y: number) {
  c.fillStyle = '#b5a783'
  c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill()
  c.globalCompositeOperation = 'destination-out'
  c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill()
  for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(x + Math.cos(i * 1.047) * 5.6, y + Math.sin(i * 1.047) * 5.6, 1.2, 0, 7); c.fill() }
  c.globalCompositeOperation = 'source-over'
}

// A ruled message pad with a dog-eared top leaf and a pencil on a string.
function pad(g: T.Group, x: number, y: number, z: number) {
  const block = new T.Group()
  box(block, [0, .006, 0], [.085, .012, .12], '#d8d0b6')
  const map = canvasMap(128, 180, c => {
    c.fillStyle = '#e8e1c6'
    c.fillRect(0, 0, 128, 180)
    c.fillStyle = '#6a86a0'
    for (let i = 30; i < 172; i += 13) c.fillRect(6, i, 116, 1)
    c.fillStyle = '#a8402e'
    c.fillRect(22, 0, 1.5, 180)
    c.strokeStyle = '#2a3558'
    c.lineWidth = 1.3
    // Pencilled strokes of a message, too small to read.
    const r = random(88)
    for (let row = 0; row < 7; row++) for (let i = 0; i < 4 + r() * 8; i++) {
      const px = 28 + i * 8, py = 38 + row * 13
      c.beginPath(); c.moveTo(px, py - r() * 8); c.lineTo(px + r() * 6, py); c.moveTo(px, py - 4); c.lineTo(px + 6, py - 3 - r() * 3); c.stroke()
    }
  })
  const leaf = new T.Mesh(new T.PlaneGeometry(.083, .118).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map, roughness: .9 }))
  leaf.position.y = .0125
  block.add(leaf)
  box(block, [0, .0135, -.054], [.087, .003, .014], '#8a2a22')
  block.position.set(x, y, z)
  block.rotation.y = -.25
  g.add(block)
  rod(g, [x - .02, y + .016, z + .045], [x + .06, y + .016, z + .01], .0038, '#c49a2a', 6)
  rod(g, [x + .06, y + .016, z + .01], [x + .071, y + .016, z + .005], .0024, '#c9a472', 6)
}
