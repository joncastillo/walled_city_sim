// Makes a light copy of the exported alley for a phone.
// node tools-project/chunks/light.mjs [--from=DIR] [--out=DIR]
// Small plain details become one mesh in flat colours, large surfaces keep a smaller picture, and shapes lose the
// points that move them by less than a few millimetres. The pictures need Python with Pillow.
import { spawnSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { MeshoptSimplifier as simplifier } from 'meshoptimizer'
import { writeGlb } from './glb.ts'

const options = Object.fromEntries(process.argv.slice(2).map(word => word.replace(/^--/, '').split('=')))
const from = resolve(options.from ?? '.local/chunks/world'), out = resolve(options.out ?? '.local/chunks/phone')
// The alley and the fronts of its rooms, in metres.
const box = { min: [-5.5, -.4, -14], max: [5.5, 3.6, 6.5] }
const slack = .005
const sizes = { VEC2: 2, VEC3: 3, VEC4: 4, SCALAR: 1 }

// Leaving out loose crumbs ('Prune') counts as experimental in this version.
simplifier.useExperimentalFeatures = true
await simplifier.ready
const world = JSON.parse(await readFile(join(from, 'manifest.json'), 'utf8'))
// A chunk is a cube of 8 metres, named by its place.
const near = ({ id }) => id.split('_').every((v, i) => (Number(v) + 1) * 8 > box.min[i] && v * 8 < box.max[i])

async function readChunk(chunk) {
  const file = await readFile(join(from, chunk.file)), length = file.readUInt32LE(12)
  const json = JSON.parse(file.subarray(20, 20 + length).toString()), start = file.byteOffset + 28 + length
  const values = (id, Kind) => {
    const { bufferView, count, type } = json.accessors[id], at = start + (json.bufferViews[bufferView].byteOffset ?? 0)
    return new Kind(file.buffer.slice(at, at + count * sizes[type] * 4))
  }
  const parts = json.meshes[0].primitives.map(({ attributes: a, indices, material }) => ({
    material: json.materials[material],
    position: values(a.POSITION, Float32Array), normal: values(a.NORMAL, Float32Array),
    uv: a.TEXCOORD_0 === undefined ? undefined : values(a.TEXCOORD_0, Float32Array),
    lightUv: a.TEXCOORD_1 === undefined ? undefined : values(a.TEXCOORD_1, Float32Array),
    color: a.COLOR_0 === undefined ? undefined : values(a.COLOR_0, Float32Array),
    index: values(indices, Uint32Array),
  }))
  const picture = info => info && json.images[json.textures[info.index].source].uri.replace('../pictures/', '')
  return { chunk, json, parts, picture }
}

// Keeps the triangles whose middle is in the box, and tells how many square metres they cover.
function crop(part) {
  const { position: p, index } = part, kept = []
  let area = 0
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3]
    if ([0, 1, 2].some(k => { const m = (p[a + k] + p[b + k] + p[c + k]) / 3; return m < box.min[k] || m > box.max[k] })) continue
    kept.push(index[i], index[i + 1], index[i + 2])
    const [ux, uy, uz, vx, vy, vz] = [0, 1, 2].map(k => p[b + k] - p[a + k]).concat([0, 1, 2].map(k => p[c + k] - p[a + k]))
    area += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2
  }
  return { ...part, index: new Uint32Array(kept), area }
}

// Leaves out points and drops the ones no triangle uses.
function thin(part) {
  const [index] = simplifier.simplify(part.index, part.position, 3, 0, slack, ['ErrorAbsolute', 'Prune'])
  const place = new Map()
  for (const v of index) if (!place.has(v)) place.set(v, place.size)
  const take = (list, size) => {
    if (!list) return
    const made = new Float32Array(place.size * size)
    for (const [v, n] of place) for (let k = 0; k < size; k++) made[n * size + k] = list[v * size + k]
    return made
  }
  const position = take(part.position, 3), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < position.length; i++) {
    min[i % 3] = Math.min(min[i % 3], position[i])
    max[i % 3] = Math.max(max[i % 3], position[i])
  }
  return { position, normal: take(part.normal, 3), uv: take(part.uv, 2), lightUv: take(part.lightUv, 2),
    color: take(part.color, 4), index: index.map(v => place.get(v)), min, max }
}

// A picture no one can make out on a phone becomes its average colour.
const plain = ({ material: m, area }) => (m.alphaMode ?? 'OPAQUE') === 'OPAQUE' && !m.extras && !m.emissiveTexture
  && !(m.emissiveFactor ?? []).some(v => v > 0) && !m.extensions?.KHR_materials_unlit
  && (area < .06 || !m.pbrMetallicRoughness.baseColorTexture)
const wide = area => area > 3 ? 512 : area > .1 ? 256 : 128

const chunks = []
for (const chunk of world.chunks.filter(near)) {
  const made = await readChunk(chunk)
  made.parts = made.parts.map(crop).filter(part => part.index.length)
  if (made.parts.length) chunks.push(made)
}

// The size each picture is needed at. A flat colour needs only the average.
const wanted = {}
const want = (name, size) => { if (name) wanted[name] = Math.max(wanted[name] ?? 0, size) }
for (const { parts, picture } of chunks) for (const part of parts) {
  const m = part.material, look = m.pbrMetallicRoughness
  want(picture(look.baseColorTexture), plain(part) ? 0 : wide(part.area))
  if (plain(part)) continue
  want(picture(m.emissiveTexture), wide(part.area))
  want(picture(m.extras?.light), 1024)
  if (part.area > 3) want(picture(m.normalTexture), 256)
}
await mkdir(join(out, 'chunks'), { recursive: true })
await mkdir(join(out, 'pictures'), { recursive: true })
const shrunk = spawnSync('python', ['tools-project/chunks/shrink.py', join(from, 'pictures'), join(out, 'pictures')],
  { input: JSON.stringify(wanted), encoding: 'utf8', maxBuffer: 1e8 })
if (shrunk.status !== 0) throw Error(shrunk.stderr || String(shrunk.error))
const average = JSON.parse(shrunk.stdout)

// Joins the plain parts that shine alike. Their colour moves into the points.
function joinPlain(parts, picture) {
  const groups = new Map()
  for (const part of parts) {
    const { pbrMetallicRoughness: look, doubleSided } = part.material, name = picture(look.baseColorTexture)
    const finish = { roughnessFactor: Math.round((look.roughnessFactor ?? 1) * 4) / 4,
      metallicFactor: Math.round(look.metallicFactor ?? 1) }
    const tint = (look.baseColorFactor ?? [1, 1, 1, 1]).map((v, i) => i < 3 && name ? v * average[name][i] : v)
    const count = part.position.length / 3
    const color = new Float32Array(count * 4)
    for (let i = 0; i < color.length; i++) color[i] = tint[i % 4] * (part.color?.[i] ?? 1)
    const key = JSON.stringify([finish, !!doubleSided]), group = groups.get(key) ?? { finish, doubleSided: !!doubleSided, list: [] }
    group.list.push({ ...part, color })
    groups.set(key, group)
  }
  return [...groups.values()].map(({ finish, doubleSided, list }) => {
    const join = (name, size) => {
      const all = new Float32Array(list.reduce((sum, part) => sum + part.position.length / 3 * size, 0))
      let at = 0
      for (const part of list) { all.set(part[name], at); at += part[name].length }
      return all
    }
    const index = new Uint32Array(list.reduce((sum, part) => sum + part.index.length, 0))
    let written = 0, points = 0
    for (const part of list) {
      for (const v of part.index) index[written++] = v + points
      points += part.position.length / 3
    }
    return { material: { pbrMetallicRoughness: finish, doubleSided },
      position: join('position', 3), normal: join('normal', 3), color: join('color', 4), index }
  })
}

const listed = []
let triangles = 0, looks = 0
for (const { chunk, parts, picture, json } of chunks) {
  const images = [], textures = [], known = new Map()
  // Points a look at the smaller picture, by the same way of repeating.
  const texture = info => {
    const name = info && picture(info)
    if (!name) return
    const { sampler } = json.textures[info.index], key = name + sampler
    if (!known.has(key)) {
      images.push({ uri: '../pictures/' + name.replace(/\.png$/, '.webp') })
      known.set(key, textures.push({ source: images.length - 1, ...(sampler === undefined ? {} : { sampler }) }) - 1)
    }
    return { ...info, index: known.get(key) }
  }
  const slim = ({ material: m, area }) => {
    const { baseColorTexture, metallicRoughnessTexture, ...look } = m.pbrMetallicRoughness
    const { normalTexture, emissiveTexture, extras, ...rest } = m
    const color = texture(baseColorTexture), glow = texture(emissiveTexture), light = texture(extras?.light)
    const normal = area > 3 ? texture(normalTexture) : undefined
    return { ...rest, pbrMetallicRoughness: { ...look, ...(color ? { baseColorTexture: color } : {}) },
      ...(normal ? { normalTexture: normal } : {}), ...(glow ? { emissiveTexture: glow } : {}),
      ...(extras ? { extras: { ...extras, ...(light ? { light } : {}) } } : {}) }
  }
  const all = [...joinPlain(parts.filter(plain), picture),
    ...parts.filter(part => !plain(part)).map(part => ({ ...part, material: slim(part) }))]
  const made = all.map(part => ({ shape: thin(part), look: part.material })).filter(({ shape }) => shape.index.length)
  const glb = writeGlb(made.map(({ shape }, material) => ({ shape, material })), {
    materials: made.map(({ look }) => look), ...(textures.length ? { textures, images, samplers: json.samplers } : {}),
    ...(json.extensionsUsed ? { extensionsUsed: json.extensionsUsed } : {}) })
  await writeFile(join(out, chunk.file), glb)
  const count = made.reduce((sum, { shape }) => sum + shape.index.length / 3, 0)
  triangles += count
  looks += made.length
  listed.push({ ...chunk, triangles: count })
}
await writeFile(join(out, 'manifest.json'), JSON.stringify({ ...world, chunks: listed }))
console.log(listed.length + ' chunks, ' + Math.round(triangles / 1000) + 'k triangles, ' + looks + ' looks, '
  + Object.values(wanted).filter(size => size).length + ' pictures')
