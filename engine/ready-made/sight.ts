import * as T from 'three'
import type { Stand } from './spots'
import { taken, type Part } from './parts'

// Finds out from which spots each part of the world can be seen, by looking round from every one of them. Each part is
// drawn in a colour of its own, and the colours in the picture are the parts in sight. What no spot sees does not have
// to be in the game, and a phone only needs what is seen from near the player.
// 'share' is how much of the picture a part takes up, over all spots.
export type Sight = { parts: Part[], seen: Uint32Array[], share: Float64Array, words: number }

const size = 512, far = 60, eyes = 1.5
// A part that covers fewer points than this, all round, is too small to miss: half a degree across, or a cup at ten metres.
const least = 9

// Grilles, glass and cut-out pictures: something behind them shows.
const seeThrough = (m: T.Material) => m.transparent || m.alphaTest > 0 || !!(m as T.MeshStandardMaterial).alphaMap

export async function lookAround(parts: Part[], spots: Stand[], said: (text: string) => void = () => {}): Promise<Sight> {
  const renderer = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }), scene = new T.Scene()
  renderer.autoClear = false
  const target = new T.WebGLRenderTarget(size, size, { colorSpace: T.NoColorSpace, generateMipmaps: false })
  // Four passes for what is see-through, as one pane may stand before another.
  for (const [key, list] of batches(parts)) {
    const [side, pass] = key.split(',').map(Number)
    scene.add(...drawn(parts, list, side as T.Side, pass))
  }
  const camera = new T.PerspectiveCamera(90, 1, .04, far), words = Math.ceil(spots.length / 32)
  const seen = parts.map(() => new Uint32Array(0)), pixels = new Uint32Array(size * size), bytes = new Uint8Array(pixels.buffer)
  const counts = new Uint32Array(parts.length + 1), share = new Float64Array(parts.length)
  const turns = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]]
  for (const [number, spot] of spots.entries()) {
    counts.fill(0)
    for (const { x, y, z } of [spot, ...spot.around]) for (const [dx, dy, dz] of turns) {
      // The floor and the ceiling look the same from beside it.
      if (dy && (x !== spot.x || z !== spot.z)) continue
      camera.position.set(x, y + eyes, z)
      camera.up.set(0, dy ? 0 : 1, dy ? 1 : 0)
      camera.lookAt(x + dx, y + eyes + dy, z + dz)
      renderer.setRenderTarget(target)
      renderer.setClearColor(0, 0)
      renderer.clear()
      for (let pass = 0; pass < 5; pass++) {
        camera.layers.set(pass)
        renderer.render(scene, camera)
        if (pass !== 0 && pass !== 4) continue
        renderer.readRenderTargetPixels(target, 0, 0, size, size, bytes)
        for (let i = 0; i < pixels.length; i++) counts[pixels[i]]++
      }
    }
    for (let id = 1; id < counts.length; id++) if (counts[id] >= least) {
      if (!seen[id - 1].length) seen[id - 1] = new Uint32Array(words)
      seen[id - 1][number >> 5] |= 1 << (number & 31)
      share[id - 1] += counts[id]
    }
    if (number % 50 === 49) { said(number + 1 + ' of ' + spots.length + ' spots'); await new Promise(resolve => setTimeout(resolve)) }
  }
  scene.traverse(one => { if (one instanceof T.Mesh) one.geometry.dispose() })
  target.dispose()
  renderer.dispose()
  renderer.forceContextLoss()
  return { parts, seen, share, words }
}

// Parts that are drawn together: near each other, seen from the same sides and in the same pass.
function batches(parts: Part[]) {
  const out = new Map<string, number[]>(), order = parts.map((part, i) => ({ i, at: part.middle }))
  for (const { i, at } of order) {
    const { material } = parts[i].still
    const key = [material.side, seeThrough(material) ? 1 + i % 4 : 0, ...at.toArray().map(v => Math.floor(v / 8))].join()
    const list = out.get(key)
    if (list) list.push(i)
    else out.set(key, [i])
  }
  return out
}

const paints = new Map<string, T.ShaderMaterial>()
function paint(side: T.Side, pass: number) {
  const key = side + ',' + !pass
  let made = paints.get(key)
  // The number of the part goes into the picture as it is, byte by byte.
  if (!made) paints.set(key, made = new T.ShaderMaterial({ side, depthWrite: !pass, glslVersion: T.GLSL3,
    vertexShader: 'in vec4 part; flat out vec4 number;' +
      'void main() { number = part; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: 'flat in vec4 number; layout(location = 0) out vec4 shown; void main() { shown = number; }' }))
  return made
}

function* drawn(parts: Part[], list: number[], side: T.Side, pass: number): Generator<T.Mesh> {
  let shapes: { shape: T.BufferGeometry, id: number }[] = [], corners = 0
  const flush = () => {
    const position = new Float32Array(corners * 3), part = new Uint8Array(corners * 4), numbers = new Uint32Array(part.buffer)
    const index = new Uint16Array(shapes.reduce((sum, { shape }) => sum + shape.index!.count, 0))
    let base = 0, at = 0
    for (const { shape, id } of shapes) {
      const { array, count } = shape.attributes.position, order = shape.index!.array
      position.set(array, base * 3)
      numbers.fill(id + 1, base, base + count)
      for (let i = 0; i < order.length; i++) index[at++] = base + order[i]
      base += count
    }
    const together = new T.BufferGeometry(), points = new T.BufferAttribute(position, 3), own = new T.BufferAttribute(part, 4, true)
    together.setAttribute('position', points)
    together.setAttribute('part', own)
    together.setIndex(new T.BufferAttribute(index, 1))
    together.computeBoundingSphere()
    // The card has them after the first drawing, and the page needs the room.
    for (const one of [points, own, together.index!]) one.onUpload(function (this: T.BufferAttribute) { this.array = new Uint8Array(0) })
    const mesh = new T.Mesh(together, paint(side, pass))
    mesh.layers.set(pass)
    mesh.matrixAutoUpdate = false
    shapes = []
    corners = 0
    return mesh
  }
  for (const id of list) {
    const shape = taken(parts[id], ['position']), { count } = shape.attributes.position
    if (corners + count > 65535 && corners) yield flush()
    shapes.push({ shape, id })
    corners += count
  }
  if (corners) yield flush()
}
