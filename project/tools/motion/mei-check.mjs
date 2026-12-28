// From project/ run node tools/motion/mei-check.mjs. Exercise the game
// controls and solve on the loaded character, including her scaled limbs.
import assert from 'node:assert/strict'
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

const { page, close, errors } = await stage('', 'mei-stage.html')
try {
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
} finally {
  await close()
}
