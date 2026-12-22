import { tag } from '../../../../engine/tag'
import * as T from 'three'
import { rod } from '../../../../engine/objects'

// Clip both wire directions to the existing frame behind the bars.
export function windowMesh(g: T.Group) {
  const galvanized = new T.MeshStandardMaterial({color:'#837b68',metalness:.38,roughness:.54})
  const width = 1.14, height = 1.43
  for (const slope of [-1, 1]) {
    for (let intercept = -.57; intercept < .57 + height; intercept += .13) {
      const low = Math.max(-width / 2, -intercept)
      const high = Math.min(width / 2, height - intercept)
      if (high <= low) continue
      const x = 1.349 + slope * .002
      tag(rod(g, [x, .87 + intercept + low, 1.765 + slope * low],
        [x, .87 + intercept + high, 1.765 + slope * high], .0024, galvanized, 5), 'lane-window-mesh')
    }
  }
}
