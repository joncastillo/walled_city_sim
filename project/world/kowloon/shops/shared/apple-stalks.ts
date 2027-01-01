import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

let wood: T.MeshStandardMaterial | undefined
function bark() {
  return wood ??= new T.MeshStandardMaterial({ color: '#5c4224', roughness: .9 })
}

// Upper and under sides of a leaf a few days off the branch: dull green above, pale and downy below.
let faces: T.MeshStandardMaterial[][] | undefined
function leafFinish() {
  return faces ??= [['#47652a', '#8c9a66'], ['#5d6c2c', '#9a9c68']].map((grounds, age) => grounds.map((ground, under) => {
    const map = canvasMap(256, 128, c => {
      const r = random(1301 + age * 37 + under)
      c.fillStyle = ground; c.fillRect(0, 0, 256, 128)
      for (let i = 0; i < 1100; i++) {
        c.fillStyle = i % 2 ? 'rgba(20,34,10,.2)' : under ? 'rgba(236,240,212,.3)' : 'rgba(170,188,100,.18)'
        c.fillRect(r() * 256, r() * 128, 1 + r() * 3, 1 + r() * 2)
      }
      // Midrib, then side veins that curve towards the point.
      c.strokeStyle = under ? '#c2c692' : '#98a65c'
      c.lineWidth = 2.2
      c.beginPath(); c.moveTo(0, 64); c.lineTo(252, 64); c.stroke()
      c.lineWidth = .85
      for (let x = 20; x < 210; x += 28) for (const s of [-1, 1]) {
        c.beginPath(); c.moveTo(x, 64); c.quadraticCurveTo(x + 28, 64 + s * 22, x + 52, 64 + s * 56); c.stroke()
      }
      // Browned edges, a dried tip and a few insect or scab spots. The second leaf is further gone.
      for (let i = 0; i < 16 + age * 30; i++) {
        c.fillStyle = 'rgba(112,72,30,.6)'
        c.beginPath()
        c.ellipse(r() * 256, r() < .5 ? r() * 14 : 128 - r() * 14, 2 + r() * 9, 2 + r() * 5, 0, 0, 7)
        c.fill()
      }
      for (let i = 0; i < 6; i++) {
        c.fillStyle = 'rgba(66,42,18,.75)'
        c.beginPath(); c.arc(30 + r() * 190, 20 + r() * 88, 1 + r() * 2.5, 0, 7); c.fill()
      }
      const tip = c.createLinearGradient(216, 0, 256, 0)
      tip.addColorStop(0, 'rgba(106,66,28,0)'); tip.addColorStop(1, 'rgba(106,66,28,.85)')
      c.fillStyle = tip; c.fillRect(216, 0, 40, 128)
    })
    return new T.MeshStandardMaterial({ map, roughness: under ? .95 : .6, envMapIntensity: .3, side: under ? T.BackSide : T.FrontSide })
  }))
}

// The highest vertex of food_apple_01 is the cut end of its existing stalk.
// Keep the inferred leaves on the exposed layer, clear of the tilted shoulders.
export function appleStalks(g: T.Group, fruit: T.Object3D[], floor: number) {
  const stems: T.BufferGeometry[] = []
  const top = fruit.filter((piece): piece is T.Mesh => piece instanceof T.Mesh && piece.position.y > floor + .035)
  top.filter((_, i) => i === 1 || i === 2 || i === 4).forEach((piece, n) => {
    const p = piece.geometry.attributes.position, point = new T.Vector3()
    let tip = 0, high = -Infinity
    piece.updateMatrix()
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) > p.getY(tip)) tip = i
      high = Math.max(high, point.fromBufferAttribute(p, i).applyMatrix4(piece.matrix).y)
    }
    const crown = point.fromBufferAttribute(p, tip).applyMatrix4(piece.matrix)
    const way = [.7, -.38, -1.2][n], dx = Math.cos(way), dz = Math.sin(way)
    const length = [.041, .036, .045][n], twist = [.31, -.42, .18][n]
    const blade = new T.PlaneGeometry(1, 1, 32, 8), pos = blade.attributes.position
    const join = new T.Vector3(crown.x + dx * .008, high + .003, crown.z + dz * .008)
    const bend = crown.clone().lerp(join, .5)
    bend.y += .0015
    const stem = new T.TubeGeometry(new T.QuadraticBezierCurve3(crown, bend, join), 6, .00056, 6)
    // Taper to a point at the scanned tip so the tube cannot bury its rim in the stalk.
    const root = stem.attributes.position
    for (let i = 0; i <= 6; i++) root.setXYZ(i, crown.x, crown.y, crown.z)
    stems.push(stem)
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i) + .5, v = pos.getY(i) * 2
      const tooth = Math.abs(v) > .95 && Math.round(u * 32) % 2 ? .93 : 1
      const span = .00055 * (1 - u) + length * .265 * Math.sin(Math.PI * u ** .81)
      const across = span * v * tooth, along = length * u
      const side = across + .003 * Math.sin(u * Math.PI)
      const fold = Math.abs(across) * .31 + across * twist * u
      const lift = .003 * Math.sin(Math.PI * u) - .004 * u ** 3 + fold + .0006 * v * Math.sin(u * 15)
      pos.setXYZ(i, join.x + dx * along + dz * side, join.y + lift, join.z + dz * along - dx * side)
    }
    blade.computeVertexNormals()
    for (const face of leafFinish()[n % 2]) g.add(new T.Mesh(blade, face))
  })
  if (stems.length) g.add(new T.Mesh(mergeGeometries(stems), bark()))
  stems.forEach(stem => stem.dispose())
}
