import * as T from 'three'

type Panel = { mesh: T.Mesh, face: number, w: number, h: number, u: number, v: number, corners: number[][] }
// Corner order of one face: box and plane geometry go row by row, hand-made quads go round the edge.
const rows = [[0, 1], [1, 1], [0, 0], [1, 0]], loop = [[0, 0], [1, 0], [1, 1], [0, 1]]
export type BakeInfo = { key: string, size: number, scale: number }

// Give every sizable box in a room its own patch of one light map.
// Flat meshes marked userData.bakeQuads ('rows' or 'loop', four corners a face) get patches too. With quadsOnly
// they are the only ones, so a few surfaces can be picked out of a large scene.
// The layout is repeatable, so the baker and the game agree without storing coordinates.
export function unwrapBoxes(room: T.Object3D, size: number, pad = 3, quadsOnly = !!room.userData.quadsOnly) {
  const panels: Panel[] = []
  const meshes: T.Mesh[] = []
  // Parts facing another light source can opt out with userData.liveLight.
  function visit(object: T.Object3D) {
    if (object.userData.liveLight || object.userData.excludeFromBake) return
    collect(object)
    object.children.forEach(visit)
  }
  function collect(object: T.Object3D) {
    if (!(object instanceof T.Mesh)) return
    if (object.material.transparent || object.material.isMeshBasicMaterial) return
    if (object.userData.bakeQuads) return quads(object)
    if (quadsOnly || object.geometry.type !== 'BoxGeometry') return
    if (object.geometry.attributes.position.count !== 24) return
    const { width, height, depth } = object.geometry.parameters
    const faces = [[depth, height], [depth, height], [width, depth], [width, depth], [width, height], [width, height]]
    if (Math.max(...faces.map(([w, h]) => w * h)) < .03) return
    meshes.push(object)
    faces.forEach(([w, h], face) => panels.push({ mesh: object, face, w, h, u: 0, v: 0, corners: rows }))
  }
  function quads(mesh: T.Mesh) {
    const p = mesh.geometry.attributes.position, round = mesh.userData.bakeQuads === 'loop'
    const length = (a: number, b: number) => Math.hypot(p.getX(a) - p.getX(b), p.getY(a) - p.getY(b), p.getZ(a) - p.getZ(b))
    meshes.push(mesh)
    for (let face = 0; face * 4 < p.count; face++) panels.push({ mesh, face, w: length(face * 4, face * 4 + 1),
      h: length(face * 4, face * 4 + (round ? 3 : 2)), u: 0, v: 0, corners: round ? loop : rows })
  }
  visit(room)
  const order = panels.map((panel, i) => ({ panel, i })).sort((a, b) => b.panel.h - a.panel.h || a.i - b.i)
  function pack(density: number) {
    let x = pad, y = pad, row = 0
    for (const { panel } of order) {
      const w = Math.max(1, panel.w * density), h = Math.max(1, panel.h * density)
      if (w + pad * 2 > size) return false
      if (x + w + pad > size) { x = pad; y += row + pad * 2; row = 0 }
      if (y + h + pad > size) return false
      panel.u = x
      panel.v = y
      x += w + pad * 2
      row = Math.max(row, h)
    }
    return true
  }
  let density = 400
  while (density > 8 && !pack(density)) density = Math.floor(density * .97)
  const uvs = new Map(meshes.map(mesh => [mesh, new Float32Array(mesh.geometry.attributes.position.count * 2)]))
  for (const { mesh, face, w, h, u, v, corners } of panels) {
    const uv = uvs.get(mesh)!
    for (const [corner, [s, t]] of corners.entries()) {
      uv[(face * 4 + corner) * 2] = (u + s * Math.max(1, w * density)) / size
      uv[(face * 4 + corner) * 2 + 1] = (v + t * Math.max(1, h * density)) / size
    }
  }
  for (const [mesh, uv] of uvs) mesh.geometry.setAttribute('uv1', new T.BufferAttribute(uv, 2))
  return { meshes, density, key: meshes.length + ':' + density }
}

// three.js drops shader edits when cloning a material.
export function cloneFinish<M extends T.Material>(material: M) {
  const copy = material.clone()
  copy.onBeforeCompile = material.onBeforeCompile
  copy.customProgramCacheKey = material.customProgramCacheKey
  return copy as M
}

// Replace live diffuse light on baked surfaces. Highlights and reflections stay live.
// Gives back the finishes it made, so a caller can swap their light maps, or false for a stale bake.
export function applySurfaceBake(room: T.Object3D, map: T.Texture, info: BakeInfo, intensity = 1, quadsOnly?: boolean) {
  const { meshes, key } = unwrapBoxes(room, info.size, 3, quadsOnly)
  if (key !== info.key) {
    console.warn('Surface bake is out of date', key, info.key)
    for (const mesh of meshes) mesh.geometry.deleteAttribute('uv1')
    return false
  }
  map.channel = 1
  const finished = new Map<T.Material, T.Material>()
  for (const mesh of meshes) {
    const source = mesh.material as T.MeshStandardMaterial
    let material = finished.get(source)
    if (!material) finished.set(source, material = bakedFinish(source, map, info.scale * intensity))
    mesh.material = material
  }
  return [...finished.values()] as T.MeshStandardMaterial[]
}

// A copy of a finish that takes its diffuse light from the map.
export function bakedFinish<M extends T.Material>(source: M, map: T.Texture, intensity: number) {
  const material = cloneFinish(source)
  const lit = material as unknown as T.MeshStandardMaterial
  lit.lightMap = map
  lit.lightMapIntensity = intensity
  const program = source.customProgramCacheKey()
  // A finish that was already baked keeps its shader and only changes map.
  if (program.endsWith('-surface-bake')) return material
  const prepare = source.onBeforeCompile
  material.customProgramCacheKey = () => program + '-surface-bake'
  material.onBeforeCompile = (shader, renderer) => {
    prepare.call(material, shader, renderer)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
        reflectedLight.directDiffuse = vec3(0.);`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        #if defined(USE_LIGHTMAP) && defined(RE_IndirectDiffuse)
          irradiance = lightMapIrradiance;
          iblIrradiance = vec3(0.);
        #endif`)
  }
  return material
}
