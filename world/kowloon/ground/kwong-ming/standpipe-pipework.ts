import * as T from 'three'
import { rod, wire } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { turned, nut, crossHead } from '../../../../components/plumbing/bib-tap'
import { hose } from '../../../../components/plumbing/rubber-hose'
import { waterCan } from '../../../../components/household/water-can'
import { fallingStream } from './running-water'

// study-14: the run of pipe the taps hang from, beyond the plain rail: a bent spout at each end, thin legs, two hoses
// dropping from it, unions, a stop valve behind the post and the red can filling under the left spout.
const rail = { y: .765, z: -.26 }

export function standpipePipework(g: T.Group, steel: T.Material) {
  const { y, z } = rail, brass = aged('#9b8048'), threads = aged('#55534a')
  const bend = (points: [number, number, number][], radius: number) => {
    const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), false, 'centripetal')
    g.add(new T.Mesh(new T.TubeGeometry(path, 24, radius, 14), steel))
  }
  const socket = (at: [number, number, number], radius: number, long: number, axis: 'x' | 'y', material = threads) => {
    const part = new T.Mesh(new T.CylinderGeometry(radius, radius, long, 8), material)
    part.position.set(...at)
    if (axis === 'x') part.rotation.z = Math.PI / 2
    g.add(part)
  }
  // Each end of the rail turns down through an elbow: an open spout on the left, a hose tail on the right.
  for (const s of [1, -1]) {
    const end = s > 0 ? .99 : -.98
    bend([[end, y, z], [end + s * .05, y, z], [end + s * .073, y - .012, z], [end + s * .08, y - .04, z], [end + s * .08, y - .095, z]], .0165)
    socket([end + s * .012, y, z], .031, .03, 'x')
    socket([end + s * .08, y - .092, z], .022, .02, 'y')
  }
  hose(g, [[-1.06, .672, z], [-1.065, .45, z - .01], [-1.04, .2, z + .02], [-1.1, .05, z + .09], [-1.3, .026, z + .12]], .021, '#26241f')
  // Thin legs: one left of the post, two right of it, the nearer one a little out of true.
  for (const [foot, head] of [[.355, .36], [-.285, -.3], [-.375, -.372]]) {
    rod(g, [foot, 0, z], [head, y - .02, z], .0125, steel, 10)
    socket([head, y - .012, z], .024, .028, 'y')
    socket([foot + (head - foot) * .12, .09, z], .019, .045, 'y')
    socket([foot, .006, z], .027, .012, 'y')
  }
  // The black supply hose down to the floor, clamped halfway.
  hose(g, [[.285, y - .02, z], [.283, .5, z - .006], [.28, .27, z], [.262, .085, z + .015], [.19, .03, z + .07], [.02, .022, z + .06]], .0175, '#1c1b19')
  socket([.281, .39, z - .004], .023, .018, 'y', aged('#9a9a92'))
  // A corrugated hose of the heavier kind: rings along its length.
  const thick = new T.CatmullRomCurve3([[-.455, y - .02, z], [-.458, .52, z + .02], [-.44, .3, z + .06], [-.4, .12, z + .12], [-.33, .03, z + .18]]
    .map(p => new T.Vector3(...p as [number, number, number])), false, 'centripetal')
  const skin = new T.MeshStandardMaterial({ color: '#171716', roughness: .5 })
  g.add(new T.Mesh(new T.TubeGeometry(thick, 40, .021, 12), skin))
  const ring = new T.TorusGeometry(.0225, .0045, 6, 16), up = new T.Vector3(0, 0, 1)
  for (let i = 0; i < 58; i++) {
    // Each rib has its own copy: batching moves a geometry in place.
    const rib = new T.Mesh(ring.clone(), skin)
    rib.position.copy(thick.getPointAt((i + .5) / 58))
    rib.quaternion.setFromUnitVectors(up, thick.getTangentAt((i + .5) / 58))
    g.add(rib)
  }
  socket([-.455, y - .022, z], .028, .034, 'y')
  // Unions right of the post, each a big nut between two collars.
  for (const x of [-.34, -.66]) {
    nut(g, [0, 0, 0], .042, .03).position.set(x, y, z)
    g.children[g.children.length - 1].rotation.z = Math.PI / 2
    for (const s of [-1, 1]) socket([x + s * .026, y, z], .033, .016, 'x', brass)
  }
  // Stop valves on top of the rail, behind the post and at the man's hand: stem, gland and a cross head.
  for (const [x, spin] of [[-.265, .5], [.37, 1.2]]) {
    turned(g, [x, y, z], [[.022, .02], [.022, .04], [.014, .046], [.008, .05], [.008, .07], [0, .07]], 16)
    const head = new T.Group()
    head.position.set(x, y + .082, z)
    head.rotation.y = spin
    head.scale.setScalar(.7)
    crossHead(head)
    g.add(head)
  }
  // Wire twisted round the rail where a joint has been nursed.
  wire(g, Array.from({ length: 60 }, (_, i) => [.14 + i * .0016 + .21, y + Math.cos(i * .9) * .031, z + Math.sin(i * .9) * .031] as [number, number, number]), .0022, '#6a6458')
  // The can under the left spout, cap off, filling.
  const can = waterCan('#a9281d', '', .07)
  const caps: T.Object3D[] = []
  can.traverse(o => { if (o.name.startsWith('Cap')) caps.push(o) })
  for (const cap of caps) cap.removeFromParent()
  can.position.set(1.07 + .083, 0, z)
  can.rotation.y = Math.PI
  g.add(can)
  // The stream runs in through the open neck.
  g.add(fallingStream(new T.Vector3(1.07, .672, z), .336))
}
