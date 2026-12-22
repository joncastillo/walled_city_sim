import test from 'node:test'
import assert from 'node:assert/strict'
import { shapeRows } from './review.shapes.js'

const source = { stage: 'Original', src: 'photo.jpg' }
const draft = { model: 'Hunyuan3D 2.1', stage: 'Draft', timestamp: '2026-12-22T10:00:00Z' }
const rejected = { phase: 'hunyuan', stage: 'Rejected', score: 2, max: 5, timestamp: '2026-12-22T11:00:00Z' }

test('group shapes from all areas while preserving the unfiltered histories', () => {
  const shots = [source, rejected, { phase: 'h3', stage: 'Wrap Hunyuan draft' }, draft]
  const rows = [
    { key: 'door', status: 'Processing', shots, refs: [] },
    { key: 'wall', cloud: 'Done', shots: [{view:'Huanyuan / Wall'}], refs:[source] },
    { key: 'chair', status: 'Pending', shots: [source,{view:'Blender'}], refs:[] }
  ]
  const old = structuredClone(rows)
  const list = shapeRows(rows)
  assert.deepEqual(rows, old)
  assert.deepEqual(list.map(r => r.key), ['door','wall'])
  assert.equal(list[0].source, source)
  assert.deepEqual(list[0].attempts, [draft, rejected])
  assert.equal(list[1].hunyuan, 'Done')
  assert.equal(list[1].source, source)
})

test('handle queued originals, absent sources and old events with no time', () => {
  const original = { ...source, phase:'hunyuan' }
  const legacy = { stage:'HY3D / Shape' }
  const list = shapeRows([{ shots:[original], refs:[] }, { shots:[legacy,draft], refs:[] }])
  assert.deepEqual(list[0].attempts, [])
  assert.equal(list[0].hunyuan, 'Pending')
  assert.equal(list[1].source, undefined)
  assert.deepEqual(list[1].attempts,[legacy,draft])
})
