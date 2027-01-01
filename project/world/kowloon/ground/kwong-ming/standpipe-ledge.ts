import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { fbm, noise } from '../../../../components/props/ground'
import { canvasMap } from '../../../../materials/canvas-map'

// Study-14 doorway. Keep the drum and pump on a level bed. The breaks and wet patches are inferred.
export const wetStep = .14
const width = .7, depth = 1.035
const smooth = T.MathUtils.smoothstep

// Unroll the riser onto the top so the same trickles cross the lip at the same scale.
function cement() {
  const w = 384, h = 640, grit = random(144)
  const relief = new Uint8ClampedArray(w * h * 4)
  const map = canvasMap(w, h, c => {
    const image = c.createImageData(w, h)
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = width * i / w, z = depth - (depth + wetStep) * j / h
      const stain = fbm(x * 9, z * 10 + 5) - .5
      const run = fbm(x * 29, z * 3 + 14) - .5
      const grain = noise(x * 186, z * 186) - .5
      const sand = grit() - .5
      const pore = smooth(grain + sand * .24, .29, .52)
      const damp = smooth(z + stain * .17 + run * .26, -.12, .045)
      const water = smooth(stain + run * .45 + grain * .06, -.12, .07) * smooth(z, -.006, .024)
      const splash = 1 - smooth(z + stain * .056 + grain * .012, -.134, -.093)
      const dry = 86 + stain * 58 + run * 48 + grain * 32 + sand * 36 - pore * 55
      const grey = dry * (1 - damp * .45 - water * .18 - splash * .52)
      const k = (j * w + i) * 4
      image.data[k] = grey + 4
      image.data[k + 1] = grey + 1
      image.data[k + 2] = grey - 6
      image.data[k + 3] = 255
      // Water fills the pits. Red carries height and green carries roughness.
      relief[k] = 128 + (grain * 75 + sand * 32 - pore * 105) * (1 - water)
      relief[k + 1] = T.MathUtils.lerp(216 - damp * 84 + sand * 28, 33, water)
      relief[k + 3] = 255
    }
    c.putImageData(image, 0, 0)
  })
  const surface = canvasMap(w, h, c => c.putImageData(new ImageData(relief, w, h), 0, 0))
  surface.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({
    map, bumpMap: surface, bumpScale: .002, roughnessMap: surface, vertexColors: true,
    emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .06,
  })
}

export function wetLedge() {
  // Concentrate the cross sections along the exposed edge. Cut into the slab only.
  const levels = [.0004, .004, .03, .105, .12, .133, wetStep]
  const offsets = [0, .012, .026, depth - .006, depth]
  const geo = new T.BoxGeometry(width, 1, 1, 100, levels.length - 1, offsets.length - 1)
  geo.clearGroups()
  const { position, normal, uv } = geo.attributes
  const shade = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i) + width / 2
    const y = levels[Math.round((position.getY(i) + .5) * (levels.length - 1))]
    const z = offsets[Math.round((position.getZ(i) + .5) * (offsets.length - 1))]
    const loss = smooth(fbm(x * 18, 8), .46, .81) * (.6 + .4 * noise(x * 139, 7))
    const chip = loss * (1 - smooth(z, 0, .026)) * smooth(y, .12, wetStep)
    const corner = (1 - smooth(Math.min(x, width - x), 0, .007)) * .0015
    const bevel = z === 0 && y === wetStep ? .004 : 0
    const drop = bevel + chip * .011 + (y === wetStep ? corner : 0)
    const recess = bevel + chip * .009 + (z === 0 ? corner + .0015 * noise(x * 90, y * 60) : 0)
    position.setXYZ(i, x, y - drop, z + recess)
    const side = normal.getX(i) !== 0
    const u = side ? wetStep - y : x
    const v = side ? z : z + recess + y - drop - wetStep
    uv.setXY(i, u / width, (v + wetStep) / (depth + wetStep))
    const light = .28 + .72 * smooth(y, 0, .06) + chip * 2.2
    shade.setXYZ(i, light, light, light)
  }
  geo.setAttribute('color', shade)
  geo.computeVertexNormals()
  const ledge = new T.Mesh(geo, cement())
  ledge.position.set(1.24, 0, -.15)
  ledge.castShadow = ledge.receiveShadow = true
  return ledge
}
