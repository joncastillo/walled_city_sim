// Mei's toilet, the corner behind her stair and her attic: wall, floor and ceiling finishes and the fittings,
// after the doorway and walls in the family-room photograph (study-6). Only her rooms use it.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod, paint, random, type XYZ } from '../../../../engine/objects'
import { about } from '../../../../engine/tag'
import { canvasMap } from '../../../../materials/canvas-map'
import { reclaimed } from '../../../../materials/reclaimed'
import { floorY, inner, stair, toilets, toiletDoor } from './plan'
import { doorHead } from './rooms/module'
import { washing } from '../../../../components/household/washing'
import { ladder } from './layout'
import { meisMaterials } from './rooms/meis-home/surfaces'
import { floorSpan, floorWear } from './rooms/meis-home/surfaces'
import { joinery, sillStain } from './window-joinery'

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

// Cloudy unevenness: random grey cells blown up smooth, laid thinly over a sheet.
function mottle(c: Ctx, size: number, r: () => number, cells: number, alpha: number) {
  const small = document.createElement('canvas')
  small.width = small.height = cells
  const s = small.getContext('2d')!
  for (let y = 0; y < cells; y++) for (let x = 0; x < cells; x++) {
    s.fillStyle = r() < .55 ? `rgba(58,36,22,${r() * alpha})` : `rgba(255,240,226,${r() * alpha * .7})`
    s.fillRect(x, y, 1, 1)
  }
  c.imageSmoothingEnabled = true
  c.drawImage(small, 0, 0, size, size)
}
// A soft round stain with no edge, squashed to taste.
function stain(c: Ctx, x: number, y: number, wide: number, tall: number, rgb: string, alpha: number) {
  c.save()
  c.translate(x, y)
  c.scale(wide, tall)
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  g.addColorStop(0, `rgba(${rgb},${alpha})`)
  g.addColorStop(1, `rgba(${rgb},0)`)
  c.fillStyle = g
  c.fillRect(-1, -1, 2, 2)
  c.restore()
}

// Smoky pink paint with flecks of the green beneath, a dark grey-green band under the ceiling. The sheet is 2.6 m
// square, floor at its foot.
function pinkPaint() {
  return canvasMap(1024, 1024, c => {
    const r = random(606), m = 1024 / 2.6, at = (h: number) => 1024 - h * m
    c.fillStyle = '#bf827c'
    c.fillRect(0, 0, 1024, 1024)
    for (const [cells, alpha] of [[9, .16], [34, .14], [128, .13], [384, .12]]) mottle(c, 1024, r, cells, alpha)
    // The older green breaks through in ragged fields built of many small flakes, thickest low down.
    for (let i = 0; i < 16; i++) {
      const cx = r() * 1024, ch = .1 + r() * r() * 1.3, wide = 40 + r() * 100, tall = .08 + r() * .24
      stain(c, cx, at(ch), wide, tall * m * .7, '112,136,100', .5)
      for (let k = 0; k < 70; k++) {
        const a = r() * Math.PI * 2, d = r()
        patch(c, r, cx + Math.cos(a) * d * wide, at(Math.max(.02, ch + Math.sin(a) * d * tall * .6)), 1 + r() * r() * 11 * (1 - d * .6), `rgba(${104 + r() * 30},${132 + r() * 24},${98 + r() * 22},${.4 + r() * .5})`)
      }
    }
    // Dark stains over both coats.
    for (let i = 0; i < 46; i++) stain(c, r() * 1024, at(r() * 1.5), 10 + r() * 34, 8 + r() * 30, '70,52,30', .34)
    // Brown grime along the floor and where hands and backs rub.
    for (let i = 0; i < 90; i++) stain(c, r() * 1024, at(r() * r() * .3), 20 + r() * 60, 12 + r() * 36, '74,50,32', .3)
    for (let i = 0; i < 40; i++) stain(c, r() * 1024, at(.9 + r() * .5), 14 + r() * 40, 20 + r() * 50, '96,62,44', .13)
    // The band over the picture rail, smoked darker near the ceiling.
    c.fillStyle = '#6f766a'
    c.fillRect(0, 0, 1024, at(2.18))
    c.save()
    c.beginPath()
    c.rect(0, 0, 1024, at(2.18))
    c.clip()
    for (let i = 0; i < 70; i++) stain(c, r() * 1024, r() * at(2.2), 20 + r() * 80, 10 + r() * 40, '48,42,30', .28)
    c.restore()
    stain(c, 512, at(2.18), 2000, 10, '50,38,28', .5)
    for (let i = 0; i < 26; i++) stain(c, r() * 1024, at(2.2 - r() * .25), 3 + r() * 8, 40 + r() * 140, '84,58,34', .2)
    // Paler squares where pictures once hung, with the marks of the tape that held them.
    for (let i = 0; i < 5; i++) {
      const x = 60 + r() * 880, y = at(1.3 + r() * .55), w = 60 + r() * 90, h = 70 + r() * 90
      c.fillStyle = 'rgba(232,184,170,.2)'; c.fillRect(x, y, w, h)
      c.strokeStyle = 'rgba(70,44,30,.22)'; c.lineWidth = 2; c.strokeRect(x, y, w, h)
      c.fillStyle = 'rgba(150,112,56,.45)'
      for (const [dx, dy] of [[-6, -5], [w - 14, -5], [-6, h - 5]]) c.fillRect(x + dx, y + dy, 20, 9)
    }
    speckle(c, 1024, 1024, r, 30000, .14, .09)
  })
}
// Fine plaster grain, repeated many times across a wall as relief.
function grain() {
  const map = canvasMap(256, 256, c => {
    const r = random(91)
    c.fillStyle = '#808080'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 2600; i++) stain(c, r() * 256, r() * 256, 1 + r() * 4, 1 + r() * 4, r() < .5 ? '0,0,0' : '255,255,255', .5)
  })
  map.colorSpace = T.NoColorSpace
  map.repeat.set(5, 5)
  return map
}
function ceilingPaint() {
  return canvasMap(512, 512, c => {
    const r = random(812)
    c.fillStyle = '#596055'
    c.fillRect(0, 0, 512, 512)
    for (const [cells, alpha] of [[7, .28], [24, .18], [96, .14]]) mottle(c, 512, r, cells, alpha)
    for (let i = 0; i < 40; i++) stain(c, r() * 512, r() * 512, 14 + r() * 80, 10 + r() * 50, r() < .7 ? '40,32,22' : '130,138,122', .22)
    // Water rings from the floor above, patches where the paint has fallen to bare plaster, and hair cracks.
    for (let i = 0; i < 4; i++) {
      const x = r() * 512, y = r() * 512, wide = 24 + r() * 50
      stain(c, x, y, wide, wide * .7, '120,86,40', .35)
      c.strokeStyle = 'rgba(92,64,28,.45)'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, wide * .7, wide * .48, r() * 3, 0, Math.PI * 2); c.stroke()
    }
    for (let i = 0; i < 7; i++) {
      const x = r() * 512, y = r() * 512
      for (let k = 0; k < 26; k++) patch(c, r, x + (r() - .5) * 44, y + (r() - .5) * 30, 2 + r() * 7, `rgb(${150 + r() * 24},${142 + r() * 20},${122 + r() * 18})`)
    }
    c.strokeStyle = 'rgba(20,16,10,.55)'; c.lineWidth = 1.2
    for (let i = 0; i < 8; i++) {
      let x = r() * 512, y = r() * 512
      c.beginPath(); c.moveTo(x, y)
      for (let k = 0; k < 14; k++) { x += (r() - .35) * 16; y += (r() - .5) * 14; c.lineTo(x, y) }
      c.stroke()
    }
    speckle(c, 512, 512, r, 9000, .2, .08)
  })
}
// Grey-green floor tiles, 5 cm, with a sparse warm one, grimy in the joints. 50 cm square.
function mosaic() {
  return canvasMap(512, 512, c => {
    const r = random(44), s = 512 / 10
    c.fillStyle = '#423e33'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) {
      const warm = (i * 3 + j) % 10 === 0 && i % 2 === 0, v = r() * 22
      c.fillStyle = warm ? `rgb(${132 + v},${108 + v},${86 + v})` : `rgb(${110 + v},${119 + v},${104 + v})`
      c.fillRect(i * s + 2, j * s + 2, s - 4, s - 4)
    }
    // A few tiles cracked across or lost, patched with grey cement.
    for (let i = 0; i < 3; i++) { const x = Math.floor(r() * 10) * s, y = Math.floor(r() * 10) * s; c.fillStyle = '#77736a'; c.fillRect(x + 1, y + 1, s - 2, s - 2) }
    c.strokeStyle = 'rgba(30,24,16,.7)'; c.lineWidth = 1.5
    for (let i = 0; i < 9; i++) { const x = r() * 512, y = r() * 512; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 14 + r() * 26, y + (r() - .5) * 30); c.stroke() }
    mottle(c, 512, r, 12, .3)
    for (let i = 0; i < 30; i++) stain(c, r() * 512, r() * 512, 20 + r() * 70, 14 + r() * 50, '46,32,18', .32)
    speckle(c, 512, 512, r, 7000, .25, .1)
  })
}
// Old glazed 15 cm tiles: yellowed unevenly, dirty grout, runs and the odd chip. 90 cm square.
function glazed() {
  const map = canvasMap(768, 768, c => {
    const r = random(5), s = 128
    c.fillStyle = '#716650'
    c.fillRect(0, 0, 768, 768)
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
      const v = r() * 20
      c.fillStyle = `rgb(${190 + v},${188 + v},${168 + v * .8})`
      c.fillRect(i * s + 2, j * s + 2, s - 4, s - 4)
      stain(c, i * s + r() * s, j * s + r() * s, 30 + r() * 60, 30 + r() * 60, '142,112,62', .1 + r() * .2)
      if (r() < .09) patch(c, r, i * s + 8, j * s + 8, 8, '#857a64')
    }
    mottle(c, 768, r, 10, .2)
    for (let i = 0; i < 46; i++) stain(c, r() * 768, r() * 768, 3 + r() * 9, 30 + r() * 130, '112,76,38', .3)
    for (let k = 0; k < 6; k++) for (let i = 0; i < 16; i++) stain(c, r() * 768, k * s, 8 + r() * 22, 5 + r() * 7, '52,40,22', .5)
    speckle(c, 768, 768, r, 9000, .2, .08)
  })
  return map
}
// Yellowed glaze with lime marks and brown runs, for the sink.
function crazed() {
  return canvasMap(256, 256, c => {
    const r = random(63)
    c.fillStyle = '#c9c4ac'
    c.fillRect(0, 0, 256, 256)
    mottle(c, 256, r, 9, .22)
    for (let i = 0; i < 22; i++) stain(c, r() * 256, r() * 256, 3 + r() * 9, 18 + r() * 60, '128,92,44', .4)
    speckle(c, 256, 256, r, 2500, .28, .12)
  })
}
// Dirty window glass: nearly black, with the light well dimly reflected.
function reflected() {
  return canvasMap(128, 256, c => {
    const r = random(39)
    c.fillStyle = '#121a18'
    c.fillRect(0, 0, 128, 256)
    for (const [x, wide, alpha] of [[18, 22, .34], [52, 8, .2], [96, 30, .14]]) {
      c.fillStyle = `rgba(170,196,188,${alpha})`
      c.beginPath()
      c.moveTo(x, 0)
      c.lineTo(x + wide, 0)
      c.lineTo(x + wide - 46, 256)
      c.lineTo(x - 46, 256)
      c.fill()
    }
    for (let i = 0; i < 14; i++) stain(c, r() * 128, 190 + r() * 66, 14 + r() * 26, 10 + r() * 22, '150,132,100', .3)
    speckle(c, 128, 256, r, 700, .3, .18)
  })
}
// A faded blue-striped bed sheet.
function ticking() {
  return canvasMap(256, 256, c => {
    const r = random(71)
    c.fillStyle = '#c6c6bc'
    c.fillRect(0, 0, 256, 256)
    for (let x = 0; x < 256; x += 64) { c.fillStyle = '#6f86a8'; c.fillRect(x, 0, 22, 256); c.fillRect(x + 32, 0, 4, 256) }
    mottle(c, 256, r, 14, .18)
    speckle(c, 256, 256, r, 2500, .14, .1)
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
  const mesh = new T.Mesh(geo, finish)
  mesh.userData.bakeQuads = 'rows'
  g.add(mesh)
}
// A wall sheet with rectangular openings left out, listed along the wall in order.
function wall(g: T.Object3D, face: 'n' | 's' | 'w' | 'e', at: number, u0: number, u1: number, v0: number, v1: number, finish: T.Material, ground: number, holes: Hole[] = []) {
  let u = u0
  for (const [from, to, low, high] of holes) {
    sheet(g, face, at, u, from, v0, v1, finish, finish.userData.size ?? 2.6, ground)
    sheet(g, face, at, from, to, v0, Math.min(low, v1), finish, finish.userData.size ?? 2.6, ground)
    sheet(g, face, at, from, to, Math.max(high, v0), v1, finish, finish.userData.size ?? 2.6, ground)
    u = to
  }
  sheet(g, face, at, u, u1, v0, v1, finish, finish.userData.size ?? 2.6, ground)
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
function drape(g: T.Object3D, at: XYZ, wide: number, long: number, over: number, drop: number, finish: T.Material, seed: number, amp = 1,
  heap: (x: number, z: number) => number = () => 0) {
  const geo = new T.PlaneGeometry(wide + over * 2, long, 30, 36).rotateX(-Math.PI / 2)
  const p = geo.attributes.position, uv = geo.attributes.uv
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i)
    const z = p.getZ(i), past = Math.max(0, Math.abs(x) - wide / 2), fall = Math.min(1, past / Math.max(over, .001))
    uv.setXY(i, x / .4, z / .4)
    const rumple = amp * (Math.sin(x * 19 + z * 7 + seed) * .012 + Math.sin(z * 31 - x * 11) * .008 + Math.sin(x * 9 - z * 17 + seed) * .009)
    x = Math.sign(x) * (Math.min(Math.abs(x), wide / 2) + past * .18)
    p.setXYZ(i, x, -Math.min(drop, past * 1.1) * (.8 + fall * .2) + Math.abs(rumple) * (1 - fall * .4) + heap(x, z) * (1 - fall), z + fall * Math.sin(z * 24 + seed) * .012)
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
    pink: new T.MeshStandardMaterial({ map: pinkPaint(), roughness: .84, bumpMap: grain(), bumpScale: 1.4 }),
    ceiling: new T.MeshStandardMaterial({ map: ceilingPaint(), roughness: .93, bumpMap: grain(), bumpScale: 1 }),
    floor: new T.MeshStandardMaterial({ map: mosaic(), roughness: .46 }),
    tile: new T.MeshStandardMaterial({ map: glazed(), roughness: .2, userData: { size: .9 } }),
    door: new T.MeshStandardMaterial({ map: doorPaint(), roughness: .6 }),
    porcelain: solid('#ffffff', .18, { map: crazed() }),
    ticking: cloth(ticking()),
    putty: solid('#9d957f', .9),
    frame: solid('#43281a', .66),
    glass: solid('#27332f', .12, { transparent: true, opacity: .42 }),
    pane: solid('#ffffff', .08, { metalness: .35, map: reflected() }),
    red: solid('#a8281c', .38, { side: T.DoubleSide }),
    black: solid('#171513', .34, { side: T.DoubleSide }),
    brass: solid('#8d713d', .42, { metalness: .8 }),
    iron: solid('#4c443a', .62, { metalness: .6 }),
    rag: solid('#3d4650', 1, { side: T.DoubleSide }),
    checked: cloth(checked()), flowered: cloth(flowered()), striped: cloth(striped()),
  }
}
let made: ReturnType<typeof materials> | undefined
const finishes = () => made ??= materials()

// The corner room's plan, shared by the corner and the loft over it.
const room = { west: inner.west, east: stair.west - .12, north: inner.north, south: stair.south }
const pane = { from: room.west + .9, to: room.west + 1.9, sill: 1.2, head: 2.1 }

function greenWindow(g: T.Group, y: number) {
  const m = finishes(), { iron, wood } = meisMaterials(), { from, to, sill, head } = pane, z = room.north - .045
  const low = y + sill, high = y + head - .003, mid = (from + to) / 2
  const part = (a: number, b: number, c: number, d: number, depth: number, finish: T.Material, out = 0, radius = .006) =>
    joinery(g, [(a + b) / 2, (c + d) / 2, z + out], [b - a, d - c, depth], finish, radius)
  // Two casements in green paint that has worn to rust, their panes bedded in old putty.
  for (const [a, b] of [[from + .003, from + .045], [to - .045, to - .003]]) part(a, b, low + .002, high, .07, iron)
  part(mid - .025, mid + .025, low + .045, high - .045, .07, iron)
  part(from + .045, to - .045, low + .002, low + .045, .07, iron)
  part(from + .045, to - .045, high - .045, high, .07, iron)
  for (const [a, b, hand] of [[from + .045, mid - .025, 1], [mid + .025, to - .045, -1]]) {
    part(a, b, low + .53, low + .555, .035, iron)
    part((a + b) / 2 - .01, (a + b) / 2 + .01, low + .045, high - .045, .03, iron)
    box(g, [(a + b) / 2, (low + high) / 2, z - .012], [b - a, high - low - .09, .004], m.pane)
    for (const [c, d] of [[a, a + .008], [b - .008, b]]) part(c, d, low + .045, high - .045, .007, m.putty, -.006, .002)
    for (const [c, d] of [[low + .045, low + .053], [high - .053, high - .045]]) part(a + .008, b - .008, c, d, .008, m.putty, -.0055, .002)
    // The latch by the meeting stile, and two hinges on the hanging side.
    const latch = hand > 0 ? b + .012 : a - .012
    part(latch - .007, latch + .007, low + .34, low + .42, .012, m.brass, .04)
    rod(g, [latch, low + .39, z + .048], [latch - hand * .045, low + .37, z + .048], .005, m.brass, 8)
    const hung = hand > 0 ? a - .012 : b + .012
    for (const h of [low + .16, high - .18]) rod(g, [hung, h, z + .039], [hung, h + .075, z + .039], .007, m.iron, 8)
  }
  // A dark timber casing stands proud of the plaster all round, with a bead by the opening, a drip board over
  // the head, and under the sill an apron on two shaped brackets.
  for (const [a, b] of [[from - .072, from + .004], [to - .004, to + .072]]) part(a, b, low + .002, high - .004, .03, wood, .06)
  part(from - .072, to + .072, high - .006, high + .07, .035, wood, .0615)
  for (const [a, b] of [[from - .012, from + .002], [to - .002, to + .012]]) part(a, b, low + .004, high - .006, .012, wood, .078)
  part(from - .014, to + .014, high - .004, high + .01, .012, wood, .081)
  part(from - .1, to + .1, high + .068, high + .094, .065, wood, .082, .009)
  part(from - .1, to + .1, low - .036, low + .004, .2, wood, .09, .014)
  part(from - .056, to + .056, low - .105, low - .032, .022, wood, .056)
  const profile = new T.Shape()
  profile.moveTo(0, 0)
  profile.lineTo(.105, 0)
  profile.lineTo(.105, -.022)
  profile.quadraticCurveTo(.035, -.035, .018, -.115)
  profile.lineTo(0, -.115)
  for (const x of [from + .035, to - .067]) {
    const bracket = new T.Mesh(new T.ExtrudeGeometry(profile, { depth: .032, bevelEnabled: false }).rotateY(-Math.PI / 2), wood)
    bracket.position.set(x + .032, low - .034, z + .064)
    bracket.castShadow = true
    g.add(bracket)
  }
  soft(g, [from + .26, low + .02, room.north + .045], [.34, .035, .12], m.striped, 4, .006)
  // Rain has crept in under the frame for years and run brown down the wall below the sill.
  sillStain(g, [mid, low - .032, room.north + .009], to - from + .36, .95, 31)
  // A tin, a jar and a bottle left standing on the sill.
  for (const [dx, tall, radius, finish] of [[.56, .09, .045, m.red], [.68, .13, .036, m.porcelain], [.8, .2, .027, m.glass]] as const)
    turned(g, from + dx, low + .004, room.north + .05, [[0, 0], [radius, 0], [radius, tall * .72], [radius * .45, tall * .86], [radius * .5, tall], [0, tall + .003]], finish)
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
    pierced('floor', y + e, m.floor, .5)
    sheet(g, 'ceiling', high - e, west, east, north, south, m.ceiling, 2.4, 0)
    // The timber lip round the hole.
    box(g, [ladder.east + .02, y + .016, (ladder.top + ladder.bottom) / 2], [.05, .032, ladder.bottom - ladder.top + .08], reclaimed(1))
    for (const z of [ladder.top - .02, ladder.bottom + .02]) box(g, [(west + ladder.east - .006) / 2, y + .016, z], [ladder.east - .006 - west, .032, .05], reclaimed(1))
  } else {
    // The corner is one floor with Mei's room: the same mosaic, and a board over the joint between them.
    sheet(g, 'floor', y + e, west, east, north, south, meisMaterials().floor, floorSpan, 0)
    floorWear(g, { outline: [[west, north], [west, south], [east, south], [east, north]], y: y + e, seed: 4417,
      paths: [[[east - .5, south], [(west + east) / 2, (north + south) / 2]]] })
    const board = new T.Mesh(new RoundedBoxGeometry(east - west, .014, .15, 2, .005), meisMaterials().wood)
    board.position.set((west + east) / 2, y + .003, south + .06)
    board.receiveShadow = true
    board.userData.excludeFromBake = true
    g.add(board)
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
  sheet(g, 'floor', y + e, west, east, north, south, m.floor, .5, 0)
  sheet(g, 'ceiling', high - e, west, east, north, south, m.ceiling, 2.4, 0)
  // The dark door frame, seen from both sides, and the worn sill.
  for (const x of [door[0], door[1]]) box(g, [x, y + doorHead / 2, t.north + .025], [.045, doorHead, .09], m.frame)
  box(g, [mid, y + doorHead + .0235, t.north + .025], [toiletDoor + .09, .045, .09], m.frame)
  box(g, [mid, y + .012, t.north + .025], [toiletDoor - .05, .022, .09], m.frame)

  // The deep glazed trough on two brackets, with a thick rounded rim.
  const sx = east - .185, sz = t.north + .37, rim = y + .82
  const side = (at: XYZ, size: XYZ) => soft(g, at, size, m.porcelain, 1, 0, .3)
  side([sx, rim - .18, sz], [.35, .05, .48])
  for (const s of [-1, 1]) side([sx + s * .155, rim - .09, sz], [.055, .19, .5])
  for (const s of [-1, 1]) side([sx, rim - .09, sz + s * .23], [.355, .19, .055])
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
  // The red water scoop hung by its long handle beside the sink.
  const hung = turned(g, east - .09, rim + .16, sz + .36, [[0, 0], [.05, 0], [.078, .03], [.084, .085], [.09, .088]], m.red)
  hung.rotation.z = Math.PI / 2
  beam(g, [east - .05, rim + .23, sz + .36], [east - .02, rim + .52, sz + .36], .026, .012, m.red)
  rod(g, [east, rim + .5, sz + .36], [east - .035, rim + .5, sz + .36], .006, m.iron, 6)
  // A tiled ledge under the window with soap and bottles.
  box(g, [west + .72, y + 1.3, south - .055], [.38, .035, .11], m.porcelain)
  for (const [dx, tall, finish] of [[-.12, .17, m.red], [-.04, .12, m.glass], [.05, .2, m.black]] as const)
    turned(g, west + .72 + dx, y + 1.318, south - .055, [[0, 0], [.028, 0], [.03, tall * .7], [.011, tall * .85], [.012, tall], [0, tall + .004]], finish)
  soft(g, [west + .84, y + 1.338, south - .055], [.08, .038, .055], m.striped, 6, .002)
  for (const [i, z] of [south - .55, south - .5].entries()) {
    const basin = turned(g, west + .05 + i * .035, y + 1.84 - i * .09, z - i * .1, [[0, 0], [.1, 0], [.15, .05], [.168, .072], [.176, .07]], m.red)
    basin.rotation.z = -Math.PI / 2
  }
  rod(g, [west, y + 2.01, south - .58], [west + .05, y + 2.01, south - .58], .006, m.iron, 6)
  // A damp cloth on a nail beside the window.
  drapeDown(g, [east - .22, y + 1.62, south - .03], .2, .5, m.rag)
  // In the game a modelled cloth hangs there. The flat one stays for the light bake, hidden.
  const flat = g.children.at(-1)!, peg = new T.Group()
  peg.position.set(east - .22, y + 1.63, south - .03)
  // Batching merges hidden meshes back in, so it is the flat one's material that is switched off.
  if (washing(peg, 'mei-wash-rag')) { (flat as T.Mesh).material = new T.MeshBasicMaterial({ visible: false }); g.add(peg) }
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

// Over the loft's mat (components/interiors/sleeping-mat.ts, its top about .085 up): a plump pillow with its plaid cloth,
// and the striped sheet and rumpled orange blanket pushed down the mat, leaving the bamboo bare between. Over the
// slung bed: the checked quilt, thrown over the whole of it with more bundled on top.
function bedding(g: T.Group, y: number) {
  const m = finishes(), x = room.west + 1.87, z = room.north + 1
  soft(g, [x, y + .134, z - .62], [.5, .1, .3], m.striped, 7, .012, .3)
  drape(g, [x, y + .188, z - .6], .46, .2, .06, .065, m.flowered, 4, .4)
  drape(g, [x, y + .096, z + .3], .72, .86, .05, .07, m.ticking, 8, .5)
  // The blanket kicked down the mat in one heap: its turned-back edge in a thick wandering roll, slacker folds behind.
  // It comes down to the sheet at both free edges, so nothing shows hollow under it.
  const heap = (px: number, pz: number) => Math.min(1, (pz + .33) / .09, (.33 - pz) / .08) * (.055 * Math.exp(-(((pz + .21 - .06 * Math.sin(px * 8 + 1)) / .075) ** 2))
    + .045 * Math.max(0, Math.sin(pz * 15 + px * 8)) ** 2 + .02 * Math.sin(px * 17 - pz * 9) ** 2)
  drape(g, [x, y + .112, z + .42], .72, .66, .11, .095, m.flowered, 3, 1.2, heap)
  // The slung bed hangs over the mat's inner side, clear of the things on the east wall.
  const bx = room.west + 1.6, bz = room.north + 1.05, top = y + 1.65
  drape(g, [bx, top + .23, bz], .7, 1.68, .14, .25, m.checked, 1, 1.6)
  soft(g, [bx, top + .31, bz - .22], [.62, .26, .96], m.checked, 5, .05)
  soft(g, [bx - .04, top + .32, bz + .42], [.56, .2, .5], m.checked, 13, .045)
  soft(g, [bx + .08, top + .45, bz - .4], [.42, .11, .38], m.striped, 9, .03, .3)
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
