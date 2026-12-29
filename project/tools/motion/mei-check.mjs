// From project/ run node tools/motion/mei-check.mjs. Exercise the game
// controls and solve on the loaded character, including her scaled limbs.
import assert from 'node:assert/strict'
import { hairLight } from '../faces/hair-light.mjs'
import { stage } from './open.mjs'

function measure(rate) {
  const { girl, T, travel } = window.stage
  const { model, person: { bones }, gait: { feet } } = girl
  const ankles = [bones.ankleL, bones.ankleR]
  const direction = new T.Vector3(), pivot = new T.Vector3(), contact = new T.Vector3()
  const rotation = new T.Quaternion(), position = new T.Vector3()
  const rows = [], dt = 1 / rate
  for (const action of ['walk', 'run', 'turn', 'reverse', 'brake', 'climb', 'descend', 'tap', 'blocked', 'glance']) {
    const move = travel(model)
    model.position.set(rows.length * 5, 0, 0)
    model.rotation.y = 0
    girl.animate(0, dt, 0)
    const previous = [null, null], strikes = []
    const grade = action === 'climb' ? .65 : action === 'descend' ? -.65 : 0
    let drop = 0, rise = 0, error = 0, slide = 0, height = 1, stopped = false
    for (let i = 0; i < 4 * rate; i++) {
      const t = i * dt
      const active = t < 3.1 && (action !== 'tap' || Math.floor(t * 6) % 2 === 0)
      const run = ['run', 'reverse', 'blocked', 'glance'].includes(action) || (action === 'brake' && t < 1.4)
      const yaw = action === 'turn' ? Math.max(0, t - .5) * 2.5 : action === 'reverse' ? Math.floor(t / .8) * Math.PI
        : action === 'glance' ? Math.PI / 4 : 0
      direction.set(-Math.sin(yaw), 0, -Math.cos(yaw)).multiplyScalar(+active)
      const delta = move(direction, dt, run, !!grade)
      if (t > 1.3 && t < 2.2 && (action === 'blocked' || action === 'glance')) delta.z = 0
      model.position.add(delta)
      model.position.y += grade * delta.length()
      const y = bones.hips.position.y
      girl.animate(t, dt, delta.length() / dt)
      model.updateMatrixWorld(true)
      height = Math.min(height, bones.hips.position.y)
      if (t > .06) {
        rise = Math.max(rise, (bones.hips.position.y - y) * rate)
        drop = Math.max(drop, (y - bones.hips.position.y) * rate)
      }
      feet.forEach((foot, k) => {
        if (foot.swing) {
          previous[k] = null
          return
        }
        // Measure the shoe pivot on the actual posed bones. The raised
        // heel may move, but the toes have to stay on the same spot.
        const d = foot.pitch < 0 ? .099 : -.025
        const ankle = ankles[k]
        contact.set(0, -.0505, -d).applyQuaternion(ankle.getWorldQuaternion(rotation))
        contact.add(ankle.getWorldPosition(position))
        pivot.set(-Math.sin(foot.yaw) * d, 0, -Math.cos(foot.yaw) * d).add(foot.plant)
        error = Math.max(error, contact.distanceTo(pivot))
        if (previous[k]) slide = Math.max(slide, foot.plant.distanceTo(previous[k]))
        else if (t > 1 && t < 3.1) strikes.push(t)
        previous[k] = foot.plant.clone()
      })
      if (t > 3.9) stopped = feet.every(f => !f.swing) && !delta.lengthSq()
    }
    const cadence = strikes.length >= 2 ? (strikes.length - 1) * 60 / (strikes.at(-1) - strikes[0]) : 0
    rows.push({ rate, action, height, rise, drop, error, slide, stopped, cadence })
  }
  return rows
}

// Drive the same animator as the street. Measure mesh and bone positions
// in bind space so a turn of the whole body cannot pass for moving fabric.
function gust() {
  const { girl, mei } = window.stage
  const { model } = girl
  // The idle pose shifts and turns even in still air. Compare the two
  // simulations at the same point in that breathing and balance cycle.
  const calm = mei({ schoolbag: false })
  const quiet = calm.model.getObjectByName('ponytail').skeleton.bones
  const item = name => model.getObjectByName(name)
  const face = item('meiHead'), eyes = item('meiEyes'), tail = item('ponytail')
  const chain = tail.skeleton.bones, n = chain.length / 2
  const pinned = chain[0].position.clone()
  const arrays = ['meiTop', 'meiBottom'].map(name => item(name).geometry.attributes.position.array)
  const start = arrays.map(array => array.slice())
  const change = i => {
    let delta = 0
    const p = arrays[i]
    for (let j = 0; j < p.length; j++) delta = Math.max(delta, Math.abs(start[i][j] - p[j]))
    return delta
  }
  const tip = chain[n - 1].position, outer = chain[2 * n - 1].position
  const rest = quiet[n - 1].position
  let movement = 0, separation = 0, shirt = 0, denim = 0, slip = 0
  for (let frame = 0; frame <= 450; frame++) {
    const gusting = frame >= 100 && frame < 240
    girl.animate(frame / 60, 1 / 60, 0, gusting ? [12, 0, 6] : [0, 0, 0])
    model.updateMatrixWorld(true)
    calm.animate(frame / 60, 1 / 60, 0, [0, 0, 0])
    calm.model.updateMatrixWorld(true)
    if (frame < 100) continue
    movement = Math.max(movement, rest.distanceTo(tip))
    separation = Math.max(separation, tip.distanceTo(outer))
    slip = Math.max(slip, pinned.distanceTo(chain[0].position))
    if (gusting && frame % 10 === 0) {
      shirt = Math.max(shirt, change(0))
      denim = Math.max(denim, change(1))
    }
  }
  return {
    portrait: face.userData.face, sharesAtlas: face.material.map === eyes.material.map,
    swept: !!item('sweptHair') && !item('meiFringe'), movement, separation, slip, shirt, denim,
    recovery: Math.max(tip.distanceTo(rest), outer.distanceTo(quiet.at(-1).position)), clothRecovery: Math.max(change(0), change(1)),
  }
}

// Measure the skinned hair in the bouncing bag's own frame. A clear
// centreline alone can hide the tips of the outer locks inside the flap.
function satchelClearance() {
  const { mei, T } = window.stage
  const { model, animate } = mei({ schoolbag: true })
  const bag = model.getObjectByName('schoolbag'), tail = model.getObjectByName('ponytail')
  const hair = tail.geometry.attributes.position
  const local = new T.Matrix4(), at = new T.Vector3()
  let nearest = Infinity
  for (let frame = 0; frame < 270; frame++) {
    const speed = frame < 60 ? 0 : frame < 120 ? 1.35 : frame < 195 ? 3.37 : 0
    model.position.z -= speed / 60
    animate(frame / 60, 1 / 60, speed, frame >= 200 ? [9, 0, -7] : [0, 0, 0])
    if (frame % 5) continue
    model.updateMatrixWorld(true)
    local.copy(bag.matrixWorld).invert().multiply(tail.matrixWorld)
    for (let i = 0; i < hair.count; i++) {
      at.fromBufferAttribute(hair, i)
      tail.applyBoneTransform(i, at).applyMatrix4(local)
      if (Math.abs(at.x) < .085 && at.y > .23 && at.y < .32) nearest = Math.min(nearest, at.z)
    }
  }
  // The flap extends from 201 mm to roughly 227 mm at its centre.
  return nearest
}

const { page, close, errors } = await stage('', 'mei-stage.html')
try {
  const wind = await page.evaluate(gust)
  console.log('Character fit and wind response (m)', JSON.stringify(wind))
  assert.ok(wind.portrait === 'mei' && wind.sharesAtlas && wind.swept)
  assert.ok(wind.movement > .03 && wind.movement < .20 && wind.slip < .0005)
  assert.ok(wind.separation > .003 && wind.separation < .055)
  assert.ok(wind.shirt > .003 && wind.denim > .002)
  assert.ok(wind.recovery < .008 && wind.clothRecovery < .0005)
  const distance = await page.evaluate(satchelClearance)
  console.log('Ponytail over satchel (local z)', distance)
  assert.ok(distance > .225 && distance < .28)
  const rows = []
  for (const rate of [15, 30, 60, 120]) rows.push(...await page.evaluate(measure, rate))
  for (const row of rows) {
    const { action, height, rise, drop, error, slide, stopped, cadence } = row
    const label = JSON.stringify(row)
    assert.ok(stopped && height > .41 && rise < 1 && drop < 1.5, label)
    assert.ok(error < .0015 && slide < .0001, label)
    if (action === 'walk') assert.ok(cadence > 145 && cadence < 170, label)
    if (action === 'run') assert.ok(cadence > 190 && cadence < 222, label)
  }
  assert.deepEqual(errors, [])
  console.log(rows.length, 'movement checks passed. Maximum contact error (mm)',
    (Math.max(...rows.map(row => row.error)) * 1000).toFixed(2))
  const peaks = await page.evaluate(hairLight)
  assert.deepEqual(errors, [])
  console.log('Ultra hair highlights from', peaks.length, 'angles. Peak linear value', Math.max(...peaks).toFixed(3))
} finally {
  await close()
}
