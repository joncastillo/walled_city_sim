import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { weather } from '../road-grime'
import { floor, tone, type Kit } from './parts'

function drumPaint(seed: number) {
  const map = canvasMap(512, 256, c => {
    const r = random(seed)
    c.fillStyle = seed % 2 ? '#41453f' : '#4a433b'; c.fillRect(0, 0, 512, 256)
    // Scale and soot climbing from the fire mouth, rust at both chimes.
    for (let i = 0; i < 90; i++) {
      const x = r() * 512, y = r() < .5 ? r() * 40 : 190 + r() * 66, s = 8 + r() * 34, g = c.createRadialGradient(x, y, 0, x, y, s)
      g.addColorStop(0, i % 3 ? 'rgba(128,66,28,.6)' : 'rgba(150,120,90,.3)'); g.addColorStop(1, 'rgba(128,66,28,0)')
      c.fillStyle = g; c.fillRect(x - s, y - s, s * 2, s * 2)
    }
    const soot = c.createRadialGradient(256, 235, 10, 256, 215, 120)
    soot.addColorStop(0, 'rgba(8,7,6,.92)'); soot.addColorStop(1, 'rgba(8,7,6,0)')
    c.fillStyle = soot; c.fillRect(0, 0, 512, 256)
    weather(c, 512, 256, seed, .35)
    for (let i = 0; i < 12000; i++) {
      c.fillStyle = r() < .6 ? 'rgba(15,11,8,.16)' : 'rgba(225,199,170,.09)'
      c.fillRect(r() * 512, r() * 256, 1, 1)
    }
    // Flaked paint follows the cut and the two pressed ribs.
    for (const row of [3, 83, 170, 252]) {
      for (let i = 0; i < 430; i++) {
        c.fillStyle = r() < .65 ? 'rgba(38,23,17,.46)' : 'rgba(201,144,94,.48)'
        c.fillRect(r() * 512, row + (r() - .5) * 7, .4 + r() * 3, .6 + r())
      }
    }
    for (let i = 0; i < 540; i++) {
      const side = r() < .5 ? -1 : 1
      const across = r() < .5
      const x = across ? 221 + r() * 70 : 256 + side * 32
      const y = across ? (side > 0 ? 179 : 236) : 179 + r() * 57
      c.fillStyle = r() < .7 ? 'rgba(119,60,31,.55)' : 'rgba(216,183,142,.38)'
      c.fillRect(x + r() * 6 - 3, y + r() * 5 - 3, 1, 1.4)
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .0014, roughness: .71, metalness: .28 })
}

const sides = 48
const sill = .054, lintel = .206
const angle = Math.PI / 8
const bore = .283, radius = .29

// Leave six panels out of the front of both skins. Keep the paint UVs
// proportional to height so the ribs do not stretch the rust streaks.
function shell(profile: number[][]) {
  const points = profile.map(([r, y]) => new T.Vector2(r, y))
  const mesh = new T.LatheGeometry(points, sides, -Math.PI)
  const uv = mesh.attributes.uv, indices: number[] = []
  for (let i = 0; i <= sides; i++) {
    points.forEach(({ y }, j) => {
      const a = i * points.length + j, b = a + points.length
      uv.setY(a, y / .68)
      // Close the back seam exactly, including for rays along the centre line.
      if (i === 0 || i === sides) mesh.attributes.position.setX(a, 0)
      if (i === sides || j === points.length - 1) return
      if (y === sill && i >= sides / 2 - 3 && i < sides / 2 + 3) return
      indices.push(a, b, a + 1, b, b + 1, a + 1)
    })
  }
  mesh.setIndex(indices)
  return mesh
}

function firebox(k: Kit, x: number, z: number) {
  const liner = shell([[bore, sill], [bore, lintel], [bore, .68]])
  const black = tone('#130e0c', .99, 3).clone()
  black.side = T.BackSide
  k.add(liner, black, x, floor, z)
  const edge = tone('#70503a', .78, 3)
  for (const sign of [-1, 1]) {
    const theta = sign * angle, mid = (radius + bore) / 2
    const jamb = new T.PlaneGeometry(radius - bore, lintel - sill)
    jamb.rotateY(theta - sign * Math.PI / 2)
    k.add(jamb, edge, x + mid * Math.sin(theta), floor + (sill + lintel) / 2, z + mid * Math.cos(theta))
  }
  for (const h of [sill, lintel]) {
    const radii = h === sill ? [radius, bore] : [bore, radius]
    const lip = new T.LatheGeometry(radii.map(r => new T.Vector2(r, h)), 6, -angle, 2 * angle)
    k.add(lip, edge, x, floor, z)
  }
  const bed = new T.CircleGeometry(bore, sides).rotateX(-Math.PI / 2)
  k.add(bed, tone('#26130e', 1, 4), x, floor + sill, z)
}

// Each lump has a broken, cooler ash crust above a hotter foot. Keep
// bounding circles clear, then seat the lowest facet just above the hearth or road.
function fuel(k: Kit, x: number, z: number, seed: number) {
  const r = random(seed * 9), positions: number[] = [], colors: number[] = []
  const stone = new T.IcosahedronGeometry(1, 0).attributes.position
  function lump(cx: number, base: number, cz: number, size: number, heat: number) {
    const turn = r() * 6.28, height = size * (.7 + r() * .7)
    const crust = new T.Color(base ? '#413531' : r() < .3 ? '#302924' : '#92887b')
    const core = new T.Color('#ff4c0a').multiplyScalar(heat)
    for (let i = 0; i < stone.count; i++) {
      const p = new T.Vector3().fromBufferAttribute(stone, i).applyAxisAngle(T.Object3D.DEFAULT_UP, turn)
      const t = (p.y / .8506508 + 1) / 2
      positions.push(cx + p.x * size, base + .0009 + t * height, cz + p.z * size)
      const color = crust.clone().multiplyScalar(.45 + .65 * r())
      color.add(core.clone().multiplyScalar((1 - t) ** 2 * (.2 + r() * 1.6)))
      colors.push(color.r, color.g, color.b)
    }
  }
  for (const burning of [true, false]) {
    const placed: { dx: number, dz: number, size: number }[] = []
    for (let i = 0; i < 160 && placed.length < 36; i++) {
      const dx = (r() - .5) * .26
      const dz = burning ? .09 + r() * .17 : .32 + r() * r() * .115
      const size = burning ? .011 + r() * .015 : .002 + r() ** 2 * .009
      if (burning && Math.hypot(dx, dz) + size > bore - .002) continue
      if (placed.some(p => Math.hypot(dx - p.dx, dz - p.dz) <= size + p.size)) continue
      placed.push({ dx, dz, size })
      lump(dx, burning ? sill : 0, dz, size, burning ? r() ** 2 * 2 : 0)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  k.add(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), x, floor, z)
}

// U22 records drum stoves. The cut, pressed hoops and fuel are provisional.
export function bakeryDrum(k: Kit, x: number, z: number, seed: number) {
  const body = shell([
    [.296, .001], [.302, .005], [.302, .014], [.29, .02], [radius, sill], [radius, lintel],
    [.29, .216], [.3, .225], [.301, .231], [.298, .237], [.29, .244],
    [.29, .446], [.3, .455], [.301, .461], [.298, .467], [.29, .474],
    [.29, .659], [.302, .666], [.302, .675], [.296, .68], [.283, .68],
  ])
  k.add(body, drumPaint(seed), x, floor, z)
  firebox(k, x, z)
  fuel(k, x, z, seed)
}
