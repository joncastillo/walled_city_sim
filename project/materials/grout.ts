// Sinks the grout of a tiled picture: tile edges facing the light are picked out and the far edges shaded. A baked
// light map takes no notice of bump or normal maps, so the relief has to be in the colour.
import * as T from 'three'

const made = new Map<T.Texture, T.Texture>()

function embossed(map: T.Texture) {
  let out = made.get(map)
  if (out) return out
  const image = map.image as HTMLCanvasElement, { width: w, height: h } = image
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d', { willReadFrequently: true })!
  c.drawImage(image, 0, 0)
  const pixels = c.getImageData(0, 0, w, h), d = pixels.data, light = new Float32Array(w * h)
  for (let i = 0; i < w * h; i++) light[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11
  // Which way is up in the picture depends on how it is uploaded.
  const down = map.flipY ? 2 : -2
  const at = (x: number, y: number) => light[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))]
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, slope = (at(x + 2, y + down) - at(x - 2, y - down)) / (at(x, y) + 40)
    // No two tiles sit alike: some stand proud, some are worn nearly flush.
    const tile = Math.sin(Math.floor(x / 24) * 127.1 + Math.floor(y / 24) * 311.7) * 43758.5453
    const k = 1 + Math.max(-.5, Math.min(.6, slope * (.3 + .7 * (tile - Math.floor(tile)))))
    d[i] *= k
    d[i + 1] *= k
    d[i + 2] *= k
  }
  c.putImageData(pixels, 0, 0)
  out = map.clone()
  out.source = new T.Source(canvas)
  out.needsUpdate = true
  made.set(map, out)
  return out
}

const finishes = new Map<T.Material, T.Material>()

export function sinkGrout(root: T.Object3D) {
  root.traverse(o => {
    const mesh = o as T.Mesh, material = mesh.material as T.MeshStandardMaterial | undefined
    if (!mesh.isMesh || !material?.map?.image) return
    let finish = finishes.get(material)
    if (!finish) {
      const copy = material.clone()
      copy.map = embossed(material.map)
      finishes.set(material, finish = copy)
      finishes.set(copy, copy)
    }
    mesh.material = finish
  })
  return root
}
