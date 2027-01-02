import * as T from 'three'
import { forget, unpack } from '../../../engine/ready-made/unpack'
import { isTiny, pictureAddress } from '../../../engine/view-pictures'
import { liveUniform } from '../../../engine/ready-made/live-uniforms'
import { sceneImage } from '../../../engine/scene-image'
import { cubesOf, simpleShape, solid, type Patch } from './shapes'

// Paints the simple shape of a finished piece: each flat patch gets a photograph of the real piece, taken straight on.
// Two are taken: one by even light, for the colours, and one in the dark, for the light that is baked into the piece.
const renderer = new T.WebGLRenderer({ antialias: false })
const block = 512, rim = 1, before = .1, behind = .06, most = 400
// From here on a patch gets fewer points the farther it always is.
const full = 2
const target = new T.WebGLRenderTarget(block, block, { type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter })

// What the game changes while it runs stands still here: a dry street by night. A name that is not listed stands at 0.
liveUniform('rain-light', 1)
const still = new Set<string>()
// No patch gets more than 'most' points, so larger pictures than this only fill the computer.
const largest = 1024
async function finished(file: string, pictures = largest): Promise<T.Group> {
  // The browser drops what is on its way when the computer's network changes, though these files come from the same computer.
  for (let tries = 0; ;) try { return await unpack(await (await fetch('/ready/' + file + '.bin')).arrayBuffer(), pictures) } catch (error) {
    if (String(error).includes('Failed to fetch') && tries++ < 5) {
      await new Promise(resolve => setTimeout(resolve, 2000))
      continue
    }
    const name = String(error).match(/No live uniform is called (.+)$/)?.[1]
    if (!name) throw error
    // Pieces open side by side, so another may have met this name first.
    if (!still.has(name)) liveUniform(name, 0)
    still.add(name)
  }
}

// The large pictures opened last. Neighbouring pieces share many, and all of them together would fill the computer.
// The maps of the game stay for good, so each gets its small copy back when its large one closes.
const images = new Map<string, Promise<T.Source>>(), opened = 40
const small = new Map<T.Texture, T.Source>()
async function closeOldPictures() {
  for (const [file, waiting] of images) {
    if (images.size <= opened) return
    images.delete(file)
    const source = await waiting
    for (const [map, tiny] of small) if (map.source === source) {
      map.dispose()
      map.source = tiny
      small.delete(map)
    }
  }
}
// A finish with a shader of its own may have pictures that only the shader knows.
function ownPictures(material: T.Material) {
  const shader = { vertexShader: '', fragmentShader: '', uniforms: {} as Record<string, T.IUniform> }
  material.onBeforeCompile(shader as never, renderer)
  return Object.values(shader.uniforms).flatMap(one => one.value)
}
// On a canvas, as three.js can still turn that one over where a picture stands on its head.
function smaller(image: HTMLImageElement) {
  const part = largest / Math.max(image.naturalWidth, image.naturalHeight)
  if (part >= 1) return image
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d')!
  canvas.width = Math.max(1, Math.round(image.naturalWidth * part))
  canvas.height = Math.max(1, Math.round(image.naturalHeight * part))
  pen.imageSmoothingQuality = 'high'
  pen.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas
}
async function wholePictures(root: T.Object3D) {
  const waiting: Promise<void>[] = []
  root.traverse(object => {
    if (!object.visible) return
    const materials = [(object as T.Mesh).material ?? []].flat()
    for (const map of materials.flatMap(one => [...Object.values(one), ...ownPictures(one)])) {
      // Those that a piece brings itself have no address.
      const file = map instanceof T.Texture && isTiny(map) && pictureAddress(map)?.file
      if (!file) continue
      const image = images.get(file) ?? sceneImage(file).then(image => new T.Source(smaller(image)))
      // Last in line again, as the first ones close first.
      images.delete(file)
      images.set(file, image)
      waiting.push(image.then(source => {
        // A neighbour that stayed open may already show it. Swapped without letting go first, three.js loses count of its users.
        if (map.source === source) return
        map.dispose()
        map.onUpdate = null
        if (!small.has(map)) small.set(map, map.source)
        map.source = source
        map.needsUpdate = true
      }))
    }
  })
  await Promise.all(waiting)
}

type Placed = { patch: Patch, x: number, y: number, w: number, h: number }
// Rows of patches, the tallest first, as wide as leaves the least empty.
function arranged(patches: Patch[], fine: (patch: Patch) => number): { wide: number, high: number, placed: Placed[] } {
  const list = patches.map(patch => {
    // Whole blocks of 4 points, as squeezed pictures mix what shares a block (engine/squeezed-picture.ts).
    const size = (n: 'x' | 'y') => {
      const points = Math.min(most, Math.max(1, (patch.high[n] - patch.low[n]) * fine(patch)))
      return Math.ceil((points + 2 * rim) / 4) * 4
    }
    return { patch, x: 0, y: 0, w: size('x'), h: size('y') }
  }).sort((a, b) => b.h - a.h)
  const widest = Math.max(...list.map(one => one.w))
  const place = (wide: number) => {
    let x = 0, y = 0, row = 0
    for (const one of list) {
      if (x + one.w > wide) { x = 0; y += row; row = 0 }
      row ||= one.h
      one.x = x
      one.y = y
      x += one.w
    }
    return y + row
  }
  let best = { wide: 0, high: Infinity }
  for (let wide = Math.ceil(widest / 8) * 8; wide <= block; wide += 8) {
    const high = place(wide)
    if (high <= block && wide * high < best.wide * best.high || !best.wide && high <= block) best = { wide, high }
  }
  if (best.wide) {
    place(best.wide)
    return { ...best, placed: list }
  }
  return arranged(patches, patch => fine(patch) * .8)
}

function photographed(scene: T.Scene, placed: Placed[], wide: number, high: number, light: T.Light) {
  const camera = new T.OrthographicCamera(), shots: Float32Array[] = []
  camera.layers.enableAll()
  renderer.setRenderTarget(target)
  for (const bright of [true, false]) {
    light.visible = bright
    renderer.setScissorTest(false)
    renderer.setClearColor(0, 0)
    renderer.clear()
    renderer.setScissorTest(true)
    renderer.autoClear = false
    for (const { patch, x, y, w, h } of placed) {
      const half = (patch.high.x - patch.low.x) / 2, tall = (patch.high.y - patch.low.y) / 2
      // The rim round a patch shows what lies just beside it.
      const px = half * rim / Math.max(1, w / 2 - rim), py = tall * rim / Math.max(1, h / 2 - rim)
      camera.left = -half - px; camera.right = half + px; camera.bottom = -tall - py; camera.top = tall + py
      camera.near = 0
      camera.far = patch.to - patch.from + before + behind
      camera.position.copy(patch.across).multiplyScalar((patch.low.x + patch.high.x) / 2)
        .addScaledVector(patch.up, (patch.low.y + patch.high.y) / 2).addScaledVector(patch.normal, patch.to + before)
      camera.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(patch.across, patch.up, patch.normal))
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld(true)
      target.viewport.set(x, y, w, h)
      target.scissor.set(x, y, w, h)
      target.scissorTest = true
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
    }
    const read = new Uint16Array(wide * high * 4), out = new Float32Array(read.length)
    renderer.readRenderTargetPixels(target, 0, 0, wide, high, read)
    for (let i = 0; i < read.length; i++) out[i] = T.DataUtils.fromHalfFloat(read[i])
    shots.push(out)
  }
  target.scissorTest = false
  return shots
}

// Where the photograph hit nothing, the nearest colour in the same patch.
function filled(shot: Float32Array, wide: number, { x, y, w, h }: Placed) {
  for (let round = 0; round < 24; round++) {
    const holes: [number, number[]][] = []
    let empty = 0
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
      const at = (j * wide + i) * 4
      if (shot[at + 3] > 0) continue
      empty++
      const sum = [0, 0, 0, 0]
      for (const [p, q] of [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]]) {
        const near = (q * wide + p) * 4
        if (p < x || q < y || p >= x + w || q >= y + h || !(shot[near + 3] > 0)) continue
        for (let n = 0; n < 3; n++) sum[n] += shot[near + n]
        sum[3]++
      }
      if (sum[3]) holes.push([at, sum.map(value => value / sum[3])])
    }
    for (const [at, value] of holes) shot.set([...value.slice(0, 3), 1], at)
    if (!empty || !holes.length) return
  }
}

const base64 = (bytes: Uint8Array) => {
  let text = ''
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(text)
}
// The simple shape of a piece: corners in metres, the patch of each, and the triangles.
export async function shapePiece(file: string) {
  // The shape alone needs no pictures.
  const root = await finished(file, 4), { patches, before, clear } = await simpleShape(root)
  released(root)
  const points: number[] = [], owners: number[] = [], order: number[] = []
  patches.forEach((patch, owner) => {
    order.push(...trianglesOf(patch, owners.length))
    for (const point of patch.points) { points.push(...point.toArray()); owners.push(owner) }
  })
  // Lettering and stains are see-through, and often a piece of their own. 'clear' says where this piece has some, and 'walls'
  // where it could carry those of another.
  const walls = cubesOf(order.flatMap(n => points.slice(n * 3, n * 3 + 3)))
  return { points, owners, order, patches: patches.length, before, clear, walls }
}
const isClear = (object: T.Object3D) =>
  (object as T.Mesh).isMesh && ![(object as T.Mesh).material].flat().some(solid)
// What is see-through in a neighbouring piece, to be photographed on the walls of this one.
// The last few stay, as the next piece often has the same neighbours.
const neighbours = new Map<string, Promise<T.Group>>(), open = 24
function onWalls(file: string) {
  const known = neighbours.get(file), root = known ?? finished(file).then(root => {
    root.traverse(object => {
      if ((object as T.Mesh).isMesh && !isClear(object)) object.visible = false
      for (const material of [(object as T.Mesh).material ?? []].flat()) if ('envMap' in material) material.envMap = null
    })
    return root
  })
  neighbours.delete(file)
  neighbours.set(file, root)
  return root
}
async function closeNeighbours() {
  for (const [file, root] of neighbours) {
    if (neighbours.size <= open) return
    neighbours.delete(file)
    released(await root)
  }
}
// Seen from both sides, it needs each triangle twice.
function trianglesOf({ order, both }: Patch, start: number) {
  const out = order.map(n => start + n)
  if (both) for (let i = 0; i < order.length; i += 3) out.push(...[0, 2, 1].map(k => start + order[i + k]))
  return out
}
// Gives back all that a piece held, on the graphics card too. Without this, 1,822 pieces filled 32 GB.
function released(root: T.Object3D) {
  root.traverse(object => {
    const mesh = object as T.Mesh
    if (!mesh.isMesh) return
    mesh.geometry.dispose()
    for (const material of [mesh.material].flat()) {
      for (const map of [...Object.values(material), ...ownPictures(material)]) if (map instanceof T.Texture) map.dispose()
      material.dispose()
    }
  })
  forget(root, true)
}

// 'besides' are the pieces around it with see-through things.
// 'near' tells for each patch how near she gets to it, or 0 for one that is never seen (seen.ts).
// Gives the corners in centimetres, their places on the picture, and both pictures with four bytes a point.
export async function bakePiece(file: string, fine: number, near: number[], besides: string[]) {
  if (!near.some(Boolean)) return { file, wide: 0, high: 0 }
  const root = await finished(file)
  // Worked out again, as the page that looked at it first may be closed. It always comes out the same.
  const { patches: all } = await simpleShape(root)
  const patches = all.filter((_, i) => near[i]), far = new Map(all.map((patch, i) => [patch, near[i]]))
  await wholePictures(root)
  const others = await Promise.all(besides.map(onWalls))
  // Each time, as what stayed open may have lost its large pictures since.
  await Promise.all(others.map(wholePictures))
  // What a surface reflects changes with where she stands, so it is not painted on.
  root.traverse(object => {
    for (const material of [(object as T.Mesh).material ?? []].flat()) if ('envMap' in material) material.envMap = null
  })
  const scene = new T.Scene(), light = new T.AmbientLight(0xffffff, Math.PI)
  scene.add(root, ...others, light)
  const { wide, high, placed } = arranged(patches, patch => fine * Math.min(1, full / far.get(patch)!))
  const [bright, dark] = photographed(scene, placed, wide, high, light)
  for (const one of placed) for (const shot of [bright, dark]) filled(shot, wide, one)
  const colours = new Uint8Array(wide * high * 4), glow = new Uint8Array(wide * high * 4), one = new T.Color()
  for (let i = 0; i < wide * high * 4; i += 4) {
    const [r, g, b] = [0, 1, 2].map(n => Math.min(1, Math.max(0, bright[i + n] - dark[i + n])))
    one.setRGB(r, g, b).convertLinearToSRGB()
    colours.set([one.r * 255, one.g * 255, one.b * 255, 255], i)
    // The baked light goes up to 4, in finer steps where it is dark.
    for (let n = 0; n < 3; n++) glow[i + n] = Math.sqrt(Math.min(1, dark[i + n] / 4)) * 255
    glow[i + 3] = 255
  }
  const points: number[] = [], places: number[] = [], order: number[] = []
  for (const { patch, x, y, w, h } of placed) {
    const start = points.length / 3
    for (const point of patch.points) {
      points.push(...point.toArray().map(value => Math.round(value * 100)))
      const along = (value: number, n: 'x' | 'y', from: number, long: number) =>
        from + rim + (value - patch.low[n]) / Math.max(1e-6, patch.high[n] - patch.low[n]) * (long - 2 * rim)
      places.push(along(point.dot(patch.across), 'x', x, w), along(point.dot(patch.up), 'y', y, h))
    }
    order.push(...trianglesOf(patch, start))
  }
  released(root)
  await closeNeighbours()
  await closeOldPictures()
  return { file, wide, high, patches: patches.length, points, places, order, colours: base64(colours), glow: base64(glow) }
}
Object.assign(window, { shapePiece, bakePiece })
