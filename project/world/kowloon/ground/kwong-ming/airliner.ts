import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { random } from '../../../../../engine/objects'
import { tier } from '../../../../../engine/quality'
import { bake, mottled, stick, vec } from './roof-kit'
import { flapSkin, foil, upright, wingSkin } from './airliner-wing'
import { undercarriage } from './airliner-gear'

// P53: a Cathay Pacific 747-200 with gear and flaps down, in the livery of 1989: white over the green cheatline,
// bare grey belly, green fin with two white bands and the Union flag. Nose toward -X, hull axis at y = 0,
// about 70 m long. Built at full size (airliner-flight.ts flies it). The lofted surfaces are in airliner-wing.ts and
// the undercarriage in airliner-gear.ts. It has no wing-tip fences or winglets: the -200 had neither.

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
  // The first and last rows meet along the crown: shaded as one, so no crease shows there.
  const n = geo.attributes.normal, one = new T.Vector3(), other = new T.Vector3()
  for (let i = 0; i <= along; i++) {
    const last = round * (along + 1) + i
    one.fromBufferAttribute(n, i).add(other.fromBufferAttribute(n, last)).normalize()
    n.setXYZ(i, one.x, one.y, one.z)
    n.setXYZ(last, one.x, one.y, one.z)
  }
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
    // Belly access panels with their screws, and the radome's joint round the nose.
    for (let i = 0; i < 46; i++) {
      const s = 8 + r() * 52, a = 128 + r() * 104, w = x(.35 + r() * .8), h = y(4 + r() * 7)
      c.strokeStyle = 'rgba(46,52,54,.6)'; c.lineWidth = 2; c.strokeRect(x(s), y(a), w, h)
      c.fillStyle = 'rgba(40,44,46,.55)'
      for (let k = 3; k < w; k += 9) { c.fillRect(x(s) + k, y(a) + 2, 2, 2); c.fillRect(x(s) + k, y(a) + h - 4, 2, 2) }
    }
    c.fillStyle = 'rgba(60,66,68,.55)'; c.fillRect(x(2.5), 0, 3, 1024)
    // Gear wells standing open.
    c.fillStyle = '#20262a'
    for (const [s, a, w, h] of [[5.4, 172, 2.2, 16], [31, 138, 3.4, 20], [31, 202, 3.4, 20], [36, 160, 3.2, 17], [36, 183, 3.2, 17]]) c.fillRect(x(s), y(a), x(w), y(h))
  })
}

// The nacelles' grey paint: across is once round (the bottom a quarter along), down is nose to tail.
function cowlSkin() {
  return canvasMap(256, 256, c => {
    const r = random(532)
    c.fillStyle = '#b2b6b8'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 180; i++) { c.fillStyle = i % 2 ? 'rgba(238,240,240,.12)' : 'rgba(70,68,60,.09)'; c.fillRect(r() * 256, r() * 256, 3 + r() * 18, 6 + r() * 30) }
    // The joints round the cowl and its two hinged halves, latches along the bottom.
    c.fillStyle = 'rgba(50,56,58,.7)'
    for (const y of [62, 128, 192]) c.fillRect(0, y, 256, 2)
    for (const x of [0, 64, 192]) c.fillRect(x, 64, 2, 128)
    for (let y = 74; y < 190; y += 26) c.fillRect(58, y, 13, 5)
    for (let x = 3; x < 256; x += 8) for (const y of [58, 132, 188]) c.fillRect(x, y, 2, 2)
    // Oil and soot drawn aft from the bottom drains.
    for (let i = 0; i < 70; i++) { c.fillStyle = 'rgba(48,40,30,' + (.05 + r() * .18) + ')'; c.fillRect(48 + r() * 30, 20 + r() * 110, 1 + r() * 3, 20 + r() * 90) }
  })
}

export function airliner() {
  const built = new T.Group()
  const paint = new T.MeshStandardMaterial({ map: livery(), roughness: .38, metalness: .12, emissive: '#1c2024' })
  const wing = new T.MeshStandardMaterial({ map: wingSkin(), roughness: .42, metalness: .35, side: T.DoubleSide, emissive: '#2c3032' })
  const flaps = new T.MeshStandardMaterial({ map: flapSkin(), roughness: .4, metalness: .4, side: T.DoubleSide, emissive: '#282c2e' })
  const cowl = new T.MeshStandardMaterial({ map: cowlSkin(), roughness: .36, metalness: .35, emissive: '#1e2224' })
  const belly = new T.MeshStandardMaterial({ color: '#9ba1a3', roughness: .38, metalness: .12, emissive: '#1c2024' })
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
  const lit = (tone: string, strength: number) => new T.MeshStandardMaterial({ color: tone, emissive: tone, emissiveIntensity: strength, roughness: .2 })
  const lamp = lit('#fff6d8', 3), port = lit('#ff2a1c', 2.5), starboard = lit('#1cff70', 2)
  add(hull(), paint)
  // The belly fairing round the wing root.
  add(new T.SphereGeometry(1, 48, 24).scale(13, 1.5, 3.55), belly, .5, -2.3, 0)
  // The open ends of the hull: the tip of the nose, and the auxiliary power unit's exhaust at the tail.
  add(new T.CircleGeometry(.05, 12).rotateY(-Math.PI / 2), belly, -34, -.95, 0)
  add(new T.LatheGeometry([[.17, 0], [.19, .35], [.14, .34]].map(([a, b]) => new T.Vector2(a, b)), 20).rotateZ(-Math.PI / 2), bare, 35.45, 2.4, 0)
  add(new T.CircleGeometry(.17, 20).rotateY(Math.PI / 2), dark, 35.55, 2.4, 0)

  // Where the wing is at z metres out: leading edge, trailing edge and height.
  const lead = (z: number) => -9.5 + (z - 3) * .86
  const trail = (z: number) => z < 12 ? 7 + (z - 3) * .22 : 9 + (z - 12) * .52
  const high = (z: number) => -2.35 + (z - 3) * .12
  for (const side of [-1, 1]) {
    const surface = (sections: number[][], material: T.Material) => { for (const geo of foil(sections, side)) add(geo, material) }
    surface([1.5, 3, 12, 21, 30].map((z, i) => [lead(z), high(z), z, trail(z) - lead(z), [1.9, 1.7, .95, .6, .28][i]]), wing)
    // Tailplane.
    surface([[21, 1.3, .8, 9.5, .7], [27.5, 2.05, 7, 5.2, .4], [31.5, 2.55, 11, 3, .18]], flaps)
    // Triple slotted flaps let right down, and the slats out ahead with their arms.
    const panels = [[-.3, -.55, 1.9], [1.3, -1.35, 1.5], [2.6, -2.35, 1]]
    for (const [from, to] of [[3.6, 10.4], [13.4, 19.6]]) {
      for (const [back, drop, chord] of panels) surface([from, to].map(z => [trail(z) + back - .4, high(z) + drop, z, chord, .24]), flaps)
      // Under each end a long canoe fairing: fixed under the wing, its tail swung down with the flaps and holding them.
      for (const z of [from + .6, to - .6]) {
        const t = trail(z), h = high(z)
        const canoe = (a: T.Vector3, b: T.Vector3, fat: number) => {
          const long = a.distanceTo(b)
          const shape = [[0, 0], [.55, .1], [.92, .25], [1, .5], [.85, .72], [.5, .9], [0, 1]].map(([r, s]) => new T.Vector2(r * fat, (s - .5) * long))
          const m = add(new T.LatheGeometry(shape, 16), belly)
          m.position.copy(a).lerp(b, .5)
          m.quaternion.setFromUnitVectors(vec(0, 1, 0), b.clone().sub(a).normalize())
        }
        canoe(vec(t - 3.8, h - .42, z * side), vec(t - .5, h - .5, z * side), .36)
        canoe(vec(t - 1.5, h - .6, z * side), vec(t + 2.9, h - 3.05, z * side), .27)
        for (const [back, drop, chord] of panels) {
          const at = back - .4 + chord / 2
          stick(built, vec(t + at - .3, h - .6 - (at - .3 + 1.5) * .557, z * side), vec(t + at, h + drop - .03, z * side), .07, alloy, 6)
        }
      }
    }
    for (const [from, to] of [[5, 10], [13.5, 20], [23, 29]]) {
      surface([from, to].map(z => [lead(z) - .75, high(z) - .55, z, .8, .2]), flaps)
      for (const z of [from + .4, (from + to) / 2, to - .4]) stick(built, vec(lead(z) - .2, high(z) - .53, z * side), vec(lead(z) + .5, high(z) - .12, z * side), .06, alloy, 5)
    }
    // Static wicks trailing from the outer wing and tailplane.
    for (const z of [23.5, 25, 26.5, 28, 29.3]) stick(built, vec(trail(z) - .05, high(z), z * side), vec(trail(z) + .5, high(z) - .02, z * side), .018, dark, 4)
    for (const [x, y, z] of [[33.12, 2.18, 8], [33.8, 2.36, 9.5], [34.24, 2.49, 10.5]]) stick(built, vec(x, y, z * side), vec(x + .5, y - .02, z * side), .018, dark, 4)
    // Position lights in their fairings at the tips: red to port (+Z, the nose being toward -X), green to starboard,
    // and a white one at the trailing edge.
    add(new T.SphereGeometry(1, 16, 10).scale(.4, .09, .13), side > 0 ? port : starboard, lead(30) + .42, high(30), 30.08 * side)
    add(new T.SphereGeometry(.07, 10, 8), lamp, trail(30) + .02, high(30), 30.03 * side)
    // Four engines slung ahead of and below the leading edge.
    for (const z of [11.6, 20.8]) {
      const x = lead(z) - 3.2, y = high(z) - 1.75
      const lathe = (profile: number[][], material: T.Material) => add(new T.LatheGeometry(profile.map(([a, b]) => new T.Vector2(a, b)), 32).rotateZ(-Math.PI / 2), material, x, y, z * side)
      // Profiles read [radius, distance aft of the intake].
      lathe([[1.05, .9], [1.08, .25], [1.18, .02]], dark)
      lathe([[1.18, .02], [1.28, 0], [1.4, .2], [1.42, .45]], bare)
      lathe([[1.42, .45], [1.45, 1.4], [1.3, 2.9], [1.08, 3.7], [1.02, 3.68]], cowl)
      // The fan duct, closed off so that nobody looks through the cowl from behind.
      lathe([[1.02, 3.68], [1.14, 3.45], [.73, 3.44]], dark)
      lathe([[.75, 3.4], [.72, 4.2], [.55, 5.1], [.48, 5.08]], bare)
      lathe([[.3, 4.7], [.02, 5.9]], dark)
      add(new T.CircleGeometry(1.07, 32).rotateY(-Math.PI / 2), fans, x + .85, y, z * side)
      add(new T.ConeGeometry(.36, .8, 16).rotateZ(Math.PI / 2), bare, x + .5, y, z * side)
      const pylon = new T.Shape([[1.4, 1.2], [3.2, high(z) - y], [7.2, high(z) - y - .1], [4.2, .8]].map(([a, b]) => new T.Vector2(a, b)))
      add(indexed(new T.ExtrudeGeometry(pylon, { depth: .24, bevelThickness: .06, bevelSize: .05, bevelSegments: 2 })), belly, x, y, z * side - .12)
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
    // Panel joints, the dorsal fin's root and the rudder's hinge line with its brackets.
    c.strokeStyle = 'rgba(8,40,30,.45)'; c.lineWidth = 1
    for (let y = 40; y < 512; y += 46) { c.beginPath(); c.moveTo(0, y); c.lineTo(512, y); c.stroke() }
    c.lineWidth = 3
    c.beginPath(); c.moveTo(440, 30); c.lineTo(410, 480); c.stroke()
    c.fillStyle = 'rgba(8,40,30,.6)'
    for (let k = 0; k < 6; k++) c.fillRect(434 - k * 5, 60 + k * 76, 12, 7)
  })
  const finPaint = new T.MeshStandardMaterial({ map: tail, roughness: .4, side: T.DoubleSide, emissive: '#101c18' })
  for (const geo of upright([[2.6, 16.5, 16.5, .5], [3.4, 18.4, 14.8, .8], [4, 20, 13.35, .95], [9, 24.04, 10.46, .75], [17, 30.5, 5.5, .36], [17.2, 30.9, 4.9, .14]])) {
    const fp = geo.attributes.position, fuv = geo.attributes.uv
    for (let i = 0; i < fp.count; i++) fuv.setXY(i, (fp.getX(i) - 19) / 18, (fp.getY(i) - 2) / 15.5)
    add(geo, finPaint)
  }

  undercarriage(built, { alloy, bare, tyre, door: belly })
  // Swept blade aerials and drain masts, their roots sunk in the skin: [x, the skin there, up or down, size].
  for (const [x, y, up, size] of [[-14, 4.68, 1, 1], [4, 3.3, 1, .9], [-6, -3.6, -1, .9], [20, -2.45, -1, .8], [14, -3.3, -1, .45]]) {
    const blade = new T.Shape([[0, -.1], [.8, -.1], [.85, .6], [.55, .6]].map(([a, b]) => new T.Vector2(a * size, b * size * up)))
    add(indexed(new T.ExtrudeGeometry(blade, { depth: .06, bevelEnabled: false })), belly, x, y, -.03)
  }
  // The red anti-collision beacons, above and below.
  for (const [x, y] of [[-4, 3.32], [.5, -3.8]]) add(new T.SphereGeometry(.17, 12, 8), port, x, y, 0)
  for (const z of [-3.9, 3.9]) add(new T.SphereGeometry(.22, 10, 8), lamp, lead(4) - .1, high(4), z)
  return bake(built)
}
