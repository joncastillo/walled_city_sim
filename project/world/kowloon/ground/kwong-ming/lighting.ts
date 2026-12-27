import * as T from 'three'
import type { XYZ } from '../../../../../engine/objects'

export function shopShadows(scene:T.Scene, low:boolean){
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
  key([3.59, 2.09, -4.38], [-0.8, 0.08, -2.84], '#ffe3b3', 4.8)
}
