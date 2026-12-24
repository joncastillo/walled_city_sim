import * as T from 'three'
import { loadClinicCast, person, type Clothes, type Person, type PersonName } from '../../../../../../components/characters/people'
import { atEase, plant, turnIn } from './people-pose'
import { schoolBag } from './people-props'
import { shoulderStraps } from './people-straps'
import { shoes, shorts } from './people-tailor'
import { groundShade } from './canvas-lorry-skins'
import { rectUV, type Rect } from './lot-5-kit'
import { BUS } from './bus-stop-queue-paint'
import { SHELTER } from './bus-stop-queue-shelter'

// The queue: a workman at its head by the pole, a schoolgirl, a woman with her small son by the hand, and an old
// man who has given up standing and reads his paper on the bench. Who waited here is not recorded: all five, their
// clothes and what they carry are invented. The bus comes from the west, so heads turn that way.
// The figure faces -z in its own space with x to its right; a holder turns it to the road (+z) or along the queue.
type Dress = (body: Person, holder: T.Group, heel: number, finish: T.Material) => void
type Waiter = { name: string, who: PersonName, clothes: Clothes, x: number, z: number, turn: number, size?: number, shade?: [number, number], dress: Dress }

const TO_ROAD = Math.PI, EAST = -Math.PI / 2
// A point given in the figure's own space, as a point in the world.
const spot = (body: Person, x: number, y: number, z: number) => body.model.localToWorld(new T.Vector3(x, y, z))

// Hang a thing from a hand so that it stays upright whatever the wrist is doing.
function hang(body: Person, side: 'L' | 'R', thing: T.Object3D, drop = .085) {
  const hand = body.bones[`hand${side}`]
  hand.updateWorldMatrix(true, false)
  thing.quaternion.copy(hand.getWorldQuaternion(new T.Quaternion()).invert()).multiply(body.model.getWorldQuaternion(new T.Quaternion()))
  thing.position.set(0, -drop, 0)
  hand.add(thing)
}

// Give a plain geometry one swatch of the stop's map and one tint.
function skinned(geo: T.BufferGeometry, rect: Rect, tint: string, finish: T.Material, fit = false) {
  const g = geo.index ? geo.toNonIndexed() : geo, uv = g.attributes.uv, n = g.attributes.position.count, paint = new Float32Array(n * 3), colour = new T.Color(tint)
  for (let i = 0; i < n; i++) { colour.toArray(paint, i * 3); uv.setXY(i, ...rectUV(rect, fit ? uv.getX(i) : uv.getX(i) % 1, uv.getY(i))) }
  g.setAttribute('color', new T.BufferAttribute(paint, 3))
  return new T.Mesh(g, finish)
}

// A workman's canvas tool bag with rope handles, a tenon saw and a spirit level standing out of it.
// Origin: where the handles meet in the fist; the bag lies fore and aft and hangs to about -0.36.
function toolBag(finish: T.Material) {
  const g = new T.Group(), long = .42, high = .2, wide = .15
  const body = new T.BoxGeometry(wide, high, long, 4, 3, 6), p = body.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / high + .5, z = p.getZ(i) / long * 2
    // Full at the bottom, drawn in at the mouth, the ends rounded by the load.
    p.setX(i, p.getX(i) * (1.05 - .45 * y * y) * (1 - .12 * z * z))
    p.setZ(i, p.getZ(i) * (1 - .1 * y))
    p.setY(i, p.getY(i) - .012 * Math.cos(z * 1.5) * (1 - y))
  }
  body.computeVertexNormals()
  const bag = skinned(body, BUS.cloth, '#a89a78', finish)
  bag.position.y = -.26
  g.add(bag)
  for (const s of [-1, 1]) {
    const loop = new T.CatmullRomCurve3([[s * .03, -.17, -.11], [s * .02, -.07, -.06], [s * .006, -.005, 0], [s * .02, -.07, .06], [s * .03, -.17, .11]].map(v => new T.Vector3(...v)))
    g.add(skinned(new T.TubeGeometry(loop, 16, .006, 6), BUS.cloth, '#d8cfb4', finish))
  }
  // The saw: a steel blade and its beech handle, standing out of the mouth at the back.
  const blade = skinned(new T.BoxGeometry(.002, .09, .33), BUS.galv, '#c9ccca', finish)
  blade.position.set(.02, -.19, .035); blade.rotation.x = -.588
  const grip = skinned(new T.BoxGeometry(.022, .11, .1), BUS.wood, '#e9c08a', finish)
  grip.position.set(.02, -.078, .203); grip.rotation.x = -.588
  const level = skinned(new T.BoxGeometry(.022, .05, .36), BUS.wood, '#f0d9a0', finish)
  level.position.set(-.025, -.15, -.04); level.rotation.x = -.42
  g.add(blade, grip, level)
  return g
}

// A woman's vinyl handbag with two stiff handles. Origin: the top of the handles; hangs to about -0.3.
function handbag(finish: T.Material) {
  const g = new T.Group()
  const body = new T.BoxGeometry(.085, .17, .25, 2, 2, 2), p = body.attributes.position
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / .17 + .5; p.setX(i, p.getX(i) * (1.1 - .5 * y)); p.setZ(i, p.getZ(i) * (1 - .08 * y)) }
  body.computeVertexNormals()
  const bag = skinned(body, BUS.rust, '#6f5a50', finish)
  bag.position.y = -.215
  g.add(bag)
  for (const s of [-1, 1]) {
    const loop = new T.CatmullRomCurve3([[s * .02, -.13, -.07], [s * .012, -.03, -.05], [s * .004, -.004, 0], [s * .012, -.03, .05], [s * .02, -.13, .07]].map(v => new T.Vector3(...v)))
    g.add(skinned(new T.TubeGeometry(loop, 14, .005, 6), BUS.rust, '#58463e', finish))
  }
  const clasp = skinned(new T.BoxGeometry(.012, .014, .03), BUS.galv, '#d6c58a', finish)
  clasp.position.set(.03, -.135, 0)
  g.add(clasp)
  return g
}

// Tuck a long shirt or tunic in at the waist: every point of the top garment below the given height (in the
// unposed figure) is drawn up and in, so that it lies hidden under a skirt's waistband.
function tuckIn(body: Person, waist: number) {
  body.model.traverse(o => {
    const mesh = o as T.SkinnedMesh
    if (!mesh.isSkinnedMesh || !mesh.name.endsWith('Top')) return
    const geometry = mesh.geometry = mesh.geometry.clone(), at = geometry.attributes.position
    for (let i = 0; i < at.count; i++) if (at.getY(i) < waist) at.setXYZ(i, at.getX(i) * .8, waist - (waist - at.getY(i)) * .04, at.getZ(i) * .8)
  })
}

// Draw the sock in to the ankle. The stock trouser leg is flared at the hem; cut to shorts it would stand out from
// the shoe like a frill. Below `top` (in the unposed figure) each leg is pulled toward its own middle line, which is
// found from the leg itself just above the sock.
function ankleSocks(body: Person, top: number, tight = .6) {
  body.model.traverse(o => {
    const mesh = o as T.SkinnedMesh
    if (!mesh.isSkinnedMesh || !mesh.name.endsWith('Bottom')) return
    const at = mesh.geometry.attributes.position, mid = [[0, 0, 0], [0, 0, 0]]
    for (let i = 0; i < at.count; i++) {
      const y = at.getY(i), leg = mid[at.getX(i) < 0 ? 0 : 1]
      if (y > top && y < top + .08) { leg[0] += at.getX(i); leg[1] += at.getZ(i); leg[2]++ }
    }
    for (let i = 0; i < at.count; i++) {
      const y = at.getY(i), leg = mid[at.getX(i) < 0 ? 0 : 1]
      if (y > top || !leg[2]) continue
      const cx = leg[0] / leg[2], cz = leg[1] / leg[2], sock = 1 - (1 - tight) * T.MathUtils.smoothstep(top - y, 0, .06)
      at.setXYZ(i, cx + (at.getX(i) - cx) * sock, y, cz + (at.getZ(i) - cz) * sock)
    }
    at.needsUpdate = true
  })
}

// The closed canvas upper of a plimsoll. The stock shoe is open and ragged on top where a trouser leg used to hide
// it (its whole heel is missing); with the leg bare, each shoe is given a heel, collar and vamp for the sock to
// go down into.
// Call while the figure still stands unposed: the upper is set over each ankle in the figure's own space (toes to
// -z) and then handed to the ankle bone, so it follows the foot whatever the pose.
function canvasUppers(body: Person, finish: T.Material, tint: string) {
  const model = body.model
  model.updateMatrixWorld(true)
  for (const side of ['L', 'R'] as const) {
    const geo = new T.SphereGeometry(1, 14, 10), at = geo.attributes.position
    for (let i = 0; i < at.count; i++) {
      // A rounded heel, a collar up to the ankle bone, and a vamp falling away forward into the toe cap.
      const z = at.getZ(i), toe = Math.max(0, -z), fore = z < 0 ? .09 : .052
      at.setXYZ(i, at.getX(i) * .044 * (1 - .1 * toe), Math.max(-.04, at.getY(i) * .045 * (1 - .38 * toe)), z * fore)
    }
    geo.computeVertexNormals()
    // Plain off-white, taken from one clean spot of the bin label's ground so that it carries no pattern.
    const upper = skinned(geo, BUS.binLabel, tint, finish), ankle = body.bones[`ankle${side}`]
    const uv = upper.geometry.attributes.uv, clean = rectUV(BUS.binLabel, .1, .9)
    for (let i = 0; i < uv.count; i++) uv.setXY(i, ...clean)
    // The label's ground is cream; the tint is pushed past white in blue to bring it to the stock shoe's cold white.
    upper.geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(uv.count * 3).map((_, i) => [1.04, 1.09, 1.26][i % 3]), 3))
    const over = model.worldToLocal(ankle.getWorldPosition(new T.Vector3()))
    upper.position.set(over.x, .042, over.z - .022)
    model.add(upper)
    model.updateMatrixWorld(true)
    ankle.attach(upper)
  }
}

// A pleated school skirt: a cone of cloth from the waist to the knee, built in the unposed figure's space.
function skirt(finish: T.Material, waist: number, hem: number, tint: string) {
  const rows = 8, cols = 48, pos: number[] = [], uv: number[] = [], index: number[] = []
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) {
    const t = i / rows, a = j / cols * Math.PI * 2, pleat = 1 + .035 * Math.min(1, t * 3) * Math.cos(j * Math.PI)
    // Close at the waist, out over the hips, then a gentle flare to the hem.
    const hip = T.MathUtils.smoothstep(t, 0, .3), rx = (.128 + .062 * hip + .05 * t) * pleat, rz = (.098 + .05 * hip + .055 * t) * pleat
    pos.push(Math.sin(a) * rx, waist + (hem - waist) * t, Math.cos(a) * rz + .012)
    uv.push(j / cols * 6, 1 - t)
    if (i && j) { const p = (i - 1) * (cols + 1) + j - 1, q = p + cols + 1; index.push(p, q, p + 1, p + 1, q, q + 1) }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return skinned(geo, BUS.pleat, tint, finish)
}

// An open broadsheet held by its outer edges. centre, right, up and toward (the reader) are in the holder's space.
// The outside shows the front page and an inside page; the inside shows the spread. Returns the two grip points.
function newspaper(finish: T.Material, centre: T.Vector3, right: T.Vector3, up: T.Vector3, toward: T.Vector3) {
  const g = new T.Group(), wide = .3, high = .42, fold = .42, n = 7
  const at = (side: number, s: number, v: number) => centre.clone()
    .addScaledVector(right, side * s * Math.cos(fold))
    .addScaledVector(toward, s * Math.sin(fold) - .05 * (s / wide) ** 2 * Math.max(0, v - .45) ** 2 * 4 + Math.sin(v * 3 + side) * .004)
    .addScaledVector(up, (v - .5) * high - .012 * (s / wide) ** 2 * v)
  const front: Rect = [BUS.paper[0], BUS.paper[1], 256, 256], spread: Rect = [BUS.paper[0] + 256, BUS.paper[1], 256, 256]
  for (const side of [-1, 1]) for (const outer of [true, false]) {
    const pos: number[] = [], uv: number[] = [], index: number[] = []
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
      const s = i / n * wide, v = j / n, p = at(side, s, v).addScaledVector(toward, outer ? -.0015 : .0015)
      pos.push(p.x, p.y, p.z)
      // Seen from outside the reader's right-hand leaf is on the left: the front page, its spine to the right.
      const u = outer ? (side > 0 ? 1 - i / n : i / n) : (side > 0 ? i / n : 1 - i / n)
      uv.push(...rectUV(outer && side > 0 ? front : spread, u, v))
      if (i && j) { const a = (i - 1) * (n + 1) + j - 1, b = a + n + 1; index.push(a, b, a + 1, a + 1, b, b + 1) }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(index)
    geo.computeVertexNormals()
    const paint = new Float32Array((n + 1) * (n + 1) * 3).fill(outer ? .96 : .86)
    geo.setAttribute('color', new T.BufferAttribute(paint, 3))
    g.add(new T.Mesh(geo, finish))
  }
  return { paper: g, grips: { R: at(1, wide - .012, .3), L: at(-1, wide - .012, .3) } }
}

const queue: Waiter[] = [
  {
    // First in the queue: a fitter on his way to a job, sleeves rolled on a blue-grey work shirt, his tool bag in his right hand,
    // weight on one leg, looking up the road for the bus.
    name: 'workman', who: 'porter', clothes: { top: '#6c7c8a', bottom: '#5a5646', rolled: true }, x: 1.5, z: .18, turn: TO_ROAD - .55,
    dress(body, _holder, heel, finish) {
      shoes(body, '#2b2520')
      atEase(body, 'L')
      const b = body.bones
      b.torso.rotation.y = -.12; b.torso.rotation.z += -.04
      b.neck.rotation.y = -.3; b.head.rotation.set(.03, -.55, 0)
      b.armL.rotation.set(.05, 0, 0); b.elbowL.rotation.set(.3, turnIn('L'), 0)
      plant(body, heel)
      body.reach('R', spot(body, .27, .82, .0))
      b.elbowR.rotation.y = turnIn('R')
      body.model.updateMatrixWorld(true)
      hang(body, 'R', toolBag(finish))
      body.close('R', .9); body.close('L', .4)
    },
  },
  {
    // A secondary schoolgirl of thirteen or so: white blouse, navy pleated skirt, white socks and white canvas shoes, a
    // satchel on her back. She stands square in the queue looking at her shoes.
    name: 'schoolgirl', who: 'nurse', clothes: { top: '#ecebe6', bottom: '#27314b' }, x: .72, z: .02, turn: EAST + .35, size: .9,
    dress(body, _holder, heel, finish) {
      shorts(body, .64, .14, .09)
      ankleSocks(body, .2, .55)
      canvasUppers(body, finish, '#ffffff')
      tuckIn(body, 1.07)
      const b = body.bones, model = body.model
      const cloth = skirt(finish, 1.1, .5, '#2b3550')
      model.add(cloth)
      model.updateMatrixWorld(true)
      b.hips.attach(cloth)
      const shoulder = model.worldToLocal(b.armL.getWorldPosition(new T.Vector3())).y
      const back = b.torso.worldToLocal(spot(body, 0, shoulder - .16, .068)), bag = schoolBag(.27, .3, .1)
      bag.position.copy(back)
      b.torso.add(bag)
      // The straps are fitted to her blouse while she still stands unposed (people-straps.ts).
      shoulderStraps(body, { half: .085, bagY: shoulder - .16, bagHigh: .3, bagZ: .068, low: shoulder - .17 })
      atEase(body, 'R')
      b.hipL.rotation.x = .04; b.kneeL.rotation.x = -.08
      b.neck.rotation.x = -.12; b.head.rotation.set(-.2, .2, 0)
      plant(body, heel)
      // Both hands together in front, the fingers of one in the other.
      body.reach('L', spot(body, -.035, .8, -.215)); body.reach('R', spot(body, .035, .79, -.225))
      b.elbowL.rotation.y = turnIn('L') * .5; b.elbowR.rotation.y = turnIn('R') * .5
      body.close('L', .6); body.close('R', .7)
    },
  },
  {
    // A mother in her thirties in a rose blouse and dark slacks, her handbag in her left hand, her right holding
    // the boy's. She watches the road.
    name: 'mother', who: 'patient', clothes: { top: '#b87474', bottom: '#2c2d33' }, x: -.1, z: .12, turn: TO_ROAD + .12,
    dress(body, holder, heel, finish) {
      shoes(body, '#1c191b')
      atEase(body, 'R')
      const b = body.bones
      b.neck.rotation.y = -.2; b.head.rotation.set(.0, -.45, .03)
      plant(body, heel)
      body.reach('R', holder.parent!.localToWorld(HANDS.clone().add(new T.Vector3(.0, .045, 0))))
      body.close('R', 1.25)
      // The bag hangs at her side, close to the hip, the elbow a little bent and kept behind her.
      body.reach('L', spot(body, -.205, .8, -.02), new T.Vector3(-.35, -1, .6).applyQuaternion(body.model.getWorldQuaternion(new T.Quaternion())))
      b.elbowL.rotation.y = turnIn('L')
      body.model.updateMatrixWorld(true)
      hang(body, 'L', handbag(finish))
      body.close('L', .9)
    },
  },
  {
    // Her son, five or six: yellow shirt, blue shorts. One hand up in hers, he leans out to look for the bus.
    name: 'child', who: 'boy', clothes: { top: '#dcae3c', bottom: '#3c5c90' }, x: -.58, z: .2, turn: TO_ROAD - .25,
    dress(body, holder, heel) {
      shoes(body, '#6b2a22', .075)
      shorts(body, .37, .13, .062)
      ankleSocks(body, .17)
      atEase(body, 'L')
      const b = body.bones
      b.torso.rotation.z += .06; b.torso.rotation.y = .15
      b.neck.rotation.y = -.2; b.head.rotation.set(.08, -.5, 0)
      b.armR.rotation.set(.1, 0, .06); b.elbowR.rotation.set(.25, turnIn('R'), 0)
      plant(body, heel)
      body.reach('L', holder.parent!.localToWorld(HANDS.clone().add(new T.Vector3(.03, .02, .01))))
      body.close('L', 1.2); body.close('R', .3)
    },
  },
  {
    // An old man in a white short-sleeved shirt, sitting on the bench with the morning paper held open.
    name: 'old-man-paper', who: 'elder', clothes: { top: '#dcd8ca', bottom: '#55534e', rolled: true }, x: -1.5, z: SHELTER.back + .3, turn: TO_ROAD, shade: [.9, 1.1],
    dress(body, holder, heel, finish) {
      shoes(body, '#2a221c')
      const b = body.bones
      for (const [side, out] of [['L', -1], ['R', 1]] as const) {
        b[`hip${side}`].rotation.set(1.42, 0, out * .1); b[`knee${side}`].rotation.x = -1.52; b[`ankle${side}`].rotation.x = .1
      }
      b.torso.rotation.x = -.06; b.neck.rotation.x = -.16; b.head.rotation.set(-.28, .0, 0)
      plant(body, heel)
      // Sit him on the planks: the bench is as high as the underside of his thighs.
      const hip = holder.worldToLocal(b.hipL.getWorldPosition(new T.Vector3()))
      body.model.position.y += (SHELTER.seat + .075 - hip.y) / holder.scale.y
      body.model.updateMatrixWorld(true)
      const chest = holder.worldToLocal(b.armL.getWorldPosition(new T.Vector3()))
      const lean = .5, read = newspaper(finish, new T.Vector3(0, chest.y - .2, chest.z - .4), new T.Vector3(1, 0, 0), new T.Vector3(0, Math.cos(lean), -Math.sin(lean)), new T.Vector3(0, Math.sin(lean), Math.cos(lean)))
      holder.add(read.paper)
      holder.updateMatrixWorld(true)
      for (const side of ['L', 'R'] as const) {
        body.reach(side, holder.localToWorld(read.grips[side].clone().add(new T.Vector3(0, -.03, .05))), new T.Vector3(side === 'L' ? -.6 : .6, -1, .2).applyQuaternion(holder.getWorldQuaternion(new T.Quaternion())))
        body.close(side, .75)
      }
    },
  },
]
// Where the mother's and the boy's hands meet, in the stop's own space.
const HANDS = new T.Vector3(-.345, .71, .19)

export function waiters(g: T.Group, finish: T.Material) {
  const waiting: (() => void)[] = []
  let settled = false
  const add = (w: Waiter) => {
    const body = person(w.who, w.clothes), holder = new T.Group()
    holder.name = w.name
    holder.add(body.model)
    holder.position.set(w.x, 0, w.z)
    holder.rotation.y = w.turn
    holder.scale.setScalar(w.size ?? 1)
    g.add(holder)
    // The soft shade a figure keeps at its feet.
    const [sw, sd] = w.shade ?? [.8, .5], shade = new T.Mesh(new T.PlaneGeometry(sw, sd).rotateX(-Math.PI / 2), groundShade())
    shade.position.set(0, .011, w.shade ? -.2 : 0)
    holder.add(shade)
    // Poses reach for points in the world, so they are taken once the group stands in the scene.
    const settle = () => {
      holder.updateWorldMatrix(true, true)
      const heel = (body.bones.ankleL.getWorldPosition(new T.Vector3()).y - holder.getWorldPosition(new T.Vector3()).y) / holder.getWorldScale(new T.Vector3()).y
      w.dress(body, holder, heel, finish)
      holder.updateMatrixWorld(true)
      body.update(0, .5)
    }
    if (settled) settle(); else waiting.push(settle)
  }
  const late: Waiter[] = []
  for (const w of queue) { try { add(w) } catch { late.push(w) } }
  // The clinic cast is not part of every host's loading: fetch it and add those figures when it arrives.
  if (late.length) loadClinicCast().then(() => late.forEach(add)).catch(error => console.warn('bus stop queue: clinic cast missing', error))
  g.userData.settle = () => { if (settled) return; settled = true; waiting.forEach(run => run()) }
}
