import * as T from 'three'
import { telephone } from '../../../../components/props/telephone'
import { shelfTag } from '../../../../components/retail/shelf-tag'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'

// The stall's telephone, lent out to neighbours: an ivory set on a lace-edged cloth, a coin tin for calls,
// the message pad and pencil, account books and the line running to its box on the wall. Stall frame.
export function telephoneCorner(g: T.Group) {
  const x = 2.86, y = .845, z = -5.1
  const phone = telephone(g, x, y + .0028, z, false, '#cfc3a0', false, 'inset')
  cloth(g, x, y + .0025, z, phone.rotation.y)
  // The number, on a card pinned to the bench edge below it.
  const slip = shelfTag('\u96fb\u8a71', '3-821 457', .12)
  slip.position.set(x, .835, -4.622)
  g.add(slip)
  rod(g, [x, .8625, -4.622], [x, .8625, -4.619], .0028, '#9a7c3c', 10)
  // Small things fit the gaps between the valve set on the left and the loose radio parts in front.
  accountBooks(g, 2.7105, y + .001, -4.692)
  pad(g, 2.99, .8468, -4.895)
  coinTin(g, 2.69, .849, -4.99)
  for (const [at, depth, wide, deep] of [[2.7105, -4.692, .1, .12], [2.69, -4.99, .09, .09], [2.99, -4.895, .11, .15]]) {
    const shade = contactShadow(wide, deep, y + .0008)
    shade.position.x = at
    shade.position.z = depth
    g.add(shade)
  }
  // The line, clipped up the wall to its connector box.
  const outlet = (depth: number): [number, number, number] =>
    new T.Vector3(0, .03, depth).applyEuler(phone.rotation).add(phone.position).toArray()
  wire(g, [
    outlet(.1103), outlet(.12), [2.933, .861, -5.232], [2.99, .8525, -5.25],
    [3.033, .852, -5.286], [3.035, .864, -5.304], [3.035, .91, -5.314], [3.035, 1.1147, -5.314],
  ], .0032, '#b9b29c')
  box(g, [3.035, 1.14, -5.315], [.038, .05, .018], '#cfc8b4')
  rod(g, [3.035, 1.14, -5.3058], [3.035, 1.14, -5.304], .004, '#77726a', 8)
}

// A white cloth gone the colour of tea, with a scalloped crochet border.
function cloth(g: T.Group, x: number, y: number, z: number, phoneYaw: number) {
  const yaw = .07, angle = phoneYaw - yaw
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
    // Shade the thread itself, leaving the holes clear even where the lace lifts.
    c.save()
    c.globalCompositeOperation = 'source-atop'
    c.translate(128, 112)
    c.scale(256 / .3, 224 / .26)
    c.rotate(-angle)
    for (let i = 0; i < 16; i++) {
      const reach = .088 + i * .0025
      c.fillStyle = 'rgba(30,18,8,.075)'
      c.beginPath()
      c.roundRect(-reach, -reach - .002, reach * 2, reach * 2 + .004, .016 + .001 * i)
      c.fill()
    }
    for (const dx of [-.08, .08]) for (const dz of [-.082, .082]) {
      const shade = c.createRadialGradient(dx, dz, .009, dx, dz, .019)
      shade.addColorStop(0, '#180f08ca')
      shade.addColorStop(1, '#180f0800')
      c.fillStyle = shade
      c.fillRect(dx - .02, dz - .02, .04, .04)
    }
    c.restore()
  })
  // Nearly flat under the set, so the feet and their shade lie on it; the loose border ripples and one corner lifts.
  const geometry = new T.PlaneGeometry(.3, .26, 30, 26).rotateX(-Math.PI / 2), at = geometry.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i), v = at.getZ(i)
    const loose = T.MathUtils.smoothstep(Math.max(Math.abs(u) / .15, Math.abs(v) / .13), .76, 1)
    const corner = Math.max(0, 1 - Math.hypot(u - .15, v - .13) / .06)
    const px = u * Math.cos(angle) - v * Math.sin(angle)
    const pz = u * Math.sin(angle) + v * Math.cos(angle)
    const free = T.MathUtils.smoothstep(Math.max(Math.abs(px), Math.abs(pz)), .108, .13)
    at.setY(i, free * (loose * (.0009 + .0008 * Math.sin(u * 140 + v * 90)) + corner * corner * .007))
  }
  geometry.computeVertexNormals()
  const sheet = new T.Mesh(geometry, new T.MeshStandardMaterial({ map, roughness: 1, alphaTest: .5, side: T.DoubleSide }))
  sheet.position.set(x, y, z)
  sheet.rotation.y = yaw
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

const finish = (map: T.Texture, roughness: number, metalness = 0) => new T.MeshStandardMaterial({ map, roughness, metalness })

// Two pocket account books, unevenly stacked: two boards round a block of thumbed leaves.
function accountBooks(g: T.Group, x: number, y: number, z: number) {
  const r = random(641)
  const sheet = (base: string, draw: (c: CanvasRenderingContext2D) => void = () => {}) => canvasMap(128, 192, c => {
    c.fillStyle = base
    c.fillRect(0, 0, 128, 192)
    // The cloth's weave, then corners and edges rubbed through to the board.
    for (let i = 0; i < 1500; i++) { c.fillStyle = r() < .5 ? '#ffffff12' : '#0000001c'; c.fillRect(r() * 128, r() * 192, 1 + r() * 3, 1) }
    for (let i = 0; i < 130; i++) {
      const side = r() < .5, far = r() < .5
      c.fillStyle = `rgba(178,152,112,${.12 + r() * .35})`
      c.fillRect(side ? (far ? 128 - r() * 5 : r() * 5) : r() * 128, side ? r() * 192 : far ? 192 - r() * 5 : r() * 5, 1 + r() * 3, 1 + r() * 4)
    }
    draw(c)
  })
  const leaves = finish(canvasMap(256, 32, c => {
    c.fillStyle = '#cdbf98'
    c.fillRect(0, 0, 256, 32)
    for (let i = 1; i < 32; i += 2) { c.fillStyle = `rgba(92,70,40,${.15 + r() * .35})`; c.fillRect(0, i, 256, 1) }
    for (let i = 0; i < 24; i++) { c.fillStyle = `rgba(82,56,28,${.08 + r() * .12})`; c.fillRect(r() * 256, 0, 6 + r() * 30, 32) }
  }), .95)
  for (const [i, [color, yaw, dx]] of ([['#263f4c', .03, 0], ['#6e241e', -.02, 0]] as const).entries()) {
    const book = new T.Group()
    book.position.set(x + dx, y + i * .0128, z)
    book.rotation.y = yaw
    g.add(book)
    const cloth = finish(sheet(color), .8)
    const top = i < 1 ? cloth : finish(sheet(color, c => {
      c.fillStyle = '#d6c8a0'
      c.fillRect(34, 30, 60, 100)
      c.strokeStyle = '#8a2a1c'
      c.lineWidth = 2
      c.strokeRect(38, 34, 52, 92)
      c.fillStyle = '#21180e'
      c.textAlign = 'center'
      c.font = '30px "KaiTi","Noto Serif CJK TC",serif'
      for (const [k, word] of ['\u6578', '\u7c3f'].entries()) c.fillText(word, 64, 70 + k * 36)
    }), .8)
    const part = (size: [number, number, number], at: [number, number, number], material: T.Material | T.Material[]) => {
      const mesh = new T.Mesh(new T.BoxGeometry(...size), material)
      mesh.position.set(...at)
      book.add(mesh)
    }
    part([.076, .0022, .106], [0, .0011, 0], cloth)
    part([.07, .0082, .1], [.0016, .0063, 0], leaves)
    part([.076, .0022, .106], [0, .0115, 0], [cloth, cloth, top, cloth, cloth, cloth])
    // The bound back, rounded, on the side away from the set.
    const spine = new T.Mesh(new T.CylinderGeometry(.0063, .0063, .106, 12, 1, false, Math.PI, Math.PI).rotateX(Math.PI / 2).scale(.6, 1, 1), cloth)
    spine.position.set(-.038, .0063, 0)
    book.add(spine)
  }
}

// A slotted milk powder tin for the fifty cents a call: rolled seams, a scuffed paper label and rust at the rims.
function coinTin(g: T.Group, x: number, y: number, z: number) {
  const r = random(911)
  const steel = finish(canvasMap(256, 256, c => {
    c.fillStyle = '#c4c0b0'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 260; i++) { c.fillStyle = r() < .5 ? '#ffffff30' : '#5a564830'; c.fillRect(r() * 256, r() * 256, 4 + r() * 30, 1) }
    for (let i = 0; i < 150; i++) { c.fillStyle = `rgba(122,66,24,${.15 + r() * .5})`; c.beginPath(); c.arc(r() * 256, r() * 256, .5 + r() ** 3 * 9, 0, 7); c.fill() }
  }), .38, .7)
  const label = finish(canvasMap(512, 128, c => {
    c.fillStyle = '#9a3226'
    c.fillRect(0, 0, 512, 128)
    c.fillStyle = '#d9c99c'
    c.fillRect(0, 10, 512, 5); c.fillRect(0, 113, 512, 5)
    c.textAlign = 'center'
    // Two faces of the same label, so one shows from either side.
    for (const at of [128, 384]) {
      c.fillStyle = '#d9c99c'
      c.beginPath(); c.ellipse(at, 64, 76, 40, 0, 0, 7); c.fill()
      c.fillStyle = '#7a2016'
      c.font = '900 40px "KaiTi","Noto Serif CJK TC",serif'
      c.fillText('\u5976\u7c89', at, 78)
    }
    for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(226,214,184,${r() * .4})`; c.fillRect(r() * 512, r() * 128, 1 + r() * 9, 1) }
    for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(52,34,16,${.06 + r() * .16})`; c.beginPath(); c.arc(r() * 512, r() * 128, 3 + r() * 18, 0, 7); c.fill() }
    // The paper's overlapped join, lifting a little.
    c.fillStyle = '#4a1a10'; c.fillRect(300, 0, 2, 128)
  }), .68)
  const add = (geometry: T.BufferGeometry, material: T.Material | string, up: number) => {
    const mesh = new T.Mesh(geometry, material as T.Material)
    mesh.position.set(x, y + up, z)
    g.add(mesh)
    return mesh
  }
  add(new T.CylinderGeometry(.032, .032, .084, 40), steel, .042)
  add(new T.CylinderGeometry(.0325, .0325, .058, 40, 1, true), label, .042).rotation.y = -.5
  for (const [up, radius] of [[.0017, .0325], [.0755, .0322], [.0838, .0325]]) add(new T.TorusGeometry(radius, .0017, 8, 40).rotateX(Math.PI / 2), steel, up)
  add(new T.TorusGeometry(.022, .0006, 6, 40).rotateX(Math.PI / 2), steel, .0842)
  // The slot, knifed through the lid with its lips pushed down.
  const slot = new T.MeshStandardMaterial({ color: '#14110c', roughness: .9 })
  add(new T.BoxGeometry(.028, .0004, .0036), slot, .0848).rotation.y = .5
  for (const s of [-1, 1]) {
    const lip = add(new T.BoxGeometry(.03, .0008, .0014), steel, .0848)
    lip.position.x += Math.sin(.5) * .0028 * s
    lip.position.z += Math.cos(.5) * .0028 * s
    lip.rotation.y = .5
  }
}

// A ruled message pad with a dog-eared top leaf and a pencil on a string.
function pad(g: T.Group, x: number, y: number, z: number) {
  const block = new T.Group()
  const edges = finish(canvasMap(128, 32, c => {
    c.fillStyle = '#ddd4b8'
    c.fillRect(0, 0, 128, 32)
    c.fillStyle = '#8b7c5a80'
    for (let i = 2; i < 32; i += 3) c.fillRect(0, i, 128, 1)
  }), .95)
  const stack = new T.Mesh(new T.BoxGeometry(.085, .012, .12), edges)
  stack.position.y = .006
  block.add(stack)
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
  // The top leaf's corner, turned up.
  const curl = new T.BufferGeometry().setFromPoints([[.0415, .0128, .041], [.0415, .0128, .059], [.024, .0128, .059], [.0415, .0128, .041], [.024, .0128, .059], [.03, .019, .048]]
    .map(p => new T.Vector3(...p as [number, number, number])))
  curl.computeVertexNormals()
  block.add(new T.Mesh(curl, new T.MeshStandardMaterial({ color: '#d9cfb0', roughness: .9, side: T.DoubleSide })))
  pencil(g, new T.Vector3(x - .02, y + .0165, z + .045), new T.Vector3(x + .066, y + .0165, z + .006))
  // Its string, tied through the pad's binding.
  const knot = new T.Vector3(-.03, .0165, -.054).applyAxisAngle(new T.Vector3(0, 1, 0), block.rotation.y).add(block.position)
  wire(g, [[x - .021, y + .0165, z + .0455], [x - .047, y + .0142, z + .051], [x - .062, y + .002, z + .022], [x - .066, y + .0015, z - .025],
    [x - .053, y + .012, knot.z + .004], [knot.x, knot.y, knot.z]], .0007, '#8d8268')
}

// A six-sided pencil, sharpened with a knife, the lead showing.
function pencil(g: T.Group, butt: T.Vector3, tip: T.Vector3) {
  const length = butt.distanceTo(tip), body = new T.Group()
  body.position.copy(butt)
  body.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), tip.clone().sub(butt).normalize())
  g.add(body)
  const part = (top: number, bottom: number, from: number, to: number, color: string, roughness: number) => {
    const mesh = new T.Mesh(new T.CylinderGeometry(top, bottom, to - from, 6), new T.MeshStandardMaterial({ color, roughness, flatShading: true }))
    mesh.position.y = (from + to) / 2
    body.add(mesh)
  }
  part(.0037, .0037, 0, length - .014, '#b98a1e', .38)
  part(.0012, .0037, length - .014, length - .003, '#c39a6c', .85)
  part(.00015, .0012, length - .003, length, '#34332f', .35)
}
