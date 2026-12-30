// What households fixed to the upper floors of the city front. From public/references:
//   blue1.webp: window air conditioners on brackets with stains under them, short poles pushed out below windows,
//     cloth and clothes hung from them, pipes down the render (left and middle of the block);
//   study-11.jpg: a shelf of pots (third storey from the top and the lowest), round bird cages (top storey), striped
//     sheets, patched corrugated tin and ragged tin hoods (the lowest storey), rusty pipes beside the windows;
//   blue6.webp: canvas and tin sunshades at the head of the openings, washing on poles, pots;
//   study-12.jpg: air conditioners and drain stacks on the plain strips between the cages.
// Which floor carries what, and every size, is invented. Things go only where the wall is bare: each is tested
// against the cages, windows, boards and irons already there.
import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { windowAircons } from '../../../components/household/window-aircon'
import { potPlant } from '../../../components/household/balcony-things'
import { birdCage } from '../../../components/household/bird-cage'
import { plain, printed, worn } from '../../../components/household/cloth/print'
import { shirtShape, trousersShape } from '../../../components/household/washing/garments'
import { bayCenter, bayWidth, gateHalfWidth } from '../ground/tung-tau-tsuen/shops/plan'
import { passageReach, passageTop } from '../ground/tung-tau-tsuen/approach/upper-faces'
import { points } from '../ground/tung-tau-tsuen/approach/plan'
import { supplyPipe } from './road-supply-pipe'
import { drainStack, fitStack } from './road-drain-stack'
import { occupancy, parts } from './road-roof-kit'

type Cell = { y: number, z: number, bay: number, level: number }
const tins = ['#7d8078', '#6c5848', '#8a6a4a', '#66766e', '#97948a', '#5e4034']
const cottons = ['#dedbc8', '#e8e4da', '#b8372c', '#2f4a78', '#33465a', '#d9a73a', '#c98a86', '#6f8a80', '#8a8478', '#e8e4da']

// Cells in `taken` have fronts of their own: nothing is added to them.
export function upperDressing(g: T.Group, cells: Cell[], low: boolean, taken = new Set<string>()) {
  const room = occupancy(g, 2.9)
  const kit = parts(), r = random(7411)
  const passage = [-1, 1].map(side => passageTop(points.length - 1, side))
  // Beside the gate the passage's side buildings stand in front of the bay's own wall: their end is the wall there.
  const covered = (c: Cell) => c.bay % 5 === 0 && c.y + 2.72 < passage[c.bay / 5]
  const aircons = windowAircons(low), shirts: [T.Matrix4, string][] = [], trousers: [T.Matrix4, string][] = [], streaks: T.Matrix4[] = []
  const dummy = new T.Object3D()
  const pots = low ? [] : (['leafy', 'onions', 'aloe', 'leafy'] as const).map((kind, i) => potPlant(kind, 31 + i))
  const cage = low ? null : birdCage(.14)
  const pick = <V>(list: V[]) => list[Math.floor(r() * list.length)]

  const stain = (x: number, y: number, z: number, w: number, h: number, jitter = r()) => {
    dummy.position.set(x, y - h / 2, z - .0025 - jitter * .001); dummy.scale.set(w, h, 1); dummy.rotation.set(0, Math.PI, 0); dummy.updateMatrix()
    streaks.push(dummy.matrix.clone())
  }
  const shirt = shirtShape(), pants = trousersShape()
  const garment = (x: number, top: number, z: number, turn: number, onPole = false) => {
    const long = r() < .3, w = long ? .28 + r() * .08 : .34 + r() * .18, h = long ? .6 + r() * .18 : .36 + r() * .24
    const points = (long ? pants : shirt).attributes.position
    const drop = onPole ? .058 + h * points.getY(0) : h / 2
    dummy.position.set(x, top - drop, z)
    dummy.scale.set(w, h, 1)
    dummy.rotation.set(0, turn, 0)
    dummy.updateMatrix()
    ;(long ? trousers : shirts).push([dummy.matrix.clone(), pick(cottons)])
    if (onPole) {
      // Use the folded top edge itself for the two ties. Keep clear of the sleeve seams.
      let last = 0
      while (points.getY(last + 1) === points.getY(0)) last++
      for (const side of [-1, 1]) {
        const edge = new T.Vector3().fromBufferAttribute(points, side < 0 ? 1 : last - 1).applyMatrix4(dummy.matrix)
        kit.rod('road-front-washing', [x + side * .0215, top, z], [edge.x, edge.y + .003, edge.z], .0024, '#665942')
      }
    }
  }

  // Each thing: the room it needs about its spot (half width, under, over, out from the wall), and how to build it.
  type Thing = { w: number, under: number, over: number, out: number, small?: boolean, rise: () => number, build: (x: number, y: number, z: number) => void }
  const aircon: Thing = { w: .33, under: .34, over: .22, out: .36, rise: () => .5 + r() * 1.9, build: (x, y, z) => {
    const unit = aircons(Math.floor(r() * 4000), r() < .5 ? 'dirty' : 'used')
    unit.scale.set(.74, .74, .66); unit.position.set(x, y, z - .15); unit.rotation.y = Math.PI
    g.add(unit)
    for (const s of [-.22, .22]) {
      kit.solid('cube', 'shop-aircon', [x + s, y - .2, z - .15], [.028, .025, .3], '#4a3426')
      kit.rod('shop-aircon', [x + s, y - .33, z - .012], [x + s, y - .21, z - .27], .011, '#4a3426')
      kit.solid('cube', 'shop-aircon', [x + s, y - .27, z - .008], [.035, .15, .012], '#4a3426')
    }
    // The condensate hose, and years of its drips.
    if (r() < .5) kit.rod('shop-aircon', [x + .26, y - .16, z - .05], [x + .28, y - .32, z - .03], .009, '#8a897c')
    stain(x + (r() - .5) * .3, y - .2, z, .26 + r() * .3, .7 + r() * .9)
  } }
  const shelf: Thing = { w: .31, under: .2, over: .46, out: .26, small: true, rise: () => .25 + r() * 2, build: (x, y, z) => {
    const doc = 'road-front-pots'
    kit.solid('cube', doc, [x, y - .015, z - .12], [.58, .03, .22], pick(['#6e6a5c', '#5a4630', '#4a6a60']))
    for (const s of [-.23, .23]) kit.rod(doc, [x + s, y - .18, z - .012], [x + s, y - .03, z - .2], .01, '#4a3426')
    kit.rod(doc, [x - .28, y + .11, z - .23], [x + .28, y + .11, z - .23], .007, '#55483a')
    for (const s of [-.28, .28]) kit.rod(doc, [x + s, y, z - .23], [x + s, y + .11, z - .23], .007, '#55483a')
    for (const dx of [-.19, 0, .19]) {
      if (r() < .2) continue
      const plant = pick(pots).clone()
      plant.position.set(x + dx + (r() - .5) * .04, y, z - .12); plant.rotation.y = r() * 6; plant.scale.setScalar(.75 + r() * .3)
      plant.userData.doc = doc
      g.add(plant)
    }
    stain(x, y - .03, z, .5, .25 + r() * .5)
  } }
  const pole: Thing = { w: .3, under: .86, over: .2, out: 1.14, rise: () => 1.25 + r() * .9, build: (x, y, z) => {
    const doc = 'road-front-washing', lift = .05 + r() * .12, end = z - .85 - r() * .25
    // blue1 shows projecting washing poles. The socket, tie lengths and spacing are provisional.
    const root = z - .048
    const height = (t: number) => y - .02 + (lift + .02) * t
    const depth = (t: number) => root + (end - root) * t
    kit.rod(doc, [x, height(0), root], [x, height(1), end], .019, pick(['#a58f5c', '#8c7646', '#77736a']), 'drum')
    kit.solid('cube', doc, [x, y - .03, z - .024], [.09, .12, .036], '#3a2c22')
    kit.rod(doc, [x, y + .187, z - .008], [x, height(.94) + .024, depth(.94)], .004, '#2e2c26')
    for (let i = 0, n = 2 + Math.floor(r() * 2); i < n; i++) {
      // Hang across the pole so the sleeves clear the next garment, even on the shortest pole.
      const t = .26 + i * .3 + (r() - .5) * .022
      garment(x, height(t), depth(t), (r() - .5) * .24, true)
    }
  } }
  const rail: Thing = { w: .47, under: .82, over: .08, out: .3, rise: () => 1.2 + r(), build: (x, y, z) => {
    const doc = 'road-front-washing'
    kit.rod(doc, [x - .45, y, z - .2], [x + .45, y + (r() - .5) * .05, z - .2], .018, '#9a8456')
    for (const s of [-.38, .38]) kit.rod(doc, [x + s, y - .09, z - .005], [x + s, y - .005, z - .22], .009, '#4a3426')
    for (let at = -.2; at < .25; at += .34 + r() * .1) garment(x + at, y - .012, z - .2 - (r() - .5) * .05, (r() - .5) * .3)
  } }
  const shade: Thing = { w: .48, under: .2, over: .12, out: .52, rise: () => 2.22 + r() * .25, build: (x, y, z) => {
    const doc = 'road-front-shade', w = .7 + r() * .22, reach = .36 + r() * .12, tilt = -.34 - r() * .22
    const drop = Math.sin(-tilt) * reach, out = Math.cos(tilt) * reach
    const tone = pick(tins)
    if (r() < .6) kit.solid('sheet', doc, [x, y + .06 - drop / 2, z - out / 2 - .01], [w, .03, reach], tone, [tilt, 0, (r() - .5) * .05])
    else for (let k = 0, n = 7; k < n; k++) {
      // Striped canvas, sagging a little more in some widths than others.
      const sag = r() * .03
      kit.solid('cube', doc, [x - w / 2 + (k + .5) * w / n, y + .06 - drop / 2 - sag, z - out / 2 - .01], [w / n + .002, .008, reach], k % 2 ? pick(['#d8d4c4', '#cfc8b0']) : ['#4f6f92', '#8a3a2e', '#5a7a5c'][Math.floor(x * 7 + 99) % 3], [tilt, 0, 0])
      kit.solid('cube', doc, [x - w / 2 + (k + .5) * w / n, y + .025 - drop - sag, z - out - .012], [w / n - .006, .06 + r() * .04, .006], k % 2 ? '#c9c3ae' : '#5a6272')
    }
    for (const s of [-1, 1]) {
      kit.rod(doc, [x + s * w * .46, y + .075, z - .008], [x + s * w * .46, y + .045 - drop, z - out - .008], .008, '#4a3426')
      kit.rod(doc, [x + s * w * .46, y - .16, z - .006], [x + s * w * .46, y + .04 - drop, z - out + .03], .007, '#4a3426')
    }
    stain(x, y - .1, z, w * .9, .2 + r() * .4)
  } }
  const patch: Thing = { w: .42, under: .02, over: .92, out: .075, rise: () => .2 + r() * 1.3, build: (x, y, z) => {
    const doc = 'road-front-tin', w = .45 + r() * .32, h = .45 + r() * .4, lean = (r() - .5) * .09
    kit.solid('sheet', doc, [x, y + h / 2 + .02, z - .024], [w, .03, h], pick(tins), [Math.PI / 2, 0, lean])
    if (r() < .5) kit.solid('sheet', doc, [x + (r() - .5) * .2, y + h * .45, z - .048], [w * .55, .024, h * .5], pick(tins), [Math.PI / 2, 0, -lean * 2])
    for (const s of [-1, 1]) for (const t of [.12, .88]) kit.solid('cube', doc, [x + s * w * .4, y + h * t, z - .044], [.022, .022, .01], '#3a241a')
    stain(x, y + .03, z, w, .2 + r() * .5)
  } }
  const bird: Thing = { w: .17, under: .5, over: .06, out: .38, small: true, rise: () => 1.6 + r() * .6, build: (x, y, z) => {
    const doc = 'road-front-birdcage'
    kit.rod(doc, [x, y, z - .006], [x, y, z - .25], .008, '#4a3426')
    kit.rod(doc, [x, y - .14, z - .006], [x, y, z - .18], .006, '#4a3426')
    const hung = cage!.clone()
    hung.position.set(x, y - .008, z - .23); hung.rotation.y = r() * 6
    hung.userData.doc = doc
    g.add(hung)
  } }
  const hungPot: Thing = { w: .13, under: .28, over: .5, out: .25, small: true, rise: () => .3 + r() * 2, build: (x, y, z) => {
    // One plant in a tin, on a wire crook (study-11.jpg, lowest storey, left).
    const doc = 'road-front-pots'
    kit.rod(doc, [x, y + .34, z - .006], [x, y + .34, z - .15], .007, '#4a3426')
    for (const s of [-1, 1]) kit.rod(doc, [x, y + .34, z - .14], [x + s * .07, y, z - .14], .003, '#2e2c26')
    const plant = pick(pots).clone()
    plant.position.set(x, y - .13, z - .14); plant.rotation.y = r() * 6; plant.scale.setScalar(.8 + r() * .25)
    plant.userData.doc = doc
    g.add(plant)
    stain(x, y - .14, z, .14, .2 + r() * .4)
  } }
  const branch: Thing = { w: .36, under: .9, over: .5, out: .11, rise: () => .9 + r() * 1.5, build: (x, y, z) => {
    const tone = pick(['#6a4a36', '#55584f', '#7a6a58']), turn = r() < .5 ? -1 : 1
    const down = .4 + r() * .45, reach = .24 + r() * .08
    g.add(supplyPipe(kit, x, y, z, turn, down, reach, tone, low))
    stain(x + turn * .22, y - down, z, .12, .25 + r() * .45)
  } }

  // Draw the candidate locations up front so the number of successful
  // runs does not change the random choices for washing and pots.
  const candidates = Array.from({ length: 900 }, () => [r(), r(), r(), r()])
  const weather = random(419)
  const paints = ['#5e5849', '#4f5a52', '#6a4c3a']
  let stacks = 0
  for (const [side, across, start, length] of candidates) {
    if (stacks >= (low ? 4 : 9)) break
    const bay = Math.floor(side * 10), own = cells.filter(c => c.bay === bay && c.level > 2)
    const x = bayCenter(bay) + (across - .5) * (bayWidth - .4)
    const from = Math.floor(start * Math.max(1, own.length - 2))
    const span = own.slice(from, from + 3 + Math.floor(length * 5))
    if (span.length < 3) continue
    const z = span[0].z
    if (span.some(c => c.z !== z || covered(c) || taken.has(c.bay + ':' + c.level))) continue
    if (z > 0 && Math.abs(x) < passageReach + .08 && span[0].y < passage[bay < 5 ? 0 : 1]) continue
    const run = fitStack(room, x, z, span.map(c => c.y))
    if (!run) continue
    g.add(drainStack(kit, x, z, run, paints[stacks % paints.length], low))
    stacks++
    // Rust washes down from the irons, stopping short of the next ledge.
    for (const y of run.mounts) {
      stain(x, y - .024, z, .13, .23 + weather() * .19, weather())
    }
  }

  const common = [aircon, pole, shade, patch, branch, rail]
  const all = low ? common : [...common, aircon, pole, shelf, shelf, bird, shade, hungPot, hungPot]
  const faces = new Map<number, number>()
  // A shelf of pots and cages do best low down, where the street can see them.
  for (const c of cells) {
    if (c.level === 0 && c.y < 3 || taken.has(c.bay + ':' + c.level)) continue
    const z = covered(c) ? 0 : c.z
    const want = low ? 1 : covered(c) ? 4 : 3
    for (let done = 0, tries = 0; done < want && tries < (low ? 12 : 70); tries++) {
      const thing = pick(all)
      if (thing === bird && (faces.get(c.bay) ?? 0) > 1) continue
      // Clear of the pipes that climb each bay's edges.
      const x = bayCenter(c.bay) + (r() - .5) * Math.max(0, bayWidth - thing.w * 2 - .34), y = c.y + thing.rise()
      const space = room.box(x - thing.w, y - thing.under, z - thing.out, x + thing.w, y + thing.over, z - .004)
      if (!room.clear(space)) continue
      // The passage side buildings are not in this group: nothing may go inside one.
      if (!covered(c) && [-1, 1].some((side, k) => z > 0 && y - thing.under < passage[k] &&
        x + thing.w > Math.min(side * gateHalfWidth, side * passageReach) && x - thing.w < Math.max(side * gateHalfWidth, side * passageReach))) continue
      room.take(space)
      thing.build(x, y, z)
      if (thing === bird) faces.set(c.bay, (faces.get(c.bay) ?? 0) + 1)
      done++
    }
  }

  const group = kit.build(low)
  const cotton = low ? printed('road-washing', 128, 128, (c, rng) => {
    c.fillStyle = '#f1ede4'
    c.fillRect(0, 0, 128, 128)
    worn(c, rng, 128, 128)
  }) : plain('#ffffff', .5)
  const hanging = (geometry: T.BufferGeometry, list: [T.Matrix4, string][]) => {
    const mesh = new T.InstancedMesh(geometry, cotton, list.length)
    list.forEach(([m, colour], i) => { mesh.setMatrixAt(i, m); mesh.setColorAt(i, new T.Color(colour)) })
    mesh.computeBoundingSphere()
    mesh.userData.doc = 'road-front-washing'
    mesh.userData.live = true
    group.add(mesh)
  }
  hanging(shirt, shirts)
  hanging(pants, trousers)
  if (!low) {
    const map = canvasMap(128, 256, c => {
      const q = random(19)
      for (let i = 0; i < 70; i++) {
        const x = 20 + q() * 88 + (q() - .5) * 20, long = 40 + q() * q() * 210
        const run = c.createLinearGradient(0, 0, 0, long)
        run.addColorStop(0, i % 4 ? 'rgba(48,36,22,.3)' : 'rgba(122,62,24,.36)'); run.addColorStop(1, 'rgba(48,36,22,0)')
        c.fillStyle = run; c.fillRect(x, 0, 1 + q() * q() * 8, long)
      }
    })
    const mesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false }), streaks.length)
    streaks.forEach((m, i) => mesh.setMatrixAt(i, m))
    mesh.computeBoundingSphere()
    mesh.userData.doc = 'road-walled-city-block'
    mesh.userData.live = true
    group.add(mesh)
  }
  g.add(group)
}
