import * as T from 'three'
import { random } from '../../../../../../../engine/objects'
import { tier } from '../../../../../../../engine/quality'

// The pipe twists through the turn. Follow the upper surface in world
// space so the rubbed strip stays under the palm on both slopes.
export function landingEnamel(elbow: T.BufferGeometry, steps: number, sides: number) {
  const normal = elbow.attributes.normal
  const width = tier === 'low' ? 512 : 1024, height = width / 8
  const paint = new Uint8Array(width * height * 4)
  const surface = new Uint8Array(paint.length)
  const rng = random(3819)
  const { lerp, smoothstep } = T.MathUtils

  // Wrap the grain around the pipe. Fine scuffs run along the grip.
  function grain(nx: number, ny: number) {
    const field = Float32Array.from({ length: (nx + 1) * ny }, () => rng())
    return (u: number, v: number) => {
      const x = u * nx, y = v * ny
      const i = Math.floor(x), j = Math.floor(y)
      const row = (k: number) => {
        const at = (k % ny) * (nx + 1) + i
        return lerp(field[at], field[at + 1], x - i)
      }
      return lerp(row(j), row(j + 1), y - j)
    }
  }
  const contact = grain(9, 4), mottling = grain(37, 6)
  const scuffs = grain(74, 113), flecks = grain(413, 52)
  for (let x = 0; x < width; x++) {
    const u = (x + .5) / width, ring = u * steps, a = Math.floor(ring)
    const fade = smoothstep(Math.min(u, 1 - u), 0, .09)
    for (let y = 0; y < height; y++) {
      const v = (y + .5) / height, side = v * sides, b = Math.floor(side)
      const up = (r: number) => {
        const i = r * (sides + 1) + b
        return lerp(normal.getY(i), normal.getY(i + 1), side - b)
      }
      const crown = lerp(up(a), up(a + 1), ring - a)
      const patch = mottling(u, v), grit = flecks(u, v), tooth = rng() - .5
      // Repeated palm contact thins the paint, then breaks through it.
      // Let small flakes come away along the edges of the longer worn runs.
      const pressure = crown + .39 * (contact(u, v) - .5) + .25 * (patch - .5)
      const rub = fade * smoothstep(pressure, .18, .94)
      const streak = scuffs(u, v) - .5
      const scratch = smoothstep(streak + .14 * tooth, .31, .48) * rub
      const abrasion = pressure + .21 * (grit - .5) + .12 * streak + .09 * tooth + .16 * scratch
      const chip = smoothstep(grit + .34 * patch + .15 * tooth, 1.04, 1.19)
      const primer = fade * smoothstep(abrasion, .68, .86)
      const bare = fade * Math.max(chip, smoothstep(abrasion, .84, .94))
      // Recessed chips retain oxide. Hands burnish the exposed steel above.
      const polished = bare * smoothstep(pressure, .57, .93)
      const shade = fade * (31 * (patch - .5) + 18 * (grit - .5) + 13 * tooth)
      const steel = 156 + 35 * streak + 25 * scratch
      const i = (y * width + x) * 4
      paint[i] = lerp(145 + 24 * rub + 15 * primer, 79, bare) + polished * (steel - 79) + shade
      paint[i + 1] = lerp(57 + 21 * rub + 49 * primer, 46, bare) + polished * (steel - 48) + shade
      paint[i + 2] = lerp(33 + 16 * rub + 39 * primer, 29, bare) + polished * (steel - 37) + shade
      paint[i + 3] = 255
      // Pack paint height, roughness and exposed metal into one linear map.
      surface[i] = 180 + fade * (12 * tooth + 17 * grit) - 38 * primer - 74 * bare - 22 * scratch
      surface[i + 1] = lerp(151 - 54 * rub, 202, bare) - 132 * polished + shade + 14 * scratch
      surface[i + 2] = 46 + 160 * polished
      surface[i + 3] = 255
    }
  }
  const map = new T.DataTexture(paint, width, height)
  map.colorSpace = T.SRGBColorSpace
  const relief = new T.DataTexture(surface, width, height)
  for (const texture of [map, relief]) {
    texture.wrapT = T.RepeatWrapping
    texture.generateMipmaps = true
    texture.minFilter = T.LinearMipmapLinearFilter
    texture.magFilter = T.LinearFilter
    texture.needsUpdate = true
  }
  return new T.MeshStandardMaterial({
    map, vertexColors: true, bumpMap: relief, bumpScale: .001,
    roughnessMap: relief, metalnessMap: relief, metalness: 1, envMapIntensity: .3,
  })
}
