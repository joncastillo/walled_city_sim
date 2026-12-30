import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { gzipSync } from 'node:zlib'
import { difference } from './compare.mjs'
import { embedded, header, inventory } from './samples.mjs'

test('a change in light and a loss of thread detail have different scores', () => {
  const grey = new Uint8Array(64).fill(100)
  const stripes = grey.map((v, i) => i % 8 < 4 ? 0 : 200)
  assert.deepEqual(difference(grey, grey, 4), { colour: 0, detail: 0, pixel: 0 })
  const lit = difference(grey, new Uint8Array(64).fill(150), 4)
  assert.ok(lit.colour > 0 && lit.detail === 0)
  const detail = difference(stripes, grey, 4)
  assert.ok(detail.detail > 0 && detail.colour === 0)
  const reversed = stripes.map(v => 200 - v)
  const phase = difference(stripes, reversed, 4)
  assert.ok(phase.pixel > 0 && phase.colour === 0 && phase.detail === 0)
  assert.throws(() => difference(grey, grey.slice(1), 4))
})

test('pack inventory counts each shader once and reads only the selected embedded image', t => {
  const folder = mkdtempSync(join(tmpdir(), 'finish-check-'))
  t.after(() => rmSync(folder, { recursive: true }))
  const file = 'high-123456789abcdef0'
  const finish = { type: 'MeshStandardMaterial', shader: 0, values: { bumpMap: { texture: 0 } } }
  const json = JSON.stringify({
    pictures: [{ numbers: ['Uint8Array', 1, 2], width: 2, height: 1 }],
    textures: [{ picture: 0, values: {} }], shaders: [{ key: 'fine' }], nodes: [], finishes: [finish, finish],
  })
  const path = join(folder, file + '.bin')
  const start = Buffer.alloc(8)
  start.write('KWRM')
  start.writeUInt32LE(json.length, 4)
  writeFileSync(path, gzipSync(Buffer.concat([start, Buffer.from(json), Buffer.from([8, 19, 127])])))
  writeFileSync(join(folder, 'high.json'), JSON.stringify({ pieces: [
    { file, box: [-3, 0, 0, 0, 1, 1] }, { file: 'high-abcdef1234567890', box: [26, 0, 0, 30, 2, 1] },
  ] }))
  assert.equal(header(path).textures.length, 1)
  const { counts, examples } = inventory(folder, 'high', 5)
  assert.equal(counts.pieces, 1)
  assert.equal(counts.bumpOnly, 2)
  assert.equal(examples.length, 1)
  assert.deepEqual([...embedded(folder, examples).values()][0], Buffer.from([19, 127]))
  assert.equal(inventory(folder, 'high', 5, 'none').examples.length, 0)
})
