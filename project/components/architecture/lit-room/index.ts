import * as T from 'three'
import { utensils } from './utensils'
import { box, random, rod, wire, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A shallow lit room seen through an open doorway (moma96): tiled white wall, a sheet metal hood, an enamel heater
// on its chain, a red-draped shrine lit from within with a heap of utensils on it, and loose red straps on the floor.
// It lights itself, so no lamp is added. Faces +z; the origin is on the floor in the middle of the opening, and
// everything lies behind it. +x is the side the door leaf takes, so the things stand to the other side; `aside`
// slides them along x where the doorway shows a different part of the room.

type Paint = (c: CanvasRenderingContext2D, w: number, h: number, r: () => number) => void

// A self-lit finish: the light and shade are painted in.
function lit(seed: number, w: number, h: number, paint: Paint, glow = .5) {
  const map = canvasMap(w, h, c => paint(c, w, h, random(seed)))
  return new T.MeshStandardMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: glow, roughness: .8, color: '#6a6a6a' })
}
const tone = (color: string, glow = .35, rough = .6, metalness = 0) =>
  new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: glow, roughness: rough, metalness, side: T.DoubleSide })

function speck(c: CanvasRenderingContext2D, w: number, h: number, r: () => number, dark: string) {
  for (let i = 0; i < w * h / 60; i++) { c.fillStyle = dark; c.globalAlpha = r() * .35; c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2) }
  c.globalAlpha = 1
}

export function litRoom({ width = .84, high = 2.18, deep = .4, seed = 961, aside = 0 } = {}) {
  const g = new T.Group(), r = random(seed)
  const sheet = (w: number, h: number, at: XYZ, m: T.Material, turn: XYZ = [0, 0, 0]) => {
    const part = new T.Mesh(new T.PlaneGeometry(w, h), m)
    part.position.set(...at); part.rotation.set(...turn); g.add(part)
    return part
  }
  const back = -deep + .002
  // White painted tiles, bright under the lamp overhead and pink toward the floor where the shrine throws its red.
  const wall = (s: number) => lit(s, 256, 640, (c, w, h, q) => {
    const fall = c.createLinearGradient(0, 0, 0, h)
    fall.addColorStop(0, '#d6d8d2'); fall.addColorStop(.36, '#f4f2ea'); fall.addColorStop(.62, '#c9b9a8'); fall.addColorStop(1, '#a8423c')
    c.fillStyle = fall; c.fillRect(0, 0, w, h)
    c.fillStyle = 'rgba(80,76,70,.35)'
    // Courses of tile, and the two long shelves' shadows across the upper wall.
    for (let y = 14; y < h; y += 46) c.fillRect(0, y, w, 1.5)
    for (let x = 30; x < w; x += 64) c.fillRect(x, 0, 1, h)
    for (const y of [.29, .37]) { c.fillStyle = 'rgba(70,66,60,.55)'; c.fillRect(0, h * y, w, 5); c.fillStyle = 'rgba(255,255,250,.5)'; c.fillRect(0, h * y - 3, w, 3) }
    for (let i = 0; i < 40; i++) { const x = q() * w, y = q() * h, R = 4 + q() * 30, f = c.createRadialGradient(x, y, 0, x, y, R); f.addColorStop(0, 'rgba(110,90,62,.22)'); f.addColorStop(1, 'rgba(110,90,62,0)'); c.fillStyle = f; c.fillRect(x - R, y - R, R * 2, R * 2) }
    // Soot in the corners and at the head, grease run down from the shelves, hand grime round the foot.
    for (const x of [0, w]) { const f = c.createLinearGradient(x, 0, x ? w - 60 : 60, 0); f.addColorStop(0, 'rgba(34,26,18,.6)'); f.addColorStop(1, 'rgba(34,26,18,0)'); c.fillStyle = f; c.fillRect(0, 0, w, h) }
    const soot = c.createLinearGradient(0, 0, 0, h * .14); soot.addColorStop(0, 'rgba(30,24,18,.65)'); soot.addColorStop(1, 'rgba(30,24,18,0)'); c.fillStyle = soot; c.fillRect(0, 0, w, h * .14)
    for (let i = 0; i < 46; i++) { const x = q() * w, y = h * (i % 2 ? .29 : .37) + 6, long = 10 + q() * q() * 110, f = c.createLinearGradient(0, y, 0, y + long); f.addColorStop(0, 'rgba(96,70,34,.45)'); f.addColorStop(1, 'rgba(96,70,34,0)'); c.fillStyle = f; c.fillRect(x, y, 1 + q() * 3, long) }
    speck(c, w, h, q, '#2e2820')
  })
  sheet(width, high, [0, high / 2, back], wall(seed + 1))
  for (const s of [-1, 1]) sheet(deep, high, [s * (width / 2 - .001), high / 2, -deep / 2], wall(seed + 2 + s), [0, -s * Math.PI / 2, 0])
  sheet(width, deep, [0, high - .001, -deep / 2], tone('#8d8a80', .2), [Math.PI / 2, 0, 0])
  sheet(width, deep, [0, .001, -deep / 2], lit(seed + 5, 256, 128, (c, w, h, q) => {
    c.fillStyle = '#4e4038'; c.fillRect(0, 0, w, h)
    const red = c.createRadialGradient(w * .36, h * .2, 4, w * .36, h * .2, w * .6)
    red.addColorStop(0, 'rgba(200,36,24,.8)'); red.addColorStop(1, 'rgba(120,50,40,0)')
    c.fillStyle = red; c.fillRect(0, 0, w, h)
    speck(c, w, h, q, '#2a120e')
  }), [-Math.PI / 2, 0, 0])

  // The furnishings move together; the walls and the cables stay.
  const things = new T.Group(); things.position.x = aside; g.add(things)

  // The tan board across the wall.
  box(g, [-.02, 1.37, back + .012], [width - .08, .05, .022], tone('#b79a6a'))

  // Sheet metal hood: a narrow top, the underside sloping out and down, a box flue under it.
  const metal = tone('#5c5e60', .2, .45, .5), seam = tone('#8a8c8c', .25, .4, .6)
  const hoodShape = new T.Shape([[0, 0], [.13, 0], [.2, .1], [.2, .135], [0, .135]].map(p => new T.Vector2(...p as [number, number])))
  const hood = new T.Mesh(new T.ExtrudeGeometry(hoodShape, { depth: .5, bevelEnabled: false }), metal)
  // The profile's x runs out from the wall.
  hood.rotation.y = -Math.PI / 2; hood.position.set(.14, 1.08, back + .002); things.add(hood)
  rod(things, [-.36, 1.216, back + .204], [.14, 1.216, back + .204], .006, seam, 8)
  box(things, [-.16, 1.02, back + .06], [.17, .118, .1], tone('#4a4c50', .2, .5, .4))

  // Enamel heater hung by a chain, its tap below and two pipes running down behind the shrine.
  const enamel = tone('#c4c2b4', .2, .25, .1), iron = tone('#3a3836', .15, .4, .7)
  const body = new T.Mesh(new T.CylinderGeometry(.052, .052, .13, 20), enamel)
  body.position.set(-.2, .9, back + .15); things.add(body)
  for (const [y, rad] of [[.968, .055], [.832, .055]]) {
    const band = new T.Mesh(new T.CylinderGeometry(rad, rad, .012, 20), tone('#a8a69c', .3, .35, .4))
    band.position.set(-.2, y, back + .15); things.add(band)
  }
  const link = new T.TorusGeometry(.008, .0022, 6, 10).scale(1, 1.6, 1)
  for (let i = 0; i < 7; i++) {
    const ring = new T.Mesh(link, iron)
    ring.position.set(-.2, .982 + i * .016, back + .15); ring.rotation.y = i % 2 ? Math.PI / 2 : 0; things.add(ring)
  }
  rod(things, [-.2, .835, back + .15], [-.2, .79, back + .15], .014, iron, 10)
  rod(things, [-.2, .805, back + .15], [-.165, .805, back + .17], .009, iron, 8)
  box(things, [-.162, .822, back + .172], [.012, .034, .012], tone('#1c1a18', .1))
  wire(things, [[-.2, .8, back + .15], [-.27, .72, back + .1], [-.31, .5, back + .05], [-.3, .1, back + .03]], .011, tone('#c9c6bc', .3))
  wire(things, [[-.215, .84, back + .14], [-.3, .8, back + .08], [-.36, .62, back + .03], [-.37, .05, back + .02]], .007, iron)

  // The shrine: a red stand lit from within, its cloth front hanging in folds.
  const red = lit(seed + 7, 256, 320, (c, w, h, q) => {
    c.fillStyle = '#b00c0a'; c.fillRect(0, 0, w, h)
    const heart = c.createRadialGradient(w * .42, h * .58, 6, w * .42, h * .55, w * .75)
    heart.addColorStop(0, 'rgba(255,120,40,.95)'); heart.addColorStop(.3, 'rgba(255,30,16,.8)'); heart.addColorStop(1, 'rgba(120,0,6,0)')
    c.fillStyle = heart; c.fillRect(0, 0, w, h)
    for (let x = 12; x < w; x += 26) { c.fillStyle = 'rgba(60,0,4,.3)'; c.fillRect(x + q() * 8, 0, 5, h); c.fillStyle = 'rgba(255,80,60,.2)'; c.fillRect(x + 12, 0, 3, h) }
    c.fillStyle = 'rgba(255,190,90,.5)'; c.fillRect(0, 16, w, 4); c.fillRect(0, h - 40, w, 3)
    speck(c, w, h, q, '#300004')
  }, 1.1)
  // Keep the stand near the opening in deeper recesses. Leave space behind for the heater pipes.
  const stand = new T.Group()
  stand.position.y = .0015
  things.add(stand)
  const rear = Math.max(back, -.39)
  const front = rear + .19, cx = -.07, wide = .42
  box(stand, [cx, .316, (rear + front) / 2 - .012], [wide - .02, .63, front - rear - .03], red)
  const drape = new T.PlaneGeometry(wide, .57, 32, 6), at = drape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), down = .5 - at.getY(i) / .57
    at.setZ(i, Math.sin(x * 74 + 1) * .007 * (.2 + down))
  }
  drape.computeVertexNormals()
  const cloth = new T.Mesh(drape, red); cloth.position.set(cx, .345, front); stand.add(cloth)
  box(stand, [cx, .641, (rear + front) / 2], [wide + .02, .022, front - rear - .006], tone('#5a0c08', .4))
  box(stand, [cx, .031, front + .014], [wide - .04, .058, .03], tone('#4a0806', .35))

  // A candle-shaped electric lamp on a turned foot, and a second small amber light low beside it.
  const flameAt: XYZ = [cx - .03, .325, front + .05]
  const foot = new T.Mesh(new T.LatheGeometry([[0, 0], [.028, 0], [.028, .008], [.009, .02], [.011, .06], [.02, .075], [.008, .085], [.008, .14], [0, .14]].map(p => new T.Vector2(...p as [number, number])), 14), tone('#8c1a10', .5, .3))
  foot.position.set(flameAt[0], .1505, flameAt[2]); stand.add(foot)
  const lacquer = tone('#3a0806', .3, .4)
  box(stand, [cx, .141, front + .052], [.24, .018, .08], lacquer)
  for (const side of [-1, 1]) {
    box(stand, [cx + side * .095, .096, front + .02], [.016, .071, .015], lacquer)
  }
  const flame = new T.Mesh(new T.LatheGeometry([[0, 0], [.009, .006], [.013, .02], [.01, .036], [0, .058]].map(p => new T.Vector2(...p as [number, number])), 12), new T.MeshBasicMaterial({ color: new T.Color('#ffd98a').multiplyScalar(1.8) }))
  flame.position.set(flameAt[0], .291, flameAt[2]); stand.add(flame)
  const amber = new T.Mesh(new T.SphereGeometry(.009, 10, 8), new T.MeshBasicMaterial({ color: new T.Color('#ff8a20').multiplyScalar(1.5) }))
  amber.position.set(cx + .1, .1895, front + .05); stand.add(amber)
  const cup = new T.Mesh(new T.CylinderGeometry(.018, .013, .03, 12), tone('#c8b070', .3, .3, .6))
  cup.position.set(cx + .1, .1655, front + .05); stand.add(cup)
  const sticks = tone('#b05030', .4)
  for (const side of [-1, 0, 1]) {
    const start: XYZ = [cx + .1 + side * .008, .181, front + .038]
    rod(stand, start, [cx + .1 + side * .013, .27, front + .039], .0012, sticks, 4)
  }

  utensils(stand, cx, .6525, rear + .095)

  // The loose lengths curl up at their ends. Keep them beside the plinth, clear of the lamp shelf.
  const webbing = [tone('#761913', .22, .88), tone('#271919', .16, .95)]
  for (let i = 0; i < 6; i++) {
    const strip = new T.PlaneGeometry(.016, .16, 2, 24)
    const points = strip.attributes.position
    for (let j = 0; j < points.count; j++) {
      const t = points.getY(j) / .16 + .5, edge = points.getX(j)
      const bend = Math.sin(t * 5 + .3 * i)
      const lift = (.004 + .003 * (i % 3)) * t ** 8 + .002 * bend ** 2
      points.setXYZ(j, edge + .012 * bend, .002 + lift + edge * edge * 8, -.012 - (.16 - .007 * (i % 3)) * t)
    }
    strip.computeVertexNormals()
    const strap = new T.Mesh(strip, webbing[i % 2])
    strap.position.x = -.392 + i * .022
    things.add(strap)
  }

  // Cables gathered at the head and run down the hinge side.
  const flex = tone('#24201e', .1, .6)
  for (let i = 0; i < 5; i++) {
    const x = .2 + i * .028, z = back + .02 + i * .006
    const end = 1.42 + r() * .095
    wire(g, [
      [x - .16, high - .02, -.06 - i * .03],
      [x - .03, high - .14 - i * .02, z + .055],
      [x + .02, (high - .24 + end) / 2, z + .008],
      [x + .035 + r() * .008, end, z],
    ], .006 + (i % 2) * .003, i === 3 ? tone('#d0ccc0', .3) : flex)
  }
  return g
}
