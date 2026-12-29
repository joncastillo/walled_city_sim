import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { stand } from './parasol-frame'
import { block, mottled, stick, vec } from './roof-kit'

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
    // Water runs down the weave and collects at the fold above the skirt.
    for (let i = 0; i < 380; i++) {
      const x = r() * 1024, y = 220 - r() ** 2 * 155
      const stain = c.createLinearGradient(0, y, 0, 224)
      stain.addColorStop(0, '#60462800')
      stain.addColorStop(1, '#6046281a')
      c.fillStyle = stain
      c.fillRect(x, y, 1 + r() * 7, 224 - y)
    }
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = i % 2 ? '#00000010' : '#ffffff14'
      c.fillRect(r() * 1024, r() * 256, 1, 3)
    }
    c.fillStyle = '#492c2055'
    c.fillRect(0, 222, 1024, 2)
    c.fillRect(0, 251, 1024, 1)
    c.fillStyle = '#f5e6cd88'
    for (let x = 0; x < 1024; x += 4) c.fillRect(x, 250, 2, 1)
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
  const across = 24
  for (let g = 0; g < GORES; g++) {
    // Leave the crown open for the ferrule. Use the same vertices on both sides of the fold.
    sheet(across, 12, (i, j) => {
      const u = i / across, v = .05 + .95 * j / 12
      const p = canopy(g, u, v)
      if (!j) p.multiplyScalar(.04 / Math.hypot(p.x, p.z)).setY(RISE - .0015)
      return [p, (g + u) / GORES, 1 - v * .875]
    })
    // A loose skirt gathers under each stretched panel and turns back at the bottom.
    const rows = [0, .34, .72, .91, .96, 1]
    sheet(across, rows.length - 1, (i, j) => {
      const u = i / across, t = rows[j], p = canopy(g, u, 1)
      const wave = Math.sin(2 * Math.PI * u)
      const fold = Math.sin(u * Math.PI) * Math.sin(10 * Math.PI * u + g * 1.7 + t * .6)
      const flare = t * (.008 + .013 * fold) + (j === 4 ? .003 : 0)
      p.x *= 1 + flare
      p.z *= 1 + flare
      p.y -= t * (.054 + .046 * Math.abs(wave) + .006 * wave * Math.cos(g) + .004 * fold)
      return [p, (g + u) / GORES, .125 - t * .121]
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
  const all = new T.Group(), top = new T.Group()
  const map = canvasCloth()
  const weave = canvasMap(512, 256, c => {
    const r = random(572)
    for (let y = 0; y < 256; y += 2) {
      c.fillStyle = '#888888'
      c.fillRect(0, y, 512, 2)
      for (let x = y % 4; x < 512; x += 4) {
        c.fillStyle = r() < .5 ? '#aaaaaa' : '#bbbbbb'
        c.fillRect(x, y, 2, 1)
      }
    }
  })
  top.add(cover(new T.MeshStandardMaterial({
    map, roughness: .91, side: T.DoubleSide, bumpMap: weave, bumpScale: .22,
    emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .055,
  })))
  top.position.set(0, 1.93, 0)
  top.rotation.set(.38, 0, .15)
  all.add(top)
  const ribs = Array.from({ length: GORES }, (_, g) =>
    Array.from({ length: 9 }, (_, i) => {
      const v = i === 0 ? .041 / REACH : i === 8 ? .96 : i / 8
      return canopy(g, 0, v).add(vec(0, -.012, 0))
    }))
  stand(all, top, RISE, ribs)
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
