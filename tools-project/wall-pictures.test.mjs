import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

// Prints of each picture at a small size, to be quick. At full size all four matched, byte for byte, what the page
// painted before workers did (2026-12-24).
// A change here means a wall of 1/F looks different: update the prints only when that is meant.
const folder = fileURLToPath(new URL('../world/kowloon/buildings/mei-building/wall-pictures/', import.meta.url))
const { outputFiles } = await build({ bundle: true, write: false, format: 'esm', stdin: { resolveDir: folder, contents: "export * from './list'; export * from './paint'" } })
const { names, pictures, paintWall } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const prints = {
  'clinic-wall': 'ece01d1c129e443d',
  'home-wall': '3cc5c436a24fe15b',
  'home-floor': '25ace06e1bafebf9',
  'home-ceiling': 'b794438237eac012',
}

test('the wall pictures are painted without graphics code', () => assert.doesNotMatch(outputFiles[0].text, /WebGL/))

for (const name of names) test(name + ' keeps its look', () => {
  const { color, shape, normals } = paintWall({ ...pictures[name], width: 192 })
  assert.equal(createHash('sha256').update(color).update(shape).update(normals).digest('hex').slice(0, 16), prints[name])
})
