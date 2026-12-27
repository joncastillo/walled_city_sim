// The shared surface library for Building 1 parts. A GLB material marked 'library' by tools-project/blender/b1/common.py
// carries only a colour and UVs in metres; here its name picks the surface, so every object shares one set of maps.
// No map is shown raw: each only modulates the object's own colour, and grime, damp and wear are laid on by world
// position, so no two copies are marked alike.
import * as T from 'three'
import { scan } from '../../../materials/scans'
import type { ScanId } from '../../../materials/scan-catalog'

type Texel = [shade: number, height: number, rough: number]
type Surface = {
  words: RegExp, span: number, bump: number, roughness: number, metalness?: number, wear: number,
  // Either a CC0 scan from public/surfaces (mean: its average brightness, linear) or a tile made here.
  scan?: ScanId, mean?: number, upright?: boolean, flat?: boolean, chipped?: boolean, make?: (x: number, y: number, noise: (nx: number, ny: number) => number) => Texel,
}

const thread = (t: number) => Math.sin(t * Math.PI * 2 * 48)
// First match wins; the last takes everything else as brushed gloss paint.
const surfaces: Record<string, Surface> = {
  // Painted joinery: the grain only shows as relief under the paint, and the rounded edges are chipped to timber.
  joinery: { words: /joinery|room-paint/i, span: .45, bump: .35, roughness: .5, wear: .55, scan: 'wood_table_001', mean: .015, upright: true, flat: true, chipped: true },
  wood: { words: /wood|oil|frame/i, upright: true, span: .5, bump: .3, roughness: .5, wear: .5, scan: 'wood_table_001', mean: .015 },
  rust: { words: /rust|tarnish|damp/i, span: .35, bump: .8, roughness: 1, metalness: .35, wear: .5, scan: 'rusty_metal_02', mean: .31 },
  brass: { words: /brass|copper|gilt/i, span: .2, bump: .3, roughness: .42, metalness: .85, wear: .6, make: (_x, _y, n) => {
    const tarnish = Math.max(0, n(7, 7) - .5) * 1.8, fine = n(90, 90)
    return [1 + (fine - .5) * .18 - tarnish * .45, fine * .3, .75 + tarnish * .5]
  } },
  leather: { words: /maroon|cord|rubber|black|leather/i, span: .3, bump: .9, roughness: .75, wear: .3, scan: 'brown_leather' },
  cloth: { words: /linen|pink|cuff|hem|band|towel|cotton/i, span: .12, bump: .45, roughness: 1, wear: .35, make: (x, y, n) => {
    // Hand-loomed: each thread wanders and swells, or the weave reads as a grid of dots.
    const warp = thread(x + (n(12, 40) - .5) * .014), weft = thread(y + (n(40, 12) - .5) * .014)
    const over = (warp > 0) !== (weft > 0) ? warp * warp : weft * weft
    return [.94 + over * .09 + (n(48, 3) + n(3, 48) - 1) * .2 + (n(9, 9) - .5) * .1, over, 1]
  } },
  paper: { words: /paper|mount|buff|biscuit|label/i, span: .15, bump: .25, roughness: .92, wear: .7, make: (_x, _y, n) => {
    const pulp = n(128, 128), fibre = n(90, 14)
    return [1 + (pulp - .5) * .16 + (fibre - .5) * .12, pulp, 1]
  } },
  paint: { words: /./, span: .25, bump: .35, roughness: .55, wear: 1, make: (_x, _y, n) => {
    const stroke = n(96, 8), knock = Math.max(0, n(40, 40) - .74) * 3
    return [1 + (stroke - .5) * .14 - knock * .55, stroke * .4 - knock, .9 + knock]
  } },
}

function tile(make: NonNullable<Surface['make']>, seed: number) {
  const size = 256, shade = new Uint8Array(size * size * 4), height = new Float32Array(size * size)
  const hash = (i: number, j: number, s: number) => {
    let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s, 1442695041)
    h = Math.imul(h ^ (h >>> 13), 1274126177)
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295
  }
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = i / size, y = j / size
    const noise = (nx: number, ny: number) => {
      const fx = x * nx, fy = y * ny, a = Math.floor(fx), b = Math.floor(fy), u = fx - a, v = fy - b
      const at = (p: number, q: number) => hash(p % nx, q % ny, seed + nx * 31 + ny)
      const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v)
      return (at(a, b) * (1 - su) + at(a + 1, b) * su) * (1 - sv) + (at(a, b + 1) * (1 - su) + at(a + 1, b + 1) * su) * sv
    }
    const [tone, lift, rough] = make(x, y, noise), k = j * size + i
    height[k] = lift
    // Red: brightness about one half. Green: roughness.
    shade.set([Math.min(255, Math.max(0, tone * 128)), Math.min(255, Math.max(0, rough * 255)), 128, 255], k * 4)
  }
  const normals = new Uint8Array(size * size * 4)
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const at = (a: number, b: number) => height[((b + size) % size) * size + (a + size) % size]
    const x = (at(i - 1, j) - at(i + 1, j)) * 1.5, y = (at(i, j - 1) - at(i, j + 1)) * 1.5, l = Math.hypot(x, y, 1)
    normals.set([128 + x / l * 127, 128 + y / l * 127, 128 + 127 / l, 255], (j * size + i) * 4)
  }
  const texture = (data: Uint8Array) => {
    const map = new T.DataTexture(data, size, size)
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.magFilter = T.LinearFilter
    map.minFilter = T.LinearMipmapLinearFilter
    map.generateMipmaps = true
    map.anisotropy = 8
    map.needsUpdate = true
    return map
  }
  return { map: texture(shade), normalMap: texture(normals) }
}

// Paint knocked off where a face turns: rounded edges are the only places a normal leaves the three axes.
// The paint left round each chip stands proud of the timber, caught pale on its lip.
const chips = `
      vec3 turned = abs(inverseTransformDirection(normalize(vNormal), viewMatrix));
      float edge = 1. - smoothstep(.93, .995, max(turned.x, max(turned.y, turned.z)));
      float patchy = wornNoise(vWorn * 46.) * .65 + wornNoise(vWorn * 130.) * .35;
      float knocked = smoothstep(.5, .54, patchy) * edge;
      diffuseColor.rgb *= 1. + .35 * smoothstep(.44, .49, patchy) * edge * (1. - knocked);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.16, .085, .04), knocked);`

// Surfaces only rooms swept by texturise use, matched first, so finished parts elsewhere keep theirs.
const extra: Record<string, Surface> = {
  steel: { words: /steel|silver|tin|iron|alumin|plate/i, span: .5, bump: .2, roughness: .42, metalness: .75, wear: .7, make: (x, y, n) => {
    const brush = n(3, 180), speck = Math.max(0, n(48, 48) - .72) * 2.4
    return [1 + (brush - .5) * .2 - speck * .5, brush * .2 - speck, .8 + speck]
  } },
  timber: { words: /wood|board|lid$|shelf|plank/i, span: .45, bump: .7, roughness: .7, wear: .6, scan: 'wood_table_001', mean: .019, upright: true },
  // Dried stems, roots and split bamboo: long fibres with dark specks.
  fibre: { words: /dried|stalk|straw|rattan|bamboo|basket|herb|husk/i, span: .25, bump: .8, roughness: .95, wear: .8, make: (_x, _y, n) => {
    const strand = n(6, 90), speck = Math.max(0, n(56, 56) - .66) * 2.6
    return [1 + (strand - .5) * .16 - speck * .35, strand * .8 - speck * .3, 1]
  } },
  glaze: { words: /glaze|porcelain|china|soap|ashtray|bakelite|enamel|flask|biscuit-tin|red/i, span: .18, bump: .2, roughness: .28, wear: .55, make: (_x, _y, n) => {
    const pool = n(5, 5), pin = Math.max(0, n(64, 64) - .74) * 3
    return [1 + (pool - .5) * .45 - pin * .6, -pin * .5 + pool * .1, 1 + pin * 2]
  } },
  kraft: { ...surfaces.paper, words: /kraft|tape|card|calendar|carton|chart|mount|newsprint|tissue|binding/i },
  twine: { ...surfaces.cloth, words: /tie|twine|sack|flex|rope|string|thread|knot|fringe/i, span: .05 },
  garment: { ...surfaces.cloth, words: /^(blue|navy|drab|rose|check|knit|rag|shirt|vest|satchel)$|silk|wool|slip|robe|sash|lace|br-net|br-b#/i },
  // Everything else painted or enamelled: soft mottle, without the knocks and brush strokes that speckle small things.
  enamel: { words: /(?!)/, span: .3, bump: .08, roughness: .42, wear: .7, make: (_x, _y, n) => {
    const pool = n(5, 5), fine = n(64, 64)
    return [1 + (pool - .5) * .3 + (fine - .5) * .08, pool * .1, 1]
  } },
}
const all = { ...surfaces, ...extra }

const tiles = new Map<string, ReturnType<typeof tile>>()
const made = new Map<string, T.MeshStandardMaterial>()

function finish(source: T.MeshStandardMaterial, kind: string) {
  const s = all[kind], key = kind + source.color.getHexString() + source.vertexColors + (source.userData.library === 'room' ? source.metalness + source.name : '')
  let m = made.get(key)
  if (m) return m
  m = new T.MeshStandardMaterial({ color: source.color, vertexColors: source.vertexColors, roughness: s.roughness, metalness: s.metalness ?? 0, side: source.side })
  if (source.userData.library === 'room' && source.metalness > .3) m.metalness = Math.min(source.metalness, m.metalness)
  m.name = source.name
  m.userData.textured = true
  if (s.scan) {
    const maps = scan(s.scan, s.scan === 'brown_leather' ? new T.Texture() : undefined)
    if (s.scan !== 'brown_leather' && !s.flat) m.map = maps.map
    m.normalMap = maps.normalMap
    m.roughnessMap = maps.roughnessMap
  } else {
    let own = tiles.get(kind)
    if (!own) tiles.set(kind, own = tile(s.make!, kind.length * 101))
    m.map = own.map
    m.normalMap = own.normalMap
    m.roughnessMap = own.map
    // For the chunk export, which cannot run the shader below.
    m.userData.shadeInRed = true
  }
  m.normalScale.set(s.bump, s.bump)
  const mean = s.scan ? s.mean ?? 1 : .216 // a made tile stores one as mid grey
  m.userData.libraryWear = {
    scan: !!s.scan, mean: +mean.toFixed(3), wear: +s.wear.toFixed(3), chipped: !!s.chipped,
    soil: +(s.wear * .42).toFixed(3), dirt: +(s.wear * .7).toFixed(3),
  }
  m.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 vWorn;\n' + shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n  vWorn = (modelMatrix * vec4(transformed, 1.)).xyz;')
    shader.fragmentShader = `varying vec3 vWorn;
      float wornHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float wornNoise(vec3 p) {
        vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(mix(wornHash(i), wornHash(i + vec3(1,0,0)), f.x), mix(wornHash(i + vec3(0,1,0)), wornHash(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(wornHash(i + vec3(0,0,1)), wornHash(i + vec3(1,0,1)), f.x), mix(wornHash(i + vec3(0,1,1)), wornHash(i + vec3(1,1,1)), f.x), f.y), f.z);
      }\n` + shader.fragmentShader.replace('#include <map_fragment>', `
      #ifdef USE_MAP
        float tone = dot(texture2D(map, vMapUv).${s.scan ? 'rgb, vec3(.2126, .7152, .0722)' : 'rrr, vec3(.3333)'}) / ${mean.toFixed(3)};
        diffuseColor.rgb *= clamp(${s.scan ? 'mix(1., tone, .75)' : 'texture2D(map, vMapUv).r * 1.992'}, .45, 1.7);
      #endif
      // Smoke and hand grime in soft patches, damp brown blooms, and small chips to a pale ground.
      float soil = wornNoise(vWorn * 9.) * .65 + wornNoise(vWorn * 31.) * .35;
      diffuseColor.rgb *= 1. - smoothstep(.46, .8, soil) * ${(s.wear * .42).toFixed(3)};
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.82, .66, .46), smoothstep(.55, .8, wornNoise(vWorn * 5. + 7.)) * ${s.wear.toFixed(3)});
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .15, .1), smoothstep(.8, .84, wornNoise(vWorn * 70.) * .7 + soil * .3) * ${(s.wear * .7).toFixed(3)});
      ${s.chipped ? chips : ''}`)
    if (!s.scan) shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', `float roughnessFactor = roughness;
      #ifdef USE_ROUGHNESSMAP
        roughnessFactor *= texture2D(roughnessMap, vRoughnessMapUv).g;
      #endif`)
  }
  m.customProgramCacheKey = () => 'b1-library-' + kind
  made.set(key, m)
  return m
}

/** Swaps a loaded part's marked materials for the shared ones. Call once per mesh, at load. */
export function dress(mesh: T.Mesh) {
  const source = mesh.material as T.MeshStandardMaterial
  if (!source.userData.library) return
  const short = source.name.replace(/^(small|room|med|couch|herb|chart|door)-?/, '')
  const order = source.userData.library === 'room' ? [...Object.keys(extra), ...Object.keys(surfaces)] : Object.keys(surfaces)
  let kind = order.find(k => all[k].words.test(k === 'joinery' ? source.name : short)) ?? 'paint'
  // A metal pot or tin stays metal, not gloss paint.
  if (source.userData.library === 'room' && kind === 'paint') kind = source.metalness > .3 ? 'steel' : 'enamel'
  const uv = mesh.geometry.attributes.uv
  if (uv && !mesh.geometry.userData.spanned) {
    mesh.geometry.userData.spanned = true
    const { span, upright } = all[kind]
    // UVs arrive in metres with u along the piece; a timber scan has its grain along v.
    for (let i = 0; i < uv.count; i++) {
      const a = uv.getX(i) / span, b = uv.getY(i) / span
      uv.setXY(i, upright ? b : a, upright ? a : b)
    }
  }
  mesh.material = finish(source, kind)
}

/** Gives every still-plain mesh under `root` a library surface, laid out in metres by the way each face turns. For
 *  rooms whose parts carry no UVs for it: nothing is left a single flat colour. Glass and water keep their own. */
export function texturise(root: T.Object3D) {
  root.updateMatrixWorld(true)
  const size = new T.Vector3(), at = new T.Vector3(), turn = new T.Vector3()
  root.traverse(o => {
    const mesh = o as T.Mesh, source = mesh.material as T.MeshStandardMaterial
    if (!mesh.isMesh || Array.isArray(source) || !source.isMeshStandardMaterial || source.map || source.transparent
      || source.userData.textured || source.userData.library || Object.hasOwn(source, 'onBeforeCompile')
      || /glass|water|gap|sacking/i.test(source.name) || source.emissive.getHex()) return
    const geometry = mesh.geometry = mesh.geometry.clone()
    if (!geometry.attributes.normal) geometry.computeVertexNormals()
    const points = geometry.attributes.position, normals = geometry.attributes.normal, uv = new Float32Array(points.count * 2)
    size.setFromMatrixScale(mesh.matrixWorld)
    for (let i = 0; i < points.count; i++) {
      at.fromBufferAttribute(points, i).multiply(size)
      turn.fromBufferAttribute(normals, i)
      const x = Math.abs(turn.x), y = Math.abs(turn.y), z = Math.abs(turn.z)
      uv.set(y >= x && y >= z ? [at.x, at.z] : x >= z ? [at.z, at.y] : [at.x, at.y], i * 2)
    }
    geometry.setAttribute('uv', new T.BufferAttribute(uv, 2))
    delete geometry.userData.spanned
    source.userData.library = 'room'
    dress(mesh)
    delete source.userData.library
  })
}
