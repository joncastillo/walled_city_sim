import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { contact } from '../../../../components/props/rubbish/contact'
import { bake, block, mottled, stick, vec } from './roof-kit'

// P57 (a cutaway drawing of the City): a red and white sunshade among the pots on a roof. Stands on y = 0.

const GORES = 8, REACH = .86, RISE = .42

// A point of the canopy: gore and how far across it (0 at a rib), and v from the crown (0) to the rim (1).
// The cloth is drawn tight on the ribs and hangs and pulls in between them.
function canopy(gore: number, u: number, v: number) {
  const a = (gore + u) / GORES * Math.PI * 2, belly = Math.sin(u * Math.PI)
  // Between ribs the edge is a straight chord, not an arc.
  const chord = Math.cos(Math.PI / GORES) / Math.cos((u - .5) * Math.PI * 2 / GORES)
  const out = REACH * v * chord * (1 - .025 * belly * v)
  return vec(Math.cos(a) * out, RISE * (1 - v ** 1.9) - belly * .045 * v * v, Math.sin(a) * out)
}

// Faded striped canvas: each gore its own, with stitched seams, sun bleaching toward the crown, rain tide
// lines near the rim, bird lime and one sewn patch.
function canvasCloth() {
  return canvasMap(1024, 256, c => {
    const r = random(57), wide = 1024 / GORES
    for (let i = 0; i < GORES; i++) {
      c.fillStyle = i % 2 ? '#e4ddcc' : '#a92a38'; c.fillRect(i * wide, 0, wide, 256)
    }
    const bleach = c.createLinearGradient(0, 0, 0, 256)
    bleach.addColorStop(0, 'rgba(255,238,220,.34)'); bleach.addColorStop(.6, 'rgba(255,238,220,.06)'); bleach.addColorStop(1, 'rgba(60,44,30,.16)')
    c.fillStyle = bleach; c.fillRect(0, 0, 1024, 256)
    for (let i = 0; i < 46; i++) {
      const x = r() * 1024, y = 140 + r() * 110, w = 14 + r() * 50
      c.strokeStyle = 'rgba(96,74,44,' + (.08 + r() * .18) + ')'; c.lineWidth = 1 + r() * 2.5
      c.beginPath(); c.ellipse(x, y, w, w * (.2 + r() * .3), 0, Math.PI * .05, Math.PI * .95); c.stroke()
    }
    for (let i = 0; i < 9000; i++) { c.fillStyle = i % 2 ? '#00000014' : '#ffffff18'; c.fillRect(r() * 1024, r() * 256, 1, 3) }
    for (let i = 0; i <= GORES; i++) {
      c.fillStyle = 'rgba(40,18,14,.4)'; c.fillRect(i * wide - 2, 0, 4, 256)
      c.fillStyle = 'rgba(240,232,214,.5)'
      for (let y = 4; y < 256; y += 9) { c.fillRect(i * wide - 5, y, 1.5, 5); c.fillRect(i * wide + 4, y, 1.5, 5) }
    }
    c.fillStyle = 'rgba(232,230,218,.85)'
    for (let i = 0; i < 16; i++) { const x = r() * 1024, y = r() * 150; c.beginPath(); c.ellipse(x, y, 2 + r() * 4, 3 + r() * 8, 0, 0, 7); c.fill() }
    c.fillStyle = '#7c6a58'; c.fillRect(415, 150, 40, 34)
    c.strokeStyle = '#d8ccb0'; c.setLineDash([5, 4]); c.lineWidth = 1.5; c.strokeRect(418, 153, 34, 28)
  })
}

function cover(material: T.Material) {
  const points: number[] = [], uvs: number[] = [], faces: number[] = []
  const sheet = (across: number, down: number, at: (i: number, j: number) => [T.Vector3, number, number]) => {
    const base = points.length / 3
    for (let j = 0; j <= down; j++) for (let i = 0; i <= across; i++) {
      const [p, u, v] = at(i, j)
      points.push(p.x, p.y, p.z); uvs.push(u, v)
    }
    for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) {
      const a = base + j * (across + 1) + i, b = a + across + 1
      faces.push(a, a + 1, b, b, a + 1, b + 1)
    }
  }
  for (let g = 0; g < GORES; g++) {
    sheet(10, 10, (i, j) => [canopy(g, i / 10, j / 10), (g + i / 10) / GORES, 1 - j / 10 * .86])
    // The valance: a short skirt cut in two scallops a gore.
    sheet(16, 1, (i, j) => {
      const p = canopy(g, i / 16, 1)
      if (j) { p.y -= .055 + .045 * Math.abs(Math.sin(i / 16 * Math.PI * 2)); p.x *= 1.008; p.z *= 1.008 }
      return [p, (g + i / 16) / GORES, j ? 0 : .12]
    })
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  return new T.Mesh(geo, material)
}

export function parasol({ deck: withRoof = true } = {}) {
  const all = new T.Group(), top = new T.Group(), foot = new T.Group()
  const map = canvasCloth()
  top.add(cover(new T.MeshStandardMaterial({ map, roughness: .85, side: T.DoubleSide, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .1 })))
  const steel = mottled(575, '#9a9c98', '#5a3c28', '#d0d2ce', { size: 128, roughness: .4, metalness: .65 })
  const rust = mottled(518, '#5a382a', '#21130c', '#9a6444', { size: 128, roughness: .65, metalness: .4 })
  const wood = mottled(576, '#8a6038', '#3c2412', '#bc9060', { size: 64, roughness: .5 })
  const frame = new T.Group()
  // Ribs under the seams with their tips standing proud of the hem, and a stretcher to each from the runner.
  for (let g = 0; g < GORES; g++) {
    const rib = Array.from({ length: 9 }, (_, i) => canopy(g, 0, i / 8).add(vec(0, -.009, 0)))
    for (let i = 0; i < 8; i++) stick(frame, rib[i], rib[i + 1], .006, steel, 5)
    block(frame, rib[8].x * 1.015, rib[8].y, rib[8].z * 1.015, .018, .018, .018, wood)
    stick(frame, vec(0, -.03, 0), rib[5], .005, rust, 5)
  }
  for (const [y, radius, tall] of [[-.03, .036, .07], [RISE - .03, .04, .06]]) {
    const hub = new T.Mesh(new T.CylinderGeometry(radius, radius, tall, 12), rust)
    hub.position.y = y
    frame.add(hub)
  }
  const cap = new T.Mesh(new T.ConeGeometry(.055, .06, 12), rust)
  cap.position.y = RISE + .025
  const knob = new T.Mesh(new T.SphereGeometry(.026, 10, 8), wood)
  knob.position.y = RISE + .07
  frame.add(cap, knob)
  stick(frame, vec(0, -.36, 0), vec(0, RISE, 0), .018, steel, 10)
  top.add(bake(frame))
  // The canopy tips on its collar, leaning to keep the low sun off the seats.
  top.position.set(0, 1.93, 0)
  top.rotation.set(.38, 0, .15)
  all.add(top)

  const collar = top.position.clone().add(vec(0, -.36, 0).applyEuler(top.rotation))
  stick(foot, vec(.06, .08, -.1), collar, .022, steel, 10)
  const joint = new T.Mesh(new T.CylinderGeometry(.034, .034, .09, 12), rust)
  joint.position.copy(collar)
  joint.rotation.copy(top.rotation)
  foot.add(joint)
  stick(foot, collar.clone().add(vec(0, 0, .02)), collar.clone().add(vec(.02, -.02, .09)), .008, rust, 5)
  // A cast concrete block in an old tyre holds it against the wind off the harbour.
  const tyre = new T.Mesh(new T.TorusGeometry(.19, .065, 10, 28).rotateX(Math.PI / 2), mottled(577, '#232426', '#0a0a0b', '#55564f', { size: 128 }))
  tyre.position.set(.06, .065, -.1)
  const cement = mottled(58, '#8f9092', '#484a4c', '#c0c2c2', { size: 64 })
  const plug = new T.Mesh(new T.CylinderGeometry(.17, .17, .1, 20), cement)
  plug.position.set(.06, .06, -.1)
  const socket = new T.Mesh(new T.CylinderGeometry(.04, .045, .12, 12), rust)
  socket.position.set(.06, .16, -.1)
  foot.add(tyre, plug, socket)
  all.add(bake(foot))
  contact(all, .7, .7).position.set(.06, .006, -.1)
  if (withRoof) drawnRoof(all)
  return all
}

// The roof corner of the drawing, with its washing and figures.
function drawnRoof(all: T.Group) {
  // Washing and two small figures, as the cutaway draws on its roofs.
  const extras = new T.Group()
  const skin = mottled(575, '#e8c0a0', '#a8785a', '#f8e0cc', { size: 32 })
  const tones = ['#d86a78', '#6a98c8', '#e8e4dc', '#88b070'].map((t, i) => mottled(576 + i, t, '#404048', '#ffffff', { size: 32 }))
  stick(extras, vec(-1.9, .75, .2), vec(-.5, .75, -1.1), .012, skin)
  for (let i = 0; i < 4; i++) block(extras, -1.75 + i * .34, .55, .06 - i * .31, .24, .34, .02, tones[i]).rotation.y = .75
  for (const [i, [x, z]] of [[-.6, .7], [-.3, .85]].entries()) {
    block(extras, x, .28, z, .17, .56, .11, tones[i + 1])
    const head = new T.Mesh(new T.SphereGeometry(.09, 12, 8), skin)
    head.position.set(x, .66, z)
    extras.add(head)
  }
  extras.rotation.y = -.6
  all.add(extras)
  // The corner of roof it stands on: a pale deck with a pink rendered edge, a low rail, a hutch and pots.
  const deck = mottled(571, '#c6c8c4', '#8a8e8a', '#e8eae4', { size: 256 })
  const pink = mottled(572, '#c89a96', '#8a5e5a', '#e8c4be', { size: 128 })
  const roofBit = new T.Group()
  block(roofBit, 0, -.12, 0, 4.2, .24, 3, deck)
  block(roofBit, 0, -.72, 0, 4.1, .96, 2.9, pink)
  const rail = mottled(573, '#5a6468', '#22282a', '#98a4a8', { size: 64 })
  for (const z of [1.45, -1.45]) {
    block(roofBit, 0, .08, z, 4.2, .16, .1, deck)
    stick(roofBit, vec(-2.05, .55, z), vec(2.05, .55, z), .025, rail)
    for (let x = -2.05; x <= 2.1; x += .41) stick(roofBit, vec(x, 0, z), vec(x, .55, z), .02, rail)
  }
  block(roofBit, 1.35, .35, -.5, .9, .7, .8, deck)
  block(roofBit, 1.35, .28, -.09, .26, .5, .02, rail)
  const tank = new T.Mesh(new T.CylinderGeometry(.25, .25, .42, 16), mottled(579, '#8aa8b8', '#44606e', '#c8dce4', { size: 64 }))
  tank.position.set(-1.45, .22, -.8)
  roofBit.add(tank)
  for (let x = -1.8; x < 0; x += .3) block(roofBit, x, .16, -1.3, .22, .2, .16, mottled(580, '#7aa858', '#36561e', '#c0dc90', { size: 32 }))
  for (let x = -1.9; x < 2; x += .55) block(roofBit, x, -.6, 1.47, .24, .4, .02, rail)
  block(roofBit, 1.35, .74, -.5, 1, .08, .9, pink)
  for (const [x, z] of [[-1.5, .9], [-1.2, 1.1], [.9, 1]]) {
    const bush = new T.Mesh(new T.IcosahedronGeometry(.22, 1), mottled(574, '#6a9a48', '#2e4a1e', '#b0d080', { size: 64 }))
    bush.position.set(x, .2, z)
    roofBit.add(bush)
  }
  for (const x of [-1.7, 1.8]) { stick(roofBit, vec(x, 0, -1), vec(x, 1.6, -1), .02, rail); stick(roofBit, vec(x - .3, 1.55, -1), vec(x + .3, 1.55, -1), .012, rail) }
  const ink = new T.LineBasicMaterial({ color: '#3a3a40' })
  for (const o of [...roofBit.children]) if (o instanceof T.Mesh && o.geometry.type === 'BoxGeometry') {
    const edges = new T.LineSegments(new T.EdgesGeometry(o.geometry), ink)
    edges.position.copy(o.position)
    roofBit.add(edges)
  }
  roofBit.rotation.y = -.6
  all.add(roofBit)
}
