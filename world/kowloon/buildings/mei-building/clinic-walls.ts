// Close-up relief for the clinic's plaster: a normal map from the same height field as the paint, a small tiling grain
// that holds up at arm's length, a shaded step under flake edges and a few curls of paint lifting off the wall.
import * as T from 'three'
import { scan } from '../../../../materials/scans'
import { clamp, fbm, hash, paint } from './rooms/meis-home/surfaces'

type Texel = { color: number[], height: number, rough: number }
type Wall = (u: number, v: number) => Texel

// Metres of depth for one unit of the height field: deeper than life, so flake steps and pits read in soft lamplight.
const depth = .02

/** Small round pits where nails, knocks and blown lime have taken the plaster out. */
function pocked(texel: Wall, span: number, tall: number, above: number): Wall {
  return (u, v) => {
    const t = texel(u, v)
    if (v * tall < above + .02) return t
    const cell = .055, x = u * span / cell, y = v * tall / cell
    const i = Math.floor(x), j = Math.floor(y), worn = fbm(u, v, 7, 5, 401, 3)
    if (hash(i, j, 403) < .93 - (worn - .5) * .5) return t
    const radius = .08 + hash(i, j, 405) ** 2 * .2
    const dx = x - i - .5 - (hash(i, j, 407) - .5) * .4, dy = y - j - .5 - (hash(i, j, 409) - .5) * .4
    const d = Math.hypot(dx, dy) / (radius * (.8 + fbm(u, v, 300, 200, 411, 2) * .4))
    if (d >= 1) return t
    const hole = clamp((1 - d) * 2.5)
    // The floor of a pit is shaded at the top and catches the lamp along the bottom lip.
    const shade = 1 - hole * (.38 + clamp(dy / radius) * .3 - clamp(-dy / radius) * .2)
    return { color: t.color.map((c, k) => (c * (1 - hole * .5) + [128, 114, 94][k] * hole * .5) * shade), height: t.height - hole * .22, rough: .95 }
  }
}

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

/** 'code' bakes the normals from the height field. 'scan' takes the alley's photographed peeling-paint material. */
export function wallFinish(texel: Wall, span: number, tall: number, dado: number, kind: 'code' | 'scan', width: number) {
  const height = Math.round(width * tall / span), full = pocked(texel, span, tall, dado)
  const heights = new Float32Array(width * height)
  const maps = paint(width, height, (u, v) => {
    const t = full(u, v)
    heights[Math.floor(v * height) * width + Math.floor(u * width)] = t.height
    return t
  })
  const color = maps.map.image.data as Uint8Array, normals = new Uint8Array(width * height * 4)
  const at = (i: number, j: number) => heights[clamp(j, 0, height - 1) * width + clamp(i, 0, width - 1)]
  const slope = depth / (2 * span / width)
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
    // Glazed tiles stand only a few millimetres off their grout.
    const relief = (j + .5) / height * tall < dado ? slope * .3 : slope
    const nx = (at(i - 1, j) - at(i + 1, j)) * relief, ny = (at(i, j - 1) - at(i, j + 1)) * relief
    const length = Math.hypot(nx, ny, 1), k = j * width + i
    normals.set([128 + nx / length * 127, 128 + ny / length * 127, 128 + 127 / length, 255], k * 4)
    // A step casts a thin shadow below it: darken where the paint just above stands proud.
    const under = clamp((Math.max(at(i, j + 2), at(i, j + 4)) - at(i, j)) * 2.4, 0, (j + .5) / height * tall < dado ? .12 : .45)
    for (let c = 0; c < 3; c++) color[k * 4 + c] *= 1 - under
  }
  const normalMap = new T.DataTexture(normals, width, height)
  normalMap.magFilter = T.LinearFilter
  normalMap.minFilter = T.LinearMipmapLinearFilter
  normalMap.generateMipmaps = true
  normalMap.anisotropy = 8
  normalMap.wrapS = normalMap.wrapT = T.RepeatWrapping
  normalMap.needsUpdate = true
  maps.map.anisotropy = 8
  const finish = new T.MeshStandardMaterial({ map: maps.map, roughnessMap: maps.relief, roughness: 1, normalMap })
  // The photograph covers 1.8 m; its own peeling gives the colour its break-up and its relief.
  const photo = kind === 'scan' ? scan('peeling_painted_wall') : undefined
  if (photo) {
    const tiled = photo.normalMap.clone()
    tiled.repeat.set(span / 1.8, tall / 1.8)
    finish.normalMap = tiled
    finish.normalScale.set(1.3, 1.3)
  }
  const detail = grain()
  finish.onBeforeCompile = shader => {
    shader.uniforms.grainMap = { value: detail }
    shader.uniforms.photoMap = { value: photo?.map ?? detail }
    const tile = (metres: number) => 'vMapUv * vec2(' + (span / metres).toFixed(3) + ', ' + (tall / metres).toFixed(3) + ')'
    shader.fragmentShader = 'uniform sampler2D grainMap;\nuniform sampler2D photoMap;\n' + shader.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 fine = texture2D(grainMap, ${tile(.4)}).rgb;
        diffuseColor.rgb *= 1. + (fine.b - .5) * .22;` + (photo ? `
        float tone = dot(texture2D(photoMap, ${tile(1.8)}).rgb, vec3(.2126, .7152, .0722));
        // Full strength on the painted plaster, faint over the glazed dado.
        diffuseColor.rgb *= mix(1., clamp(tone / .3, .45, 1.6), mix(.25, .85, step(${(dado / tall).toFixed(4)}, vMapUv.y)));` : ''))
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(normal + tbn * vec3((fine.xy * 2. - 1.) * .45, 0.));`)
      // Lamps hang above: tilt toward them brightens and away darkens, in the soft light as well as the direct.
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        #if defined(RE_IndirectDiffuse)
          vec3 above = normalize((viewMatrix * vec4(.35, 1., .25, 0.)).xyz);
          irradiance *= clamp(1. + 1.1 * dot(normal - nonPerturbedNormal, above), .45, 1.5);
        #endif`)
  }
  finish.customProgramCacheKey = () => 'clinic-wall-' + kind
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
