import * as T from 'three'
import { textureURL } from '../../../../../../engine/quality'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import type { Person } from '../../../../../components/characters/people'
import makerURL from './maker.glb?url'
import { fingerSkin } from '../noodle-fingers'

// The man at the table in noodle_shop_2: head, cap and knit top sculpted in Blender on the shared skeleton.
// The shared cast files are not changed: each mesh here replaces, or joins, a mesh of one built figure.
const loader = new GLTFLoader()
export const models = {} as { maker: T.Group }
export async function loadMaker() {
  models.maker ??= (await loader.loadAsync(textureURL('maker.glb', makerURL))).scene
}

// Build the figure with these colours so its garments can be told apart below.
export const marks = { top: '#010101', bottom: '#020202' }

function slot(mesh: T.SkinnedMesh) {
  const m = mesh.material as T.MeshPhysicalMaterial & { userData: { gaze?: unknown } }
  if (m.userData.gaze) return 'Eyes'
  const hex = m.color.getHexString()
  if (mesh.geometry.attributes.position.count > 20000) return 'Strands'
  return hex === '010101' ? 'Top' : hex === '020202' ? 'Bottom' : hex === '9a8a88' ? 'Mouth' : hex === 'd3cac4' || hex === 'e8dcd4' ? 'Head' : 'Limbs'
}

// The cigarette hangs from the lower lip: as the mouth opens its end at the face drops and its free end lifts.
function ride(cig: T.SkinnedMesh, who: Person) {
  const at = cig.geometry.attributes.position
  const points = Array.from({ length: at.count }, (_, i) => new T.Vector3().fromBufferAttribute(at, i))
  // Figures face -z, so the end in the mouth is the one furthest back.
  const ends = [...points].sort((a, b) => b.z - a.z).slice(0, Math.ceil(points.length / 6))
  const lip = ends.reduce((sum, p) => sum.add(p), new T.Vector3()).divideScalar(ends.length)
  const turn = new T.Matrix4().makeRotationX(.3)
  const moved = points.map(p => p.clone().sub(lip).applyMatrix4(turn).add(lip).add(new T.Vector3(0, -.005, 0)))
  cig.geometry.morphAttributes.position = [new T.Float32BufferAttribute(moved.flatMap(p => p.toArray()), 3)]
  cig.geometry.morphTargetsRelative = false
  cig.updateMorphTargets()
  const opens = [['aa', 1], ['o', .7], ['e', .45], ['i', .35], ['u', .35], ['pp', -.3]] as const
  let head: T.Mesh | undefined
  cig.onBeforeRender = () => {
    head ??= who.model.children.find(o => (o as T.Mesh).morphTargetDictionary?.aa !== undefined && o !== cig) as T.Mesh | undefined
    if (!head) return
    const open = opens.reduce((sum, [key, share]) => sum + (head!.morphTargetInfluences![head!.morphTargetDictionary![key]] ?? 0) * share, 0)
    cig.morphTargetInfluences![0] = T.MathUtils.clamp(open, 0, 1)
  }
}

export function wear(who: Person, name: keyof typeof models, base: string) {
  const own = new Map<string, T.SkinnedMesh>()
  for (const part of who.model.children) if (part instanceof T.SkinnedMesh) own.set(slot(part), part)
  const parts: T.SkinnedMesh[] = []
  models[name].updateMatrixWorld(true)
  models[name].traverse(part => { if (part instanceof T.SkinnedMesh) parts.push(part) })
  for (const src of parts) {
    const material = src.material as T.MeshStandardMaterial
    const key = material.name.startsWith('Cap') ? 'Cap' : material.name.startsWith('Band') ? 'Band' : src.name.replace(/^.*?(Head|Eyes|Mouth|Strands|Top|Bottom|Limbs|Hair|Fringe|Locks).*$/, '$1')
    const target = own.get(key)
    const joints = src.skeleton.bones.map(b => b.name.slice(base.length + 1))
    const holder = target ?? [...own.values()].find(m => joints.every(j => m.skeleton.bones.some(b => b.name === j)))
    if (!holder) throw Error('No skeleton for ' + src.name)
    const geometry = src.geometry.clone(), index = geometry.attributes.skinIndex, weight = geometry.attributes.skinWeight
    const to = joints.map(j => holder.skeleton.bones.findIndex(b => b.name === j))
    for (let i = 0; i < index.count; i++) for (let k = 0; k < 4; k++) {
      const at = to[index.getComponent(i, k)]
      if (at < 0 && weight.getComponent(i, k) > 0) throw Error('Missing joint in ' + src.name)
      index.setComponent(i, k, Math.max(0, at))
    }
    // These arms came from before the fingers were separated: split them again on the figure's own finger joints.
    if (key === 'Limbs') fingerSkin(geometry, holder.skeleton.bones.map(b => b.name), 'maker')
    if (target && (key === 'Head' || key === 'Eyes' || key === 'Mouth' || key === 'Strands')) {
      // The head is this figure's own mesh with its own UVs. The stock face materials are painted and shaded
      // (wrinkle and iris maps) for the stock layout, so they are replaced, not reused.
      // The figure's own eyes dart about; keep that movement by sliding this iris the same way.
      const gaze = (target.material as T.Material).userData.gaze as T.Vector2 | undefined
      const look = key === 'Eyes' ? new T.MeshPhongMaterial({ map: material.map!.clone(), shininess: 90, specular: '#343434' })
        : new T.MeshStandardMaterial({ map: material.map, normalMap: material.normalMap, roughness: key === 'Head' ? .72 : .85 })
      if (key === 'Head') { const skin = look as T.MeshStandardMaterial; skin.emissiveMap = material.map; skin.emissive.set('#ffffff').multiplyScalar(.06) }
      if (key === 'Strands') look.side = T.DoubleSide
      if (key === 'Eyes' && gaze) {
        const eye = look as T.MeshPhongMaterial
        eye.userData.gaze = gaze
        target.onBeforeRender = () => eye.map!.offset.set(gaze.x * 18, gaze.y * 18)
      }
      target.material = look
    } else if (target) {
      const look = target.material as T.MeshPhysicalMaterial
      if (look.emissiveMap) look.emissiveMap = material.map
      look.map = material.map
      if (key === 'Top' || key === 'Bottom') look.color.set('#e8e2d8')
    }
    if (target) {
      target.geometry = geometry
      if (src.morphTargetDictionary) {
        target.morphTargetDictionary = src.morphTargetDictionary
        target.morphTargetInfluences = src.morphTargetInfluences!.map(() => 0)
      }
    } else {
      const mesh = new T.SkinnedMesh(geometry, new T.MeshStandardMaterial({ map: material.map, roughness: .95, side: T.DoubleSide }))
      mesh.name = src.name
      mesh.bind(holder.skeleton, holder.bindMatrix)
      mesh.frustumCulled = false
      if (src.name === 'makerCig') ride(mesh, who)
      // The yoke of the knit top takes the same tint as the rest of the garment.
      if (material.name.includes('yoke')) (mesh.material as T.MeshStandardMaterial).color.set('#e8e2d8')
      who.model.add(mesh)
    }
  }
}
