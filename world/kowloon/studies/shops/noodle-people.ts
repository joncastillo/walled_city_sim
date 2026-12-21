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

function loft(rings: Ring[], front: T.Vector3, creases: Crease[] = [], rows = 30, sides = 30, square = .86, rumple = 0, pleat = 0) {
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
      // Small wrinkles bunched in patches.
      let fold = rumple * Math.sin(u * 57 + 2.6 * Math.sin(a * 2)) * Math.max(0, Math.sin(u * 11 + a * 3))
      // Hanging cloth falls in upright pleats, deepest at its lower edge.
      fold += pleat * (1 - u * .8) * Math.sin(a * 11 + 1.8 * Math.sin(a * 3 + u * 2))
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
      const shade = T.MathUtils.clamp(1 + fold * 32, .5, 1.16)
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
function jerseyMap(tone: string, seed: number, grime = 1, strokes = 26) {
  return print('noodle-sweater', (c, weave) => {
    c.fillStyle = tone
    c.fillRect(0, 0, 512, 512)
    c.globalCompositeOperation = 'multiply'
    c.globalAlpha = .28
    c.drawImage(weave, 0, 0, 512, 512)
    c.globalAlpha = 1
    c.globalCompositeOperation = 'source-over'
    const s = random(seed)
    for (let i = 0; i < (grime < .6 ? 0 : 5000); i++) {
      c.fillStyle = s() < .5 ? '#6a4a3416' : '#fff6e418'
      c.fillRect(s() * 512, s() * 512, 1 + s() * 3, 1 + s() * 3)
    }
    // Grease and floury hand wipes.
    for (let i = 0; i < 34 * grime; i++) {
      const x = s() * 512, y = s() * 512, r = 8 + s() * 46, g = c.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, i % 3 ? '#fbf4e430' : '#7a5a3a22')
      g.addColorStop(1, '#fbf4e400')
      c.fillStyle = g
      c.fillRect(x - r, y - r, r * 2, r * 2)
    }
    // Soft crease shadows with a lit lip below each.
    c.lineCap = 'round'
    for (let i = 0; i < strokes; i++) {
      const x = s() * 512, y = s() * 512, dx = 30 + s() * 80, dy = (s() - .5) * 50
      for (const [off, width, colour] of [[0, 9, '#5a3a2414'], [0, 3.5, '#5a3a241c'], [7, 4, '#fff6e420']] as const) {
        c.strokeStyle = colour
        c.lineWidth = width
        c.beginPath()
        c.moveTo(x, y + off)
        c.quadraticCurveTo(x + dx / 2, y + off + dy, x + dx, y + off + dy * .4)
        c.stroke()
      }
    }
  })
}

// Hold a set expression on a face that is never animated.
function mood(who: Person, shape: Record<string, number>) {
  who.model.traverse(part => {
    if (!(part instanceof T.Mesh) || !part.morphTargetDictionary) return
    for (const [name, amount] of Object.entries(shape)) if (name in part.morphTargetDictionary) part.morphTargetInfluences![part.morphTargetDictionary[name]] = amount
  })
}

// Warm the skin of one figure; the materials are its own.
function tan(who: Person, colour: string, fill = .08) {
  who.model.traverse(part => {
    if (!(part instanceof T.Mesh) || !(part.material instanceof T.MeshPhysicalMaterial) || part.material.side !== T.FrontSide) return
    part.material.color.set(colour)
    if (part.material.emissiveMap) part.material.emissive.set(colour).multiplyScalar(fill)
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
  if (!hair) return
  // Her tied tail is part of the head mesh: drop the faces behind the skull.
  who.model.traverse(part => {
    if (!(part instanceof T.SkinnedMesh) || !part.morphTargetDictionary) return
    const shape = part.geometry.clone(), p = shape.attributes.position, from = shape.index!.array, kept: number[] = []
    for (let i = 0; i < from.length; i += 3)
      if ([0, 1, 2].every(k => p.getZ(from[i + k]) < .088)) kept.push(from[i], from[i + 1], from[i + 2])
    shape.setIndex(kept)
    part.geometry = shape
  })
}
const bare = { top: '#010203', bottom: '#040506' }

function hairMap(seed: number, sheen = '#3a2b21') {
  return canvasMap(256, 256, c => {
    const s = random(seed)
    c.fillStyle = '#0c0908'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 1500; i++) {
      c.strokeStyle = s() < .85 ? '#1d1512' : sheen
      const x = s() * 256, y = s() * 256
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + s() * 6 - 3, y + 10 + s() * 50)
      c.stroke()
    }
  })
}

// A straight child's cut in the unposed head's space: a round crown, a ragged fringe over the brow and side locks to the jaw.
function bowl(crown: T.Vector3, rx: number, ry: number, rz: number, seed: number, sheen?: string, [from, full, brow]: number[] = [.34, .72, 1.17]) {
  const s = random(seed), sides = 72, rows = 16
  const shape = new T.SphereGeometry(1, sides, rows), p = shape.attributes.position, uv = shape.attributes.uv
  const jag = Array.from({ length: sides + 1 }, () => s())
  jag[sides] = jag[0]
  for (let j = 0; j <= rows; j++) for (let k = 0; k <= sides; k++) {
    const i = j * (sides + 1) + k
    // SphereGeometry: phi = PI * 1.5 is the face side, towards -Z.
    const phi = k / sides * Math.PI * 2, fz = Math.sin(phi), fx = -Math.cos(phi)
    const open = T.MathUtils.smoothstep(-fz, from, full)
    const end = T.MathUtils.lerp(2.35, brow, open) + (jag[k] - .5) * (open > .5 ? .18 : .12)
    const theta = j / rows * end, puff = 1 + .012 * Math.sin(phi * 23 + j) + (jag[(k * 7) % sides] - .5) * .02
    const down = Math.max(0, theta - Math.PI / 2)
    const out = Math.sin(Math.min(theta, Math.PI / 2)) * (1 - .12 * down) * puff
    p.setXYZ(i, crown.x + fx * out * rx, crown.y + (theta < Math.PI / 2 ? Math.cos(theta) * ry * puff : -down * ry * 1.05), crown.z + fz * out * rz)
    uv.setXY(i, k / sides * 3, 1 - j / rows)
  }
  shape.computeVertexNormals()
  return new T.Mesh(shape, new T.MeshStandardMaterial({ map: hairMap(seed, sheen), roughness: .7, side: T.DoubleSide }))
}

function makerFigure(g: T.Group) {
  const group = new T.Group()
  g.add(group)
  tag(group, 'shop-noodle-maker').userData.live = true
  const who = person('barber', bare), { limb, onHead } = cast3(g, group, who)
  strip(who, false)
  // Short dark hair under the cap, and a fuller face with jowls.
  who.model.traverse(part => {
    if (!(part instanceof T.Mesh) || !(part.material instanceof T.MeshPhysicalMaterial)) return
    if (part.material.side === T.DoubleSide) part.material.color.set('#4a4442')
    // The spare head has no face shapes, so find it by where it sits.
    if (!(part instanceof T.SkinnedMesh)) return
    part.geometry.computeBoundingBox()
    if (part.geometry.boundingBox!.min.y < 1.3 || part.geometry.attributes.position.count < 3000 || part.material.side !== T.FrontSide) return
    const shape = part.geometry.clone(), p = shape.attributes.position
    for (let i = 0; i < p.count; i++) {
      const jowl = Math.exp(-(((p.getY(i) - 1.5) / .045) ** 2))
      p.setX(i, p.getX(i) * (1 + .22 * jowl))
    }
    // A greying moustache, heavy brows, the lines from nose to mouth and under the eyes, painted on the head.
    if (part.material.map) {
      const tint = new Float32Array(p.count * 3)
      const mark = (x: number, y: number, z: number, cx: number, cy: number, w: number, h: number) => z < -.07 ? Math.exp(-(((Math.abs(x) - cx) / w) ** 4) - ((y - cy) / h) ** 4) : 0
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.abs(x)
        const hair = Math.max(mark(x, y, z, 0, 1.528 - .2 * ax, .033, .0075), .7 * mark(x, y, z, .031, 1.612, .022, .005))
        const line = Math.max(mark(x, y, z, .027 + (1.548 - y) * .45, 1.533, .0045, .022), .6 * mark(x, y, z, .031, 1.578, .016, .0035))
        const shade = 1 - .78 * hair - .3 * line * (1 - hair)
        tint.set([shade, shade * (1 - .03 * line), shade * (1 - .05 * line)], i * 3)
      }
      shape.setAttribute('color', new T.BufferAttribute(tint, 3))
      part.material.vertexColors = true
      // The soft fill has to take the paint too, or it washes it out.
      const skin = part.material, before = skin.onBeforeCompile, key = skin.customProgramCacheKey.bind(skin)
      skin.onBeforeCompile = (shader, renderer) => {
        before.call(skin, shader, renderer)
        shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb;')
      }
      skin.customProgramCacheKey = () => key() + 'painted'
    }
    // The bare shoulders under the head would poke out behind the loose collar.
    const from = shape.index!.array, kept: number[] = []
    for (let i = 0; i < from.length; i += 3)
      if (![0, 1, 2].some(k => p.getY(from[i + k]) < 1.5 && p.getZ(from[i + k]) > -.035)) kept.push(from[i], from[i + 1], from[i + 2])
    shape.setIndex(kept)
    part.geometry = shape
  })
  who.model.scale.setScalar(1.05)
  who.model.rotation.y = -1.74
  who.bones.torso.rotation.x = -.3
  who.bones.head.rotation.set(-.24, -.16, 0)
  mood(who, { blink: .45, frown: .25 })
  tan(who, '#dcae90', .2)
  group.updateMatrixWorld(true)
  who.bones.head.scale.set(1.14, 1.02, 1.07)
  who.model.position.add(at(627, 159, -1.42).sub(g.worldToLocal(who.bones.head.getWorldPosition(V(0, 0, 0)))))
  group.updateMatrixWorld(true)
  const right: [T.Vector3, T.Vector3, T.Vector3] = [at(622, 232, -1.29), at(690, 300, -1.2), at(755, 334, -1.27)]
  const left: [T.Vector3, T.Vector3, T.Vector3] = [at(645, 232, -1.57), at(680, 325, -1.6), at(738, 350, -1.45)]
  limb(['armR', 'elbowR', 'handR'], right, -.7)
  limb(['armL', 'elbowL', 'handL'], left, .7)
  for (const side of ['L', 'R'] as const) who.close(side, .55)

  const sew = sewing(), ahead = V(.99, 0, .14)
  const knit = jerseyMap('#a89078', 5, .5, 0)
  // A few broad smears where floury hands have wiped.
  const sheet = knit.image as HTMLCanvasElement, chalk = sheet.getContext('2d')!, spot = random(61)
  for (let i = 0; i < 18; i++) {
    chalk.save()
    chalk.translate(spot() * 512, spot() * 512)
    chalk.rotate(spot() * 3)
    chalk.scale(1, .35 + spot() * .3)
    const r = 34 + spot() * 60, smear = chalk.createRadialGradient(0, 0, 0, 0, 0, r)
    smear.addColorStop(0, '#ece4d478')
    smear.addColorStop(1, '#e9e0d000')
    chalk.fillStyle = smear
    chalk.fillRect(-r, -r, r * 2, r * 2)
    chalk.restore()
  }
  const jersey = stuff(knit, '#f2eee8', 1), rib = stuff(knit, '#d8d0c8', 1)
  const body = loft([
    span([561, 414], [670, 420], -1.43, .168),
    span([564, 385], [678, 388], -1.43, .164),
    span([555, 335], [691, 335], -1.43, .18),
    span([553, 282], [698, 276], -1.43, .2),
    span([559, 232], [697, 236], -1.43, .22),
    span([578, 199], [682, 207], -1.43, .175),
    span([601, 173], [666, 186], -1.43, .068),
  ], ahead, [
    [.14, 1.6, .03, .04, 1.4, .012], [.23, -1.8, -.05, .035, 1.2, .011], [.2, 0, .02, .03, 2.4, .008],
    [.3, 2.2, .09, .04, 1.3, .012], [.4, 1.4, .11, .035, .9, .01], [.55, 1.9, .14, .045, .8, .012],
    [.6, -2.4, -.06, .04, 1, .01], [.45, -1.3, -.1, .03, .9, .008], [.08, 3, 0, .03, 3, .007], [.72, -1.7, .16, .035, .9, .012], [.36, -2.6, -.1, .03, .9, .012],
  ].map(([a, b, c, d, e, f]) => [a, b, c, d, e, f * 1.6] as Crease), 64, 48, .86, .0022)
  sew.add(jersey, body.shape)
  // A thick neck, run from inside the collar up behind the ear so no gap shows from any side.
  sew.add(stuff(null, '#8d5c44', .8), loft([round(at(622, 200, -1.43), .074), round(at(630, 174, -1.43), .066), round(at(642, 152, -1.43), .056), round(at(652, 140, -1.43), .035)], ahead, [], 12, 24, 1).shape)
  sew.add(rib, cord(body.ring(.015), .006, true), cord(body.ring(1), .011, true))
  for (const [arm, side] of [[right, 1], [left, -1]] as const) {
    const [s, e, w] = arm
    const sleeve = loft([
      { c: s.clone().add(V(-.035, .045, .035 * -side)), w: .045, f: .05, b: .05 },
      round(s.clone(), .094),
      round(s.clone().lerp(e, .5), .08),
      round(e.clone().add(V(-.008, -.008, 0)), .072),
      round(e.clone().lerp(w, .45), .05),
      round(e.clone().lerp(w, .93), .035),
    ], V(0, 1, 0), [
      [.6, Math.PI, .02, .035, 1.3, .013], [.67, 0, .03, .025, 1.6, .012], [.55, .4, -.04, .03, 1.2, .01],
      [.74, -.8, .05, .025, 1.4, .008], [.82, .9, -.04, .022, 1.6, .006], [.3, 1.6 * side, .08, .04, 1, .009], [.42, -1, -.07, .03, 1.2, .008],
    ].map(([a, b, c, d, e, f]) => [a, b, c, d, e, f * 1.7] as Crease), 56, 28, 1, .0022)
    sew.add(jersey, sleeve.shape)
    sew.add(rib, cord(sleeve.ring(1), .006, true))
  }
  // The parcel under his hands, crumpled brown paper tied with straw string.
  const wrap = stuff(artMaterial('noodle-kraft').map!, '#e8d2ac', .8), straw = stuff(null, '#d8bc72')
  const middle = at(786, 374, -1.27)
  const parcel = new T.BoxGeometry(.2, .1, .17, 10, 6, 8), q = parcel.attributes.position, p = V(0, 0, 0)
  for (let i = 0; i < q.count; i++) {
    p.fromBufferAttribute(q, i)
    const soft = 1 - .14 * (p.x / .1) ** 2 * (p.z / .085) ** 2 - .1 * (p.y / .05) ** 2 * ((p.x / .1) ** 2 + (p.z / .085) ** 2) / 2
    const crumple = 1 + .05 * Math.sin(p.x * 90 + p.z * 41) * Math.sin(p.y * 120 + p.x * 33)
    q.setXYZ(i, p.x * soft * crumple, p.y * crumple, p.z * soft * crumple)
  }
  parcel.computeVertexNormals()
  sew.add(wrap, parcel.translate(middle.x, middle.y, middle.z))
  for (const dx of [-.045, .04]) sew.add(straw, cord([[0, .053, .086], [0, -.05, .086], [0, -.05, -.086], [0, .053, -.086]].map(([x, y, z]) => middle.clone().add(V(dx + x, y, z))), .003, true))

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
  const cloth = drill.clone()
  cloth.repeat.set(1.6, .8)
  const apron = stuff(cloth, '#e4dac8')
  const skirt = loft([
    span([548, 540], [670, 530], -1.43, .182),
    span([543, 470], [675, 468], -1.43, .196),
    span([547, 436], [678, 438], -1.43, .192),
    span([559, 408], [672, 414], -1.43, .175),
  ], ahead, [[.6, .9, .14, .05, 1, .024], [.45, 2, -.1, .05, 1, .02], [.75, 1.6, -.2, .035, .9, .018], [.3, .7, .18, .04, .9, .018], [.88, 1.2, .05, .03, 2, .012]], 44, 80, .86, .003, .017)
  sew.add(apron, skirt.shape)
  sew.add(tape, cord(skirt.ring(0), .004, true), cord(skirt.ring(.97), .009, true))
  // A soft patch pocket on the near hip, gaping a little at its mouth.
  const pouch = new T.PlaneGeometry(.11, .1, 8, 8), bag = pouch.attributes.position
  for (let i = 0; i < bag.count; i++) {
    const x = bag.getX(i), y = bag.getY(i)
    bag.setXYZ(i, x, y - (y > .04 ? .012 * (1 - (x / .055) ** 2) : 0), .016 * (1 - (x / .06) ** 2) * (.5 + y * 6) + .003 * Math.sin(x * 140 + y * 60))
  }
  pouch.computeVertexNormals()
  const hip = at(604, 464, -1.212)
  sew.add(apron, pouch.translate(hip.x, hip.y, hip.z))
  sew.add(tape, cord([-.053, -.02, .02, .053].map(x => hip.clone().add(V(x, .037 - .01 * (1 - (x / .055) ** 2), .017 * (1 - (x / .06) ** 2) * .75))), .0028))
  const knot = at(622, 408, -1.25)
  sew.add(tape, cord([knot, knot.clone().add(V(.014, -.055, .012)), knot.clone().add(V(.01, -.125, .012))], .005),
    cord([knot, knot.clone().add(V(-.01, -.05, .016)), knot.clone().add(V(-.022, -.1, .012))], .005), painted(new T.SphereGeometry(.013, 8, 6).translate(knot.x, knot.y, knot.z)))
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
    c.fillStyle = '#5c595c'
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
  const wool = stuff(felt, '#b6b2b0')
  const cap = new T.Group(), sewn = sewing()
  const top = loft([
    { c: V(0, 1.636, .004), w: .093, f: .1, b: .104 },
    { c: V(0, 1.67, -.008), w: .11, f: .126, b: .116 },
    { c: V(0, 1.706, -.016), w: .103, f: .122, b: .103 },
    { c: V(0, 1.732, -.012), w: .074, f: .092, b: .074 },
    { c: V(0, 1.742, -.008), w: .004, f: .004, b: .004 },
  ], V(0, 0, -1), [[.35, 0, 0, .09, 1.2, .007], [.55, 2, .1, .08, .9, .006]], 16, 32, 1)
  sewn.add(wool, top.shape, cord(top.ring(0), .006, true))
  const peak = new T.CylinderGeometry(.072, .072, .012, 24, 1, false, Math.PI / 2, Math.PI).scale(1, 1, .82).rotateX(-.2).translate(0, 1.652, -.092)
  sewn.add(wool, peak)
  // Cigarette and a thin moustache.
  const paper = stuff(null, '#eae6da'), tip = stuff(null, '#8a7a6a')
  const smoke = (from: T.Vector3, to: T.Vector3, radius: number) => cord([from, from.clone().lerp(to, .5), to], radius)
  sewn.add(paper, smoke(V(.014, 1.52, -.116), V(.022, 1.522, -.168), .0046))
  sewn.add(tip, smoke(V(.022, 1.522, -.168), V(.0232, 1.5222, -.176), .0046))
  sewn.done(cap)
  cap.position.set(0, -.007, .006)
  cap.scale.setScalar(.99)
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
  who.model.position.add(at(358, 311, -2.05).sub(g.worldToLocal(who.bones.head.getWorldPosition(V(0, 0, 0)))))
  group.updateMatrixWorld(true)
  const near: [T.Vector3, T.Vector3, T.Vector3] = [at(368, 332, -1.95), at(350, 372, -1.86), at(319, 374, -1.86)]
  const far: [T.Vector3, T.Vector3, T.Vector3] = [at(353, 327, -2.14), at(337, 355, -2.12), at(314, 350, -2.0)]
  limb(['armL', 'elbowL', 'handL'], near, -1.2)
  limb(['armR', 'elbowR', 'handR'], far, 1.2)
  for (const side of ['L', 'R'] as const) who.close(side, .4)
  const legs: [T.Vector3, T.Vector3, T.Vector3][] = [
    [at(376, 398, -1.99), at(368, 452, -1.99), V(at(372, 510, -1.99).x, .06, -1.99)],
    [at(368, 398, -2.12), at(356, 450, -2.12), V(at(358, 505, -2.12).x, .06, -2.12)],
  ]
  limb(['hipL', 'kneeL', 'ankleL'], legs[0])
  limb(['hipR', 'kneeR', 'ankleR'], legs[1])

  const sew = sewing(), ahead = V(-.95, 0, -.31)
  const mustard = stuff(jerseyMap('#9f7f48', 8, 3.4)), cream = stuff(jerseyMap('#ddd2b4', 9))
  const body = loft([
    span([355, 391], [394, 386], -2.05, .1),
    span([350, 366], [393, 360], -2.05, .1),
    span([340, 340], [388, 332], -2.05, .122),
    span([338, 322], [374, 313], -2.05, .112),
    span([338, 313], [356, 305], -2.05, .042),
  ], ahead, [[.17, Math.PI, .03, .045, 1.8, .018], [.3, 2.2, .1, .05, 1.2, .017], [.5, -2.3, -.09, .05, 1, .015], [.12, 0, 0, .04, 3, .012], [.36, Math.PI, -.08, .04, 1.2, .012]], 44, 32, .86, .0035)
  sew.add(mustard, body.shape)
  // The ribbed welt and collar in cream.
  const welt = loft([span([356, 394], [394, 389], -2.05, .104), span([353, 381], [395, 376], -2.05, .106)], ahead, [], 3, 28)
  sew.add(cream, welt.shape, cord(body.ring(.97), .011, true))
  sew.add(mustard, cord(body.line(Math.PI / 2, .15, .7), .002), cord(body.line(-Math.PI / 2, .15, .7), .002))
  for (const [s, e, w] of [near, far]) {
    const sleeve = loft([
      round(s.clone().add(V(.02, .025, 0)), .032), round(s, .056), round(s.clone().lerp(e, .55), .047), round(e, .043), round(e.clone().lerp(w, .55), .035), round(e.clone().lerp(w, .93), .025),
    ], V(0, 1, 0), [[.5, 0, .03, .028, 1.6, .014], [.58, Math.PI, .02, .03, 1.4, .014], [.66, 0, .03, .03, 1.5, .012], [.8, 1, -.04, .03, 1.4, .008]], 36, 18, 1, .003)
    sew.add(mustard, sleeve.shape)
    sew.add(cream, cord(sleeve.ring(1), .006, true))
  }
  const stripes = canvasMap(128, 256, c => {
    c.fillStyle = '#1a1e2c'
    c.fillRect(0, 0, 128, 256)
    for (let y = 4; y < 256; y += 15) {
      c.fillStyle = '#596274'
      c.fillRect(0, y, 128, 3)
    }
    const s = random(12)
    for (let i = 0; i < 1100; i++) {
      c.fillStyle = s() < .5 ? '#0a0c1440' : '#c8c4b830'
      c.fillRect(s() * 128, s() * 256, 1 + s() * 5, 1 + s() * 3)
    }
  })
  const navy = stuff(stripes)
  const seat = loft([span([360, 424], [390, 424], -2.05, .09), span([354, 407], [396, 404], -2.05, .11), span([355, 394], [393, 389], -2.05, .097)], ahead, [], 10, 24)
  sew.add(navy, seat.shape)
  const rubber = stuff(null, '#9a5f4c', .8), strap = stuff(null, '#4a2c26', .8)
  const flesh = stuff(null, '#9c6a4c', .75)
  sew.add(flesh, loft([span([359, 399], [391, 394], -2.05, .09), span([356, 390], [393, 385], -2.05, .092)], ahead, [], 3, 24).shape)
  for (const [hip, knee, ankle] of legs) {
    const hem = knee.clone().lerp(ankle, .55)
    const leg = loft([round(hem, .034), round(knee, .044), round(knee.clone().lerp(hip, .55), .054), round(hip, .062)], ahead,
      [[.12, 0, .03, .03, 3, .006], [.42, Math.PI, .03, .045, 1.3, .008], [.7, .5, -.1, .05, 1, .006]], 30, 18, 1, .0025)
    sew.add(navy, leg.shape)
    sew.add(navy, cord(leg.ring(0), .004, true))
    const sole = V(ankle.x - .035, .014, ankle.z - .012)
    sew.add(flesh, loft([round(ankle.clone().add(V(0, -.012, 0)), .021), round(ankle.clone().lerp(hem, .5), .027), round(hem.clone().add(V(0, .02, 0)), .03)], ahead, [], 8, 14, 1).shape)
    sew.add(flesh, new T.SphereGeometry(1, 12, 8).scale(.07, .022, .033).rotateY(-.33).translate(sole.x + .006, .038, sole.z))
    sew.add(rubber, new T.SphereGeometry(1, 16, 8).scale(.085, .014, .043).rotateY(-.33).translate(sole.x, sole.y, sole.z))
    sew.add(strap, cord([V(sole.x - .055, .024, sole.z - .018), V(sole.x - .018, .062, sole.z - .006), V(sole.x + .016, .03, sole.z + .034)], .005))
  }
  sew.done(group)
  onHead(bowl(V(0, 1.232, .012), .096, .1, .102, 57, '#7a5c44', [.34, .72, 1.27]))
}

function childFigure(g: T.Group) {
  const group = new T.Group()
  g.add(group)
  tag(group, 'shop-noodle-child').userData.live = true
  const who = person('mei', bare), { limb, onHead } = cast3(g, group, who)
  strip(who, true)
  // Round cheeks and a short chin.
  who.model.traverse(part => {
    if (!(part instanceof T.SkinnedMesh) || !part.morphTargetDictionary) return
    const shape = part.geometry.clone(), p = shape.attributes.position
    for (let i = 0; i < p.count; i++) {
      const cheek = Math.exp(-(((p.getY(i) - 1.155) / .042) ** 2))
      p.setX(i, p.getX(i) * (1 + .2 * cheek))
      // Larger eyes, as a small child has.
      for (const x of [-.03, .03]) {
        const near = Math.exp(-(((p.getX(i) - x) / .018) ** 2) - ((p.getY(i) - 1.205) / .014) ** 2)
        if (p.getZ(i) < -.01) {
          p.setX(i, p.getX(i) + (p.getX(i) - x) * .18 * near)
          p.setY(i, p.getY(i) + (p.getY(i) - 1.205) * .28 * near)
        }
      }
      if (p.getY(i) < 1.17) p.setY(i, 1.17 - (1.17 - p.getY(i)) * .9)
    }
    part.geometry = shape
  })
  who.model.scale.setScalar(.8)
  who.bones.head.scale.set(1.34, 1.2, 1.24)
  mood(who, { pp: .3, frown: .3 })
  tan(who, '#fff2e6')
  who.model.rotation.y = 2.55
  who.bones.head.rotation.set(-.3, .36, -.1)
  group.updateMatrixWorld(true)
  who.model.position.add(at(490, 418, -1.0).sub(g.worldToLocal(who.bones.head.getWorldPosition(V(0, 0, 0)))))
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
    const dirt = random(91)
    for (let i = 0; i < 70; i++) {
      const x = dirt() * 512, y = dirt() * 512, r = 8 + dirt() * 40, g = c.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, i % 3 ? '#1c0f0850' : '#e8dcc030')
      g.addColorStop(1, '#1c0f0800')
      c.fillStyle = g
      c.fillRect(x - r, y - r, r * 2, r * 2)
    }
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
    fill(c, ochre, [0, 270, 150, 170, 256, 80, 256, 512, 0, 512])
    fill(c, ochre, [256, 80, 360, 140, 512, 120, 512, 512, 256, 512])
    // The slant pocket with a short red placket.
    fill(c, red, [150, 340, 178, 334, 138, 450, 112, 448])
    c.strokeStyle = '#33110c'
    c.lineWidth = 4
    c.beginPath()
    c.moveTo(178, 334)
    c.lineTo(138, 450)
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
  const coat = stuff(front), sleeveCloth = stuff(arm), trim = stuff(null, '#8e1f17'), zip = stuff(null, '#b99a94', .5), white = stuff(null, '#bdb3a4')
  const body = loft([
    span([407, 622], [501, 634], -1.02, .092),
    span([401, 606], [508, 616], -1.02, .108),
    span([410, 560], [518, 562], -1.02, .11),
    span([421, 512], [536, 506], -1.02, .112),
    span([436, 478], [542, 470], -1.02, .1),
    span([456, 462], [512, 450], -1.02, .045),
  ], ahead, [[.14, .6, .04, .03, 1.5, .009], [.2, -1.6, -.05, .03, 1.2, .009], [.34, .3, .09, .04, 1, .008], [.5, 1.7, -.06, .04, 1, .009], [.6, -1.2, .1, .035, 1, .007], [.09, 0, 0, .025, 3.2, .016], [.27, -.6, -.1, .03, 1.2, .012], [.42, 1, .08, .03, 1.2, .012]].map(([a, b, c, d, e, f]) => [a, b, c, d, e, f * 1.5] as Crease), 56, 48, .86, .0032)
  sew.add(coat, body.shape)
  sew.add(zip, cord(body.line(0, .1, .97, .003), .0028))
  sew.add(trim, cord(body.line(Math.PI / 2, .1, .7), .002), cord(body.line(-Math.PI / 2, .1, .7), .002))
  // The collar lies open in two pointed flaps beside the zip, over a low band.
  const collar = loft([span([450, 468], [508, 462], -1.02, .06), span([456, 450], [518, 440], -1.02, .056)], ahead, [], 5, 30, 1)
  sew.add(trim, collar.shape, cord(collar.ring(1), .004, true))
  const zipTop = body.line(0, .8, .93, .012), neckline = zipTop[zipTop.length - 1]
  for (const side of [-1, 1]) {
    const flap = new T.BufferGeometry()
    const corner = (u: number, v: number, out: number) => at(u, v, -1.02).addScaledVector(ahead, out)
    const p = [neckline, corner(478 + side * 6, 455, .062), corner(478 + side * 24, 458, .06), corner(478 + side * 22, 481, .092)]
    flap.setAttribute('position', new T.Float32BufferAttribute(p.flatMap(q => q.toArray()), 3))
    flap.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 0, 1, 1, 1, 1, 0], 2))
    flap.setIndex([0, 1, 2, 0, 2, 3])
    flap.computeVertexNormals()
    sew.add(trim, flap)
    sew.add(zip, cord([p[0], p[3], p[2]], .0022))
  }
  for (const [s, e, w] of [out, back]) {
    const sleeve = loft([
      round(s.clone().lerp(e, -.18).add(V(0, .006, 0)), .03), round(s, .058), round(s.clone().lerp(e, .55), .051), round(e, .046), round(e.clone().lerp(w, .55), .039), round(e.clone().lerp(w, .94), .025),
    ], V(0, 0, 1), [[.56, 0, .03, .025, 1.6, .009], [.63, Math.PI, .02, .03, 1.4, .008], [.72, .7, -.05, .022, 1.5, .006], [.85, -.5, .04, .02, 1.8, .006], [.25, 1, .06, .04, 1, .005]].map(([a, b, c, d, e, f]) => [a, b, c, d, e, f * 1.5] as Crease), 48, 22, 1, .0028)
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
  onHead(bowl(V(0, 1.232, .012), .096, .104, .104, 19))
}

export function cast(g: T.Group) {
  g.updateMatrixWorld(true)
  makerFigure(g)
  helperFigure(g)
  childFigure(g)
}
