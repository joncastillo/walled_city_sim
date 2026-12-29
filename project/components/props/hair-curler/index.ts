import { ventedBarrel } from './barrel'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'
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

let scuffs: T.Texture | undefined
function mouldWear() {
  if (scuffs) return scuffs
  scuffs = canvasMap(256, 128, c => {
    const r = random(651)
    c.fillStyle = '#717171'
    c.fillRect(0, 0, 256, 128)
    // Handling polishes the collars. Dried residue breaks up the shine.
    c.fillStyle = '#585858'
    for (const y of [0, 119]) c.fillRect(0, y, 256, 9)
    for (let i = 0; i < 900; i++) {
      c.fillStyle = i % 3 ? '#dadada66' : '#36363655'
      c.fillRect(r() * 256, r() * 128, 1 + 10 * r(), .5 + r())
    }
  })
  scuffs.colorSpace = T.NoColorSpace
  return scuffs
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
  const worn = sheet(false)
  found = [
    new T.MeshStandardMaterial({ map: sheet(true), bumpMap, bumpScale: .6, alphaTest: .5, side: T.DoubleSide, roughness: .4 }),
    new T.MeshStandardMaterial({ map: worn, roughness: .36 }),
    new T.MeshStandardMaterial({ map: worn, vertexColors: true, roughnessMap: mouldWear() }),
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
  const g = new T.Group()
  const tube = ventedBarrel(length, radius, tier === 'low')
  tube.rotateX(made++ * 2.4)
  g.add(new T.Mesh(tube, plastic(colour)[2]))
  return g
}

// Keep the lighter masked barrel under the wound section.
function coveredCurler(colour: string, length: number, radius: number) {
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
// Wet hair drawn tight: the strands run along u, round the barrel or up from the scalp. Its two sides are ragged.
function woundHair() {
  if (wrap) return wrap
  const strands = (ground: string, inks: [string, string, string], ragged: boolean) => canvasMap(512, 256, c => {
    const r = random(889)
    c.fillStyle = ground
    c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 5200; i++) {
      c.fillStyle = i % 11 ? inks[i % 2] : inks[2]
      const x = r() * 512, y = r() * 256, long = 30 + r() * 170, thick = .45 + r() * .8
      // Carried over the seam, so no line shows where the wrap meets itself.
      for (const back of [0, 512]) c.fillRect(x - back, y, long, thick)
    }
    // Soft partings where one lock lies beside the next, wandering as they go.
    c.fillStyle = inks[1]
    for (const y of [46, 101, 148, 207]) for (let x = 0; x < 512; x += 6)
      c.fillRect(x, y + 4 * Math.sin(x * Math.PI / 128 + y) + 2 * Math.sin(x * Math.PI / 32), 7, 1.6)
    if (!ragged) return
    // Fine ends part and stray at both sides, so the roll has no cut edge.
    c.globalCompositeOperation = 'destination-out'
    c.fillStyle = '#000'
    for (const [edge, inward] of [[0, 1], [256, -1]]) for (let x = 0; x < 512; x += 3) {
      const deep = 3 + r() ** 2 * 26, wide = 1 + r() * 2.5
      c.beginPath()
      c.moveTo(x - wide, edge)
      c.lineTo(x + (r() - .5) * 8, edge + inward * deep)
      c.lineTo(x + wide, edge)
      c.fill()
    }
  })
  const map = strands('#22160f', ['#4a32227a', '#0f0a0790', '#96745a70'], true)
  const bumpMap = strands('#808080', ['#b4b4b480', '#48484890', '#e0e0e080'], false)
  bumpMap.colorSpace = T.NoColorSpace
  wrap = new T.MeshStandardMaterial({ map, bumpMap, bumpScale: .7, roughness: .42, alphaTest: .5, side: T.DoubleSide })
  return wrap
}

// The section of hair rising from the scalp, `drop` below the axis, to lie round one side of the barrel.
function root(side: number, length: number, radius: number, drop: number, phase: number) {
  const sheet = new T.PlaneGeometry(1, 1, 8, 6)
  const at = sheet.getAttribute('position') as T.BufferAttribute, uv = sheet.getAttribute('uv') as T.BufferAttribute
  // It meets the roll a little past its widest, going on round it from there.
  const turn = 1.45, top = new T.Vector2(Math.cos(turn), Math.sin(turn)).multiplyScalar(radius * 1.06)
  for (let i = 0; i < at.count; i++) {
    const s = at.getX(i) * 2, t = at.getY(i) + .5
    const belly = Math.sin(Math.PI * t)
    const y = T.MathUtils.lerp(-drop, top.x, t) - belly * radius * .12
    const z = T.MathUtils.lerp(radius * 1.38, top.y, t ** .6) + belly * .0006 * Math.sin(9 * s + phase)
    // Gathered narrower at the scalp than where it spreads on the roller.
    at.setXYZ(i, s * length * (.27 + .07 * t), y, z * side)
    uv.setXY(i, t * .34 + (side > 0 ? 0 : .5), (s + 1) / 2)
  }
  sheet.computeVertexNormals()
  return sheet
}

const pinPlastic = new T.MeshStandardMaterial({ color: '#b9877c', roughness: .38 })

/**
 * A curler with a section of hair wound on it and a pin through, lying along x, centred on the origin.
 * With `drop`, the hair also runs down (-y) to a scalp that far below the axis.
 */
export function setRoller(colour: string, length = .046, radius = .017, drop = 0) {
  const g = coveredCurler(colour, length, radius)
  const low = tier === 'low', r = random(made * 131)
  // Thicker in the middle of the wind, thinning to its sides, leaving the perforated ends bare.
  const profile = [[1.01, -.37], [1.06, -.34], [1.11, -.27], [1.17, -.17], [1.16, -.09], [1.2, 0], [1.17, .09], [1.18, .17], [1.11, .27], [1.06, .34], [1.01, .37]]
    .map(([out, along]) => new T.Vector2(out * radius, along * length))
  const roll = new T.LatheGeometry(profile, low ? 10 : 32)
  // Hair never lies quite round. Both sides of the seam move alike.
  const at = roll.getAttribute('position') as T.BufferAttribute, phase = r() * 6.28
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), a = Math.atan2(x, z)
    const lump = 1 + .03 * Math.sin(3 * a + phase + y * 190) + .015 * Math.sin(7 * a - phase)
    at.setXYZ(i, x * lump, y + length * .016 * Math.sin(5 * a + phase) * (Math.abs(y) / (length * .37)), z * lump)
  }
  roll.computeVertexNormals()
  const parts: T.BufferGeometry[] = [roll.rotateZ(Math.PI / 2)]
  if (drop) parts.push(root(1, length, radius, drop, phase), root(-1, length, radius, drop, phase + 2))
  // Stray hairs that slipped the comb, lifting a little off the roll.
  if (!low) for (let i = 0; i < 6; i++) {
    const a = r() * 6.28, along = (r() - .5) * length * .55
    const points = [0, 1, 2, 3].map(k => {
      const turn = a + k * .45, out = radius * (k === 0 ? 1.12 : 1.21 + r() * .09)
      return new T.Vector3(along + k * length * .035 * (i % 2 ? 1 : -1), out * Math.cos(turn), out * Math.sin(turn))
    })
    const hair = new T.TubeGeometry(new T.CatmullRomCurve3(points), 8, .00016, 3)
    // One plain strand's colour, clear of the ragged sides of the sheet.
    const uv = hair.getAttribute('uv') as T.BufferAttribute
    for (let k = 0; k < uv.count; k++) uv.setY(k, .5)
    parts.push(hair)
  }
  g.add(new T.Mesh(joined(parts), woundHair()))
  // The plastic setting pin, laid across the hair at one end, with a small flat head to draw it out by.
  const pin = joined([
    new T.CylinderGeometry(.0011, .0006, radius * 1.3, 6),
    new T.CylinderGeometry(.0024, .0024, .0012, 10).translate(0, radius * .65, 0),
  ]).rotateX(Math.PI / 2).rotateY((r() - .5) * .5).translate(length * .33, radius * 1.11, 0)
  g.add(new T.Mesh(pin, pinPlastic))
  return g
}
