// What stands and hangs against each wall of the stair well, storey by storey. Which things a household left where is
// inferred. All lit live: it was added after the floors were baked.
import * as T from 'three'
import { tag } from '../../../../../engine/tag'
import { random, rod, wire } from '../../../../../engine/objects'
import { paintedMap } from '../../../../materials/painted'
import { aged } from '../../../../materials/oxidation'
import { canvasMap } from '../../../../materials/canvas-map'
import { wallFinish } from '../../../../materials/wall-finish'
import { brushedNumber } from '../../../../components/signs/brushed-number'
import { broom } from '../../../../components/household/broom'
import { mop } from '../../../../components/household/balcony-things'
import { pail } from '../../../../components/household/pail'
import { refuseSack } from '../../../../components/props/street-litter'
import { VENT_CELL, ventScreen, ventSill } from '../../../../components/architecture/vent-block'
import { doorShrine } from '../../../../components/household/shrine/door-god'
import { cockle, loosen, pasteSmear } from '../../../../components/signs/pasted-paper'
import { hideFromBake } from './stair-upper'
import { fitted } from './layout'
import { floorY, inner, stair, top } from './plan'

/** The storeys whose stair is dressed. The bare building of the phones keeps its upper floors empty. */
const storeys = () => Array.from({ length: fitted.rooms ? top - 1 : 3 }, (_, i) => i + 1)

// Soft dark under a thing standing on the floor.
let soft: T.MeshBasicMaterial | undefined
function contact(g: T.Object3D, x: number, y: number, z: number, wide: number, deep = wide) {
  soft ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: canvasMap(64, 64, c => {
    const dark = c.createRadialGradient(32, 32, 3, 32, 32, 32)
    dark.addColorStop(0, 'rgba(6,4,2,.75)')
    dark.addColorStop(1, 'rgba(6,4,2,0)')
    c.fillStyle = dark
    c.fillRect(0, 0, 64, 64)
  }) })
  const mark = new T.Mesh(new T.PlaneGeometry(wide, deep).rotateX(-Math.PI / 2), soft)
  mark.position.set(x, y + .004, z)
  g.add(mark)
}

// Water off a window sill: brown runs of uneven length with a dark mouldy head.
const runs = new Map<number, T.MeshBasicMaterial>()
function sillRuns(seed: number) {
  let found = runs.get(seed)
  if (!found) runs.set(seed, found = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: canvasMap(256, 256, c => {
    const r = random(611 + seed)
    for (let i = 0; i < 46; i++) {
      const x = 20 + r() * 216, long = 30 + r() ** 2 * 215, wide = 1 + r() * r() * 11
      const run = c.createLinearGradient(0, 0, 0, long)
      run.addColorStop(0, `rgba(48,34,16,${.25 + r() * .35})`)
      run.addColorStop(1, 'rgba(70,50,24,0)')
      c.fillStyle = run
      c.fillRect(x, 0, wide, long)
    }
    for (let i = 0; i < 260; i++) {
      c.fillStyle = `rgba(16,20,12,${.15 + r() * .4})`
      c.beginPath()
      c.arc(14 + r() * 228, r() ** 3 * 46, .6 + r() * 3.2, 0, 7)
      c.fill()
    }
  }) }))
  return found
}

// The landing's street-side wall: stains under the window, the broom corner to its north and, south of it, the earth
// god of the door on every other floor.
function eastWall(g: T.Group, n: number) {
  const y = floorY(n), face = inner.east
  const stain = new T.Mesh(new T.PlaneGeometry(.98, .92), sillRuns(n % 3))
  stain.position.set(face - .003, y + .5, -3.15)
  stain.rotation.y = -Math.PI / 2
  g.add(stain)
  const stand = (thing: T.Object3D, x: number, z: number, turn = 0, shade = .34) => {
    thing.position.set(x, y + .002, z)
    thing.rotation.y = turn
    g.add(thing)
    contact(g, x, y, z, shade)
  }
  const kind = n % 4
  // The broom's own handle leans a little to +x; a touch more rests it on the wall.
  if (kind === 0 || kind === 3) {
    const sweep = broom(79 + n, n > 4 ? 'twig' : 'grass')
    sweep.rotation.z = -.085
    stand(sweep, face - .235, -3.93)
  }
  if (kind === 1) {
    const wet = mop(8 + n)
    wet.rotation.z = -.2
    stand(wet, face - .22, -3.78, 0, .12)
    stand(pail(n > 5 ? '#a8382c' : '#4f8a68', .13, .24), face - .19, -3.99, -.6)
  }
  if (kind === 2) stand(refuseSack(n), face - .27, -3.86, n * 1.7, .55)
  if (kind === 3) stand(pail('#7a7f86', .11, .2), face - .15, -3.72, 2.4, .26)
  if (n % 2 === 0) {
    const shrine = doorShrine(n)
    shrine.position.set(face, y + .002, -2.43)
    shrine.rotation.y = -Math.PI / 2
    g.add(shrine)
    contact(g, face - .07, y, -2.43, .16, .3)
  }
}

// One cell of the sheet of painted signs (4 across, 3 down), 'wide' metres square, flat on the north wall.
let paintwork: T.MeshStandardMaterial | undefined
function sign(cell: number, wide: number) {
  paintwork ??= new T.MeshStandardMaterial({ map: paintedMap('stairsigns', 'color'), transparent: true, depthWrite: false,
    roughness: .65, polygonOffset: true, polygonOffsetFactor: -3 })
  const geometry = new T.PlaneGeometry(wide, wide), uv = geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (cell % 4 + uv.getX(i)) / 4, (2 - Math.floor(cell / 4) + uv.getY(i)) / 3)
  return new T.Mesh(geometry, paintwork)
}

// Where shoulders and hands brush the narrow flight's wall: a greasy band, broken and darkest in its middle.
let greasy: T.MeshBasicMaterial | undefined
function rubBand(length: number) {
  greasy ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: canvasMap(512, 128, c => {
    const r = random(917)
    for (let i = 0; i < 900; i++) {
      const x = 14 + r() * 484, y = 64 + (r() - .5) * r() * 110
      c.fillStyle = `rgba(30,20,8,${.03 + r() * .09})`
      c.beginPath()
      c.ellipse(x, y, 3 + r() * 16, 1 + r() * 5, (r() - .5) * .5, 0, 7)
      c.fill()
    }
  }) })
  return new T.Mesh(new T.PlaneGeometry(length, .42), greasy)
}

// The grease band beside the north flight, where the hand not on the rail and the shoulder above it find the wall:
// a brown cloud, clusters of finger marks, long drags up the slope and pale gouges from loads carried past. It is
// smoother than the render round it, so the stair lamps raise a dull shine on it.
let polished: T.MeshStandardMaterial | undefined
function handRub(length: number) {
  polished ??= new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .34, envMapIntensity: .2,
    polygonOffset: true, polygonOffsetFactor: -2, map: canvasMap(1024, 200, c => {
      const r = random(1931)
      const dab = (x: number, y: number, wide: number, high: number, turn: number, style: string) => {
        c.fillStyle = style
        c.beginPath()
        c.ellipse(x, y, wide, high, turn, 0, 7)
        c.fill()
      }
      // The height of the band's middle wanders as people of different sizes pass.
      const middle = (x: number) => 104 + 11 * Math.sin(x * .011) + 6 * Math.sin(x * .037 + 2)
      for (let i = 0; i < 190; i++) {
        const x = 30 + r() * 964, y = middle(x) + (r() - .5) * 68, far = 14 + r() * 34
        const soft = c.createRadialGradient(x, y, 0, x, y, far)
        soft.addColorStop(0, `rgba(44,28,12,${.1 + r() * .13})`)
        soft.addColorStop(1, 'rgba(44,28,12,0)')
        c.fillStyle = soft
        c.fillRect(x - far, y - far, far * 2, far * 2)
      }
      for (let i = 0; i < 1500; i++) {
        const x = 20 + r() * 984
        dab(x, middle(x) + (r() - .5) * r() * 150, 1 + r() * 4, .6 + r() * 2.2, (r() - .5) * .6, `rgba(30,19,8,${.06 + r() * .2})`)
      }
      // Fingers trailed along the wall: three or four side by side.
      for (let i = 0; i < 70; i++) {
        const x = 30 + r() * 900, y = middle(x) + (r() - .5) * 56, long = 14 + r() * r() * 90, tilt = (r() - .5) * .22
        c.strokeStyle = `rgba(32,20,8,${.1 + r() * .16})`
        c.lineCap = 'round'
        for (let k = 0; k < 3 + (i % 2); k++) {
          c.lineWidth = 2.5 + r() * 3
          c.beginPath()
          c.moveTo(x + r() * 8, y + k * 7)
          c.quadraticCurveTo(x + long * .5, y + k * 7 + tilt * long * .2, x + long * (.8 + r() * .2), y + k * 7 + tilt * long)
          c.stroke()
        }
      }
      // Gouges through the grime to the pale render.
      for (let i = 0; i < 34; i++) {
        const x = 40 + r() * 940, y = middle(x) + (r() - .5) * 90
        c.strokeStyle = `rgba(196,184,156,${.25 + r() * .4})`
        c.lineWidth = .7 + r() * 1.4
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(x + 6 + r() * r() * 70, y + (r() - .5) * 12)
        c.stroke()
      }
      // It thins away at both ends.
      c.globalCompositeOperation = 'destination-out'
      for (const [from, to] of [[0, 110], [1024, 900]]) {
        const fade = c.createLinearGradient(from, 0, to, 0)
        fade.addColorStop(0, '#000')
        fade.addColorStop(1, 'rgba(0,0,0,0)')
        c.fillStyle = fade
        c.fillRect(Math.min(from, to), 0, Math.abs(to - from), 200)
      }
      c.globalCompositeOperation = 'source-over'
    }) })
  return new T.Mesh(new T.PlaneGeometry(length, .5), polished)
}

/** Where the clips of the k-th raking pipe stand, as x in the building. */
const clipPlaces = (k: number) => {
  const places: number[] = []
  for (let x = stair.turn + .45 + k * .07; x < stair.entry - .3; x += .62) places.push(x)
  return places
}
const pipeRadii = [.021, .012, .016]
const pipeHeight = (k: number) => 1.34 + k * .085

// The dirt and shade the raking pipes keep on the wall under them, and the rust that has wept from each clip. The
// sheet lies along the slope, so straight down is drawn leaning by that angle.
const shades = new Map<number, T.MeshBasicMaterial>()
function pipeShade(count: number, slope: number, length: number) {
  let found = shades.get(count)
  if (!found) shades.set(count, found = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: canvasMap(1024, 192, c => {
    const r = random(733 + count)
    const across = 1024 / length, up = 192 / .46, middle = (stair.entry + stair.turn) / 2
    for (let k = 0; k < count; k++) {
      const dv = pipeHeight(k) - 1.32, y = 96 - Math.cos(slope) * dv * up + pipeRadii[k] * up
      const soft = c.createLinearGradient(0, y - 8, 0, y + 16)
      soft.addColorStop(0, 'rgba(20,14,8,0)')
      soft.addColorStop(.35, 'rgba(20,14,8,.42)')
      soft.addColorStop(1, 'rgba(20,14,8,0)')
      c.fillStyle = soft
      c.fillRect(34, y - 8, 956, 24)
      for (const x of clipPlaces(k)) {
        const u = 512 + ((x - middle) / Math.cos(slope) - Math.sin(slope) * dv) * across
        for (let i = 0; i < 7; i++) {
          const from = u + (r() - .5) * 14, long = 12 + r() ** 2 * 62
          const run = c.createLinearGradient(from, y, from + Math.sin(slope) * long, y + Math.cos(slope) * long)
          run.addColorStop(0, `rgba(112,52,16,${.3 + r() * .35})`)
          run.addColorStop(1, 'rgba(112,52,16,0)')
          c.strokeStyle = run
          c.lineWidth = 1 + r() * 3.5
          c.beginPath()
          c.moveTo(from, y - 4)
          c.lineTo(from + Math.sin(slope) * long, y + Math.cos(slope) * long)
          c.stroke()
        }
      }
    }
  }) }))
  return new T.Mesh(new T.PlaneGeometry(length, .46), found)
}

const greyPlastic = new Map<string, T.MeshStandardMaterial>()

// The long wall beside the first flight of each storey: services raking up with the steps, the rub of passing people,
// the storey painted by the landing and, here and there, a warning.
function northWall(g: T.Group, n: number) {
  const y = floorY(n), h = floorY(n + 1) - y, face = inner.north
  // The nosing line of the flight, as far as the half landing.
  const run = stair.entry - stair.turn, slope = Math.atan2(h / 2, run), length = Math.hypot(run, h / 2)
  const along = (x: number, above: number) => y + (stair.entry - x) / run * h / 2 + above
  const middle = (stair.entry + stair.turn) / 2
  const raking = (mesh: T.Mesh, above: number, out: number) => {
    mesh.position.set(middle, along(middle, above), face + out)
    mesh.rotation.z = -slope
    g.add(mesh)
  }
  // Under the bills' lowest scraps (stair-bills.ts), which begin 2.4 mm out.
  raking(handRub(length + .1), 1.0, .0012)
  // The first floor already has its writing and its own pipes there.
  if (n === 1) return
  const number = brushedNumber(n + '/F', 40 + n)
  number.position.set(-2.06 - (n % 3) * .07, y + 1.52, face + .004)
  number.rotation.z = (n % 3 - 1) * .03
  g.add(number)
  if (n % 3 === 0) {
    const warning = sign(9 + n / 3 % 2, .52)
    warning.position.set(-3.6, along(-3.6, .97), face + .007)
    g.add(warning)
  }
  const iron = aged('#4a463c'), galvanised = aged('#7d8078'), tone = n % 2 ? '#5e6b70' : '#8a8577'
  if (!greyPlastic.has(tone)) greyPlastic.set(tone, new T.MeshStandardMaterial({ color: tone, roughness: .55 }))
  const plastic = greyPlastic.get(tone)!
  const part = (geometry: T.BufferGeometry, material: T.Material, x: number, at: number, z: number) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, at, z)
    g.add(mesh)
    return mesh
  }
  const downhill = new T.Vector3(Math.cos(slope), -Math.sin(slope), 0), count = 2 + (n + 1) % 2
  // Short of the half landing, where the pipes go into the wall.
  raking(pipeShade(count, slope, length - .4), 1.32, .0045)
  // Two or three pipes of odd sizes, held off the wall on clips. Each comes out of the wall by the half landing and
  // bends down into the floor past the foot of the flight, the higher ones further out so that none crosses another.
  for (const [k, radius] of pipeRadii.slice(0, count).entries()) {
    const above = pipeHeight(k), z = face + radius + .03, finish = [galvanised, iron, plastic][(k + n) % 3]
    const on = (x: number, out = z) => new T.Vector3(x, along(x, above), out)
    const top = stair.turn + .1, drop = stair.entry + .06 + k * .065, bend = .05
    const corner = on(drop), before = corner.clone().addScaledVector(downhill, -bend), after = new T.Vector3(drop, corner.y - bend, z)
    const foot = new T.Vector3(drop, y + .004, z)
    const path = new T.CurvePath<T.Vector3>()
    path.add(new T.QuadraticBezierCurve3(on(top, face + .001), on(top), on(top + .045)))
    path.add(new T.LineCurve3(on(top + .045), before))
    path.add(new T.QuadraticBezierCurve3(before, corner, after))
    path.add(new T.LineCurve3(after, foot))
    const long = path.getLength(), tube = new T.TubeGeometry(path, 120, radius, 10)
    const uv = tube.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * long / .9, uv.getY(i) * radius * 7)
    part(tube, finish, 0, 0, 0)
    // Screwed sockets: either side of the lower bend and where two lengths join.
    const socket = (a: T.Vector3, b: T.Vector3) => rod(g, a.toArray(), b.toArray(), radius + .003, iron, 12)
    socket(before.clone().addScaledVector(downhill, -.032), before)
    socket(after, new T.Vector3(drop, after.y - .032, z))
    const join = on(stair.turn + .8 + k * .25)
    socket(join.clone().addScaledVector(downhill, -.022), join.clone().addScaledVector(downhill, .022))
    // Mortar made good round each hole.
    part(new T.TorusGeometry(radius + .007, .006, 6, 14), wallFinish('cement', 92, '#8d877a', .2), top, along(top, above), face + .0112)
    part(new T.TorusGeometry(radius + .007, .006, 6, 14).rotateX(Math.PI / 2), wallFinish('cement', 92, '#77736a', .2), drop, y + .011, z)
    // Each clip: a strap round the pipe on a stud, screwed to the wall through a small plate.
    const clips = clipPlaces(k).map(x => on(x))
    clips.push(new T.Vector3(drop, y + .62, z))
    for (const [i, at] of clips.entries()) {
      const upright = i === clips.length - 1, axis = upright ? new T.Vector3(0, -1, 0) : downhill
      const turn = upright ? -Math.PI / 2 : -slope, side = [-Math.sin(turn), Math.cos(turn)]
      part(new T.TorusGeometry(radius + .0022, .0018, 6, 20), iron, at.x, at.y, at.z).quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), axis)
      part(new T.BoxGeometry(.02, .03, .003), iron, at.x, at.y, face + .009).rotation.z = turn
      // Stud and screw heads seat a little into the plate, so no end lies on its face.
      rod(g, [at.x, at.y, face + .01], [at.x, at.y, at.z - radius - .0022], .0045, iron, 8)
      for (const s of [-.01, .01]) rod(g, [at.x + side[0] * s, at.y + side[1] * s, face + .01], [at.x + side[0] * s, at.y + side[1] * s, face + .0128], .0028, iron, 6)
    }
  }
  // A telephone or aerial lead above them, sagging between its staples.
  const lead: [number, number, number][] = []
  for (let i = 0; i <= 10; i++) {
    const x = stair.entry - .05 - i * (run - .1) / 10
    lead.push([x, along(x, 1.68 - (i % 2) * (.035 + (i + n) % 3 * .012)), face + .012])
  }
  wire(g, lead, .0045, n % 2 ? '#1a1816' : '#77756a')
  for (let i = 0; i <= 10; i += 2) {
    const [x, at, z] = lead[i]
    part(new T.TorusGeometry(.0066, .0012, 4, 10, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2 - slope), iron, x, at, z)
    for (const s of [-.0066, .0066]) rod(g, [x + Math.sin(slope) * s, at + Math.cos(slope) * s, face + .001], [x + Math.sin(slope) * s, at + Math.cos(slope) * s, z], .0012, iron, 5)
  }
}

// Pasted paper cut from a painted sheet: 'from' to 'to' is the part of the sheet's width it takes.
const sheets = new Map<string, T.MeshStandardMaterial>()
function pasted(name: 'stairbills' | 'doorluck', wide: number, high: number, from: number, to: number, seed: number, old = false) {
  const key = name + old
  let material = sheets.get(key)
  if (!material) {
    material = new T.MeshStandardMaterial({ map: paintedMap(name, 'color'), color: old ? '#b5a88e' : '#ffffff', alphaTest: .5, roughness: .92 })
    // Handbills cockle as the paste dries. The bump picture is one bill wide, and the sheet holds three.
    if (name === 'stairbills') {
      material.bumpMap = cockle(384, 29)
      material.bumpMap.repeat.set(3, 1)
      material.bumpScale = .8
    }
    sheets.set(key, material)
  }
  const geometry = new T.PlaneGeometry(wide, high, 10, 14), at = geometry.attributes.position, uv = geometry.attributes.uv
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i) / wide, y = at.getY(i) / high
    // Paste ridges, and one foot corner come away from the plaster.
    at.setZ(i, .0012 * (1 + Math.sin(x * 31 + y * 17 + seed)) + .016 * Math.max(0, (seed % 2 ? x : -x) - y - .65))
    uv.setX(i, from + uv.getX(i) * (to - from))
  }
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, material)
}

// The wall beside the second flight of each storey and round its door: the rub of shoulders, layers of handbills, and
// over the door the household's paper for safe going out and coming in.
function southWall(g: T.Group, n: number) {
  const y = floorY(n), h = floorY(n + 1) - y, face = stair.south
  const run = stair.entry - stair.turn, slope = Math.atan2(h / 2, run), length = Math.hypot(run, h / 2)
  const along = (x: number, above: number) => y + h / 2 + (x - stair.turn) / run * h / 2 + above
  const flat = (thing: T.Object3D, x: number, at: number, out: number, tilt: number) => {
    thing.position.set(x, at, face - out)
    thing.rotation.set(0, Math.PI, tilt)
    g.add(thing)
  }
  const middle = (stair.entry + stair.turn) / 2
  // Turned to face north, so the slope's sign turns with it.
  flat(rubBand(length + .1), middle, along(middle, 1.0), .003, -slope)
  const r = random(331 + n * 17), count = 1 + (n * 7) % 4
  let x = stair.turn + .3 + r() * .5
  const bills: { kind: number, x: number, above: number, tilt: number, layer: number }[] = []
  for (let i = 0; i < count && x < stair.entry - .25; i++) {
    const kind = Math.floor(r() * 3), above = 1.28 + r() * .22, tilt = (r() - .5) * .14, last = bills.at(-1)
    // A bill that laps the one before it is pasted over it.
    bills.push({ kind, x, above, tilt, layer: last && x - last.x < .28 ? last.layer + 1 : 0 })
    x += .17 + r() * .42
  }
  bills.forEach((bill, i) => {
    const covered = bills[i + 1]?.layer > 0, seed = n * 5 + i
    const paper = pasted('stairbills', .25, .375, bill.kind / 3, (bill.kind + 1) / 3, seed, covered || seed % 4 === 0)
    // Cockled, one corner come unstuck with its shade on the wall; a covered bill is brushed nearly flat.
    loosen(paper, 53 + seed, covered ? .003 : .016)
    pasteSmear(paper, .25, .375, seed)
    flat(paper, bill.x, along(bill.x, bill.above), .0055 + bill.layer * .0055, bill.tilt)
  })
  // The ground floor's door is the street door.
  if (n) flat(pasted('doorluck', .48, .12, 0, 1, n), -2.2 + (r() - .5) * .05, y + 2.27, .004, (r() - .5) * .035)
}

// The half landing's end wall: a screen of precast ventilation blocks looking into the dark between buildings, the
// drain stack in the corner with what has leaked from it and, on some floors, a junction box and its conduit.
let dark: T.MeshStandardMaterial | undefined
function westWall(g: T.Group, n: number) {
  const y = (floorY(n) + floorY(n + 1)) / 2, face = stair.west
  // Up to just under the next half landing's level; the ground floor is taller than the rest.
  const h = (floorY(n + 1) + floorY(n + 2)) / 2 - y
  dark ??= new T.MeshStandardMaterial({ color: '#07090c', roughness: 1 })
  const add = (geometry: T.BufferGeometry, material: T.Material, x: number, at: number, z: number) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, at, z)
    g.add(mesh)
    return mesh
  }
  // The first floor has its meshed window there already, and the ground floor none: only the stack runs on down.
  if (n > 1) {
    const across = 3 + n % 2, up = 3, mid = -2.88 - (n % 3) * .08, foot = y + 1.08
    const wide = across * VENT_CELL, high = up * VENT_CELL
    add(new T.PlaneGeometry(wide, high).rotateY(Math.PI / 2), dark, face + .003, foot + high / 2, mid)
    // One web in a few has broken out.
    const screen = ventScreen(across, up, n, (i, j) => (i * 7 + j * 3 + n) % 11 === 0)
    screen.position.set(face, foot, mid)
    g.add(screen)
    const sill = ventSill(wide + .1, n)
    sill.position.set(face + .001, foot, mid)
    g.add(sill)
    const run = new T.Mesh(new T.PlaneGeometry(wide, .8), sillRuns((n + 1) % 3))
    run.position.set(face + .004, foot - .44, mid)
    run.rotation.y = Math.PI / 2
    g.add(run)
  }
  const iron = aged('#4a3b30'), rust = aged('#6a3c22'), z = inner.north + .1, x = face + .062
  rod(g, [x, y, z], [x, y + h - .2, z], .042, iron, 14)
  // A socket joint at each length, rusted where it weeps, and a strap to the wall under it.
  for (const at of [.12, 1.02, 1.92]) {
    rod(g, [x, y + at, z], [x, y + at + .075, z], .053, rust, 14)
    add(new T.BoxGeometry(.07, .022, .14), iron, face + .033, y + at - .03, z)
  }
  const leak = new T.Mesh(new T.PlaneGeometry(.3, 1.0), sillRuns(n % 3))
  leak.position.set(face + .002, y + .5, z + .03)
  leak.rotation.y = Math.PI / 2
  g.add(leak)
  contact(g, x, y, z, .26)
  if (n % 3 !== 1) {
    const bakelite = new T.MeshStandardMaterial({ color: '#2a170f', roughness: .4 }), bz = -3.62 - (n % 2) * .12
    add(new T.BoxGeometry(.055, .2, .15), bakelite, face + .03, y + 1.45, bz)
    add(new T.CylinderGeometry(.018, .018, .014, 12).rotateZ(Math.PI / 2), rust, face + .064, y + 1.42, bz)
    rod(g, [face + .02, y + 1.55, bz], [face + .02, y + h - .2, bz], .012, iron, 8)
    wire(g, [[face + .03, y + 1.35, bz + .03], [face + .035, y + 1.15, bz + .1], [face + .015, y + 1.3, bz + .24], [face + .012, y + 2.0, bz + .3]], .005, '#1a1816')
  }
}

export function stairWalls(g: T.Group) {
  for (const n of [0, ...storeys()]) {
    const walls = tag(new T.Group(), 'home-walls')
    if (n) {
      eastWall(walls, n)
      northWall(walls, n)
    }
    westWall(walls, n)
    southWall(walls, n)
    g.add(hideFromBake(walls))
  }
}
