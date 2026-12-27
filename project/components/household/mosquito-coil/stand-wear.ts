import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { coilEnd, coilHeight, coilReach, joined, sweep, tinted } from './stick'

// The coil stands on a stamped tin support in an old tin lid, with its fallen ash, the matches and their box
// beside it. y = 0 is the floor.
const lidRadius = .072, lidFloor = .0022

// Seen from above: canvas x is the model's x, canvas y is its z, 128 px to the lid's radius.
function lidMap(r: () => number) {
  const px = 128 / lidRadius
  return canvasMap(256, 256, c => {
    c.fillStyle = '#a39d8b'; c.fillRect(0, 0, 256, 256)
    // The printed border of the tin it came from, faded and scratched through.
    c.strokeStyle = '#86392a'; c.lineWidth = 9; c.beginPath(); c.arc(128, 128, 104, 0, 7); c.stroke()
    c.strokeStyle = '#b79a52'; c.lineWidth = 2; c.beginPath(); c.arc(128, 128, 96, 0, 7); c.stroke()
    for (let i = 0; i < 260; i++) {
      c.strokeStyle = r() < .7 ? '#bcb8ac90' : '#4c443480'; c.lineWidth = .7
      const x = r() * 256, y = r() * 256, a = r() * 6.3, long = 3 + r() * 16
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * long, y + Math.sin(a) * long); c.stroke()
    }
    // Brown tar where many coils have smoked.
    const tar = c.createRadialGradient(128, 128, 10, 128, 128, 108)
    tar.addColorStop(0, '#4a2a0e50'); tar.addColorStop(.75, '#5a351260'); tar.addColorStop(1, '#5a351200')
    c.fillStyle = tar; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 130; i++) {
      // Rust, mostly at the rolled rim.
      const a = r() * 6.3, d = i < 90 ? 114 + r() * 14 : r() * 110
      c.fillStyle = ['#7a3c1696', '#5c2a1080', '#96541e60'][i % 3]
      c.beginPath(); c.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, .8 + r() ** 2 * 6, 0, 7); c.fill()
    }
    // Scorch marks an earlier coil left.
    c.strokeStyle = '#2e1a0a55'; c.lineWidth = 6
    c.beginPath()
    for (let i = 0; i < 150; i++) c.lineTo(128 + Math.cos(i * .11 + 2) * (10 + i * .62), 128 + Math.sin(i * .11 + 2) * (10 + i * .62))
    c.stroke()
    // Grey ash powder under the part already burnt.
    for (let i = 0; i < 900; i++) {
      const a = coilEnd + r() * 4.2 - .5, d = (.06 + (r() - .5) * .012 * (1 + r())) * px
      c.fillStyle = ['#d2cec4a0', '#8f8a80a0', '#b8b3a880'][i % 3]
      c.fillRect(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, .7 + r() * 1.8, .7 + r() * 1.4)
    }
    // The coil's own shade, straight below it.
    c.filter = 'blur(4px)'; c.strokeStyle = '#120a0470'; c.lineWidth = .009 * px; c.lineCap = 'round'
    c.beginPath()
    for (let i = 0; i <= 160; i++) {
      const a = i / 160 * coilEnd
      c.lineTo(128 + Math.cos(a) * coilReach(a) * px, 128 + Math.sin(a) * coilReach(a) * px)
    }
    c.stroke()
  })
}

function tinLid(r: () => number) {
  // Underside, pressed wall, rolled bead, then back down inside.
  const profile = [[0, .0006], [.064, .0006], [.0677, .0015], [.0692, .0045], [.0694, .0105], [.0712, .0117], [.0713, .0134],
    [.07, .0142], [.0686, .0136], [.0682, .0108], [.067, .0045], [.0645, .0025], [.06, lidFloor], [0, lidFloor]]
  const geometry = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 64)
  const at = geometry.attributes.position, uv = geometry.attributes.uv
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), a = Math.atan2(z, x), far = Math.hypot(x, z)
    // Knocked out of round, with one dent in the rim.
    if (far > .066) {
      const dent = Math.max(0, Math.cos(a - 2.3)) ** 24
      at.setXYZ(i, x * (1 + .008 * Math.sin(2 * a + 1)), y - (y > .008 ? dent * .0035 : 0), z * (1 + .008 * Math.sin(2 * a + 1)))
    }
    uv.setXY(i, .5 + x / lidRadius / 2, .5 - z / lidRadius / 2)
  }
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, new T.MeshStandardMaterial({ map: lidMap(r), metalness: .4, roughness: .46 }))
}

// A cross of thin tin with one tongue bent up through the slot in the coil's eye; the eye rests on its shoulders.
function support() {
  const shoulder = coilHeight - .0018
  const outline = [[-.0045, .0028], [.0045, .0028], [.0042, shoulder], [.00275, shoulder], [.00275, .0424], [-.00275, .0424],
    [-.00275, shoulder], [-.0042, shoulder]].map(([x, y]) => new T.Vector2(x, y))
  const tongue = new T.ExtrudeGeometry(new T.Shape(outline), { depth: .0006, bevelEnabled: false }).translate(0, 0, -.0003).rotateY(Math.PI / 2)
  return joined([
    tongue,
    new T.BoxGeometry(.034, .0006, .007).translate(0, .0026, 0),
    new T.BoxGeometry(.007, .0009, .034).translate(0, .00275, 0),
    new T.BoxGeometry(.003, .0006, .0055).translate(.0015, .0427, 0),
  ], new T.MeshStandardMaterial({ color: '#8d887a', metalness: .55, roughness: .42 }))
}

// Burnt lengths lie on the lid in the curve they burnt in; small flakes have spilt over the rim.
function fallenAsh(r: () => number) {
  const tones = ['#c6c2b8', '#a9a59c', '#8a867e', '#d5d1c8'].map(tone => new T.Color(tone))
  const parts: T.BufferGeometry[] = []
  for (const [from, to] of [[.5, 1.02], [1.3, 1.52], [2.1, 2.85]]) {
    parts.push(sweep(18, t => {
      const a = coilEnd + T.MathUtils.lerp(from, to, t), d = .06 + Math.sin(t * 9 + from) * .0005
      return new T.Vector3(Math.cos(a) * d, lidFloor + .0019, Math.sin(a) * d)
    }, t => {
      const thin = (.75 + r() * .3) * (t === 0 || t === 1 ? .55 : 1)
      return [.0055 * thin, .0032 * thin]
    }, () => tones[Math.floor(r() * tones.length)]))
  }
  const flake = (x: number, y: number, z: number, s: number) => {
    const geometry = new T.IcosahedronGeometry(s, 0).scale(1, .4, .6 + r()).rotateY(r() * 6.3)
    parts.push(tinted(geometry.translate(x, y + s * .4, z), tones[Math.floor(r() * tones.length)]))
  }
  for (let i = 0; i < 70; i++) {
    const a = coilEnd + r() * 4.6 - .9, d = .022 + r() ** .6 * .04
    flake(Math.cos(a) * d, lidFloor, Math.sin(a) * d, .0005 + r() ** 2 * .0017)
  }
  for (let i = 0; i < 46; i++) {
    const a = coilEnd + (r() - .3) * 3.6, d = .076 + r() ** 2 * .036, x = Math.cos(a) * d, z = Math.sin(a) * d
    // Keep clear of the matchbox, the matches and the chest.
    if (Math.hypot(x + .098, z - .028) < .045 || (x < -.03 && z < -.03) || x < -.12) continue
    flake(x, .0004, z, .0004 + r() ** 2 * .0012)
  }
  return joined(parts, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }))
}

// Square wooden splints: the spent ones are charred and shrunk at one end.
function matches() {
  const parts: T.BufferGeometry[] = []
  const splint = (x: number, y: number, z: number, turn: number, long: number, tone: string, thick = .0019) =>
    parts.push(tinted(new T.BoxGeometry(long, thick, thick).translate(long / 2, thick / 2, 0).rotateY(-turn).translate(x, y, z), tone))
  for (const [x, y, z, turn] of [[-.118, .0005, -.052, .3], [-.045, .0005, -.098, 2.9], [.014, lidFloor, .045, 3.02]]) {
    splint(x, y, z, turn, .031, '#c4a470')
    const burnt = [x + Math.cos(turn) * .031, z + Math.sin(turn) * .031] as const
    splint(burnt[0], y, burnt[1], turn + .06, .006, '#4a2c16', .0016)
    splint(burnt[0] + Math.cos(turn + .06) * .006, y, burnt[1] + Math.sin(turn + .06) * .006, turn + .25, .007, '#14100d', .0013)
  }
  return joined(parts, new T.MeshStandardMaterial({ vertexColors: true, roughness: .85 }))
}

// A sleeve and a tray pushed part way out, with the unused matches showing.
function matchbox(r: () => number) {
  const g = new T.Group()
  const card: T.BufferGeometry[] = []
  const panel = (w: number, h: number, d: number, x: number, y: number, z: number, tone: string) =>
    card.push(tinted(new T.BoxGeometry(w, h, d).translate(x, y, z), tone))
  for (const y of [.0004, .0156]) panel(.052, .0008, .035, 0, y, 0, '#b3922f')
  for (const z of [-.0171, .0171]) panel(.0518, .0148, .0008, 0, .008, z, '#a98a2c')
  const out = -.012
  panel(.051, .0007, .0324, out, .00135, 0, '#c2b391')
  for (const z of [-.0159, .0159]) panel(.0508, .0124, .0007, out, .0076, z, '#b9a985')
  for (const x of [-.0253, .0253]) panel(.0007, .0122, .0314, out + x, .0076, 0, '#b9a985')
  for (let i = 0; i < 22; i++) {
    const z = -.0135 + (i % 11) * .0027 + (r() - .5) * .0005, y = .0028 + Math.floor(i / 11) * .0022, shift = out + (r() - .5) * .001
    panel(.042, .0019, .0019, shift, y, z, '#c9a86a')
    card.push(tinted(new T.SphereGeometry(.0014, 7, 5).scale(1.5, 1, 1).translate(shift - .021, y, z), '#6e2318'))
  }
  g.add(joined(card, new T.MeshStandardMaterial({ vertexColors: true, roughness: .8 })))
  const flat = (w: number, h: number, map: T.Texture) =>
    new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, roughness: .7 }))
  // A plain label with no maker's name: the word for matches in a ruled panel, rubbed at the corners.
  const label = flat(.048, .031, canvasMap(192, 124, c => {
    c.fillStyle = '#c29b35'; c.fillRect(0, 0, 192, 124)
    c.fillStyle = '#9d2f22'; c.fillRect(8, 8, 176, 108)
    c.strokeStyle = '#e2cf94'; c.lineWidth = 3; c.strokeRect(16, 16, 160, 92)
    c.fillStyle = '#ead9a2'; c.font = 'bold 54px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText('\u{706b}\u{67f4}', 96, 64)
    for (let i = 0; i < 160; i++) {
      c.fillStyle = r() < .6 ? '#d9c9a270' : '#3c241060'
      const x = r() < .5 ? r() ** 3 * 60 : 192 - r() ** 3 * 60
      c.fillRect(x, r() * 124, 1 + r() * 4, 1 + r() * 2)
    }
  }))
  label.rotation.x = -Math.PI / 2
  label.position.y = .0162
  g.add(label)
  const strike = canvasMap(128, 32, c => {
    c.fillStyle = '#4b2b1d'; c.fillRect(0, 0, 128, 32)
    for (let i = 0; i < 500; i++) { c.fillStyle = r() < .5 ? '#22120c' : '#73503a'; c.fillRect(r() * 128, r() * 32, 1.5, 1.5) }
    c.strokeStyle = '#b79a7090'; c.lineWidth = 1.2
    for (let i = 0; i < 14; i++) { const x = 20 + r() * 80, y = 6 + r() * 20; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 14 + r() * 20, y + (r() - .5) * 8); c.stroke() }
  })
  for (const s of [-1, 1]) {
    const side = flat(.047, .012, strike)
    side.position.set(0, .008, s * .0177)
    side.rotation.y = s > 0 ? 0 : Math.PI
    g.add(side)
  }
  g.position.set(-.098, .0006, .028)
  g.rotation.y = .5
  return g
}

// Soft shade where the lid and the box touch the floor.
function floorShade() {
  const soft = canvasMap(128, 128, c => {
    const fade = c.createRadialGradient(64, 64, 2, 64, 64, 64)
    fade.addColorStop(0, '#000000b8'); fade.addColorStop(.7, '#000000a8'); fade.addColorStop(.8, '#00000050'); fade.addColorStop(1, '#00000000')
    c.fillStyle = fade; c.fillRect(0, 0, 128, 128)
  })
  const material = new T.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  return [[0, 0, .19, .19, 0, .0002], [-.098, .028, .07, .052, .5, .0004]].map(([x, z, w, d, turn, y]) => {
    const shade = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), material)
    shade.position.set(x, y, z)
    shade.rotation.y = turn
    return shade
  })
}

export function coilStandWear(g: T.Group) {
  const r = random(4471)
  g.add(tinLid(r), support(), fallenAsh(r), matches(), matchbox(r), ...floorShade())
}
