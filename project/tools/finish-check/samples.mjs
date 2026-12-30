import { closeSync, openSync, readFileSync, readSync } from 'node:fs'
import { join } from 'node:path'
import { constants, gunzipSync } from 'node:zlib'

// Sample the original alley and homes only. Never load meshes or execute scene code from an export.
const inBlock = ([left, , back, right, , front]) => left >= -16 && right <= 14 && back >= -12 && front <= 20
const valid = /^(?:high|mid)-[a-f0-9]{16}\.png$/

// Read the compressed header only. The vertex and index data after it can be tens of MB per piece.
export function header(path) {
  const file = openSync(path, 'r')
  try {
    for (let size = 65536; ; size *= 2) {
      const buffer = Buffer.allocUnsafe(size), length = readSync(file, buffer, 0, size, 0)
      const bytes = gunzipSync(buffer.subarray(0, length), { finishFlush: constants.Z_SYNC_FLUSH })
      if (bytes.length < 8 || bytes.readUInt32LE(0) !== 0x4d52574b) throw Error('Invalid ready file ' + path)
      const end = 8 + bytes.readUInt32LE(4)
      if (end <= bytes.length) return JSON.parse(bytes.subarray(8, end))
      if (length < size) throw Error('Incomplete header ' + path)
    }
  } finally {
    closeSync(file)
  }
}

function references(value, ids) {
  if (!value || typeof value !== 'object') return
  if (Number.isInteger(value.texture)) ids.add(value.texture)
  else for (const one of Object.values(value)) references(one, ids)
}

function sample(pack, material, file, index) {
  const ids = new Set()
  references(material, ids)
  const maps = []
  for (const id of ids) {
    const texture = pack.textures[id], image = pack.pictures[texture.picture]
    if (image.ready && valid.test(image.ready)) maps.push({ id, values: texture.values, file: '/ready/' + image.ready })
    else if (/^\/(assets|surfaces)\/[a-z0-9_./-]+\.(jpg|png|webp)$/i.test(image.file) && !image.file.includes('..')) {
      maps.push({ id, values: texture.values, file: image.file })
    } else if (/^data:image\/(png|webp|jpeg);base64,/i.test(image.file)) {
      maps.push({ id, values: texture.values, file: image.file })
    } else if (image.numbers && ['Uint8Array', 'Uint16Array'].includes(image.numbers[0])) {
      maps.push({ id, values: texture.values, file: '/data/' + file + '-' + id, image })
    } else return
  }
  const node = pack.nodes.find(n => n.finish === index && n.notes?.docs?.length)
  const name = node?.notes.docs[0][1] ?? material.type
  const shader = pack.shaders[material.shader]
  return { file, index, name, material, maps, shader }
}

export function inventory(ready, tier, limit, match = '') {
  const { pieces } = JSON.parse(readFileSync(join(ready, tier + '.json')))
  const groups = new Map(), counts = { pieces: 0, materials: 0, bumpOnly: 0, patched: 0, programs: 0, unsampled: 0 }
  for (const { file, box } of pieces) {
    if (!inBlock(box) || !/^(?:high|mid)-[a-f0-9]{16}$/.test(file)) continue
    const pack = header(join(ready, file + '.bin'))
    counts.pieces++
    for (const [index, material] of pack.finishes.entries()) {
      counts.materials++
      const values = material.values
      if (values.bumpMap && !values.normalMap) counts.bumpOnly++
      if (material.shader === undefined) continue
      counts.patched++
      const { key } = pack.shaders[material.shader]
      if (!groups.has(key)) groups.set(key, { key, count: 0 })
      const group = groups.get(key)
      group.count++
      if (group.example) continue
      const example = sample(pack, material, file, index)
      if (example && (example.name + ' ' + key).toLowerCase().includes(match.toLowerCase())) group.example = example
    }
  }
  const ranked = [...groups.values()].sort((a, b) => b.count - a.count || a.key.localeCompare(b.key))
  counts.programs = ranked.length
  counts.unsampled = ranked.filter(group => !group.example).length
  return { counts, examples: ranked.filter(group => group.example).slice(0, limit).map(group => group.example) }
}

// Only selected examples with embedded numeric textures need the rest of the file.
export function embedded(ready, examples) {
  const found = new Map()
  for (const { file, maps } of examples) {
    let bytes
    for (const { image, file: name } of maps) {
      if (!image || found.has(name)) continue
      bytes ??= gunzipSync(readFileSync(join(ready, file + '.bin')))
      const [kind, offset, count] = image.numbers
      const start = 8 + bytes.readUInt32LE(4) + offset
      found.set(name, Buffer.from(bytes.subarray(start, start + count * (kind === 'Uint16Array' ? 2 : 1))))
    }
  }
  return found
}
