import { tag } from '../../../../engine/tag'
import { T, random } from './kit'
import { artMaterial } from './art'
import { canvasMap } from '../../../../materials/canvas-map'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { loadRubbish } from '../../../../components/props/rubbish'
import { person, loadPeople, loadCrowd, type Person } from '../../../../components/characters/people'
import type { Joint } from '../../../../components/characters/people/skeleton'

// The three figures of the noodle workshop: the maker, the helper and the child.
// Heads, hands and bare legs come from the shared cast. The clothes are sewn here as lofted
// garments with creases and seams, traced from study-8 through the fixed camera.
export async function noodleFigures() {
  await loadPeople()
  await loadCrowd()
  await loadRubbish()
}

const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z)

// A pixel of the 1020 x 669 photograph, back-projected to the vertical plane at depth z.
function at(u: number, v: number, z: number) {
  const f = 498.5 / Math.tan(57 * Math.PI / 360)
  const ray = V((u * 1500 / 1020 - 750) / f, (498.5 - v * 997 / 669) / f, -1).applyEuler(new T.Euler(-.2, .08, 0, 'YXZ'))
  return ray.multiplyScalar((z - .25) / ray.z).add(V(.2, 1.3, .25))
}

// Creases: [along 0..1, round the garment in radians (0 is the front), slope, width, reach, depth in metres].
type Crease = [number, number, number, number, number, number]
type Ring = { c: T.Vector3, w: number, f: number, b: number }

// Ring from the traced back and front outline of a body, with its half width across.
function span(back: [number, number], front: [number, number], z: number, w: number): Ring {
  const a = at(...back, z), b = at(...front, z), half = a.distanceTo(b) / 2
  return { c: a.add(b).multiplyScalar(.5), w, f: half, b: half }
}
const round = (c: T.Vector3, r: number): Ring => ({ c, w: r, f: r, b: r })

function loft(rings: Ring[], front: T.Vector3, creases: Crease[] = [], rows = 30, sides = 30, square = .86) {
  const path = new T.CatmullRomCurve3(rings.map(r => r.c), false, 'centripetal')
  const size = new T.CatmullRomCurve3(rings.map(r => V(r.w, r.f, r.b)), false, 'centripetal')
  const position: number[] = [], uv: number[] = [], color: number[] = [], index: number[] = [], columns: T.Vector3[][] = []
  const t = V(0, 0, 0), ahead = V(0, 0, 0), across = V(0, 0, 0)
  for (let j = 0; j <= rows; j++) {
    const u = j / rows, c = path.getPoint(u), r = size.getPoint(u)
    path.getPoint(Math.min(1, u + .01), t).sub(path.getPoint(Math.max(0, u - .01), ahead)).normalize()
    ahead.copy(front).addScaledVector(t, -front.dot(t)).normalize()
    across.crossVectors(ahead, t)
    for (let k = 0; k <= sides; k++) {
      const a = (k / sides) * Math.PI * 2 - Math.PI, sin = Math.sin(a), cos = Math.cos(a)
      let fold = 0
      for (const [at, round, slope, width, reach, depth] of creases) {
        const turn = Math.atan2(Math.sin(a - round), Math.cos(a - round))
        const d = (u - at - slope * turn) / width
        if (Math.abs(d) < 3 && Math.abs(turn) < reach * 2) fold += depth * (1 - 1.4 * d * d) * Math.exp(-d * d - (turn / reach) ** 2)
      }
      const x = Math.sign(sin) * Math.abs(sin) ** square * r.x, z = Math.sign(cos) * Math.abs(cos) ** square * (cos > 0 ? r.y : r.z)
      const p = c.clone().addScaledVector(across, x).addScaledVector(ahead, z)
      p.addScaledVector(across.clone().multiplyScalar(x / (r.x * r.x)).addScaledVector(ahead, z / Math.max(1e-6, (cos > 0 ? r.y : r.z) ** 2)).normalize(), fold)
      position.push(p.x, p.y, p.z)
      uv.push(k / sides, u)
      // Troughs hold shadow, so the folds read even in flat light.
      const shade = T.MathUtils.clamp(1 + fold * 22, .6, 1.12)
      color.push(shade, shade, shade)
      ;(columns[k] ??= []).push(p)
      if (j < rows && k < sides) {
        const i = j * (sides + 1) + k
        index.push(i, i + 1, i + sides + 1, i + 1, i + sides + 2, i + sides + 1)
      }
    }
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shape.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  shape.setIndex(index)
  shape.computeVertexNormals()
  // The column nearest an angle, for seams, zips and stripes.
  const line = (angle: number, from = 0, to = 1, lift = .0015) => columns[Math.round((angle / (Math.PI * 2) + .5) * sides) % sides]
    .slice(Math.round(from * rows), Math.round(to * rows) + 1).map((p, i) => p.clone().addScaledVector(p.clone().sub(path.getPoint((Math.round(from * rows) + i) / rows)).normalize(), lift))
  const ring = (j: number) => columns.map(c => c[Math.round(j * rows)])
  return { shape, line, ring }
}

function painted(shape: T.BufferGeometry) {
  if (!shape.attributes.color) shape.setAttribute('color', new T.BufferAttribute(new Float32Array(shape.attributes.position.count * 3).fill(1), 3))
  return shape
}

// A seam, hem or cord laid along a line of points.
function cord(points: T.Vector3[], radius: number, closed = false) {
  return painted(new T.TubeGeometry(new T.CatmullRomCurve3(points, closed), points.length * 2, radius, 5, closed))
}

// One figure: pieces are gathered by material and merged, so a garment costs one draw.
function sewing() {
  const pieces = new Map<T.Material, T.BufferGeometry[]>()
  return {
    add(material: T.Material, ...shapes: T.BufferGeometry[]) {
      const list = pieces.get(material) ?? pieces.set(material, []).get(material)!
      for (const shape of shapes) list.push(painted(shape.index ? shape : shape.clone()))
    },
    done(into: T.Object3D) {
      for (const [material, list] of pieces) into.add(new T.Mesh(mergeGeometries(list)!, material))
    },
  }
}

const stuff = (map: T.Texture | null, color = '#ffffff', roughness = .9) => {
  const m = new T.MeshStandardMaterial({ map, color, roughness, side: T.DoubleSide, vertexColors: true })
  // The same soft fill the faces get, so cloth and skin sit in one light.
  m.emissiveMap = map
  m.emissive.set(color).multiplyScalar(.07)
  return m
}

// A cloth painted over one of the redrawn photo textures.
function print(name: string, draw: (c: CanvasRenderingContext2D, weave: CanvasImageSource) => void) {
  const weave = artMaterial(name).map!.image as CanvasImageSource
  return canvasMap(512, 512, c => draw(c, weave))
}

// A plain knit: the redrawn jersey laid faintly over one colour, so its ridges do not read as stripes.
function jerseyMap(tone: string, seed: number) {
  return print('noodle-sweater', (c, weave) => {
    c.fillStyle = tone
    c.fillRect(0, 0, 512, 512)
    c.globalCompositeOperation = 'multiply'
    c.globalAlpha = .28
    c.drawImage(weave, 0, 0, 512, 512)
    c.globalAlpha = 1
    c.globalCompositeOperation = 'source-over'
    const s = random(seed)
    for (let i = 0; i < 5000; i++) {
      c.fillStyle = s() < .5 ? '#6a4a3416' : '#fff6e418'
      c.fillRect(s() * 512, s() * 512, 1 + s() * 3, 1 + s() * 3)
    }
    // Grease and floury hand wipes.
    for (let i = 0; i < 34; i++) {
      const x = s() * 512, y = s() * 512, r = 8 + s() * 46, g = c.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, i % 3 ? '#fbf4e430' : '#7a5a3a22')
      g.addColorStop(1, '#fbf4e400')
      c.fillStyle = g
      c.fillRect(x - r, y - r, r * 2, r * 2)
    }
  })
}

// Pose helpers. Points are given in the room's own space.
function cast3(g: T.Group, group: T.Group, who: Person) {
  group.add(who.model)
  group.updateMatrixWorld(true)
  const rest = who.bones.head.getWorldPosition(V(0, 0, 0))
  const world = (p: T.Vector3) => g.localToWorld(p.clone())
  const aim = (bone: T.Bone, child: T.Bone, target: T.Vector3) => {
    const to = bone.parent!.worldToLocal(world(target)).sub(bone.position)
    bone.quaternion.setFromUnitVectors(child.position.clone().normalize(), to.clone().normalize())
    child.position.setLength(to.length())
    bone.updateMatrixWorld(true)
  }
  const limb = (names: [Joint, Joint, Joint], points: [T.Vector3, T.Vector3, T.Vector3], twist = 0) => {
    const [a, b, c] = names.map(n => who.bones[n])
    a.position.copy(a.parent!.worldToLocal(world(points[0])))
    a.updateMatrixWorld(true)
    aim(a, b, points[1])
    aim(b, c, points[2])
    c.quaternion.setFromAxisAngle(c.position.clone().normalize(), twist)
    c.updateMatrixWorld(true)
  }
  // Things worn on the head are cut in the unposed figure's space and travel with the head.
  const onHead = (part: T.Object3D) => {
    const holder = new T.Group()
    holder.position.copy(rest).negate()
    holder.add(part)
    who.bones.head.add(holder)
  }
  return { limb, onHead }
}

// Take off the shared clothes, and the shared hair where a new cut replaces it.
function strip(who: Person, hair: boolean) {
  const gone: T.Object3D[] = []
  who.model.traverse(part => {
    if (!(part instanceof T.Mesh) || !(part.material instanceof T.MeshPhysicalMaterial)) return
    const colour = part.material.color.getHexString()
    if (colour === '010203' || colour === '040506' || hair && part.material.side === T.DoubleSide) gone.push(part)
  })
  for (const part of gone) part.removeFromParent()
}
const bare = { top: '#010203', bottom: '#040506' }

function hairMap(seed: number) {
  return canvasMap(256, 256, c => {
    const s = random(seed)
    c.fillStyle = '#0c0908'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 1500; i++) {
      c.strokeStyle = s() < .9 ? '#1d1512' : '#3a2b21'
      const x = s() * 256, y = s() * 256
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + s() * 6 - 3, y + 10 + s() * 50)
      c.stroke()
    }
  })
}

// A straight child's cut in the unposed head's space: a round crown, a ragged fringe over the brow and side locks to the jaw.
function bowl(crown: T.Vector3, rx: number, ry: number, rz: number, seed: number) {
  const s = random(seed), sides = 72, rows = 16
  const shape = new T.SphereGeometry(1, sides, rows), p = shape.attributes.position, uv = shape.attributes.uv
  const jag = Array.from({ length: sides + 1 }, () => s())
  jag[sides] = jag[0]
  for (let j = 0; j <= rows; j++) for (let k = 0; k <= sides; k++) {
    const i = j * (sides + 1) + k
    // SphereGeometry: phi = PI * 1.5 is the face side, towards -Z.
    const phi = k / sides * Math.PI * 2, fz = Math.sin(phi), fx = -Math.cos(phi)
    const open = T.MathUtils.smoothstep(-fz, .45, .8)
    const end = T.MathUtils.lerp(2.35, 1.22, open) + (jag[k] - .5) * (open > .5 ? .18 : .12)
    const theta = j / rows * end, puff = 1 + .012 * Math.sin(phi * 23 + j) + (jag[(k * 7) % sides] - .5) * .02
    const down = Math.max(0, theta - Math.PI / 2)
    const out = Math.sin(Math.min(theta, Math.PI / 2)) * (1 - .12 * down) * puff
    p.setXYZ(i, crown.x + fx * out * rx, crown.y + (theta < Math.PI / 2 ? Math.cos(theta) * ry * puff : -down * ry * 1.05), crown.z + fz * out * rz)
    uv.setXY(i, k / sides * 3, 1 - j / rows)
  }
  shape.computeVertexNormals()
  return new T.Mesh(shape, new T.MeshStandardMaterial({ map: hairMap(seed), roughness: .82, side: T.DoubleSide }))
}

function makerFigure(g: T.Group) {
  const group = new T.Group()
  g.add(group)
  tag(group, 'shop-noodle-maker').userData.live = true
  const who = person('barber', bare), { limb, onHead } = cast3(g, group, who)
  strip(who, false)
  who.model.scale.setScalar(1.06)
  who.model.rotation.y = -1.74
  who.bones.torso.rotation.x = -.3
  who.bones.head.rotation.set(-.12, -.12, 0)
  group.updateMatrixWorld(true)
  who.bones.head.scale.set(1.09, 1.03, 1.06)
  who.model.position.add(at(655, 165, -1.42).sub(g.worldToLocal(who.bones.head.getWorldPosition(V(0, 0, 0)))))
  group.updateMatrixWorld(true)
  const right: [T.Vector3, T.Vector3, T.Vector3] = [at(622, 232, -1.29), at(690, 298, -1.2), at(752, 322, -1.27)]
  const left: [T.Vector3, T.Vector3, T.Vector3] = [at(645, 232, -1.57), at(668, 318, -1.62), at(712, 343, -1.5)]
  limb(['armR', 'elbowR', 'handR'], right, 1.2)
  limb(['armL', 'elbowL', 'handL'], left, -1.2)
  for (const side of ['L', 'R'] as const) who.close(side, .55)

  const sew = sewing(), ahead = V(.99, 0, .14)
  const knit = jerseyMap('#d3bfa9', 5)
  const jersey = stuff(knit), rib = stuff(knit, '#d0c2b4')
  const body = loft([
    span([563, 414], [664, 420], -1.43, .148),
    span([566, 385], [668, 388], -1.43, .138),
    span([559, 335], [680, 335], -1.43, .15),
    span([559, 282], [690, 276], -1.43, .175),
    span([566, 232], [690, 236], -1.43, .19),
    span([584, 201], [678, 208], -1.43, .15),
    span([611, 184], [662, 192], -1.43, .062),
  ], ahead, [
    [.14, 1.6, .03, .04, 1.4, .012], [.23, -1.8, -.05, .035, 1.2, .011], [.2, 0, .02, .03, 2.4, .008],
    [.3, 2.2, .09, .04, 1.3, .012], [.4, 1.4, .11, .035, .9, .01], [.55, 1.9, .14, .045, .8, .012],
    [.6, -2.4, -.06, .04, 1, .01], [.45, -1.3, -.1, .03, .9, .008], [.08, 3, 0, .03, 3, .007],
  ], 44, 40)
  sew.add(jersey, body.shape)
  sew.add(rib, cord(body.ring(.015), .009, true), cord(body.ring(1), .011, true))
  // Side and shoulder seams.
  sew.add(rib, cord(body.line(Math.PI / 2, .02, .66), .0024), cord(body.line(-Math.PI / 2, .02, .66), .0024))
  for (const [arm, side] of [[right, 1], [left, -1]] as const) {
    const [s, e, w] = arm, inward = V(0, 0, -side)
    const sleeve = loft([
      { c: s.clone().add(V(-.035, .045, .035 * -side)), w: .045, f: .05, b: .05 },
      round(s.clone(), .083),
      round(s.clone().lerp(e, .5), .072),
      round(e.clone().add(V(-.008, -.008, 0)), .066),
      round(e.clone().lerp(w, .45), .05),
      round(e.clone().lerp(w, .93), .035),
    ], V(0, 1, 0), [
      [.6, Math.PI, .02, .035, 1.3, .013], [.67, 0, .03, .025, 1.6, .012], [.55, .4, -.04, .03, 1.2, .01],
      [.74, -.8, .05, .025, 1.4, .008], [.82, .9, -.04, .022, 1.6, .006], [.3, 1.6 * side, .08, .04, 1, .009], [.42, -1, -.07, .03, 1.2, .008],
    ], 40, 24, 1)
    sew.add(jersey, sleeve.shape)
    sew.add(rib, cord(sleeve.ring(1), .0075, true), cord(sleeve.line(inward.z > 0 ? 1.57 : -1.57, .1, 1), .0022))
  }

  // Work trousers of striped drill, held by a knotted tape.
  const drill = print('noodle-apron', (c, weave) => {
    c.drawImage(weave, 0, 0, 512, 512)
    for (let x = 6; x < 512; x += 34) {
      c.fillStyle = '#5d463a5e'
      c.fillRect(x, 0, 4, 512)
      c.fillStyle = '#7a382838'
      c.fillRect(x + 12, 0, 2, 512)
    }
    const s = random(31)
    for (let i = 0; i < 60; i++) {
      c.fillStyle = s() < .5 ? '#7c34221c' : '#efe6d01c'
      c.beginPath()
      c.ellipse(s() * 512, s() * 512, 3 + s() * 26, 3 + s() * 14, s() * 3, 0, 7)
      c.fill()
    }
  })
  const twill = stuff(drill, '#e6dccb'), tape = stuff(null, '#8f8070')
  const seat = loft([
    span([573, 486], [652, 486], -1.43, .1),
    span([554, 448], [665, 450], -1.43, .15),
    span([562, 404], [667, 412], -1.43, .142),
  ], ahead, [[.45, 0, .1, .06, 1, .012], [.5, 2.6, -.08, .05, 1, .01], [.85, 0, 0, .05, 3.2, .006]], 18, 36)
  sew.add(twill, seat.shape)
  sew.add(tape, cord(seat.ring(.94), .0085, true))
  const knot = at(640, 408, -1.27)
  sew.add(tape, cord([knot, knot.clone().add(V(.012, -.06, .012)), knot.clone().add(V(.004, -.12, .016))], .005),
    cord([knot, knot.clone().add(V(-.018, -.045, .014)), knot.clone().add(V(-.035, -.085, .01))], .005))
  const shoe = stuff(null, '#1d1a17', .7)
  for (const [z, u] of [[-1.34, 592], [-1.53, 612]]) {
    const hip = at(u, 448, z), knee = at(u - 2, 548, z), ankle = V(at(u, 560, z).x - .01, .07, z)
    const leg = loft([
      round(ankle, .052), round(ankle.clone().lerp(knee, .25), .066), round(knee, .068), round(knee.clone().lerp(hip, .55), .08), round(hip, .088),
    ], ahead, [[.1, 0, .03, .03, 3, .011], [.2, 1, -.04, .025, 2, .01], [.48, Math.PI, .02, .04, 1.2, .012], [.55, 0, .12, .03, 1.3, .01], [.76, .6, -.1, .04, 1, .011]], 34, 22, 1)
    sew.add(twill, leg.shape)
    sew.add(tape, cord(leg.line(z > -1.43 ? -1.57 : 1.57, 0, .95), .0022))
    sew.add(shoe, new T.SphereGeometry(1, 16, 10).scale(.125, .048, .056).translate(ankle.x + .05, .045, z))
  }
  sew.done(group)

  // A floury flat cap: soft crown pulled forward onto a short stiff peak.
  const felt = canvasMap(256, 256, c => {
    const s = random(74)
    c.fillStyle = '#4b4950'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 5000; i++) {
      c.fillStyle = s() < .5 ? '#1c1a2038' : '#8e8a8c34'
      c.fillRect(s() * 256, s() * 256, 1 + s() * 3, 1 + s() * 3)
    }
    for (let i = 0; i < 90; i++) {
      const x = s() * 256, y = s() * 200, r = 4 + s() * 22, g = c.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, '#d8d2c640')
      g.addColorStop(1, '#d8d2c600')
      c.fillStyle = g
      c.fillRect(x - r, y - r, r * 2, r * 2)
    }
  })
  const wool = stuff(felt, '#d8d4d4')
  const cap = new T.Group(), sewn = sewing()
  const top = loft([
    { c: V(0, 1.652, -.006), w: .09, f: .107, b: .098 },
    { c: V(0, 1.678, -.014), w: .106, f: .128, b: .106 },
    { c: V(0, 1.703, -.02), w: .1, f: .122, b: .096 },
    { c: V(0, 1.722, -.018), w: .07, f: .09, b: .068 },
    { c: V(0, 1.729, -.015), w: .004, f: .004, b: .004 },
  ], V(0, 0, -1), [[.35, 0, 0, .09, 1.2, .007], [.55, 2, .1, .08, .9, .006]], 16, 32, 1)
  sewn.add(wool, top.shape, cord(top.ring(0), .006, true))
  const peak = new T.CylinderGeometry(.078, .078, .01, 24, 1, false, Math.PI / 2, Math.PI).scale(1, 1, .82).rotateX(-.2).translate(0, 1.652, -.092)
  sewn.add(wool, peak)
  // Cigarette and a thin moustache.
  const paper = stuff(null, '#eae6da'), tip = stuff(null, '#8a7a6a'), bristle = stuff(null, '#241a16')
  const smoke = (from: T.Vector3, to: T.Vector3, radius: number) => cord([from, from.clone().lerp(to, .5), to], radius)
  sewn.add(paper, smoke(V(.012, 1.508, -.116), V(.022, 1.49, -.152), .0042))
  sewn.add(tip, smoke(V(.022, 1.49, -.152), V(.024, 1.487, -.159), .0042))
  sewn.add(bristle, cord([V(-.026, 1.518, -.108), V(-.01, 1.526, -.119), V(0, 1.524, -.12), V(.01, 1.526, -.119), V(.026, 1.518, -.108)], .0028))
  sewn.done(cap)
  cap.position.set(0, -.022, .006)
  onHead(cap)
}

function helperFigure(g: T.Group) {
  const group = new T.Group()
  g.add(group)
  tag(group, 'shop-noodle-helper').userData.live = true
  const who = person('mei', bare), { limb, onHead } = cast3(g, group, who)
  strip(who, true)
  who.model.scale.setScalar(.84)
  who.bones.head.scale.setScalar(1.1)
  who.model.rotation.y = 1.25
  who.bones.torso.rotation.x = -.22
  who.bones.head.rotation.set(-.2, .15, 0)
  group.updateMatrixWorld(true)
  who.model.position.add(at(343, 312, -2.05).sub(g.worldToLocal(who.bones.head.getWorldPosition(V(0, 0, 0)))))
  group.updateMatrixWorld(true)
  const near: [T.Vector3, T.Vector3, T.Vector3] = [at(355, 330, -1.97), at(328, 366, -1.93), at(295, 372, -2.0)]
  const far: [T.Vector3, T.Vector3, T.Vector3] = [at(340, 326, -2.14), at(314, 356, -2.18), at(290, 362, -2.12)]
  limb(['armL', 'elbowL', 'handL'], near, -1.2)
  limb(['armR', 'elbowR', 'handR'], far, 1.2)
  for (const side of ['L', 'R'] as const) who.close(side, .4)
  const legs: [T.Vector3, T.Vector3, T.Vector3][] = [
    [at(366, 398, -1.99), at(358, 452, -1.99), V(at(362, 510, -1.99).x, .06, -1.99)],
    [at(358, 398, -2.12), at(346, 450, -2.12), V(at(348, 505, -2.12).x, .06, -2.12)],
  ]
  limb(['hipL', 'kneeL', 'ankleL'], legs[0])
  limb(['hipR', 'kneeR', 'ankleR'], legs[1])

  const sew = sewing(), ahead = V(-.95, 0, -.31)
  const mustard = stuff(jerseyMap('#bd9750', 8)), cream = stuff(jerseyMap('#ddd2b4', 9))
  const body = loft([
    span([345, 391], [384, 386], -2.05, .1),
    span([340, 366], [383, 360], -2.05, .1),
    span([330, 340], [378, 332], -2.05, .122),
    span([328, 322], [364, 313], -2.05, .112),
    span([328, 313], [346, 305], -2.05, .042),
  ], ahead, [[.17, Math.PI, .03, .045, 1.8, .009], [.3, 2.2, .1, .05, 1.2, .009], [.5, -2.3, -.09, .05, 1, .008], [.12, 0, 0, .04, 3, .006]], 28, 28)
  sew.add(mustard, body.shape)
  // The ribbed welt and collar in cream.
  const welt = loft([span([346, 394], [384, 389], -2.05, .104), span([343, 381], [385, 376], -2.05, .106)], ahead, [], 3, 28)
  sew.add(cream, welt.shape, cord(body.ring(.97), .011, true))
  sew.add(mustard, cord(body.line(Math.PI / 2, .15, .7), .002), cord(body.line(-Math.PI / 2, .15, .7), .002))
  for (const [s, e, w] of [near, far]) {
    const sleeve = loft([
      round(s.clone().add(V(.02, .025, 0)), .032), round(s, .05), round(s.clone().lerp(e, .55), .041), round(e, .038), round(e.clone().lerp(w, .55), .03), round(e.clone().lerp(w, .93), .022),
    ], V(0, 1, 0), [[.58, Math.PI, .02, .03, 1.4, .008], [.66, 0, .03, .03, 1.5, .007], [.8, 1, -.04, .03, 1.4, .004]], 24, 18, 1)
    sew.add(mustard, sleeve.shape)
    sew.add(cream, cord(sleeve.ring(1), .006, true))
  }
  const stripes = canvasMap(128, 256, c => {
    c.fillStyle = '#232838'
    c.fillRect(0, 0, 128, 256)
    for (let y = 4; y < 256; y += 15) {
      c.fillStyle = '#77808e'
      c.fillRect(0, y, 128, 3)
    }
    const s = random(12)
    for (let i = 0; i < 700; i++) {
      c.fillStyle = s() < .5 ? '#0a0c1440' : '#c8c4b818'
      c.fillRect(s() * 128, s() * 256, 1 + s() * 5, 1 + s() * 3)
    }
  })
  const navy = stuff(stripes)
  const seat = loft([span([350, 424], [380, 424], -2.05, .09), span([344, 407], [386, 404], -2.05, .11), span([345, 394], [383, 389], -2.05, .097)], ahead, [], 10, 24)
  sew.add(navy, seat.shape)
  const rubber = stuff(null, '#9a5f4c', .8), strap = stuff(null, '#4a2c26', .8)
  const flesh = stuff(null, '#9c6a4c', .75)
  sew.add(flesh, loft([span([349, 399], [381, 394], -2.05, .09), span([346, 390], [383, 385], -2.05, .092)], ahead, [], 3, 24).shape)
  for (const [hip, knee, ankle] of legs) {
    const hem = knee.clone().lerp(ankle, .55)
    const leg = loft([round(hem, .034), round(knee, .044), round(knee.clone().lerp(hip, .55), .054), round(hip, .062)], ahead,
      [[.12, 0, .03, .03, 3, .006], [.42, Math.PI, .03, .045, 1.3, .008], [.7, .5, -.1, .05, 1, .006]], 24, 18, 1)
    sew.add(navy, leg.shape)
    sew.add(navy, cord(leg.ring(0), .004, true))
    const sole = V(ankle.x - .035, .014, ankle.z - .012)
    sew.add(flesh, loft([round(ankle.clone().add(V(0, -.012, 0)), .021), round(ankle.clone().lerp(hem, .5), .027), round(hem.clone().add(V(0, .02, 0)), .03)], ahead, [], 8, 14, 1).shape)
    sew.add(flesh, new T.SphereGeometry(1, 12, 8).scale(.07, .022, .033).rotateY(-.33).translate(sole.x + .006, .038, sole.z))
    sew.add(rubber, new T.SphereGeometry(1, 16, 8).scale(.085, .014, .043).rotateY(-.33).translate(sole.x, sole.y, sole.z))
    sew.add(strap, cord([V(sole.x - .055, .024, sole.z - .018), V(sole.x - .018, .062, sole.z - .006), V(sole.x + .016, .03, sole.z + .034)], .005))
  }
  sew.done(group)
  onHead(bowl(V(0, 1.232, .012), .094, .098, .1, 57))
}

function childFigure(g: T.Group) {
  const group = new T.Group()
  g.add(group)
  tag(group, 'shop-noodle-child').userData.live = true
  const who = person('mei', bare), { limb, onHead } = cast3(g, group, who)
  strip(who, true)
  who.model.scale.setScalar(.8)
  who.bones.head.scale.setScalar(1.2)
  who.model.rotation.y = 2.55
  who.bones.head.rotation.set(-.3, .36, -.1)
  group.updateMatrixWorld(true)
  who.model.position.add(at(476, 429, -1.0).sub(g.worldToLocal(who.bones.head.getWorldPosition(V(0, 0, 0)))))
  group.updateMatrixWorld(true)
  // Her left arm reaches down to the table corner; the right hangs behind her.
  const out: [T.Vector3, T.Vector3, T.Vector3] = [at(519, 484, -1.01), at(542, 550, -.98), at(563, 608, -.93)]
  const back: [T.Vector3, T.Vector3, T.Vector3] = [at(437, 488, -1.05), at(422, 548, -1.1), at(426, 604, -1.08)]
  limb(['armL', 'elbowL', 'handL'], out, -1.0)
  limb(['armR', 'elbowR', 'handR'], back, 1.0)
  who.close('L', .45)
  who.close('R', .4)
  const legs: [T.Vector3, T.Vector3, T.Vector3][] = [.055, -.055].map(x => [V(x - .01, .39, -1.025), V(x - .02, .22, -1.02), V(x - .03, .055, -1.03)])
  limb(['hipL', 'kneeL', 'ankleL'], legs[0])
  limb(['hipR', 'kneeR', 'ankleR'], legs[1])

  const sew = sewing(), ahead = V(-.74, 0, .67)
  // The padded jacket. Across: the back seam at the edges, the zip in the middle. Down: collar to welt.
  const red = '#86231a', ochre = '#96761f'
  const quilt = (c: CanvasRenderingContext2D, weave: CanvasImageSource) => {
    c.globalCompositeOperation = 'multiply'
    c.globalAlpha = .55
    c.drawImage(weave, 0, 0, 512, 512)
    c.globalAlpha = 1
    c.globalCompositeOperation = 'source-over'
    const s = random(53)
    for (let i = 0; i < 1600; i++) {
      c.fillStyle = s() < .6 ? '#1a0c0614' : '#f4e8d010'
      c.fillRect(s() * 512, s() * 512, 2 + s() * 12, 1 + s() * 4)
    }
  }
  const fill = (c: CanvasRenderingContext2D, color: string, points: number[]) => {
    c.fillStyle = color
    c.beginPath()
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
    c.fill()
  }
  const front = print('noodle-sweater', (c, weave) => {
    // Canvas left of the zip is the side towards the table; right of it, the side towards the rollers.
    fill(c, red, [0, 0, 512, 0, 512, 512, 0, 512])
    fill(c, ochre, [0, 300, 256, 95, 256, 512, 0, 512])
    fill(c, ochre, [256, 110, 330, 140, 512, 120, 512, 512, 256, 512])
    // The red flash running down to the welt, and the slant pocket beside it.
    fill(c, red, [196, 250, 236, 236, 170, 466, 124, 466])
    c.strokeStyle = '#33110c'
    c.lineWidth = 4
    c.beginPath()
    c.moveTo(150, 320)
    c.lineTo(112, 440)
    c.stroke()
    fill(c, '#8a6c1c', [0, 466, 512, 466, 512, 512, 0, 512])
    c.fillStyle = '#6c5210'
    for (let x = 0; x < 512; x += 7) c.fillRect(x, 470, 2, 42)
    quilt(c, weave)
  })
  const arm = print('noodle-sweater', (c, weave) => {
    c.fillStyle = red
    c.fillRect(0, 0, 512, 512)
    quilt(c, weave)
  })
  const coat = stuff(front), sleeveCloth = stuff(arm), trim = stuff(null, '#8e1f17'), zip = stuff(null, '#d9c3bd', .6), white = stuff(null, '#bdb3a4')
  const body = loft([
    span([407, 622], [501, 634], -1.02, .083),
    span([403, 606], [505, 616], -1.02, .094),
    span([414, 560], [512, 562], -1.02, .097),
    span([424, 512], [530, 506], -1.02, .1),
    span([438, 478], [538, 470], -1.02, .092),
    span([456, 462], [512, 450], -1.02, .045),
  ], ahead, [[.14, .6, .04, .03, 1.5, .009], [.2, -1.6, -.05, .03, 1.2, .009], [.34, .3, .09, .04, 1, .008], [.5, 1.7, -.06, .04, 1, .009], [.6, -1.2, .1, .035, 1, .007], [.09, 0, 0, .025, 3.2, .01]], 36, 40)
  sew.add(coat, body.shape)
  sew.add(zip, cord(body.line(0, .1, .97, .003), .0036), cord(body.line(.16, .1, .97), .0014), cord(body.line(-.16, .1, .97), .0014))
  sew.add(trim, cord(body.line(Math.PI / 2, .1, .7), .002), cord(body.line(-Math.PI / 2, .1, .7), .002))
  // The stand collar, folded open at the throat.
  const collar = loft([span([451, 468], [506, 462], -1.02, .056), span([456, 452], [516, 440], -1.02, .058), span([462, 448], [524, 434], -1.02, .064)], ahead, [[.6, 0, 0, .3, .5, -.012]], 8, 30, 1)
  sew.add(trim, collar.shape, cord(collar.ring(1), .007, true))
  for (const [s, e, w] of [out, back]) {
    const sleeve = loft([
      round(s.clone().lerp(e, -.18).add(V(0, .006, 0)), .03), round(s, .052), round(s.clone().lerp(e, .55), .045), round(e, .041), round(e.clone().lerp(w, .55), .035), round(e.clone().lerp(w, .94), .025),
    ], V(0, 0, 1), [[.56, 0, .03, .025, 1.6, .009], [.63, Math.PI, .02, .03, 1.4, .008], [.72, .7, -.05, .022, 1.5, .006], [.85, -.5, .04, .02, 1.8, .006], [.25, 1, .06, .04, 1, .005]], 36, 22, 1)
    sew.add(sleeveCloth, sleeve.shape)
    sew.add(trim, cord(sleeve.ring(1), .0075, true))
    // Three white stripes down the outside of the sleeve.
    const outer = s.x > at(470, 480, -1.02).x ? .55 : -.55
    for (const off of [-.3, 0, .3]) sew.add(white, cord(sleeve.line(outer + off, .12, .9, .0008), .0015))
  }
  // Maroon trousers.
  const plum = stuff(artMaterial('noodle-sweater').map!, '#7c2b40')
  const seat = loft([span([428, 650], [488, 654], -1.03, .075), span([415, 622], [496, 632], -1.03, .09)], ahead, [], 6, 24)
  sew.add(plum, seat.shape)
  const shoe = stuff(null, '#5a1e1c', .7)
  for (const [hip, knee, ankle] of legs) {
    const leg = loft([round(ankle, .032), round(knee, .044), round(hip, .058)], ahead, [[.1, 0, .03, .04, 3, .007], [.5, Math.PI, .03, .05, 1.3, .007]], 18, 18, 1)
    sew.add(plum, leg.shape)
    sew.add(shoe, new T.SphereGeometry(1, 14, 8).scale(.042, .03, .075).rotateY(-.6).translate(ankle.x - .018, .03, ankle.z + .026))
  }
  sew.done(group)
  onHead(bowl(V(0, 1.232, .012), .096, .1, .102, 19))
}

export function cast(g: T.Group) {
  g.updateMatrixWorld(true)
  makerFigure(g)
  helperFigure(g)
  childFigure(g)
}
