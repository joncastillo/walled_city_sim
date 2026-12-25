import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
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
  const map = canvasMap(256, 640, c => {
    const r = random(seed)
    c.fillStyle = '#93aca8'; c.fillRect(0, 0, 256, 640)
    for (let i = 0; i < 170; i++) {
      const x = r() * 256, y = r() * 640, R = 8 + r() * r() * 70, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, i % 3 ? 'rgba(62,58,72,.22)' : 'rgba(226,232,230,.35)'); g.addColorStop(1, 'rgba(120,120,130,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < 7000; i++) { c.fillStyle = 'rgba(48,40,58,' + r() * .45 + ')'; c.fillRect(r() * 256, r() * 640, 1.5, 1.5) }
    // Seepage runs down from the flight above, and the limewash has come away in ragged islands.
    for (let i = 0; i < 46; i++) {
      const x = r() * 256, y = r() * r() * 420, long = 50 + r() * 300, run = c.createLinearGradient(0, y, 0, y + long)
      run.addColorStop(0, i % 4 ? 'rgba(46,70,66,.45)' : 'rgba(112,84,52,.45)'); run.addColorStop(1, 'rgba(60,80,76,0)')
      c.fillStyle = run; c.fillRect(x, y, 1 + r() * r() * 9, long)
    }
    for (let i = 0; i < 22; i++) {
      const x = r() * 256, y = r() * 640, R = 4 + r() * r() * 30
      const ragged = (dy: number, tone: string) => { const q = random(seed + 90 + i); c.fillStyle = tone; c.beginPath(); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, d = R * (.5 + q()); c.lineTo(x + Math.cos(a) * d * .8, y + dy + Math.sin(a) * d) } c.fill() }
      ragged(-2.5, 'rgba(24,32,32,.6)'); ragged(0, i % 3 ? '#6f7a76' : '#b4bfb8')
    }
    const foot = c.createLinearGradient(0, 300, 0, 640)
    foot.addColorStop(0, 'rgba(34,24,46,0)'); foot.addColorStop(1, 'rgba(34,24,46,.85)')
    c.fillStyle = foot; c.fillRect(0, 300, 256, 340)
  })
  return new T.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .3 })
}

const steel = new T.MeshStandardMaterial({ color: '#57534c', metalness: .6, roughness: .46 })

// The closed well behind the grille. Kept apart, so a solid wall can press it shallow without flattening the bars.
export function stairWell(o: T.Object3D, seed: number) {
  const { w, h } = grilleOpening, r = random(seed), inner = w + .5
  // Back wall, two sides, ceiling and floor.
  const back = new T.Mesh(new T.PlaneGeometry(inner, h + .1), stairWall(seed + 1))
  back.position.set(0, h / 2, -depth)
  o.add(back)
  for (const s of [-1, 1]) box(o, [s * (inner / 2 + .02), h / 2, -depth / 2 - .02], [.04, h + .1, depth], '#3d3844')
  box(o, [0, h + .07, -depth / 2 - .02], [inner, .04, depth], '#2a2630')
  box(o, [0, .005, -depth / 2 - .02], [inner, .03, depth], '#34303a')
  // Concrete steps climbing to the left, each with a worn pale nosing laid on its front edge.
  const rise = .17, going = .2, start = inner / 2 - .04
  const concrete = stepConcrete(seed + 2, '#77738a'), worn = stepConcrete(seed + 3, '#b9b4ae')
  for (let i = 0; i < 5; i++) {
    const x = start - (i + .5) * going, top = (i + 1) * rise
    box(o, [x, top / 2, -.45], [going, top, .46], concrete)
    box(o, [x, top + .0122, -.215], [going - .002, .024, .04], worn)
  }
  // The handrail falls to the right, on two stanchions that stand on their treads.
  const foot: [number, number, number] = [w / 2 + .1, .68, -.3], head: [number, number, number] = [-w / 2 - .1, 1.34, -.3]
  rod(o, head, foot, .024, '#231c24')
  for (const t of [.25, .8]) {
    const x = head[0] + (foot[0] - head[0]) * t, y = head[1] + (foot[1] - head[1]) * t
    rod(o, [x, (Math.floor((start - x) / going) + 1) * rise, -.3], [x, y - .022, -.3], .012, '#231c24')
  }
  // Things put by under the stair, hardly lit: a tea chest, a rolled mat, an enamel basin and offcuts of angle iron.
  box(o, [.14, .165, -.115], [.27, .3, .14], '#2c2420')
  for (const y of [.03, .16, .295]) box(o, [.14, y, -.0408], [.282, .022, .008], '#3c322a')
  for (const x of [.01, .27]) box(o, [x, .165, -.04], [.022, .248, .008], '#3c322a')
  rod(o, [-.2, .02, -.11], [-.15, .58, -.14], .05, '#3b3626', 10)
  for (const y of [.14, .42]) rod(o, [-.19 + y * .087, y, -.111 - y * .054], [-.188 + y * .087, y + .022, -.112 - y * .054], .053, '#1e1a14', 10)
  const basin = new T.Mesh(new T.CylinderGeometry(.11, .075, .06, 18, 1, true), new T.MeshStandardMaterial({ color: '#76807c', roughness: .4, side: T.DoubleSide }))
  basin.position.set(.13, .346, -.12); basin.scale.z = .5; o.add(basin)
  for (const [x, lean] of [[-.09, .05], [-.06, -.03], [.02, .08]]) rod(o, [x, .02, -.09], [x + lean, .5 + r() * .12, -.11], .008, '#32222a', 5)
}

// Cast concrete: grit, pale aggregate and dirt packed low on each face.
function stepConcrete(seed: number, base: string) {
  const map = canvasMap(256, 256, c => {
    const r = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 3200; i++) {
      c.fillStyle = ['rgba(34,26,40,.45)', 'rgba(214,208,198,.35)', 'rgba(84,64,52,.35)'][i % 3]
      c.fillRect(r() * 256, r() * 256, 1 + r() * r() * 6, 1 + r() * r() * 5)
    }
    const dirt = c.createLinearGradient(0, 120, 0, 256)
    dirt.addColorStop(0, 'rgba(22,16,26,0)'); dirt.addColorStop(1, 'rgba(22,16,26,.6)')
    c.fillStyle = dirt; c.fillRect(0, 120, 256, 136)
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2, roughness: .88 })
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
export function grilleDrum(o: T.Object3D, x: number, z: number) {
  const radius = .17, high = 1.25
  const map = canvasMap(256, 512, c => {
    const r = random(71)
    c.fillStyle = '#7c3650'; c.fillRect(0, 0, 256, 512)
    for (let i = 0; i < 240; i++) {
      const x = r() * 256, y = r() * 512, R = 5 + r() * r() * 46, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, ['rgba(36,12,42,.55)', 'rgba(168,66,54,.5)', 'rgba(188,150,190,.3)'][i % 3]); g.addColorStop(1, 'rgba(90,40,70,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < 1800; i++) { c.fillStyle = i % 2 ? 'rgba(22,6,20,.55)' : 'rgba(206,150,170,.35)'; c.fillRect(r() * 256, r() * 512, 2, 2 + r() * 4) }
  })
  const skin = new T.MeshStandardMaterial({ map, roughness: .46, metalness: .35, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .12 })
  // The side, turned in one piece: rolled chimes at head and foot and two swaged hoops.
  const side: [number, number][] = [[radius - .012, 0], [radius + .008, .006], [radius + .008, .022], [radius - .002, .032]]
  for (const v of [.34, .67]) side.push([radius - .002, high * v - .03], [radius + .011, high * v - .012], [radius + .003, high * v], [radius + .011, high * v + .012], [radius - .002, high * v + .03])
  side.push([radius - .002, high - .032], [radius + .009, high - .02], [radius + .009, high - .004], [radius - .002, high], [radius - .012, high - .004], [radius - .016, high - .022])
  const body = new T.Mesh(new T.LatheGeometry(side.map(([a, b]) => new T.Vector2(a, b)), 36), skin)
  // One knock has pushed the wall in above the lower hoop.
  const p = body.geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getX(i), p.getZ(i)), dent = .02 * Math.max(0, 1 - ((a - .5) / .5) ** 2 - ((p.getY(i) - .58) / .14) ** 2)
    if (dent) p.setXYZ(i, p.getX(i) * (1 - dent / radius), p.getY(i), p.getZ(i) * (1 - dent / radius))
  }
  body.geometry.computeVertexNormals()
  body.position.set(x, 0, z)
  o.add(body)
  const lid = new T.Mesh(new T.CircleGeometry(radius - .014, 36).rotateX(-Math.PI / 2), skin)
  lid.position.set(x, high - .022, z)
  o.add(lid)
  for (const [dx, dz, r] of [[-.08, .04, .028], [.09, -.02, .017]]) {
    const bung = new T.Mesh(new T.CylinderGeometry(r, r, .012, 8), steel)
    bung.position.set(x + dx, high - .018, z + dz)
    o.add(bung)
  }
}
