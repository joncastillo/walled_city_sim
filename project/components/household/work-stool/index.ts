// Seven low hardwood work stools, no two alike, as a workshop collects them: round, square and oblong dished seats,
// turned or squared splayed legs wedged through them, two tiers of stretchers with the front one worn by heels,
// paint rubbed through, a split bound with wire, a tied sacking pad, and flour from the hands that drag them about.
// Common construction and repairs; all inferred. Metres, floor at y 0, seats .43 to .45, the sitter facing +z.
import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

type Coat = 'varnish' | 'bare' | 'red' | 'green'
type Design = {
  coat: Coat, half: [number, number], power: number, high: number, squared?: boolean,
  repair?: 'wire' | 'bamboo', pad?: boolean,
}
// half: seat half width and depth. power: 2 is round, higher is squarer.
const designs: Design[] = [
  { coat: 'varnish', half: [.156, .156], power: 2, high: .44 },
  { coat: 'bare', half: [.14, .14], power: 6, high: .436, squared: true },
  { coat: 'red', half: [.147, .147], power: 2, high: .445 },
  { coat: 'varnish', half: [.168, .118], power: 7, high: .438, squared: true, repair: 'bamboo' },
  { coat: 'bare', half: [.162, .162], power: 2, high: .442, repair: 'wire' },
  { coat: 'green', half: [.142, .136], power: 3.6, high: .434, squared: true },
  { coat: 'varnish', half: [.148, .148], power: 2, high: .433, pad: true },
]

const woods: Record<Coat, string> = { varnish: '#62401f', bare: '#8e6a40', red: '#6e4a2a', green: '#705032' }
const paints: Partial<Record<Coat, string>> = { red: '#8a3022', green: '#4d6a58' }

// Grain runs down the picture. Paint, where there is any, is chipped through to it.
function wood(coat: Coat, c: CanvasRenderingContext2D, seed: number) {
  const r = random(seed)
  c.fillStyle = woods[coat]; c.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 130; i++) {
    const x = r() * 256
    c.strokeStyle = r() < .7 ? `rgba(36,18,6,${.14 + r() * .3})` : `rgba(214,168,112,${.08 + r() * .2})`
    c.lineWidth = .6 + r() * 2.4
    c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + r() * 16 - 8, 80, x + r() * 16 - 8, 170, x + r() * 6 - 3, 256); c.stroke()
  }
  const paint = paints[coat]
  if (paint) {
    c.globalAlpha = .9; c.fillStyle = paint; c.fillRect(0, 0, 256, 256); c.globalAlpha = 1
    for (let i = 0; i < 90; i++) {
      c.fillStyle = woods[coat]
      c.beginPath(); c.ellipse(r() * 256, r() * 256, .8 + r() * r() * 7, 1 + r() * r() * 18, 0, 0, Math.PI * 2); c.fill()
    }
  }
  for (let i = 0; i < 900; i++) { c.fillStyle = 'rgba(24,14,6,.38)'; c.fillRect(r() * 256, r() * 256, 1, 1 + r() * 3) }
}

// The seat from above: boards, the middle sat through to pale wood, knocks and knife nicks, floury finger marks.
function seatTop(coat: Coat) {
  return canvasMap(256, 256, c => {
    const r = random(31 + coat.length * 17 + coat.charCodeAt(0))
    wood(coat, c, 5 + coat.length)
    const worn = c.createRadialGradient(128, 138, 8, 128, 138, 96)
    worn.addColorStop(0, 'rgba(186,148,98,.82)'); worn.addColorStop(.6, 'rgba(164,122,76,.4)'); worn.addColorStop(1, 'rgba(160,116,70,0)')
    c.fillStyle = worn; c.fillRect(0, 0, 256, 256)
    c.fillStyle = 'rgba(30,16,6,.6)'; c.fillRect(78 + r() * 20, 0, 1.5, 256); c.fillRect(160 + r() * 24, 0, 1.5, 256)
    for (let i = 0; i < 90; i++) { const a = r() * 6.3, d = 100 + r() * 28; c.fillStyle = `rgba(30,16,6,${r() * .7})`; c.fillRect(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 1 + r() * 7, 1 + r() * 3) }
    c.lineWidth = .8; c.strokeStyle = 'rgba(32,18,8,.55)'
    for (let i = 0; i < 16; i++) { const x = 50 + r() * 156, y = 50 + r() * 156; c.beginPath(); c.moveTo(x, y); c.lineTo(x + r() * 30 - 15, y + r() * 12 - 6); c.stroke() }
    for (const [a, many] of [[2.3, 650], [.7, 350]]) for (let i = 0; i < many; i++) {
      const turn = a + (r() - .5) * 1.1, d = 84 + r() * r() * 44
      c.fillStyle = `rgba(230,222,200,${r() * .55})`; c.fillRect(128 + Math.cos(turn) * d, 128 + Math.sin(turn) * d, 1 + r() * 3, 1 + r() * 2)
    }
  })
}

type Coated = { top: T.Material, side: T.Material }
const coats = new Map<Coat, Coated>()
function coated(coat: Coat) {
  let m = coats.get(coat)
  if (!m) coats.set(coat, m = {
    top: new T.MeshStandardMaterial({ map: seatTop(coat), roughness: .55 }),
    side: new T.MeshStandardMaterial({ map: canvasMap(256, 256, c => wood(coat, c, 419)), roughness: .46 }),
  })
  return m
}

let made: Record<'bare' | 'end' | 'bamboo' | 'wire' | 'sacking' | 'cord', T.MeshStandardMaterial> | undefined
const fittings = () => made ??= {
  bare: new T.MeshStandardMaterial({ map: canvasMap(256, 256, c => wood('bare', c, 77)), roughness: .65 }),
  end: new T.MeshStandardMaterial({ color: '#2c1a0c', roughness: .8 }),
  bamboo: new T.MeshStandardMaterial({ color: '#a88a4e', roughness: .5 }),
  wire: new T.MeshStandardMaterial({ color: '#6c6258', roughness: .5, metalness: .5 }),
  sacking: new T.MeshStandardMaterial({ roughness: 1, map: canvasMap(128, 128, c => {
    const r = random(53)
    c.fillStyle = '#a4906a'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 128; i += 3) { c.fillStyle = 'rgba(64,48,28,.3)'; c.fillRect(i, 0, 1, 128); c.fillRect(0, i, 128, 1) }
    for (let i = 0; i < 260; i++) { c.fillStyle = r() < .5 ? 'rgba(232,224,204,.5)' : 'rgba(70,50,30,.3)'; c.fillRect(r() * 128, r() * 128, 1 + r() * 4, 1 + r() * 3) }
  }) }),
  cord: new T.MeshStandardMaterial({ color: '#b39a6c', roughness: .95 }),
}

// A point of the outline, a fraction t of the way round a superellipse.
function outline([a, b]: [number, number], power: number, t: number): [number, number] {
  const c = Math.cos(t * Math.PI * 2), s = Math.sin(t * Math.PI * 2)
  return [a * Math.sign(c) * Math.abs(c) ** (2 / power), b * Math.sign(s) * Math.abs(s) ** (2 / power)]
}

// Rings of that outline, each drawn in by 'inset' at height y. Running outwards it faces down, up its side it faces
// out, and back inwards it faces up. 'flat' lays the picture on from above; otherwise it wraps the edge.
function loft(half: [number, number], power: number, rings: [number, number][], flat = false) {
  const n = 56, position: number[] = [], uv: number[] = [], index: number[] = []
  rings.forEach(([inset, y], i) => {
    for (let k = 0; k <= n; k++) {
      const [x, z] = outline([Math.max(0, half[0] - inset), Math.max(0, half[1] - inset)], power, k / n)
      position.push(x, y, z)
      if (flat) uv.push(.5 + x / half[0] / 2, .5 - z / half[1] / 2)
      else uv.push(i / (rings.length - 1) * .25, k / n)
      if (i < rings.length - 1 && k < n) {
        const a = i * (n + 1) + k, c = a + n + 1
        index.push(a, c, a + 1, a + 1, c, c + 1)
      }
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

/** One of the seven stools; 'which' counts round them. */
export function workStool(which = 0) {
  const d = designs[which % designs.length], m = coated(d.coat), f = fittings(), r = random(which + 3)
  const g = new T.Group(), up = new T.Vector3(0, 1, 0), { half, power, high } = d
  const add = (geometry: T.BufferGeometry, material: T.Material) => {
    const mesh = new T.Mesh(geometry, material)
    g.add(mesh)
    return mesh
  }
  const tube = (points: T.Vector3[], radius: number, material: T.Material, closed = false) =>
    add(new T.TubeGeometry(new T.CatmullRomCurve3(points, closed), points.length * 6, radius, 5, closed), material)
  // A turned or squared length from a to b. profile: radius against the way along.
  const stick = (a: T.Vector3, b: T.Vector3, profile: [number, number][], material: T.Material) => {
    const long = a.distanceTo(b), thick = profile[Math.floor(profile.length / 2)][0] * 1.75
    const mesh = add(d.squared ? new T.BoxGeometry(thick, long, thick).translate(0, long / 2, 0)
      : new T.LatheGeometry(profile.map(([radius, t]) => new T.Vector2(radius, t * long)), 16), material)
    mesh.position.copy(a)
    mesh.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize())
    return mesh
  }

  // The seat: rounded arrises and a slight hollow.
  const under = high - .036, lip = .03
  add(loft(half, power, [[1, under], [.012, under], [.003, under + .006], [0, under + .017], [.002, high - .008],
    [.01, high - .001], [lip, high]]), m.side)
  const inner: [number, number] = [half[0] - lip, half[1] - lip]
  const dish = (s: number) => high - .004 * (1 - Math.min(1, s * s))
  add(loft(inner, power, [1, .85, .65, .45, .25, 0].map((s): [number, number] => [(1 - s) * Math.min(...inner), dish(s)]), true), m.top)

  const head = high - .03, corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]]
  const legs = corners.map(([x, z]) => [
    new T.Vector3(x * half[0] * .79, .002, z * half[1] * .79), new T.Vector3(x * half[0] * .5, head, z * half[1] * .5)])
  const on = (leg: number, h: number) => legs[leg][0].clone().lerp(legs[leg][1], h / head)
  for (const [a, b] of legs) {
    stick(a, b, [[0, 0], [.015, 0], [.018, .04], [.0165, .2], [.022, .5], [.02, .72], [.022, .76], [.0175, .82], [.019, 1]], m.side)
    // The foot blackened by a wet, floury floor.
    const fat = d.squared ? 1.22 : 1
    stick(a, a.clone().lerp(b, .045), [[0, 0], [.0158 * fat, .02], [.0188 * fat, .6], [.0182 * fat, 1]], f.end)
    // The wedged end of the leg showing in the seat, just proud of the hollow.
    const s = (Math.abs(b.x / inner[0]) ** power + Math.abs(b.z / inner[1]) ** power) ** (1 / power)
    const peg = add(new T.CircleGeometry(.0095, d.squared ? 4 : 12).rotateX(-Math.PI / 2), f.end)
    peg.position.set(b.x, dish(s) + .0009, b.z)
    peg.rotation.y = Math.PI / 4
  }
  const low = .095 + r() * .03, tall = low + .07 + r() * .015
  for (let i = 0; i < 4; i++) {
    const h = i % 2 ? tall : low, a = on(i, h), b = on((i + 1) % 4, h)
    // A broken side stretcher replaced with a length of bamboo, tied at both ends.
    if (d.repair === 'bamboo' && i === 1) {
      const rung = add(new T.CylinderGeometry(.0095, .0105, a.distanceTo(b) + .03, 10), f.bamboo)
      rung.position.copy(a).lerp(b, .5)
      rung.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize())
      for (const end of [a, b]) add(new T.TorusGeometry(.019, .0035, 5, 14).rotateX(Math.PI / 2), f.cord).position.copy(end)
      continue
    }
    // The front one is worn hollow and pale by heels.
    stick(a, b, [[.008, 0], [.011, .18], [i ? .012 : .0082, .5], [.011, .82], [.008, 1]], i ? m.side : f.bare)
  }

  if (d.repair === 'wire') {
    // A split across the seat, drawn together by two turns of wire twisted off at the side.
    tube([.98, .8, .62, .45, .3].map((s, i) => new T.Vector3(half[0] * s + .0002, s > .8 ? high + .0002 : dish(s / .8) + .0004,
      (i % 2 ? .006 : -.002) - .01)), .0009, f.end)
    for (const y of [under + .013, under + .021]) tube(Array.from({ length: 24 }, (_, k) => {
      const [x, z] = outline([half[0] + .0012, half[1] + .0012], power, k / 24)
      return new T.Vector3(x, y, z)
    }), .0017, f.wire, true)
    tube([new T.Vector3(.02, under + .017, half[1] + .001), new T.Vector3(.028, under + .014, half[1] + .009),
      new T.Vector3(.031, under - .004, half[1] + .006)], .0017, f.wire)
  }
  if (d.pad) {
    // A folded flour sack for a cushion, its corners tied down round the legs.
    const size: [number, number] = [.108, .096]
    add(loft(size, 4.5, [[1, high - .004], [.012, high - .002], [0, high + .006], [.006, high + .012], [.03, high + .015], [1, high + .012]]), f.sacking)
    for (const [x, z] of corners) tube([new T.Vector3(x * .08, high + .011, z * .072), new T.Vector3(x * .112, high + .002, z * .102),
      new T.Vector3(x * .112, under - .006, z * .104), new T.Vector3(x * .09, under - .03, z * .09),
      new T.Vector3(x * .098, under - .075 - r() * .03, z * .112)], .0024, f.cord)
  }
  g.rotation.y = (r() - .5) * (d.power === 2 ? .9 : .4)
  return g
}
