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
