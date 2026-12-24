import * as T from 'three'

// In deep shade a window reads as a black hole: its solid parts carry a little light of their own.
// `wall` is left alone, and a tinted copy of it (a broken lip) takes a warm light, or it turns blue.
export function selfLight(o: T.Object3D, amount: number, wall?: T.Material) {
  o.traverse(part => {
    const mesh = part as T.Mesh, m = mesh.material as T.MeshStandardMaterial
    if (!mesh.isMesh || m === wall || !m.isMeshStandardMaterial || m.transparent) return
    const lit = m.clone()
    lit.onBeforeCompile = m.onBeforeCompile
    lit.customProgramCacheKey = m.customProgramCacheKey
    const lip = !!wall && m.map === (wall as T.MeshStandardMaterial).map
    lit.emissive = lip ? new T.Color('#9a7a54') : m.map ? new T.Color('#ffffff') : m.color.clone()
    lit.emissiveMap = m.map
    lit.emissiveIntensity = lip ? amount * 5 : amount
    mesh.material = lit
  })
}

const shaded = new Map<string, T.Material>()

/** As selfLight, for parts that share materials across the lane: each material is copied once per strength, so
 *  batching still joins them. Works on standard, Lambert and Phong finishes. With `tinted` a mapped finish glows
 *  in its own tint, so dark paint over a pale grain map stays dark. */
export function shadeLift(o: T.Object3D, amount: number, tinted = false) {
  o.traverse(part => {
    const mesh = part as T.Mesh
    if (!mesh.isMesh || Array.isArray(mesh.material)) return
    const m = mesh.material as T.MeshStandardMaterial
    if (!m.emissive || m.transparent || m.emissive.getHex() && m.emissiveIntensity > 0) return
    const key = m.uuid + amount + tinted
    let lit = shaded.get(key) as T.MeshStandardMaterial | undefined
    if (!lit) {
      lit = m.clone()
      lit.onBeforeCompile = m.onBeforeCompile
      lit.customProgramCacheKey = m.customProgramCacheKey
      lit.emissive = m.map && !tinted ? new T.Color('#ffffff') : m.color.clone()
      lit.emissiveMap = m.map
      lit.emissiveIntensity = amount
      shaded.set(key, lit)
    }
    mesh.material = lit
  })
}
