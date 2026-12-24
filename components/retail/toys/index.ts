import * as T from 'three'
import { box, random, rod, wire } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { paintedMap } from '../../../materials/painted'
import { pictureMaterial } from '../../../materials/picture-material'

const pictures = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

const plastic = (color: string) => new T.MeshPhongMaterial({ color, shininess: 60, specular: '#555555' })
let balls: T.Material[] | undefined

// Moulded rubber balls: beach stripes, a starry one and a banded one, each with its seam and scuffs.
function rubberBalls() {
  return balls ??= [0, 1, 2].map(look => {
    const r = random(look * 71 + 9)
    const map = canvasMap(256, 128, c => {
      c.fillStyle = ['#efd6b0', '#2f64a8', '#d8b13a'][look]
      c.fillRect(0, 0, 256, 128)
      if (look === 0) for (let i = 0; i < 8; i++) { c.fillStyle = '#c63a28'; c.fillRect(i * 32, 0, 16, 128) }
      if (look === 1) for (let i = 0; i < 14; i++) {
        c.fillStyle = '#e8c44a'
        c.beginPath()
        const x = 10 + (i % 7) * 36 + (i > 6 ? 18 : 0), y = i > 6 ? 84 : 42
        for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, d = k % 2 ? 4 : 11; c.lineTo(x + Math.sin(a) * d, y - Math.cos(a) * d) }
        c.fill()
      }
      if (look === 2) for (const [y, h, tone] of [[34, 10, '#2f7a4a'], [50, 28, '#b8321f'], [84, 10, '#2f7a4a']] as const) {
        c.fillStyle = tone; c.fillRect(0, y, 256, h)
      }
      c.fillStyle = '#00000030'; c.fillRect(0, 63, 256, 2)
      for (let i = 0; i < 260; i++) { c.fillStyle = r() < .5 ? '#3a2a1a30' : '#ffffff24'; c.fillRect(r() * 256, r() * 128, 1 + r() * 7, 1) }
    })
    return new T.MeshStandardMaterial({ map, roughness: .34, envMapIntensity: .5, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .06 })
  })
}

// All hanging pieces take their hook as origin and drop along -Y. Safe to batch.
export function netBalls(count = 3, seed = 1) {
  const g = new T.Group(), r = random(seed * 53 + 3)
  let y = -.2
  const held = Array.from({ length: count }, (_, i) => {
    const size = .085 + r() * .012, centre = new T.Vector3((r() - .5) * .03, y, (r() - .5) * .025)
    const ball = new T.Mesh(new T.SphereGeometry(size, 28, 18), rubberBalls()[(i + seed) % 3])
    ball.position.copy(centre)
    ball.rotation.set((r() - .5) * .9, r() * 6, (r() - .5) * .9)
    g.add(ball)
    y -= size * 1.86
    return { size, centre }
  })
  // The net's envelope at a height: round each ball, drawn in to a waist between two.
  const top = held[0].centre.y + held[0].size + .06, foot = held[count - 1].centre.y - held[count - 1].size - .025
  const hug = (h: number) => {
    let radius = .006, near = held[0], best = Infinity
    for (const b of held) {
      const off = h - b.centre.y
      if (Math.abs(off) < best) { best = Math.abs(off); near = b }
      if (Math.abs(off) < b.size) radius = Math.max(radius, Math.sqrt(b.size ** 2 - off ** 2) + .002)
    }
    // Cord runs taut from the knots to the shoulder of the end balls.
    const first = held[0], last = held[count - 1]
    if (h > first.centre.y) radius = Math.max(radius, first.size * .98 * Math.min(1, (top - h) / (top - first.centre.y)))
    if (h < last.centre.y) radius = Math.max(radius, last.size * .98 * Math.min(1, (h - foot) / (last.centre.y - foot)))
    return { radius, x: near.centre.x, z: near.centre.z }
  }
  const cord = new T.MeshStandardMaterial({ color: '#4f9a4a', roughness: .6, emissive: '#10240f' })
  const steps = Math.round((top - foot) * 90)
  for (let k = 0; k < 9; k++) for (const turn of [-1, 1]) {
    const points: [number, number, number][] = []
    for (let i = 0; i <= steps; i++) {
      const h = top + (foot - top) * i / steps, { radius, x, z } = hug(h)
      const a = k * Math.PI * 2 / 9 + turn * (top - h) * 11
      points.push([x + Math.cos(a) * radius, h, z + Math.sin(a) * radius])
    }
    wire(g, points, .0011, cord)
  }
  rod(g, [0, 0, 0], [held[0].centre.x, top, held[0].centre.z], .0022, cord, 6)
  const low = held[count - 1].centre
  for (const at of [[held[0].centre.x, top, held[0].centre.z], [low.x, foot, low.z]] as const) {
    const knot = new T.Mesh(new T.SphereGeometry(.0075, 10, 8), cord)
    knot.position.set(...at)
    g.add(knot)
  }
  for (const dx of [-.012, .002, .014]) rod(g, [low.x, foot, low.z], [low.x + dx, foot - .045, low.z + dx * .4], .0011, cord, 5)
  return g
}

// One sail of a paper pinwheel: the square is cut on its diagonals and every other corner is bent back to the
// pin, which leaves a pocket that catches the wind. Built facing +Z, with its flat edge along +X.
function sail(radius: number) {
  const geometry = new T.PlaneGeometry(1, 1, 16, 6), at = geometry.attributes.position, uv = geometry.attributes.uv
  const corner = new T.Vector3(radius, 0, 0), bend = new T.Vector3(.12 * radius, 1.22 * radius, .52 * radius), pin = new T.Vector3(0, 0, .2 * radius)
  const curl = new T.QuadraticBezierCurve3(corner, bend, pin), point = new T.Vector3()
  for (let i = 0; i < at.count; i++) {
    curl.getPoint(uv.getX(i), point).multiplyScalar(uv.getY(i))
    at.setXYZ(i, point.x, point.y, point.z)
  }
  geometry.computeVertexNormals()
  return geometry
}

export function pinwheels(count = 4) {
  const g = new T.Group(), r = random(419)
  const paper = (colour: string) => {
    const map = canvasMap(64, 64, c => {
      c.fillStyle = colour
      c.fillRect(0, 0, 64, 64)
      // Cheap printed dots and the creases of much handling.
      c.fillStyle = '#ffffff50'
      for (let x = 6; x < 64; x += 14) for (let y = 6; y < 64; y += 14) { c.beginPath(); c.arc(x + (y % 28 > 10 ? 7 : 0), y, 2.2, 0, 7); c.fill() }
      c.strokeStyle = '#00000024'
      for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(r() * 64, r() * 64); c.lineTo(r() * 64, r() * 64); c.stroke() }
    })
    return new T.MeshStandardMaterial({ map, side: T.DoubleSide, roughness: .55, envMapIntensity: .4, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .1 })
  }
  const tones: [string, string][] = [['#c4243c', '#e9c23a'], ['#2874b0', '#e8e1d2'], ['#e0a81e', '#2f8a58'], ['#cf4a86', '#4aa0b8']]
  const blade = sail(.066), bamboo = '#b39253'
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * .122, y = -.12 - (i % 2) * .095
    rod(g, [x, 0, -.012], [x, y + .062, -.012], .0009, '#c3b48f', 4)
    const wheel = new T.Group(), [face, back] = tones[i % tones.length]
    const finishes = [paper(face), paper(back)]
    for (let k = 0; k < 4; k++) {
      const piece = new T.Mesh(blade, finishes[k % 2])
      piece.rotation.z = k * Math.PI / 2
      wheel.add(piece)
    }
    wheel.position.set(x, y, 0)
    wheel.rotation.set((r() - .5) * .25, (r() - .5) * .4, r() * 1.5)
    g.add(wheel)
    // The bamboo handle, the pin through the hub and its bead.
    rod(g, [x, y + .064, -.012], [x + (r() - .5) * .02, y - .17, -.016], .0034, bamboo, 7)
    rod(g, [x, y, -.014], [x, y, .018], .0012, '#8d8a80', 6)
    const bead = new T.Mesh(new T.SphereGeometry(.0065, 10, 8), plastic('#d8b22a'))
    bead.position.set(x, y, .018)
    g.add(bead)
  }
  return g
}

// Shopkeepers kept change in a tin hauled on a string.
export function moneyTin(drop = .5) {
  const g = new T.Group()
  rod(g, [0, 0, 0], [0, -drop, 0], .002, '#c3b48f', 5)
  wire(g, [[-.07, -drop - .108, 0], [-.04, -drop - .02, 0], [0, -drop, 0], [.04, -drop - .02, 0], [.07, -drop - .108, 0]], .0022, '#8d8a80')
  // An old milk-powder tin: the label wraps it with one diamond toward the front (-Z) and one behind.
  const y = -drop - .18, label = pictureMaterial(pictures, 'money-tin', .08, { roughness: .42, metalness: .25 })
  const bare = new T.MeshStandardMaterial({ color: '#a9a493', roughness: .34, metalness: .75, envMapIntensity: .8 })
  const inside = new T.MeshStandardMaterial({ color: '#6c665a', roughness: .55, metalness: .6, side: T.BackSide })
  const wall = new T.CylinderGeometry(.065, .065, .18, 40, 8, true), at = wall.attributes.position
  // One knock in its side from years of swinging into the shelves.
  for (let i = 0; i < at.count; i++) {
    const px = at.getX(i), py = at.getY(i), pz = at.getZ(i)
    const hit = Math.max(0, 1 - Math.hypot(px - .045, py + .035, pz + .047) / .04)
    at.setXYZ(i, px * (1 - hit * .14), py, pz * (1 - hit * .14))
  }
  wall.computeVertexNormals()
  for (const finish of [label, inside]) {
    const shell = new T.Mesh(wall, finish)
    shell.position.y = y
    g.add(shell)
  }
  for (const [up, thick] of [[.09, .0038], [.074, .0018], [-.074, .0018], [-.09, .0042]]) {
    const rim = new T.Mesh(new T.TorusGeometry(.0655, thick, 6, 40), bare)
    rim.position.y = y + up
    rim.rotation.x = Math.PI / 2
    g.add(rim)
  }
  rod(g, [0, y - .089, 0], [0, y - .084, 0], .064, bare, 32)
  // Ears for the handle, and the day's coins showing over the rim.
  for (const s of [-1, 1]) rod(g, [s * .064, y + .072, 0], [s * .071, y + .072, 0], .009, bare, 10)
  const r = random(377), brass = new T.MeshStandardMaterial({ color: '#b08a42', roughness: .35, metalness: .8 })
  rod(g, [0, y + .03, 0], [0, y + .062, 0], .061, '#4c4232', 24)
  for (let i = 0; i < 46; i++) {
    const a = r() * 6.3, d = Math.sqrt(r()) * .049
    const coin = new T.Mesh(new T.CylinderGeometry(.011, .011, .0022, 12), r() < .5 ? brass : bare)
    coin.position.set(Math.cos(a) * d, y + .063 + r() * .012, Math.sin(a) * d)
    coin.rotation.set((r() - .5) * .9, 0, (r() - .5) * .9)
    g.add(coin)
  }
  return g
}

export function lollipops(seed = 1) {
  const g = new T.Group(), r = random(seed * 91 + 1), tones = ['#c92c2c', '#e58a2b', '#d9c23c', '#b84a86', '#6f3a1e'].map(plastic)
  rod(g, [0, 0, 0], [0, .11, 0], .05, '#b3271e', 20)
  for (let i = 0; i < 34; i++) {
    const a = i * 2.4, lean = .2 + (i / 34) * .95, length = .1 + r() * .03
    const tip = new T.Vector3(Math.cos(a) * Math.sin(lean) * length, .11 + Math.cos(lean) * length, Math.sin(a) * Math.sin(lean) * length)
    rod(g, [tip.x * .2, .1, tip.z * .2], [tip.x, tip.y, tip.z], .0015, '#ece5d4', 4)
    const pop = new T.Mesh(new T.SphereGeometry(.0135, 10, 8), tones[Math.floor(r() * 5)])
    pop.position.copy(tip)
    g.add(pop)
  }
  const badge = new T.Mesh(new T.CircleGeometry(.05, 24), new T.MeshLambertMaterial({ map: canvasMap(128, 128, c => {
    c.fillStyle = '#f0b92c'
    c.fillRect(0, 0, 128, 128)
    c.fillStyle = '#c2261c'
    c.textAlign = 'center'
    c.font = 'italic bold 40px Georgia,serif'
    c.fillText('Pop', 64, 56)
    c.font = 'bold 36px "KaiTi",serif'
    c.fillText('\u{68d2}\u{68d2}\u{7cd6}', 64, 98, 112)
  }) }))
  // Printed on both faces of the card, the stick between them, so neither side reads in mirror writing.
  badge.position.set(0, .31, .004)
  const back = badge.clone()
  back.position.z = -.004
  back.rotation.y = Math.PI
  rod(g, [0, .1, 0], [0, .27, 0], .003, '#d9d0b8', 6)
  g.add(badge, back)
  return g
}

let comicLooks: T.Material[] | undefined, newsprint: T.Material | undefined

// Comic books pegged on a string along X, covers towards +Z. Much thumbed: each hangs crooked and curls its own way.
export function comicLine(length: number, seed = 1) {
  const g = new T.Group(), r = random(seed * 61 + 5)
  // Covers painted with P-H3-Image; some have yellowed in the daylight.
  comicLooks ??= (['#ffffff', '#e6d6b0'] as const).flatMap(tone => (['comic1', 'comic2', 'comic3'] as const).map(name =>
    new T.MeshLambertMaterial({ map: paintedMap(name, 'color'), color: tone })))
  newsprint ??= new T.MeshLambertMaterial({ color: '#b9ab88' })
  wire(g, [[-.012, .004, 0], [length / 2, -.018, .006], [length + .012, .004, 0]], .0014, '#a89a78')
  const n = Math.floor(length / .145)
  for (let i = 0; i < n; i++) {
    const x = (i + .5) * length / n, y = -.016 * Math.sin(Math.PI * x / length)
    const lift = .006 + r() * .016, corner = (r() - .5) * .05
    // The foot swings off the wall and one lower corner turns up.
    const bend = (geo: T.BufferGeometry, z: number) => {
      const at = geo.attributes.position
      for (let v = 0; v < at.count; v++) {
        const across = at.getX(v) / .065, down = Math.max(0, .5 - at.getY(v) / .18)
        at.setZ(v, at.getZ(v) + z + lift * down * down + Math.max(0, across * Math.sign(corner)) ** 3 * down ** 4 * Math.abs(corner) * .9 + .0025 * across * across)
      }
      geo.computeVertexNormals()
      return geo
    }
    const book = new T.Group()
    book.position.set(x, y - .094, .004 + (i % 2) * .006)
    book.rotation.z = (r() - .5) * .11
    book.add(new T.Mesh(bend(new T.BoxGeometry(.127, .177, .0044, 8, 12, 1), 0), newsprint))
    // The cover stands a little past its pages, and no two neighbours are the same issue.
    book.add(new T.Mesh(bend(new T.PlaneGeometry(.13, .18, 10, 14), .0029), comicLooks[(i + seed) % 3 + (r() < .4 ? 3 : 0)]))
    g.add(book)
    // A wooden peg: two jaws and the spring.
    for (const z of [.0125, .019]) box(g, [x + .006, y - .006, z + (i % 2) * .006], [.008, .044, .004], '#b9935c').rotation.z = (i % 3 - 1) * .09
    rod(g, [x, y - .002, .016 + (i % 2) * .006], [x + .012, y - .002, .016 + (i % 2) * .006], .0028, '#77756c', 8)
  }
  return g
}
