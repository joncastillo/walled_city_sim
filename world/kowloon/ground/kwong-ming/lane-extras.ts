import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { about } from '../../../../engine/tag'
import { paintedMap } from '../../../../materials/painted'
import { canvasMap } from '../../../../materials/canvas-map'

// Small things that tie the lane's wires and openings to their walls: porcelain insulators on iron eyes, rags and
// bag scraps caught in the knots, and the screwed frame of the wall vent with its rust. Inferred from period lanes.
const porcelain = new T.MeshStandardMaterial({ color: '#cfccc0', roughness: .25 })
const iron = new T.MeshStandardMaterial({ color: '#4a3326', roughness: .7, metalness: .4 })

function insulator(g: T.Object3D, x: number, y: number, z: number, out: number) {
  rod(g, [x, y, z], [x + out * .07, y, z], .007, iron, 6)
  const points = [[0, -.035], [.017, -.033], [.024, -.018], [.014, -.008], [.026, .006], [.022, .022], [.01, .035], [0, .036]]
  const pot = new T.Mesh(new T.LatheGeometry(points.map(([r, h]) => new T.Vector2(r, h)), 12), porcelain)
  pot.position.set(x + out * .07, y + .015, z)
  g.add(pot)
  box(g, [x + out * .006, y, z], [.012, .07, .035], iron)
}

// A scrap of cloth or polythene snagged over a wire, hanging in two folds.
function scrap(g: T.Object3D, x: number, y: number, z: number, color: string, r: () => number) {
  const w = .06 + r() * .09, h = .1 + r() * .14
  const shape = new T.PlaneGeometry(w, h, 4, 5), p = shape.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / w, v = .5 - p.getY(i) / h
    p.setXYZ(i, p.getX(i) * (1 - v * .45), p.getY(i) - Math.abs(u) * v * .05, Math.sin(u * 9 + v * 4) * .016 * v)
  }
  shape.computeVertexNormals()
  const m = new T.Mesh(shape, new T.MeshStandardMaterial({ color, bumpMap: paintedMap('wornenamel', 'color'), roughness: .9, side: T.DoubleSide }))
  m.position.set(x, y - h / 2, z)
  m.rotation.y = (r() - .5) * 1.2
  g.add(m)
}

function ventFrame(g: T.Object3D) {
  const paint = new T.MeshStandardMaterial({ bumpMap: paintedMap('wornenamel', 'color'), color: '#7a7466', roughness: .7, metalness: .2 })
  const x = -2.128, y = 1.78, z = -27.235
  for (const s of [-1, 1]) {
    box(g, [x, y + s * .235, z], [.022, .032, .48], paint)
    box(g, [x, y, z + s * .225], [.022, .44, .032], paint)
    for (const e of [-1, 1]) rod(g, [x + .009, y + s * .235, z + e * .2], [x + .018, y + s * .235, z + e * .2], .008, iron, 6)
  }
  const stain = new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: 1, map: canvasMap(128, 128, c => {
    const r = random(2726)
    for (let i = 0; i < 22; i++) {
      const sx = 8 + r() * 112, len = 20 + r() * 100, run = c.createLinearGradient(0, 0, 0, len)
      run.addColorStop(0, 'rgba(96,52,22,' + (.3 + r() * .45) + ')'); run.addColorStop(1, 'rgba(96,52,22,0)')
      c.fillStyle = run; c.fillRect(sx, 0, 1 + r() * 5, len)
    }
  }) })
  const drip = new T.Mesh(new T.PlaneGeometry(.46, .34), stain)
  drip.position.set(x - .006, y - .42, z)
  drip.rotation.y = Math.PI / 2
  g.add(drip)
}

export function laneExtras(g: T.Group) {
  const r = random(2024)
  // Insulators where each bundle comes down, and along the walls beside the worst knots.
  about(g, 'lane-wire-drops', () => {
    for (const [side, x, z] of [[-1, 1.31, -11.9], [1, 1.31, 4.2], [1, .72, -4.4], [-1, 1.31, -9.72], [-1, .78, .36], [1, 1.31, -7.64]])
      for (const [dy, dz] of [[2.66, .1], [2.5, -.12]]) insulator(g, side * x, dy, z + dz, -side)
  })
  about(g, 'lane-wire-knots', () => {
    for (const z of [7.1, -10.2, -8, -11.2]) {
      for (const side of [-1, 1]) for (let i = 0; i < 3; i++) insulator(g, side * 1.46, 2.72 + i * .19, z + side * .16, -side)
      for (let i = 0; i < 4; i++) scrap(g, (r() - .5) * 2, 2.72 + r() * .3, z + (r() - .5) * .9, ['#8d8672', '#6b3a34', '#3f5468', '#a8a89c'][i], r)
    }
  })
  about(g, 'lane-wall-vent', () => ventFrame(g))
}
