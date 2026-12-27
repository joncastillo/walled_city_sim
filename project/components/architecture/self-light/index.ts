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

// For parts in corners no lamp reaches, where a flat glow would make cut-outs of them: their shading is painted
// into their corners from one soft direction, and they are drawn unlit. `level` is the brightest side.
const unlit = new Map<string, T.MeshBasicMaterial>()
export function paintedShade(o: T.Object3D, level: number, from = new T.Vector3(.7, .6, -.4)) {
  const sun = from.clone().normalize(), normal = new T.Vector3(), turn = new T.Matrix3()
  o.updateWorldMatrix(true, true)
  o.traverse(part => {
    const mesh = part as T.Mesh, m = mesh.material as T.MeshStandardMaterial
    if (!mesh.isMesh || Array.isArray(m) || m.transparent) return
    const geometry = mesh.geometry.clone(), normals = geometry.attributes.normal
    const colours = new Float32Array(normals.count * 3)
    turn.getNormalMatrix(mesh.matrixWorld)
    for (let i = 0; i < normals.count; i++) {
      normal.fromBufferAttribute(normals, i).applyMatrix3(turn).normalize()
      colours.fill(level * (.22 + .78 * Math.max(0, normal.dot(sun)) ** 1.6), i * 3, i * 3 + 3)
    }
    geometry.setAttribute('color', new T.BufferAttribute(colours, 3))
    mesh.geometry = geometry
    let skin = unlit.get(m.uuid)
    if (!skin) unlit.set(m.uuid, skin = new T.MeshBasicMaterial({ map: m.map, color: m.color, side: m.side, vertexColors: true }))
    mesh.material = skin
  })
}
