import test from 'node:test'
import assert from 'node:assert/strict'
import {index, results} from './catalog.js'

const item = {type:'book',scene:null,year:'1993',id:'library/book',hash:'a',letters:[]}
const rows = index([
  item,
  {...item,type:'source',id:'resident-plan',scene:'lane',letters:['Lung Chun Free School']},
  {...item,id:'no-image-a',hash:null},
  {...item,id:'no-image-b',hash:null},
  {...item,type:'review',id:'render',hash:'b'},
  {...item,type:'cutout',id:'corner',hash:'c'},
])
const filter = (group, opts={}) => results(rows,{group,scope:'',order:'id',search:'',...opts})

test('duplicates stay searchable and missing files keep separate records',()=>{
  assert.equal(rows.length,5)
  assert.equal(filter('originals').length,3)
  assert.equal(filter('book',{search:'School Lung'}).length,1)
  assert.equal(filter('originals',{scope:'lane',search:'free school'})[0].row.id,'resident-plan')
  assert.equal(filter('originals',{scope:'library',search:'resident plan'})[0].row.id,'library/book')
  assert.equal(filter('book',{scope:'lane'}).length,0)
})

test('diagnostic renders and cutouts never count as originals',()=>{
  assert.deepEqual(filter('review').map(i=>i.row.id),['render'])
  assert.deepEqual(filter('cutout').map(i=>i.row.id),['corner'])
  assert.equal(filter('originals',{search:'render'}).length,0)
})
