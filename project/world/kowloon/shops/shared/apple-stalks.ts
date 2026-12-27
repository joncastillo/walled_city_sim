import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// Stalks on the heaped apples and a few leaves the grower left on. No photograph records them: they are inferred.

// Height of the stalk pit of one apple, in its own unscaled space. Rays beside the axis miss a scanned stalk.
function pit(geometry: T.BufferGeometry) {
  const probe = new T.Mesh(geometry, new T.MeshBasicMaterial({ side: T.DoubleSide }))
  const ray = new T.Raycaster(), from = new T.Vector3(), down = new T.Vector3(0, -1, 0)
  const hits = [[.004, 0], [-.004, 0], [0, .004], [0, -.004]].flatMap(([x, z]) => {
    ray.set(from.set(x, .3, z), down)
    const hit = ray.intersectObject(probe)[0]
    return hit ? [hit.point.y] : []
  })
  probe.material.dispose()
  if (hits.length) return Math.min(...hits)
  geometry.computeBoundingBox()
  return geometry.boundingBox!.max.y
}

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
      c.lineWidth = 3.5
      c.beginPath(); c.moveTo(0, 64); c.lineTo(252, 64); c.stroke()
      c.lineWidth = 1.4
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

// `fruit` are the apples as they finally lie. The tray's floor is centred at `at`.
export function appleStalks(g: T.Group, fruit: T.Object3D[], [x, floor, z]: [number, number, number]) {
  const apples = fruit.filter((piece): piece is T.Mesh => piece instanceof T.Mesh)
  if (!apples.length) return
  const r = random(5413), twigs: T.BufferGeometry[] = []
  // A tube through the points, for a stalk or a leaf stem.
  const stem = (points: T.Vector3[], radius: number) =>
    twigs.push(new T.TubeGeometry(new T.CatmullRomCurve3(points), 6, radius, 5))
  // Each apple as a ball, for leaves to lie on.
  const balls = apples.map(piece => {
    piece.geometry.computeBoundingBox()
    const size = piece.geometry.boundingBox!.getSize(new T.Vector3()).multiply(piece.scale)
    return { at: new T.Vector3(0, size.y / 2, 0).applyQuaternion(piece.quaternion).add(piece.position), radius: (size.x + size.z) / 4 }
  })
  const under = (px: number, pz: number) => balls.reduce((high, { at, radius }) => {
    const d = (px - at.x) ** 2 + (pz - at.z) ** 2
    return d < radius * radius ? Math.max(high, at.y + Math.sqrt(radius * radius - d)) : high
  }, floor)

  const crowns = apples.map(piece => {
    const foot = pit(piece.geometry)
    const place = (dx: number, up: number, dz: number) =>
      new T.Vector3(dx, foot * piece.scale.y + up, dz).applyQuaternion(piece.quaternion).add(piece.position)
    const long = .012 + r() * .008, way = r() * 6.28, lean = .002 + r() * .005
    const dx = Math.cos(way), dz = Math.sin(way)
    const points = [place(0, -.002, 0), place(dx * lean * .3, long * .55, dz * lean * .3), place(dx * lean, long, dz * lean)]
    stem(points, .0011)
    // The swollen end where it parted from the spur.
    const knob = new T.SphereGeometry(.0017, 6, 4)
    knob.translate(points[2].x, points[2].y, points[2].z)
    twigs.push(knob)
    return { crown: points[1], height: piece.position.y }
  })

  // Leaves only on the apples on top, where the grower's spur would not be crushed.
  const lowest = Math.min(...apples.map(piece => piece.position.y))
  const top = crowns.filter(c => c.height > lowest + .012)
  top.filter((_, i) => i % 2 === 0).slice(0, 3).forEach(({ crown }, n) => {
    for (let k = 0; k < (n === 1 ? 1 : 2); k++) {
      // Spread towards the front of the tray, where the buyer stands.
      const way = -Math.PI / 2 + (k ? 1.25 : -.55) + (r() - .5) * .9
      const long = .046 + r() * .016, wide = long * .29, curl = (r() - .5) * .9
      const ax = Math.cos(way), az = Math.sin(way), start = .009
      const surface = (along: number, side: number): T.Vector3 => {
        const px = T.MathUtils.clamp(crown.x + ax * along + az * side, x - .178, x + .178)
        const pz = T.MathUtils.clamp(crown.z + az * along - ax * side, z - .14, z + .14)
        // Past the fruit's shoulder the blade holds itself up rather than dropping into the gap.
        return new T.Vector3(px, Math.max(under(px, pz) + .0025, crown.y - .022), pz)
      }
      const leaf = new T.PlaneGeometry(1, 1, 18, 6), p = leaf.attributes.position
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) + .5, v = p.getY(i) * 2
        // Broad below the middle, drawn out to a point, with a saw-toothed margin.
        const tooth = Math.abs(v) > .9 && Math.round(u * 18) % 2 ? .87 : 1
        const half = wide * Math.sin(Math.PI * Math.min(1, u * .93 + .02) ** .8) * tooth
        const at = surface(start + u * long, v * half)
        // Folded along the midrib, one edge rolled further than the other, the point lifting.
        at.y += Math.abs(v) * half * .32 + v * half * curl * u + u ** 4 * .006
        p.setXYZ(i, at.x, at.y, at.z)
      }
      leaf.computeVertexNormals()
      for (const face of leafFinish()[(n + k) % 3 === 2 ? 1 : 0]) g.add(new T.Mesh(leaf, face))
      const join = surface(start, 0)
      stem([crown, crown.clone().lerp(join, .5).setY(Math.max(crown.y, join.y) + .002), join], .0007)
    }
  })

  g.add(new T.Mesh(mergeGeometries(twigs), bark()))
  twigs.forEach(twig => twig.dispose())
}
