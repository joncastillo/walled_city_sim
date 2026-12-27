import * as T from 'three'
import { wornSill, stoneFinish } from '../../../../components/props/worn-stone'
import { random, rod } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// A house step: a granite block proud of the lane, moss and dirt packed along its foot, and a coir mat
// trodden thin in the middle. The street is towards -Z. Origin at the middle of the door foot. Inferred.
let weave: T.MeshStandardMaterial | undefined
function coir() {
  if (weave) return weave
  const r = random(204)
  const map = canvasMap(256, 160, c => {
    c.fillStyle = '#6e5530'
    c.fillRect(0, 0, 256, 160)
    for (let i = 0; i < 5200; i++) {
      c.strokeStyle = ['#a08652', '#3d2d17', '#86693a', '#2b2011'][i % 4]
      const x = r() * 256, y = r() * 160
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 7, y + (r() - .5) * 7); c.stroke()
    }
    c.strokeStyle = '#3a2414'; c.lineWidth = 9
    c.strokeRect(14, 14, 228, 132)
    const worn = c.createRadialGradient(128, 80, 6, 128, 80, 86)
    worn.addColorStop(0, 'rgba(34,28,20,.72)'); worn.addColorStop(1, 'rgba(34,28,20,0)')
    c.fillStyle = worn; c.fillRect(0, 0, 256, 160)
  })
  return weave = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2.2, roughness: 1 })
}

export function doorstep(x: number, z: number, seed: number) {
  const g = new T.Group(), r = random(seed * 53 + 7)
  const stone = wornSill(.99, .062, .2, seed)
  stone.position.set(x, 0, z)
  g.add(stone)
  const moss = new T.MeshStandardMaterial({ color: '#2f3a1c', roughness: .95 })
  const dirt = new T.MeshStandardMaterial({ color: '#2a2118', roughness: .9 })
  for (let i = 0; i < 70; i++) {
    const tuft = new T.Mesh(new T.IcosahedronGeometry(.004 + r() * r() * .012, 0), r() < .55 ? moss : dirt)
    // Thickest in the two corners, where no foot reaches.
    const side = r() < .5 ? -1 : 1
    tuft.position.set(x + side * (.5 - r() * r() * .46), .003, z - .102 - r() * .018)
    tuft.scale.y = .5
    g.add(tuft)
  }
  const shape = new T.BoxGeometry(.56, .018, .34, 24, 1, 14), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const px = at.getX(i), pz = at.getZ(i)
    // A sagging, fraying edge with one corner kicked up.
    const fray = Math.abs(px) > .279 || Math.abs(pz) > .169 ? (r() - .5) * .012 : 0
    const lift = Math.max(0, px / .28 - pz / .17 - 1.35) * .05
    at.setXYZ(i, px + fray, at.getY(i) + lift + .0015 * Math.sin(px * 40 + pz * 31), pz + fray)
  }
  shape.computeVertexNormals()
  const mat = new T.Mesh(shape, coir())
  mat.position.set(x + (r() - .5) * .08, .013, z - .29)
  mat.rotation.y = (r() - .5) * .16
  g.add(mat)
  // Loose coir fibres pulled from the border.
  for (let i = 0; i < 40; i++) {
    const end = r() < .5 ? -1 : 1, px = mat.position.x + end * .28, pz = mat.position.z + (r() - .5) * .33
    rod(g, [px, .006, pz], [px + end * (.008 + r() * .018), .003, pz + (r() - .5) * .016], .0009, '#8a7040', 4)
  }
  return g
}
