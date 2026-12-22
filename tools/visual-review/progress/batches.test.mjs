import test from 'node:test'
import assert from 'node:assert/strict'
import { batches } from './review.batches.js'

const names = shots => batches(shots).map(b => [b.name, b.shots.length])

test('give each revision one line in recorded order', () => {
  assert.deepEqual(names([
    { stage: 'Original' }, { stage: 'Original / Independent check' }, { stage: 'Original (older run)' },
    { stage: 'Revision 1 / Frame' }, { stage: 'Round 1 / Tile lips' }, { stage: 'Revision 1 - door fix' },
    { stage: 'Channel 1 / Shoe contact' }, { stage: 'Revision 10' }, { stage: 'Channel 1 / Independent check' },
    { stage: 'Textured / Sonnet prompt' }, { stage: 'Textured / Haiku prompt' }
  ]), [['Original', 3], ['Revision 1', 2], ['Round 1', 1], ['Channel 1', 2], ['Revision 10', 1],
    ['Textured / Sonnet prompt', 1], ['Textured / Haiku prompt', 1]])
})

test('group model drafts by draft number, not resolution', () => {
  assert.deepEqual(names([{ stage: 'Original' }, { stage: 'Masked input' },
    { stage: 'Hunyuan 256 / Draft 1 / Front' }, { stage: 'Hunyuan 256 / Draft 1 / Rejected' },
    { stage: 'Hunyuan 256 / Draft 2 / Front' }]), [['Original', 2], ['Draft 1', 2], ['Draft 2', 1]])
})

test('keep a check beside the picture it scored', () => {
  assert.deepEqual(names([{ stage: 'Independent check / edge1', src: 'a' }, { stage: 'Round 1', src: 'a' },
    { stage: 'Round 2', src: 'b' }, { stage: 'Independent check / edge2', src: 'b' },
    { stage: 'Independent check / other', src: 'c' }, {}]),
  [['Round 1', 2], ['Round 2', 2], ['Independent check / other', 1], ['Unnamed', 1]])
})
