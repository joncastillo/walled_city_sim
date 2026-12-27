import * as T from 'three'
import type { Person } from '../../../../../../components/characters/people'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { sheet } from './canvas-lorry-kit'
import { onChest } from './people-collar'

// The two shoulder straps of a bag worn on the back, laid on the wearer's own shirt: each runs from the top of
// the bag over the shoulder, down the chest, and back under the arm to the bag's lower corner. The line is
// measured off the unposed shirt (metres, facing -z), so the webbing lies on the cloth, and it is carried on
// the chest bone like the bag itself.
export type Straps = {
  // Half the distance between the straps, and the bag: the height of its middle, its height, where its face is.
  half: number, bagY: number, bagHigh: number, bagZ: number,
  // The height at which each strap leaves the chest to go back under the arm.
  low: number,
}

function webbing() {
  const map = canvasMap(32, 64, c => {
    c.fillStyle = '#3b2414'; c.fillRect(0, 0, 32, 64)
    // The weave across, a worn pale middle, and a row of stitching down each edge.
    for (let y = 0; y < 64; y += 2) { c.fillStyle = 'rgba(15,8,3,.35)'; c.fillRect(0, y, 32, 1) }
    const wear = c.createLinearGradient(0, 0, 32, 0)
    wear.addColorStop(0, 'rgba(150,110,70,0)'); wear.addColorStop(.5, 'rgba(150,110,70,.22)'); wear.addColorStop(1, 'rgba(150,110,70,0)')
    c.fillStyle = wear; c.fillRect(0, 0, 32, 64)
    c.strokeStyle = 'rgba(190,160,110,.6)'; c.lineWidth = 1; c.setLineDash([3, 2])
    for (const x of [3.5, 28.5]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 64); c.stroke() }
  })
  map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({ name: 'school-bag-strap', map, roughness: .75 })
}

// The unposed shirt's vertices, without the sleeves' far ends.
function shirt(body: Person) {
  const points: T.Vector3[] = []
  body.model.traverse(o => {
    const mesh = o as T.SkinnedMesh
    if (points.length || !mesh.isSkinnedMesh || !mesh.name.endsWith('Top')) return
    const at = mesh.geometry.attributes.position
    for (let i = 0; i < at.count; i++) points.push(new T.Vector3().fromBufferAttribute(at, i))
  })
  return points
}

export function shoulderStraps(body: Person, k: Straps) {
  const cloth = shirt(body), skin = webbing(), lift = .007, made: T.Mesh[] = []
  for (const s of [-1, 1]) {
    const x = s * k.half
    // The body's outline in the upright plane through the strap: the farthest cloth in each direction from a
    // point inside the chest, over the shoulder from the back to the front.
    const cy = k.low + .05, slice = cloth.filter(p => Math.abs(p.x - x) < .022 && p.y > k.low - .04)
    const reach = (a: number) => {
      // Cloth close to the strap's own line counts first; where the mesh is coarse, look wider.
      for (const [near, spread] of [[.012, .14], [.022, .3]]) {
        let most = 0
        for (const p of slice) {
          const pa = Math.atan2(p.y - cy, -p.z), d = Math.abs(Math.atan2(Math.sin(pa - a), Math.cos(pa - a)))
          if (d < spread && Math.abs(p.x - x) < near) most = Math.max(most, Math.hypot(p.y - cy, p.z) * Math.cos(d))
        }
        if (most) return most + lift
      }
      return lift
    }
    const bagTop = k.bagY + k.bagHigh * .42, from = Math.atan2(bagTop - cy, -k.bagZ), to = Math.atan2(k.low - cy, .09)
    const line: T.Vector3[] = [new T.Vector3(x * .95, bagTop - .02, k.bagZ + .012)]
    for (let i = 0; i <= 12; i++) {
      const a = T.MathUtils.lerp(from - .25, to, i / 12), r = reach(a)
      line.push(new T.Vector3(x, cy + Math.sin(a) * r, -Math.cos(a) * r))
    }
    // Round the ribs under the arm: the cloth's widest point at that height, then in to the bag's lower corner.
    const front = line[line.length - 1], underY = k.bagY - k.bagHigh * .2
    let side = 0
    for (const p of cloth) if (Math.abs(p.y - underY) < .03 && Math.abs(p.z) < .04 && p.x * s > 0 && Math.abs(p.x) < k.half * 2) side = Math.max(side, Math.abs(p.x))
    line.push(
      new T.Vector3(s * (k.half + (side - k.half) * .3), T.MathUtils.lerp(front.y, underY, .28), front.z * .97),
      new T.Vector3(s * (k.half + (side - k.half) * .72), T.MathUtils.lerp(front.y, underY, .66), front.z * .68),
      new T.Vector3(s * (side + lift), underY, front.z * .25),
      new T.Vector3(s * (side * .92), k.bagY - k.bagHigh * .34, k.bagZ * .7),
      new T.Vector3(x * 1.1, k.bagY - k.bagHigh * .4, k.bagZ + .012),
    )
    const path = new T.CatmullRomCurve3(line, false, 'centripetal'), rows = 64, wide = .015, thick = .0016
    const corners = [[-1, 1], [1, 1], [1, -1], [-1, -1], [-1, 1]]
    const ribbon = sheet(rows, 5, (i, j) => {
      const u = i / (rows - 1), p = path.getPointAt(u), t = path.getTangentAt(u)
      // Flat to the body: the webbing's face looks away from the middle of the chest.
      const n = p.clone().sub(new T.Vector3(0, Math.min(p.y, cy), 0)).projectOnPlane(t).normalize(), across = new T.Vector3().crossVectors(t, n)
      const [w, h] = corners[j]
      p.addScaledVector(across, w * wide).addScaledVector(n, h * thick)
      return [p.toArray() as [number, number, number], [j === 1 || j === 2 ? 1 : 0, u * path.getLength() / .06], null]
    })
    ribbon.computeVertexNormals()
    const mesh = new T.Mesh(onChest(body, ribbon), skin)
    mesh.name = 'school-bag-strap'
    body.bones.torso.add(mesh)
    made.push(mesh)
  }
  return made
}
