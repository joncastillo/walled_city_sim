import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A barred opening in the wall onto the space under a stair, after moma96: a black steel frame with one upright and
// two cross bars, the mottled wall of the stair behind it, a handrail falling to the right, stored things in the dark
// below and pale rags caught at the top. The wall behind is solid, so the whole depth stands in front of it, within
// the frame. It faces +z, stands on y = 0 and is centred on x = 0.
export function barredOpening({ width = .6, height = 1.8, sill = .1, seed = 96 } = {}) {
  const g = new T.Group(), r = random(seed)
  const top = sill + height, half = width / 2
  const steel = new T.MeshStandardMaterial({ color: '#1c1a1b', roughness: .48, metalness: .55 })
  const rust = new T.MeshStandardMaterial({ color: '#4a2d20', roughness: .7, metalness: .3 })

  // The wall seen through the bars: old limewash gone grey-green, darkening to the foot under the stair.
  const map = canvasMap(256, 768, c => {
    const q = random(seed + 1)
    c.fillStyle = '#9aa39a'; c.fillRect(0, 0, 256, 768)
    for (let i = 0; i < 260; i++) {
      const x = q() * 256, y = q() * 768, R = 4 + q() * q() * 52, f = c.createRadialGradient(x, y, 0, x, y, R)
      f.addColorStop(0, ['rgba(58,66,50,.34)', 'rgba(214,218,204,.3)', 'rgba(92,80,58,.26)'][i % 3]); f.addColorStop(1, 'rgba(120,130,110,0)')
      c.fillStyle = f; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < 3600; i++) { c.fillStyle = i % 3 ? 'rgba(40,44,34,.35)' : 'rgba(232,234,222,.3)'; c.beginPath(); c.arc(q() * 256, q() * 768, .4 + q() * q() * 2.4, 0, 7); c.fill() }
    for (let i = 0; i < 40; i++) { const x = q() * 256, y = q() * 400, long = 40 + q() * 260, f = c.createLinearGradient(0, y, 0, y + long); f.addColorStop(0, 'rgba(48,44,26,.32)'); f.addColorStop(1, 'rgba(48,44,26,0)'); c.fillStyle = f; c.fillRect(x, y, 1 + q() * 5, long) }
    const dark = c.createLinearGradient(0, 420, 0, 640)
    dark.addColorStop(0, 'rgba(10,8,10,0)'); dark.addColorStop(1, 'rgba(10,8,10,.93)')
    c.fillStyle = dark; c.fillRect(0, 420, 256, 348)
  })
  const back = new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.5, roughness: .92, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .2 }))
  back.position.set(0, sill + height / 2, .004); g.add(back)

  // Stored things under the window: stacked tins, a crate end and short lengths of pipe.
  const junk = ['#1d1a1c', '#2a2326', '#33241e', '#232830'].map(color => new T.MeshStandardMaterial({ color, roughness: .65, metalness: .3 }))
  for (const [x, w, h, m] of [[-.17, .2, .25, 0], [.04, .17, .17, 2], [.2, .14, .34, 1]] as const) box(g, [x, sill + h / 2, .025], [w, h, .026], junk[m])
  for (let i = 0; i < 3; i++) {
    const tin = new T.Mesh(new T.CylinderGeometry(.028, .028, .09 + i * .02, 14), junk[(i + 1) % 4])
    tin.position.set(-.22 + i * .065, sill + .296 + i * .01, .036); g.add(tin)
  }
  for (const [x, lean, long] of [[-.02, .04, .62], [.11, -.04, .5], [.17, .02, .72]]) rod(g, [x, sill, .045], [x + lean, sill + long, .045], .006, junk[3], 8)

  // The handrail of the stair behind, falling to the right across the wall, on two stubs.
  const at = (x: number) => sill + height * .5 - (x + half) * .66
  rod(g, [-half, at(-half), .02], [half, at(half), .02], .015, steel, 12)
  for (const x of [-half * .6, half * .55]) rod(g, [x, at(x) - .004, .002], [x, at(x) - .004, .012], .007, rust, 8)

  // The frame stands proud of the wall; the upright passes in front of the cross bars.
  for (const s of [-1, 1]) box(g, [s * (half + .024), sill + height / 2, .041], [.048, height, .082], steel)
  box(g, [0, top + .026, .044], [width + .1, .05, .088], steel)
  box(g, [0, sill - .026, .048], [width + .12, .05, .096], steel)
  for (const y of [sill + height * .79, sill + height * .34]) box(g, [0, y, .06], [width + .004, .042, .014], steel)
  box(g, [.012, sill + height / 2, .074], [.03, height, .012], steel)
  for (const y of [sill + height * .79, sill + height * .34]) for (const x of [-half + .02, .012, half - .02]) rod(g, [x, y, .079 - (x === .012 ? 0 : .013)], [x, y, .087 - (x === .012 ? 0 : .013)], .008, rust, 8)

  // Pale torn cloth caught on the head of the frame, hanging in ragged tails.
  const cloth = ['#c9c6ba', '#aaa89c', '#d6d2c4'].map(color => new T.MeshStandardMaterial({ color, roughness: .95, side: T.DoubleSide }))
  for (const [x, wide, long, z] of [[-.2, .1, .15, .094], [-.11, .07, .09, .098], [.14, .13, .07, .092], [.23, .06, .12, .097]]) {
    const piece = new T.PlaneGeometry(wide, long, 6, 8), p = piece.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = .5 - p.getY(i) / long
      p.setXYZ(i, u * (1 - v * .45), p.getY(i) - (v > .99 ? r() * long * .4 : 0), Math.sin(u * 140 + x * 30) * .005 * (.3 + v))
    }
    piece.computeVertexNormals()
    const rag = new T.Mesh(piece, cloth[Math.floor(r() * 3)])
    rag.position.set(x, top + .03 - long / 2, z); g.add(rag)
  }
  const knot: XYZ[] = [[-.25, top + .02, .092], [-.16, top + .045, .096], [-.08, top + .015, .092]]
  wire(g, knot, .006, cloth[1])
  return g
}
