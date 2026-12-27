import { T, rod } from '../kit'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Carpentry for a heavy work table: aprons under the top, low stretchers, foot blocks, and iron corner
// plates with their bolts. x, z are the table's middle; w, d its top size; top is the height of its underside.
export function benchFrame(g: T.Object3D, x: number, z: number, w: number, d: number, top: number, wood: T.Material, iron: T.Material) {
  const bolt = new T.MeshStandardMaterial({ color: '#8a8272', metalness: .7, roughness: .4 })
  const piece = (pw: number, ph: number, pd: number, px: number, py: number, pz: number, material = wood) => {
    const m = new T.Mesh(new RoundedBoxGeometry(pw, ph, pd, 2, Math.min(pw, ph, pd) * .25), material)
    m.position.set(px, py, pz)
    g.add(m)
  }
  const hw = w / 2 - .05, hd = d / 2 - .05
  for (const s of [-1, 1]) {
    piece(w - .13, .09, .028, x, top - .047, z + s * (hd + .016))
    piece(.028, .09, d - .13, x + s * (hw + .016), top - .047, z)
    piece(.045, .05, d - .15, x + s * hw, .15, z)
  }
  piece(w - .15, .045, .06, x, .15, z)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const cx = x + sx * hw, cz = z + sz * hd
    piece(.092, .035, .092, cx, .018, cz, iron)
    // An L of flat iron wraps the corner over the joint.
    piece(.13, .075, .006, cx - sx * .026, top - .045, cz + sz * .036, iron)
    piece(.006, .075, .13, cx + sx * .036, top - .045, cz - sz * .026, iron)
    for (const k of [0, .065]) {
      const bx = cx + sx * .012 - sx * k, bz = cz + sz * .012 - sz * k
      rod(g, [bx, top - .045, cz + sz * .039], [bx, top - .045, cz + sz * .046], .008, bolt, 6)
      rod(g, [cx + sx * .039, top - .045, bz], [cx + sx * .046, top - .045, bz], .008, bolt, 6)
    }
  }
}
