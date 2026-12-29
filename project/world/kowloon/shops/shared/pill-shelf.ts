import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random, rod } from '../../../../../engine/objects'
import { shelfTag } from '../../../../components/retail/shelf-tag'
import { jarLid } from '../../../../components/retail/jar-lid'
import { canvasMap } from '../../../../materials/canvas-map'
import { pictureMaterial } from '../../../../materials/picture-material'

// The remedy end of a shelf: patent pill cartons, brown bottles, a tin of balm, a jar of loose pills and
// twists of headache powder. In the cabinet's frame, front toward -X, y the shelf top.
const files = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

const serif = '"PMingLiU", "Noto Serif TC", serif'
// Things stand this far above the board, clear of the soft shade drawn under them.
const rest = .002

// Printed carton board, the same on every face: a ruled border, the word for pills, sun fade and rubbed edges.
function carton(paper: string, ink: string, seed: number) {
  const map = canvasMap(128, 256, c => {
    const r = random(seed)
    c.fillStyle = paper; c.fillRect(0, 0, 128, 256)
    const fade = c.createLinearGradient(0, 0, 0, 256)
    fade.addColorStop(0, 'rgba(238,222,180,.24)'); fade.addColorStop(.55, 'rgba(238,222,180,0)'); fade.addColorStop(1, 'rgba(70,45,20,.2)')
    c.fillStyle = fade; c.fillRect(0, 0, 128, 256)
    c.strokeStyle = ink; c.lineWidth = 4; c.strokeRect(12, 14, 104, 228)
    c.lineWidth = 1.5; c.strokeRect(19, 21, 90, 214)
    c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = `700 52px ${serif}`
    c.fillText('\u85e5', 64, 84); c.fillText('\u4e38', 64, 146)
    for (let i = 0; i < 4; i++) c.fillRect(34 + i * 18, 186, 4, 34 - (i % 2) * 8)
    // Foxing and grime.
    for (let i = 0; i < 420; i++) {
      c.fillStyle = `rgba(92,62,28,${r() * .2})`
      c.fillRect(r() * 128, r() * 256, 1 + r() * r() * 5, 1 + r() * r() * 4)
    }
    // The board shows pale where the edges and corners have rubbed.
    for (let i = 0; i < 260; i++) {
      c.fillStyle = `rgba(232,220,190,${.25 + r() * .5})`
      const along = r(), side = i % 4, deep = 1 + r() * r() * 5, long = 2 + r() * 9
      if (side < 2) c.fillRect(side ? 128 - deep : 0, along * 256, deep, long)
      else c.fillRect(along * 128, side === 2 ? 0 : 256 - deep, long, deep)
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: .78, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .07 })
}

// Clear glass carried in the alpha: two upright reflections, dust settled round the foot and fine scratches.
function glassSkin() {
  const map = canvasMap(256, 128, c => {
    const r = random(4117)
    c.clearRect(0, 0, 256, 128)
    c.fillStyle = 'rgba(196,222,210,.13)'; c.fillRect(0, 0, 256, 128)
    for (const [u, wide, strength] of [[.66, 9, .55], [.86, 16, .24], [.2, 12, .18]]) {
      const x = u * 256, band = c.createLinearGradient(x - wide, 0, x + wide, 0)
      band.addColorStop(0, 'rgba(255,255,250,0)'); band.addColorStop(.5, `rgba(255,255,250,${strength})`); band.addColorStop(1, 'rgba(255,255,250,0)')
      c.fillStyle = band; c.fillRect(x - wide, 6, wide * 2, 110)
    }
    const dust = c.createLinearGradient(0, 128, 0, 74)
    dust.addColorStop(0, 'rgba(120,98,62,.5)'); dust.addColorStop(1, 'rgba(120,98,62,0)')
    c.fillStyle = dust; c.fillRect(0, 74, 256, 54)
    for (let i = 0; i < 90; i++) {
      c.strokeStyle = `rgba(250,248,232,${.1 + r() * .22})`; c.lineWidth = .7
      const x = r() * 256, y = r() * 128
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 22, y + (r() - .5) * 7); c.stroke()
    }
  })
  return new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .04, envMapIntensity: 2 })
}

// A hand-cut paper slip with ragged edges, pasted on the jar.
function jarSlip() {
  const map = canvasMap(128, 192, c => {
    const r = random(929)
    c.clearRect(0, 0, 128, 192)
    c.beginPath(); c.moveTo(5, 6)
    for (let x = 20; x <= 122; x += 17) c.lineTo(x, 3 + r() * 6)
    c.lineTo(123, 168); c.lineTo(104, 188)
    for (let x = 88; x >= 4; x -= 17) c.lineTo(x, 182 + r() * 7)
    c.closePath(); c.clip()
    c.fillStyle = '#d9c386'; c.fillRect(0, 0, 128, 192)
    c.strokeStyle = '#8f2014'; c.lineWidth = 5; c.strokeRect(14, 14, 100, 164)
    c.fillStyle = '#86160e'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 70px ${serif}`
    c.fillText('\u85e5', 64, 58); c.fillText('\u4e38', 64, 134)
    for (let i = 0; i < 130; i++) {
      c.fillStyle = `rgba(96,62,24,${r() * .2})`
      c.beginPath(); c.ellipse(r() * 128, r() * 192, 1 + r() * r() * 11, 1 + r() * r() * 15, r() * 3, 0, 7); c.fill()
    }
  })
  return new T.MeshStandardMaterial({ map, alphaTest: .5, roughness: .8, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .06 })
}

// The top of a folded powder packet, turned so it reads from the aisle.
function packetPaper() {
  const map = canvasMap(128, 128, c => {
    const r = random(353)
    c.fillStyle = '#ddd1b0'; c.fillRect(0, 0, 128, 128)
    c.translate(64, 64); c.rotate(Math.PI / 2)
    c.strokeStyle = '#9a2a1a'; c.lineWidth = 3; c.strokeRect(-50, -36, 100, 72)
    c.fillStyle = '#8c2214'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 30px ${serif}`
    c.fillText('\u982d\u75db\u7c89', 0, 2, 94)
    // Creases where the paper was folded round the powder.
    c.strokeStyle = 'rgba(110,88,52,.4)'; c.lineWidth = 1.5
    for (const side of [-1, 1]) { c.beginPath(); c.moveTo(side * 64, -64); c.lineTo(side * 42, 0); c.lineTo(side * 64, 64); c.stroke() }
    for (let i = 0; i < 180; i++) {
      c.fillStyle = `rgba(100,70,32,${r() * .2})`
      c.fillRect((r() - .5) * 128, (r() - .5) * 128, 1 + r() * 4, 1 + r() * 3)
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: .85, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .07 })
}

function softShade() {
  const map = canvasMap(64, 64, c => {
    const fall = c.createRadialGradient(32, 32, 0, 32, 32, 32)
    fall.addColorStop(0, 'rgba(0,0,0,.85)'); fall.addColorStop(.62, 'rgba(0,0,0,.62)'); fall.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = fall; c.fillRect(0, 0, 64, 64)
  })
  return new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
}

// The recessed bottom admits more light than the narrow ring bearing on the wood.
const bearing = .029
function jarShade(endClearance: number) {
  const radius = .04
  const depth = radius + endClearance
  // Crop at the shelf end without squeezing the circular shadow.
  const map = canvasMap(160, 144, c => {
    c.scale(160 / (2 * radius), 144 / depth)
    const fall = c.createRadialGradient(radius, radius, 0, radius, radius, radius)
    fall.addColorStop(0, 'rgba(0,0,0,.46)')
    fall.addColorStop((bearing - .005) / radius, 'rgba(0,0,0,.55)')
    fall.addColorStop(bearing / radius, 'rgba(0,0,0,.8)')
    fall.addColorStop(.81, 'rgba(0,0,0,.51)')
    fall.addColorStop(.91, 'rgba(0,0,0,.13)')
    fall.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = fall
    c.fillRect(0, 0, 2 * radius, depth)
  })
  map.wrapT = T.ClampToEdgeWrapping
  const geometry = new T.PlaneGeometry(2 * radius, depth).rotateX(-Math.PI / 2)
  geometry.translate(0, 0, depth / 2 - radius)
  return { geometry, material: new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }) }
}

const lathe = (points: number[][], sides: number) => new T.LatheGeometry(points.map(([x, y]) => new T.Vector2(x, y)), sides)
// Part of a round wall facing the aisle (-X); u runs left to right as the walker sees it.
const band = (radius: number, height: number, arc: number) =>
  new T.CylinderGeometry(radius, radius, height, 12, 1, true, Math.PI * 1.5 - arc / 2, arc)

export function pillShelf(g: T.Group, y: number) {
  const r = random(771)
  const labels = pictureMaterial(files, 'medicine-labels', .09)
  const add = (geometry: T.BufferGeometry, finish: T.Material, x: number, up: number, z: number, turn = 0) => {
    const mesh = new T.Mesh(geometry, finish)
    mesh.position.set(x, y + up, z)
    mesh.rotation.y = turn
    g.add(mesh)
    return mesh
  }
  // One of the four labels in the picture.
  const quarter = (geometry: T.BufferGeometry, kind: number) => {
    const uv = geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setX(i, (kind + uv.getX(i)) / 4)
    return geometry
  }
  const solid = (size: [number, number, number], at: [number, number, number], finish: T.Material, turn = 0, round = .0015) =>
    add(new RoundedBoxGeometry(...size, 2, round), finish, ...at, turn)
  // A label on the aisle face of a carton, turned with it.
  const front = (kind: number, width: number, height: number, depth: number, [x, up, z]: [number, number, number], turn: number) => {
    const off = depth / 2 + .0005
    add(quarter(new T.PlaneGeometry(width, height), kind), labels,
      x - Math.cos(turn) * off, up, z + Math.sin(turn) * off, turn - Math.PI / 2)
  }
  const shade = softShade()
  const seat = (width: number, deep: number, x: number, lift: number, z: number) =>
    add(new T.PlaneGeometry(width, deep).rotateX(-Math.PI / 2), shade, x, lift, z).userData.excludeFromBake = true

  const card = [carton('#d8cba4', '#8c2a1c', 11), carton('#a02c22', '#e6d29a', 12), carton('#d3c8a6', '#2c5a48', 13)]
  // Cartons in two stacks: tall ones, one more lying across the top. None sits quite square.
  const tall = rest + .0525
  for (const [kind, x, z, turn] of [[0, -.118, .2, .05], [1, -.108, .262, -.04]] as const) {
    solid([.045, .105, .056], [x, tall, z], card[kind], turn)
    front(kind, .052, .099, .045, [x, tall, z], turn)
    solid([.045, .105, .056], [x + .056, tall, z + .004], card[kind], -turn / 2)
  }
  const across = rest + .105 + .0003 + .017
  solid([.05, .034, .09], [-.112, across, .229], card[2], .12)
  front(2, .03, .03, .05, [-.112, across, .229], .12)
  // The back carton has been opened: its end flap stands up over the red caps of the vials inside.
  const mouth = rest + .105, hole = new T.MeshStandardMaterial({ color: '#2b2015', roughness: .95 })
  add(new T.PlaneGeometry(.037, .048).rotateX(-Math.PI / 2), hole, -.062, mouth + .0004, .204)
  const red = new T.MeshStandardMaterial({ color: '#9c2318', roughness: .42 })
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
    if (i === 0 && j === 2) continue // one sold
    add(new T.CylinderGeometry(.0048, .0048, .006, 10), red, -.0735 + i * .0115, mouth + .0036, .186 + j * .012)
  }
  const flap = solid([.042, .0009, .052], [-.0325, mouth + .0208, .204], card[0], 0, .0004)
  flap.rotation.z = 1.25

  // Brown glass bottles with knurled screw caps: darker up to the level of what is left, dusty on the shoulder.
  const glass = new T.MeshStandardMaterial({ roughness: .1, metalness: .1, envMapIntensity: 1.1, emissive: '#160a03', vertexColors: true })
  const cap = new T.MeshStandardMaterial({ color: '#cfc8b4', roughness: .42 })
  const outline = [[0, .003], [.017, .003], [.02, 0], [.022, .004], [.022, .047], [.022, .049], [.022, .062], [.0205, .07],
    [.013, .079], [.0108, .082], [.0108, .089], [.0125, .09], [.0125, .092], [0, .092]]
  for (const [x, z, kind, turn] of [[-.125, .314, 1, .08],[-.07, .325, 0, -.2]] as const) {
    const body = lathe(outline, 24), at = body.attributes.position
    const colors = new Float32Array(at.count * 3)
    for (let i = 0; i < at.count; i++) {
      const h = at.getY(i)
      new T.Color(h < .048 ? '#361806' : h < .065 ? '#6c3610' : '#7c5a34').toArray(colors, i * 3)
    }
    body.setAttribute('color', new T.BufferAttribute(colors, 3))
    add(body, glass, x, rest, z)
    const screw = new T.CylinderGeometry(.0136, .0136, .014, 40), p = screw.attributes.position
    for (let i = 0; i < p.count; i++) {
      const a = Math.round(Math.atan2(p.getZ(i), p.getX(i)) / (Math.PI / 20))
      if (a % 2) p.setXYZ(i, p.getX(i) * .94, p.getY(i), p.getZ(i) * .94)
    }
    screw.computeVertexNormals()
    add(screw, cap, x, rest + .0945, z)
    add(quarter(band(.0224, .044, 1.3), kind), labels, x, rest + .037, z, turn)
    seat(.062, .062, x, kind ? .0013 : .0015, z)
  }

  // The jar of loose pills: thick-footed clear glass, a rolled lip and a fluted tin lid.
  const jx = -.139, jz = .368
  // Pills settle in close layers on the floor of the jar; the top has been scooped unevenly.
  const small = .0046, step = small * 2.08, round = new T.SphereGeometry(small, 7, 5)
  const tones = ['#4c2a14', '#86271a', '#b9a272'].map(color => new T.MeshStandardMaterial({ color, roughness: .36, emissive: color, emissiveIntensity: .1 }))
  const heaps: T.BufferGeometry[][] = tones.map(() => [])
  for (let layer = 0; layer < 6; layer++) for (let row = -4; row <= 4; row++) for (let col = -5; col <= 5; col++) {
    const x = (col + (row & 1) / 2 + (layer & 1) / 2) * step, z = (row + (layer & 1) / 3) * step * .866
    if (Math.hypot(x, z) > .0264 || layer === 5 && r() < .55 + x * 12) continue
    const tone = r()
    heaps[tone < .62 ? 0 : tone < .88 ? 1 : 2].push(round.clone().translate(x + (r() - .5) * .0003, .0089 + layer * step * .8165, z + (r() - .5) * .0003))
  }
  heaps.forEach((list, i) => add(mergeGeometries(list), tones[i], jx, rest, jz))
  // Form the rounded heel in the glass itself so a separate bead cannot cross the wall.
  const jar = lathe([
    [0, .004], [.024, .004], [.026, .0035], [.0275, .001], [.0283, .0002],
    [bearing, 0], [.0302, 0], [.0314, .0005], [.0323, .0016], [.0328, .0032],
    [.033, .008], [.033, .062], [.031, .07], [.027, .075], [.0255, .078], [.027, .081], [.0255, .084]
  ], 40)
  add(jar, glassSkin(), jx, rest, jz)
  const ridge = new T.MeshStandardMaterial({ color: '#d5e6dc', transparent: true, opacity: .42, depthWrite: false, roughness: .05, envMapIntensity: 2 })
  for (const [radius, h, thick] of [[.027, .0755, .0008], [.0325, .064, .0006]]) {
    add(new T.TorusGeometry(radius, thick, 6, 40).rotateX(Math.PI / 2), ridge, jx, rest + h, jz)
  }
  add(band(.0335, .033, .66), jarSlip(), jx, rest + .037, jz, .1)
  const lid = jarLid(.0275, .016, '#a42a22')
  lid.position.set(jx, y + rest + .077, jz)
  g.add(lid)
  const contact = jarShade(.4 - jz)
  add(contact.geometry, contact.material, jx, rest - .0003, jz).userData.excludeFromBake = true

  // A flat tin of balm on the lid, with a rolled lid band and a pressed top.
  const gilt = new T.MeshStandardMaterial({ color: '#bd9638', roughness: .34, metalness: .65, emissive: '#2a1e06' })
  const foot = rest + .0965
  add(lathe([[0, 0], [.021, 0], [.022, .001], [.022, .0095], [.0229, .01], [.0229, .0145], [.021, .016], [.018, .016], [.017, .0147], [.008, .0147], [.007, .0156], [0, .0156]], 32),
    gilt, jx, foot, jz)
  add(quarter(band(.0224, .008, .72), 3), labels, jx, foot + .0051, jz)

  // Powders folded in paper in small piles along the lip.
  const paper = packetPaper(), fold = new T.MeshStandardMaterial({ color: '#d5c9a8', roughness: .85, emissive: '#d5c9a8', emissiveIntensity: .06 })
  for (const [z, count] of [[.2, 3], [.243, 2], [.284, 1]] as const) {
    let turn = 0
    for (let i = 0; i < count; i++) {
      turn = count > 1 ? (r() - .5) * .36 : 0
      solid([.029, .0036, .034], [-.1615, rest + .0018 + i * .0039, z], paper, turn, .0012)
    }
    // The end flap of the top one.
    solid([.009, .0008, .033], [-.1515, rest + count * .0039 + .0004, z], fold, turn, .0003)
  }
  seat(.036, .13, -.1615, .0009, .241)
  seat(.125, .136, -.09, .0011, .231)

  const slip = shelfTag('\u982d\u75db\u7c89', '\u6bcf\u5305 2\u6beb', .11)
  slip.position.set(-.1857, y - .025, .3)
  slip.rotation.y = -Math.PI / 2
  g.add(slip)
  rod(g, [-.1866, y - .0005, .254], [-.1856, y - .0005, .254], .0032, gilt, 10)
}
