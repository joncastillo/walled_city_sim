// Runs after the seated wrapper on the same packing stage. Check two
// complete turns through the pause, including both ends of the loop.
export async function checkTwist(mode) {
  const { T, seek, draw, group, tier } = window.stage
  let time = 0, head
  function check(value, message) {
    if (!value) throw Error(tier + ' at ' + time.toFixed(3) + ' s ' + message)
  }
  group.traverse(m => { if (m.userData.face === 'wrapping-woman') head = m })
  check(head && tier === mode, 'wrong actor or tier')
  const body = head.parent
  const find = name => {
    const part = body.getObjectByName(name)
    check(part, 'missing ' + name)
    return part
  }
  const v = () => new T.Vector3()
  const locate = (obj, point = v()) => body.worldToLocal(obj.localToWorld(point))
  // The adult face streams in after twenty draws and a second near the bench.
  draw('front')
  for (let i = 0; i <= 40; i++) seek(i / 30)
  const deadline = Date.now() + 25000
  while (head.material.map.name !== 'face-wrapping-woman') {
    check(Date.now() < deadline, 'portrait did not arrive')
    await new Promise(resolve => setTimeout(resolve, 30))
    seek(time += .07)
  }
  draw('wrapper')
  check(head.material.map === find('clerkEyes').material.map, 'wrong eyes')
  find('short perm')
  find('upperLashes')
  find('clerkNeckline')
  const shoe = find('shoePanels')
  check(shoe.geometry.index.count > 600, 'part of a shoe is missing')
  const inside = find('clerkLimbs').geometry.attributes.position
  const outside = shoe.geometry.attributes.position
  const low = new Set()
  const key = (a, i) => [a.getX(i), a.getY(i), a.getZ(i)].join(',')
  for (let i = 0; i < inside.count; i++) if (inside.getY(i) < .075) low.add(key(inside, i))
  const joined = [...new Set(shoe.geometry.index.array)].filter(i => low.has(key(outside, i)))
  check(joined.length > 80, 'split leather shoe ' + joined.length)
  const paper = find('paper twist'), tool = find('twisting hook')
  const path = tool.geometry.parameters.path
  const left = find('handL'), right = find('handR')
  check(tool.parent === left && paper.parent === right, 'props must move with the palms')
  const studs = [find('studL'), find('studR')]
  function hold() {
    const mesh = find('clerkLimbs')
    mesh.skeleton.update()
    const handle = new T.Line3(path.points[0], path.points[2])
    const stats = { thumb: Infinity, index: Infinity, little: Infinity, grip: Infinity, sweet: Infinity }
    const point = v(), near = v()
    for (const i of new Set(mesh.geometry.index.array)) {
      const slot = mesh.skeleton.bones[mesh.geometry.attributes.skinIndex.getX(i)].name
      if (!/^(thumb|grip|ends|tips)/.test(slot)) continue
      mesh.localToWorld(mesh.getVertexPosition(i, point))
      if (slot.endsWith('R')) {
        stats.sweet = Math.min(stats.sweet, paper.worldToLocal(point).length())
        continue
      }
      tool.worldToLocal(point)
      const dist = point.distanceTo(handle.closestPointToPoint(point, true, near))
      const key = slot.startsWith('thumb') ? 'thumb' : slot.endsWith('1L') ? 'index' : slot.endsWith('4L') ? 'little' : 'grip'
      stats[key] = Math.min(stats[key], dist)
    }
    const sweet = stats.sweet
    check(sweet > .011 && sweet < .016, 'sweet not between the fingers ' + sweet)
    for (const key of ['thumb', 'index', 'little', 'grip']) {
      check(stats[key] > .0035 && stats[key] < .0068, key + ' misses the handle ' + stats[key])
    }
  }
  let peak = 0, reach = 0, gap = 0, earlobe = 0, lo = Infinity, closest = Infinity
  let prev, turns = 0
  const hands = ['L', 'R'].map(s => ['thumb2', 'ends1', 'ends2', 'ends3', 'ends4'].map(n =>
    ({ bone: find(n + s), length: n === 'thumb2' ? .9 : .85 })))
  const cadence = 60
  for (let frame = 0; frame <= cadence * 7.2; frame++) {
    time = frame / cadence
    seek(time)
    body.updateWorldMatrix(true, true)
    head.skeleton.update()
    if (frame % 54 === 0) hold()
    for (const [side, stud] of studs.entries()) {
      const skin = locate(head, head.getVertexPosition(side ? 2854 : 1932, v()))
      earlobe = Math.max(earlobe, skin.distanceTo(locate(stud)))
    }
    const contact = locate(tool, path.getPoint(1))
    const tip = paper.worldToLocal(body.localToWorld(contact))
    const t = time % 3.6
    const error = Math.hypot(tip.x - .021, Math.hypot(tip.y, tip.z) - .009)
    if (t < 1.86) {
      gap = Math.max(gap, error)
      lo = Math.min(lo, Math.hypot(tip.y, tip.z))
      turns++
    } else reach = Math.max(reach, error)
    const positions = [left, right].map(w => locate(w))
    if (prev) for (let i = 0; i < 2; i++) peak = Math.max(peak, positions[i].distanceTo(prev[i]) * cadence)
    prev = positions
    const tips = hands.map(hand => hand.map(({ bone, length }) => locate(bone, bone.position.clone().multiplyScalar(length))))
    for (const a of tips[0]) for (const b of tips[1]) closest = Math.min(closest, a.distanceTo(b))
  }
  check(peak < .45, 'wrist jump ' + peak)
  check(turns > 220 && gap < .0025 && lo > .006, 'hook misplaced ' + gap)
  check(reach > .05, 'missing pause to inspect the paper')
  check(earlobe < .0034, 'earrings do not meet the ears')
  check(closest > .015, 'fingertips touch through the paper')
  return { tier, turns, wristSpeed: +peak.toFixed(3), errorMM: +(gap * 1000).toFixed(2),
    withdrawMM: +(reach * 1000).toFixed(1), studMM: +(earlobe * 1000).toFixed(1) }
}
