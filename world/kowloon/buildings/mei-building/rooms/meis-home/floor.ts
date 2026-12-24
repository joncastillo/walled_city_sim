// The floor of Mei's home: the glazed mosaic tile, and a layer of dirt and wear laid out to the room's own plan.
import * as T from 'three'
import { random } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { fbm, hash, mix, smooth, type Texel } from './surfaces'

// One tile picture covers this many metres each way, so its blotches do not come round every metre.
export const floorSpan = 2

// Small glazed mosaic, about 4 cm square, mostly off-white with scattered blue-grey pieces, set in dirty grout.
export function floorTexel(u: number, v: number): Texel {
  const count = 48, x = u * count, y = v * count, i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j
  const seam = Math.min(fx, 1 - fx, fy, 1 - fy)
  const ragged = fbm(u, v, 192, 192, 5, 2) - .5
  const tile = smooth(.045, .095, seam + ragged * .06)
  const dot = i % 3 === 0 && j % 3 === 0, pick = hash(i, j, 13)
  let face = dot ? [128, 82, 68] : pick > .95 ? [98, 114, 124] : mix([150, 148, 138], [176, 171, 158], hash(i, j, 17))
  face = face.map(c => c * (.9 + hash(i, j, 19) * .17))
  const grime = fbm(u, v, 9, 9, 29, 5), speck = fbm(u, v, 220, 220, 37, 2)
  // Grout is darkest where the mop never reaches.
  let color = mix(mix([96, 86, 72], [62, 54, 44], smooth(.35, .7, grime)), face, tile)
  color = mix(color, [96, 82, 60], smooth(.46, .74, grime) * .48)
  color = mix(color, [56, 46, 34], smooth(.68, .8, speck) * .5)
  // Glaze knocked off corners, a few cracked tiles and the odd one gone down to the screed.
  const corner = Math.hypot(Math.min(fx, 1 - fx), Math.min(fy, 1 - fy))
  const nick = hash(i, j, 41) > .9 ? (1 - smooth(.18, .34, corner + ragged * .5)) * tile : 0
  color = mix(color, [112, 100, 82], nick)
  const split = hash(i, j, 45) > .975 ? (1 - smooth(.012, .034, Math.abs(fy - .25 - fx * .5 + ragged * .12))) * tile : 0
  color = mix(color, [54, 46, 36], split * .85)
  const gone = hash(i, j, 43) > .995 ? tile : 0
  color = mix(color, mix([104, 94, 80], [134, 124, 106], speck), gone)
  // Hand-laid: each tile is bedded a little out of level, which breaks up its shine.
  const tilt = (hash(i, j, 47) - .5) * (fx - .5) + (hash(i, j, 49) - .5) * (fy - .5)
  const height = tile * (.78 + tilt * .22 + hash(i, j, 51) * .06) - nick * .25 - split * .3 - gone * .55
  const worn = smooth(.4, .7, grime)
  return { color, height, rough: tile ? .24 + worn * .38 + (1 - tile) * .5 + (nick + gone) * .5 : .93 }
}

type Point = [x: number, z: number]
export type FloorWear = {
  // The floor's outline, in order round the room, and the height of the tiles.
  outline: Point[], y: number, seed: number,
  // Where feet keep the tiles cleaner: lines from door to door.
  paths?: Point[][],
}

// Dirt multiplied over the tiles: grime packed against the walls, drips, rings, chair scrapes and long cracks.
export function floorWear(parent: T.Object3D, { outline, y, seed, paths = [] }: FloorWear) {
  const xs = outline.map(p => p[0]), zs = outline.map(p => p[1])
  const west = Math.min(...xs), north = Math.min(...zs), wide = Math.max(...xs) - west, deep = Math.max(...zs) - north
  const scale = Math.min(320, 1024 / Math.max(wide, deep))
  const map = canvasMap(Math.round(wide * scale), Math.round(deep * scale), c => {
    const r = random(seed)
    // Drawn in metres from the outline's north-west corner.
    c.scale(scale, scale)
    c.translate(-west, -north)
    const trace = (points: Point[]) => {
      c.beginPath()
      points.forEach(([x, z], i) => i ? c.lineTo(x, z) : c.moveTo(x, z))
    }
    const blot = (x: number, z: number, size: number, tone: string, alpha: number) => {
      const fade = c.createRadialGradient(x, z, 0, x, z, size)
      fade.addColorStop(0, `rgba(${tone},${alpha})`)
      fade.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = fade
      c.fillRect(x - size, z - size, size * 2, size * 2)
    }
    trace(outline)
    c.closePath()
    c.clip()
    for (let i = 0; i < wide * deep * 14; i++) blot(west + r() * wide, north + r() * deep, .08 + r() * .26, '74,56,34', .1 + r() * .2)
    // The walked way, wiped back through that film.
    c.globalCompositeOperation = 'destination-out'
    c.lineCap = c.lineJoin = 'round'
    for (const path of paths) for (const [thick, alpha] of [[.6, .25], [.42, .3], [.24, .35]]) {
      trace(path)
      c.lineWidth = thick
      c.strokeStyle = `rgba(0,0,0,${alpha})`
      c.stroke()
    }
    c.globalCompositeOperation = 'source-over'
    // Black grime where wall meets floor, ragged, with crumbs and grit swept into it.
    outline.forEach((a, i) => {
      const b = outline[(i + 1) % outline.length], long = Math.hypot(b[0] - a[0], b[1] - a[1])
      for (const [thick, alpha] of [[.3, .16], [.15, .24], [.055, .42]]) {
        trace([a, b])
        c.lineWidth = thick
        c.strokeStyle = `rgba(34,24,12,${alpha})`
        c.stroke()
      }
      for (let k = 0; k < long * 90; k++) {
        const t = r(), x = a[0] + (b[0] - a[0]) * t + (r() - .5) * .16 * r(), z = a[1] + (b[1] - a[1]) * t + (r() - .5) * .16 * r()
        if (k % 9 === 0) blot(x, z, .025 + r() * .08, '30,22,10', .25 + r() * .3)
        c.fillStyle = r() < .8 ? 'rgba(24,18,10,.7)' : 'rgba(120,84,40,.65)'
        c.fillRect(x, z, .003 + r() * .008, .003 + r() * .006)
      }
    })
    // Drips of soy and oil, and the rust rings left by tins and pails.
    for (let i = 0; i < wide * deep * 9; i++) {
      const x = west + r() * wide, z = north + r() * deep
      for (let k = r() * 8; k > 0; k--) {
        c.fillStyle = `rgba(52,30,12,${.2 + r() * .35})`
        c.beginPath()
        c.ellipse(x + (r() - .5) * .14, z + (r() - .5) * .14, .002 + r() ** 3 * .016, .002 + r() ** 3 * .012, r() * 3, 0, 7)
        c.fill()
      }
    }
    for (let i = 0; i < 4; i++) {
      const x = west + r() * wide, z = north + r() * deep, size = .05 + r() * .09, from = r() * 7
      blot(x, z, size, '110,66,26', .16)
      c.strokeStyle = 'rgba(104,56,20,.28)'
      c.lineWidth = .006 + r() * .006
      c.beginPath()
      c.arc(x, z, size * .8, from, from + 1.2 + r() * 2.6)
      c.stroke()
    }
    // Short scrapes from stool and chair feet.
    c.lineWidth = .0035
    for (let i = 0; i < 46; i++) {
      const x = west + r() * wide, z = north + r() * deep, turn = r() * 7
      c.strokeStyle = `rgba(30,22,14,${.2 + r() * .35})`
      c.beginPath()
      c.arc(x, z, .03 + r() * .2, turn, turn + .25 + r() * .7)
      c.stroke()
    }
    // Cracks that run across several tiles where the slab has moved.
    for (let i = 0; i < 3; i++) {
      let x = west + r() * wide, z = north + r() * deep, a = r() * 7
      c.strokeStyle = 'rgba(28,20,12,.6)'
      for (let k = 0; k < 16; k++) {
        c.lineWidth = .0045 * (1 - k / 20)
        c.beginPath()
        c.moveTo(x, z)
        a += (r() - .5) * .9
        x += Math.cos(a) * .045
        z += Math.sin(a) * .045
        c.lineTo(x, z)
        c.stroke()
      }
    }
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  map.anisotropy = 8
  const shape = new T.ShapeGeometry(new T.Shape(outline.map(([x, z]) => new T.Vector2(x, z))))
  const at = shape.attributes.position, uv = shape.attributes.uv
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), z = at.getY(i)
    uv.setXY(i, (x - west) / wide, 1 - (z - north) / deep)
    at.setXYZ(i, x, y + .0012, z)
  }
  // The shape is wound in x-z, which may face it down.
  const skin = new T.Mesh(shape, new T.MeshBasicMaterial({ map, transparent: true, premultipliedAlpha: true,
    blending: T.MultiplyBlending, depthWrite: false, toneMapped: false, fog: false, side: T.DoubleSide }))
  skin.userData.excludeFromBake = true
  parent.add(skin)
}
