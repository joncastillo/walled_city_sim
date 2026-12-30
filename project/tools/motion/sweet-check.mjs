// From project/ run node tools/motion/sweet-check.mjs [high mid low].
import { stage } from './open.mjs'

async function checkChild(mode) {
  const { T, tier, person, seek, shot } = window.stage
  let time = 0
  function check(ok, message) {
    if (!ok) throw Error(`${tier} at ${time.toFixed(3)} s, ${message}`)
  }
  function find(name) {
    const mesh = person.getObjectByName(name)
    check(mesh, 'missing ' + name)
    return mesh
  }
  const head = find('meiHead'), eyes = find('meiEyes'), mouth = find('meiMouth')
  const bottom = find('meiBottom'), limbs = find('meiLimbs'), hair = find('sweptHair')
  const jar = find('sweet jar'), sweet = find('sweet'), paper = find('sweet paper')
  const { blink, aa } = head.morphTargetDictionary
  check(tier === mode && head.userData.face === 'tobacco-child', 'wrong tier or face')
  check(head.material.map.image.width === (tier === 'high' ? 3072 : 1024), 'wrong atlas size')
  check(eyes.material.map === head.material.map, 'mismatched eyes')
  check([head, eyes, mouth].reduce((n, o) => n + o.geometry.attributes.position.count, 0) === 7010, 'wrong rig')
  check(!person.getObjectByName('meiFringe') && hair.parent.parent === find('head'), 'wrong hair')
  const pin = new T.Vector3(), tip = new T.Vector3()
  const world = part => part.getWorldPosition(new T.Vector3())
  const point = (mesh, i) => mesh.localToWorld(mesh.getVertexPosition(i, pin))
  // Measure the back of the shorts separately. The low point of a folded
  // thigh can touch the glass while the back still floats above it.
  const seat = [], soles = [[], []], legs = []
  for (const mesh of [bottom, limbs]) {
    const p = mesh.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) < .09) soles[+(p.getX(i) > 0)].push([mesh, i])
      if (mesh !== bottom) continue
      legs.push([mesh, i])
      if (p.getY(i) > .59 && p.getZ(i) > .055) seat.push([mesh, i])
    }
  }
  function gap(indices) {
    let nearest = Infinity
    for (const [mesh, i] of indices) {
      const p = point(mesh, i)
      nearest = Math.min(nearest, p.y - (p.x < -.57 ? .8377 : .845))
    }
    return nearest
  }
  const { firstBlink } = (await import('/components/characters/people/children.ts')).childProfile('tobacco-child')
  shot(firstBlink, 'face')
  check(head.morphTargetInfluences[blink] === 1, 'incomplete blink')
  shot(firstBlink + .3, 'face')
  check(head.morphTargetInfluences[blink] === 0, 'failed to reopen')
  const seen = new Set(), ranges = {}, last = new Map()
  function measure(name, value) {
    check(Number.isFinite(value), name)
    const pair = ranges[name] ??= [Infinity, -Infinity]
    pair[0] = Math.min(pair[0], value)
    pair[1] = Math.max(pair[1], value)
  }
  // Check the moving surface. The centre of a jaw morph is behind the
  // lips. Measuring the sweet alone misses a thumb going through the chin.
  const skull = find('head'), local = new T.Matrix4()
  const face = [], fingers = []
  for (const part of [head, limbs]) {
    const p = part.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      if (part === limbs) {
        if (p.getX(i) > .38) fingers.push(i)
      } else if (Math.abs(p.getX(i)) < .065 && p.getY(i) > 1.12 && p.getY(i) < 1.226 && p.getZ(i) < -.027) face.push(i)
    }
  }
  function bite() {
    local.copy(skull.matrixWorld).invert()
    const points = face.map(i => point(head, i).applyMatrix4(local).clone())
    for (const i of fingers) {
      const p = point(limbs, i).applyMatrix4(local)
      if (p.z < -.15 || p.y < -.012 || p.y > .098) continue
      for (const q of points) {
        if ((p.x - q.x) ** 2 + (p.y - q.y) ** 2 < .00004) measure('chin', (q.z - p.z) * 1000)
      }
    }
    if (sweet.visible) {
      const p = world(sweet).applyMatrix4(local)
      measure('bite', p.distanceTo(tip.set(.001, .024, -.087)) * 1000)
    }
  }
  const fps = 30
  for (let frame = 0; frame <= 41 * fps; frame++) {
    time = frame / fps
    seek(time)
    if (time > 20.2 && time < 21.3) bite()
    for (const part of [find('handL'), find('handR'), sweet]) {
      if (!part.visible) { last.delete(part); continue }
      const now = world(part), before = last.get(part)
      if (before) measure(part.name + 'Speed', now.distanceTo(before) * fps)
      last.set(part, now)
    }
    const arm = new T.Line3(world(find('elbowR')), world(find('handR')))
    const knee = world(find('kneeR'))
    measure('clearance', arm.closestPointToPoint(knee, true, pin).distanceTo(knee) * 1000)
    if (frame % 3 === 0) {
      measure('back', gap(seat) * 1000)
      measure('legs', gap(legs) * 1000)
      measure('leftShoe', gap(soles[0]) * 1000)
      measure('rightShoe', gap(soles[1]) * 1000)
      measure('jar', (world(jar).y - .8377) * 1000)
    }
    if (time > 1 && time < 4 && paper.visible && !sweet.visible) seen.add('paper')
    if (sweet.visible) {
      if (time > 10.15 && time < 10.4) {
        const p = jar.worldToLocal(world(sweet))
        measure('take', Math.hypot(p.x, p.z) * 1000)
        if (p.y < .15 && p.y > .04) seen.add('take')
      }
      if (time > 17.9 && time < 19.5) {
        const thumb = world(find('thumb2R')), index = world(find('ends1R'))
        measure('grip', tip.copy(thumb).lerp(index, .5).distanceTo(world(sweet)) * 1000)
        seen.add('show')
      }
      if (time > 20.5 && head.morphTargetInfluences[aa] >= .5) seen.add('eat')
    }
    if (!sweet.visible && time > 22 && time < 25 && head.morphTargetInfluences[aa] > .12) seen.add('chew')
    if (time > 31 && time < 32.5 && head.morphTargetInfluences[aa] > .95) seen.add('yawn')
    if (time > 39 && head.morphTargetInfluences[aa] < .01) seen.add('settle')
  }
  // The seat and both shoes must stay supported throughout a toe tap.
  for (const contact of ['back', 'legs', 'leftShoe', 'rightShoe', 'jar']) {
    const [min, max] = ranges[contact]
    check(min > -.5 && max < 1.5, contact + ' clearance ' + [min, max] + ' mm')
  }
  check(ranges.chin[0] > 0 && ranges.bite[0] < 8, 'missed the mouth or passed through the chin')
  check(seen.size === 7, 'incomplete cycle ' + [...seen])
  check(ranges.clearance[0] > 55, 'forearm inside bent knee')
  check(ranges.take[1] < 20 && ranges.grip[1] < 12, 'missed jar or grip')
  for (const name of ['handLSpeed', 'handRSpeed', 'sweetSpeed']) check(ranges[name][1] < .85, name + ' jump')
  const summary = Object.fromEntries(Object.entries(ranges).map(([k, a]) => [k, a.map(v => +v.toFixed(3))]))
  return { tier, seen: [...seen], ...summary }
}

const modes = process.argv.slice(2)
for (const mode of modes.length ? modes : ['high', 'mid', 'low']) {
  const query = '?who=child&textures=' + mode + (mode === 'low' ? '&safe=1' : '')
  const { page, errors, close } = await stage(query, 'keepers-stage.html')
  try {
    console.log(await page.evaluate(checkChild, mode))
    if (errors.length) throw Error(errors.join('\n'))
  } finally {
    await close()
  }
}
