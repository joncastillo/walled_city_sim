import * as T from 'three'

// Shared by the tools that write people out of the game's page as GLB files.
const slots = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'alphaMap', 'bumpMap', 'specularMap'] as const

// The writer stops at a picture it cannot read. Pictures still on the way get a few seconds; the rest are left off.
export async function writable(model: T.Object3D) {
  // Several parts share a look, so a slot may already have been emptied.
  const ready = (picture: T.Texture | null) => {
    if (!picture) return true
    const image = picture.image as { width?: number, data?: unknown } | null
    return !!image && !image.data && (image.width ?? 0) > 0 && !(picture as T.CompressedTexture).isCompressedTexture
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
  for (const one of found) if (!ready(one.look[one.slot])) { one.look[one.slot] = null; dropped.push(one.name) }
  return [...new Set(dropped)]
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
