import * as T from 'three'

// Bulbs, tubes and neon go out in daylight. Their glass turns dull and they give no light.
// Daylight comes from the sun and sky alone. Lights and windows standing for them are left alone.

export function lampSwitch(scene: T.Scene) {
  let lights: { light: T.Light, color: T.Color, intensity: number }[] | undefined, off = false
  const glass = new Map<T.Material, T.Color | number>()
  function collect() {
    lights = []
    scene.traverse(object => {
      if ((object instanceof T.PointLight || object instanceof T.SpotLight) && !object.userData.daylight &&
        !object.userData.alwaysLit && !object.userData.sky && !object.userData.pool)
        lights!.push({ light: object, color: object.color.clone(), intensity: object.intensity })
      const material = (object as T.Mesh).material
      for (const m of material ? [material].flat() : []) {
        if (!m.userData.lamp || m.userData.daylight) continue
        glass.set(m, m instanceof T.MeshBasicMaterial ? m.color.clone() : (m as T.MeshStandardMaterial).emissiveIntensity)
      }
    })
  }
  // Call every frame, after anything that animates a lamp.
  return (day: boolean) => {
    if (!day && !off) return
    if (!lights) collect()
    for (const { light, color, intensity } of lights!) {
      light.color.copy(color)
      light.intensity = day ? 0 : intensity
    }
    if (day === off) return
    off = day
    for (const [m, lit] of glass) {
      if (m instanceof T.MeshBasicMaterial) m.color.set(day ? '#565a56' : lit as T.Color)
      else (m as T.MeshStandardMaterial).emissiveIntensity = day ? 0 : lit as number
    }
  }
}
