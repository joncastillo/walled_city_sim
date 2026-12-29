import * as T from 'three'
import type { Person } from '../../../components/characters/people'
import { canvasMap } from '../../../materials/canvas-map'
import { tone } from './road-kit'

// P03: the man in a white shirt at the kerb. He stands with his weight on one leg, watching the traffic for a gap,
// a folded newspaper in his hand, a steel watch on his wrist and cigarettes in his shirt pocket.
export function waiting(body: Person, holder: T.Group) {
  const bones = body.bones
  bones.hips.position.y -= .012
  bones.hipL.rotation.z = -.075; bones.ankleL.rotation.z = .06
  bones.hipL.rotation.x = .16; bones.kneeL.rotation.x = -.24; bones.ankleL.rotation.x = .08
  bones.torso.rotation.z = -.025
  bones.neck.rotation.y = .3; bones.head.rotation.y = .34
  bones.armL.rotation.z = -.07; bones.elbowL.rotation.x = .16; bones.armL.rotation.x = .05
  bones.armR.rotation.z = .08; bones.armR.rotation.x = .06; bones.elbowR.rotation.x = .3
  body.close('R', .72); body.close('L', .2)

  const paper = newspaper()
  paper.position.set(-.012, -.115, -.014)
  bones.handR.add(paper)

  // Sit the watch above the wrist joint so it stays with the forearm when the hand turns.
  const steel = new T.MeshStandardMaterial({ color: '#a7aaa6', roughness: .34, metalness: .72 })
  const watch = new T.Group()
  watch.position.y = -.84 * bones.handL.position.length()
  const section = [
    [.032, -.008], [.033, -.0085], [.034, -.008], [.034, .008], [.033, .0085], [.032, .008], [.032, -.008],
  ].map(([radius, height]) => new T.Vector2(radius, height))
  const band = new T.Mesh(new T.LatheGeometry(section, 40), steel)
  band.scale.x = .8
  const dial = new T.Mesh(new T.CylinderGeometry(.018, .017, .007, 36).rotateZ(Math.PI / 2), steel)
  const face = new T.Mesh(new T.CircleGeometry(.0145, 20).rotateY(-Math.PI / 2), new T.MeshStandardMaterial({ roughness: .15, map: canvasMap(64, 64, c => {
    c.fillStyle = '#e8e6da'; c.fillRect(0, 0, 64, 64)
    c.fillStyle = '#222'
    for (let i = 0; i < 12; i++) c.fillRect(31 + Math.sin(i * Math.PI / 6) * 25, 31 - Math.cos(i * Math.PI / 6) * 25, 3, 3)
    c.strokeStyle = '#111'; c.lineWidth = 3
    c.beginPath(); c.moveTo(32, 14); c.lineTo(32, 32); c.lineTo(46, 38); c.stroke()
  }) }))
  dial.position.x = -.0307
  face.position.x = -.03435
  watch.add(band, dial, face)
  bones.elbowL.add(watch)

  // The pocket is laid on the shirt where the chest actually is, found on the posed figure.
  holder.updateMatrixWorld(true)
  const shoulder = bones.armL.getWorldPosition(new T.Vector3())
  const y = shoulder.y - .15, x = -.078, p = new T.Vector3()
  let front = 0
  holder.traverse(part => {
    if (!(part instanceof T.SkinnedMesh) || !part.name.endsWith('Top')) return
    part.skeleton.update()
    for (let i = 0; i < part.geometry.attributes.position.count; i++) {
      part.getVertexPosition(i, p)
      if (Math.abs(p.x - x) < .045 && Math.abs(p.y - y) < .06) front = Math.min(front, p.z)
    }
  })
  const pocket = new T.Group()
  const stitch = tone('#bdb9ad', .9, 1), packet = tone('#b23a2e', .45, 1), foil = tone('#c9c6b8', .3, 1)
  const piece = (material: T.Material, w: number, h: number, d: number, dx: number, dy: number, dz = 0) => {
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), material)
    mesh.position.set(dx, dy, dz)
    pocket.add(mesh)
  }
  piece(stitch, .082, .003, .003, 0, .044)
  piece(stitch, .0025, .09, .002, -.04, 0)
  piece(stitch, .0025, .09, .002, .04, 0)
  piece(stitch, .082, .0025, .002, 0, -.045)
  // The top of the packet stands out of the pocket, its silver paper torn open at one corner.
  piece(packet, .048, .022, .012, -.008, .055, .002)
  piece(foil, .022, .009, .01, -.018, .069, .002)
  pocket.position.set(x, y, front - .001)
  holder.add(pocket)
  holder.updateMatrixWorld(true)
  bones.torso.attach(pocket)
}

// A newspaper folded in three and held by one edge: a few leaves of newsprint, printed on the outer ones.
function newspaper() {
  const g = new T.Group()
  const print = new T.MeshStandardMaterial({ roughness: .95, map: canvasMap(256, 384, c => {
    c.fillStyle = '#d6d1c0'; c.fillRect(0, 0, 256, 384)
    c.fillStyle = '#a5271e'; c.fillRect(14, 14, 228, 44)
    c.fillStyle = '#efe9da'; c.font = '700 34px serif'; c.textAlign = 'center'; c.fillText('\u{6771}\u{65b9}\u{65e5}\u{5831}', 128, 49)
    c.fillStyle = '#1c1a17'; c.font = '700 30px serif'; c.fillText('\u{6e2f}\u{80a1}\u{4eca}\u{5347}', 128, 98)
    c.fillStyle = '#5a5850'; c.fillRect(20, 112, 120, 92)
    for (let col = 0; col < 4; col++) for (let y = 116; y < 372; y += 7) {
      if (col < 2 && y < 212) continue
      c.fillStyle = 'rgba(40,36,30,.6)'; c.fillRect(18 + col * 57, y, 48 - (y * 7 + col * 13) % 17, 2.5)
    }
  }) })
  const leaf = tone('#cbc6b4', .95, 1)
  for (let i = 0; i < 4; i++) {
    const sheet = new T.Mesh(new T.BoxGeometry(.0028, .25 - i * .004, .15 - i * .003), i === 0 || i === 3 ? [print, print, leaf, leaf, leaf, leaf] : leaf)
    sheet.position.set((i - 1.5) * .0042, i * .002, i * .0015)
    sheet.rotation.y = (i - 1.5) * .02
    g.add(sheet)
  }
  g.rotation.x = .12
  return g
}
