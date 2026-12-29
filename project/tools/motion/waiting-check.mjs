// From project/ run node tools/motion/waiting-check.mjs
// Check the real seated rig against the chair, trousers, floor and doorway.
import { readFileSync, statSync } from 'node:fs'
import assert from 'node:assert/strict'
import { stage } from './open.mjs'

const lines = JSON.parse(readFileSync('game/documentary/lines/rooms-waiting.json', 'utf8'))
for (const entry of lines) for (const [i, line] of entry.lines.entries()) {
  assert.ok(line.en && line.source)
  for (const language of ['en', 'yue', 'hi', 'tl']) {
    assert.ok(line[language])
    assert.ok(statSync('public/narration/' + entry.id + '-' + i + '-' + language + '.mp3').size > 2500)
  }
}

const { page, close, errors } = await stage('?release=1', 'clinic-stage.html')
try {
  const result = await page.evaluate(async () => {
    const { T, rooms, probe, heights } = window.stage
    const { people } = rooms.operating, { patient, chair, optable } = people
    const { buildingRoute } = await import('/world/kowloon/buildings/mei-building/walk.ts')
    const { floorY } = await import('/world/kowloon/buildings/mei-building/plan.ts')
    const { furniture } = await import('/world/kowloon/buildings/mei-building/layout.ts')
    const [, x, z] = furniture(7).find(row => row[0] === 'patient')
    const open = (u, v) => buildingRoute(x + u - patient.position.x, z + v - patient.position.z, .21, floorY(7))
    const walk = [[2.85, .78], [2.37, 1.14], [2.19, 1.77], [2.67, 2.06], [2.67, 2.5], [2.78, 2.69], [2.72, 3.7]]
    const blocked = []
    for (let j = 1; j < walk.length; j++) for (let step = 0; step <= 40; step++) {
      const t = step / 40, [u, v] = walk[j - 1].map((q, k) => q + (walk[j][k] - q) * t)
      if (!open(u, v)) blocked.push([u, v])
    }
    const heads = ['patient', 'surgeon', 'nurse'].map(name => people[name].model.getObjectByName(name + 'Head'))
    const ready = () => heads.every(head => head.material.map.userData.tierSized)
    // Warm up the skins, as in the game. The portrait swaps in after at least a second nearby.
    probe('operating', 1.55)
    for (let retry = 0; !ready() && retry < 200; retry++) await new Promise(resolve => setTimeout(resolve, 50))
    if (!ready()) throw Error('Waiting for portraits ' + heads.filter(h => !h.material.map.userData.tierSized).map(h => h.name))
    for (const name of ['patient', 'surgeon', 'nurse']) for (const part of ['Head', 'Eyes', 'Mouth']) {
      const { attributes } = people[name].model.getObjectByName(name + part).geometry
      for (const key of ['uv', 'normal']) {
        if (attributes[key].count !== attributes.position.count || !attributes[key].array.length)
          throw Error(name + part + ' lost ' + key + ' on portrait load')
      }
    }
    const seat = heights('operating', [[chair.position.x, chair.position.z]])[0][0]
    const bed = new T.Box3().setFromObject(optable, true)
    const doc = Object.values(people).map(o => o.userData.doc)
    const trousers = patient.model.getObjectByName('patientBottom')
    const limbs = patient.model.getObjectByName('patientLimbs')
    const sideBefore = limbs.material.side
    limbs.material.side = T.DoubleSide
    const ray = new T.Raycaster()
    ray.ray.direction.set(0, -1, 0)
    const handGaps = []
    let minHeight = Infinity, clearance = Infinity, drift = 0
    const turn = [], first = probe('operating', 0).patient
    // The furnishing pass measured the standing rig before it was seated.
    for (const skin of [trousers, limbs]) {
      skin.skeleton.update()
      skin.computeBoundingBox()
      skin.computeBoundingSphere()
    }
    const legs = ['hipL', 'hipR', 'ankleL', 'ankleR']
    const separation = (a, b) => Math.hypot(...a.map((v, k) => v - b[k]))
    for (let i = 0; i <= 92; i++) {
      const all = probe('operating', i / 5), woman = all.patient
      for (const key of legs) drift = Math.max(drift, separation(first[key], woman[key]))
      minHeight = Math.min(minHeight, woman.head[1] - woman.hips[1])
      turn.push(patient.bones.head.rotation.y)
      for (const side of ['L', 'R']) {
        const wrist = 'hand' + side, [px, , pz] = woman['grip' + side]
        for (const who of ['nurse', 'surgeon']) for (const other of ['handL', 'handR'])
          clearance = Math.min(clearance, separation(woman[wrist], all[who][other]))
        // Cast through the palm and compare the underside to the top of the trousers.
        ray.ray.origin.set(px, 2, pz)
        const top = ray.intersectObject(trousers, false)[0]?.point.y
        const bottom = ray.intersectObject(limbs, false).filter(hit => hit.point.y > .48).at(-1)?.point.y
        if (!top || !bottom) throw Error('Lost hand or thigh at ' + i + ' ' + [side, px, pz, top, bottom].join(' '))
        handGaps.push(bottom - top)
      }
    }
    limbs.material.side = sideBefore
    // Use posed vertices, including each shoe. Bone bounds also contain the standing rest pose.
    const box = new T.Box3().setFromObject(patient.model, true)
    const staff = ['surgeon', 'nurse'].map(who => new T.Box3().setFromObject(people[who].model, true))
    const staffGap = bed.min.x - Math.max(...staff.map(b => b.max.x))
    return { doc, staffGap, blocked: blocked.length, firstWall: blocked[0], occupied: !open(2.2, 2.4) && !open(1.35, 2.7),
      separation: box.min.x - bed.max.x, drift, minHeight, clearance, floor: box.min.y,
      hand: [Math.min(...handGaps), Math.max(...handGaps)],
      samples: handGaps.length, hipHeight: first.hips[1] - seat, turn: Math.max(...turn) - Math.min(...turn) }
  })
  console.log(JSON.stringify(result))
  for (const { id } of lines) assert.ok(result.doc.includes(id), id)
  for (const id of ['room-optable', 'room-patient', 'room-surgeon', 'room-trayforceps']) assert.ok(!result.doc.includes(id))
  assert.equal(result.blocked, 0)
  assert.ok(result.occupied && result.clearance > .8 && result.separation > .04 && result.staffGap > .02)
  assert.ok(result.minHeight > .47 && result.drift < .0002 && result.turn > .12)
  assert.ok(result.hipHeight > .07 && result.hipHeight < .12 && Math.abs(result.floor) < .005)
  assert.ok(result.hand[0] > -.006 && result.hand[1] < .009)
  assert.deepEqual(errors, [])
} finally {
  await close()
}
