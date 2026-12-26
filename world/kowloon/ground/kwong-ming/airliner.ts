import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { random } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'
import { bake, block, mottled, stick, vec } from './roof-kit'

// P53: a Cathay Pacific 747-200 with gear and flaps down, in the livery of 1989: white over the green cheatline,
// bare grey belly, green fin with two white bands and the Union flag. Nose toward -X, hull axis at y = 0,
// about 70 m long. Built at full size (airliner-flight.ts flies it).

// Extrusions come without an index, and parts merged by material need one.
const indexed = (geo: T.BufferGeometry) => geo.setIndex([...Array(geo.attributes.position.count).keys()])

const green = '#0f6a52', white = '#e6e8e4', LONG = 69.5

// The hull by stations: metres from the nose, half height, half width, height of the axis, and the upper deck.
const stations = [[0, .05, .05, -.95, 0], [.3, .65, .65, -.9, 0], [1.1, 1.3, 1.3, -.72, 0], [2.6, 2.05, 2, -.45, .15], [4.6, 2.65, 2.55, -.2, .8], [7, 3.05, 2.95, -.03, 1.3],
  [10, 3.25, 3.2, 0, 1.45], [20, 3.3, 3.25, 0, 1.38], [24, 3.3, 3.25, 0, 1], [30, 3.3, 3.25, 0, 0], [48, 3.3, 3.25, 0, 0], [54, 2.9, 2.75, .45, 0], [60, 2.05, 1.85, 1.2, 0], [65, 1.15, 1, 1.85, 0], [69.5, .18, .16, 2.4, 0]]

function hull() {
  const curve = (k: number) => new T.CatmullRomCurve3(stations.map(s => vec(s[0], s[k], 0)), false, 'centripetal').getPoints(400)
  const tracks = [1, 2, 3, 4].map(curve)
  const read = (track: T.Vector3[], s: number) => {
    let i = 1
    while (i < track.length - 1 && track[i].x < s) i++
    const a = track[i - 1], b = track[i]
    return T.MathUtils.lerp(a.y, b.y, T.MathUtils.clamp((s - a.x) / (b.x - a.x || 1), 0, 1))
  }
  const along = 150, round = 64
  const geo = new T.PlaneGeometry(1, 1, along, round), p = geo.attributes.position, uv = geo.attributes.uv
  for (let j = 0; j <= round; j++) for (let i = 0; i <= along; i++) {
    const at = j * (along + 1) + i, t = i / along, a = j / round * Math.PI * 2
    // Closer rings at the nose, where the shape turns fastest.
    const s = LONG * (t < .3 ? .2 * (t / .3) ** 1.6 : .2 + (t - .3) / .7 * .8)
    const [ry, rz, cy, deck] = tracks.map(track => read(track, s))
    p.setXYZ(at, s - 34, cy + Math.cos(a) * ry + deck * Math.max(0, Math.cos(a)) ** 2.4, Math.sin(a) * rz)
    uv.setXY(at, s / LONG, 1 - j / round)
  }
  geo.computeVertexNormals()
  return geo
}

// The hull's paint: x runs nose to tail, y once round from the crown down the near side.
function livery() {
  // On High it is kept as large as it is drawn, as the plane passes close over the roofs.
  const size = tier === 'high' ? 1 : .5
  return canvasMap(4096 * size, 1024 * size, c => {
    c.scale(size, size)
    const r = random(531)
    const x = (s: number) => s / LONG * 4096, y = (deg: number) => deg / 360 * 1024
    c.fillStyle = white; c.fillRect(0, 0, 4096, 1024)
    c.fillStyle = '#9ba1a3'; c.fillRect(0, y(103), 4096, y(154))
    for (const side of [1, -1]) {
      const at = (deg: number) => side > 0 ? y(deg) : y(360 - deg)
      const band = (from: number, to: number, a: number, b: number) => c.fillRect(x(from), Math.min(at(a), at(b)), x(to - from), Math.abs(at(b) - at(a)))
      // The cheatline, wrapping the nose and thinning to the tail.
      c.fillStyle = green
      c.beginPath()
      for (const [s, a] of [[0, 60], [5, 80], [52, 80], [66, 62], [66, 68], [52, 101], [6, 104], [0, 130]]) c.lineTo(x(s), at(a))
      c.fill()
      c.fillStyle = '#c8ccc8'; band(5, 52, 101.5, 103)
      // Cabin windows between the doors, and the upper deck's short row.
      c.fillStyle = '#101a1e'
      for (let s = 7.5; s < 57; s += .53) if (![13.5, 24, 40, 52].some(door => Math.abs(s - door - .6) < 1.1)) band(s, s + .24, 84, 89)
      for (let s = 9; s < 18; s += .75) band(s, s + .26, 38, 41.5)
      // Doors with their frames and small ports.
      for (const s of [6.2, 13.5, 24, 40, 52]) {
        c.strokeStyle = '#d4d8d4'; c.lineWidth = 5; c.strokeRect(x(s), Math.min(at(72), at(101)), x(1.15), Math.abs(at(101) - at(72)))
        c.strokeStyle = '#2c3432'; c.lineWidth = 2; c.strokeRect(x(s), Math.min(at(72), at(101)), x(1.15), Math.abs(at(101) - at(72)))
        c.fillStyle = '#101a1e'; band(s + .42, s + .72, 82, 87)
      }
      c.strokeStyle = '#4a5252'; c.lineWidth = 1.5
      for (const [s, a] of [[16, 112], [46, 112], [56, 108]]) c.strokeRect(x(s), Math.min(at(a), at(a + 18)), x(2.6), y(18))
      // Flight deck glazing, six panes wrapping the front of the upper deck.
      for (const [s0, s1, a0, a1] of [[3.1, 4.3, 2, 19], [3.35, 4.65, 22, 38], [3.9, 5.2, 41, 54]]) {
        c.fillStyle = '#c4c8c4'; band(s0 - .1, s1 + .1, a0 - 1.5, a1 + 1.5)
        c.fillStyle = '#0c1418'; band(s0, s1, a0, a1)
        c.fillStyle = '#6c8aa080'; band(s0 + .1, s0 + .45, a0 + 2, a1 - 2)
      }
      // Titles and registration, upright on both sides.
      const write = (text: string, s: number, deg: number, size: number, wide: number, tone: string) => {
        c.save()
        c.translate(x(s), at(deg))
        if (side < 0) c.rotate(Math.PI)
        c.fillStyle = tone; c.font = 'bold ' + size + 'px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'
        c.fillText(text, 0, 0, wide)
        c.restore()
      }
      write('CATHAY PACIFIC', 19, 60, 72, x(14), '#b4262c')
      write('VR-HIA', 50, 68, 40, x(3.4), '#1c2422')
    }
    // Skin joints, rivet rows, and the soot and hydraulic streaks on the belly.
    c.strokeStyle = 'rgba(70,78,78,.28)'; c.lineWidth = 1.5
    for (let s = 3; s < LONG; s += 3.1) { c.beginPath(); c.moveTo(x(s), 0); c.lineTo(x(s), 1024); c.stroke() }
    for (const a of [30, 62, 122, 150, 210, 238, 298, 330]) { c.beginPath(); c.moveTo(x(4), y(a)); c.lineTo(x(66), y(a)); c.stroke() }
    for (let i = 0; i < 500; i++) {
      const s = 14 + r() * 46
      c.fillStyle = 'rgba(52,46,38,' + (.05 + r() * .16) + ')'
      c.fillRect(x(s), y(135 + r() * 90), x(.4 + r() * r() * 7), 1 + r() * 3)
    }
    // Gear wells standing open.
    c.fillStyle = '#20262a'
    for (const [s, a, w, h] of [[5.4, 172, 2.2, 16], [31, 138, 3.4, 20], [31, 202, 3.4, 20], [36, 160, 3.2, 17], [36, 183, 3.2, 17]]) c.fillRect(x(s), y(a), x(w), y(h))
  })
}

// An aerofoil surface lofted through sections: [leading edge x, y, z, chord, thickness].
function foil(sections: number[][], side: number) {
  const ring = [[0, 0], [.02, .42], [.1, .8], [.3, 1], [.6, .72], [1, .03], [.6, -.3], [.3, -.42], [.1, -.38], [.02, -.25], [0, 0]]
  const geo = new T.PlaneGeometry(1, 1, ring.length - 1, sections.length - 1), p = geo.attributes.position, uv = geo.attributes.uv
  sections.forEach(([x, y, z, chord, thick], j) => ring.forEach(([u, t], i) => {
    const at = j * ring.length + i
    p.setXYZ(at, x + u * chord, y + t * thick / 2, z * side)
    uv.setXY(at, z / 32, u)
  }))
  geo.computeVertexNormals()
  return geo
}

// Panelled wing skin: ribs, spars, the darker leading edge boots and the ailerons' hinge lines.
function wingSkin() {
  return canvasMap(512, 256, c => {
    const r = random(538)
    c.fillStyle = '#a9aeb0'; c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 260; i++) { c.fillStyle = i % 2 ? 'rgba(236,240,240,.14)' : 'rgba(60,62,60,.12)'; c.fillRect(r() * 512, r() * 256, 8 + r() * 40, 4 + r() * 20) }
    c.strokeStyle = 'rgba(52,60,62,.5)'; c.lineWidth = 1
    for (let x = 0; x < 512; x += 23) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 256); c.stroke() }
    for (const y of [30, 90, 160, 205]) { c.beginPath(); c.moveTo(0, y); c.lineTo(512, y); c.stroke() }
    // canvas rows run from the trailing edge (top) to the leading edge (bottom).
    c.fillStyle = '#d8dcdc'; c.fillRect(0, 238, 512, 18)
    c.strokeStyle = '#3c4446'; c.lineWidth = 2; c.strokeRect(330, 2, 140, 44)
  })
}

export function airliner() {
  const built = new T.Group()
  const paint = new T.MeshStandardMaterial({ map: livery(), roughness: .38, metalness: .12, emissive: '#1c2024' })
  const skin = wingSkin()
  const wing = new T.MeshStandardMaterial({ map: skin, roughness: .42, metalness: .35, side: T.DoubleSide, emissive: '#2c3032' })
  const alloy = mottled(531, '#a4a8aa', '#6c7072', '#d4d6d8', { blots: 60, size: 128, roughness: .4, metalness: .45 })
  const bare = new T.MeshStandardMaterial({ color: '#d4d8da', roughness: .2, metalness: .75 })
  const dark = new T.MeshStandardMaterial({ color: '#16191b', roughness: .7 })
  const tyre = mottled(536, '#1c1d1f', '#08080a', '#3a3c3e', { size: 64 })
  const fans = new T.MeshStandardMaterial({ roughness: .4, metalness: .6, map: canvasMap(128, 128, c => {
    c.fillStyle = '#0c0e10'; c.fillRect(0, 0, 128, 128)
    c.strokeStyle = '#4c5458'; c.lineWidth = 3
    for (let i = 0; i < 38; i++) { const a = i / 38 * Math.PI * 2; c.beginPath(); c.moveTo(64, 64); c.quadraticCurveTo(64 + Math.cos(a + .3) * 36, 64 + Math.sin(a + .3) * 36, 64 + Math.cos(a) * 66, 64 + Math.sin(a) * 66); c.stroke() }
    c.fillStyle = '#9aa0a2'; c.beginPath(); c.arc(64, 64, 17, 0, 7); c.fill()
  }) })
  const add = (geo: T.BufferGeometry, material: T.Material, x = 0, y = 0, z = 0) => {
    const m = new T.Mesh(geo, material)
    m.position.set(x, y, z)
    built.add(m)
    return m
  }
  add(hull(), paint)
  // The belly fairing round the wing root.
  add(new T.SphereGeometry(1, 36, 18).scale(13, 1.5, 3.55), alloy, .5, -2.3, 0)

  // Where the wing is at z metres out: leading edge, trailing edge and height.
  const lead = (z: number) => -9.5 + (z - 3) * .86
  const trail = (z: number) => z < 12 ? 7 + (z - 3) * .22 : 9 + (z - 12) * .52
  const high = (z: number) => -2.35 + (z - 3) * .12
  for (const side of [-1, 1]) {
    add(foil([1.5, 3, 12, 21, 30].map((z, i) => [lead(z), high(z), z, trail(z) - lead(z), [1.9, 1.7, .95, .6, .28][i]]), side), wing)
    // Tailplane.
    add(foil([[21, 1.3, .8, 9.5, .7], [27.5, 2.05, 7, 5.2, .4], [31.5, 2.55, 11, 3, .18]], side), wing)
    // Triple slotted flaps let right down, on their tracks, and the slats out ahead.
    for (const [from, to] of [[3.6, 10.4], [13.4, 19.6]]) for (const [back, drop, chord] of [[-.3, -.55, 1.9], [1.3, -1.35, 1.5], [2.6, -2.35, 1]]) {
      add(foil([from, to].map(z => [trail(z) + back - .4, high(z) + drop, z, chord, .24]), side), wing)
      for (const z of [from + .5, to - .5]) stick(built, vec(trail(z) + back - .8, high(z) + drop + .4, z * side), vec(trail(z) + back + .2, high(z) + drop, z * side), .09, alloy, 5)
    }
    for (const z of [6.5, 15, 24]) add(new T.SphereGeometry(1, 16, 10).scale(3, .5, .3), alloy, trail(z) - 1.4, high(z) - .7, z * side)
    for (const [from, to] of [[5, 10], [13.5, 20], [23, 29]]) add(foil([from, to].map(z => [lead(z) - .75, high(z) - .55, z, .8, .2]), side), wing)
    // Four engines slung ahead of and below the leading edge.
    for (const z of [11.6, 20.8]) {
      const x = lead(z) - 3.2, y = high(z) - 1.75
      const lathe = (profile: number[][], material: T.Material) => add(new T.LatheGeometry(profile.map(([a, b]) => new T.Vector2(a, b)), 32).rotateZ(-Math.PI / 2), material, x, y, z * side)
      // Profiles read [radius, distance aft of the intake].
      lathe([[1.05, .9], [1.08, .25], [1.18, .02]], dark)
      lathe([[1.18, .02], [1.28, 0], [1.4, .2], [1.42, .45]], bare)
      lathe([[1.42, .45], [1.45, 1.4], [1.3, 2.9], [1.08, 3.7], [1.02, 3.68]], alloy)
      lathe([[.75, 3.4], [.72, 4.2], [.55, 5.1], [.48, 5.08]], bare)
      lathe([[.3, 4.7], [.02, 5.9]], dark)
      add(new T.CircleGeometry(1.07, 32).rotateY(-Math.PI / 2), fans, x + .85, y, z * side)
      add(new T.ConeGeometry(.36, .8, 16).rotateZ(Math.PI / 2), bare, x + .5, y, z * side)
      const pylon = new T.Shape([[1.4, 1.2], [3.2, high(z) - y], [7.2, high(z) - y - .1], [4.2, .8]].map(([a, b]) => new T.Vector2(a, b)))
      add(indexed(new T.ExtrudeGeometry(pylon, { depth: .3, bevelEnabled: false })), alloy, x, y, z * side - .15)
    }
  }
  // Fin: green with two white bands and the Union flag, the same on both faces.
  const tail = canvasMap(512, 512, c => {
    c.fillStyle = green; c.fillRect(0, 0, 512, 512)
    c.fillStyle = white
    c.fillRect(0, 205, 512, 58); c.fillRect(0, 320, 512, 66)
    c.fillStyle = '#1c2a6a'; c.fillRect(352, 52, 64, 40)
    for (const [tone, wide] of [['#e8e8e8', 9], ['#b4262c', 3]] as const) {
      c.strokeStyle = tone; c.lineWidth = wide; c.beginPath(); c.moveTo(352, 52); c.lineTo(416, 92); c.moveTo(416, 52); c.lineTo(352, 92); c.stroke()
    }
    for (const [tone, wide] of [['#e8e8e8', 14], ['#b4262c', 8]] as const) {
      c.strokeStyle = tone; c.lineWidth = wide; c.beginPath(); c.moveTo(384, 52); c.lineTo(384, 92); c.moveTo(352, 72); c.lineTo(416, 72); c.stroke()
    }
    c.strokeStyle = 'rgba(8,40,30,.5)'; c.lineWidth = 2
    c.beginPath(); c.moveTo(440, 30); c.lineTo(410, 480); c.stroke()
  })
  const finPaint = new T.MeshStandardMaterial({ map: tail, roughness: .4, emissive: '#101c18' })
  const fin = new T.ExtrudeGeometry(new T.Shape([[16.5, 2.6], [20, 4], [30.5, 17], [36, 17], [34.5, 9], [33, 2.6]].map(([x, y]) => new T.Vector2(x, y))), { depth: .1, bevelEnabled: true, bevelThickness: .18, bevelSize: .12, bevelSegments: 3 })
  const fp = fin.attributes.position, fuv = fin.attributes.uv
  for (let i = 0; i < fp.count; i++) fuv.setXY(i, (fp.getX(i) - 19) / 18, (fp.getY(i) - 2) / 15.5)
  add(indexed(fin), finPaint, 0, 0, -.05)

  // Undercarriage: the nose pair and four main bogies, each leg with its brace, beam, hubs and door.
  const wheel = (x: number, y: number, z: number) => {
    add(new T.TorusGeometry(.43, .22, 10, 22), tyre, x, y, z)
    add(new T.CylinderGeometry(.27, .27, .3, 16).rotateX(Math.PI / 2), alloy, x, y, z)
  }
  for (const [x, z, pairs, y] of [[-27.2, 0, 1, -6], [-.6, -5.4, 2, -6.4], [-.6, 5.4, 2, -6.4], [3.8, -1.9, 2, -6.1], [3.8, 1.9, 2, -6.1]]) {
    stick(built, vec(x, -2.4, z), vec(x, -4.6, z), .24, alloy, 10)
    stick(built, vec(x, -4.5, z), vec(x, y, z), .15, bare, 10)
    stick(built, vec(x + 1.8, -2.8, z), vec(x, -4.8, z), .1, alloy, 6)
    if (pairs > 1) stick(built, vec(x - 1, y, z), vec(x + 1, y, z), .14, alloy, 8)
    for (let k = 0; k < pairs; k++) {
      const at = x + (k - (pairs - 1) / 2) * 1.45
      stick(built, vec(at, y, z - .6), vec(at, y, z + .6), .09, bare, 8)
      for (const s of [-.55, .55]) wheel(at, y, z + s)
    }
    block(built, x - .2, -4, z + (z < 0 ? -.45 : .45), 1.3, 1.7, .07, alloy)
  }
  // Probes, blade aerials and the landing lamps.
  for (const [x, y] of [[-14, 4.85], [4, 3.5], [-6, -4]]) block(built, x, y, 0, .7, .7, .07, alloy)
  const lamp = new T.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff6d8', emissiveIntensity: 3 })
  for (const z of [-3.9, 3.9]) add(new T.SphereGeometry(.22, 10, 8), lamp, lead(4) - .1, high(4), z)
  return bake(built)
}
