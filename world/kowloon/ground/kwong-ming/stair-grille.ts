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
export const drumSize = { radius: .17, high: 1.25, reach: .181 }

export function grilleDrum(o: T.Object3D, x: number, z: number) {
  const { radius, high } = drumSize
  const { map, rough, relief } = drumPaint(71)
  const skin = new T.MeshStandardMaterial({ map, roughnessMap: rough, roughness: 1, bumpMap: relief, bumpScale: 1.5,
    metalness: .35, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .12 })
  // The side, turned in one piece: rolled chimes at head and foot and two swaged hoops.
  const profile: [number, number][] = [[radius - .012, 0], [radius + .008, .006], [radius + .008, .022], [radius - .002, .032]]
  for (const v of [.34, .67]) profile.push([radius - .002, high * v - .03], [radius + .011, high * v - .012], [radius + .003, high * v], [radius + .011, high * v + .012], [radius - .002, high * v + .03])
  profile.push([radius - .002, high - .032], [radius + .009, high - .02], [radius + .009, high - .004], [radius - .002, high], [radius - .012, high - .004], [radius - .016, high - .022])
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
  // Each knock: its bearing, height, half width in radians, half height and depth.
  const knocks = [[.55, .6, .6, .17, .032], [-.35, 1.05, .3, .07, .009], [1, .13, .4, .08, .012]]
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getX(i), p.getZ(i)), y = p.getY(i)
    // The sheet is painted by true height, not by the step along the profile.
    uv.setY(i, y / high)
    let dent = 0
    for (const [bearing, at, wide, tall, deep] of knocks) dent += deep * Math.max(0, 1 - ((a - bearing) / wide) ** 2 - ((y - at) / tall) ** 2)
    if (dent) p.setXYZ(i, p.getX(i) * (1 - dent / radius), y, p.getZ(i) * (1 - dent / radius))
  }
  body.geometry.computeVertexNormals()
  body.position.set(x, 0, z)
  o.add(body)
  const top = drumLid(73)
  const lid = new T.Mesh(new T.CircleGeometry(radius - .0162, 72).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ map: top, bumpMap: top, bumpScale: 1, roughness: .7, metalness: .3 }))
  lid.position.set(x, high - .022, z)
  o.add(lid)
  // A large and a small bung: a pressed collar on the lid and a flat-sided plug screwed into it.
  for (const [dx, dz, r] of [[-.08, .04, .028], [.09, -.02, .017]]) {
    for (const [wide, tall, up, sides] of [[r, .006, .0031, 20], [r * .62, .006, .0092, 6]]) {
      const bung = new T.Mesh(new T.CylinderGeometry(wide * .92, wide, tall, sides), steel)
      bung.position.set(x + dx, high - .022 + up, z + dz)
      o.add(bung)
    }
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
  shine.fillStyle = '#6e6e6e'; shine.fillRect(0, 0, w, h)
  height.fillStyle = '#808080'; height.fillRect(0, 0, w, h)
  const blot = (c: CanvasRenderingContext2D, x: number, y: number, R: number, tone: string) => {
    const g = c.createRadialGradient(x, y, 0, x, y, R)
    g.addColorStop(0, 'rgba(' + tone + ')'); g.addColorStop(1, 'rgba(' + tone.replace(/[^,]+$/, '0') + ')')
    c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
  }
  // Paint faded and darkened unevenly.
  for (let i = 0; i < 260; i++) blot(colour, r() * w, r() * h, 12 + r() * r() * 130, ['38,10,30,.5', '170,74,62,.4', '186,146,160,.26'][i % 3])
  // Enamel flaked to rust: thickest at the hoops, the chimes and the foot.
  const lines = [.015, .425, .838, 1.235]
  const flake = (x: number, y: number, size: number) => {
    const shape = Array.from({ length: 13 }, (_, k) => { const a = k / 13 * Math.PI * 2, d = size * (.35 + r() * .9); return [x + Math.cos(a) * d, y + Math.sin(a) * d * .75] })
    for (const [c, tone, dy] of [[colour, 'rgba(206,150,138,.8)', 1.8], [colour, ['#7e401c', '#a05c28', '#4a281c'][Math.floor(r() * 3)], 0],
      [shine, '#f0f0f0', 0], [height, '#585858', 0]] as const) {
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
    for (const [c, tone] of [[colour, i % 3 ? 'rgba(196,150,150,.55)' : 'rgba(178,170,160,.8)'], [height, '#6a6a6a']] as const) {
      c.strokeStyle = tone; c.lineWidth = .8 + r() * 1.6
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + long, y + long * fall); c.stroke()
    }
  }
  // Hoop crests rubbed bare, and the welded seam down one side.
  for (let i = 0; i < 180; i++) {
    colour.fillStyle = ['rgba(160,148,138,.7)', 'rgba(94,44,24,.8)'][i % 2]
    colour.fillRect(r() * w, row(lines[1 + i % 2] + (r() < .5 ? .012 : -.012)), 4 + r() * 22, 2 + r() * 2)
  }
  for (const [c, tone, x, wide] of [[height, '#b8b8b8', 190, 5], [colour, 'rgba(28,8,18,.6)', 196, 3], [colour, 'rgba(178,118,112,.5)', 189, 2]] as const) {
    c.fillStyle = tone; c.fillRect(x, 0, wide, h)
  }
  // Grey dust settled on the ledges, lane mud splashed up the foot.
  for (const y of [.047, .455, .868]) for (let i = 0; i < 70; i++) blot(colour, r() * w, row(y - .006) + r() * 4, 3 + r() * 9, '154,140,124,.34')
  for (let i = 0; i < 2600; i++) {
    const x = r() * w, y = row(r() * r() * r() * .32), size = 1 + r() * r() * 6
    colour.fillStyle = i % 3 ? 'rgba(64,50,38,.75)' : 'rgba(150,132,108,.6)'; colour.fillRect(x, y, size, size * .8)
    shine.fillStyle = '#e0e0e0'; shine.fillRect(x, y, size, size * .8)
  }
  for (let i = 0; i < 7000; i++) {
    colour.fillStyle = i % 2 ? 'rgba(20,6,16,.5)' : 'rgba(206,150,160,.3)'
    colour.fillRect(r() * w, r() * h, 1 + r() * 1.5, 1 + r() * 2.5)
  }
  const [map, rough, relief] = sheets.map((sheet, i) => {
    const texture = canvasMap(w, h, c => c.drawImage(sheet, 0, 0))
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
    c.strokeStyle = 'rgba(112,54,24,.85)'; c.lineWidth = 20
    c.beginPath(); c.arc(192, 192, 182, 0, Math.PI * 2); c.stroke()
    for (let i = 0; i < 3000; i++) {
      c.fillStyle = ['rgba(28,14,12,.6)', 'rgba(176,160,138,.5)', 'rgba(150,80,36,.55)'][i % 3]
      c.fillRect(r() * 384, r() * 384, 1 + r() * r() * 5, 1 + r() * r() * 4)
    }
  })
}
