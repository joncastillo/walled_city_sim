import { salon } from './salon'
import * as T from 'three'
import { box, glow, light, rod, type XYZ } from '../../../../engine/objects'

export const neonEnabled = new URLSearchParams(location.search).get('neon') !== 'off'

export function fixturesAndLight(scene: T.Scene, shell: T.Group, low: boolean) {
  const lamps: [number, number, number][] = [
    [0.34, 5.02, .92],
    [0.38, -6.96, .84],
  ]
  for (const [x, z, power] of lamps) {
    box(shell, [x, 2.585, z], [0.23, 0.12, 1.28], '#353b35')
    rod(shell, [x, 2.498, z - 0.61], [x, 2.498, z + 0.61], 0.034, glow('#c5ffec', low ? 1.6 : 2.45))
    for (const end of [-0.63, 0.63]) box(shell, [x, 2.53, z + end], [0.12, 0.13, 0.048], '#736a52')
    light(scene, [x, 2.26, z], '#cadcff', power, 3.45)
  }
  if (neonEnabled && salon.enabled) light(scene, [-0.88, 1.83, 1.45], '#ff4021', 1.38, 2.35)
  if (neonEnabled) light(scene, [.82, 1.98, -1.78], '#69ebca', 1.4, 2.35)
  if (low) return

  function key(from: XYZ, to: XYZ, color: string, intensity: number) {
    const lamp = new T.SpotLight(color, intensity, 6, 1.1, 0.82, 1.6)
    lamp.position.set(...from)
    lamp.target.position.set(...to)
    lamp.castShadow = true
    lamp.shadow.mapSize.set(768, 768)
    lamp.shadow.camera.near = 0.09
    lamp.shadow.normalBias = 0.012
    lamp.shadow.bias = -0.00022
    lamp.shadow.radius = 3
    // Cache shadows of the static architecture. Mei has a moving contact shadow.
    lamp.shadow.autoUpdate = false
    lamp.shadow.needsUpdate = true
    scene.add(lamp, lamp.target)
  }
  key([0.34, 2.42, 5.02], [0.2, 0.05, 3.17], '#d3fff5', 2.4)
  key([3.59, 2.09, -4.38], [-0.8, 0.08, -2.84], '#ffe3b3', 4.8)
}
