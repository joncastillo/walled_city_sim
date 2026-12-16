import * as T from 'three'
import { random } from '../engine/objects'

export function weather(scene: T.Scene) {
  const select = document.querySelector<HTMLSelectElement>('#weather')!
  const amount = document.querySelector<HTMLInputElement>('#amount')!
  const r = random(120)
  const drops = new Float32Array(600 * 6)
  const gaps = [-9.8, -5.1, -0.14, 3.46, 6.9]
  for (let i = 0; i < drops.length; i += 6) {
    drops[i] = drops[i + 3] = (r() - 0.5) * 2.48
    drops[i + 1] = r() * 3
    drops[i + 2] = drops[i + 5] = gaps[(i / 6) % 5] + (r() - 0.5) * 0.49
  }
  const geometry = new T.BufferGeometry()
  const vertices = new T.BufferAttribute(drops, 3)
  geometry.setAttribute('position', vertices)
  const lines = new T.LineSegments(
    geometry,
    new T.LineBasicMaterial({
      color: 0xb0e3e9,
      transparent: true,
      opacity: 0.27,
      depthWrite: false,
    }),
  )
  scene.add(lines)
  const fill = new T.HemisphereLight(0xffd39a, 0x6e4629, 0)
  scene.add(fill)
  const fog = scene.fog as T.FogExp2
  const ambient = scene.children.find((o) => o instanceof T.HemisphereLight) as T.HemisphereLight
  return (time: number, dt: number) => {
    const k = Number(amount.value) / 100
    const mode = select.value
    const storm = mode === 'Storm',
      hot = mode === 'Hot summer',
      mist = mode === 'Fog'
    const rain = storm ? 1 : mode === 'Rain' ? 0.45 : 0
    const lightning = storm ? Math.pow(Math.max(0, Math.cos(time * 0.78)), 130) * k : 0
    fill.intensity = hot ? 1.32 * k : lightning * 1.7
    fill.color.set(hot ? '#ffc068' : '#badaff')
    ambient.intensity = 0.44 - (storm ? 0.23 * k : 0)
    fog.density = 0.045 + k * (mist ? 0.26 : storm ? 0.103 : hot ? 0.031 : 0.058)
    fog.color.set(hot ? '#a47446' : mist ? '#90a6a5' : '#385458')
    const count = Math.floor(600 * rain * k)
    geometry.setDrawRange(0, count * 2)
    for (let i = 0; i < count * 6; i += 6) {
      drops[i + 1] = (drops[i + 1] + 3 - dt * (4 + (i % 11) * 0.25)) % 3
      drops[i + 4] = drops[i + 1] + 0.085
      drops[i + 3] = drops[i] + (storm ? 0.031 : 0)
    }
    vertices.needsUpdate = true
  }
}
