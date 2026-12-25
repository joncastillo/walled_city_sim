import * as T from 'three'

// Mark a light, or an unlit window material, as carrying outdoor light.
export function fromSky<O extends T.Light | T.Material>(source: O) {
  source.userData.daylight = true
  return source
}

// Collect marked sources once the scene is built. Call the result with 0 at night and 1 by day.
export function daySources(scene: T.Scene) {
  const lamps = new Map<T.Light, number>()
  const panes = new Map<T.MeshBasicMaterial, T.Color>()
  // Cloth with the daylight behind it glows by its own light (components/household/cloth/sheer.ts).
  const veils = new Map<T.MeshStandardMaterial, number>()
  scene.traverse(object => {
    if (object instanceof T.Light && object.userData.daylight) lamps.set(object, object.intensity)
    if (!(object instanceof T.Mesh)) return
    const m = object.material
    if (m instanceof T.MeshBasicMaterial && m.userData.daylight && !panes.has(m)) panes.set(m, m.color.clone())
    if (m instanceof T.MeshStandardMaterial && m.userData.daylight && !veils.has(m)) veils.set(m, m.emissiveIntensity)
  })
  return (level: number) => {
    for (const [lamp, full] of lamps) lamp.intensity = full * Math.max(.012, level)
    for (const [pane, full] of panes) pane.color.copy(full).multiplyScalar(Math.max(.03, level))
    for (const [veil, full] of veils) veil.emissiveIntensity = full * Math.max(.2, level)
  }
}
