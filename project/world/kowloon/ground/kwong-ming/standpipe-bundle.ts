import * as T from 'three'
import { rod, wire, type XYZ } from '../../../../../engine/objects'
import { tag } from '../../../../../engine/tag'
import { aged } from '../../../../materials/oxidation'
import { hose } from '../../../../components/plumbing/rubber-hose'
import { torn } from './standpipe-scraps'

// study-14: what shows on the front of the hose fall: flat grey-pink cables, a yellowed U loop, a red run with
// its pink tie, twisted wire, a taped connector, a flat cream hose with its clip and a long cane.
const front = -.065

// A flat sheathed cable or lay-flat hose: a tube pressed thin from front to back.
function flat(g: T.Group, points: [number, number][], z: number, width: number, tone: string) {
  const [mesh] = hose(g, points.map(([x, y]) => [x, y, z] as XYZ), width / 2, tone)
  const at = mesh.geometry.attributes.position
  for (let i = 0; i < at.count; i++) at.setZ(i, z + (at.getZ(i) - z) * .42)
  mesh.geometry.computeVertexNormals()
  tag(mesh, 'lane-hoses')
}

export function standpipeBundle(g: T.Group) {
  const steel = aged('#8b8a80')
  const run = (points: XYZ[], radius: number, tone: string, joint = 0) => {
    for (const part of hose(g, points, radius, tone, { joint })) tag(part, 'lane-hoses')
  }
  const ring = (at: XYZ, radius: number, thick: number, material: T.Material, tilt = 0) => {
    const mesh = new T.Mesh(new T.TorusGeometry(radius, thick, 6, 20), material)
    mesh.position.set(...at)
    mesh.rotation.set(Math.PI / 2, tilt, 0)
    g.add(mesh)
  }
  // Pink-grey sheathed cables off the rack, side by side.
  for (const [i, tone] of ['#9c7f7a', '#8d8581', '#a88a80', '#7f7672'].entries()) {
    const x = -.34 - i * .03
    flat(g, [[x + .12, 3.16], [x + .03, 2.3], [x - .03, 1.82], [x - .01, 1.45], [x - .1, 1.05], [x - .07, .7]], front + .025 + i * .001, .022, tone)
  }
  // The yellowed loop: down, round and back up.
  run([[-.4, 3.17, front - .02], [-.43, 2.1, front - .015], [-.45, 1.28, front], [-.46, .98, front - .005], [-.52, .9, front - .01],
    [-.59, .99, front - .005], [-.6, 1.3, front], [-.66, 2.0, front + .02], [-.72, 3.17, front]], .0125, '#a89255')
  // A red run with a scrap of pink cloth knotted round it.
  run([[-.5, 3.17, front], [-.58, 2.2, front - .02], [-.54, 1.5, front - .035], [-.56, 1.17, front - .04], [-.63, .72, front - .03], [-.6, .3, front - .02], [-.68, .03, -.2]], .0135, '#8c2b24')
  const pink = new T.MeshStandardMaterial({ color: '#c96f80', roughness: .9, side: T.DoubleSide })
  ring([-.56, 1.17, front - .04], .016, .0065, pink, .15)
  const tail = torn(.035, .07, 75, pink)
  tail.position.set(-.563, 1.17, front - .064)
  g.add(tail)
  // Two grey hoses bound together with twisted wire.
  run([[-.66, 3.17, front - .01], [-.76, 2.1, front - .03], [-.725, 1.4, front - .02], [-.732, 1.08, front - .02], [-.8, .55, front - .02], [-.76, .03, -.14]], .0145, '#5a5b57')
  run([[-.82, 3.17, front], [-.79, 2.2, front - .02], [-.755, 1.45, front - .02], [-.762, 1.08, front - .02], [-.73, .55, front - .03], [-.86, .03, -.16]], .013, '#2c2b29')
  for (const dy of [0, .011]) {
    const tie = new T.Mesh(new T.TorusGeometry(.017, .0022, 5, 24), steel)
    tie.position.set(-.747, 1.074 + dy, front - .02)
    tie.rotation.x = Math.PI / 2
    tie.scale.x = 1.8
    g.add(tie)
  }
  wire(g, [[-.747, 1.08, front - .037], [-.741, 1.095, front - .05], [-.752, 1.11, front - .052]], .0022, steel)
  // A connector wrapped in pale tape, lumpy, on its own hose.
  run([[-.6, 2.6, front + .045], [-.53, 1.6, front + .02], [-.575, .87, front - .06], [-.5, .45, front - .06], [-.55, .03, -.22]], .012, '#77746a')
  const tape = new T.MeshStandardMaterial({ color: '#a7a18f', roughness: .65 })
  const wraps = [[-.034, .016, .016], [-.018, .025, .022], [0, .022, .02], [.019, .027, .02], [.036, .017, .016]]
  for (const [i, [dy, radius, long]] of wraps.entries()) {
    const turn = new T.Mesh(new T.CylinderGeometry(radius * .9, radius, long, 11), tape)
    turn.position.set(-.575 - dy * .05, .87 + dy, front - .06)
    turn.rotation.set((i % 2 - .5) * .22, i * 1.3, (i % 3 - 1) * .14)
    g.add(turn)
  }
  // The flat cream hose, held by a steel band to a short stay.
  flat(g, [[-.24, 3.16], [-.27, 2.1], [-.31, 1.3], [-.4, .76], [-.425, .6], [-.4, .42], [-.33, .2], [-.3, .035]], front - .05, .046, '#c4b48c')
  const band = new T.Mesh(new T.CylinderGeometry(.028, .028, .016, 24, 1, true), new T.MeshStandardMaterial({ color: '#8b8a80', metalness: .7, roughness: .4, side: T.DoubleSide }))
  band.position.set(-.407, .48, front - .05)
  band.scale.z = .45
  band.rotation.z = -.16
  g.add(band)
  rod(g, [-.382, .48, front - .05], [-.355, .48, front - .045], .005, steel, 6)

  // A long cane propped from the floor against the hoses, rag tied where they meet.
  const cane = aged('#a98a54')
  const foot: XYZ = [-1.36, .012, -.14], head: XYZ = [-.47, .83, -.13]
  rod(g, foot, head, .0105, cane, 10)
  for (const t of [.22, .47, .71]) {
    const at = foot.map((v, k) => v + (head[k] - v) * t) as XYZ, to = foot.map((v, k) => v + (head[k] - v) * (t + .009)) as XYZ
    rod(g, at, to, .0128, cane, 10)
  }
  const cloth = new T.MeshStandardMaterial({ color: '#ab9d7e', roughness: 1, side: T.DoubleSide })
  const knot = new T.Mesh(new T.TorusKnotGeometry(.014, .007, 36, 6, 2, 3), cloth)
  knot.position.set(-.55, .754, -.131)
  knot.rotation.set(0, Math.PI / 2, -.8)
  g.add(knot)
  const end = torn(.035, .085, 72, cloth)
  end.position.set(-.55, .745, -.147)
  g.add(end)
  // A white rag strip knotted round the front cable higher up.
  const white = new T.MeshStandardMaterial({ color: '#c9c5b6', roughness: .95, side: T.DoubleSide })
  ring([-.35, 1.45, front + .025], .017, .0075, white, -.2)
  const strip = torn(.045, .15, 73, white)
  strip.position.set(-.352, 1.448, front + .001)
  strip.rotation.z = .12
  g.add(strip)
}
