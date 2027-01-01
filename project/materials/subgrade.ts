import * as T from 'three'
import { canvasMap } from './canvas-map'
import { random } from '../../engine/objects'
import { lightGraphics } from '../../engine/quality'

// The damp compacted fill under paving, seen only down joints, broken edges and gaps: black silt clods with
// grit, angular chips of old concrete and a few crumbs of brick or tile bedded in it. No source shows this
// layer, so all of it is inferred. It stays dark, so that a fine crack above still reads as a shadowed joint.
const tile = 2.4 // metres covered by one copy of the maps
// The band of heights, in metres, that the parallax march reads: the floor of the deepest hollow and the top of the fill.
const floorAt = -.012, topAt = .026
// Where the standing water lies.
const waterAt = -.001

type RGB = [number, number, number]

// Smooth noise, -0.5 to 0.5, that repeats after one map with `cells` cells across it.
function lattice(r: () => number, size: number, cells: number) {
  const grid = Float32Array.from({ length: cells * cells }, () => r() - .5)
  return (x: number, y: number) => {
    const u = x * cells / size, v = y * cells / size, i = Math.floor(u), k = Math.floor(v)
    let a = u - i, b = v - k
    a *= a * (3 - 2 * a)
    b *= b * (3 - 2 * b)
    const at = (p: number, q: number) => grid[(q % cells) * cells + (p % cells)]
    return (at(i, k) * (1 - a) + at(i + 1, k) * a) * (1 - b) + (at(i, k + 1) * (1 - a) + at(i + 1, k + 1) * a) * b
  }
}

// The fill as one height field in metres with its colour, so that relief, shade and shine all line up.
function fill(size: number) {
  const r = random(1907), px = tile / size
  const height = new Float32Array(size * size), colour = new Float32Array(size * size * 3)
  const clod = lattice(r, size, 26), crumb = lattice(r, size, 90), tooth = lattice(r, size, 277)
  const stain = lattice(r, size, 7), water = lattice(r, size, 5), ragged = lattice(r, size, 19)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, a = clod(x, y), b = crumb(x, y), c = tooth(x, y), s = stain(x, y)
    height[i] = a * .012 + b * .006 + c * .0018
    const tone = 1 + a * .35 + b * .45 + c * .35
    colour[i * 3] = (40 + s * 14) * tone
    colour[i * 3 + 1] = (36 + s * 9) * tone
    colour[i * 3 + 2] = (29 + s * 4) * tone
  }

  // A broken piece: a convex outline, flat faces that slope in from its arrises, and a tilted top.
  function stone(radius: number, tint: RGB, rise: number) {
    const cx = r() * size, cy = r() * size, reach = radius / px, turn = r() * 7, long = .55 + r() * .45
    const sides = 5 + Math.floor(r() * 3), cos = Math.cos(turn), sin = Math.sin(turn)
    const edges = Array.from({ length: sides }, (_, k) => {
      const a = (k + (r() - .5) * .7) / sides * Math.PI * 2
      return [Math.cos(a), Math.sin(a), reach * (.6 + r() * .4), .45 + r() * .9]
    })
    const tiltX = (r() - .5) * .35, tiltY = (r() - .5) * .35, top = radius * rise * (.6 + r() * .5)
    // How deep it lies in the silt.
    const bed = -radius * r() * .25
    const span = Math.ceil(reach * 1.5)
    for (let dy = -span; dy <= span; dy++) for (let dx = -span; dx <= span; dx++) {
      // Wrapped onto the map, so that a piece over one edge comes back on the other.
      const x = (Math.floor(cx) + dx + size) % size, y = (Math.floor(cy) + dy + size) % size
      const i = y * size + x
      const u = dx * cos + dy * sin, v = (dy * cos - dx * sin) / long
      // Its outline and faces are chipped, not ruled.
      const nick = crumb(x, y) * reach * .22 + tooth(x, y) * reach * .12
      let inside = Infinity, face = Infinity
      for (const [nx, ny, far, slope] of edges) {
        const left = far + nick - (u * nx + v * ny)
        if (left < inside) inside = left
        if (left * slope < face) face = left * slope
      }
      if (inside <= 0) continue
      const flat = top + (u * tiltX + v * tiltY) * px
      // Steep sides under a flat top, so that it reads as a broken chip and not a soft cone.
      const h = bed + Math.min(face * px * 1.8, flat) + tooth(x, y) * .0022 + crumb(x, y) * radius * .12
      if (h <= height[i]) continue
      // Silt clings round its foot and lies in patches on its back.
      const cover = Math.min(1, (h - height[i]) / (radius * .35)) * Math.min(1, inside / 1.5)
      const dust = Math.max(0, Math.min(1, ragged(x * 3, y * 3) * 2.4 + .25))
      const show = cover * (1 - dust * .7)
      const grain = 1 + tooth(x + 7, y + 3) * .55 + crumb(x + 5, y + 9) * .3
      height[i] = h
      for (let k = 0; k < 3; k++) colour[i * 3 + k] += (tint[k] * grain - colour[i * 3 + k]) * show
    }
  }

  // Dulled by the silt they lie in: bright ones read as litter or snow from standing height.
  const concrete: RGB[] = [[86, 80, 68], [98, 91, 76], [70, 63, 51], [76, 72, 65]]
  const brick: RGB[] = [[94, 58, 42], [78, 52, 40]]
  const grit: RGB[] = [[52, 47, 38], [68, 62, 50], [18, 16, 13], [40, 33, 25], [96, 90, 78]]
  const any = (list: RGB[]) => list[Math.floor(r() * list.length)]
  for (let i = 0; i < 7000; i++) stone(.0025 + r() * r() * .006, any(grit), .7)
  // Soft clods of the silt itself give the ground its lumps between the stones.
  const clods: RGB[] = [[46, 40, 30], [34, 30, 24], [56, 48, 35]]
  for (let i = 0; i < 900; i++) stone(.008 + r() * r() * .022, any(clods), .45)
  for (let i = 0; i < 650; i++) stone(.008 + r() * r() * .019, any(i % 11 ? concrete : brick), .6)
  for (let i = 0; i < 44; i++) stone(.028 + r() * r() * .034, any(i % 8 ? concrete : brick), .45)

  // The mean height round each point, by running sums along the rows and then down the columns.
  const reach = Math.round(.014 / px), pass = new Float32Array(size * size), mean = new Float32Array(size * size)
  const blur = (from: Float32Array, to: Float32Array, step: number, line: number) => {
    for (let row = 0; row < size; row++) {
      const at = (n: number) => from[row * line + ((n + size) % size) * step]
      let sum = 0
      for (let n = -reach; n <= reach; n++) sum += at(n)
      for (let n = 0; n < size; n++) {
        to[row * line + n * step] = sum / (reach * 2 + 1)
        sum += at(n + reach + 1) - at(n - reach)
      }
    }
  }
  blur(height, pass, 1, size)
  blur(pass, mean, size, 1)

  // Hollows are shaded. Water stands in the lower ones, inside broad damp patches: level, with a crisp edge round
  // whatever stands out of it, and brown with the silt in it. Black water read as holes through the floor.
  const submerged = new Float32Array(size * size)
  const rough = new Float32Array(size * size), silty: RGB = [40, 33, 22]
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x
    const shade = Math.max(.55, Math.min(1.2, 1 + (height[i] - mean[i]) * 110))
    // Read through a warp, or the edges of the damp follow the square cells of the noise. A whole map is added
    // to keep the warped place positive; the noise repeats there.
    const wet = water(x + size + ragged(x, y) * size * .16, y + size + ragged(x + 211, y + 97) * size * .16)
    const damp = T.MathUtils.smoothstep(wet + ragged(x, y) * .3 + crumb(x, y) * .12, .08, .4)
    const pool = T.MathUtils.smoothstep(damp, .45, .7) * (1 - T.MathUtils.smoothstep(height[i], waterAt, waterAt + .0012))
    // Stones and silt just clear of the water have drawn it up: darker, with a dull sheen.
    const soaked = damp * (1 - T.MathUtils.smoothstep(height[i], waterAt + .001, waterAt + .007)) * (1 - pool)
    for (let k = 0; k < 3; k++) {
      const bed = colour[i * 3 + k] * T.MathUtils.lerp(shade, 1, pool) * (1 - damp * .14 - soaked * .16)
      // The bed still shows dimly, less the deeper it lies.
      const depth = T.MathUtils.clamp((waterAt - height[i]) / .006, 0, 1)
      colour[i * 3 + k] = T.MathUtils.lerp(bed, silty[k], pool * (.35 + .4 * depth))
    }
    submerged[i] = pool
    rough[i] = T.MathUtils.lerp(.96 - damp * .24 - soaked * .24, .12, pool)
    height[i] = T.MathUtils.lerp(height[i], waterAt, pool)
  }
  return { height, colour, rough, submerged }
}

function paint(size: number, pixel: (i: number, x: number, y: number) => RGB) {
  return canvasMap(size, size, c => {
    const image = c.createImageData(size, size)
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const i = y * size + x, [red, green, blue] = pixel(i, x, y)
      image.data.set([red, green, blue, 255], i * 4)
    }
    c.putImageData(image, 0, 0)
  })
}

// Each broad patch of the floor reads the maps from its own offset, so that one tile does not show as a grid.
// The offsets only slide the maps, never turn them, so the normal map stays true.
const scatter = `
  float siltHash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * .1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float siltNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    // The lattice repeats every 289 cells, so that a caller may wrap a large place without leaving a hard line.
    vec2 j = mod(i, 289.), k = mod(i + 1., 289.);
    return mix(mix(siltHash(j), siltHash(vec2(k.x, j.y)), f.x), mix(siltHash(vec2(j.x, k.y)), siltHash(k), f.x), f.y);
  }
  // Derivatives come from the unshifted place, so that the parallax step does not upset the choice of mip. They are
  // taken at the top of main(): inside a branch or loop they are undefined and drew a dashed line across the floor.
  vec2 siltDx, siltDy;
  // Worked out once a fragment, not at every step of the parallax march.
  float siltRag;
  vec4 scattered(sampler2D sheet, vec2 at) {
    // Ragged, or the line where one offset hands over to the next cuts straight through the pools.
    float k = siltNoise(at * 1.3) * 8. + siltRag;
    float n = floor(k);
    // A narrow hand-over, as two offsets blended together turn the grit to mush.
    return mix(textureGrad(sheet, at + sin(vec2(3., 7.) * n), siltDx, siltDy),
      textureGrad(sheet, at + sin(vec2(3., 7.) * (n + 1.)), siltDx, siltDy), smoothstep(.4, .6, fract(k)));
  }
`

// The plane itself is flat, so the view ray is followed down into the height field: near stones then stand in
// front of what lies behind them and hide it. It fades out where a walker could no longer tell.
const parallax = `
  vec2 siltShift = vec2(0);
  siltDx = dFdx(vMapUv);
  siltDy = dFdy(vMapUv);
  siltRag = siltNoise(vMapUv * 19.) * .9 + siltNoise(vMapUv * 57.) * .35;
  vec3 siltQ0 = dFdx(-vViewPosition), siltQ1 = dFdy(-vViewPosition);
  float siltNear = 1. - smoothstep(3., 6., length(vViewPosition));
  if (siltNear > 0.) {
    vec3 face = normalize(cross(siltQ0, siltQ1));
    vec3 across = cross(siltQ1, face), along = cross(face, siltQ0);
    float det = dot(siltQ0, across);
    vec3 gradU = (across * siltDx.x + along * siltDy.x) / det, gradV = (across * siltDx.y + along * siltDy.y) / det;
    vec3 eye = normalize(vViewPosition);
    // How far the ray travels across the maps while it sinks through the whole band.
    vec3 run = -eye / max(dot(eye, face), .25) * ${(topAt - floorAt).toFixed(4)} * siltNear;
    vec2 reach = vec2(dot(gradU, run), dot(gradV, run));
    // The surface drawn is the mean level, so the march starts above it.
    float level = ${(topAt / (topAt - floorAt)).toFixed(4)};
    vec2 start = -reach * level;
    float depth = 0., before = 0., gap = 0.;
    for (int i = 0; i <= 16; i++) {
      depth = float(i) / 16.;
      gap = 1. - scattered(roughnessMap, vMapUv + start + reach * depth).r - depth;
      if (gap <= 0.) break;
      before = gap;
    }
    // Between the last two steps.
    depth -= gap < 0. ? gap / (gap - before) / 16. : 0.;
    siltShift = start + reach * depth;
  }
`

// Sand and fine grit below the size of a texel, worked out where it is seen and faded before it can shimmer.
const sand = `
  float siltGrain(vec2 at, float cell) {
    vec2 p = at * ${tile.toFixed(2)} / cell;
    float fade = 1. - smoothstep(.35, 1., max(length(dFdx(p)), length(dFdy(p))));
    return (siltNoise(mod(p, 289.)) - .5) * fade;
  }
  // Two sizes of grain, each turned its own way, or their square cells line up and show as a weave.
  float siltSandAt(vec2 at) {
    float coarse = siltGrain(mat2(.8, .6, -.6, .8) * at, .006) * .6;
    float fine = siltGrain(mat2(.38, -.92, .92, .38) * at, .0022);
    return (coarse + fine) * mix(.25, 1., smoothstep(.35, .7, siltNoise(at * 11.)));
  }
  // Crumbs of silt about a finger joint across, finer than the maps can hold.
  float siltCrumbAt(vec2 at) {
    return siltGrain(mat2(.92, .39, -.39, .92) * at, .017) * .65 + siltGrain(mat2(.55, -.84, .84, .55) * at, .009) * .35;
  }
  // Loose chips too small for the maps: at most one worn, broken piece to a cell, kept inside it.
  // Gives its height, 0 to 1, its own tone and the shadow close round its foot.
  vec3 siltChip(vec2 at, float cell) {
    vec2 p = at * ${tile.toFixed(2)} / cell;
    float fade = 1. - smoothstep(.12, .45, max(length(dFdx(p)), length(dFdy(p))));
    // The cells are bent out of true, or the pieces stand in rows.
    p += (vec2(siltNoise(p * .31), siltNoise(p * .31 + 31.)) - .5) * 1.1;
    vec2 cellCentre = floor(p) + .5;
    vec2 i = mod(floor(p), 289.);
    vec2 offset = (vec2(siltHash(i + 3.), siltHash(i + 11.)) - .5) * .36;
    vec2 q = p - cellCentre - offset;
    // Taper the largest chips and their shadows to zero before the nearest cell edge.
    float room = .5 - max(abs(offset.x), abs(offset.y));
    float taper = 1. - smoothstep(room - .08, room, length(q));
    float turn = siltHash(i + 19.) * 6.283;
    q = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * q;
    q.y *= 1.1 + siltHash(i + 23.) * .5;
    float size = .09 + .23 * siltHash(i + 29.) * siltHash(i + 31.) + .05 * siltHash(i + 41.);
    float far = max(max(dot(q, vec2(.97, .26)), dot(q, vec2(-.71, .7))), max(dot(q, vec2(-.5, -.87)), dot(q, vec2(.42, -.91))));
    // Knocked about until the corners are blunt, with chipped edges, so that no side is a ruled line.
    far = mix(far, length(q), .6);
    far += (siltNoise(p * 5.) - .5) * .14 + (siltNoise(p * 13.) - .5) * .07;
    // Swept into drifts, with nearly bare silt between them.
    // Decide once per chip so a drift boundary cannot slice through its face.
    float drift = smoothstep(.35, .7, siltNoise((cellCentre + offset) * .17));
    float there = step(.96 - .65 * drift, siltHash(i)) * fade * taper;
    // A rounded shoulder under a lumpy top.
    float height = smoothstep(0., size * .7, size - far) * (.7 + .6 * siltNoise(p * 7. + 4.)) * there;
    float foot = (1. - smoothstep(size - .02, size + .12, far)) * (1. - smoothstep(0., .3, height)) * there;
    return vec3(height, siltHash(i + 37.), foot);
  }
  // The height of grit and loose chips over the maps, in metres.
  float siltRelief(vec2 at) {
    return siltSandAt(at) * .0007 + siltCrumbAt(at) * .0055 + siltChip(at, .014).x * .0017 + siltChip(at + .37, .033).x * .0035;
  }
`

function unrepeated(material: T.MeshStandardMaterial) {
  material.customProgramCacheKey = () => 'subgrade-parallax'
  material.onBeforeCompile = shader => {
    const swap = (chunk: 'map_fragment' | 'roughnessmap_fragment' | 'normal_fragment_maps', sheet: string, at: string) => {
      shader.fragmentShader = shader.fragmentShader.replace(`#include <${chunk}>`,
        T.ShaderChunk[chunk].replaceAll(`texture2D( ${sheet}, ${at} )`, `scattered( ${sheet}, ${at} + siltShift )`))
    }
    swap('map_fragment', 'map', 'vMapUv')
    swap('roughnessmap_fragment', 'roughnessMap', 'vRoughnessMapUv')
    swap('normal_fragment_maps', 'normalMap', 'vNormalMapUv')
    // Whole areas lie darker or drier than their neighbours.
    shader.fragmentShader = shader.fragmentShader
      // The maps' varyings and samplers are declared by here.
      .replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\n' + scatter + sand)
      .replace('void main() {', 'void main() {\n' + parallax)
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= .75 + .5 * siltNoise(vMapUv * .83 + 5.);
        // Gritty in some patches and washed smooth in others.
        float siltSand = siltSandAt(vMapUv + siltShift);
        // Wet grit still breaks up highlights until water covers it.
        vec2 siltFinish = scattered(roughnessMap, vMapUv + siltShift).gb;
        float siltExposed = 1. - siltFinish.y;
        float siltDry = smoothstep(.3, .85, siltFinish.x);
        float siltDetail = siltExposed * mix(.55, 1., siltDry);
        diffuseColor.rgb *= 1. + (siltSand * .6 + siltCrumbAt(vMapUv + siltShift) * .7) * siltDetail;
        vec3 siltSmall = siltChip(vMapUv + siltShift, .014), siltLarge = siltChip(vMapUv + siltShift + .37, .033);
        vec3 siltPiece = siltLarge.x > 0. ? siltLarge : siltSmall;
        // Silted grey mortar and concrete mostly, a few dark or brick red. None shows through standing water.
        vec3 siltStone = mix(vec3(.034, .028, .018), vec3(.105, .09, .064), siltPiece.y * siltPiece.y);
        if (siltPiece.y > .94) siltStone = vec3(.065, .029, .018);
        diffuseColor.rgb *= 1. - .3 * max(siltSmall.z, siltLarge.z) * siltDetail;
        // Its face is mottled, and silt still lies over part of it.
        vec2 siltFace = (vMapUv + siltShift) * ${tile.toFixed(2)};
        siltStone *= 1. + siltSand * .9 + (siltNoise(siltFace * 410.) - .5) * .5;
        float siltBare = .3 + .5 * smoothstep(.3, .65, siltNoise(siltFace * 190. + 7.));
        diffuseColor.rgb = mix(diffuseColor.rgb, siltStone, smoothstep(0., .45, siltPiece.x) * siltDetail * siltBare);`)
      // The grains stand up to the light too, except under water, which lies level over them.
      .replace('#include <lights_physical_fragment>', `{
          // Its slope is read from the height at each pixel. dFdx of the height is shared by blocks of four
          // pixels, which drew the grit as a cross-hatch of little squares close up.
          vec2 at = vMapUv + siltShift;
          float e = max(.5 * max(length(siltDx), length(siltDy)), 1e-5);
          float here = siltRelief(at);
          vec2 slope = vec2(siltRelief(at + vec2(e, 0)) - here, siltRelief(at + vec2(0, e)) - here) / e * siltDetail;
          vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
          vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
          float det = dot(sx, r1);
          normal = normalize(abs(det) * normal - sign(det) * (dot(slope, siltDx) * r1 + dot(slope, siltDy) * r2));
        }
        #include <lights_physical_fragment>`)
  }
}

let made: T.MeshStandardMaterial | undefined
export function subgrade() {
  if (made) return made
  // Phones keep the colour alone, at half the size.
  const size = lightGraphics ? 512 : 768
  const { height, colour, rough, submerged } = fill(size)
  const map = paint(size, i => [colour[i * 3], colour[i * 3 + 1], colour[i * 3 + 2]])
  made = new T.MeshStandardMaterial({ map, roughness: lightGraphics ? .95 : 1, metalness: 0 })
  // box() lays the maps at true scale from this width.
  made.userData.grain = tile
  if (lightGraphics) return made
  const px = tile / size
  const at = (x: number, y: number) => height[((y + size) % size) * size + (x + size) % size]
  // The canvas runs down the map, so its rows count against the second axis.
  const normal = paint(size, (_, x, y) => {
    const u = (at(x - 1, y) - at(x + 1, y)) / (2 * px), v = (at(x, y + 1) - at(x, y - 1)) / (2 * px)
    const k = 127.5 / Math.hypot(u, v, 1)
    return [127.5 + u * k, 127.5 + v * k, 127.5 + k]
  })
  // Red stores height for parallax, green is Three's roughness and blue marks standing water.
  const gloss = paint(size, i => [
    T.MathUtils.clamp((height[i] - floorAt) / (topAt - floorAt), 0, 1) * 255,
    rough[i] * 255,
    submerged[i] * 255,
  ])
  normal.colorSpace = gloss.colorSpace = T.NoColorSpace
  // Seen mostly at a slant, from standing height.
  map.anisotropy = normal.anisotropy = gloss.anisotropy = 8
  made.normalMap = normal
  made.roughnessMap = gloss
  unrepeated(made)
  return made
}
