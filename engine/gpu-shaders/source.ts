import * as T from 'three'
import { translate, type Translated } from './translate.ts'
import type { Defines } from './tokens.ts'

// Takes a finish's WebGL shader apart. Skin, copies, lamps, shadows and fog are left to the WebGPU renderer. The rest,
// which is where the project's own code goes, is turned into parts that run between them:
//   vertex 0: up to where the point is placed    vertex 1: what follows from where it lies in the world
//   fragment 0: colour, relief and gloss         fragment 1: what is done to the lit colour
//   fragment 2: what is done to the light that arrives, before it is thrown back    fragment 3: and after that
export type Finish = { vertex: Translated, fragment: Translated, moves: boolean, places: boolean, tints: boolean, fogged: boolean,
  bends: boolean, dyes: boolean, backlit: boolean, wrapWidth?: [number, number, number] }

const heads = ['common', 'color_pars_vertex', 'uv_pars_vertex', 'normal_pars_vertex', 'color_pars_fragment', 'uv_pars_fragment',
  'map_pars_fragment',
  'alphamap_pars_fragment', 'alphatest_pars_fragment', 'emissivemap_pars_fragment', 'lightmap_pars_fragment', 'aomap_pars_fragment',
  'normal_pars_fragment', 'bumpmap_pars_fragment', 'normalmap_pars_fragment', 'roughnessmap_pars_fragment', 'metalnessmap_pars_fragment',
    'specularmap_pars_fragment', 'packing']
const bodies = ['uv_vertex', 'color_vertex', 'beginnormal_vertex', 'begin_vertex', 'map_fragment', 'color_fragment', 'alphamap_fragment',
  'alphatest_fragment', 'roughnessmap_fragment', 'metalnessmap_fragment', 'specularmap_fragment', 'normal_fragment_begin', 'normal_fragment_maps',
    'emissivemap_fragment']

function filled(text: string, keep: string[]): string {
  return text.replace(/^[ \t]*#include +<([\w.]+)>/gm, (_, name: string) =>
    keep.includes(name) ? filled((T.ShaderChunk as Record<string, string>)[name], keep) : '')
}

function halves(text: string) {
  const at = text.search(/void\s+main\s*\(\s*\)\s*\{/), open = text.indexOf('{', at)
  return { head: text.slice(0, at), main: text.slice(open + 1, text.lastIndexOf('}')) }
}

function cut(text: string, mark: RegExp, what: string) {
  const found = mark.exec(text)
  if (!found) throw Error('The shader has no ' + what)
  return [text.slice(0, found.index), text.slice(found.index + found[0].length)]
}

const bare = (text: string) => text.replace(/\/\/[^\n]*/g, '').replace(/\s+/g, '')

// A fitted skin changes the cosine in the diffuse term, inside Three's direct light function.
// Read its RGB widths from the patch, including older exported shaders with their own values.
function wrapOf(head: string): Finish['wrapWidth'] {
  if (!head.includes('BRDF_Lambert')) return
  const fragment = bare(head)
  const at = fragment.indexOf('vec3wrap=clamp((dot(geometryNormal,directLight.direction)+width)/(1.+width),0.,1.);' +
    'reflectedLight.directDiffuse+=wrap*directLight.color*BRDF_Lambert(material.diffuseColor);')
  if (at < 0) return
  const values = /vec3width=vec3\(([^()]+)\);$/.exec(fragment.slice(0, at))?.[1].split(',').map(Number)
  if (values?.length === 3 && values.every(n => Number.isFinite(n) && n >= 0)) return [values[0], values[1], values[2]]
}

export function takeApart(vertex: string, fragment: string, stock: { vertex: string, fragment: string }, defines: Defines): Finish {
  const v = halves(vertex), f = halves(fragment)
  // Eye-facing particles can replace project_vertex entirely. Run their own
  // projection after the renderer has placed the vertices, without overwriting it.
  const projected = /#include <project_vertex>/
  const custom = !projected.test(v.main) && /gl_Position\s*=\s*projectionMatrix\s*\*/.test(v.main)
  const mark = custom ? /#include <skinning_vertex>/ : projected
  const [before, after] = cut(v.main, mark, 'place for the point')
  const added = /vec3\s+outgoingLight\s*=[^;]*;/
  const [surface, light] = cut(f.main, added, 'lit colour')
  // The basic finish has no lamps, so its surface ends where it begins to add up.
  const [look, lamps] = cut(surface,
    /<lights_\w+_fragment>/.test(surface) ? /#include <lights_(?:physical|lambert|phong)_fragment>/ : /#include <specularmap_fragment>/,
      'lamps')
  // The marks of the lamps are taken out: 'reflectedLight' is a structure of Three.js.
  const plain = (text: string) => text.replace(/ReflectedLight\s+reflectedLight\s*=[^;]*;/, '').replace(/\breflectedLight\.(\w+)/g,
    'reflected_$1')
  const usual = cut(halves(stock.fragment).main, added, 'lit colour')[1]
  const vertexKnown = { position: 'vec3', normal: 'vec3', uv: 'vec2', uv1: 'vec2', uv2: 'vec2', uv3: 'vec2', modelMatrix: 'mat4',
    modelViewMatrix: 'mat4', projectionMatrix: 'mat4',
    viewMatrix: 'mat4', normalMatrix: 'mat3', cameraPosition: 'vec3', gl_Position: 'vec4', instanceMatrix: 'mat4', instanceColor: 'vec3',
      color: 'USE_COLOR_ALPHA' in defines ? 'vec4' : 'vec3' }
  const fragmentKnown = { viewMatrix: 'mat4', cameraPosition: 'vec3', gl_FrontFacing: 'bool', gl_FragCoord: 'vec4', gl_FragColor: 'vec4',
    outgoingLight: 'vec3', irradiance: 'vec3', iblIrradiance: 'vec3', radiance: 'vec3', lightMapIrradiance: 'vec3',
    geometryNormal: 'vec3', geometryViewDir: 'vec3', geometryPosition: 'vec3', vViewPosition: 'vec3', reflected_directDiffuse: 'vec3',
      reflected_indirectDiffuse: 'vec3', reflected_directSpecular: 'vec3', reflected_indirectSpecular: 'vec3' }
  const tints = bare(light) !== bare(usual)
  const placed = custom ? '' : '\nvec4 mvPosition = modelViewMatrix * vec4(transformed, 1.); gl_Position = projectionMatrix * mvPosition;\n'
  const vertexParts = [filled(before, bodies), placed + filled(after, [])]
  const finish = 'gl_FragColor = vec4(outgoingLight, diffuseColor.a);'
  const lightPart = filled(plain(light).replace('#include <opaque_fragment>', finish), [])
  // The steps of the lamps themselves are the renderer's. What stands between them is the project's.
  const [arriving, thrown = ''] = plain(lamps).split('#include <lights_fragment_end>'), bend = filled(arriving, [])
  const dye = filled(thrown, [])
  // A basic finish has no lamps to stand between.
  const lit = /<lights_\w+_fragment>/.test(surface), bends = lit && !!bare(bend), dyes = lit && !!bare(dye)
  // Thin cloth and leaves add a second Lambert term inside Three's direct light function.
  // The node lighting model runs that function, so keep its input even though main never reads it.
  const backlit = lit && f.head.includes('through') && bare(f.head).includes(
    'through*saturate(-dot(geometryNormal,directLight.direction))*directLight.color*BRDF_Lambert(material.diffuseColor)')
  return {
    vertex: translate(filled(v.head, heads), vertexParts, defines, vertexKnown, 'vertex'),
    fragment: translate(filled(f.head, heads), [filled(plain(look), bodies), tints ? lightPart : '', bends ? bend : '', dyes ? dye : ''],
      // The colour of a copy reaches this stage as the colour of a point does.
      'USE_INSTANCING_COLOR' in defines ? { ...defines, USE_COLOR: '' } : defines, fragmentKnown, 'fragment', backlit ? ['through'] : []),
    moves: bare(before) !== bare(cut(halves(stock.vertex).main, mark, 'place for the point')[0]),
    places: /gl_Position/.test(after), tints, fogged: /#include <fog_fragment>/.test(light),
    bends, dyes, backlit, wrapWidth: lit ? wrapOf(f.head) : undefined,
  }
}

type Finished = T.MeshStandardMaterial & Partial<Pick<T.MeshPhongMaterial, 'bumpMap'>>
const maps = ['map', 'alphaMap', 'lightMap', 'aoMap', 'bumpMap', 'normalMap', 'emissiveMap', 'roughnessMap', 'metalnessMap'] as const

// What the WebGL renderer defines for a finish on a thing, as far as the parts above read it.
export function definesOf(material: T.Material, object: T.Object3D, geometry: T.BufferGeometry, samples = 1): Defines {
  const look = material as Finished, defines: Defines = { USE_UV: '' }
  const set = (name: string, on: unknown) => { if (on) defines[name] = '' }
  const { defines: own = {} } = material as T.ShaderMaterial
  for (const [name, value] of Object.entries(own)) if (value !== false) defines[name] = String(value)
  for (const name of maps) {
    const map = look[name] as T.Texture | null | undefined
    if (!map) continue
    defines['USE_' + name.toUpperCase()] = ''
    defines[name.toUpperCase() + '_UV'] = 'uv' + (map.channel || '')
    if (map.channel) defines['USE_UV' + map.channel] = ''
  }
  set(look.normalMapType === T.ObjectSpaceNormalMap ? 'USE_NORMALMAP_OBJECTSPACE' : 'USE_NORMALMAP_TANGENTSPACE', look.normalMap)
  const gloss = look.isMeshStandardMaterial
  set('USE_ENVMAP', look.envMap)
  set('RE_IndirectDiffuse', !(material as T.MeshBasicMaterial).isMeshBasicMaterial)
  set('RE_IndirectSpecular', gloss)
  set('STANDARD', gloss)
  set('PHYSICAL', (look as unknown as T.MeshPhysicalMaterial).isMeshPhysicalMaterial)
  set('FLAT_SHADED', look.flatShading)
  set('DOUBLE_SIDED', material.side === T.DoubleSide)
  set('FLIP_SIDED', material.side === T.BackSide)
  set('USE_INSTANCING', (object as T.InstancedMesh).isInstancedMesh)
  set('USE_INSTANCING_COLOR', (object as T.InstancedMesh).instanceColor)
  const colour = geometry.getAttribute('color')
  // Colours of four parts turn on both.
  set('USE_COLOR', material.vertexColors && colour)
  set('USE_COLOR_ALPHA', material.vertexColors && colour?.itemSize === 4)
  const coverage = material.alphaToCoverage && samples > 1
  set('ALPHA_TO_COVERAGE', coverage)
  set('USE_ALPHATEST', material.alphaTest > 0)
  set('OPAQUE', !material.transparent && material.blending === T.NormalBlending && !coverage)
  return defines
}
