// Rooms built across the lane: a slab on beams, two outer walls with a window each, a roof, the services slung
// underneath, and water lying below where they drip. Window positions, pipe runs and fittings are inferred.
import * as T from 'three'
import { about, tag } from '../../../../../engine/tag'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { pipe } from '../../../../components/plumbing/pipe'
import { servicePaint } from '../../../../components/plumbing/pipe-fittings'
import { litWindow } from '../../../../components/architecture/lit-window'
import { bareBulb } from '../../../../components/electrical/bare-bulb'
import { printed } from '../../../../components/household/cloth/print'
import { wallFinish, withRelief } from '../../../../materials/wall-finish'
import { reclaimed } from '../../../../materials/reclaimed'
import { aged } from '../../../../materials/oxidation'
import { meterBank } from './electrical'
import { covers, coverSides } from './tunnel-plan'
import { laneHeight } from './grade'
import { tunnelFronts, type Front } from './tunnel-fronts'

const beam = .07, slab = .1, roof = .06
const { west, east } = coverSides
type Cover = typeof covers[number]

// Underside, beams, outer walls and windows of each stretch. `windows` are x positions, north face then south,
// kept between the shop canopies that run on into the walls.
const builds = () => {
  const concrete = withRelief(wallFinish('cement', 71, '#8d887d'))
  return [
    { under: concrete, joist: concrete, spacing: .95, wall: withRelief(wallFinish('exterior', 83, '#9b9584')),
      windows: [{ x: -.2, lit: false }, { x: -.45, lit: true }] },
    { under: reclaimed(3), joist: reclaimed(1), spacing: .42, wall: withRelief(wallFinish('plaster', 87, '#a89f8a')),
      windows: [{ x: -.2, lit: false }, { x: .2, lit: true }] },
    { under: concrete, joist: servicePaint('#5a3b2c', .1), spacing: .62, wall: withRelief(wallFinish('exterior', 91, '#8f8874')),
      windows: [{ x: -.45, lit: true }, { x: -.5, lit: false }] },
  ]
}

// What hangs on the two faces of B and C, north then south, round the windows of that stretch.
const fronts = (cover: Cover, windows: { x: number, lit: boolean }[], on: Omit<Front, 'window'>[]) => windows.map((w, i) => ({
  ...on[i], window: { x: w.x, lit: w.lit, width: w.lit ? .74 : .82, height: Math.min(.62, cover.top - roof - cover.clear - beam - slab - .2) },
})) as [Front, Front]

// A window with welded bars and no light behind it. It faces -z, as litWindow does.
function barredWindow(width: number, height: number) {
  const g = new T.Group(), w = width / 2, h = height / 2
  const glass = new T.MeshStandardMaterial({ color: '#161b1c', roughness: .25 })
  const frame = servicePaint('#4c5549', .08), iron = aged('#4a4238')
  box(g, [0, 0, -.008], [width - .05, height - .05, .016], glass)
  for (const x of [-w + .02, 0, w - .02]) box(g, [x, 0, -.022], [.04, height, .028], frame)
  for (const y of [-h + .02, h - .02]) box(g, [0, y, -.024], [width + .004, .04, .03], frame)
  for (let i = 1; i < 7; i++) rod(g, [-w + i * width / 7, -h, -.075], [-w + i * width / 7, h, -.075], .008, iron, 6)
  for (const y of [-h, 0, h]) {
    box(g, [0, y, -.075], [width + .02, .018, .012], iron)
    for (const x of [-w, w]) rod(g, [x, y, 0], [x, y, -.075], .008, iron, 6)
  }
  box(g, [0, h + .04, -.06], [width + .14, .04, .12], '#77736a')
  return g
}

function room(g: T.Group, c: Cover, look: ReturnType<typeof builds>[number], seed: number) {
  const { north, south, clear, top } = c, width = east - west, x = (east + west) / 2
  const floor = clear + beam + slab, roofUnder = top - roof
  about(g, 'lane-overhang', () => {
    box(g, [x, clear + beam + slab / 2, (north + south) / 2], [width, slab, south - north], look.under)
    const bays = Math.max(1, Math.round((south - north - .18) / look.spacing))
    for (let i = 0; i <= bays; i++)
      box(g, [x, clear + beam / 2, north + .09 + i * (south - north - .18) / bays], [width - .02, beam, .085], look.joist)
  })
  about(g, 'lane-upper-block', () => {
    box(g, [x, roofUnder + roof / 2, (north + south) / 2], [width - .006, roof, south - north + .04], look.under)
    for (const [i, face] of [north + .042, south - .042].entries()) {
      const out = i ? 1 : -1
      // The walls keep live light, as the upper facades behind them do.
      box(g, [x, (floor + roofUnder) / 2, face - out * .045], [width - .012, roofUnder - floor, .09], look.wall)
        .userData.excludeFromBake = true
      const { x: at, lit } = look.windows[i]
      // Set low: the old cable runs hide the upper part of these walls.
      const height = Math.min(.62, roofUnder - floor - .2), wide = lit ? .74 : .82
      const window = lit ? litWindow(wide, height, seed + i) : barredWindow(wide, height)
      window.position.set(at, floor + .06 + height / 2, face)
      // Both builders face -z: turn the south one round.
      window.rotation.y = i ? Math.PI : 0
      // Stop the stiles just short of the rails' outer faces, so the two never share one.
      for (const part of window.children) {
        const size = (part as T.Mesh).geometry instanceof T.BoxGeometry && ((part as T.Mesh).geometry as T.BoxGeometry).parameters
        if (size && size.height > size.width) part.scale.y = .996
        else if (size && size.width > size.height) part.scale.x = .996
      }
      g.add(window)
    }
  })
}

// Pipes and sagging cable run through under the joists. Nothing comes lower than 2.1 m over the paving.
function services(g: T.Group, { north, south, clear }: Cover, seed: number) {
  const r = random(seed)
  const from = north - .22, length = south - north + .44
  for (const [x, radius, colour] of [[-.52, .045, '#5d7a66'], [-.36, .028, '#8c4534'], [.62, .036, '#4a6684']] as const) {
    const y = clear - radius - .012
    const run = pipe(length, radius, colour)
    run.position.set(x + r() * .08, y, from)
    g.add(tag(run, 'pipe'))
    for (let z = north + .2; z < south; z += 1.15)
      about(g, 'pipe', () => {
        box(g, [run.position.x, y - radius - .004, z], [radius * 2 + .05, .006, .03], aged('#4f4438'))
        for (const side of [-1, 1])
          rod(g, [run.position.x + side * (radius + .016), y - radius, z], [run.position.x + side * (radius + .016), clear + .03, z], .005, '#3b342b', 6)
      })
  }
  about(g, 'wires', () => {
    for (let i = 0; i < 9; i++) {
      const x = (i % 2 ? -1 : 1) * (.15 + r() * .95)
      const points: [number, number, number][] = []
      for (let k = 0; k <= 4; k++)
        points.push([x + (r() - .5) * .16, clear - (k % 4 ? .04 + r() * .16 : .01), from + length * k / 4])
      wire(g, points, .006 + r() * .008, ['#1c1b19', '#23211d', '#6d2c22', '#8c877a'][i % 4])
    }
  })
}

// A bulb that burns by day as well: under here the lamps are never put out.
function lamp(g: T.Group, at: [number, number, number], caged: boolean) {
  const part = new T.Group()
  bareBulb(part, at)
  part.traverse(o => {
    const mesh = o as T.Mesh
    if (!mesh.isMesh) return
    const material = mesh.material as T.Material
    if (material instanceof T.MeshBasicMaterial) {
      mesh.material = material.clone()
      ;(mesh.material as T.Material).userData = {}
    } else if (material.userData.lamp) material.userData.lamp = false
  })
  if (caged) {
    const iron = aged('#3d362c'), [x, y, z] = at
    for (const [drop, radius] of [[.09, .042], [.14, .05], [.19, .028]]) {
      const hoop = new T.Mesh(new T.TorusGeometry(radius, .0028, 6, 20), iron)
      hoop.rotation.x = Math.PI / 2
      hoop.position.set(x, y - drop, z)
      part.add(hoop)
    }
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3, c = Math.cos(a), s = Math.sin(a)
      wire(part, [[x + c * .022, y - .045, z + s * .022], [x + c * .044, y - .09, z + s * .044],
        [x + c * .052, y - .14, z + s * .052], [x + c * .028, y - .19, z + s * .028]], .0028, iron)
    }
  }
  g.add(tag(part, 'lane-tube-light'))
}

// Striped tarpaulin lashed to the roof edge against the drips, hanging in loose folds.
function tarpaulin(g: T.Group, x: number, top: number, z: number, width: number, height: number) {
  const stripes = printed('tunnel-tarpaulin', 256, 256, (c, r) => {
    for (let i = 0; i < 16; i++) {
      c.fillStyle = ['#2f4f7d', '#b9b4a4', '#8e3b2e', '#b9b4a4'][i % 4]
      c.fillRect(i * 16, 0, 16, 256)
    }
    for (let i = 0; i < 1400; i++) {
      c.fillStyle = i % 3 ? 'rgba(45,35,22,.14)' : 'rgba(225,215,190,.1)'
      c.fillRect(r() * 256, r() * 256, 1 + r() * 3, 2 + r() * 22)
    }
  }, .55)
  const geometry = new T.PlaneGeometry(width, height, 18, 12), p = geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / width + .5, v = .5 - p.getY(i) / height
    p.setZ(i, v * (.035 * Math.sin(u * 17) + .02 * Math.sin(u * 41 + v * 5)) + .03 * v)
    p.setY(i, p.getY(i) - .05 * v * Math.sin(u * Math.PI * 3) ** 2)
  }
  geometry.computeVertexNormals()
  const sheet = new T.Mesh(geometry, stripes)
  sheet.position.set(x, top - height / 2, z)
  g.add(tag(sheet, 'lane-overhang'))
  for (const s of [-1, 1]) wire(g, [[x + s * width / 2, top, z], [x + s * (width / 2 + .07), top + .03, z - .02]], .004, '#8c877a')
}

// Standing water: a thin dark film with a ragged edge, lying on the paving.
function puddles(g: T.Group, paving: T.Mesh) {
  const film = new T.MeshStandardMaterial({
    color: '#0d0f0e', roughness: .04, metalness: .2, transparent: true, opacity: .46, depthWrite: false,
  })
  const down = new T.Raycaster(), from = new T.Vector3(), straight = new T.Vector3(0, -1, 0)
  paving.updateMatrixWorld()
  const rest = (x: number, z: number) => {
    const step = laneHeight(x, z)
    if (step > 0) return step + .008
    down.set(from.set(x, 1, z), straight)
    return Math.max(.003, down.intersectObject(paving, false)[0]?.point.y ?? 0) + .0025
  }
  for (const [seed, [x, z, across, along]] of [[.2, -14.3, .42, .75], [-.45, -12.2, .3, .5], [.35, -8.2, .34, .42], [-.15, 5.35, .46, .55]].entries()) {
    const r = random(940 + seed), around = 28, rings = 3
    const edge = Array.from({ length: around }, (_, i) => .7 + .3 * r() + .18 * Math.sin(i * 1.3 + seed))
    const points: number[] = [x, rest(x, z), z], index: number[] = []
    for (let ring = 1; ring <= rings; ring++)
      for (let i = 0; i < around; i++) {
        const a = i / around * Math.PI * 2, far = ring / rings * edge[i]
        const px = x + Math.cos(a) * across * far, pz = z + Math.sin(a) * along * far
        points.push(px, rest(px, pz), pz)
      }
    for (let i = 0; i < around; i++) {
      const next = (i + 1) % around
      index.push(0, 1 + next, 1 + i)
      for (let ring = 0; ring < rings - 1; ring++) {
        const a = 1 + ring * around, b = a + around
        index.push(a + i, a + next, b + next, a + i, b + next, b + i)
      }
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(points.filter((_, i) => i % 3 !== 1), 2))
    geometry.setIndex(index)
    geometry.computeVertexNormals()
    g.add(tag(new T.Mesh(geometry, film), 'lane-pavement'))
  }
}

export function tunnels(g: T.Group, paving: T.Mesh) {
  const looks = builds()
  for (const [i, cover] of covers.entries()) {
    room(g, cover, looks[i], 4 + i * 2)
    services(g, cover, 615 + i)
  }
  const [main, middle, far] = covers
  tunnelFronts(g, middle, fronts(middle, looks[1].windows, [{ pipe: -.98, washing: .8 }, { pipe: 1.08, aircon: -.72 }]), true, 12)
  tunnelFronts(g, far, fronts(far, looks[2].windows, [{ pipe: -1.14, aircon: .55 }, { pipe: -1.2, washing: .55 }]), false, 15)
  // The main stretch keeps the tube of north-services.ts and takes a caged bulb toward its south mouth.
  lamp(g, [.42, main.clear, -12.15], true)
  lamp(g, [.22, middle.clear, -8.05], false)
  lamp(g, [-.12, far.clear, 5.3], true)
  tarpaulin(g, .42, main.top - .02, main.south - .005, .9, 1.5)
  const meters = new T.Group()
  meterBank(meters, ['3A', '3B', '3C', '4A', '4B', '4C'])
  const bank = meters.children[0]
  bank.position.set(1.475, .84, -13.12)
  bank.rotation.y = -Math.PI / 2
  bank.scale.setScalar(.69)
  g.add(tag(meters, 'meter'))
}
