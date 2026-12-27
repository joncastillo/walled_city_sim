// Small things that finish lane objects: chalk tallies, a coil of fuse wire, fly paper, webs and a second rag.
// All inferred.
import * as T from 'three'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { tag } from '../../../../../engine/tag'
import { chalkStroke } from '../../../../components/signs/chalk-writing'
import { canvasMap } from '../../../../materials/canvas-map'
import { aged } from '../../../../materials/oxidation'

function cobweb(seed: number) {
  return new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, opacity: .55, map: canvasMap(128, 128, c => {
    const r = random(seed)
    c.strokeStyle = '#c0baa8'
    c.lineWidth = .7
    for (let i = 0; i < 30; i++) {
      c.beginPath()
      c.moveTo(r() * 50, 0)
      c.quadraticCurveTo(r() * 60, r() * 60, 0, r() * 100)
      c.stroke()
    }
  }) })
}

export function laneDetails(g: T.Group) {
  const add = <V extends T.Object3D>(part: V, id: string) => { g.add(tag(part, id)); return part }
  const group = (id: string) => add(new T.Group(), id)
  const r = random(4411)
  // Chalk tallies beside the number: two bundles of four struck through, and two over.
  const marks = canvasMap(520, 240, c => {
    for (let five = 0; five < 3; five++) {
      const x = 46 + five * 170, y = 34 + five * 22
      for (let i = 0; i < (five === 2 ? 2 : 4); i++) chalkStroke(c, [x + i * 28 + r() * 10, y + r() * 14, x + i * 28 + (r() - .5) * 8, y + 66, x + i * 28 - r() * 12, y + 124 + r() * 20], 7, r)
      if (five < 2) chalkStroke(c, [x - 24, y + 96 + r() * 8, x + 40, y + 62, x + 108, y + 30 + r() * 8], 7, r)
    }
  })
  const tally = new T.Mesh(new T.PlaneGeometry(.26, .12), new T.MeshStandardMaterial({ map: marks, transparent: true, depthWrite: false, roughness: 1 }))
  tally.position.set(-1.391, .545, 5.33)
  tally.rotation.y = Math.PI / 2
  group('lane-chalk-number').add(tally)
  // A coil of spare fuse wire on a nail above the fuse boxes, and web across the board's corner.
  const fuse = group('lane-fuse-boxes')
  for (let k = 0; k < 4; k++) {
    const loop = new T.Mesh(new T.TorusGeometry(.055 - k * .003, .0022, 5, 30), new T.MeshStandardMaterial({ color: '#8d8a80', metalness: .8, roughness: .4 }))
    loop.position.set(-2.31 + k * .004, 1.47 - k * .008, -27.86)
    loop.rotation.set(0, Math.PI / 2, k * .5)
    fuse.add(loop)
  }
  rod(fuse, [-2.34, 1.525, -27.86], [-2.28, 1.53, -27.86], .004, aged('#5a4a3a'), 6)
  // Fly paper hung by the lamp, black with a summer's catch.
  const paper = group('lane-bulb')
  const fly = canvasMap(32, 256, c => {
    const s = random(88)
    c.fillStyle = '#a8842c'
    c.fillRect(0, 0, 32, 256)
    for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(20,14,8,.9)'; c.beginPath(); c.ellipse(s() * 32, 20 + s() * 236, 1 + s() * 2.2, .8 + s(), s() * 3, 0, 7); c.fill() }
  })
  const strip = new T.PlaneGeometry(.038, .42, 1, 24), at = strip.attributes.position
  for (let i = 0; i < at.count; i++) {
    const turn = at.getY(i) * 9, x = at.getX(i)
    at.setXYZ(i, x * Math.cos(turn), at.getY(i), x * Math.sin(turn))
  }
  strip.computeVertexNormals()
  const ribbon = new T.Mesh(strip, new T.MeshStandardMaterial({ map: fly, roughness: .25, side: T.DoubleSide }))
  ribbon.position.set(.46, 2.56, 9.02)
  paper.add(ribbon)
  rod(paper, [.46, 2.77, 9.02], [.46, 2.805, 9.02], .016, '#8a3a2a', 10)
  rod(paper, [.46, 2.8, 9.02], [.46, 3.02, 9.02], .0015, '#c8c0a8', 4)
  // Leaves and ends washed against the loose length of gutter pipe.
  const litter = group('lane-gutter-pipe'), leaf = new T.CircleGeometry(.022, 7)
  for (let i = 0; i < 34; i++) {
    const m = new T.Mesh(leaf, new T.MeshStandardMaterial({ color: ['#6a5a2a', '#4a3a1c', '#7a6a3a', '#3a3418'][i % 4], roughness: .8, side: T.DoubleSide }))
    m.position.set(-.3 + r() * .24, .012 + r() * .006, -2.45 + r() * .65)
    m.rotation.set(-Math.PI / 2 + (r() - .5) * .5, (r() - .5) * .4, r() * 6)
    m.scale.set(.4 + r(), .25 + r() * .45, 1)
    litter.add(m)
  }
  // A second rag on its own nail beside the hung cloth.
  const rag = group('lane-hung-cloth')
  const cloth = new T.PlaneGeometry(.17, .36, 10, 12), folds = cloth.attributes.position
  for (let i = 0; i < folds.count; i++) {
    const u = folds.getX(i), v = .18 - folds.getY(i)
    folds.setXYZ(i, u * (.35 + v * 2.2), folds.getY(i) - Math.abs(u) * v, Math.sin(u * 85 + v * 8) * .015 * Math.min(1, v * 6))
  }
  cloth.computeVertexNormals()
  const hung = new T.Mesh(cloth, new T.MeshStandardMaterial({ color: '#77705a', roughness: 1, side: T.DoubleSide }))
  hung.position.set(-1.47, 1.1, -22.68)
  hung.rotation.y = Math.PI / 2
  rag.add(hung)
  rod(rag, [-1.5, 1.28, -22.68], [-1.455, 1.29, -22.68], .005, aged('#5a3a2a'), 6)
  // Soot webs under the junction box and one wire left loose, its copper showing.
  const box5 = group('lane-junction-box')
  for (const [x, turn] of [[-.82, 0], [-.48, Math.PI]] as const) {
    const net = new T.Mesh(new T.PlaneGeometry(.18, .18), cobweb(turn ? 52 : 51))
    net.position.set(x, 2.46, -18.55)
    net.rotation.y = turn
    box5.add(net)
  }
  wire(box5, [[-.66, 2.54, -18.52], [-.62, 2.36, -18.47], [-.68, 2.27, -18.45], [-.63, 2.2, -18.46]], .007, '#7a2a1e')
  rod(box5, [-.63, 2.2, -18.46], [-.618, 2.175, -18.462], .0028, '#c07a40', 6)
}
