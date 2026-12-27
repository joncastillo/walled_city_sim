import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { canvasMap } from '../../../materials/canvas-map'
import { aged } from '../../../materials/oxidation'
import { reclaimed } from '../../../materials/reclaimed'
import { random } from '../../../../engine/objects'

// Small textured goods for the shop benches and floors. All names and labels are invented.
// Every item stands on y = 0 unless said otherwise.

const made = new Map<string, T.Material>()
function once<M extends T.Material>(key: string, build: () => M) {
  if (!made.has(key)) made.set(key, build())
  return made.get(key) as M
}

function blotches(c: CanvasRenderingContext2D, w: number, h: number, n: number, ink: string, seed: number, size = 9) {
  const r = random(seed)
  for (let i = 0; i < n; i++) {
    c.fillStyle = `rgba(${ink},${.04 + r() * .16})`
    c.beginPath(); c.ellipse(r() * w, r() * h, 1 + r() * r() * size, 1 + r() * r() * size * .6, r() * 3, 0, 7); c.fill()
  }
}
function scratches(c: CanvasRenderingContext2D, w: number, h: number, n: number, seed: number) {
  const r = random(seed)
  for (let i = 0; i < n; i++) {
    c.strokeStyle = r() < .5 ? 'rgba(235,232,220,.35)' : 'rgba(30,24,18,.3)'
    const x = r() * w, y = r() * h
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 40, y + (r() - .5) * 9); c.stroke()
  }
}

// Worked tool steel: dull, scratched, brown at the pits.
export function toolSteel(tone = '#8f908a') {
  return once('steel' + tone, () => {
    const map = canvasMap(256, 256, c => {
      c.fillStyle = tone; c.fillRect(0, 0, 256, 256)
      blotches(c, 256, 256, 260, '40,30,22', 11, 8); blotches(c, 256, 256, 90, '122,62,26', 12, 7); blotches(c, 256, 256, 70, '240,238,228', 13, 6)
      scratches(c, 256, 256, 160, 14)
    })
    const m = new T.MeshStandardMaterial({ map, roughness: .42, metalness: .65, envMapIntensity: .6 })
    m.userData.grain = .25
    return m
  })
}

function at(g: T.Object3D, geo: T.BufferGeometry, mat: T.Material | T.Material[], x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, mat)
  m.position.set(x, y, z); g.add(m)
  return m
}

// A double open-ended spanner lying flat along +X, its jaws cut into the heads.
export function wrench(length = .2) {
  const g = new T.Group(), head = length * .095, neck = length * .04, half = length / 2 - head
  const jaw = head * .46, a = Math.asin(neck / head), mouth = Math.asin(jaw / head)
  const s = new T.Shape()
  // Right head: from the lower neck round to the mouth, into the slot, out again and back to the upper neck.
  s.moveTo(-half + Math.cos(a) * head, -neck)
  s.lineTo(half - Math.cos(a) * head, -neck)
  s.absarc(half, 0, head, Math.PI + a, Math.PI * 2 - mouth, false)
  s.lineTo(half, -jaw); s.lineTo(half, jaw)
  s.absarc(half, 0, head, mouth, Math.PI - a, false)
  s.lineTo(-half + Math.cos(a) * head, neck)
  s.absarc(-half, 0, head, a, Math.PI - mouth, false)
  s.lineTo(-half, jaw); s.lineTo(-half, -jaw)
  s.absarc(-half, 0, head, Math.PI + mouth, Math.PI * 2 - a, false)
  const geo = new T.ExtrudeGeometry(s, { depth: .004, bevelEnabled: true, bevelSize: .0012, bevelThickness: .0012, bevelSegments: 1, curveSegments: 10 })
  geo.rotateX(-Math.PI / 2).translate(0, .0012, 0)
  const uv = geo.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 4)
  at(g, geo, toolSteel())
  return g
}

// A lidded tin with a printed paper band.
export function tin(radius: number, height: number, name: string, small: string, ground = '#b5922c', ink = '#4a2410') {
  const g = new T.Group()
  const label = once('tin' + name + ground, () => new T.MeshStandardMaterial({ roughness: .55, metalness: .2, map: canvasMap(512, 128, c => {
    c.fillStyle = ground; c.fillRect(0, 0, 512, 128)
    c.fillStyle = ink; c.fillRect(0, 8, 512, 6); c.fillRect(0, 112, 512, 6)
    c.textAlign = 'center'
    for (const x of [128, 384]) {
      c.font = '700 50px "PMingLiU", "Noto Serif TC", serif'; c.fillText(name, x, 72)
      c.font = 'bold 22px sans-serif'; c.fillText(small, x, 100)
    }
    blotches(c, 512, 128, 190, '48,30,14', 21); scratches(c, 512, 128, 60, 22)
  }) }))
  const metal = toolSteel('#9a988c')
  at(g, new T.CylinderGeometry(radius, radius, height, 24, 1, true), label, 0, height / 2, 0)
  for (const y of [.003, height - .002]) at(g, new T.TorusGeometry(radius, .0028, 6, 28).rotateX(Math.PI / 2), metal, 0, y, 0)
  at(g, new T.CylinderGeometry(radius * .98, radius * .98, .006, 24), metal, 0, height, 0)
  at(g, new T.TorusGeometry(radius * .62, .0016, 5, 24).rotateX(Math.PI / 2), metal, 0, height + .0032, 0)
  return g
}

// A pump oil can: squat body, domed shoulder, long bent spout.
export function oiler() {
  const g = new T.Group(), red = aged('#8a2b22'), metal = toolSteel()
  const body = [[0, 0], [.036, 0], [.038, .004], [.038, .066], [.033, .082], [.014, .093], [.012, .104], [0, .106]].map(([r, y]) => new T.Vector2(r, y))
  at(g, new T.LatheGeometry(body, 22), red)
  for (const y of [.008, .062]) at(g, new T.TorusGeometry(.0385, .0022, 5, 26).rotateX(Math.PI / 2), red, 0, y, 0)
  const path = new T.CatmullRomCurve3([[0, .1, 0], [.018, .128, 0], [.05, .146, 0], [.092, .158, 0]].map(p => new T.Vector3(...p)))
  at(g, new T.TubeGeometry(path, 14, .0034, 8), metal)
  at(g, new T.CylinderGeometry(.008, .01, .014, 10), metal, 0, .108, 0)
  return g
}

// A crumpled, oil stained cloth thrown down.
export function rag(w: number, d: number, tone: string, seed: number) {
  const g = new T.Group(), r = random(seed)
  const skin = once('rag' + tone, () => new T.MeshStandardMaterial({ roughness: 1, side: T.DoubleSide, map: canvasMap(256, 256, c => {
    c.fillStyle = tone; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 256; i += 3) { c.fillStyle = 'rgba(255,250,235,.09)'; c.fillRect(i, 0, 1, 256); c.fillStyle = 'rgba(30,22,14,.1)'; c.fillRect(0, i, 256, 1) }
    blotches(c, 256, 256, 90, '32,22,12', seed, 24)
    c.strokeStyle = 'rgba(120,48,36,.5)'; c.lineWidth = 3; c.strokeRect(10, 10, 236, 236)
  }) }))
  const geo = new T.PlaneGeometry(w, d, 18, 14).rotateX(-Math.PI / 2)
  const p = geo.getAttribute('position'), phase = [r() * 6, r() * 6, r() * 6]
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / w, z = p.getZ(i) / d, edge = Math.max(Math.abs(x), Math.abs(z)) * 2
    const fold = Math.abs(Math.sin(x * 11 + z * 4 + phase[0])) * .55 + Math.abs(Math.sin(z * 14 - x * 6 + phase[1])) * .45
    p.setY(i, .003 + fold * .03 * (1 - edge * edge * .85))
    p.setX(i, p.getX(i) * (1 - .16 * fold) + Math.sin(z * 9 + phase[2]) * .008)
    p.setZ(i, p.getZ(i) * (1 - .12 * fold))
  }
  geo.computeVertexNormals()
  at(g, geo, skin)
  return g
}

// A shallow tray of nuts, bolts, washers and ball races.
export function partsTray(w = .3, d = .2, seed = 7) {
  const g = new T.Group(), r = random(seed), tray = aged('#4a4640'), metal = toolSteel('#a4a18f'), dark = toolSteel('#57554c')
  at(g, new T.BoxGeometry(w, .006, d), tray, 0, .003, 0)
  for (const s of [-1, 1]) {
    at(g, new T.BoxGeometry(w, .03, .006), tray, 0, .021, s * (d / 2 - .003))
    at(g, new T.BoxGeometry(.006, .03, d - .012), tray, s * (w / 2 - .003), .021, 0)
  }
  at(g, new T.BoxGeometry(.004, .022, d - .012), tray, w * .12, .017, 0)
  const nuts: T.BufferGeometry[] = [], bolts: T.BufferGeometry[] = [], rings: T.BufferGeometry[] = []
  for (let i = 0; i < 70; i++) {
    const x = (r() - .5) * (w - .04), z = (r() - .5) * (d - .04), y = .011 + r() * .008
    const tilt = (r() - .5) * .9, turn = r() * 6
    if (i % 3 === 0) {
      const ring = new T.TorusGeometry(.008, .0026, 5, 12).rotateX(Math.PI / 2 + tilt).rotateY(turn)
      rings.push(ring.translate(x, y, z))
    } else if (i % 3 === 1) {
      const nut = new T.CylinderGeometry(.0085, .0085, .007, 6).rotateX(tilt).rotateY(turn)
      nuts.push(nut.translate(x, y, z))
    } else {
      bolts.push(new T.CylinderGeometry(.0034, .0034, .034, 7).rotateZ(Math.PI / 2 + tilt * .4).rotateY(turn).translate(x, y, z))
      bolts.push(new T.CylinderGeometry(.0068, .0068, .005, 6).rotateZ(Math.PI / 2 + tilt * .4).translate(-.017, 0, 0).rotateY(turn).translate(x, y, z))
    }
  }
  for (const [list, mat] of [[nuts, metal], [bolts, dark], [rings, metal]] as const) at(g, mergeGeometries(list), mat)
  return g
}

// A worn cardboard carton with soft edges, a taped seam and a printed face on +Z and +X.
export function carton(w: number, h: number, d: number, name: string, small: string, seed: number) {
  const g = new T.Group()
  const face = (kind: 'print' | 'plain' | 'top') => once('carton' + kind + (kind === 'print' ? name : ''), () => new T.MeshStandardMaterial({ roughness: .92, map: canvasMap(256, 256, c => {
    const r = random(31)
    c.fillStyle = '#a5855a'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 256; i += 5) { c.fillStyle = `rgba(70,48,24,${.05 + r() * .06})`; c.fillRect(i, 0, 2, 256) }
    for (let i = 0; i < 900; i++) { c.fillStyle = r() < .5 ? 'rgba(236,216,176,.22)' : 'rgba(64,44,22,.2)'; c.fillRect(r() * 256, r() * 256, 1 + r() * 4, 1 + r() * 2) }
    blotches(c, 256, 256, 40, '66,44,20', seed, 30)
    c.strokeStyle = 'rgba(58,38,18,.55)'; c.lineWidth = 7; c.strokeRect(0, 0, 256, 256)
    if (kind === 'top') {
      c.fillStyle = 'rgba(58,38,18,.7)'; c.fillRect(0, 126, 256, 3)
      c.fillStyle = 'rgba(190,150,84,.85)'; c.fillRect(0, 100, 256, 56)
      c.fillStyle = 'rgba(255,240,200,.18)'; c.fillRect(0, 104, 256, 10)
    }
    if (kind === 'print') {
      c.fillStyle = 'rgba(46,34,28,.85)'; c.textAlign = 'center'
      c.font = '700 66px "PMingLiU", "Noto Serif TC", serif'; c.fillText(name, 128, 118)
      c.font = 'bold 28px sans-serif'; c.fillText(small, 128, 160)
      c.lineWidth = 4; c.strokeStyle = 'rgba(46,34,28,.7)'; c.strokeRect(36, 46, 184, 136)
      c.font = '18px sans-serif'; c.fillText('MADE IN HONG KONG', 128, 224)
    }
  }) }))
  const geo = new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * .045)
  // Faces in order +x, -x, +y, -y, +z, -z.
  at(g, geo, [face('print'), face('plain'), face('top'), face('plain'), face('print'), face('plain')], 0, h / 2, 0)
  return g
}

// A tear-off wall calendar facing +Z, hung from its top edge at the origin. `picture` is the printed page.
export function tearCalendar(picture: string, w = .36, h = .576) {
  const g = new T.Group()
  const page = once('calendar' + picture, () => {
    const map = new T.TextureLoader().load(picture)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    return new T.MeshStandardMaterial({ map, roughness: .85 })
  })
  const paper = new T.PlaneGeometry(w, h, 1, 12), p = paper.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.max(0, -p.getY(i) / h - .15) ** 2 * .09) // the foot curls off the wall
  paper.computeVertexNormals()
  at(g, paper, page, 0, -h / 2 - .012, .006)
  at(g, new T.BoxGeometry(w + .014, .022, .012), toolSteel(), 0, -.012, .007)
  at(g, new T.CylinderGeometry(.004, .004, .02, 8).rotateX(Math.PI / 2), toolSteel('#57554c'), 0, .03, .008)
  const loop = new T.CatmullRomCurve3([[-.09, -.004, .01], [0, .032, .012], [.09, -.004, .01]].map(q => new T.Vector3(...q)))
  at(g, new T.TubeGeometry(loop, 12, .0016, 5), toolSteel('#57554c'))
  return g
}

// A butcher's cleaver lying flat, blade along +X, on y = 0.
export function cleaver() {
  const g = new T.Group(), s = new T.Shape()
  s.moveTo(0, -.045); s.lineTo(.17, -.05); s.quadraticCurveTo(.19, -.02, .178, .045); s.lineTo(0, .045); s.closePath()
  const eye = new T.Path(); eye.absarc(.155, .026, .007, 0, Math.PI * 2, true); s.holes.push(eye)
  const blade = new T.ExtrudeGeometry(s, { depth: .004, bevelEnabled: true, bevelSize: .0016, bevelThickness: .0008, bevelSegments: 1 })
  const uv = blade.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 4)
  at(g, blade.rotateX(-Math.PI / 2).translate(0, .001, 0), toolSteel('#a7a79f'))
  at(g, new T.CylinderGeometry(.014, .016, .11, 10).rotateZ(Math.PI / 2), reclaimed(1), -.062, .016, .024)
  at(g, new T.CylinderGeometry(.0165, .0165, .012, 10).rotateZ(Math.PI / 2), toolSteel(), -.01, .016, .024)
  return g
}

type Meat = 'roast' | 'raw' | 'belly'
function meat(kind: Meat) {
  return once('meat' + kind, () => {
    const map = canvasMap(256, 256, c => {
      const r = random(51)
      c.fillStyle = kind === 'roast' ? '#8e2f14' : kind === 'raw' ? '#a9524a' : '#c98f80'; c.fillRect(0, 0, 256, 256)
      if (kind === 'roast') {
        blotches(c, 256, 256, 150, '214,96,28', 52, 22); blotches(c, 256, 256, 130, '46,12,4', 53, 14); blotches(c, 256, 256, 60, '240,160,70', 54, 8)
      } else {
        for (let i = 0; i < (kind === 'belly' ? 9 : 26); i++) {
          c.strokeStyle = `rgba(238,222,204,${.35 + r() * .45})`; c.lineWidth = kind === 'belly' ? 5 + r() * 12 : 1 + r() * 3
          const y = r() * 256
          c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(70, y + (r() - .5) * 34, 170, y + (r() - .5) * 34, 256, y + (r() - .5) * 22); c.stroke()
        }
        blotches(c, 256, 256, 90, '96,20,18', 55, 14)
      }
    })
    return new T.MeshPhysicalMaterial({ map, roughness: kind === 'roast' ? .34 : .42, clearcoat: kind === 'roast' ? .8 : .45, clearcoatRoughness: .25 })
  })
}

// A strip or slab of meat lying along X: irregular, thinner at the ends, resting on y = 0.
export function meatCut(length: number, width: number, thick: number, kind: Meat, seed: number) {
  const g = new T.Group(), r = random(seed), phase = [r() * 6, r() * 6, r() * 6]
  const geo = new T.SphereGeometry(1, 28, 16), p = geo.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    // Square off the ball into a cut, then ripple it.
    const sq = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e
    const lump = 1 + .09 * Math.sin(x * 5 + z * 3 + phase[0]) + .06 * Math.sin(z * 9 + y * 5 + phase[1])
    p.setXYZ(i, sq(x, .55) * length / 2, (sq(y, .7) * lump + 1) * thick / 2, sq(z, .7) * width / 2 * lump * (1 - .22 * x * x) + Math.sin(x * 2.4 + phase[2]) * width * .1)
  }
  geo.computeVertexNormals()
  at(g, geo, meat(kind))
  return g
}

// An LPG cylinder: domed shoulder, guard collar, brass valve and a foot ring.
export function gasCylinder(radius = .13, height = .72, tone = '#8e9690') {
  const g = new T.Group(), skin = aged(tone), brass = toolSteel('#a8874a'), body = height * .8
  const profile = [[0, .03], [radius * .9, .02], [radius, .05], [radius, body - radius * .45], [radius * .9, body - radius * .15], [radius * .6, body + radius * .12], [radius * .22, body + radius * .24], [0, body + radius * .25]]
  at(g, new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 26), skin)
  at(g, new T.CylinderGeometry(radius * .82, radius * .82, .045, 26, 1, true), skin, 0, .022, 0)
  at(g, new T.TorusGeometry(radius * 1.005, .004, 6, 30).rotateX(Math.PI / 2), skin, 0, body * .55, 0)
  const collar = new T.CylinderGeometry(radius * .62, radius * .62, height * .13, 24, 1, true, .5, Math.PI * 2 - 1)
  const both = aged(tone).clone(); both.side = T.DoubleSide
  at(g, collar, both, 0, body + radius * .25 + height * .045, 0)
  at(g, new T.TorusGeometry(radius * .62, .006, 6, 28, Math.PI * 2 - 1).rotateX(Math.PI / 2).rotateY(Math.PI / 2 + .5), skin, 0, body + radius * .25 + height * .11, 0)
  at(g, new T.CylinderGeometry(.018, .022, .06, 10), brass, 0, body + radius * .25 + .028, 0)
  at(g, new T.CylinderGeometry(.008, .008, .07, 8).rotateZ(Math.PI / 2), brass, .02, body + radius * .25 + .04, 0)
  at(g, new T.TorusGeometry(.022, .005, 5, 14).rotateX(Math.PI / 2), aged('#8a2b22'), 0, body + radius * .25 + .064, 0)
  return g
}

// A ribbed oil drum used for water, open at the top with dark water below the rim.
export function waterDrum(radius = .24, height = .86, tone = '#2f4f78') {
  const g = new T.Group(), skin = aged(tone).clone(); skin.side = T.DoubleSide
  at(g, new T.CylinderGeometry(radius, radius, height, 34, 1, true), skin, 0, height / 2, 0)
  at(g, new T.CircleGeometry(radius, 34).rotateX(-Math.PI / 2), skin, 0, .006, 0)
  for (const y of [.012, height * .33, height * .67, height]) at(g, new T.TorusGeometry(radius + .003, .009, 6, 40).rotateX(Math.PI / 2), skin, 0, y, 0)
  const water = once('water', () => new T.MeshStandardMaterial({ color: '#1c2a2c', roughness: .08, metalness: .3, transparent: true, opacity: .85 }))
  at(g, new T.CircleGeometry(radius * .99, 34).rotateX(-Math.PI / 2), water, 0, height * .84, 0)
  return g
}

// A stoke hole facing -Z: an iron frame, glowing coals and two bars. Centred on its origin.
export function fireMouth(w = .3, h = .22) {
  const g = new T.Group(), iron = aged('#2e2b27'), r = random(61)
  const coals = once('coals', () => new T.MeshBasicMaterial({ color: new T.Color(1.7, 1.7, 1.7), userData: { lamp: true }, map: canvasMap(128, 96, c => {
    const s = random(62)
    c.fillStyle = '#1a0904'; c.fillRect(0, 0, 128, 96)
    for (let i = 0; i < 170; i++) {
      const y = 96 - s() * s() * 80, hot = y / 96
      c.fillStyle = `rgb(${120 + hot * 135 | 0},${20 + hot * s() * 150 | 0},${s() * 20 | 0})`
      c.beginPath(); c.ellipse(s() * 128, y, 2 + s() * 9, 2 + s() * 5, s() * 3, 0, 7); c.fill()
    }
  }) }))
  at(g, new T.PlaneGeometry(w, h).rotateY(Math.PI), coals)
  for (const s of [-1, 1]) {
    at(g, new T.BoxGeometry(w + .05, .025, .024), iron, 0, s * (h / 2 + .012), -.012)
    at(g, new T.BoxGeometry(.025, h - .001, .024), iron, s * (w / 2 + .012), 0, -.012)
  }
  for (const x of [-w / 6, w / 6]) at(g, new T.CylinderGeometry(.006, .006, h, 6), iron, x + (r() - .5) * .01, 0, -.012)
  return g
}

// The lacquered skin of roast meat: red-brown glaze, darker where it charred, fat beading gold.
export function glaze() {
  return once('glaze', () => new T.MeshPhysicalMaterial({ roughness: .36, clearcoat: .75, clearcoatRoughness: .22, map: canvasMap(512, 512, c => {
    c.fillStyle = '#9a3612'; c.fillRect(0, 0, 512, 512)
    blotches(c, 512, 512, 420, '204,92,24', 71, 34); blotches(c, 512, 512, 300, '52,14,4', 72, 26); blotches(c, 512, 512, 240, '236,150,56', 73, 12); blotches(c, 512, 512, 130, '26,8,2', 74, 9)
    const r = random(75)
    c.strokeStyle = 'rgba(48,14,4,.4)'
    for (let i = 0; i < 110; i++) { c.lineWidth = 1 + r() * 2; const x = r() * 512, y = r() * 512; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + r() * 30 - 15, y + 12, x + r() * 40 - 20, y + 22 + r() * 16); c.stroke() }
  }) }))
}

// A whole roast duck hanging by the neck from a wire hook at the origin, about 0.5 m long.
export function roastDuck(seed = 1) {
  const g = new T.Group(), r = random(seed), skin = glaze()
  const tube = (points: number[][], radius: number) => at(g, new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p as [number, number, number]))), 16, radius, 8), skin)
  const hook = new T.CatmullRomCurve3([[0, .01, 0], [.012, .026, 0], [0, .038, 0], [-.01, .026, 0], [0, .012, 0], [0, -.04, 0]].map(p => new T.Vector3(...p as [number, number, number])))
  at(g, new T.TubeGeometry(hook, 20, .0022, 5), toolSteel())
  // Head and beak tucked against the hook, neck running down into the breast.
  at(g, new T.SphereGeometry(.028, 14, 10).scale(1.25, 1, .9), skin, .018, -.052, 0)
  at(g, new T.ConeGeometry(.013, .06, 8).rotateZ(-2.1).scale(1, 1, 1.3), skin, .062, -.078, 0)
  tube([[0, -.05, 0], [-.02, -.09, 0], [-.012, -.14, 0], [0, -.19, 0]], .017)
  const profile = [[0, 0], [.03, .006], [.066, .035], [.088, .085], [.086, .15], [.064, .21], [.036, .25], [.017, .29], [0, .3]].map(([a, b]) => new T.Vector2(a, b))
  const body = new T.LatheGeometry(profile, 26)
  const p = body.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * .78 * (1 + .05 * Math.sin(p.getY(i) * 60 + seed)))
  body.computeVertexNormals()
  at(g, body, skin, 0, -.47, 0)
  for (const s of [-1, 1]) {
    // Folded wing lying on the flank, drumstick and foot drawn up at the tail.
    at(g, new T.SphereGeometry(1, 16, 12).scale(.024, .085, .03), skin, s * .074, -.33, .018).rotation.z = s * (.12 + r() * .1)
    tube([[s * .048, -.4, .03], [s * .07, -.45, .048], [s * .044, -.49, .05]], .019)
    tube([[s * .044, -.49, .05], [s * .032, -.53, .045], [s * .036, -.56, .05]], .0055)
  }
  return g
}

// A light speckle of grime, pale rubs and fine scratches, to lay over plain colours. Mostly white, so it keeps the hue.
export function wearMap() {
  if (!worn) {
    worn = canvasMap(256, 256, c => {
      c.fillStyle = '#e9e7e2'; c.fillRect(0, 0, 256, 256)
      // Drawn again across each edge, so the tile has no seam.
      for (const x of [-256, 0, 256]) for (const y of [-256, 0, 256]) {
        c.save(); c.translate(x, y)
        blotches(c, 256, 256, 150, '74,58,40', 91, 16); blotches(c, 256, 256, 260, '40,32,24', 92, 3); blotches(c, 256, 256, 110, '255,253,244', 93, 11)
        scratches(c, 256, 256, 70, 94)
        c.restore()
      }
    })
  }
  return worn
}
let worn: T.CanvasTexture | undefined

// Lay the wear tile over a model that has no texture co-ordinates, projected along each vertex's main axis.
export function projectUVs(geometry: T.BufferGeometry, tile = .35) {
  const p = geometry.getAttribute('position'), n = geometry.getAttribute('normal'), uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i))
    const [u, v] = ax >= ay && ax >= az ? [p.getZ(i), p.getY(i)] : ay >= az ? [p.getX(i), p.getZ(i)] : [p.getX(i), p.getY(i)]
    uv[i * 2] = u / tile; uv[i * 2 + 1] = v / tile
  }
  geometry.setAttribute('uv', new T.BufferAttribute(uv, 2))
}
