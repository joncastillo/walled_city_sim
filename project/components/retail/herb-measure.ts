import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../materials/canvas-map'

// A square of wrapping paper with a weighed measure of dried herbs. Metres, origin at the centre of the underside.
let shared: ReturnType<typeof parts> | undefined

function parts() {
  const r = random(5)
  const map = canvasMap(256, 256, c => {
    c.fillStyle = '#b79c68'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = i % 2 ? '#8f764826' : '#dcc89730'
      c.fillRect(r() * 256, r() * 256, 1 + r() * 7, 1)
    }
    // The paper was folded in three each way before it was opened out.
    for (const at of [85, 171]) {
      c.fillStyle = '#7a62383a'
      c.fillRect(at, 0, 2, 256); c.fillRect(0, at, 256, 2)
      c.fillStyle = '#eddcae55'
      c.fillRect(at + 2, 0, 2, 256); c.fillRect(0, at + 2, 256, 2)
    }
  })
  const paper = new T.PlaneGeometry(.17, .17, 12, 12).rotateX(-Math.PI / 2)
  const at = paper.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i) / .085, z = at.getZ(i) / .085
    // Corners lift and the folds leave shallow ridges.
    at.setY(i, .011 * (x * x * z * z) + .003 * Math.max(0, Math.abs(x) - .5) + .0022 * Math.max(0, 1 - Math.abs(Math.abs(z) - .34) * 4))
  }
  paper.computeVertexNormals()
  const lambert = (color: string) => new T.MeshLambertMaterial({ color })
  return {
    sheet: new T.MeshLambertMaterial({ map, side: T.DoubleSide }), paper,
    twig: new T.CylinderGeometry(.5, .38, 1, 7).rotateZ(Math.PI / 2),
    slice: new T.CylinderGeometry(.5, .5, 1, 11),
    berry: new T.SphereGeometry(.5, 8, 6),
    bark: ['#6b4a26', '#8a6a35', '#4d3a20'].map(lambert),
    cut: lambert('#c9a86e'), rind: lambert('#8a6134'), red: lambert('#8e2a18'),
  }
}

export function herbMeasure(seed: number) {
  const p = shared ??= parts(), r = random(seed), g = new T.Group()
  g.add(new T.Mesh(p.paper, p.sheet))
  for (let i = 0; i < 74; i++) {
    const a = r() * 6.3, d = r() ** .6 * .05, heap = .019 * (1 - d / .052)
    const kind = i % 7 === 0 ? 'slice' : i % 11 === 1 ? 'berry' : 'twig'
    const piece = new T.Mesh(p[kind], kind === 'slice' ? (i % 2 ? p.cut : p.rind) : kind === 'berry' ? p.red : p.bark[i % 3])
    piece.position.set(Math.cos(a) * d, .004 + r() * heap, Math.sin(a) * d)
    if (kind === 'slice') piece.scale.set(.012 + r() * .009, .0028, .009 + r() * .006)
    else if (kind === 'berry') piece.scale.set(.011, .0065, .0065)
    else piece.scale.set(.012 + r() * .024, .0035 + r() * .0022, .0035 + r() * .0022)
    piece.rotation.set((r() - .5) * .7, r() * 6.3, (r() - .5) * .7)
    g.add(piece)
  }
  return g
}
