// From project/ run node tools/motion/waiting-check.mjs [high|mid|low]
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

const tier = process.argv[2] || 'mid'
const { page, close, errors } = await stage('?textures=' + tier + '&release=1', 'clinic-stage.html')
try {
  assert.equal(await page.evaluate(() => window.stage.tier), tier)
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
    const loaded = head => head.material.map.name === 'face-' + head.userData.face && head.material.map.userData.tierSized
    const ready = () => heads.every(loaded)
    // Warm up the skins, as in the game. The portrait swaps in after at least a second nearby.
    probe('operating', 1.55)
    // Low starts the next nearby portrait on the first draw after decoding the last.
    for (let retry = 0; !ready() && retry < 200; retry++) {
      await new Promise(resolve => setTimeout(resolve, 50))
      probe('operating', 1.55 + (retry + 1) / 30)
    }
    if (!ready()) throw Error('Waiting for portraits ' + heads.filter(h => !loaded(h)).map(h => h.name))
    for (const name of ['patient', 'surgeon', 'nurse']) for (const part of ['Head', 'Eyes', 'Mouth']) {
      const { attributes } = people[name].model.getObjectByName(name + part).geometry
      for (const key of ['uv', 'normal']) {
        if (attributes[key].count !== attributes.position.count || !attributes[key].array.length)
          throw Error(name + part + ' lost ' + key + ' on portrait load')
      }
    }
    const seat = heights('operating', [[chair.position.x, chair.position.z]])[0][0]
    const bed = new T.Box3().setFromObject(optable, true)
    // The couch includes two loose slippers near its foot. Project each piece
    // separately. A single box would fill the air between them and the drape.
    // A gap on any unit axis is a lower bound on physical separation.
    const p = new T.Vector3()
    function footprint(root, sign) {
      let x = Infinity, z = Infinity, diagonal = Infinity
      root.traverse(o => {
        if (!o.isMesh) return
        for (let i = 0; i < o.geometry.attributes.position.count; i++) {
          o.getVertexPosition(i, p).applyMatrix4(o.matrixWorld).multiplyScalar(sign)
          x = Math.min(x, p.x)
          z = Math.min(z, p.z)
          diagonal = Math.min(diagonal, p.x + p.z)
        }
      })
      return [x, z, diagonal * Math.SQRT1_2]
    }
    const pieces = []
    optable.traverse(o => { if (o.isMesh) pieces.push(footprint(o, -1)) })
    if (!pieces.length) throw Error('Missing examination bed')
    function gap(root) {
      const edge = footprint(root, 1)
      return Math.min(...pieces.map(piece => Math.max(...piece.map((d, j) => d + edge[j]))))
    }
    const chairGap = gap(chair)
    let bedGap = Infinity, staffGap = Infinity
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
    // Sample all 22 seconds of the staff loop, including a full 18.4 second wait.
    for (let i = 0; i <= 110; i++) {
      const all = probe('operating', i / 5), woman = all.patient
      bedGap = Math.min(bedGap, gap(patient.model))
      for (const who of ['surgeon', 'nurse']) {
        const bounds = new T.Box3().setFromObject(people[who].model, true)
        staffGap = Math.min(staffGap, bed.min.x - bounds.max.x)
      }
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
    return { doc, staffGap, chairGap, blocked: blocked.length, firstWall: blocked[0], occupied: !open(2.2, 2.4) && !open(1.35, 2.7),
      separation: bedGap, drift, minHeight, clearance, floor: box.min.y,
      hand: [Math.min(...handGaps), Math.max(...handGaps)],
      samples: handGaps.length, hipHeight: first.hips[1] - seat, turn: Math.max(...turn) - Math.min(...turn) }
  })
  console.log(tier, JSON.stringify(result))
  for (const { id } of lines) assert.ok(result.doc.includes(id), id)
  for (const id of ['room-optable', 'room-patient', 'room-surgeon', 'room-trayforceps']) assert.ok(!result.doc.includes(id))
  assert.equal(result.blocked, 0)
  assert.ok(result.occupied && result.clearance > .8 && result.separation > .04 && result.chairGap > .04 && result.staffGap > .02)
  assert.ok(result.minHeight > .47 && result.drift < .0002 && result.turn > .12)
  assert.ok(result.hipHeight > .07 && result.hipHeight < .12 && Math.abs(result.floor) < .005)
  assert.ok(result.hand[0] > -.006 && result.hand[1] < .009)
  assert.deepEqual(errors, [])
} finally {
  await close()
}
