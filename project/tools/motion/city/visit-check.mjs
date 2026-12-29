// From project/ run node tools/motion/city/visit-check.mjs.
// Real rigs, Keung's actual exchange, silent captions and both collision maps.
import assert from 'node:assert/strict'
import { stage } from '../open.mjs'

async function exercise(rate) {
  const { T, travel, mei } = window.stage
  const main = document.createElement('main')
  for (const id of ['tongue', 'subtitles']) {
    const select = document.createElement('select')
    select.id = id
    select.add(new Option('off', 'off'))
    select.add(new Option('en', 'en'))
    main.append(select)
  }
  document.body.append(main)
  const { visit } = await import('/world/kowloon/ground/kwong-ming/keung/visit.ts')
  const { keung } = await import('/world/kowloon/ground/kwong-ming/keung/index.ts')
  const { inAlley } = await import('/world/kowloon/ground/kwong-ming/plan.ts')
  const { outsideAt } = await import('/world/kowloon/ground/south/walk/plan.ts')
  const { choice } = await import('/game/dialogue/language.ts')
  choice.value = 'off'
  const scene = new T.Scene()
  const trip = visit(), girl = mei({ schoolbag: false }), { model, person } = girl
  const shop = keung(scene, new T.Texture(), () => girl, { burning() {} })
  const open = (x, z) => (inAlley(x, z, .21) || outsideAt(x, z, .21)) && shop.clear(x, z)
  const { start } = trip
  // Use the scaled rigs. A nominal adult eye height can hide the whole
  // lower half of Mei's head behind the second line of a caption.
  const chins = [person.bones.chin, scene.getObjectByName('chin')]
  scene.add(model)
  const direction = new T.Vector3(), move = travel(model), pos = model.position
  model.rotation.y = start.yaw
  pos.set(start.x, .006, start.z)
  const previous = [null, null], pivot = new T.Vector3()
  const rot = new T.Quaternion(), v = new T.Vector3(), contact = new T.Vector3()
  const ankles = [person.bones.ankleL, person.bones.ankleR]
  const cameras = [390 / 844, 16 / 9].map(aspect => new T.PerspectiveCamera(68, aspect, .035, 70))
  const eye = new T.Vector3()
  let outside = 0, frames = 0, lowest = 1, highest = -1
  const lines = [], states = [trip.state]
  let walk = 0, speed = 0, maxSlide = 0, error = 0, blocked = 0, nearest = Infinity, seconds = 0, chatter = ''
  let clear = true, pause = 0, pending = 0
  girl.animate(0, 0, 0)
  // apps/main.ts hands a maximum of 50 ms to the whole scene per frame.
  const dt = Math.min(1 / rate, .05)
  for (let i = 0; i * dt < 190 && trip.active(); i++) {
    seconds = i * dt
    shop.update(dt)
    const counter = shop.conversation()
    if (counter.speaking && counter.speaking !== chatter) lines.push(counter.speaking)
    chatter = counter.speaking
    const lead = trip.guide(person, dt, counter)
    if (trip.state !== states.at(-1)) states.push(trip.state)
    if (trip.state === 'counter') {
      pause += dt
      if (!counter.complete) pending += dt
    }
    const x = pos.x, z = pos.z
    nearest = Math.min(nearest, Math.hypot(x - counter.x, z - counter.z))
    direction.set(lead?.x || 0, 0, lead?.z || 0)
    const step = move(direction, dt, false, false)
    // Force a blocked path for two seconds without advancing the traveller.
    if (seconds < 9 || seconds >= 11) {
      if (open(x + step.x, z)) pos.x += step.x
      else blocked++
      if (open(pos.x, z + step.z)) pos.z += step.z
      else blocked++
    }
    const gone = Math.hypot(pos.x - x, pos.z - z)
    if (trip.state === 'counter' && gone > .001) clear = false
    walk += gone
    speed = Math.max(speed, gone / dt)
    girl.animate(seconds, dt, gone / dt)
    trip.act(person)
    model.updateMatrixWorld(true)
    if (trip.state === 'counter' && pause > 1.25 && !counter.complete) {
      for (const camera of cameras) {
        trip.frame(camera, pos, counter)
        camera.updateMatrixWorld(true)
        // The door remains open from the lens to both faces.
        const origin = camera.position
        for (const chin of chins) {
          const { x, y, z } = chin.getWorldPosition(eye)
          lowest = Math.min(lowest, eye.set(x, y - .035, z).project(camera).y)
          highest = Math.max(highest, eye.set(x, y + .203, z).project(camera).y)
          const point = eye.set(x, y, z).project(camera)
          if (Math.abs(point.x) > .88 || Math.abs(point.y) > .8 || Math.abs(point.z) > 1) outside++
          for (let j = 0; j < 10; j++) {
            const u = T.MathUtils.lerp(origin.x, x, j / 10)
            const v = T.MathUtils.lerp(origin.z, z, j / 10)
            if (u <= 1.5 && !inAlley(u, v, .022)) outside++
          }
        }
        frames++
      }
    }
    girl.gait.feet.forEach((foot, k) => {
      if (foot.swing) {
        previous[k] = null
        return
      }
      const d = foot.pitch < 0 ? .099 : -.025
      contact.set(0, -.0505, -d).applyQuaternion(ankles[k].getWorldQuaternion(rot)).add(ankles[k].getWorldPosition(v))
      pivot.set(-Math.sin(foot.yaw) * d, 0, -Math.cos(foot.yaw) * d).add(foot.plant)
      error = Math.max(error, contact.distanceTo(pivot))
      if (previous[k]) maxSlide = Math.max(maxSlide, foot.plant.distanceTo(previous[k]))
      previous[k] = foot.plant.clone()
    })
  }
  const manual = visit()
  manual.cancel()
  const stopped = manual.guide(person, dt, shop.conversation()) === undefined && !manual.active()
  main.remove()
  return { rate, walk, seconds, end: Math.hypot(pos.x - start.x, pos.z - start.z), nearest, clear, maxSlide, error,
    states, lines, pause, pending, stopped, speed, blocked, frames, outside, lowest, highest }
}

const { page, close, errors } = await stage('', 'mei-stage.html')
try {
  for (const fps of process.argv.length > 2 ? process.argv.slice(2).map(Number) : [15, 30, 60]) {
    const row = await page.evaluate(exercise, fps)
    console.log(JSON.stringify({ ...row, elapsed: row.seconds / Math.min(1, fps * .05) }))
    assert.deepEqual(row.states, ['outward', 'counter', 'turn', 'home', 'done'])
    assert.deepEqual(row.lines, ['keeper', 'mei', 'keeper', 'mei', 'keeper', 'mei', 'keeper'])
    assert.ok(row.pause > row.pending && row.pending > 5 && row.pause < 39 && row.clear && row.stopped)
    assert.ok(row.walk > 65 && row.walk < 72 && row.end < .016 && row.nearest > .42 && !row.blocked)
    assert.ok(row.error < .0015 && row.maxSlide < .0001 && row.speed < 1.1)
    assert.ok(row.frames > 200 && !row.outside && row.lowest > -.21 && row.highest < .82)
  }
  assert.deepEqual(errors, [])
} finally {
  await close()
}
