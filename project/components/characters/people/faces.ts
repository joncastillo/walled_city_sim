// A face that belongs to one person: a picture for the head and the moved points of head, eyes and mouth, made by
// tools/faces/pack.py. Both are fetched when the camera first comes close, so people never visited cost
// nothing. Low keeps the cast heads except for children.
import * as T from 'three'
import { tier } from '../../../../engine/quality'
import { fitSurface } from './fit-surface'
import { closableLids } from './lids'
import { upperLashes } from './lashes'
import { childBuild, childFace, childMarks, childProfile, liftLids } from './children'
import seats from '../faces/seats.json'

const pictures = import.meta.glob('../faces/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
const points = import.meta.glob('../faces/*.bin', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
// Metres. Further off a face is a few pixels, and the cast's own will do.
const NEAR = 6
type Detail = readonly [map: T.Texture, points: Float32Array, normal: T.Texture | null, shade: Uint8Array | null]
const loading = new Map<string, Promise<Detail>>()

// The person's own creases and pores as surface relief, where one has been made.
async function relief(id: string) {
  const url = pictures[`../faces/face-${id}-n.webp`]
  if (!url || tier !== 'high') return null
  const map = await new T.TextureLoader().loadAsync(url)
  map.flipY = false
  map.anisotropy = 4
  return map
}

// Blocked light at each vertex in the bind pose. The same vertices move
// with the eyelids and jaw. Preserve some red light under shallow skin.
function shade(material: T.MeshPhysicalMaterial, geometry: T.BufferGeometry, map: Uint8Array, warmth = 0) {
  if (geometry.attributes.position.count !== map.length) return
  const colour = new Float32Array(map.length * 3)
  const point = geometry.attributes.position
  const bell = (d: number) => Math.exp(-d * d)
  for (let i = 0; i < map.length; i++) {
    const depth = Math.min(192, map[i])
    // The cheek, lips and ears retain more red than the forehead and neck.
    let flush = 0
    if (warmth) {
      const x = Math.abs(point.getX(i)), y = point.getY(i), z = point.getZ(i)
      const cheek = bell((x - .03) / .016) * bell((y - 1.184) / .013)
      const lip = bell(x / .019) * bell((y - 1.159) / .007)
      const nose = bell(x / .009) * bell((y - 1.176) / .008)
      const ear = T.MathUtils.smoothstep(x, .054, .062) * bell((y - 1.194) / .024)
      const front = 1 - T.MathUtils.smoothstep(z, -.015, .001)
      flush = warmth * (front * (.7 * cheek + .48 * nose + 1.2 * lip) + .54 * ear)
    }
    colour[i * 3] = (1 - depth * (.68 / 255)) * (1 + .154 * flush)
    colour[i * 3 + 1] = (1 - depth * (.82 / 255)) * (1 - .05 * flush)
    colour[i * 3 + 2] = (1 - depth * (.86 / 255)) * (1 + .075 * flush)
  }
  geometry.setAttribute('color', new T.BufferAttribute(colour, 3))
  material.vertexColors = true
  material.needsUpdate = true
}

function load(id: string) {
  let found = loading.get(id)
  if (!found) {
    const mask = points[`../faces/shade-${id}.bin`]
    found = Promise.all([
      new T.TextureLoader().loadAsync(pictures[`../faces/face-${id}.webp`]).then(map => {
        const child = childProfile(id)
        // The new 2K portraits include the eyes. Keep half resolution on lighter tiers.
        if (tier !== 'high' && id !== 'mei') {
          const small = document.createElement('canvas')
          small.width = small.height = child?.portrait ? 1024 : 512
          small.getContext('2d')!.drawImage(map.image as CanvasImageSource, 0, 0, small.width, small.height)
          map.image = small
        }
        if (child) childMarks(map, child)
        map.flipY = false
        map.colorSpace = T.SRGBColorSpace
        map.anisotropy = 4
        return map
      }),
      fetch(points[`../faces/face-${id}.bin`]).then(answer => answer.arrayBuffer()).then(data => new Float32Array(data)),
      relief(id),
      mask ? fetch(mask).then(r => r.arrayBuffer()).then(b => new Uint8Array(b)).catch(() => null) : null,
    ])
    loading.set(id, found)
  }
  return found
}

// The player is visible on the first frame. Keep her portrait at the same size on phones.
let mei: Detail | undefined
export async function prepareMei() {
  mei = await load('mei')
}

// The person placed by one piece of furniture in Mei's building: seats.json names them by kind and place.
export function seatFace(kind: string, x: number, z: number, y: number, piece: T.Object3D) {
  // Placed as the building places them, floor by floor (tools/faces/seats.mjs writes the list).
  const named = seats as Record<string, string>
  const id = named[`${kind}@${x.toFixed(2)},${z.toFixed(2)}@${Math.round(y)}`]
  if (!id) return
  const found: Partial<Record<'Head' | 'Eyes' | 'Mouth', T.Mesh>> = {}
  piece.traverse(part => {
    const slot = /(Head|Eyes|Mouth)$/.exec(part.name)?.[1] as 'Head' | 'Eyes' | 'Mouth' | undefined
    if (slot && part instanceof T.Mesh) found[slot] = part
  })
  // A named child needs the eye and expression setup at rig creation.
  if (found.Head?.userData.face === id) return
  if (found.Head && found.Eyes && found.Mouth) wearFace(id, found as Record<'Head' | 'Eyes' | 'Mouth', T.Mesh>)
}

// Give the head, eyes and mouth of one figure its own face. The parts are those of one cast figure.
export function wearFace(id: string, parts: Record<'Head' | 'Eyes' | 'Mouth', T.Mesh>) {
  const child = childProfile(id)
  if ((tier === 'low' && !child) || !pictures[`../faces/face-${id}.webp`]) return
  if (child) childBuild(parts.Head, child)
  parts.Head.userData.face = id
  if (id === 'mei' && mei) {
    apply(mei)
    return
  }
  let asked = false, frames = 0, since = 0, last = 0
  const here = new T.Vector3(), eye = new T.Vector3()
  // The head may already move its owner as it is drawn (room-people/live.ts): that goes on.
  const before = parts.Head.onBeforeRender
  parts.Head.onBeforeRender = (...drawn) => {
    before.apply(parts.Head, drawn)
    // Only people close by: the whole building is drawn once at start-up, from far off.
    if (asked || eye.setFromMatrixPosition(drawn[2].matrixWorld).distanceTo(parts.Head.getWorldPosition(here)) > NEAR) return
    // And only once they stay in view: warming up the graphics draws every room close up, once or twice.
    const now = performance.now()
    if (now - last > 500) { frames = 0; since = now }
    last = now
    if (!child?.portrait && (++frames < 20 || now - since < 1000)) return
    asked = true
    void load(id).then(apply)
  }

  function apply([map, moved, bumps, mask]: Detail) {
    const blink = parts.Head.morphTargetDictionary?.blink
    const look = parts.Head.material as T.MeshPhysicalMaterial
    const meshes = [parts.Head, parts.Eyes, parts.Mouth]
    // A lighter copy of the cast has other points: it takes the picture and keeps its own shape.
    if (meshes.reduce((sum, mesh) => sum + mesh.geometry.attributes.position.count * 3, 0) === moved.length) {
      let at = 0
      for (const mesh of meshes) {
        const geometry = mesh.geometry.clone(), count = geometry.attributes.position.count * 3
        const points = moved.slice(at, at += count)
        if (child) childFace(points, geometry.attributes.position, child)
        geometry.setAttribute('position', new T.BufferAttribute(points, 3))
        if (child && mesh === parts.Head && blink !== undefined) liftLids(geometry, blink, child)
        if (child?.portrait) fitSurface(mesh, geometry, child.portrait)
        if (child?.portrait && mask && mesh === parts.Head) shade(look, geometry, mask, child.portrait.warmth)
        mesh.geometry = geometry
      }
      if (child?.portrait && blink !== undefined && parts.Head instanceof T.SkinnedMesh)
        upperLashes(parts.Head, child.portrait.lid, blink)
    }
    const geometry = parts.Head.geometry
    // Each fitted portrait includes the skin and lash line of the closed lid.
    const shown = !child?.portrait && blink !== undefined && geometry.index ? closableLids(map, geometry, blink, true) : map
    // Lid painting can already have replaced the diffuse atlas. Keep the fill in sync.
    if (look.emissiveMap) look.emissiveMap = shown
    look.map = shown
    if (bumps) { look.normalMap = bumps; bumps.userData.tierSized = true }
    look.map.userData.tierSized = true
    if (child?.portrait) {
      // The iris occupies its original island in the same UV atlas.
      const eyes = parts.Eyes.material as T.MeshPhongMaterial
      eyes.map = shown
      if (id === 'mei') shown.userData.keepSize = true
    }
  }
}
