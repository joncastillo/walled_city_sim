import { salon } from './salon'
import * as T from 'three'
import { box, glow, light, rod, type XYZ } from '../../../../engine/objects'

export function fixturesAndLight(scene: T.Scene, shell: T.Group, low: boolean) {
  const lamps: [number, number, number][] = [
    [0.64, 4.6, 1.61],
    [-0.58, -0.32, 2.25],
    [0.76, -6.3, 2.1],
    [-0.86, -9.8, 2.35],
  ]
  for (const [x, z, power] of lamps) {
    box(shell, [x, 2.585, z], [0.23, 0.12, 1.28], '#353b35')
    rod(shell, [x, 2.498, z - 0.61], [x, 2.498, z + 0.61], 0.034, glow('#c5ffec', low ? 2 : 7))
    for (const end of [-0.63, 0.63]) box(shell, [x, 2.53, z + end], [0.12, 0.13, 0.048], '#736a52')
    light(scene, [x, 2.26, z], '#b5dfd4', power, 4.55)
  }
  light(scene, [1.03, 1.72, -2.97], '#ff963c', 6, 4.6)
  if (salon.enabled) light(scene, [-0.88, 1.83, 1.45], '#ff412b', 3.6, 3.8)
  light(scene, [0, 1.6, -11.3], '#ffb669', 4, 4)
  light(scene, [1.07, 1.57, 1.16], '#ffb469', 1.6, 2.98)
  light(scene, [.82, 1.98, -1.78], '#34f4cc', 2.9, 3.2)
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
  key([0.64, 2.4, 4.38], [0.2, 0.05, 3.17], '#d3fff5', 4.4)
  key([-0.56, 2.39, -0.21], [0.14, 0.12, 0.41], '#aaffee', 5.6)
  key([2.32, 1.96, -2.9], [-0.8, 0.08, -2.84], '#ffa24c', 8)
}
