// From project/ run node tools/motion/mum-check.mjs [high low ...].
import assert from 'node:assert/strict'
import { stage } from './open.mjs'

// Read, look up at Mei, then complete one trip with the real chair, book and fridge.
async function exercise() {
  const { T, scene, mum, visit, tier, seek } = window.stage
  const { reading, trip, mumTrip } = await import('/world/kowloon/ground/kwong-ming/upper/mum-trip.ts')
  const { model, person } = mum
  const { bones } = person
  const world = part => part.getWorldPosition(new T.Vector3())
  const door = scene.getObjectByName('mei-fridge-door'), closed = door.quaternion.clone()
  const head = model.getObjectByName('mumHead'), top = model.getObjectByName('mumTop')
  const atlas = head.material.map
  for (const part of ['mumEyes', 'mumMouth']) {
    if (model.getObjectByName(part).material.map !== atlas) throw Error('Different face atlas for ' + part)
  }
  const { skinWeight, skinIndex, position } = top.geometry.attributes
  for (let i = 0; i < position.count; i++) {
    let sum = 0
    for (let k = 0; k < 4; k++) {
      const bone = skinIndex.getComponent(i, k), weight = skinWeight.getComponent(i, k)
      if (!top.skeleton.bones[bone] || !(weight >= 0 && weight <= 1)) throw Error('Invalid blouse weight ' + [i, bone, weight])
      sum += weight
    }
    if (Math.abs(sum - 1) > .00001) throw Error('Unweighted blouse ' + i)
  }
  visit(2, 5)
  seek(1.2)
  const page = person.aim.y, start = world(model), seated = world(bones.hips)
  seek(4.5)
  const greeting = person.aim.y
  seek(8)
  model.userData.clock = reading
  const previous = {}, folds = [[], [], []], reach = [], point = new T.Vector3()
  let opened = 0, furthest = 0, height = 0, independent = 0, drift = 0, planted = 0
  for (let n = 1; n / 30 < trip; n++) {
    seek(8 + n / 30)
    const pose = mumTrip(model.userData.clock - reading)
    if (!pose) throw Error('Trip ended early at ' + n)
    opened = Math.max(opened, closed.angleTo(door.quaternion))
    furthest = Math.max(furthest, start.distanceTo(world(model)))
    height = Math.max(height, world(bones.hips).y - seated.y)
    const weights = top.morphTargetInfluences
    for (const [i, series] of folds.entries()) series.push(weights[i])
    independent = Math.max(independent, Math.abs(weights[1] - weights[2]))
    // Sample the actual skinned blouse during turns, stoops and reaches.
    if (n % 5 === 0) {
      top.skeleton.update()
      for (let i = 0; i < position.count; i += 13) {
        top.getVertexPosition(i, point)
        if (!Number.isFinite(point.lengthSq())) throw Error('Non-finite cloth at frame ' + n)
      }
    }
    for (const side of ['L', 'R']) {
      const foot = world(bones['ankle' + side])
      const still = pose.feet[side].lift < .00001 && pose.up > .999
      if (still && previous[side]) {
        drift = Math.max(drift, foot.distanceTo(previous[side]))
        planted++
      }
      previous[side] = still ? foot : null
    }
    if (pose.gripL > .79 && pose.door > .01 && pose.door < .99) {
      const knuckle = person.jointsIn('L', 'middle', 'flat')[0].clone()
      const handle = door.localToWorld(new T.Vector3(.473, .8, .106))
      reach.push(bones.handL.localToWorld(knuckle).distanceTo(handle))
    }
  }
  seek(8 + trip + .3)
  return {
    tier, face: head.userData.face, width: atlas.image.width, vertices: position.count, page, greeting,
    folds: folds.map(a => [Math.min(...a), Math.max(...a)]), independent, trip, furthest, height,
    planted, drift, opened, shut: closed.angleTo(door.quaternion), grips: reach.length, error: Math.max(...reach),
    home: start.distanceTo(world(model)), seat: Math.abs(seated.y - world(bones.hips).y)
  }
}

const tiers = process.argv.slice(2)
for (const mode of tiers.length ? tiers : ['high', 'low']) {
  const query = '?textures=' + mode + (mode === 'low' ? '&safe=1' : '')
  const { page, errors, close } = await stage(query, 'mum-stage.html')
  try {
    const r = await page.evaluate(exercise)
    console.log(JSON.stringify(r))
    assert.equal(r.tier, mode)
    assert.equal(r.face, 'mei-mum')
    assert.equal(r.width, { high: 3072, mid: 2048, low: 1024 }[mode])
    assert.ok(r.page < -.005 && r.greeting > -.001)
    assert.ok(r.folds.every(([lo, hi]) => lo >= 0 && hi <= 1 && hi - lo > .1) && r.independent > .1)
    assert.ok(r.furthest > 1.6 && r.height > .3 && r.home < .001 && r.seat < .01)
    assert.ok(r.planted > 500 && r.drift < .005)
    assert.ok(r.opened > .92 && r.shut < .001 && r.grips > 30 && r.error < .02)
    assert.deepEqual(errors, [])
  } finally {
    await close()
  }
}
