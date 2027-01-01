import * as T from 'three'
import { box, random, rod } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { face, grilleIron } from './grille-iron'

// A barred steel grille seen into from the lane, with the foot of a stair behind it (the top left of P24).
// It faces +z with the wall face at z = 0 and the floor at y = 0, and is closed on every side behind, so it can
// stand in an opening of grilleOpening size cut by openWall with open: true. The lane uses its parts pressed on
// to a solid wall (lane-surfaces.ts).
export const grilleOpening = { w: .56, h: 2 }
const depth = .72

// Old pale paint on the stairwell wall, lit from somewhere up the flight.
function stairWall(seed: number) {
  const map = canvasMap(512, 1280, c => {
    const r = random(seed)
    c.fillStyle = '#8a9f99'; c.fillRect(0, 0, 512, 1280)
    const blot = (x: number, y: number, R: number, tone: string) => {
      const g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, 'rgba(' + tone + ')'); g.addColorStop(1, 'rgba(' + tone.replace(/[^,]+$/, '0') + ')')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < 220; i++) blot(r() * 512, r() * 1280, 14 + r() * r() * 150, ['62,58,66,.2', '214,220,212,.2', '112,96,62,.14'][i % 3])
    // A darker oil-paint dado to shoulder height, its top edge scuffed and uneven.
    c.fillStyle = 'rgba(38,66,58,.4)'
    c.beginPath(); c.moveTo(0, 1280)
    for (let x = 0; x <= 512; x += 16) c.lineTo(x, 640 + (r() - .5) * 7)
    c.lineTo(512, 1280); c.fill()
    // Fine grit, soft enough not to sparkle.
    for (let i = 0; i < 9000; i++) { c.fillStyle = i % 2 ? 'rgba(48,44,52,.18)' : 'rgba(220,224,214,.14)'; c.fillRect(r() * 512, r() * 1280, 1 + r() * 2.5, 1 + r() * 2.5) }
    // Seepage runs down from the flight above, wandering and thinning as it goes.
    for (let i = 0; i < 70; i++) {
      let x = r() * 512, y = r() * r() * 800
      const long = 100 + r() * 600, thick = 2 + r() * r() * 15, tone = i % 4 ? '46,62,58' : '112,82,48'
      for (let k = 0; k < 16; k++) {
        c.strokeStyle = 'rgba(' + tone + ',' + .24 * (1 - k / 16) + ')'; c.lineWidth = thick * (1 - k / 22)
        c.beginPath(); c.moveTo(x, y); c.lineTo(x += (r() - .5) * 6, y += long / 16); c.stroke()
      }
    }
    // The limewash has come away in small ragged islands, most of them low where the damp rises.
    for (let i = 0; i < 34; i++) {
      const x = r() * 512, y = i % 3 ? 880 + r() * 390 : r() * 640, R = 5 + r() * r() * 34
      // The outline wanders a little from point to point, so it breaks like paint and not like a star.
      let reach = 1
      const rim = Array.from({ length: 40 }, (_, k) => { const a = k / 40 * Math.PI * 2; reach = T.MathUtils.clamp(reach + (r() - .5) * .3, .55, 1.35); return [x + Math.cos(a) * R * reach * 1.2 + r() * 2, y + Math.sin(a) * R * reach * .8 + r() * 2] })
      for (const [dy, tone] of [[-2, 'rgba(30,34,34,.45)'], [1.5, 'rgba(206,210,196,.35)'], [0, i % 2 ? 'rgba(104,108,100,.8)' : 'rgba(122,108,92,.75)']] as const) {
        c.fillStyle = tone; c.beginPath()
        for (const [px, py] of rim) c.lineTo(px, py + dy)
        c.fill()
      }
    }
    // Hairline cracks.
    for (let i = 0; i < 7; i++) {
      let x = r() * 512, y = r() * 900
      c.strokeStyle = 'rgba(36,36,40,.42)'; c.lineWidth = .9; c.beginPath(); c.moveTo(x, y)
      for (let k = 0; k < 30; k++) c.lineTo(x += (r() - .45) * 7, y += 2 + r() * 7)
      c.stroke()
    }
    // Light falls from up the flight, to the upper left, and dies toward the floor and the far corner.
    blot(130, 240, 520, '226,224,196,.3')
    const side = c.createLinearGradient(0, 0, 512, 500)
    side.addColorStop(.35, 'rgba(20,18,30,0)'); side.addColorStop(1, 'rgba(20,18,30,.55)')
    c.fillStyle = side; c.fillRect(0, 0, 512, 1280)
    const foot = c.createLinearGradient(0, 640, 0, 1280)
    foot.addColorStop(0, 'rgba(30,22,36,0)'); foot.addColorStop(1, 'rgba(30,22,36,.65)')
    c.fillStyle = foot; c.fillRect(0, 640, 512, 640)
  })
  const wall = new T.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .26 })
  // Its wear is all in the sheet. The street's weathering speckles it like noise at this distance.
  wall.userData.weathered = true
  return wall
}

// Surface wiring up the stairwell wall: a steel conduit in saddle clips, a junction box with its screwed lid and
// one slack cable. Each carries a little light of its own, or it reads as a black hole against the pale wall.
function wiring(o: T.Object3D) {
  const { h } = grilleOpening, z = -depth + .016, x = .115
  const lit = (color: string, roughness: number, metalness: number) => new T.MeshStandardMaterial({ color, roughness, metalness, emissive: color, emissiveIntensity: .16 })
  const pipe = lit('#77726a', .55, .4), tin = lit('#8a857a', .6, .35), lid = lit('#9a9486', .65, .3), black = lit('#2e2b30', .6, 0)
  rod(o, [x, 0, z], [x, 1.675, z], .012, pipe, 10)
  for (const y of [.55, 1.02, 1.5]) box(o, [x, y, -depth + .018], [.05, .016, .032], tin)
  box(o, [x, 1.73, -depth + .022], [.085, .11, .04], tin)
  box(o, [x, 1.73, -depth + .0465], [.069, .094, .004], lid)
  for (const y of [1.692, 1.768]) rod(o, [x, y, -depth + .0488], [x, y, -depth + .0518], .005, pipe, 8)
  const curve = new T.CatmullRomCurve3([[x - .03, 1.7], [.01, 1.56], [-.11, 1.6], [-.19, 1.82], [-.24, h + .04]].map(([cx, cy]) => new T.Vector3(cx, cy, -depth + .012)))
  o.add(new T.Mesh(new T.TubeGeometry(curve, 40, .0065, 7), black))
}

const steel = new T.MeshStandardMaterial({ color: '#57534c', metalness: .6, roughness: .46 })

// The closed well behind the grille. Kept apart, so a solid wall can press it shallow without flattening the bars.
export function stairWell(o: T.Object3D, seed: number) {
  const { w, h } = grilleOpening, r = random(seed), inner = w + .5
  // Back wall, two sides, ceiling and floor.
  const back = new T.Mesh(new T.PlaneGeometry(inner, h + .1), stairWall(seed + 1))
  back.position.set(0, h / 2, -depth)
  o.add(back)
  wiring(o)
  for (const s of [-1, 1]) box(o, [s * (inner / 2 + .02), h / 2, -depth / 2 - .02], [.04, h + .1, depth], '#3d3844')
  box(o, [0, h + .07, -depth / 2 - .02], [inner, .04, depth], '#2a2630')
  box(o, [0, .005, -depth / 2 - .02], [inner, .03, depth], '#34303a')
  // A cast flight climbing to the left, seen from its side: one sawtooth face with a thin chipped tread on each step.
  const rise = .17, going = .2, start = inner / 2 - .04
  stairFlight(o, seed + 2, start, rise, going)
  // The handrail falls to the right, on two stanchions that stand on their treads. Hands have worn its upper side.
  const foot: [number, number, number] = [w / 2 + .1, .68, -.3], head: [number, number, number] = [-w / 2 - .1, 1.34, -.3]
  const rail = railPaint(seed + 3)
  rod(o, head, foot, .024, rail, 16)
  for (const t of [.25, .8]) {
    const x = head[0] + (foot[0] - head[0]) * t, y = head[1] + (foot[1] - head[1]) * t
    const tread = (Math.floor((start - x) / going) + 1) * rise + .0244
    rod(o, [x, tread, -.3], [x, y - .022, -.3], .012, rail, 8)
    box(o, [x, tread + .004, -.3], [.05, .008, .05], '#2a2024')
  }
  // Grit and torn paper left on the treads.
  const litter = ['#8d857a', '#5a4238', '#a8a49a', '#2c2628'].map(color => new T.MeshStandardMaterial({ color, roughness: 1, flatShading: true }))
  for (let i = 0; i < 46; i++) {
    const step = 2 + Math.floor(r() * 3), size = .004 + r() * r() * .012
    const chip = new T.Mesh(new T.DodecahedronGeometry(size, 0), litter[i % 4])
    chip.scale.set(1.5, .4, 1)
    chip.position.set(start - (step + .08 + r() * .84) * going, (step + 1) * rise + .0244 + size * .42, -.232 - r() * .03)
    chip.rotation.y = r() * 3
    o.add(chip)
  }
  // Things put by under the stair, hardly lit: a tea chest, a rolled mat, an enamel basin and offcuts of angle iron.
  const chest = chestWood(seed + 4)
  box(o, [.14, .165, -.115], [.27, .3, .14], chest)
  for (const y of [.03, .16, .295]) box(o, [.14, y, -.0408], [.282, .022, .008], '#3c322a')
  for (const x of [.01, .27]) box(o, [x, .165, -.04], [.022, .248, .008], '#3c322a')
  rod(o, [-.2, .02, -.11], [-.15, .58, -.14], .05, chest, 14)
  for (const y of [.14, .42]) rod(o, [-.19 + y * .087, y, -.111 - y * .054], [-.188 + y * .087, y + .022, -.112 - y * .054], .053, '#1e1a14', 10)
  const basin = new T.Mesh(new T.CylinderGeometry(.11, .075, .06, 18, 1, true), new T.MeshStandardMaterial({ color: '#76807c', roughness: .4, side: T.DoubleSide }))
  basin.position.set(.13, .346, -.12); basin.scale.z = .5; o.add(basin)
  // Kept short, so they do not cross the steps and hide them.
  for (const [x, lean] of [[-.09, .035], [-.066, .028], [-.04, .04]]) rod(o, [x, .02, -.09], [x + lean, .26 + r() * .08, -.11], .007, '#4a2c22', 5)
}

// The side of the flight and its treads. The face sheet carries the shade under each tread, the water that runs
// off every step end, broken corners and the dirt packed at the floor.
function stairFlight(o: T.Object3D, seed: number, start: number, rise: number, going: number) {
  const steps = 5, wide = steps * going, high = steps * rise, left = start - wide
  const W = 1024, H = 870
  const px = (x: number) => (x - left) / wide * W, py = (y: number) => (1 - y / high) * H
  const map = canvasMap(W, H, c => {
    const r = random(seed)
    c.fillStyle = '#706a76'; c.fillRect(0, 0, W, H)
    for (let i = 0; i < 240; i++) {
      const x = r() * W, y = r() * H, R = 8 + r() * r() * 90, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, ['rgba(40,30,40,.4)', 'rgba(168,160,150,.3)', 'rgba(94,70,52,.32)'][i % 3]); g.addColorStop(1, 'rgba(90,80,80,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < 16000; i++) {
      c.fillStyle = ['rgba(24,18,28,.6)', 'rgba(216,208,196,.45)', 'rgba(96,70,54,.5)'][i % 3]
      c.fillRect(r() * W, r() * H, 1 + r() * r() * 5, 1 + r() * r() * 4)
    }
    for (let i = 0; i < steps; i++) {
      const x0 = px(start - (i + 1) * going), x1 = px(start - i * going), y = py((i + 1) * rise)
      // Shade thrown under the tread above.
      const under = c.createLinearGradient(0, y, 0, y + 60)
      under.addColorStop(0, 'rgba(10,6,14,.68)'); under.addColorStop(.35, 'rgba(10,6,14,.36)'); under.addColorStop(1, 'rgba(10,6,14,0)')
      c.fillStyle = under; c.fillRect(x0, y, x1 - x0, 60)
      // Dirty water runs off the outer end of the step.
      for (let k = 0; k < 9; k++) {
        const x = x1 - 4 - r() * r() * 70, long = 60 + r() * r() * 420, run = c.createLinearGradient(0, y, 0, y + long)
        run.addColorStop(0, k % 3 ? 'rgba(30,22,24,.7)' : 'rgba(116,72,40,.65)'); run.addColorStop(1, 'rgba(50,40,36,0)')
        c.fillStyle = run; c.fillRect(x, y + 18, 2 + r() * r() * 10, long)
      }
      // The corner knocked off, showing pale stone with a dark lip.
      for (const [dy, tone] of [[0, 'rgba(20,14,20,.85)'], [4, '#9a938c']] as const) {
        const q = random(seed + 20 + i)
        c.fillStyle = tone; c.beginPath(); c.moveTo(x1, y + dy)
        c.lineTo(x1 - 24 - q() * 34, y + dy); c.lineTo(x1 - 14 - q() * 14, y + 18 + q() * 18 + dy)
        c.lineTo(x1 - q() * 8, y + 34 + q() * 34 + dy); c.lineTo(x1, y + 44 + dy); c.fill()
      }
    }
    // Two cracks where the flight has settled.
    for (const [x, y] of [[.42, .34], [.68, .62]]) {
      let cx = x * W, cy = y * H
      c.strokeStyle = 'rgba(16,10,16,.8)'
      for (let k = 0; k < 26; k++) {
        const nx = cx - 3 - r() * 9, ny = cy + (r() - .2) * 18
        c.lineWidth = 3 * (1 - k / 30); c.beginPath(); c.moveTo(cx, cy); c.lineTo(nx, ny); c.stroke()
        cx = nx; cy = ny
      }
    }
    const dirt = c.createLinearGradient(0, H * .66, 0, H)
    dirt.addColorStop(0, 'rgba(24,16,18,0)'); dirt.addColorStop(1, 'rgba(24,16,18,.7)')
    c.fillStyle = dirt; c.fillRect(0, H * .66, W, H * .34)
  })
  const side = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2, roughness: .9, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .26 })
  const shape = new T.Shape()
  shape.moveTo(start, 0)
  for (let i = 0; i < steps; i++) { shape.lineTo(start - i * going, (i + 1) * rise); shape.lineTo(start - (i + 1) * going, (i + 1) * rise) }
  shape.lineTo(left, 0)
  const body = new T.ExtrudeGeometry(shape, { depth: .46, bevelEnabled: false }).translate(0, 0, -.68)
  const at = body.attributes.position, uv = body.attributes.uv
  for (let i = 0; i < at.count; i++) uv.setXY(i, (at.getX(i) - left) / wide, at.getY(i) / high)
  o.add(new T.Mesh(body, side))

  // Each tread is a worn screed, rounded at its end and bitten along both arrises.
  const r = random(seed + 40)
  const screed = treadPaint(seed + 41)
  const worn = new T.MeshStandardMaterial({ map: screed, bumpMap: screed, bumpScale: 1.5, roughness: .7, emissive: '#ffffff', emissiveMap: screed, emissiveIntensity: .3 })
  // Feet have polished the front corner of every step, which is what picks the flight out of the dark.
  const nosing = new T.MeshStandardMaterial({ color: '#a39a8c', roughness: .42, metalness: .15, emissive: '#a39a8c', emissiveIntensity: .24 })
  for (let i = 0; i < steps; i++) {
    const x0 = start - (i + 1) * going + .004, x1 = start - i * going + .012, y = (i + 1) * rise
    const lip = new T.Shape(), n = 18
    lip.moveTo(x0, y + .0004)
    lip.lineTo(x1 - .006, y + .0004); lip.lineTo(x1, y + .008); lip.lineTo(x1 - .003, y + .018)
    for (let k = 0; k <= n; k++) {
      const x = x1 - .01 - k / n * (x1 - .01 - x0)
      lip.lineTo(x, y + .024 - (r() < .16 ? r() * .009 : r() * .0015))
    }
    const tread = new T.ExtrudeGeometry(lip, { depth: .06, bevelEnabled: false }).translate(0, 0, -.248)
    const p = tread.attributes.position, t = tread.attributes.uv
    for (let k = 0; k < p.count; k++) t.setXY(k, (p.getX(k) - left) / wide * 3, (p.getY(k) - y) / .024)
    o.add(new T.Mesh(tread, worn))
    // Worn in short uneven lengths, and missing where the arris has broken away.
    for (let x = x0 + .006; x < x1 - .025;) {
      const long = Math.min(.025 + r() * .06, x1 - .012 - x)
      if (r() > .14) rod(o, [x, y + .0222 - r() * .0015, -.1885], [x + long, y + .0222 - r() * .0015, -.1885], .0035 + r() * .0012, nosing, 8)
      x += long + .002 + r() * .006
    }
    // Behind the screed lip the rest of the tread runs back to the wall.
    box(o, [(x0 + x1) / 2 - .008, y + .012, -.45], [going - .012, .0232, .4], worn)
  }
}

function treadPaint(seed: number) {
  return canvasMap(512, 64, c => {
    const r = random(seed)
    c.fillStyle = '#8b847e'; c.fillRect(0, 0, 512, 64)
    for (let i = 0; i < 2400; i++) {
      c.fillStyle = ['rgba(34,26,36,.55)', 'rgba(228,222,208,.5)', 'rgba(104,74,52,.45)'][i % 3]
      c.fillRect(r() * 512, r() * 64, 1 + r() * r() * 9, 1 + r() * r() * 5)
    }
    // Grime under the lip, the top edge rubbed pale.
    const low = c.createLinearGradient(0, 12, 0, 64)
    low.addColorStop(0, 'rgba(26,18,24,0)'); low.addColorStop(1, 'rgba(26,18,24,.75)')
    c.fillStyle = low; c.fillRect(0, 12, 512, 52)
    c.fillStyle = 'rgba(214,206,192,.3)'; c.fillRect(0, 0, 512, 7)
  })
}

// Thin ply of a tea chest: grain, damp risen from the floor and scuffs.
function chestWood(seed: number) {
  const map = canvasMap(256, 256, c => {
    const r = random(seed)
    c.fillStyle = '#6a5038'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 700; i++) {
      c.fillStyle = ['rgba(40,24,14,.45)', 'rgba(160,128,88,.35)', 'rgba(26,20,22,.3)'][i % 3]
      c.fillRect(r() * 256, r() * 256, 8 + r() * r() * 90, 1 + r() * 2)
    }
    const damp = c.createLinearGradient(0, 130, 0, 256)
    damp.addColorStop(0, 'rgba(24,16,14,0)'); damp.addColorStop(1, 'rgba(24,16,14,.7)')
    c.fillStyle = damp; c.fillRect(0, 130, 256, 126)
  })
  return new T.MeshStandardMaterial({ map, roughness: .9, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .1 })
}

// Black paint on the handrail, rubbed to brown steel along the side that faces out and up.
function railPaint(seed: number) {
  const map = canvasMap(128, 512, c => {
    const r = random(seed)
    c.fillStyle = '#2b2328'; c.fillRect(0, 0, 128, 512)
    for (let x = 0; x < 128; x++) {
      const lit = Math.max(0, Math.cos(x / 128 * Math.PI * 2)) ** 3
      c.fillStyle = 'rgba(168,140,116,' + lit * .75 + ')'; c.fillRect(x, 0, 1, 512)
    }
    for (let i = 0; i < 900; i++) {
      c.fillStyle = i % 3 ? 'rgba(112,58,30,.65)' : 'rgba(14,10,14,.7)'
      c.fillRect(r() * 128, r() * 512, 1 + r() * 4, 1 + r() * r() * 14)
    }
  })
  return new T.MeshStandardMaterial({ map, metalness: .45, roughness: .42, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .1 })
}

/** The well with its ironwork at true depth, for an opening cut through a wall. */
export function stairGrille(o: T.Object3D, seed: number) {
  stairWell(o, seed)
  const iron = new T.Group()
  grilleIron(iron, seed + 4)
  iron.position.z = -face - .0001
  o.add(iron)
}

// The steel drum P24 shows standing in front of the grille. Kept separate, so a doorway can be left clear.
export const drumSize = { radius: .17, high: 1.25, reach: .181 }

// Each knock: its bearing, height, half width in radians, half height and depth.
const knocks = [[.5, .6, .62, .17, .036], [-.2, .97, .5, .12, .026], [-.55, .36, .34, .09, .016], [1, .13, .4, .08, .014], [1.32, .8, .46, .13, .028]]

export function grilleDrum(o: T.Object3D, x: number, z: number) {
  const { radius, high } = drumSize
  const { map, rough, relief } = drumPaint(71)
  const skin = new T.MeshStandardMaterial({
    map, roughnessMap: rough, metalnessMap: rough, roughness: 1, metalness: 1,
    bumpMap: relief, bumpScale: .12, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .12,
  })
  // Turn both folded rims and the twin beads in one sheet. Offsets in mm from the straight wall.
  const profile: [number, number][] = []
  const turn = (centre: number, points: number[][]) => {
    for (const [dy, lift] of points) profile.push([radius - .002 + lift / 1000, centre + dy / 1000])
  }
  turn(0, [[0, -10], [1, 6], [5, 10], [18, 10], [21, 8], [25, 0], [31, 0]])
  for (const v of [.34, .67]) turn(high * v, [
    [-30, 0], [-24, 1], [-16, 11], [-12, 13], [-9, 12], [-4, 6], [0, 5],
    [4, 6], [9, 12], [12, 13], [16, 11], [24, 1], [30, 0],
  ])
  turn(high, [
    [-31, 0], [-24, 0], [-21, 8], [-18, 11], [-6, 11], [-2, 9],
    [0, 5], [-1, 0], [-5, -4], [-16, -5], [-21, -10], [-22, -14],
  ])
  // The long straight runs are divided, so that a knock has something to push in.
  const side = profile.flatMap(([a, b], i) => {
    const next = profile[i + 1]
    if (!next) return [new T.Vector2(a, b)]
    const n = Math.max(1, Math.ceil(Math.abs(next[1] - b) / .025))
    return Array.from({ length: n }, (_, k) => new T.Vector2(a + (next[0] - a) * k / n, b + (next[1] - b) * k / n))
  })
  // The turning starts at the back, where its join is out of sight.
  const body = new T.Mesh(new T.LatheGeometry(side, 72, Math.PI), skin)
  const p = body.geometry.attributes.position, uv = body.geometry.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getX(i), p.getZ(i)), y = p.getY(i)
    // The sheet is painted by true height, not by the step along the profile.
    uv.setY(i, y / high)
    let dent = 0
    // Buckled sheet has a sloping crease. The raised hoops resist the blow.
    for (const [bearing, at, wide, tall, deep] of knocks) {
      const u = (a - bearing) / wide, v = (y - at) / tall
      const fold = v + .32 * u * Math.sin(5 * bearing) - .12 * u * u
      const edge = Math.max(0, 1 - u * u - fold * fold)
      const crease = Math.max(0, 1 - Math.abs(fold + .14) * 3)
      dent += deep * edge ** .65 * (.74 + .26 * crease)
    }
    const hoop = Math.min(Math.abs(y - high * .34), Math.abs(y - high * .67))
    dent *= .25 + .75 * T.MathUtils.smoothstep(hoop, .012, .05)
    // Fade the knocked lip back to round before the pressed lid joint.
    const lip = T.MathUtils.smoothstep(y, high - .021, high - .003)
    const crush = lip * Math.max(0, 1 - ((a - .78) / .32) ** 2) ** 2
    const scale = 1 - (dent + .006 * crush) / radius
    p.setXYZ(i, p.getX(i) * scale, y - .004 * crush, p.getZ(i) * scale)
  }
  body.geometry.computeVertexNormals()
  body.position.set(x, 0, z)
  o.add(body)
  pressedHead(o, x, high - .022, z)
}

const bungs = [[-.08, .04, .028], [.09, -.02, .017]] as const
const lidRadius = drumSize.radius - .0162

// The pressed channel sits inside the rolled rim. Map the whole lid from above
// so the sediment round the collars stays in register with the steel.
function pressedHead(o: T.Object3D, x: number, y: number, z: number) {
  const top = drumLid(73)
  const enamel = new T.MeshStandardMaterial({ map: top, bumpMap: top, bumpScale: .65, roughness: .68, metalness: .3 })
  const place = (geometry: T.BufferGeometry, material: T.Material, dx = 0, dz = 0) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x + dx, y, z + dz)
    o.add(mesh)
  }
  const project = (geometry: T.BufferGeometry, dx = 0, dz = 0) => {
    const { position, uv } = geometry.attributes
    for (let i = 0; i < position.count; i++) {
      uv.setXY(i, .5 + (position.getX(i) + dx) / (2 * lidRadius), .5 - (position.getZ(i) + dz) / (2 * lidRadius))
    }
  }
  const flat = .118
  const segments = 72
  const levels = [0, .0004, .002, .0016, -.0025, -.003, 0]
  const channel = new T.RingGeometry(flat, lidRadius, segments, levels.length - 1).rotateX(-Math.PI / 2)
  const vertices = channel.attributes.position
  for (let i = 0; i < vertices.count; i++) vertices.setY(i, levels[Math.floor(i / (segments + 1))])
  channel.computeVertexNormals()
  for (const part of [channel, new T.CircleGeometry(flat, segments).rotateX(-Math.PI / 2)]) {
    project(part)
    place(part, enamel)
  }

  // Rolled shoulders, a dark gasket and a bevel on each hex head.
  const seal = new T.MeshStandardMaterial({ color: '#251c1a', roughness: .92 })
  const worn = new T.MeshStandardMaterial({ map: top, bumpMap: top, bumpScale: .35, roughness: .54, metalness: .55 })
  for (const [dx, dz, r] of bungs) {
    const shoulder = [[1, .0002], [.96, .002], [.86, .0055], [.8, .006], [.72, .006], [.68, .004]]
    const collar = new T.LatheGeometry(shoulder.map(([k, h]) => new T.Vector2(k * r, h)), 32)
    project(collar, dx, dz)
    place(collar, worn, dx, dz)
    place(new T.CylinderGeometry(.67 * r, .67 * r, .006, 32).translate(0, .0032, 0), seal, dx, dz)
    const plug = new T.CylinderGeometry(.62 * r, .62 * r, .006, 6, 3).translate(0, .0094, 0)
    const at = plug.attributes.position
    for (let i = 0; i < at.count; i++) {
      if (at.getY(i) > .012) at.setXYZ(i, at.getX(i) * .87, at.getY(i), at.getZ(i) * .87)
    }
    plug.computeVertexNormals()
    place(plug.rotateY(dx * 6), steel, dx, dz)
  }
}

// Old maroon enamel on the drum: colour, shine and relief painted from the same marks. Across is once round the
// drum (1.07 m), down is its full height.
function drumPaint(seed: number) {
  const w = 1024, h = 1024, r = random(seed)
  const row = (y: number) => (1 - y / drumSize.high) * h
  const sheets = [0, 1, 2].map(() => Object.assign(document.createElement('canvas'), { width: w, height: h }))
  const [colour, shine, height] = sheets.map(c => c.getContext('2d')!)
  colour.fillStyle = '#86364c'; colour.fillRect(0, 0, w, h)
  // Green stores roughness and blue stores metalness. Rust and dirt cover the steel.
  const bare = '#0058da', oxide = '#00ef00'
  shine.fillStyle = '#008509'; shine.fillRect(0, 0, w, h)
  height.fillStyle = '#808080'; height.fillRect(0, 0, w, h)
  const blot = (c: CanvasRenderingContext2D, x: number, y: number, R: number, tone: string) => {
    const g = c.createRadialGradient(x, y, 0, x, y, R)
    g.addColorStop(0, 'rgba(' + tone + ')'); g.addColorStop(1, 'rgba(' + tone.replace(/[^,]+$/, '0') + ')')
    c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
  }
  // Paint faded and darkened unevenly.
  for (let i = 0; i < 260; i++) blot(colour, r() * w, r() * h, 12 + r() * r() * 130, ['38,10,30,.36', '170,74,62,.3', '186,146,160,.2'][i % 3])
  // Enamel flaked to rust: thickest at the hoops, the chimes and the foot.
  const lines = [.015, .425, .838, 1.235]
  const flake = (x: number, y: number, size: number) => {
    const shape = Array.from({ length: 13 }, (_, k) => { const a = k / 13 * Math.PI * 2, d = size * (.35 + r() * .9); return [x + Math.cos(a) * d, y + Math.sin(a) * d * .75] })
    for (const [c, tone, dy] of [[colour, 'rgba(206,150,138,.8)', 1.8], [colour, ['#7e401c', '#a05c28', '#4a281c'][Math.floor(r() * 3)], 0],
      [shine, oxide, 0], [height, '#585858', 0]] as const) {
      c.fillStyle = tone; c.beginPath()
      for (const [px, py] of shape) c.lineTo(px, py + dy)
      c.fill()
    }
    for (let i = 0; i < size; i++) {
      colour.fillStyle = i % 2 ? 'rgba(36,16,10,.8)' : 'rgba(182,100,46,.8)'
      colour.fillRect(x + (r() - .5) * size * 1.4, y + (r() - .5) * size, 1.5 + r() * 2, 1.5 + r() * 2)
    }
  }
  for (let i = 0; i < 150; i++) flake(r() * w, row(lines[i % 4]) + (r() - .5) * 30, 3 + r() * r() * 22)
  for (let i = 0; i < 34; i++) flake(r() * w, r() * h, 4 + r() * r() * 38)
  for (let i = 0; i < 70; i++) flake(r() * w, row(r() * r() * .2), 3 + r() * r() * 22)
  // Rain has carried the rust down from the rim and both hoops.
  for (let i = 0; i < 90; i++) {
    const x = r() * w, y = row(lines[1 + i % 3]) + 6, long = 25 + r() * r() * 230, run = colour.createLinearGradient(0, y, 0, y + long)
    run.addColorStop(0, 'rgba(150,76,34,.75)'); run.addColorStop(1, 'rgba(120,60,30,0)')
    colour.fillStyle = run; colour.fillRect(x, y, 1.5 + r() * r() * 9, long)
  }
  // Scrapes from barrows and carried loads, bright where they reached bare steel.
  for (let i = 0; i < 80; i++) {
    const x = r() * w, y = row(.3 + r() * .55), long = 12 + r() * r() * 110, fall = (r() - .35) * .4
    const width = .8 + r() * 1.6
    const paint = i % 3 ? 'rgba(196,150,150,.55)' : 'rgba(178,170,160,.8)'
    for (const [c, tone] of [[colour, paint], [height, '#6a6a6a'], [shine, i % 3 ? '#00a109' : bare]] as const) {
      c.strokeStyle = tone
      c.lineWidth = width
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + long, y + long * fall)
      c.stroke()
    }
  }
  // Broken scuffs on the hoop crests and rolled edges.
  const crests = [.006, .413, .437, .8255, .8495, drumSize.high - .003]
  for (let i = 0; i < 260; i++) {
    const x = r() * w, y = row(crests[Math.floor(r() * crests.length)]) + r() * 2 - 1
    const width = 4 + r() * 32, thickness = .6 + r() * 2
    const paint = i % 3 ? 'rgba(160,148,138,.75)' : 'rgba(94,44,24,.8)'
    for (const [c, tone] of [[colour, paint], [shine, i % 3 ? bare : oxide], [height, '#737373']] as const) {
      c.fillStyle = tone
      c.fillRect(x, y, width, thickness)
    }
  }
  for (const [c, tone, x, wide] of [[height, '#b8b8b8', 190, 5], [colour, 'rgba(28,8,18,.6)', 196, 3], [colour, 'rgba(178,118,112,.5)', 189, 2]] as const) {
    c.fillStyle = tone; c.fillRect(x, 0, wide, h)
  }
  // Old splashes and dried dribbles with hard edges, and the fine crazing of sun-baked enamel.
  for (let i = 0; i < 46; i++) {
    const x = r() * w, y = r() * h * .8, long = 14 + r() * r() * 190, thick = 1 + r() * r() * 4
    const stain = ['202,190,170', '30,14,18', '156,88,40'][i % 3]
    const trail = new Path2D()
    trail.moveTo(x, y)
    for (let k = 1; k <= 12; k++) {
      trail.lineTo(x + Math.sin(k * .68 + i) * thick * .5, y + long * k / 12)
    }
    const run = colour.createLinearGradient(x, y, x, y + long)
    run.addColorStop(0, 'rgba(' + stain + ',0)')
    run.addColorStop(.75, 'rgba(' + stain + ',.19)')
    run.addColorStop(1, 'rgba(' + stain + ',.38)')
    colour.strokeStyle = run
    colour.lineWidth = thick
    colour.lineCap = 'round'
    colour.stroke(trail)
    height.strokeStyle = '#848484'
    height.lineWidth = thick
    height.stroke(trail)
  }
  for (let i = 0; i < 420; i++) {
    let x = r() * w, y = r() * h
    colour.strokeStyle = 'rgba(34,8,18,.4)'; colour.lineWidth = 1
    colour.beginPath(); colour.moveTo(x, y)
    for (let k = 0; k < 3; k++) { x += (r() - .5) * 16; y += (r() - .5) * 16; colour.lineTo(x, y) }
    colour.stroke()
  }
  // Small sharp chips down to primer and steel.
  for (let i = 0; i < 300; i++) {
    // Most of them where the drum is knocked: the hoops and the foot.
    const x = r() * w, y = i % 3 ? row(lines[i % 4]) + (r() - .5) * 110 : r() * h, size = 1.5 + r() * r() * 5
    for (const [tone, grow, dy] of [['rgba(214,170,156,.85)', 1, 1.4], [i % 4 ? '#4c2a1e' : '#8b8680', 1, 0]] as const) {
      colour.fillStyle = tone; colour.beginPath()
      colour.moveTo(x - size * grow, y + dy); colour.lineTo(x, y - size * .7 + dy); colour.lineTo(x + size, y + dy + r()); colour.lineTo(x - size * .2, y + size * .8 + dy); colour.fill()
    }
    for (const [c, tone] of [[shine, i % 4 ? oxide : bare], [height, '#666666']] as const) {
      c.fillStyle = tone
      c.fillRect(x - size * .7, y - size * .4, size * 1.4, size * .8)
    }
  }
  // Grey dust settled on the ledges, lane mud splashed up the foot.
  for (const y of [.047, .455, .868]) for (let i = 0; i < 70; i++) blot(colour, r() * w, row(y - .006) + r() * 4, 3 + r() * 9, '154,140,124,.34')
  for (let i = 0; i < 2600; i++) {
    const x = r() * w, y = row(r() * r() * r() * .32), size = 1 + r() * r() * 6
    colour.fillStyle = i % 3 ? 'rgba(64,50,38,.75)' : 'rgba(150,132,108,.6)'; colour.fillRect(x, y, size, size * .8)
    shine.fillStyle = oxide; shine.fillRect(x, y, size, size * .8)
  }
  for (let i = 0; i < 7000; i++) {
    colour.fillStyle = i % 2 ? 'rgba(20,6,16,.5)' : 'rgba(206,150,160,.3)'
    colour.fillRect(r() * w, r() * h, 1 + r() * 1.5, 1 + r() * 2.5)
  }
  // Where it has been knocked: the enamel cracked off along the fold, shadow under the upper edge and
  // scratches dragged across to bare steel.
  for (const [bearing, at, wide, tall] of knocks) {
    const cx = ((bearing / (Math.PI * 2) + .5) % 1) * w, cy = row(at), rx = wide / (Math.PI * 2) * w, ry = tall / drumSize.high * h
    // Mostly along the lower fold, where the sheet was bent hardest, in clumps and not all the way round.
    for (let i = 0; i < 7; i++) {
      const a = .15 + r() * 2.6, out = .5 + r() * .45
      const u = Math.cos(a) * out
      const v = Math.sin(a) * out + .32 * u * Math.sin(5 * bearing) - .12 * u * u
      for (let k = 0; k < 4; k++) {
        flake(cx + u * rx + (r() - .5) * 26, cy + v * ry + (r() - .5) * 14, 1.5 + r() * r() * (k ? 6 : 13))
      }
    }
    let px = cx - rx * .75, py = cy + (r() - .5) * ry * .5
    colour.strokeStyle = 'rgba(20,6,12,.4)'; colour.lineWidth = 1.5; colour.beginPath(); colour.moveTo(px, py)
    for (let k = 0; k < 8; k++) colour.lineTo(px += rx * .19, py += (r() - .5) * ry * .22)
    colour.stroke()
    for (let i = 0; i < 9; i++) {
      const x = cx + (r() - .7) * rx, y = cy + (r() - .5) * ry * 1.2
      colour.strokeStyle = 'rgba(186,176,164,' + (.45 + r() * .4) + ')'; colour.lineWidth = .8 + r() * 1.4
      colour.beginPath(); colour.moveTo(x, y); colour.lineTo(x + 14 + r() * rx * .7, y + (r() - .3) * 16); colour.stroke()
    }
  }
  // Cement slopped against the foot and left to set, grey and matt with a ragged top.
  for (let i = 0; i < 170; i++) {
    const x = ((r() < .7 ? .3 + r() * .25 : r())) * w, y = row(r() * r() * r() * .26), size = 2 + r() * r() * 15
    colour.fillStyle = 'rgba(146,140,130,' + (.3 + r() * .45) + ')'; shine.fillStyle = oxide; height.fillStyle = '#9a9a9a'
    for (const c of [colour, shine, height]) {
      c.beginPath()
      for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2, d = size * (.35 + ((k * 7 + i) % 5) * .17); c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * .7) }
      c.fill()
    }
  }
  const [map, rough, relief] = sheets.map((sheet, i) => {
    const texture = canvasMap(w, h, c => c.drawImage(sheet, 0, 0))
    // Keep the mud at the foot from bleeding over the rim in smaller mip levels.
    texture.wrapT = T.ClampToEdgeWrapping
    if (i) texture.colorSpace = T.NoColorSpace
    return texture
  })
  return { map, rough, relief }
}

// The head of the drum: dust, the tide marks of rain that stood there and rust round the rim.
function drumLid(seed: number) {
  return canvasMap(384, 384, c => {
    const r = random(seed)
    c.fillStyle = '#74334a'; c.fillRect(0, 0, 384, 384)
    for (let i = 0; i < 90; i++) {
      const x = r() * 384, y = r() * 384, R = 8 + r() * r() * 70, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, ['rgba(150,128,106,.55)', 'rgba(42,16,22,.6)', 'rgba(132,66,30,.6)'][i % 3]); g.addColorStop(1, 'rgba(116,66,50,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (const [R, x] of [[96, 214], [62, 226], [128, 204]]) {
      c.strokeStyle = 'rgba(186,166,136,.16)'; c.lineWidth = 3 + r() * 7
      c.beginPath()
      for (let k = 0; k <= 40; k++) { const a = k / 40 * Math.PI * 2, d = R * (1 + .07 * Math.sin(a * 5 + R)); c.lineTo(x + Math.cos(a) * d, 200 + Math.sin(a) * d * .85) }
      c.stroke()
    }
    const scale = 192 / lidRadius
    for (const [dx, dz, radius] of bungs) {
      const x = 192 + dx * scale, y = 192 + dz * scale, size = radius * scale
      const rust = c.createRadialGradient(x, y, size * .96, x, y, size * 1.48)
      rust.addColorStop(0, 'rgba(31,13,9,.94)')
      rust.addColorStop(.24, 'rgba(146,65,24,.68)')
      rust.addColorStop(1, 'rgba(126,58,22,0)')
      c.fillStyle = rust
      c.fillRect(x - size * 1.5, y - size * 1.5, size * 3, size * 3)
    }
    c.strokeStyle = 'rgba(112,54,24,.65)'; c.lineWidth = 12
    c.beginPath(); c.arc(192, 192, 182, 0, Math.PI * 2); c.stroke()
    for (let i = 0; i < 3000; i++) {
      c.fillStyle = ['rgba(28,14,12,.6)', 'rgba(176,160,138,.5)', 'rgba(150,80,36,.55)'][i % 3]
      c.fillRect(r() * 384, r() * 384, 1 + r() * r() * 5, 1 + r() * r() * 4)
    }
  })
}
