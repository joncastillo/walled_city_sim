import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// The round pressed fan cover of the fan cage (P42): one swaged sheet with open hooded air louvres. It faces +z, its
// middle at the origin; the flange is at z = 0 and nothing stands further out than `fanCoverDepth`.
export const fanCoverDepth = .112

const LOUVRES = 20, INNER = .59, OUTER = .875

export function fanCover(R: number, rusty: T.Material) {
  const o = new T.Group()
  const face = canvasMap(1024, 1024, c => {
    const q = random(4202)
    c.scale(2, 2)
    c.fillStyle = '#cdbab0'; c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 220; i++) { const x = q() * 512, y = q() * 512, s = 8 + q() * q() * 90, g = c.createRadialGradient(x, y, 0, x, y, s); g.addColorStop(0, ['rgba(128,92,78,.26)', 'rgba(240,228,220,.36)', 'rgba(96,104,100,.2)'][i % 3]); g.addColorStop(1, 'rgba(190,170,160,0)'); c.fillStyle = g; c.fillRect(x - s, y - s, s * 2, s * 2) }
    // Each swaged step catches light on its upper side and holds dirt below.
    for (const s of [232, 226, 148, 134, 74, 30]) for (const [shift, tone, wide] of [[-3, 'rgba(255,244,232,.24)', 4], [4, 'rgba(66,42,32,.26)', 7]] as const) { c.strokeStyle = tone; c.lineWidth = wide; c.beginPath(); c.arc(256 + shift * .7, 256 + shift, s, 0, 7); c.stroke() }
    // Soot and rust weep downward from every louvre. Canvas y runs down, the cover's y runs up.
    for (let k = 0; k < LOUVRES; k++) {
      const a = k / LOUVRES * Math.PI * 2, x = 256 + Math.cos(a) * 256 * .73, y = 256 - Math.sin(a) * 256 * .73
      for (let i = 0; i < 4; i++) { const dx = x + (q() - .5) * 30, len = 14 + q() * 46, g = c.createLinearGradient(0, y, 0, y + len); g.addColorStop(0, i % 2 ? 'rgba(92,52,30,.6)' : 'rgba(40,32,28,.45)'); g.addColorStop(1, 'rgba(92,52,30,0)'); c.fillStyle = g; c.fillRect(dx, y, 1.5 + q() * 4, len) }
    }
    // Each hood: dirt packed round its pressed root, paint rubbed pale along its crown, and grime blown out of the
    // mouth, heavier on some than others. These keep the hood's body legible from the road, not just its dark slot.
    for (let k = 0; k < LOUVRES; k++) {
      c.save(); c.translate(256, 256); c.rotate(-(k / LOUVRES * Math.PI * 2 + .08)); c.translate(256 * .732, 0)
      const soft = (y: number, long: number, wide: number, rgb: string, alpha: number) => {
        c.save(); c.translate(0, y); c.scale(long / wide, 1)
        const g = c.createRadialGradient(0, 0, wide * .2, 0, 0, wide); g.addColorStop(0, `rgba(${rgb},${alpha})`); g.addColorStop(1, `rgba(${rgb},0)`)
        c.fillStyle = g; c.fillRect(-wide, -wide, wide * 2, wide * 2); c.restore()
      }
      soft(26, 46, 12, '82,58,44', .4 + q() * .2)
      soft(6, 34, 13, '255,246,236', .35 + q() * .3)
      soft(-18, 42, 11, '48,32,24', .3 + q() * .4)
      c.restore()
    }
    // Paint lifted to rust in torn patches with a tan stain round each, mostly at the flange and low down.
    const torn = (x: number, y: number, size: number, tone: string) => {
      c.fillStyle = tone; c.beginPath()
      for (let k = 0; k < 13; k++) { const t = k / 13 * Math.PI * 2, d = size * (.3 + q() * .9); c[k ? 'lineTo' : 'moveTo'](x + Math.cos(t) * d, y + Math.sin(t) * d * .7) }
      c.fill()
    }
    for (let i = 0; i < 46; i++) {
      const a = q() * Math.PI * 2, far = i % 3 ? 228 + q() * 28 : q() * 230, x = 256 + Math.cos(a) * far, y = 256 + Math.abs(Math.sin(a)) * far * (i % 2 ? 1 : -.6)
      const size = 1.5 + q() * q() * 11
      torn(x, y, size * 1.8, 'rgba(150,96,56,.22)'); torn(x, y, size, 'rgba(112,58,28,.78)'); torn(x + size * .2, y, size * .5, 'rgba(62,34,22,.8)')
      for (let k = 0; k < 6; k++) torn(x + (q() - .5) * size * 5, y + q() * size * 3, .5 + q() * 1.6, 'rgba(120,66,32,.7)')
    }
    for (let i = 0; i < 2600; i++) { c.fillStyle = i % 3 ? 'rgba(96,70,56,.22)' : 'rgba(255,244,236,.2)'; c.beginPath(); c.arc(q() * 512, q() * 512, .4 + q() * q() * 1.4, 0, 7); c.fill() }
    // Old scratches from handling, and two long runs of rust from the top of the flange where the tie chafes.
    for (let i = 0; i < 70; i++) { const x = q() * 512, y = q() * 512; c.strokeStyle = i % 2 ? 'rgba(255,246,238,.35)' : 'rgba(86,62,48,.35)'; c.lineWidth = .6 + q(); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + q() * 20 - 10, y + q() * 12, x + q() * 44 - 22, y + q() * 22 - 11); c.stroke() }
    for (const [x, len] of [[249, 150], [268, 95]]) { const g = c.createLinearGradient(0, 24, 0, 24 + len); g.addColorStop(0, 'rgba(116,62,30,.6)'); g.addColorStop(1, 'rgba(116,62,30,0)'); c.fillStyle = g; c.fillRect(x, 24, 5, len) }
  })
  const skin = new T.MeshStandardMaterial({ map: face, bumpMap: face, bumpScale: 1, emissive: '#ffffff', emissiveMap: face, emissiveIntensity: .12, roughness: .55, metalness: .25, side: T.DoubleSide })
  // Bare, rubbed metal along the pressed edges.
  const edgeFinish = new T.MeshStandardMaterial({ color: '#b3a196', emissive: '#3a302a', emissiveIntensity: .2, roughness: .45, metalness: .4 })
  // Flange, rolled step, a flat ring for the louvres, a shallow dome with swaged rings and a boss at the hub.
  const profile = [[1, -.004], [1, .012], [.965, .019], [.93, .012], [.91, .008], [.89, .029], [OUTER, .031], [INNER, .05], [.555, .064], [.51, .054], [.34, .07], [.3, .082], [.26, .072], [.14, .075], [.11, .098], [.001, .102]]
  const dome = new T.LatheGeometry(profile.map(([a, b]) => new T.Vector2(a * R, b)), 80).rotateX(Math.PI / 2)
  const at = dome.attributes.position, uv = dome.attributes.uv
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / R / 2 + .5, at.getY(i) / R / 2 + .5)
  o.add(new T.Mesh(dome, skin))

  // Louvres pressed out of the ring: each sheet is slit and drawn up into a rounded hood, hinged flush on one side.
  // Its rolled lip stands clear and stops short of the far edge of the slot, so the open mouth shows from the front.
  const hoods: number[] = [], hoodUv: number[] = [], hoodIndex: number[] = [], mouths: number[] = [], mouthIndex: number[] = []
  const U = 14, V = 7, wide = R * .15, high = .027
  // Height of the flat ring under a point at this distance from the hub.
  const ring = (far: number) => .05 - (far / R - INNER) / (OUTER - INNER) * .019
  const r = random(4205)
  for (let k = 0; k < LOUVRES; k++) {
    const a = k / LOUVRES * Math.PI * 2 + .08, c = Math.cos(a), s = Math.sin(a)
    // Hand-fed through the press: no two lifted quite alike.
    const lift = high * (.85 + r() * .3)
    const spot = (u: number, across: number, up: number) => {
      const far = R * (INNER + .006 + u * (OUTER - INNER - .012))
      return [c * far - s * across, s * far + c * across, ring(Math.hypot(far, across)) + up]
    }
    const bow = (u: number) => Math.sin(Math.PI * u) ** .5
    const point = (u: number, v: number) => spot(u, wide * (-.62 + v * .8) * (.35 + .65 * bow(u)), .001 + lift * bow(u) * Math.sin(v * Math.PI / 2))
    const first = hoods.length / 3, gap = mouths.length / 3, lip: XYZ[] = []
    for (let i = 0; i <= U; i++) {
      const u = i / U
      for (let j = 0; j <= V; j++) { const p = point(u, j / V); hoods.push(...p); hoodUv.push(p[0] / R / 2 + .5, p[1] / R / 2 + .5) }
      const edge = point(u, 1), spread = .35 + .65 * bow(u)
      lip.push(edge as XYZ)
      // The dark under the hood: down from the lip, then across the slot to its far edge.
      mouths.push(...edge, ...spot(u, wide * .18 * spread, .0009), ...spot(u, wide * (.18 * spread + .26 * bow(u)), .0009))
    }
    for (let i = 0; i < U; i++) {
      for (let j = 0; j < V; j++) { const n = first + i * (V + 1) + j; hoodIndex.push(n, n + V + 1, n + 1, n + 1, n + V + 1, n + V + 2) }
      for (const j of [0, 1]) { const n = gap + i * 3 + j; mouthIndex.push(n, n + 1, n + 3, n + 3, n + 1, n + 4) }
    }
    wire(o, lip.slice(1, -1), .0019, edgeFinish)
  }
  const shape = (points: number[], index: number[], coords?: number[]) => {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(coords ?? new Array(points.length / 3 * 2).fill(0), 2))
    g.setIndex(index); g.computeVertexNormals()
    return g
  }
  o.add(new T.Mesh(shape(hoods, hoodIndex, hoodUv), skin))
  o.add(new T.Mesh(shape(mouths, mouthIndex), new T.MeshStandardMaterial({ color: '#231914', roughness: 1, side: T.DoubleSide })))

  // Hub: a washer and a domed nut.
  rod(o, [0, 0, .1], [0, 0, .105], .032, rusty, 20)
  const nut = new T.Mesh(new T.SphereGeometry(.018, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), rusty)
  nut.scale.z = .35; nut.position.z = .1055; o.add(nut)
  // Screw heads round the flange, each slotted.
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * Math.PI * 2 + .2, x = Math.cos(a) * R * .965, y = Math.sin(a) * R * .965
    rod(o, [x, y, .018], [x, y, .027], .01, rusty, 10)
    box(o, [x, y, .0285], [.015, .003, .001], '#1c1412').rotation.z = a * 2.3
  }
  return o
}
