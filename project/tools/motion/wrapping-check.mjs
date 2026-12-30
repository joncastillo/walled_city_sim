// Run from project with node tools/motion/wrapping-check.mjs [high low ...].
import { stage } from './open.mjs'
import { checkTwist } from './twisting-check.mjs'

function checkShop(mode) {
  const { T, group, seek, draw, tier } = window.stage
  let time = 0, head
  function check(ok, label) {
    if (!ok) throw Error(`${tier} at ${time.toFixed(3)} s: ${label}`)
  }
  group.traverse(m => { if (m.userData.face === 'wrapping-girl') head = m })
  check(head && tier === mode, 'wrong actor or tier')
  const frame = head.parent.parent
  function find(name) {
    const part = frame.getObjectByName(name)
    check(part, 'missing ' + name)
    return part
  }
  const atlas = head.material.map
  check(atlas.image.width === (mode === 'high' ? 3072 : 1024), 'portrait resolution')
  const eye = find('meiEyes'), mouth = find('meiMouth')
  check(atlas === eye.material.map, 'mixed eyes and face')
  check([head, eye, mouth].reduce((n, m) => n + m.geometry.attributes.position.count, 0) === 7010, 'wrong rig')
  const paper = find('candy paper'), piece = find('sweet'), rest = find('wrapped sweets')
  const hair = find('ponytail7'), sleeve = find('stripedSleeveL')
  find('sweptHair')
  find('boundNeck')
  const tie = find('ponytail0'), end = find('ponytail9'), band = find('wristBand')
  const high = new T.Vector3(), low = new T.Vector3()
  let fall = Infinity, clearance = Infinity
  const mat = new T.Matrix4(), point = new T.Vector3(), first = new T.Vector3()
  const local = (m, p) => frame.worldToLocal(m.localToWorld(p))
  const tip = (m, length) => local(m, m.position.clone().multiplyScalar(length))
  const sides = ['L', 'R'].map(side => ({
    thumb: find('thumb2' + side), finger: find('ends1' + side), wrist: find('hand' + side), last: null,
  }))
  const limbs = find('meiLimbs'), bottom = find('meiBottom')
  // Both sides of a UV seam should meet after posing. Count incident
  // triangles at each wrist after welding the coincident points.
  function wrists() {
    const { position, uv } = limbs.geometry.attributes, index = limbs.geometry.index.array
    const points = new Set(), edges = new Map()
    const ids = Array.from({ length: position.count }, (_, i) =>
      limbs.getVertexPosition(i, point).toArray().map(x => Math.round(x * 1e6)).join(','))
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i)
      if (position.getY(i) <= .6 || uv.getY(i) < .27 || Math.min(1 - u, u) >= .05) continue
      points.add(ids[i])
    }
    for (let i = 0; i < index.length; i += 3) for (let j = 0; j < 3; j++) {
      const a = ids[index[i + j]], b = ids[index[i + (j + 1) % 3]]
      if (a === b || !points.has(a) || !points.has(b)) continue
      const key = a < b ? a + '/' + b : b + '/' + a
      edges.set(key, (edges.get(key) ?? 0) + 1)
    }
    check(edges.size > 140 && [...edges.values()].every(count => count === 2), 'open wrist seam')
  }
  function support(mesh, seat) {
    const position = mesh.geometry.attributes.position
    const floor = [Infinity, Infinity]
    for (let i = 0; i < position.count; i++) {
      if (seat ? position.getY(i) < .42 : position.getY(i) > .1) continue
      local(mesh, mesh.getVertexPosition(i, point))
      if (seat && (Math.abs(point.x + .06) > .126 || Math.abs(point.z - .04) > .126)) continue
      const side = position.getX(i) > 0 ? 1 : 0
      floor[side] = Math.min(floor[side], point.y)
    }
    for (const y of floor) check(Math.abs(y - (seat ? .4012 : 0)) < .002, (seat ? 'seat ' : 'shoe ') + y)
  }
  // Intersect the sleeve-free forearm with the bracelet's plane. A round
  // bracelet can pass a centre-to-centre check and still cut through skin.
  const around = new Map()
  const { index, attributes } = limbs.geometry
  for (let i = 0; i < attributes.position.count; i++) {
    if (attributes.position.getX(i) > .30 && attributes.uv.getY(i) > .27) around.set(i, new T.Vector3())
  }
  function bracelet() {
    for (const [i, v] of around) band.worldToLocal(limbs.localToWorld(limbs.getVertexPosition(i, v)))
    let reach = 0
    for (let i = 0; i < index.count; i += 3) for (let j = 0; j < 3; j++) {
      const a = around.get(index.getX(i + j)), b = around.get(index.getX(i + (j + 1) % 3))
      if (!a || !b || a.z * b.z > 0 || a.z === b.z) continue
      reach = Math.max(reach, point.lerpVectors(a, b, a.z / (a.z - b.z)).length())
    }
    const { radius, tube } = band.geometry.parameters
    clearance = Math.min(clearance, radius - tube - reach)
    check(reach > .019 && radius - tube >= reach, 'bracelet intersects wrist ' + clearance)
  }
  let moving = false, previous, angle = 0, drift = 0, oldSleeve, oldHair
  let landed = 0, pinches = 0, peak = 0
  const cadence = 30
  // Three sweets, the pause to glance towards the lane and the return
  // to the start of the cycle. All distances are in the bench frame.
  for (let i = 0; i <= 18 * cadence; i++) {
    time = i / cadence
    seek(time)
    const drop = tie.getWorldPosition(high).y - end.getWorldPosition(low).y
    fall = Math.min(fall, drop)
    check(drop > .076, 'tail curled back towards head ' + drop)
    if (i === cadence * 5) {
      const sheets = find('paper stack')
      sheets.computeBoundingBox()
      const middle = (paper.geometry.attributes.position.count - 1) / 2
      const top = local(sheets, point.copy(sheets.boundingBox.max)).y
      const bottom = local(paper, paper.getVertexPosition(middle, point)).y
      check(Math.abs(top - bottom) < .0015, 'sheet floating at pickup ' + (bottom - top))
    }
    if (i % 60 === 0) {
      draw('wrapper')
      wrists()
      bracelet()
      support(limbs, false)
      support(bottom, true)
    }
    check(paper.visible === piece.visible, 'lost the sweet')
    const [fold, left, right] = paper.morphTargetInfluences
    check([fold, left, right].every(t => t >= 0 && t <= 1), 'bad paper fold')
    check(!(left > 0 && right < .5), 'both ends twisted too early')
    for (const [k, side] of sides.entries()) {
      const wrist = local(side.wrist, new T.Vector3())
      if (side.last) peak = Math.max(peak, wrist.distanceTo(side.last) * cadence)
      side.last = wrist
      const thumb = tip(side.thumb, .9), finger = tip(side.finger, .85)
      const gap = thumb.distanceTo(finger), grip = thumb.lerp(finger, .5)
      if (fold > .99 && left < .99) {
        check(gap > .009 && gap < .014, 'open pinch')
        const neck = local(paper, point.set(0, 0, k ? .021 : -.021))
        check(grip.distanceTo(neck) < .007, 'fingers miss the fold')
        pinches++
      }
    }
    if (previous && moving && !paper.visible) {
      rest.getMatrixAt(0, mat)
      first.setFromMatrixPosition(mat)
      check(first.distanceTo(previous) < .002 && Math.abs(first.y - .634) < .001, 'jump on landing')
      landed++
    }
    moving = paper.visible
    previous = paper.position.clone()
    const [x, z] = sleeve.morphTargetInfluences
    oldSleeve ??= [x, z]
    oldHair ??= hair.position.clone()
    drift = Math.max(drift, oldHair.distanceTo(hair.position))
    angle = Math.max(angle, Math.hypot(x - oldSleeve[0], z - oldSleeve[1]))
  }
  check(peak < .8, 'wrist speed ' + peak)
  check(landed === 3 && pinches > 100, 'incomplete loop')
  check(angle > .15 && drift > .01, 'sleeve or ponytail did not follow the pose')
  return { tier, fall: +fall.toFixed(4), clearance: +clearance.toFixed(4), landed, pinches, wristSpeed: +peak.toFixed(3), hairTravel: +drift.toFixed(3) }
}

const tiers = process.argv.slice(2)
for (const mode of tiers.length ? tiers : ['high', 'low']) {
  const query = '?textures=' + mode + (mode === 'low' ? '&safe=1' : '')
  const { page, errors, close } = await stage(query, 'packing-stage.html')
  try {
    console.log(await page.evaluate(checkShop, mode))
    console.log(await page.evaluate(checkTwist, mode))
    if (errors.length) throw Error(errors.join('\n'))
  } finally {
    await close()
  }
}
