import * as T from 'three'
import { letters, lists, type Contents, type Corners, type ListName, type Node, type Numbers, type ReadyPicture, type Shape } from './format'
import { finishes, finishName, notLook } from './finishes'
import { nameOfUniform } from './live-uniforms'
import { pictureAddress } from '../view-pictures'
import { pictureName, pressed, several } from './pictures'
import { changed, writeValue, writeValues, type Taker } from './values'

// Writes a finished part of the world into one file. Runs in the game itself, on the machine that makes a release,
// after the part was built by its code. 'left' lists what a file cannot hold, by reason: what moves, answers a tap or
// draws in its own way. The code of the part has to build those.
export type Packed = { file: Blob, contents: Contents, left: Map<T.Object3D, string>, notes: Set<string> }

const usualTexture = new T.Texture()
const notTexture = new Set(['uuid', 'name', 'version', '_listeners', 'source', 'mipmaps', 'image', 'onUpdate', 'isTexture', 'matrix', 'id',
  'pmremVersion', 'flipY', 'clone', 'updateRanges', 'renderTarget', 'isRenderTargetTexture', 'isArrayTexture',
  // A picture of plain numbers may have become a picture file, which is sent another way.
  'isDataTexture', 'unpackAlignment'])

export async function pack(root: T.Object3D, quality: number | 'lossless' = .92,
  externalPicture?: (source: T.Source, hash: string) => Promise<ReadyPicture | undefined>): Promise<Packed> {
  const contents: Contents = { shapes: [], pictures: [], textures: [], shaders: [], finishes: [], nodes: [] }
  const left = new Map<T.Object3D, string>(), notes = new Set<string>()
  const parts: (Uint8Array<ArrayBuffer> | Blob)[] = []
  let end = 0
  function add(part: Uint8Array<ArrayBuffer> | Blob) {
    const bytes = part instanceof Blob ? part.size : part.byteLength, start = end, gap = -bytes & 3
    parts.push(part)
    if (gap) parts.push(new Uint8Array(gap))
    end += bytes + gap
    return start
  }

  const written = new Map<unknown, Numbers>()
  function numbers(array: T.TypedArray): Numbers {
    let known = written.get(array)
    if (!known) {
      const kind = array.constructor.name.replace('Float16Array', 'Uint16Array') as ListName
      if (!(kind in lists)) throw Error('No place for a ' + kind)
      known = [kind, add(new Uint8Array(array.buffer as ArrayBuffer, array.byteOffset, array.byteLength).slice()), array.length]
      written.set(array, known)
    }
    return known
  }
  function corners(from: T.BufferAttribute | T.InterleavedBufferAttribute): Corners {
    let one = from as T.BufferAttribute
    if ('isInterleavedBufferAttribute' in from) one = from.clone() as T.BufferAttribute
    const out: Corners = { numbers: numbers(one.array), size: one.itemSize }
    if (one.normalized) out.normalized = true
    if (one instanceof T.Float16BufferAttribute) out.half = true
    return out
  }
  const shapes = new Map<T.BufferGeometry, number>()
  function shape(g: T.BufferGeometry) {
    let number = shapes.get(g)
    if (number === undefined) {
      const out: Shape = { corners: {} }
      for (const [name, list] of Object.entries(g.attributes)) out.corners[name] = corners(list as T.BufferAttribute)
      // Derive these from the exported positions. Source bounds may predate vertex packing.
      const position = g.getAttribute('position')
      if (position?.count && position.itemSize === 3) {
        const geometry = new T.BufferGeometry().setAttribute('position', position)
        geometry.computeBoundingBox()
        geometry.computeBoundingSphere()
        const box = geometry.boundingBox!, sphere = geometry.boundingSphere!
        const bounds = [...box.min.toArray(), ...box.max.toArray(), ...sphere.center.toArray(), sphere.radius]
        if (bounds.every(Number.isFinite)) out.bounds = bounds
      }
      if (g.index) out.order = numbers(g.index.array)
      if (g.groups.length) out.groups = g.groups.map(one => [one.start, one.count, one.materialIndex ?? 0])
      shapes.set(g, number = contents.shapes.push(out) - 1)
    }
    return number
  }

  // Pictures are written last, as reading their points back takes time.
  const sources: (T.Source | { key: string, file: string, original?: string })[] = [], textures = new Map<T.Texture, number>()
  const taker: Taker = {
    lost: what => notes.add('lost: ' + what),
    texture(map) {
      const known = textures.get(map)
      if (known !== undefined) return known
      if (map.isRenderTargetTexture || !map.image) return
      const address = pictureAddress(map)
      let picture = sources.findIndex(one => address ? 'file' in one && one.file === address.file : one === map.source)
      if (picture < 0) picture = sources.push(address ?? map.source) - 1
      const values = changed(map, usualTexture, notTexture, taker, 'texture')
      const number = contents.textures.push({ picture, values }) - 1
      values.flipY = map.flipY
      textures.set(map, number)
      return number
    },
  }

  const materials = new Map<T.Material, number>(), shaders = new Map<string, number>()
  function finish(m: T.Material) {
    let number = materials.get(m)
    if (number !== undefined) return number
    const type = finishName(m)!, { make, shader: { vertexShader, fragmentShader } } = finishes[type]
    const out: Contents['finishes'][0] = { type, values: changed(m, make(), notLook, taker, 'finish') }
    const compile = () => {
      const shader = { vertexShader, fragmentShader, uniforms: {} as Record<string, T.IUniform> }
      m.onBeforeCompile(shader as never, {} as never)
      return shader
    }
    const made = compile()
    if (made.vertexShader !== vertexShader || made.fragmentShader !== fragmentShader || Object.keys(made.uniforms).length) {
      const again = compile(), text = made.vertexShader + '\0' + made.fragmentShader
      let known = shaders.get(text)
      if (known === undefined) {
        known = contents.shaders.push({ key: 'ready-' + shortHash(text), vertex: made.vertexShader, fragment: made.fragmentShader }) - 1
        shaders.set(text, known)
      }
      out.shader = known
      out.uniforms = {}
      for (const [name, uniform] of Object.entries(made.uniforms)) {
        const live = nameOfUniform(uniform)
        // One that the code keeps may change during play, and then needs a name (live-uniforms.ts).
        if (!live && again.uniforms[name] === uniform) notes.add('kept uniform: ' + name)
        const value = live ? { live } : writeValue(uniform.value, taker, 'uniform.' + name)
        if (value !== undefined) out.uniforms[name] = value
      }
    }
    if (Object.keys(m.userData).length) out.notes = writeValues(m.userData, taker, 'finish.userData')
    materials.set(m, number = contents.finishes.push(out) - 1)
    return number
  }

  const usualDraw = T.Object3D.prototype.onBeforeRender
  function reason(one: T.Object3D) {
    if (one.userData.live) return 'live'
    if (one.onBeforeRender !== usualDraw || one.onAfterRender !== T.Object3D.prototype.onAfterRender) return 'draws in its own way'
    const answers = Object.entries(one.userData).find(([, value]) => typeof value === 'function')
    if (answers) return 'has code: ' + answers[0]
    if (one instanceof T.PointLight || one instanceof T.SpotLight || one.constructor === T.Group || one.constructor === T.Object3D) return
    const mesh = one as T.Mesh
    if (mesh.constructor !== T.Mesh && mesh.constructor !== T.InstancedMesh) return one.type
    if (mesh.geometry.userData.live || Object.keys(mesh.geometry.morphAttributes).length) return 'its shape changes'
    const odd = [mesh.material].flat().find(material => !finishName(material))
    if (odd) return odd.type
  }
  function node(one: T.Object3D, parent: number) {
    const why = reason(one)
    if (why) return void left.set(one, why)
    const type = one.type === 'Object3D' ? 'Group' : one.type as Node['type'], out: Node = { type, parent }
    if (one.name) out.name = one.name
    if (one.matrixAutoUpdate) one.updateMatrix()
    if (!one.matrix.equals(new T.Matrix4())) out.matrix = one.matrix.toArray()
    if (!one.matrixAutoUpdate) out.still = true
    if (!one.visible) out.hidden = true
    if (one.castShadow || one.receiveShadow) out.shadows = [one.castShadow, one.receiveShadow]
    if (one.renderOrder) out.order = one.renderOrder
    if (one.layers.mask !== 1) out.layers = one.layers.mask
    if (Object.keys(one.userData).length) out.notes = writeValues(one.userData, taker, 'userData')
    if (one instanceof T.Mesh) {
      out.shape = shape(one.geometry)
      out.finish = Array.isArray(one.material) ? one.material.map(finish) : finish(one.material)
      if (one instanceof T.InstancedMesh) {
        out.copies = corners(one.instanceMatrix)
        if (one.instanceColor) out.tints = corners(one.instanceColor)
      }
    } else if (one instanceof T.Light) {
      const { color, intensity } = one, { distance, decay } = one as T.PointLight
      out.values = { color: { set: 'Color', to: color.toArray() }, intensity, distance, decay }
      if (one instanceof T.SpotLight) Object.assign(out.values, { angle: one.angle, penumbra: one.penumbra })
    }
    const number = contents.nodes.push(out) - 1
    for (const child of one.children) node(child, number)
  }
  node(root, -1)

  const files: (Blob | undefined)[] = [], external: (ReadyPicture | undefined)[] = [], names: string[] = []
  await several(sources, async (source, i) => {
    if ('file' in source) return
    names[i] = await pictureName(source)
    if (names.indexOf(names[i]) !== i) return
    if (externalPicture) external[i] = await externalPicture(source, names[i])
    else files[i] = await pressed(source, quality)
  })
  const placed = new Map<string, Contents['pictures'][0]>()
  for (const [i, source] of sources.entries()) {
    if ('file' in source) { contents.pictures.push(source); continue }
    const { data } = source, hash = names[i], file = files[i]
    let picture = placed.get(hash)
    if (!picture) {
      picture = external[i] ?? (file ? { hash, start: add(file), bytes: file.size, type: file.type, size: [data.width, data.height] }
        : { hash, numbers: numbers(data.data), width: data.width, height: data.height })
      placed.set(hash, picture)
    }
    contents.pictures.push(picture)
  }
  const words = new TextEncoder().encode(JSON.stringify(contents)), pad = -words.length & 3
  const head = new Uint32Array([letters, words.length + pad])
  return { file: new Blob([head, words, new TextEncoder().encode(' '.repeat(pad)), ...parts]), contents, left, notes }
}

// The key by which Three.js shares a shader between materials, over all files.
function shortHash(text: string) {
  let a = 0x811c9dc5, b = 0x1000193
  for (let i = 0; i < text.length; i++) {
    a = Math.imul(a ^ text.charCodeAt(i), 0x1000193)
    b = Math.imul(b ^ text.charCodeAt(i), 0x5bd1e995)
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36)
}
