import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, rod, wire } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'
import { deskPhoneCorner } from './desk-phones'

// Grain the pieces that were plain colour: the same tint, broken up with grime and rubbed spots.
export function grime(g: T.Group, seed: number) {
  const made = new Map<T.Material, T.Material>()
  g.traverse(o => {
    const mesh = o as T.Mesh, old = mesh.material as T.MeshStandardMaterial
    if (!mesh.isMesh || (mesh as unknown as T.InstancedMesh).isInstancedMesh || !old.isMeshStandardMaterial || old.map || old.transparent) return
    let next = made.get(old)
    if (!next) {
      const r = random(seed + made.size * 17)
      const map = canvasMap(128, 128, c => {
        c.fillStyle = '#ffffff'; c.fillRect(0, 0, 128, 128)
        for (let i = 0; i < 260; i++) {
          c.fillStyle = r() < .7 ? 'rgba(52,40,26,' + (.05 + r() * .2) + ')' : 'rgba(255,250,232,' + (.2 + r() * .4) + ')'
          c.beginPath(); c.arc(r() * 128, r() * 128, .8 + r() ** 3 * 14, 0, 7); c.fill()
        }
        for (let i = 0; i < 30; i++) {
          c.strokeStyle = '#4a382255'; c.lineWidth = .8
          const x = r() * 128, y = r() * 128
          c.beginPath(); c.moveTo(x, y); c.lineTo(x + r() * 30 - 15, y + r() * 8 - 4); c.stroke()
        }
      })
      const copy = old.clone()
      copy.map = copy.bumpMap = map
      copy.bumpScale = 1
      made.set(old, next = copy)
    }
    mesh.material = next
  })
}

// The paid telephones have a price card, a tin for coins and a pencil on a string.
export function deskExtras(g: T.Group) {
  deskPhoneCorner(g)
  const card = new T.Mesh(new T.PlaneGeometry(.2, .1), new T.MeshLambertMaterial({ emissive: '#2a261c', map: canvasMap(256, 128, c => {
    c.fillStyle = '#e4d8b0'; c.fillRect(0, 0, 256, 128)
    c.strokeStyle = '#9c2416'; c.lineWidth = 6; c.strokeRect(6, 6, 244, 116)
    c.textAlign = 'center'; c.fillStyle = '#9c2416'
    c.font = 'bold 50px "KaiTi","Noto Serif CJK TC",serif'; c.fillText('\u516c\u7528\u96fb\u8a71', 128, 60)
    c.fillStyle = '#1d140c'; c.font = 'bold 36px "KaiTi","Noto Serif CJK TC",serif'; c.fillText('\u6bcf\u6b21\u4e94\u6beb', 128, 106)
  }) }))
  card.position.set(-.18, .645, .236)
  card.rotation.z = -.025
  g.add(card)
  const tin = new T.MeshStandardMaterial({ color: '#8a2a20', roughness: .4, metalness: .5 })
  rod(g, [.13, .72, .15], [.13, .79, .15], .036, tin, 18)
  box(g, [.13, .791, .15], [.034, .002, .005], '#14100c')
  for (let i = 0; i < 5; i++) rod(g, [.195 + i * .006, .721 + i * .0028, .16 - i * .004], [.195 + i * .006, .724 + i * .0028, .16 - i * .004], .013, '#b89a52', 14)
  rod(g, [-.03, .726, .16], [.07, .726, .2], .0046, '#c9a227', 7)
  wire(g, [[-.03, .726, .16], [-.07, .722, .12], [-.04, .72, .05]], .0012, '#c9b990')
}

// Two cassettes out of their cases, one with a loop of tape pulled loose.
export function looseTapes(g: T.Group) {
  const spots = [[.21, .164, .5], [-.15, .187, -.7]]
  for (const [i, [x, z, turn]] of spots.entries()) {
    const tape = new T.Group()
    const shell = new T.MeshStandardMaterial({ color: i ? '#d8d0b8' : '#2a2a2c', roughness: .38 })
    tape.add(new T.Mesh(new RoundedBoxGeometry(.1, .012, .064, 2, .002), shell))
    const label = new T.Shape()
    label.moveTo(-.041, -.015)
    label.lineTo(.041, -.015)
    label.lineTo(.041, .023)
    label.lineTo(-.041, .023)
    label.closePath()
    for (const s of [-.022, .022]) {
      const hole = new T.Path()
      hole.absarc(s, -.003, .0105, 0, Math.PI * 2, true)
      label.holes.push(hole)
      const hub = new T.Mesh(new T.RingGeometry(.005, .009, 24), new T.MeshStandardMaterial({ color: '#c6baa0' }))
      hub.rotation.x = -Math.PI / 2
      hub.position.set(s, .0064, .003)
      tape.add(hub)
    }
    const paper = new T.Mesh(new T.ShapeGeometry(label), new T.MeshStandardMaterial({ color: i ? '#b3271e' : '#e8e0c4' }))
    paper.rotation.x = -Math.PI / 2
    paper.position.y = .0063
    tape.add(paper)
    tape.position.set(x, .0066, z)
    tape.rotation.y = turn
    g.add(tape)
  }

  // The loose magnetic tape stands on its edge, then sags onto the paving.
  const curve = new T.CatmullRomCurve3([
    new T.Vector3(.2, .0066, .207), new T.Vector3(.193, .004, .224), new T.Vector3(.147, .003, .233),
    new T.Vector3(.12, .0026, .249), new T.Vector3(.207, .0026, .249),
    new T.Vector3(.286, .0026, .222), new T.Vector3(.297, .0026, .191),
  ])
  const ribbon = new T.PlaneGeometry(1, 1, 40, 1)
  const p = ribbon.attributes.position
  curve.getPoints(40).forEach(({ x, y, z }, i) => {
    p.setXYZ(i, x, y + .0019, z)
    p.setXYZ(i + 41, x, y - .0019, z)
  })
  ribbon.computeVertexNormals()
  g.add(new T.Mesh(ribbon, new T.MeshStandardMaterial({ color: '#3a2414', roughness: .28, side: T.DoubleSide })))
}
