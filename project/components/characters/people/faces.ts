// A face that belongs to one person: a picture for the head and the moved points of head, eyes and mouth, made by
// tools/faces/pack.py. Both are fetched when the camera first comes close, so people never visited cost
// nothing. Keep the fitted points on Low and limit the number of simultaneous decodes.
import * as T from 'three'
import { lightGraphics, tier } from '../../../../engine/quality'
import { residentPortrait } from './adult-portrait'
import { shade } from './fitted-skin'
import { fitSurface } from './fit-surface'
import { neckline, tuckCollar } from './neckline'
import { closableLids } from './lids'
import { upperLashes } from './lashes'
import { childBuild, childMarks, childProfile } from './children'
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

async function read(url: string) {
  const answer = await fetch(url)
  if (!answer.ok) throw Error('Portrait data returned HTTP ' + answer.status)
  return answer.arrayBuffer()
}

function load(id: string) {
  let found = loading.get(id)
  if (!found) {
    const mask = points[`../faces/shade-${id}.bin`]
    found = Promise.all([
      new T.TextureLoader().loadAsync(pictures[`../faces/face-${id}.webp`]).then(map => {
        const child = childProfile(id)
        // Keep the moving eyes on the same atlas as the face at every resolution.
        if (tier !== 'high' && id !== 'mei') {
          const small = document.createElement('canvas')
          small.width = small.height = child || residentPortrait(id) ? 1024 : 512
          small.getContext('2d')!.drawImage(map.image as CanvasImageSource, 0, 0, small.width, small.height)
          map.image = small
        }
        if (child) childMarks(map, child)
        map.flipY = false
        map.colorSpace = T.SRGBColorSpace
        map.anisotropy = 4
        return map
      }),
      read(points[`../faces/face-${id}.bin`]).then(data => new Float32Array(data)),
      relief(id),
      mask ? read(mask).then(b => new Uint8Array(b)).catch(() => null) : null,
    ])
    // Coalesce concurrent requests. Leave ownership of an adult's picture
    // with the room so unloading the room can release its decoded pixels.
    const forget = () => { loading.delete(id) }
    void found.then(childProfile(id) ? undefined : forget, forget)
    loading.set(id, found)
  }
  return found
}

// The player is visible on the first frame. Keep her portrait at the same size on phones.
let mei: Detail | undefined
export async function prepareMei() {
  mei = await load('mei')
}

// New room plans carry the portrait. Older furniture records only stored the position.
export function seatFace(kind: string, x: number, z: number, y: number, piece: T.Object3D, resident?: string) {
  const named = seats as Record<string, string>
  const id = resident ?? named[`${kind}@${x.toFixed(2)},${z.toFixed(2)}@${Math.round(y)}`]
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

let decoding = false

// Give the head, eyes and mouth of one figure its own face. The parts are those of one cast figure.
type FittedHead = { template: T.Group, finish: () => void }
export function wearFace(id: string, parts: Record<'Head' | 'Eyes' | 'Mouth', T.Mesh>, fitted?: FittedHead) {
  const child = childProfile(id)
  if (!pictures[`../faces/face-${id}.webp`]) return
  if (child) childBuild(parts.Head, child)
  const wrapper = id === 'wrapping-woman'
  const coat = wrapper || id === 'street-front-b9'
  // The mum mesh packs shoulder panels into the eye and mouth
  // materials as well as the skin. Fit each panel on its own copy.
  const panels = wrapper ? [parts.Head] : [parts.Head, parts.Eyes, parts.Mouth]
  if (coat) for (const panel of panels) {
    panel.geometry = panel.geometry.clone()
    tuckCollar(panel.geometry, wrapper)
  }
  const packing = id === 'packing-sack-man' || id.startsWith('packing-ladder-') || id === 'passage-walker'
  const join = !fitted && (wrapper || packing || id.startsWith('street-')) ? neckline(parts.Head, wrapper) : undefined
  parts.Head.userData.face = id
  if (id === 'mei' && mei) {
    apply(mei)
    return
  }
  // The fitted geometry is cloned after the first draw. Retain its UVs and
  // normals on Mid, where releaseGeometry drops static buffers on upload.
  for (const mesh of [parts.Head, parts.Eyes, parts.Mouth]) mesh.geometry.userData.live = true
  let asked = false, frames = 0, since = 0, last = 0, retry = 0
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
    if (!child && !fitted && (++frames < 20 || now - since < 1000)) return
    // Wait for another draw instead of queueing people the player has
    // already passed. A close child or the player can always load first.
    const limited = !child && (tier === 'low' || lightGraphics)
    if (now < retry || (limited && decoding)) return
    if (limited) decoding = true
    asked = true
    void load(id).then(apply, error => {
      console.warn('Unable to load portrait', id, error)
      asked = false
      retry = performance.now() + 10000
    }).finally(() => { if (limited) decoding = false })
  }

  function apply([map, moved, bumps, mask]: Detail) {
    const blink = parts.Head.morphTargetDictionary?.blink
    const look = parts.Head.material as T.MeshPhysicalMaterial
    const meshes = [parts.Head, parts.Eyes, parts.Mouth]
    // Borrow only topology, rig weights and UV layout. Switch the head,
    // eyes, mouth and hair together once this resident's atlas has arrived.
    const sources = meshes.map(m => (fitted?.template.getObjectByName(m.name) as T.Mesh | undefined)?.geometry ?? m.geometry)
    const matches = sources.reduce((sum, g) => sum + g.attributes.position.count * 3, 0) === moved.length
    // An older pack can still have the cast-size points. Keep the
    // original atlas on that head instead of mixing two UV layouts.
    if (fitted && !matches) return
    if (matches) {
      let at = 0
      for (const [i, mesh] of meshes.entries()) {
        const geometry = sources[i].clone(), count = geometry.attributes.position.count * 3
        if (fitted && mesh === parts.Head) {
          // The ear rebuild packed the nape into the lower right corner.
          // Retain the original continuous chest UVs down to the collar.
          const old = mesh.geometry.attributes.uv, next = geometry.attributes.uv
          for (let k = 0; k < old.count; k++) {
            const v = old.getY(k)
            if (v > .65 && v < .769) next.setXY(k, old.getX(k), v)
          }
        }
        const points = moved.slice(at, at += count)
        geometry.setAttribute('position', new T.BufferAttribute(points, 3))
        if (coat && panels.includes(mesh)) tuckCollar(geometry, wrapper)
        if (child) fitSurface(mesh, geometry, child.portrait)
        if (child && mask && mesh === parts.Head)
          shade(look, geometry, mask, mesh.name === 'boyHead', child.portrait.warmth)
        mesh.geometry = geometry
      }
      const lid = child?.portrait.lid ?? (wrapper ? {
        lower: [32.4, 1605.92, .28, 3.1], upper: [9.85, .5, 3.84, 1.88],
      } as const : undefined)
      if (lid && blink !== undefined && parts.Head instanceof T.SkinnedMesh)
        upperLashes(parts.Head, lid, blink)
    }
    const geometry = parts.Head.geometry
    // Each fitted portrait includes the skin and lash line of the closed lid.
    const shown = !child && !fitted && blink !== undefined && geometry.index ? closableLids(map, geometry, blink, true) : map
    // Lid painting can already have replaced the diffuse atlas. Keep the fill in sync.
    if (look.emissiveMap) look.emissiveMap = shown
    shown.name = 'face-' + id
    look.map = shown
    join?.()
    if (bumps) { look.normalMap = bumps; bumps.userData.tierSized = true }
    look.map.userData.tierSized = true
    fitted?.finish()
    if (child || wrapper) {
      // The iris occupies its original island in the same UV atlas.
      const eyes = parts.Eyes.material as T.MeshPhongMaterial
      eyes.map = shown
      if (id === 'mei') shown.userData.keepSize = true
    }
  }
}
