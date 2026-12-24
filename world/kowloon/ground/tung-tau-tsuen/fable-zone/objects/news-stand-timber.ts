import * as T from 'three'
import { random } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { brush, cellOf, collector, metal, type Cell, type P3, type Parts } from './double-decker-bus-kit'

// The stand's rough materials on one sheet (weathered deal, old green paint, two faded canvases, carton, stone, a
// rusty tin and concrete), the timbers cut from it, and the umbrella. Metres.
export const sheet = {
  deal: cellOf(0, 0, 256, 256, 512), green: cellOf(256, 0, 256, 256, 512), red: cellOf(0, 256, 128, 256, 512), white: cellOf(128, 256, 128, 256, 512),
  carton: cellOf(256, 256, 128, 128, 512), stone: cellOf(384, 256, 128, 128, 512), tin: cellOf(256, 384, 128, 128, 512), concrete: cellOf(384, 384, 128, 128, 512),
}

export function rough() {
  const map = canvasMap(512, 512, c => {
    const b = brush(c, 7703)
    // Deal gone grey outdoors: long grain, checks, knots and dirt from hands.
    const wood = (x: number, ground: string, dark: string) => {
      b.fill(ground, x, 0, 256, 256)
      for (let y = 0; y < 256; y += 1) b.fill('rgba(' + dark + ',' + (b.r() * .22) + ')', x, y, 256, 1)
      for (let i = 0; i < 90; i++) b.fill('rgba(' + dark + ',' + (.2 + b.r() * .35) + ')', x + b.r() * 230, b.r() * 256, 10 + b.r() * 70, 1)
      for (let i = 0; i < 5; i++) { const kx = x + 20 + b.r() * 216, ky = b.r() * 256; b.blot(dark, kx, ky, 7, 4, .7); c.strokeStyle = 'rgba(' + dark + ',.3)'; c.beginPath(); c.ellipse(kx, ky, 12, 6, 0, 0, 7); c.stroke() }
      for (let i = 0; i < 12; i++) b.blot('40,34,26', x + b.r() * 256, b.r() * 256, 20 + b.r() * 30, 8 + b.r() * 14, .12)
    }
    wood(0, '#9a8a70', '58,46,32')
    wood(256, '#4f6a54', '30,38,30')
    // The green paint has flaked to bare wood in long patches.
    for (let i = 0; i < 60; i++) b.fill('rgba(140,124,98,' + (.4 + b.r() * .5) + ')', 256 + b.r() * 240, b.r() * 256, 6 + b.r() * 40, 1 + b.r() * 3)
    // Umbrella canvas, one gore of each colour: bleached most toward the crown, with seams, mildew and water marks.
    for (const [x, ground] of [[0, '#b4584a'], [128, '#d8d0b8']] as const) {
      b.fill(ground, x, 256, 128, 256)
      const sun = c.createLinearGradient(0, 256, 0, 512)
      sun.addColorStop(0, 'rgba(226,214,190,.62)'); sun.addColorStop(.6, 'rgba(226,214,190,.28)'); sun.addColorStop(1, 'rgba(226,214,190,.05)')
      c.fillStyle = sun; c.fillRect(x, 256, 128, 256)
      for (let y = 256; y < 512; y += 2) b.fill('rgba(60,50,40,' + (b.r() * .07) + ')', x, y, 128, 1)
      for (let i = 0; i < 26; i++) b.blot('70,66,50', x + b.r() * 128, 256 + b.r() * 256, 5 + b.r() * 16, 4 + b.r() * 12, .16)
      b.streaks('80,70,54', 40, x, 256, 128, 250, .14)
      b.fill('rgba(50,40,32,.3)', x, 256, 2, 256); b.fill('rgba(50,40,32,.3)', x + 126, 256, 2, 256); b.fill('rgba(50,40,32,.25)', x, 506, 128, 2)
    }
    b.fill('#b0905e', 256, 256, 128, 128); for (let y = 258; y < 384; y += 5) b.fill('rgba(90,66,36,.25)', 256, y, 128, 1); b.flecks('rgba(70,50,30,.2)', 200, 256, 256, 128, 128, 4, 2)
    b.fill('#7d7b74', 384, 256, 128, 128); for (let i = 0; i < 40; i++) b.blot(b.r() < .5 ? '50,50,48' : '170,168,158', 384 + b.r() * 128, 256 + b.r() * 128, 4 + b.r() * 14, 4 + b.r() * 10, .25)
    b.fill('#6d6f66', 256, 384, 128, 128); for (let i = 0; i < 50; i++) b.blot('122,60,24', 256 + b.r() * 128, 384 + b.r() * 128, 4 + b.r() * 14, 4 + b.r() * 14, .5); b.streaks('100,48,20', 30, 256, 384, 128, 80, .5)
    b.fill('#99968c', 384, 384, 128, 128); b.flecks('rgba(60,58,52,.35)', 500, 384, 384, 128, 128, 2, 2); b.flecks('rgba(210,206,196,.3)', 300, 384, 384, 128, 128, 2, 2)
  })
  return new T.MeshStandardMaterial({ map, roughness: .9, side: T.DoubleSide, vertexColors: true })
}

// A sawn timber from a to b, its grain running along it. Each takes its own stretch of the sheet.
let cut = 0
export function timber(k: Parts, m: T.Material, a: P3, b: P3, wide: number, deep: number, cell: Cell = sheet.deal, color?: string) {
  const from = new T.Vector3(...a), way = new T.Vector3(...b).sub(from), long = way.length(), r = random(++cut * 7919)
  const g = new T.BoxGeometry(wide, long, deep).translate(0, long / 2, 0), at = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv
  const span = Math.min(.92, long / 1.3), off = r() * (1 - span), band = Math.min(.5, Math.max(wide, deep) / .4), lane = r() * (1 - band)
  for (let i = 0; i < at.count; i++) {
    const end = Math.abs(n.getY(i)) > .5
    const along = end ? (at.getZ(i) / deep + .5) * .04 : at.getY(i) / long
    const across = Math.abs(n.getX(i)) > .5 ? at.getZ(i) / deep + .5 : at.getX(i) / wide + .5
    uv.setXY(i, cell[0] + (off + along * span) * (cell[2] - cell[0]), cell[1] + (lane + across * band) * (cell[3] - cell[1]))
  }
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.normalize()))
  k.add(g, m, { at: a, color })
}

// A big market umbrella, built about the joint where its top half tilts: eight gores of faded canvas, alternately
// red and white, a scalloped valance, steel ribs and stretchers, and the upper pole down to the joint.
export function umbrella(m: T.Material, radius = .92) {
  const k = collector(), ribs = 8, drop = .34, rise = .55, steps = 5, STEEL = '#8b8d88'
  const at = (i: number, t: number, low = 0): P3 => {
    const a = i / ribs * Math.PI * 2
    return [Math.cos(a) * radius * t, rise - drop * t ** 1.7 - low, Math.sin(a) * radius * t]
  }
  for (let i = 0; i < ribs; i++) {
    const cell = i % 2 ? sheet.white : sheet.red, [u0, v0, u1, v1] = cell
    const uvAt = (side: number, t: number): [number, number] => [(u0 + u1) / 2 + (side - .5) * (u1 - u0) * (.08 + .9 * t), v1 - (v1 - v0) * t * .86]
    for (let s = 0; s < steps; s++) {
      const t0 = s / steps, t1 = (s + 1) / steps
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute([at(i, t0), at(i, t1), at(i + 1, t1), at(i, t0), at(i + 1, t1), at(i + 1, t0)].flat(), 3))
      g.setAttribute('uv', new T.Float32BufferAttribute([uvAt(0, t0), uvAt(0, t1), uvAt(1, t1), uvAt(0, t0), uvAt(1, t1), uvAt(1, t0)].flat(), 2))
      g.computeVertexNormals()
      k.add(g, m)
    }
    // The valance hangs from the rim in a shallow scallop and flares a little.
    const p = new T.Vector3(...at(i, 1)), q = new T.Vector3(...at(i + 1, 1)), parts = 4
    for (let s = 0; s < parts; s++) {
      const f0 = s / parts, f1 = (s + 1) / parts
      const edge = (f: number, hang: number): P3 => { const v = p.clone().lerp(q, f); const out = v.clone().setY(0).normalize().multiplyScalar(hang * .15); return [v.x + out.x, v.y - hang, v.z + out.z] }
      const hang = (f: number) => .1 + .035 * Math.sin(f * Math.PI)
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute([edge(f0, 0), edge(f0, hang(f0)), edge(f1, hang(f1)), edge(f0, 0), edge(f1, hang(f1)), edge(f1, 0)].flat(), 3))
      const uvs = ([f, low]: [number, number]): [number, number] => [u0 + (u1 - u0) * (.04 + .92 * f), v0 + (v1 - v0) * (.14 - low * .12)]
      g.setAttribute('uv', new T.Float32BufferAttribute(([[f0, 0], [f0, 1], [f1, 1], [f0, 0], [f1, 1], [f1, 0]] as [number, number][]).flatMap(uvs), 2))
      g.computeVertexNormals()
      k.add(g, m)
    }
    // A rib under each seam and a stretcher up to it from the runner on the pole.
    k.pipe(metal(), [0, .34, .67, 1].map(t => at(i, t, .008)), .005, { color: STEEL, sides: 4 })
    k.rod(metal(), [0, rise - .38, 0], at(i, .52, .012), .004, { color: STEEL, sides: 4 })
    k.add(new T.SphereGeometry(.009, 6, 4), metal(), { at: at(i, 1, .004), color: STEEL })
  }
  k.rod(metal(), [0, 0, 0], [0, rise + .02, 0], .016, { color: STEEL, sides: 8 })
  k.rod(metal(), [0, rise - .42, 0], [0, rise - .34, 0], .026, { color: '#6d6f6a', sides: 8 })
  k.add(new T.ConeGeometry(.05, .05, 8), m, { at: [0, rise + .03, 0], cell: sheet.red })
  k.rod(metal(), [0, rise + .04, 0], [0, rise + .1, 0], .008, { color: STEEL, sides: 6 })
  return k.done('umbrella')
}
