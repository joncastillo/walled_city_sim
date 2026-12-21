// Mei's toilet, the corner behind her stair and her attic: wall, floor and ceiling finishes and the fittings,
// after the doorway and walls in the family-room photograph (study-6). Only her rooms use it.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod, paint, random, type XYZ } from '../../../engine/objects'
import { about } from '../../../engine/tag'
import { canvasMap } from '../../../materials/canvas-map'
import { reclaimed } from '../../../materials/reclaimed'
import { wallFinish } from '../../../materials/wall-finish'
import { floorY, inner, stair, toilets, toiletDoor } from './plan'
import { doorHead } from './rooms/module'
import { ladder } from './layout'

// Mei's home is the western toilet and the corner on 4 / F, and the loft over that corner.
export const meiFloor = 4
export const meiToilet = 0

type Ctx = CanvasRenderingContext2D
type Hole = [from: number, to: number, low: number, high: number]

// A ragged patch: a knot of small overlapping dots.
function patch(c: Ctx, r: () => number, x: number, y: number, size: number, color: string) {
  c.fillStyle = color
  c.beginPath()
  for (let i = 0; i < 14; i++) {
    const a = r() * Math.PI * 2, d = r() * size
    const px = x + Math.cos(a) * d * 1.5, py = y + Math.sin(a) * d * .7, s = size * (.18 + r() * .42)
    c.moveTo(px + s, py)
    c.arc(px, py, s, 0, Math.PI * 2)
  }
  c.fill()
}
function speckle(c: Ctx, w: number, h: number, r: () => number, n: number, dark = .07, light = .05) {
  for (let i = 0; i < n; i++) {
    c.fillStyle = r() < .6 ? `rgba(40,26,18,${r() * dark})` : `rgba(255,244,228,${r() * light})`
    c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3)
  }
}

// Pink paint over an older green, a grey-green band under the ceiling. The sheet is 2.6 m square, floor at its foot.
function pinkPaint() {
  return canvasMap(1024, 1024, c => {
    const r = random(606), m = 1024 / 2.6, at = (h: number) => 1024 - h * m
    c.fillStyle = '#c4857f'
    c.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 500; i++) patch(c, r, r() * 1024, r() * 1024, 8 + r() * 40, r() < .5 ? 'rgba(214,160,150,.09)' : 'rgba(150,88,82,.07)')
    // Flaked places low down in a few ragged clumps, where the green shows, each with a pale lip.
    for (let i = 0; i < 13; i++) {
      const cx = r() * 1024, ch = .12 + r() * r() * 1.05, show = r() < .75 ? '#86987a' : '#9d8d79'
      for (let k = 0; k < 9; k++) {
        const x = cx + (r() - .5) * 130, h = Math.max(.03, ch + (r() - .5) * .22), size = 3 + r() * r() * 26
        patch(c, r, x, at(h) - 2, size * 1.06, 'rgba(222,186,172,.4)')
        patch(c, r, x, at(h), size, show)
      }
    }
    // Rubbed and dirty where people and furniture touch it.
    for (let i = 0; i < 260; i++) patch(c, r, r() * 1024, at(r() * r() * .34), 6 + r() * 26, 'rgba(62,44,34,.13)')
    for (let i = 0; i < 70; i++) patch(c, r, r() * 1024, at(.95 + r() * .45), 8 + r() * 22, 'rgba(90,58,44,.07)')
    // The band over the picture rail, smoked darker near the ceiling.
    c.fillStyle = '#8d9283'
    c.beginPath()
    c.moveTo(0, 0)
    for (let x = 0; x <= 1024; x += 16) c.lineTo(x, at(2.2 + Math.sin(x / 90) * .006 + r() * .008))
    c.lineTo(1024, 0)
    c.fill()
    for (let i = 0; i < 160; i++) patch(c, r, r() * 1024, r() * at(2.22), 8 + r() * 30, 'rgba(70,56,36,.09)')
    // Damp running down from the ceiling, and hair cracks.
    for (let i = 0; i < 34; i++) {
      const x = r() * 1024, len = 60 + r() * 420, g = c.createLinearGradient(0, 0, 0, len)
      g.addColorStop(0, 'rgba(74,52,30,.22)')
      g.addColorStop(1, 'rgba(74,52,30,0)')
      c.fillStyle = g
      c.fillRect(x, 0, 2 + r() * 9, len)
    }
    c.strokeStyle = 'rgba(52,34,28,.4)'
    for (let i = 0; i < 14; i++) {
      let x = r() * 1024, y = r() * 900
      c.lineWidth = .7 + r()
      c.beginPath()
      c.moveTo(x, y)
      for (let k = 0; k < 14; k++) c.lineTo(x += (r() - .5) * 24, y += r() * 16)
      c.stroke()
    }
    speckle(c, 1024, 1024, r, 26000, .12, .08)
  })
}
function ceilingPaint() {
  return canvasMap(512, 512, c => {
    const r = random(812)
    c.fillStyle = '#80897f'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 140; i++) patch(c, r, r() * 512, r() * 512, 6 + r() * 30, r() < .6 ? 'rgba(62,58,44,.1)' : 'rgba(186,196,180,.12)')
    for (let i = 0; i < 26; i++) patch(c, r, r() * 512, r() * 512, 3 + r() * 16, r() < .5 ? '#a3a797' : '#6a6c60')
    speckle(c, 512, 512, r, 9000, .14, .1)
  })
}
// Small grey floor mosaic with a rust tile on a slant lattice, 48 cm square.
function mosaic() {
  return canvasMap(512, 512, c => {
    const r = random(44), s = 512 / 12
    c.fillStyle = '#5f5a51'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) {
      const rust = (i + j) % 4 === 0 && (i - j + 12) % 4 === 0, v = r() * 18
      c.fillStyle = rust ? `rgb(${146 + v},${100 + v},${78 + v})` : `rgb(${132 + v},${131 + v},${120 + v})`
      c.fillRect(i * s + 2, j * s + 2, s - 4, s - 4)
    }
    for (let i = 0; i < 90; i++) patch(c, r, r() * 512, r() * 512, 6 + r() * 30, 'rgba(50,36,24,.1)')
    speckle(c, 512, 512, r, 6000, .2, .1)
  })
}
// The blue and white checked quilt cover with its woven flowers, 40 cm square.
function checked() {
  return canvasMap(256, 256, c => {
    const r = random(19)
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const kind = i + j
      c.fillStyle = ['#e0d8c4', '#7f8fb4', '#2f4a8c'][kind]
      c.fillRect(i * 128, j * 128, 128, 128)
      if (kind === 2) continue
      c.save()
      c.translate(i * 128 + 64, j * 128 + 64)
      c.fillStyle = kind ? '#d9d4c6' : '#66759c'
      for (let k = 0; k < 8; k++) {
        c.rotate(Math.PI / 4)
        c.beginPath()
        c.ellipse(0, k % 2 ? 30 : 40, k % 2 ? 6 : 9, k % 2 ? 14 : 20, 0, 0, Math.PI * 2)
        c.fill()
      }
      c.restore()
    }
    for (let i = 0; i < 256; i += 3) { c.fillStyle = 'rgba(30,30,40,.07)'; c.fillRect(i, 0, 1, 256); c.fillRect(0, i, 256, 1) }
    speckle(c, 256, 256, r, 2500, .14, .08)
  })
}
// The orange blanket with its pale flowers.
function flowered() {
  return canvasMap(256, 256, c => {
    const r = random(52)
    c.fillStyle = '#b65a31'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 22; i++) {
      const x = (i % 5) * 54 + r() * 20, y = Math.floor(i / 5) * 56 + r() * 20
      c.fillStyle = '#d8a577'
      for (let k = 0; k < 6; k++) {
        c.beginPath()
        c.ellipse(x + Math.cos(k * 1.05) * 11, y + Math.sin(k * 1.05) * 11, 9, 4.5, k * 1.05, 0, Math.PI * 2)
        c.fill()
      }
      patch(c, r, x + 24, y + 20, 7, 'rgba(226,178,128,.6)')
    }
    speckle(c, 256, 256, r, 5000, .18, .14)
  })
}
// A split-bamboo sleeping mat: narrow slats bound with cotton.
function matting() {
  return canvasMap(256, 256, c => {
    const r = random(8)
    for (let x = 0; x < 256; x += 6) {
      const v = r() * 30
      c.fillStyle = `rgb(${158 + v},${130 + v},${82 + v * .7})`
      c.fillRect(x, 0, 5, 256)
      c.fillStyle = '#5d4a2c'
      c.fillRect(x + 5, 0, 1, 256)
    }
    for (let y = 18; y < 256; y += 58) { c.fillStyle = 'rgba(222,208,170,.75)'; c.fillRect(0, y, 256, 3) }
    speckle(c, 256, 256, r, 3000, .25, .12)
  })
}
function striped() {
  return canvasMap(128, 128, c => {
    c.fillStyle = '#c9a866'
    c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 128; i += 22) { c.fillStyle = 'rgba(112,44,36,.8)'; c.fillRect(i, 0, 7, 128); c.fillStyle = 'rgba(112,44,36,.45)'; c.fillRect(0, i, 128, 6) }
    speckle(c, 128, 128, random(3), 900, .2, .1)
  })
}

// A flat sheet on a wall, floor or ceiling, its picture laid out in metres with v counted from 'ground'.
function sheet(g: T.Object3D, face: 'n' | 's' | 'w' | 'e' | 'floor' | 'ceiling', at: number, u0: number, u1: number, v0: number, v1: number, finish: T.Material, size: number, ground: number) {
  if (u1 - u0 < .001 || v1 - v0 < .001) return
  const geo = new T.PlaneGeometry(u1 - u0, v1 - v0)
  const flat = face === 'floor' || face === 'ceiling'
  if (face === 'floor') geo.rotateX(-Math.PI / 2)
  else if (face === 'ceiling') geo.rotateX(Math.PI / 2)
  else geo.rotateY({ n: 0, s: Math.PI, w: Math.PI / 2, e: -Math.PI / 2 }[face])
  const u = (u0 + u1) / 2, v = (v0 + v1) / 2
  geo.translate(...(flat ? [u, at, v] : face === 'n' || face === 's' ? [u, v, at] : [at, v, u]) as XYZ)
  const p = geo.attributes.position, uv = geo.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const along = flat || face === 'n' || face === 's' ? p.getX(i) : p.getZ(i)
    uv.setXY(i, along / size, ((flat ? p.getZ(i) : p.getY(i)) - ground) / size)
  }
  g.add(new T.Mesh(geo, finish))
}
// A wall sheet with rectangular openings left out, listed along the wall in order.
function wall(g: T.Object3D, face: 'n' | 's' | 'w' | 'e', at: number, u0: number, u1: number, v0: number, v1: number, finish: T.Material, ground: number, holes: Hole[] = []) {
  let u = u0
  for (const [from, to, low, high] of holes) {
    sheet(g, face, at, u, from, v0, v1, finish, 2.6, ground)
    sheet(g, face, at, from, to, v0, Math.min(low, v1), finish, 2.6, ground)
    sheet(g, face, at, from, to, Math.max(high, v0), v1, finish, 2.6, ground)
    u = to
  }
  sheet(g, face, at, u, u1, v0, v1, finish, 2.6, ground)
}
function soft(g: T.Object3D, at: XYZ, size: XYZ, finish: T.Material, seed: number, fold = .012, tile = .4) {
  const geo = new RoundedBoxGeometry(size[0], size[1], size[2], fold ? 5 : 2, Math.min(...size) * .46)
  const p = geo.attributes.position, uv = geo.attributes.uv, n = geo.attributes.normal
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    // The same push for coincident corners, so the skin stays closed.
    const k = Math.sin(x * 23 + seed) * Math.sin(z * 17 + seed * 2) + .5 * Math.sin((x + z) * 47 + y * 31)
    p.setXYZ(i, x + k * fold * .4, y + k * fold, z + k * fold * .4)
    const side = Math.abs(n.getX(i)) > .7, end = Math.abs(n.getZ(i)) > .7
    uv.setXY(i, (side ? z : x) / tile, (side || end ? y : z) / tile)
  }
  geo.computeVertexNormals()
  geo.translate(...at)
  g.add(new T.Mesh(geo, finish))
}
// A cloth thrown over something: flat across the middle, hanging past its sides, rumpled.
function drape(g: T.Object3D, at: XYZ, wide: number, long: number, over: number, drop: number, finish: T.Material, seed: number) {
  const geo = new T.PlaneGeometry(wide + over * 2, long, 30, 36).rotateX(-Math.PI / 2)
  const p = geo.attributes.position, uv = geo.attributes.uv
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i)
    const z = p.getZ(i), past = Math.max(0, Math.abs(x) - wide / 2), fall = Math.min(1, past / Math.max(over, .001))
    uv.setXY(i, x / .4, z / .4)
    const rumple = Math.sin(x * 19 + z * 7 + seed) * .012 + Math.sin(z * 31 - x * 11) * .008
    x = Math.sign(x) * (Math.min(Math.abs(x), wide / 2) + past * .18)
    p.setXYZ(i, x, -Math.min(drop, past * 1.1) * (.8 + fall * .2) + Math.abs(rumple) * (1 - fall * .4), z + fall * Math.sin(z * 24 + seed) * .012)
  }
  geo.computeVertexNormals()
  geo.translate(...at)
  g.add(new T.Mesh(geo, finish))
}
// A squared timber from a to b.
function beam(g: T.Object3D, a: XYZ, b: XYZ, wide: number, thick: number, finish: T.Material) {
  const from = new T.Vector3(...a), to = new T.Vector3(...b)
  const m = new T.Mesh(new RoundedBoxGeometry(wide, from.distanceTo(to), thick, 2, .008), finish)
  m.position.copy(from).lerp(to, .5)
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.sub(from).normalize())
  g.add(m)
}
function turned(g: T.Object3D, x: number, y: number, z: number, profile: [number, number][], finish: T.Material) {
  const m = new T.Mesh(new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), 24), finish)
  m.position.set(x, y, z)
  g.add(m)
  return m
}

// Brown gloss paint on the wash room door, rubbed pale round the knob and chipped at the foot.
function doorPaint() {
  return canvasMap(256, 512, c => {
    const r = random(27)
    c.fillStyle = '#62402a'
    c.fillRect(0, 0, 256, 512)
    for (let x = 0; x < 256; x += 3) { c.fillStyle = r() < .5 ? 'rgba(30,16,8,.16)' : 'rgba(180,130,90,.1)'; c.fillRect(x, 0, 1 + r() * 2, 512) }
    for (let i = 0; i < 60; i++) patch(c, r, r() * 256, 512 - r() * r() * 110, 2 + r() * 9, r() < .7 ? '#8d7359' : '#2e2118')
    for (let i = 0; i < 24; i++) patch(c, r, 190 + r() * 60, 220 + r() * 90, 4 + r() * 14, 'rgba(172,134,100,.18)')
    speckle(c, 256, 512, r, 4000, .2, .1)
  })
}

function materials() {
  const solid = (color: string, roughness: number, more: T.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial({ color, roughness, ...more })
  const cloth = (map: T.Texture) => new T.MeshStandardMaterial({ map, roughness: .96, side: T.DoubleSide })
  return {
    pink: new T.MeshStandardMaterial({ map: pinkPaint(), roughness: .84 }),
    ceiling: new T.MeshStandardMaterial({ map: ceilingPaint(), roughness: .93 }),
    floor: new T.MeshStandardMaterial({ map: mosaic(), roughness: .46 }),
    tile: wallFinish('ceramic', 5, '#d9d6c8', .42),
    door: new T.MeshStandardMaterial({ map: doorPaint(), roughness: .6 }),
    porcelain: solid('#d6d3c4', .22),
    green: solid('#2f5a44', .62),
    frame: solid('#43281a', .66),
    glass: solid('#27332f', .12, { transparent: true, opacity: .42 }),
    red: solid('#a8281c', .38, { side: T.DoubleSide }),
    black: solid('#171513', .34, { side: T.DoubleSide }),
    brass: solid('#8d713d', .42, { metalness: .8 }),
    iron: solid('#4c443a', .62, { metalness: .6 }),
    rag: solid('#3d4650', 1, { side: T.DoubleSide }),
    checked: cloth(checked()), flowered: cloth(flowered()), matting: cloth(matting()), striped: cloth(striped()),
  }
}
let made: ReturnType<typeof materials> | undefined
const finishes = () => made ??= materials()

// The corner room's plan, shared by the corner and the loft over it.
const room = { west: inner.west, east: stair.west - .12, north: inner.north, south: stair.south }
const pane = { from: room.west + .9, to: room.west + 1.9, sill: 1.2, head: 2.1 }

function greenWindow(g: T.Group, y: number) {
  const m = finishes(), { from, to, sill, head } = pane, z = room.north - .045
  const low = y + sill, high = y + head - .003, mid = (from + to) / 2
  const part = (a: number, b: number, c: number, d: number, depth: number, finish: T.Material, out = 0) =>
    box(g, [(a + b) / 2, (c + d) / 2, z + out], [b - a, d - c, depth], finish)
  for (const [a, b] of [[from + .003, from + .045], [to - .045, to - .003]]) part(a, b, low + .002, high, .07, m.green)
  part(mid - .025, mid + .025, low + .045, high - .045, .07, m.green)
  part(from + .045, to - .045, low + .002, low + .045, .07, m.green)
  part(from + .045, to - .045, high - .045, high, .07, m.green)
  for (const [a, b] of [[from + .045, mid - .025], [mid + .025, to - .045]]) {
    part(a, b, low + .53, low + .555, .035, m.green)
    part((a + b) / 2 - .01, (a + b) / 2 + .01, low + .045, high - .045, .03, m.green)
    part(a, b, low + .045, high - .045, .004, m.glass, -.012)
    part(b - .07, b - .055, low + .34, low + .4, .02, m.brass, .03)
  }
  // The deep sill, with a folded cloth left on it, and the architrave round the hole.
  part(from - .06, to + .06, low - .031, low + .004, .2, m.frame, .09)
  for (const [a, b] of [[from - .05, from], [to, to + .05]]) part(a, b, low + .004, high + .05, .025, m.frame, .062)
  part(from, to, high + .003, high + .05, .025, m.frame, .062)
  soft(g, [from + .26, low + .02, room.north + .045], [.34, .035, .12], m.striped, 4, .006)
}

// Walls, floor and ceiling of the corner and the loft. 'loft' has its ladder hole in the floor, the corner in the ceiling.
function cornerShell(g: T.Group, y: number, high: number, loft: boolean) {
  const m = finishes(), { west, east, north, south } = room, e = .004
  wall(g, 'n', north + e, west, east, y, high, m.pink, y, [[pane.from, pane.to, y + pane.sill, y + pane.head]])
  wall(g, 'w', west + e, north, south, y, high, m.pink, y)
  wall(g, 'e', east - e, north, south, y, high, m.pink, y)
  if (loft) wall(g, 's', south - e, west, east, y, high, m.pink, y)
  // The flat sheets go round the hole.
  const pierced = (face: 'floor' | 'ceiling', at: number, finish: T.Material, size: number) => {
    sheet(g, face, at, west, ladder.east, north, ladder.top, finish, size, 0)
    sheet(g, face, at, west, ladder.east, ladder.bottom, south, finish, size, 0)
    sheet(g, face, at, ladder.east, east, north, south, finish, size, 0)
  }
  if (loft) {
    // Old boards laid on the slab.
    for (let i = 0; i < 15; i++) {
      const a = west + i * (east - west) / 15, b = a + (east - west) / 15 - .006, mid = (a + b) / 2
      const lay = (c: number, d: number) => { if (d - c > .02) box(g, [mid, y + .006 - (i % 3) * .0012, (c + d) / 2], [b - a, .01, d - c - .004], reclaimed(i % 4)) }
      if (a < ladder.east) { lay(north, ladder.top); lay(ladder.bottom, south) } else { lay(north, north + .7 + (i % 4) * .28); lay(north + .7 + (i % 4) * .28, south) }
    }
    sheet(g, 'ceiling', high - e, west, east, north, south, m.ceiling, 2.4, 0)
    // The timber lip round the hole.
    box(g, [ladder.east + .02, y + .016, (ladder.top + ladder.bottom) / 2], [.05, .032, ladder.bottom - ladder.top + .08], reclaimed(1))
    for (const z of [ladder.top - .02, ladder.bottom + .02]) box(g, [(west + ladder.east - .006) / 2, y + .016, z], [ladder.east - .006 - west, .032, .05], reclaimed(1))
  } else {
    sheet(g, 'floor', y + e, west, east, north, south, m.floor, .48, 0)
    pierced('ceiling', high - e, m.ceiling, 2.4)
  }
  // The painted concrete beam along the window wall, and the skirting.
  box(g, [(west + east) / 2, high - .075, north + .075], [east - west, .15, .15], m.ceiling)
  for (const [x0, x1, z0, z1] of [[west, east, north, north + .012], [west, west + .012, north + .012, south], [east - .012, east, north + .012, south]])
    box(g, [(x0 + x1) / 2, y + .045, (z0 + z1) / 2], [x1 - x0, .07, z1 - z0], m.frame)
  // A surface wire from a porcelain switch, as on the walls in the photograph.
  rod(g, [east - .012, y + 1.35, south - .25], [east - .012, high - .02, south - .25], .004, m.black, 5)
  rod(g, [east - .012, high - .02, south - .25], [east - .012, high - .02, north + .16], .004, m.black, 5)
  box(g, [east - .018, y + 1.33, south - .25], [.025, .085, .065], m.porcelain)
  box(g, [east - .034, y + 1.33, south - .25], [.008, .03, .016], m.black)
}

// Two stringers and flat treads, hooked at the head. It climbs where the plain ladder did.
export function meiLadder(g: T.Group, low: number, h: number) {
  const m = finishes(), wood = reclaimed(1)
  for (const x of [ladder.west + .12, ladder.east - .12]) {
    beam(g, [x, low + .006, ladder.bottom], [x, low + h + .5, ladder.top - .26], .032, .085, wood)
    rod(g, [x, low + h + .02, ladder.top - .14], [x, low + h + .02, ladder.top - .02], .01, m.iron, 8)
    box(g, [x, low + .012, ladder.bottom], [.05, .022, .12], m.black)
  }
  for (let i = 1; i < 10; i++) {
    const z = ladder.bottom + (ladder.top - ladder.bottom) * i / 10, y = low + h * i / 10
    box(g, [(ladder.west + ladder.east) / 2, y, z], [ladder.east - ladder.west - .24, .03, .1], reclaimed(i % 2 ? 1 : 3))
    // Treads are worn pale where feet land.
    box(g, [(ladder.west + ladder.east) / 2 + (i % 2 ? .04 : -.05), y + .0155, z + .02], [.22, .001, .05], reclaimed(0))
  }
}

// The door stands open against the west side, hung where the plain one was: two sunk panels, a knob and hinges.
export function meiDoor(g: T.Group, y: number) {
  const m = finishes(), t = toilets[meiToilet], wide = toiletDoor - .06
  const x = (t.west + t.east) / 2 - toiletDoor / 2 + .025, z = t.north + .05
  // The paint is mapped once over the whole leaf, so its chips stay at the foot.
  const part = (from: number, to: number, low: number, high: number, thick: number) => {
    soft(g, [x, y + (low + high) / 2, z + (from + to) / 2], [thick, high - low, to - from], m.door, 0, 0, 1)
    const geo = (g.children.at(-1) as T.Mesh).geometry, p = geo.attributes.position, uv = geo.attributes.uv
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getZ(i) - z) / wide, (p.getY(i) - y) / doorHead)
  }
  for (const [from, to] of [[0, .1], [wide - .1, wide]]) part(from, to, .012, doorHead - .02, .044)
  for (const [low, high] of [[.012, .2], [.94, 1.08], [doorHead - .14, doorHead - .02]]) part(.09, wide - .09, low, high, .042)
  for (const [low, high] of [[.19, .95], [1.07, doorHead - .13]]) part(.09, wide - .09, low, high, .022)
  for (const s of [-1, 1]) {
    const knob = turned(g, x + s * .022, y + 1.01, z + wide - .08, [[0, 0], [.012, 0], [.011, .022], [.026, .04], [.022, .056], [0, .06]], m.brass)
    knob.rotation.z = -s * Math.PI / 2
  }
  for (const h of [.3, 1.65]) rod(g, [x, y + h, z - .002], [x, y + h + .1, z - .002], .012, m.iron, 8)
}

// The wash room: white tiles to head height, a deep sink with a red-handled tap, the ledge over it and red plastic.
export function meiWashroom(g: T.Group, y: number, high: number) {
  const m = finishes(), t = toilets[meiToilet], e = .004
  const west = t.west + .05, east = t.east - .05, north = t.north + .05, south = t.south, mid = (t.west + t.east) / 2
  const door: Hole = [mid - toiletDoor / 2, mid + toiletDoor / 2, y, y + doorHead]
  const vent: Hole = [t.vent.from, t.vent.to, y + 1.7, y + 2.05]
  const dado = y + 2.02
  for (const [face, at, a, b, holes] of [['w', west + e, north, south, []], ['e', east - e, north, south, []],
    ['n', north + e, west, east, [door]], ['s', south - e, west, east, [vent]]] as ['n' | 's' | 'w' | 'e', number, number, number, Hole[]][]) {
    wall(g, face, at, a, b, y, dado, m.tile, y, holes)
    wall(g, face, at, a, b, dado, high, m.pink, y, holes)
  }
  sheet(g, 'floor', y + e, west, east, north, south, m.floor, .48, 0)
  sheet(g, 'ceiling', high - e, west, east, north, south, m.ceiling, 2.4, 0)
  // Outside, the partition is painted like the family room, as round the doorway in the photograph.
  wall(g, 's', t.north - e, t.west, t.east, y, high, m.pink, y, [door])
  wall(g, 'e', t.west - e, t.north, t.south, y, high, m.pink, y)
  // The dark door frame, seen from both sides, and the worn sill.
  for (const x of [door[0], door[1]]) box(g, [x, y + doorHead / 2, t.north + .025], [.045, doorHead, .09], m.frame)
  box(g, [mid, y + doorHead + .0235, t.north + .025], [toiletDoor + .09, .045, .09], m.frame)
  box(g, [mid, y + .012, t.north + .025], [toiletDoor - .05, .022, .09], m.frame)

  // The deep white sink on two brackets.
  const sx = east - .17, sz = t.north + .36, rim = y + .82
  const side = (at: XYZ, size: XYZ) => soft(g, at, size, m.porcelain, 1, 0)
  side([sx, rim - .175, sz], [.32, .035, .44])
  side([sx - .148, rim - .09, sz], [.036, .18, .46])
  side([sx + .148, rim - .09, sz], [.036, .18, .46])
  for (const s of [-1, 1]) side([sx, rim - .09, sz + s * .212], [.33, .18, .036])
  for (const s of [-.15, .15]) beam(g, [east - .02, rim - .42, sz + s], [sx - .09, rim - .2, sz + s], .02, .02, m.iron)
  turned(g, sx, rim - .156, sz, [[0, 0], [.028, 0], [.022, .004]], m.iron)
  rod(g, [sx, rim - .19, sz], [sx, rim - .42, sz], .022, m.iron, 8)
  rod(g, [sx, rim - .42, sz], [east - .01, rim - .5, sz], .022, m.iron, 8)
  // The tap and the pipe that feeds it.
  rod(g, [east - .02, rim + .2, sz], [east - .14, rim + .2, sz], .012, m.brass, 10)
  rod(g, [east - .14, rim + .2, sz], [east - .14, rim + .13, sz], .011, m.brass, 10)
  rod(g, [east - .09, rim + .2, sz], [east - .09, rim + .25, sz], .006, m.brass, 6)
  box(g, [east - .09, rim + .255, sz], [.022, .014, .09], m.red)
  rod(g, [east - .02, rim + .2, sz], [east - .02, high, sz - .02], .011, m.iron, 8)
  // The tiled ledge with a black pot and a bottle.
  const ledge = y + 1.42
  box(g, [east - .09, ledge, sz + .02], [.18, .05, .5], m.porcelain)
  turned(g, east - .09, ledge + .026, sz + .13, [[0, 0], [.065, 0], [.082, .04], [.078, .085], [.084, .092], [.07, .094]], m.black)
  turned(g, east - .09, ledge + .026, sz - .11, [[0, 0], [.034, 0], [.036, .13], [.013, .17], [.012, .22], [.016, .225], [0, .228]], m.glass)
  // A red scoop under the sink and two red basins hung on their nails.
  const scoop = turned(g, sx - .03, rim - .34, sz - .06, [[0, 0], [.055, 0], [.075, .07], [.08, .072]], m.red)
  scoop.rotation.z = .25
  rod(g, [sx - .1, rim - .29, sz - .06], [sx - .23, rim - .25, sz - .08], .011, m.red, 8)
  for (const [i, z] of [south - .55, south - .5].entries()) {
    const basin = turned(g, west + .05 + i * .035, y + 1.84 - i * .09, z - i * .1, [[0, 0], [.1, 0], [.15, .05], [.168, .072], [.176, .07]], m.red)
    basin.rotation.z = -Math.PI / 2
  }
  rod(g, [west, y + 2.01, south - .58], [west + .05, y + 2.01, south - .58], .006, m.iron, 6)
  // A damp cloth on a nail beside the window.
  drapeDown(g, [east - .22, y + 1.62, south - .03], .2, .5, m.rag)
  rod(g, [east - .22, y + 1.63, south], [east - .22, y + 1.63, south - .045], .006, m.iron, 6)
  // The little window: frame and glass louvres.
  const [a, b, low, top] = vent
  for (const x of [a, b]) box(g, [x, (low + top) / 2, south + .02], [.03, top - low, .06], m.frame)
  for (const h of [low, top]) box(g, [(a + b) / 2, h, south + .02], [b - a + .03, .03, .06], m.frame)
  for (let i = 0; i < 4; i++) {
    const slat = new T.Mesh(new T.BoxGeometry(b - a - .03, .095, .005), m.glass)
    slat.position.set((a + b) / 2, low + .05 + i * .085, south + .03)
    slat.rotation.x = -.55
    g.add(slat)
  }
  // Water pipes up the corner.
  for (const dx of [.035, .085]) rod(g, [west + dx, y, south - .03], [west + dx, high, south - .03], .013, m.iron, 8)
}
function drapeDown(g: T.Object3D, [x, y, z]: XYZ, wide: number, long: number, finish: T.Material) {
  const geo = new T.PlaneGeometry(wide, long, 14, 14)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const down = .5 - p.getY(i) / long
    p.setXYZ(i, p.getX(i) * (.25 + .75 * Math.min(1, down * 1.6)), p.getY(i) - long / 2, -Math.abs(Math.sin(p.getX(i) * 75)) * .022 * down)
  }
  geo.computeVertexNormals()
  geo.translate(x, y, z)
  g.add(new T.Mesh(geo, finish))
}

// Over the loft's mat: the bamboo mat, the orange blanket and the pillow. Over the slung bed: the checked quilt.
function bedding(g: T.Group, y: number) {
  const m = finishes(), x = room.west + 1.87, z = room.north + 1
  soft(g, [x, y + .072, z], [.76, .135, 1.72], m.matting, 2, .001)
  soft(g, [x, y + .19, z - .62], [.54, .13, .32], m.striped, 7, .012, .3)
  drape(g, [x, y + .19, z + .22], .72, 1.1, .1, .15, m.flowered, 3)
  soft(g, [x - .06, y + .23, z + .62], [.5, .1, .26], m.flowered, 11, .02)
  // The slung bed hangs over the mat's inner side, clear of the things on the east wall.
  const bx = room.west + 1.6, bz = room.north + 1.05, top = y + 1.65
  soft(g, [bx, top + .25, bz - .2], [.62, .2, .92], m.checked, 5, .028)
  soft(g, [bx + .08, top + .36, bz - .42], [.42, .1, .36], m.striped, 9, .02, .3)
  drape(g, [bx, top + .19, bz + .27], .7, .42, .09, .2, m.checked, 1)
  for (const s of [-1, 1]) for (const d of [-1, 1]) rod(g, [bx + s * .342, top + .79, bz + d * .75], [bx + s * .342, y + 2.52, bz + d * .75], .009, m.iron, 6)
}

// Everything in Mei's corner and loft beyond what the building and her room module put there.
export function meiUpstairs(g: T.Group) {
  const y = floorY(meiFloor), loft = floorY(meiFloor + 1)
  about(g, 'home-walls', () => {
    cornerShell(g, y, loft - .2, false)
    cornerShell(g, loft, floorY(meiFloor + 2) - .2, true)
    greenWindow(g, y)
    greenWindow(g, loft)
  })
  about(g, 'home-walls', () => bedding(g, loft))
}
