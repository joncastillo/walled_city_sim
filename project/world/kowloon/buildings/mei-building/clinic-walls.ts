// Close-up relief for the clinic's plaster: a normal map from the same height field as the paint, a small tiling grain
// that holds up at arm's length, a shaded step under flake edges and a few curls of paint lifting off the wall.
import * as T from 'three'
import { scan } from '../../../../materials/scans'
import { clamp, fbm, hash } from './rooms/meis-home/surfaces'
import { wallMaps } from './wall-pictures'
import { pictures, type PictureName } from './wall-pictures/list'
import type { Wall } from './wall-pictures/paint'

function grain() {
  const size = 256, data = new Uint8Array(size * size * 4)
  const height = (i: number, j: number) => fbm((i % size + size) % size / size, (j % size + size) % size / size, 48, 48, 421, 3)
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const k = (j * size + i) * 4
    data[k] = clamp(128 + (height(i - 1, j) - height(i + 1, j)) * 420, 0, 255)
    data[k + 1] = clamp(128 + (height(i, j - 1) - height(i, j + 1)) * 420, 0, 255)
    data[k + 2] = clamp(height(i, j) * 255, 0, 255)
    data[k + 3] = 255
  }
  const map = new T.DataTexture(data, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 8
  map.needsUpdate = true
  return map
}

/** Colour, relief and normal maps from one height field, painted by wall-pictures/. */
export function wallFinish(name: PictureName) {
  const { span, tall, dado, tooth } = pictures[name], { map, roughnessMap, normalMap } = wallMaps(name)
  const finish = new T.MeshStandardMaterial({ map, roughnessMap, roughness: 1, normalMap })
  const detail = grain()
  finish.onBeforeCompile = shader => {
    shader.uniforms.grainMap = { value: detail }
    const tile = (metres: number) => 'vMapUv * vec2(' + (span / metres).toFixed(3) + ', ' + (tall / metres).toFixed(3) + ')'
    shader.fragmentShader = 'uniform sampler2D grainMap;\n' + shader.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 fine = texture2D(grainMap, ${tile(.4)}).rgb;
        diffuseColor.rgb *= 1. + (fine.b - .5) * ${(.22 * tooth).toFixed(3)};`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(normal + tbn * vec3((fine.xy * 2. - 1.) * ${(.45 * tooth).toFixed(3)}, 0.));`)
      // Lamps hang above: tilt toward them brightens and away darkens, in the soft light as well as the direct.
      .replace('#include <lights_fragment_maps>', reliefLight)
  }
  // The tiling constants are written into the shader, so each size needs its own program.
  finish.customProgramCacheKey = () => ['clinic-wall', span, tall, dado, tooth].join('-') // marks only changes the pictures
  return finish
}

/** Soft and baked light ignore a normal map; this puts its tilt back, as if the light came from the lamps above. */
export const reliefLight = `#include <lights_fragment_maps>
        #if defined(RE_IndirectDiffuse)
          vec3 above = normalize((viewMatrix * vec4(.35, 1., .25, 0.)).xyz);
          irradiance *= clamp(1. + 1.1 * dot(normal - nonPerturbedNormal, above), .45, 1.5);
        #endif`

// Metres covered by one repeat of the grain under the paint.
const woodSpan = .45

/** Lays a box's picture in metres with the grain along its longest side, and tells the shader how near each corner is
 *  to the box's edges. The box itself is unchanged, so the light bake still finds it. */
export function joineryBox(box: T.BoxGeometry) {
  const { width, height, depth } = box.parameters, uv = box.attributes.uv
  const sides = [[depth, height], [depth, height], [width, depth], [width, depth], [width, height], [width, height]]
  const face = new Float32Array(uv.count * 4)
  for (let i = 0; i < uv.count; i++) {
    const [wide, tall] = sides[Math.floor(i / 4)], a = uv.getX(i) * wide, b = uv.getY(i) * tall
    face.set([a, b, wide, tall], i * 4)
    // The photographed timber has its grain up the picture.
    uv.setXY(i, (wide > tall ? b : a) / woodSpan, (wide > tall ? a : b) / woodSpan)
  }
  box.setAttribute('face', new T.BufferAttribute(face, 4))
  return box
}

/** Old gloss on timber: grain felt through the paint, chips with a standing paint lip, the cream coat under it and the
 *  wood at the bottom, most of them along the edges. Only for boxes prepared by joineryBox. */
export function joineryFinish(paintColour: string) {
  const wood = scan('wood_table_001')
  const finish = new T.MeshStandardMaterial({ color: paintColour, roughness: .42, normalMap: wood.normalMap })
  finish.normalScale.set(.35, .35)
  finish.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute vec4 face;\nvarying vec4 vFace;\nvarying vec3 vTimber;\n' + shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n  vFace = face;\n  vTimber = (modelMatrix * vec4(transformed, 1.)).xyz;')
    shader.fragmentShader = `varying vec4 vFace;\nvarying vec3 vTimber;
      float jHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float jNoise(vec3 p) {
        vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(mix(jHash(i), jHash(i + vec3(1,0,0)), f.x), mix(jHash(i + vec3(0,1,0)), jHash(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(jHash(i + vec3(0,0,1)), jHash(i + vec3(1,0,1)), f.x), mix(jHash(i + vec3(0,1,1)), jHash(i + vec3(1,1,1)), f.x), f.y), f.z);
      }\n` + shader.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        float edgeAt = min(min(vFace.x, vFace.z - vFace.x), min(vFace.y, vFace.w - vFace.y));
        // Warped, so the chips do not come out as the noise's square cells.
        vec3 torn = vTimber + (vec3(jNoise(vTimber * 75.), jNoise(vTimber * 75. + 19.), jNoise(vTimber * 75. + 41.)) - .5) * .024;
        float patchy = jNoise(torn.zxy * 31. + torn * 14.) * .6 + jNoise(torn * 90.) * .28 + jNoise(torn.yzx * 260.) * .12;
        float cut = mix(.6, .76, smoothstep(0., .016, edgeAt));
        float soft = max(fwidth(patchy), .004);
        float under = smoothstep(cut - soft, cut + soft, patchy);
        float timber = smoothstep(cut + .035 - soft, cut + .035 + soft, patchy);
        float lip = smoothstep(cut - .04, cut - soft, patchy) * (1. - under);
        diffuseColor.rgb *= (1. + (jNoise(vTimber * 7.) - .5) * .3) * (1. + lip * .5);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33, .29, .2), under);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.085, .048, .025) * (.7 + jNoise(vTimber * vec3(40., 500., 40.)) * .6), timber);
        // Paint stands up to its broken edge and drops to the coats beneath: about a millimetre, drawn as two.
        float raised = lip * .0014 - under * .0008 - timber * .0012;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, .9, under);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 across = dFdx(-vViewPosition), down = dFdy(-vViewPosition);
        vec3 r1 = cross(down, normal), r2 = cross(normal, across);
        float det = dot(across, r1) * faceDirection;
        normal = normalize(abs(det) * normal - sign(det) * (dFdx(raised) * r1 + dFdy(raised) * r2));`)
      .replace('#include <lights_fragment_maps>', reliefLight)
  }
  finish.customProgramCacheKey = () => 'clinic-joinery'
  return finish
}

type Quad = { quad(corners: [number, number, number][], uvs: [number, number][]): void }

/** Curls of paint still hanging by one edge where the worst patches have come away. `place` turns a distance along the
 *  wall run, a height and a lift off the plaster into a point; it returns nothing where there is no wall. */
export function peels(sheet: Quad, texel: Wall, span: number, tall: number, place: (s: number, y: number, out: number) => [number, number, number] | undefined) {
  const found: [number, number, number][] = [], step = .03
  for (let y = 1.4; y < 2.3; y += step) for (let s = .06; s < span - .06; s += step) {
    // Paint on one side, bare patch on the other.
    const here = texel(s / span, y / tall).height, left = texel((s - step) / span, y / tall).height
    const way = here < .46 && left > .56 ? 1 : left < .46 && here > .56 ? -1 : 0
    if (way && place(s - step / 2, y, 0) && !found.some(([a, b]) => Math.hypot(a - s, b - y) < .3)) found.push([s - step / 2, y, way])
  }
  for (const [n, [s, y, way]] of found.slice(0, 14).entries()) {
    const long = .045 + hash(n, 1, 431) * .05, wide = .018 + hash(n, 2, 433) * .03, curl = .006 + hash(n, 3, 435) * .012
    const point = (i: number, j: number) => {
      const t = i / 4, r = j / 5 - .5
      const reach = wide * t * (.55 + hash(n, j, 437) * .7), rise = r * long * (1 - .35 * t) + (hash(n, i * 7 + j, 439) - .5) * .006
      const at = place(s + way * reach, y + rise, .004 + curl * t * t)
      // Its face keeps the colour of the sound paint beside it.
      return at && { at, uv: [(s - way * reach) / span, (y + rise) / tall] as [number, number] }
    }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) {
      const ring = [point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)]
      if (ring.some(p => !p)) continue
      for (const order of [[0, 1, 2, 3], [3, 2, 1, 0]]) sheet.quad(order.map(k => ring[k]!.at), order.map(k => ring[k]!.uv))
    }
  }
}
