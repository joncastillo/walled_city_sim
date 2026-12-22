import test from 'node:test'
import assert from 'node:assert/strict'
import { shapeRows, shapeSets } from './review.shapes.js'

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

test('keep all three angles and the rejected model together across simultaneous posts', () => {
  const view = (number, angle, glb) => ({
    view:angle, stage:'Hunyuan 256 / Draft ' + number + ' / ' + (glb ? 'Rejected' : angle), glb
  })
  const model = view(1, 'Interactive model', 'file.glb')
  const front = view(1,'Front'), turn = view(1,'55 degrees'), side = view(1,'90 degrees')
  const retry = view(2,'Front')
  const entries = [source, side, retry, turn, model, front]
  const {other, drafts} = shapeSets(entries)
  assert.deepEqual(other, [source])
  assert.deepEqual(drafts[0].views, [front,turn,side])
  assert.deepEqual(drafts[0].models, [{image:model,detail:'Rejected'}])
  assert.deepEqual(drafts[1].views,[retry])
  assert.equal(entries[1],side)
})

test('accept an exact draft stage, match legacy angles and display the final decision once', () => {
  const stage = 'Hunyuan 256 / Draft 1'
  const view = {stage, view:'Front', src:'front.png', phase:'hunyuan'}
  const old = {...view, stage:stage + ' / Front'}
  const model = {stage, view:'Interactive model', glb:'draft.glb', src:'preview.png'}
  const review = {...model, decision:'Rejected', reason:'Open bottom.'}
  const next = {...view, draft:'repeat', src:'next.png'}
  const shots = [old, view, model, review, next]
  const original = structuredClone(shots)
  const {drafts} = shapeSets(shots)
  assert.deepEqual(drafts[0].views, [view])
  assert.deepEqual(drafts[0].models, [{image:review,detail:'Rejected'}])
  assert.deepEqual(drafts[1].views,[next])
  assert.deepEqual(shots,original)
})
