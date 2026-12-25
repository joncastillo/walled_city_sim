import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../engine/objects'
import { tier } from '../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'

// Four staggered rows of eight holes: u runs round the barrel, v along it.
const ROWS = 4, ACROSS = 8, holeAt = (row: number, i: number) => [i * 32 + (row % 2) * 16 + 8, 24 + row * 27] as const

function holes(c: CanvasRenderingContext2D, draw: (x: number, y: number) => void) {
  // Drawn again one width to each side, so a hole on the seam is whole.
  for (let row = 0; row < ROWS; row++) for (let i = -1; i <= ACROSS; i++) draw(...holeAt(row, i))
}
function oval(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
}

let relief: T.Texture | undefined
// The moulded lip round each hole and the rows of small gripping pimples between them, shared by every colour.
function mouldRelief() {
  if (relief) return relief
  relief = canvasMap(256, 128, c => {
    c.fillStyle = '#707070'
    c.fillRect(0, 0, 256, 128)
    c.strokeStyle = '#c8c8c8'
    c.lineWidth = 3
    holes(c, (x, y) => { oval(c, x, y, 8.5, 10); c.stroke() })
    c.fillStyle = '#e8e8e8'
    for (let y = 10.5; y < 128; y += 27) for (let x = 0; x <= 256; x += 8) { oval(c, x, y, 1.8, 1.8); c.fill() }
  })
  relief.colorSpace = T.NoColorSpace
  return relief
}

const finishes = new Map<string, T.MeshStandardMaterial[]>()

// Perforated moulded plastic, with the perm lotion and hair oil of years on it.
function plastic(colour: string) {
  let found = finishes.get(colour)
  if (found) return found
  const sheet = (perforated: boolean) => canvasMap(256, 128, c => {
    const r = random(colour.length * 97 + parseInt(colour.slice(1), 16) % 911)
    c.fillStyle = colour
    c.fillRect(0, 0, 256, 128)
    // Dye and sun leave the moulding a little uneven.
    for (let i = 0; i < 40; i++) {
      c.fillStyle = i % 2 ? 'rgba(255,236,200,.07)' : 'rgba(60,30,10,.07)'
      oval(c, r() * 256, r() * 128, 6 + r() * 26, 4 + r() * 18)
      c.fill()
    }
    for (let i = 0; i < 500; i++) {
      c.fillStyle = i % 3 ? 'rgba(70,40,14,.14)' : 'rgba(255,246,224,.18)'
      c.fillRect(r() * 256, r() * 128, 1 + r() * 7, 1 + r() * 2)
    }
    // Dried lotion, pale and crusted toward the two ends.
    for (let i = 0; i < 260; i++) {
      c.fillStyle = 'rgba(236,228,200,.28)'
      c.fillRect(r() * 256, i % 2 ? r() ** 2 * 26 : 128 - r() ** 2 * 26, 1 + r() * 3, 1 + r() * 2)
    }
    if (perforated) {
      // Brown oil settled round each hole.
      c.strokeStyle = 'rgba(62,34,12,.34)'
      c.lineWidth = 2.5
      holes(c, (x, y) => { oval(c, x, y, 7.5, 9.5); c.stroke() })
    }
    // A few dark hairs left caught across it.
    c.strokeStyle = 'rgba(26,16,10,.7)'
    c.lineWidth = .8
    for (let i = 0; i < 7; i++) {
      const x = r() * 220, y = r() * 128
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + 10 + r() * 30, y + (r() - .5) * 50, x + 25 + r() * 40, y + (r() - .5) * 30)
      c.stroke()
    }
    if (!perforated) return
    c.globalCompositeOperation = 'destination-out'
    c.fillStyle = '#000'
    holes(c, (x, y) => { oval(c, x, y, 6.5, 8.5); c.fill() })
  })
  const bumpMap = mouldRelief()
  found = [
    new T.MeshStandardMaterial({ map: sheet(true), bumpMap, bumpScale: .6, alphaTest: .5, side: T.DoubleSide, roughness: .4 }),
    new T.MeshStandardMaterial({ map: sheet(false), roughness: .36 }),
  ]
  finishes.set(colour, found)
  return found
}

function joined(parts: T.BufferGeometry[]) {
  const whole = mergeGeometries(parts)!
  for (const part of parts) part.dispose()
  return whole
}

let made = 0

/** A hollow perforated hair curler lying along x, centred on the origin. */
export function hairCurler(colour: string, length = .06, radius = .014) {
  const g = new T.Group(), [barrel, solid] = plastic(colour)
  const low = tier === 'low', sides = low ? 10 : 20
  // No two lie with the same face up.
  const spin = made++ * 2.4
  const tube = new T.CylinderGeometry(radius, radius, length, sides, 1, true).rotateY(spin).rotateZ(Math.PI / 2)
  g.add(new T.Mesh(tube, barrel))
  const parts: T.BufferGeometry[] = []
  // A thick rolled collar at each end. The profile runs anticlockwise, so its faces look outward.
  const collar = [[.9, -.16], [1, -.16], [1.13, -.08], [1.13, .07], [1.03, .13], [.9, .11], [.9, -.16]]
    .map(([r, along]) => new T.Vector2(r * radius, along * radius))
  for (const s of [-1, 1]) {
    parts.push(new T.LatheGeometry(collar, sides).rotateZ(-s * Math.PI / 2).translate(s * length / 2, 0, 0))
    // Three webs hold the core to the collar.
    if (!low) for (let k = 0; k < 3; k++)
      parts.push(new T.BoxGeometry(radius * .09, radius * .65, radius * .14)
        .translate(s * length * .48, radius * .62, 0).rotateX(spin + k * Math.PI * 2 / 3))
  }
  // The hoops between the rows of holes.
  if (!low) for (const along of [-.215, -.004, .207])
    parts.push(new T.TorusGeometry(radius, radius * .045, 4, sides).rotateY(Math.PI / 2).translate(along * length, 0, 0))
  // The core the hair is wound on.
  parts.push(new T.CylinderGeometry(radius * .36, radius * .36, length * .96, low ? 6 : 10).rotateZ(Math.PI / 2))
  g.add(new T.Mesh(joined(parts), solid))
  return g
}

let wrap: T.MeshStandardMaterial | undefined
// Wet hair drawn tight round the barrel, the combed strands running round it.
function woundHair() {
  if (wrap) return wrap
  const strands = (ground: string, inks: [string, string, string]) => canvasMap(256, 128, c => {
    const r = random(889)
    c.fillStyle = ground
    c.fillRect(0, 0, 256, 128)
    for (let i = 0; i < 1400; i++) {
      c.fillStyle = i % 9 ? inks[i % 2] : inks[2]
      const x = r() * 256, y = r() * 128, long = 20 + r() * 90, thick = .5 + r() * 1.1
      // Carried over the seam, so no line shows where the wrap meets itself.
      for (const back of [0, 256]) c.fillRect(x - back, y, long, thick)
    }
    // The partings between one turn of the section and the next.
    c.fillStyle = inks[1]
    for (const y of [17, 41, 66, 92, 113]) for (let x = 0; x < 256; x += 8) c.fillRect(x, y + 2.5 * Math.sin(x * Math.PI / 128 + y), 9, 2)
  })
  const map = strands('#21160f', ['#4a3222a0', '#0c0806b0', '#8b6e55a0'])
  const bumpMap = strands('#808080', ['#c0c0c0a0', '#303030b0', '#f0f0f0a0'])
  bumpMap.colorSpace = T.NoColorSpace
  wrap = new T.MeshStandardMaterial({ map, bumpMap, bumpScale: .8, roughness: .34 })
  return wrap
}

const pinPlastic = new T.MeshStandardMaterial({ color: '#d9b7a8', roughness: .35 })

/** A curler with a section of hair wound on it and a pin through, lying along x, centred on the origin. */
export function setRoller(colour: string, length = .046, radius = .017) {
  const g = hairCurler(colour, length, radius)
  const low = tier === 'low', r = random(made * 131)
  // Thicker in the middle of the wind, tucked in at its edges, leaving the perforated ends bare.
  const profile = [[.98, -.35], [1.07, -.33], [1.13, -.25], [1.17, -.17], [1.15, -.11], [1.21, 0], [1.16, .09], [1.18, .16], [1.12, .26], [1.06, .33], [.98, .35]]
    .map(([out, along]) => new T.Vector2(out * radius, along * length))
  const roll = new T.LatheGeometry(profile, low ? 10 : 20)
  // Hair never lies quite round or ends in a straight edge. Both sides of the seam move alike.
  const at = roll.getAttribute('position') as T.BufferAttribute, phase = r() * 6.28
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), a = Math.atan2(x, z)
    const lump = 1 + .035 * Math.sin(3 * a + phase + y * 190) + .025 * Math.sin(7 * a - phase)
    at.setXYZ(i, x * lump, y + length * .018 * Math.sin(5 * a + phase) * (Math.abs(y) / (length * .35)), z * lump)
  }
  roll.computeVertexNormals()
  const parts: T.BufferGeometry[] = [roll]
  // Stray hairs that slipped the comb, lifting off the roll.
  if (!low) for (let i = 0; i < 4; i++) {
    const a = r() * 6.28, along = (r() - .5) * length * .55
    const points = [0, 1, 2, 3].map(k => {
      const turn = a + k * .55, out = radius * (k === 0 ? 1.1 : 1.2 + r() * .16)
      return new T.Vector3(out * Math.sin(turn), along + k * length * .035 * (i % 2 ? 1 : -1), out * Math.cos(turn))
    })
    parts.push(new T.TubeGeometry(new T.CatmullRomCurve3(points), 8, .00022, 3))
  }
  g.add(new T.Mesh(joined(parts).rotateZ(Math.PI / 2), woundHair()))
  // The plastic setting pin that holds it, run through the bare end, with a flat head to draw it out by.
  const pin = joined([
    new T.CylinderGeometry(.0012, .0005, radius * 3, 6),
    new T.SphereGeometry(.0028, 8, 6).scale(1, .6, 1).translate(0, radius * 1.5, 0),
  ]).rotateX(1.15).translate(length * .41, radius * .35, 0)
  g.add(new T.Mesh(pin, pinPlastic))
  return g
}
