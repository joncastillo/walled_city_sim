import { ventedShell } from './vents'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

const enamels = new Map<string, T.MeshStandardMaterial>()

// Trace the same broken trail in colour and roughness, tapering away from a chip.
function runs(c: CanvasRenderingContext2D, x: number, y: number, size: number, rough: boolean) {
  const length = size * 8
  const wash = c.createLinearGradient(x, y, x, y + length)
  const pigment = rough ? '235,235,235' : '103,46,14'
  wash.addColorStop(0, `rgba(${pigment},.52)`)
  wash.addColorStop(.4, `rgba(${pigment},.22)`)
  wash.addColorStop(1, `rgba(${pigment},0)`)
  c.fillStyle = wash
  c.beginPath()
  c.moveTo(x - size * .48, y)
  c.quadraticCurveTo(x, y + length * .25, x - 1, y + length)
  c.lineTo(x + 1, y + length)
  c.quadraticCurveTo(x + size * .5, y + length * .3, x + size * .33, y)
  c.fill()
}

// Stove enamel over pressed steel: chips at the rim, rust bleeding down, dust settled low.
export function enamel(tint: string, streaked = false) {
  const key = streaked ? tint + '-streaked' : tint
  let made = enamels.get(key)
  if (made) return made
  const chips = new Path2D()
  const stains: [number, number, number][] = []
  const map = canvasMap(512, 512, c => {
    const r = random(83)
    c.fillStyle = tint
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 5200; i++) {
      c.fillStyle = i % 2 ? 'rgba(255,248,224,.06)' : 'rgba(30,26,16,.09)'
      c.fillRect(r() * 512, r() * 512, 2, 2)
    }
    const low = c.createLinearGradient(0, 300, 0, 512)
    low.addColorStop(0, 'rgba(48,36,20,0)')
    low.addColorStop(1, 'rgba(48,36,20,.5)')
    c.fillStyle = low
    c.fillRect(0, 300, 512, 212)
    // Chips cluster on the edges and corners, where the fan gets knocked.
    for (let i = 0; i < 150; i++) {
      const along = r() * 512, inset = r() ** 3 * 34, side = i % 4
      const x = side < 2 ? along : side === 2 ? inset : 512 - inset
      const y = side > 1 ? along : side === 0 ? inset : 512 - inset
      const size = 1.5 + r() ** 3 * 9
      // Thin flakes follow the rolled edge. Use the same broken outline for dull exposed metal.
      const chip = new Path2D()
      const across = size * (.2 + .38 * r())
      for (let j = 0; j < 14; j++) {
        const angle = j * Math.PI / 7, reach = .4 + r() * .6
        const u = size * reach * Math.cos(angle), v = across * reach * Math.sin(angle)
        chip.lineTo(x + (side < 2 ? u : v), y + (side < 2 ? v : u))
      }
      chip.closePath()
      chips.addPath(chip)
      c.lineJoin = 'round'
      c.strokeStyle = 'rgba(112,62,30,.32)'
      c.lineWidth = size * .55
      c.stroke(chip)
      c.strokeStyle = 'rgba(216,206,172,.65)'
      c.lineWidth = 1.1
      c.stroke(chip)
      c.fillStyle = i % 3 ? '#593923' : '#837e70'
      c.fill(chip)
      if (streaked && y < 480 && size > 4 && i % 3 === 0) {
        stains.push([x, y, size])
        runs(c, x, y, size, false)
      } else if (!streaked && i % 9 === 0) {
        c.fillStyle = 'rgba(122,66,28,.22)'
        c.fillRect(x - 1, y, 2 + size * .3, 20 + r() * 60)
      }
    }
    // Hands leave a brown film round both knobs and where the case is gripped to be carried.
    for (const [x, y, wide] of [[51, 455, 46], [461, 455, 46], [256, 256, 70]]) {
      const touch = c.createRadialGradient(x, y, 0, x, y, wide)
      touch.addColorStop(0, 'rgba(52,34,16,.34)')
      touch.addColorStop(1, 'rgba(52,34,16,0)')
      c.fillStyle = touch
      c.fillRect(x - wide, y - wide, wide * 2, wide * 2)
    }
  })
  // Sound enamel keeps a soft shine; chips, settled dust and the greasy patches by the knobs each break it.
  const shine = canvasMap(256, 256, c => {
    const r = random(83), grey = (v: number, a = 1) => `rgba(${v},${v},${v},${a})`
    c.fillStyle = grey(108)
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 1800; i++) {
      c.fillStyle = grey(r() < .5 ? 78 : 160, .35)
      c.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2)
    }
    const low = c.createLinearGradient(0, 150, 0, 256)
    low.addColorStop(0, grey(210, 0))
    low.addColorStop(1, grey(210, .9))
    c.fillStyle = low
    c.fillRect(0, 150, 256, 106)
    for (const x of [26, 230]) {
      c.fillStyle = grey(62, .7)
      c.beginPath(); c.ellipse(x, 224, 21, 17, 0, 0, 7); c.fill()
    }
    c.scale(.5, .5)
    c.fillStyle = grey(226)
    c.fill(chips)
    if (streaked) {
      for (const [x, y, size] of stains) runs(c, x, y, size, true)
    }
  })
  shine.colorSpace = T.NoColorSpace
  made = new T.MeshStandardMaterial({ map, roughnessMap: shine, bumpMap: map, bumpScale: .00035, metalness: .2 })
  enamels.set(key, made)
  return made
}

// The wide rails overhang the case. Keep the rubber pads nearer the middle
// so both ends bear on the flat top of the fan below, even when turned.
const rail = new RoundedBoxGeometry(.036, .006, .19, 1, .0025)
const pad = new RoundedBoxGeometry(.031, .0034, .041, 1, .0012)
let rubber: T.MeshStandardMaterial | undefined

function rubberFoot(g: T.Group, x: number) {
  rubber ??= new T.MeshStandardMaterial({ roughness: .82, map: canvasMap(128, 64, c => {
    const r = random(312)
    c.fillStyle = '#292822'
    c.fillRect(0, 0, 128, 64)
    for (let i = 0; i < 560; i++) {
      c.fillStyle = i % 3 ? 'rgba(9,8,6,.3)' : 'rgba(176,153,116,.25)'
      c.fillRect(r() * 128, r() * 64, 1 + r() * 2, 1)
    }
  }) })
  const bar = new T.Mesh(rail, rubber)
  bar.position.set(x, .0068, 0)
  g.add(bar)
  for (const z of [-.023, .023]) {
    const sole = new T.Mesh(pad, rubber)
    sole.position.set(x, .00195, z)
    g.add(sole)
  }
}

// A square pressing with rounded corners and a round mouth, standing on y = 0 and centred on z = 0.
export function casing(g: T.Group, size: number, mouth: number, finish: T.Material) {
  const half = size / 2, r = size * .075, foot = .01
  const s = new T.Shape()
  s.moveTo(-half + r, foot)
  s.lineTo(half - r, foot)
  s.quadraticCurveTo(half, foot, half, foot + r)
  s.lineTo(half, size - r)
  s.quadraticCurveTo(half, size, half - r, size)
  s.lineTo(-half + r, size)
  s.quadraticCurveTo(-half, size, -half, size - r)
  s.lineTo(-half, foot + r)
  s.quadraticCurveTo(-half, foot, -half + r, foot)
  const hole = new T.Path()
  hole.absarc(0, half, mouth, 0, Math.PI * 2, true)
  s.holes.push(hole)
  const bevel = .007
  const geo = new T.ExtrudeGeometry(s, { depth: .136 - bevel * 2, curveSegments: 24, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel })
  geo.translate(0, 0, -.068 + bevel)
  // Front and side faces take the picture once across the whole case.
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const side = Math.abs(n.getZ(i)) < .5, across = Math.abs(n.getY(i)) > Math.abs(n.getX(i))
    uv.setXY(i, (side && !across ? p.getZ(i) : p.getX(i)) / size + .5, (side && across ? p.getZ(i) + half : p.getY(i)) / size)
  }
  ventedShell(g, geo, size, mouth, finish)
  for (const x of [-half + r + .012, half - r - .012]) rubberFoot(g, x)
  // A grip pressed into the top, flush so another fan can stand on it.
  box(g, [0, size - .0012, 0], [size * .3, .003, .042], '#191814')
  // Screws in the top corners; the dials cover the lower pair's holes.
  for (const x of [-half + r, half - r]) rod(g, [x, size - r * .55, .067], [x, size - r * .55, .0705], .0065, '#8f8c80', 10)
}
