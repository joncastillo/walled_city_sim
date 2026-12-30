import * as T from 'three'
import { heightNormals } from './height.ts'

// Shared by the tools that write people out of the game's page as GLB files.
const slots = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'alphaMap', 'bumpMap', 'specularMap',
  'clearcoatMap', 'clearcoatRoughnessMap', 'clearcoatNormalMap', 'iridescenceMap', 'iridescenceThicknessMap', 'transmissionMap',
  'thicknessMap', 'specularIntensityMap', 'specularColorMap', 'sheenColorMap', 'sheenRoughnessMap', 'anisotropyMap'] as const

// The writer stops at a picture it cannot read. Pictures still on the way get a few seconds; the rest are left off.
export async function writable(model: T.Object3D) {
  // Several parts share a look, so a slot may already have been emptied.
  const ready = (picture: T.Texture | null) => {
    if (!picture) return true
    const image = picture.image as { width?: number, height?: number, data?: unknown } | null
    return !!image && (image.width ?? 0) > 0 && (image.height ?? 0) > 0 && !(picture as T.CompressedTexture).isCompressedTexture &&
      (!image.data || picture.format === T.RGBAFormat && picture.type === T.UnsignedByteType)
  }
  const found: { look: Record<string, T.Texture | null>, slot: string, name: string }[] = []
  model.traverse(part => {
    if (!(part instanceof T.Mesh)) return
    for (const look of [part.material].flat()) for (const slot of slots) {
      const picture = (look as unknown as Record<string, T.Texture | null>)[slot]
      if (picture) found.push({ look: look as unknown as Record<string, T.Texture | null>, slot, name: look.name + '.' + slot })
    }
  })
  for (let wait = 0; wait < 50 && found.some(one => !ready(one.look[one.slot])); wait++) await new Promise(done => setTimeout(done, 100))
  const dropped: string[] = []
  const snapshots = new Map<T.Texture, T.Texture | null>()
  for (const one of found) {
    const picture = one.look[one.slot]
    if (!picture) continue
    if (!snapshots.has(picture)) {
      let snapshot: T.Texture | null = null
      if (ready(picture)) {
        const image = picture.image
        // The live game can recycle a canvas during export. The glTF channel packer also needs images it can draw.
        const copy = document.createElement('canvas')
        copy.width = image.width
        copy.height = image.height
        try {
          const context = copy.getContext('2d')!
          if (image.data) context.putImageData(new ImageData(new Uint8ClampedArray(image.data), copy.width, copy.height), 0, 0)
          else context.drawImage(image, 0, 0)
          snapshot = picture.clone()
          snapshot.source = new T.Source(copy)
        } catch {
          // An image being replaced has no readable pixels. Record the loss with the other missing images.
        }
      }
      snapshots.set(picture, snapshot)
    }
    one.look[one.slot] = snapshots.get(picture) ?? null
    if (!one.look[one.slot]) dropped.push(one.name)
  }
  return [...new Set(dropped)]
}

// Interchange ignores EXT_materials_bump. Convert the private canvas snapshots made by writable(),
// retaining the texture's UV transform. A colour map can share the same picture, so leave its pixels alone.
export function castNormals(actor: T.Object3D) {
  const converted = new Map<T.Texture, T.Texture>()
  actor.traverseVisible(part => {
    if (!(part instanceof T.Mesh)) return
    for (const material of [part.material].flat()) {
      if (!(material instanceof T.MeshStandardMaterial)) continue
      const bump = material.bumpMap, strength = material.bumpScale
      // A nondefault scale alone also emits the unsupported extension.
      material.bumpMap = null
      material.bumpScale = 1
      if (!bump || material.normalMap || !strength) continue
      let normal = converted.get(bump)
      if (!normal) {
        const source: HTMLCanvasElement = bump.image
        const { width, height } = source
        const image = source.getContext('2d')!.getImageData(0, 0, width, height)
        heightNormals(image.data, width, height, bump, bump.flipY)
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        canvas.getContext('2d')!.putImageData(image, 0, 0)
        normal = bump.clone()
        normal.source = new T.Source(canvas)
        normal.flipY = false
        normal.colorSpace = T.NoColorSpace
        converted.set(bump, normal)
      }
      material.normalMap = normal
      material.normalScale.setScalar(strength)
    }
  })
}

// A file as text, to hand it from the page to the tool.
export async function asText(file: ArrayBuffer) {
  const text = await new Promise<string>(done => {
    const reader = new FileReader()
    reader.onload = () => done(String(reader.result))
    reader.readAsDataURL(new Blob([file]))
  })
  return text.slice(text.indexOf(',') + 1)
}
