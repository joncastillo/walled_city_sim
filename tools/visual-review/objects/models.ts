import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'

export type Side = 'before' | 'after'
export type Vec = [number,number,number]
export type Geometry = { name: string, min: Vec, max: Vec }
export type Model = { root: T.Object3D, info: Geometry, binary: Uint8Array }
export type Pair = { before?: Model, after: Model }
export type Sample = { title: string, load: () => Promise<Pair>, subject?: string, reference?: string }

export async function model(name: string, bytes: ArrayBuffer): Promise<Model> {
  if (bytes.byteLength < 24 || bytes.byteLength > 140*1024*1024) throw Error('Use a self-contained GLB smaller than 140 MB.')
  const view = new DataView(bytes)
  if (view.getUint32(0,true) !== 0x46546c67 || view.getUint32(4,true) !== 2 ||
      view.getUint32(8,true) !== bytes.byteLength || view.getUint32(16,true) !== 0x4e4f534a)
    throw Error('Choose a binary glTF 2.0 model (.glb).')
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,view.getUint32(12,true))))
  if ([...header.images || [], ...header.buffers || []].some(item => 'uri' in item))
    throw Error('Embed all textures and buffers in the GLB first.')
  const manager = new T.LoadingManager()
  manager.setURLModifier(url => {
    if (url.startsWith('blob:')) return url
    throw Error('External files are disabled.')
  })
  const gltf = await new GLTFLoader(manager).parseAsync(bytes,'')
  const root = gltf.scene
  // An imported camera or lamp cannot change the comparison rig.
  let meshes = 0
  root.traverse(o => {
    if ((o as T.Light).isLight || (o as T.Camera).isCamera) o.visible = false
    if ((o as T.Mesh).isMesh) {
      meshes++
      o.castShadow = true
      o.receiveShadow = true
    }
  })
  const bounds = new T.Box3().setFromObject(root, true)
  if (!meshes || bounds.isEmpty() || !Number.isFinite(bounds.min.distanceTo(bounds.max)) ||
      bounds.min.equals(bounds.max)) throw Error('The model has no measurable geometry.')
  return {root, info: {name, min:bounds.min.toArray(),max:bounds.max.toArray()}, binary:new Uint8Array(bytes)}
}

export function dispose(...models: (Model | undefined)[]) {
  const textures = new Set<T.Texture>()
  const materials = new Set<T.Material>()
  const geometries = new Set<T.BufferGeometry>()
  for (const item of models) item?.root.traverse(node => {
    const part = node as T.Mesh
    if (part.geometry) geometries.add(part.geometry)
    for (const mat of [part.material].flat()) if (mat) materials.add(mat)
  })
  for (const g of geometries) g.dispose()
  for (const m of materials) {
    for (const v of Object.values(m)) if (v?.isTexture) textures.add(v)
    m.dispose()
  }
  for (const t of textures) {
    t.dispose()
    if (t.image instanceof ImageBitmap) t.image.close()
  }
}

// Round trip procedural versions before comparison. The recorded GLB and the
// viewer then show the same static pose, including any export limitations.
export async function snapshot(name: string, object: T.Object3D) {
  const binary = await new GLTFExporter().parseAsync(object, {binary:true,onlyVisible:true,trs:true})
  if (!(binary instanceof ArrayBuffer)) throw Error('Failed to export the study.')
  return model(name,binary)
}

export function dimensions(info: Geometry) {
  return info.max.map((v,i) => (v-info.min[i]).toFixed(3)).join(' \u00d7 ') + ' m'
}
