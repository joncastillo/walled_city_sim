import * as T from 'three'
import { box, rod, wire } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { paintedMap } from '../../../materials/painted'
import { wallShade } from '../opening-light'

// U14: a closed dark louvre set in a broken skim coat, a conduit bent over it, leads slung across its foot and a
// chipped pier to the right. Built facing +z like the other lane windows; the plaster face stands at `face`.
const face = .046

// Old dark paint on wood: thinned to grey primer, flaked to bare timber, dusty along the top and run with water.
function paint(base: string, r: () => number) {
  const map = canvasMap(256, 64, c => {
    c.fillStyle = base; c.fillRect(0, 0, 256, 64)
    for (let i = 0; i < 260; i++) { c.fillStyle = i % 3 ? 'rgba(12,8,12,.3)' : 'rgba(176,162,170,.14)'; c.fillRect(r() * 256, r() * 64, 2 + r() * r() * 26, 1 + r() * 3) }
    for (let i = 0; i < 22; i++) {
      const x = r() * 256, y = r() < .6 ? r() * 14 : r() * 64, R = 1.5 + r() * r() * 9
      const flake = (dy: number, color: string) => {
        c.fillStyle = color; c.beginPath()
        for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, d = R * (.4 + (Math.sin(i * 7 + k * 5) + 1) * .5); c.lineTo(x + Math.cos(a) * d * 1.8, y + dy + Math.sin(a) * d * .6) }
        c.fill()
      }
      flake(1, 'rgba(10,7,8,.8)'); flake(0, i % 3 ? '#77695c' : '#8d8588')
    }
    for (let i = 0; i < 300; i++) { c.fillStyle = 'rgba(170,148,122,' + r() * .35 + ')'; c.fillRect(r() * 256, r() * r() * 24, 1 + r() * 3, 1) }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .8, roughness: .68 })
}

// Cable sheath gone chalky, with dust lying on it.
function sheath(base: string, r: () => number) {
  const map = canvasMap(128, 32, c => {
    c.fillStyle = base; c.fillRect(0, 0, 128, 32)
    for (let i = 0; i < 220; i++) { c.fillStyle = i % 4 ? 'rgba(170,150,128,.22)' : 'rgba(8,6,8,.45)'; c.fillRect(r() * 128, r() * 32, 1 + r() * r() * 9, 1 + r() * 2) }
  })
  return new T.MeshStandardMaterial({ map, roughness: .5 })
}

export function louvreWindow(o: T.Object3D, w: number, h: number, r: () => number) {
  const at = (x: number, y: number, z: number, sx: number, sy: number, sz: number, m: T.Material) => box(o, [x, y, z], [sx, sy, sz], m)
  const bar = (a: [number, number, number], b: [number, number, number], radius: number, m: T.Material, sides = 8) => rod(o, a, b, radius, m, sides)
  const flat = (color: string) => new T.MeshStandardMaterial({ color, roughness: .95 })
  const old = (color: string) => new T.MeshStandardMaterial({ bumpMap: paintedMap('wornenamel', 'color'), color, roughness: .8 })
  const slats = ['#362c33', '#40353a', '#2f272f', '#453b3d'].map(tone => paint(tone, r)), frame = paint('#2c232a', r)

  // The skim coat: its edge wanders, with a few larger bites where pieces have dropped off.
  const x0 = -w / 2 - .27, x1 = w / 2 + .1, y0 = -h / 2 - .25, y1 = h / 2 + .28, edge: [number, number][] = []
  for (const [ax, ay, bx, by] of [[x0, y0, x1, y0 + .02], [x1, y0 + .02, x1, y1], [x1, y1, x0 + .02, y1 - .02], [x0 + .02, y1 - .02, x0, y0]]) {
    const long = Math.hypot(bx - ax, by - ay), n = Math.ceil(long / .022), nx = -(by - ay) / long, ny = (bx - ax) / long
    let bite = 0
    for (let i = 0; i < n; i++) {
      if (r() < .05) bite = .018 + r() * .03
      const k = (r() - .5) * .014 + bite
      bite *= .6
      edge.push([ax + (bx - ax) * i / n + nx * k, ay + (by - ay) * i / n + ny * k])
    }
  }
  // It breaks down to the wall in two uneven steps rather than standing as a cut board.
  let wide = .035
  const rings = edge.map(([x, y]) => {
    wide = Math.max(.018, Math.min(.07, wide + (r() - .5) * .018))
    const ring = (d: number, z: number) => [Math.max(x0 + d, Math.min(x1 - d, x)), Math.max(y0 + d, Math.min(y1 - d, y)), z]
    return [[x, y, .0015], ring(wide * .36, .025 + r() * .009), ring(wide + .012, face)]
  })
  // Painted to the skin itself: blotches, cracks from the corners, patched render and the damp below the sill.
  const field = canvasMap(512, 640, c => {
    const px = (x: number) => (x - x0) / (x1 - x0) * 512, py = (y: number) => (y1 - y) / (y1 - y0) * 640
    c.fillStyle = '#776c72'; c.fillRect(0, 0, 512, 640)
    const blot = (x: number, y: number, R: number, color: string) => { const g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, color); g.addColorStop(1, 'rgba(100,90,100,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2) }
    for (let i = 0; i < 520; i++) blot(r() * 512, r() * 640, 5 + r() * r() * 80, i % 3 ? 'rgba(40,32,40,.16)' : 'rgba(176,164,166,.14)')
    for (let i = 0; i < 9000; i++) { c.fillStyle = i % 2 ? 'rgba(24,18,24,.35)' : 'rgba(202,192,196,.24)'; c.fillRect(r() * 512, r() * 640, 1 + r() * 2, 1 + r() * 2) }
    // Where the skim has dropped off, coarse grey render shows with a lit lower lip.
    for (const [x, y, R] of [[x0 + .09, y0 + .14, 46], [x0 + .05, h * .1, 24], [x1 - .06, y1 - .08, 30]]) {
      const pts = Array.from({ length: 22 }, (_, i) => [px(x) + Math.cos(i / 22 * 6.283) * R * (.6 + r() * .6), py(y) + Math.sin(i / 22 * 6.283) * R * (.8 + r() * .7)])
      const trace = (dy: number) => { c.beginPath(); for (const [a, b] of pts) c.lineTo(a, b + dy); c.closePath() }
      c.fillStyle = 'rgba(190,180,182,.65)'; trace(4); c.fill()
      c.fillStyle = '#4c4446'; trace(0); c.fill()
      c.save(); c.clip(); for (let i = 0; i < 320; i++) { c.fillStyle = i % 3 ? 'rgba(20,14,18,.55)' : 'rgba(158,144,136,.5)'; c.fillRect(px(x) - R * 1.5 + r() * R * 3, py(y) - R * 2 + r() * R * 4, 2 + r() * 4, 2 + r() * 3) } c.restore()
    }
    c.strokeStyle = 'rgba(22,16,22,.75)'
    for (const [sx, sy, dx, dy] of [[-w / 2, h / 2, -1, 1], [w / 2, -h / 2, .4, -1], [-w / 2, -h / 2, -1, -.6], [w * .1, h / 2, .2, 1]]) {
      let x = px(sx), y = py(sy)
      for (let i = 0; i < 12; i++) {
        c.beginPath(); c.moveTo(x, y)
        x += dx * 9 + (r() - .5) * 12; y -= dy * 9 + (r() - .5) * 10
        c.lineTo(x, y); c.lineWidth = 2 - i * .13; c.stroke()
      }
    }
    for (let i = 0; i < 46; i++) {
      const x = px(-w / 2 - .06 + r() * (w + .12)), y = py(-h / 2 - .02), long = 30 + r() * r() * 170
      const g = c.createLinearGradient(0, y, 0, y + long); g.addColorStop(0, 'rgba(26,18,26,' + (.25 + r() * .4) + ')'); g.addColorStop(1, 'rgba(26,18,26,0)')
      c.fillStyle = g; c.fillRect(x, y, 1 + r() * r() * 10, long)
    }
    // Rust weeps from the hinge side and grime packs round the frame.
    for (let i = 0; i < 14; i++) {
      const x = px(-w / 2 - r() * .03), y = py((i % 2 ? h * .3 : -h * .3) - .02), long = 20 + r() * 80
      const g = c.createLinearGradient(0, y, 0, y + long); g.addColorStop(0, 'rgba(112,58,28,.45)'); g.addColorStop(1, 'rgba(112,58,28,0)')
      c.fillStyle = g; c.fillRect(x, y, 1 + r() * 4, long)
    }
    c.strokeStyle = 'rgba(18,12,18,.3)'
    for (const k of [4, 10, 18]) { c.lineWidth = k; c.strokeRect(px(-w / 2), py(h / 2), px(w / 2) - px(-w / 2), py(-h / 2) - py(h / 2)) }
  })
  field.repeat.set(1 / (x1 - x0), 1 / (y1 - y0)); field.offset.set(-x0 / (x1 - x0), -y0 / (y1 - y0))
  const coat = new T.MeshStandardMaterial({ map: field, bumpMap: field, bumpScale: 1.6, roughness: .95 })
  const under = coat.clone(); under.color.set('#bcb2aa')
  // UVs are the position in metres, so the painting runs unbroken from the face down the broken edge.
  const surface = (points: number[][], m: T.Material, index?: number[]) => {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(points.flatMap(p => [p[0], p[1]]), 2))
    if (index) g.setIndex(index)
    g.computeVertexNormals()
    o.add(new T.Mesh(g, m))
  }
  const broken: number[] = []
  rings.forEach((_, i) => {
    const a = i * 3, b = (i + 1) % rings.length * 3
    for (const k of [0, 1]) broken.push(a + k, b + k, b + k + 1, a + k, b + k + 1, a + k + 1)
  })
  surface(rings.flat(), under, broken)
  const inner = rings.map(p => new T.Vector2(p[2][0], p[2][1])).filter((p, i, all) => p.distanceTo(all[(i + 1) % all.length]) > 1e-5)
  const skin = new T.Shape(inner), hw = w / 2 + .001, hh = h / 2 + .001
  skin.holes.push(new T.Path([[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([x, y]) => new T.Vector2(x * hw, y * hh))))
  const plate = new T.Mesh(new T.ShapeGeometry(skin), coat)
  plate.position.z = face
  o.add(plate)
  // The four sides of the opening.
  const sides: number[][] = [], corner = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]]
  corner.forEach(([ax, ay], i) => {
    const [bx, by] = corner[(i + 1) % 4], a = [ax, ay], b = [bx, by]
    sides.push([...a, .01], [...b, face], [...b, .01], [...a, .01], [...a, face], [...b, face])
  })
  surface(sides, under)
  at(0, 0, .02, w, h, .01, flat('#181216'))

  // Each slat's lower lip is rubbed to a paler, broken edge.
  const rubbed = [flat('#776a6c'), flat('#5e5258'), flat('#7a6452')], dust = flat('#66564c')
  for (let y = -h / 2 + .03, k = 0; y < h / 2 - .02; y += .034, k++) {
    // Each half is its own blade, a little out of true; one on the right has slipped its end.
    for (const s of [-1, 1]) {
      const slipped = k === 5 && s > 0, blade = new T.Group(), long = w / 2 - .02
      blade.position.set(s * w / 4, y - (slipped ? .012 : (r() - .5) * .003), 0); blade.rotation.z = slipped ? -.13 : (r() - .5) * .016; o.add(blade)
      const m = slats[Math.floor(r() * 4)], tilt = -.42 + (r() - .5) * .16
      const g = new T.BoxGeometry(long, .022, .006, 10, 1, 1), p = g.attributes.position
      // Warped along its length, its front corner nicked here and there.
      const bow = (r() - .5) * .004, phase = r() * 6, nick = (r() - .5) * long, broke = r() < .3 ? .003 + r() * .004 : 0
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), low = p.getY(i) < 0 && p.getZ(i) > 0
        p.setY(i, p.getY(i) + bow * Math.cos(x / long * 3.1416) + (low ? Math.sin(x * 130 + phase) * .0006 + (Math.abs(x - nick) < .03 ? broke : 0) : 0))
      }
      g.computeVertexNormals()
      const board = new T.Mesh(g, m)
      board.position.z = .034; board.rotation.x = tilt; blade.add(board)
      for (let x = -long / 2 + .004; x < long / 2 - .02;) {
        const run = Math.min(long / 2 - .004 - x, .02 + r() * r() * .12)
        if (r() < .72) box(blade, [x + run / 2, -.0105, .0425], [run, .0022 + r() * .0016, .0026], rubbed[Math.floor(r() * 3)])
        x += run + .004 + r() * .012
      }
      if (r() < .5) box(blade, [(r() - .5) * w * .2, .0096, .037], [.02 + r() * .07, .0016, .006], dust)
    }
  }
  for (const x of [-w / 2 + .012, 0, w / 2 - .012]) at(x, 0, .052, x ? .022 : .02, h - .002, .012, frame)
  for (const y of [-h / 2 + .013, -h * .2, h / 2 - .013]) at(0, y, .0555, w - .005, .022, .012, frame)
  // Two rusty butt hinges, screw heads at the joints and a ring pull hung from its staple.
  const hinge = old('#6b4a38'), screw = old('#765440')
  for (const y of [-h * .3, h * .3]) {
    at(-w / 2 + .03, y, .064, .05, .03, .005, hinge)
    for (let k = -1; k < 2; k++) bar([-w / 2 + .002, y + k * .021 - .01, .067], [-w / 2 + .002, y + k * .021 + .01, .067], .0068, hinge)
    for (const x of [.018, .044]) bar([-w / 2 + x, y, .066], [-w / 2 + x, y, .0695], .0042, screw)
  }
  for (const y of [-h / 2 + .013, -h * .2, h / 2 - .013]) for (const x of [-w / 2 + .012, 0, w / 2 - .012]) bar([x, y, .06], [x, y, .065], .0045, screw)
  const rx = w * .16, ry = -h * .06
  at(rx, ry + .022, .0515, .018, .028, .004, hinge)
  bar([rx, ry + .022, .034], [rx, ry + .022, .062], .0035, screw)
  const ring = new T.Mesh(new T.TorusGeometry(.022, .0038, 8, 24), screw); ring.position.set(rx, ry, .06); o.add(ring)
  at(0, -h / 2 - .03, .075, w + .09, .026, .07, paint('#51464b', r)).rotation.x = .12

  pier(o, w, h, field, r)
  wallShade(o, w + .02, .03, { y: -h / 2 - .02, z: .052, strength: .6 })

  // The conduit lies on the plaster, from a round box up over the head and into the pier.
  const steel = sheath('#4c4648', r), black = sheath('#29232a', r), grey = sheath('#5c5259', r), brown = sheath('#46342c', r)
  const lie = face + .0135, top = h / 2 + .16, cx = -w / 2 - .09
  wire(o, [[cx, h * .28, lie], [cx, h * .42, lie], [cx + .012, h / 2 + .09, lie], [cx + .05, h / 2 + .14, lie], [-w / 2 + .03, top, lie], [w * .05, top, lie], [w * .3, top, lie], [w / 2 + .085, top, lie]], .012, steel)
  const can = old('#4c4648')
  bar([cx, h * .26, face + .001], [cx, h * .26, face + .028], .032, can, 18)
  bar([cx, h * .26, face + .028], [cx, h * .26, face + .033], .027, can, 18)
  for (const s of [-1, 1]) bar([cx + s * .013, h * .26, face + .032], [cx + s * .013, h * .26, face + .036], .0035, screw)
  wire(o, [[-w / 2 - .22, h / 2 + .33, .012], [-w / 2 - .228, h / 2 + .24, face + .007], [-w / 2 - .23, h * .14, face + .007], [-w / 2 - .19, -h * .12, face + .012], [-w / 2 - .14, -h * .25, face + .007], [-w / 2 - .08, -h * .46, .12], [-w / 2 + .03, -h * .52, .14]], .005, black)
  // Tin saddles strapped over each run and nailed either side.
  const tin = old('#75665a')
  for (const [x, y, z, radius, turn] of [[-w / 2 - .23, h * .14, face + .007, .0065, 0], [-w / 2 - .14, -h * .25, face + .007, .0065, -.5], [cx, h * .42, lie, .0135, 0], [w * .05, top, lie, .0135, Math.PI / 2]]) {
    const clip = new T.Group(); clip.position.set(x, y, 0); clip.rotation.z = turn; o.add(clip)
    const strap = new T.Mesh(new T.TorusGeometry(radius, .0028, 6, 12, Math.PI), tin)
    strap.position.z = z; strap.rotation.x = Math.PI / 2; clip.add(strap)
    for (const s of [-1, 1]) {
      rod(clip, [s * radius, 0, face + .001], [s * radius, 0, z], .0028, tin, 6)
      box(clip, [s * (radius + .007), 0, face + .0025], [.014, .011, .003], tin)
      rod(clip, [s * (radius + .009), 0, face + .004], [s * (radius + .009), 0, face + .007], .0032, screw, 8)
    }
  }
  // The bundle slung across the foot, both ends of each run turning back into the wall.
  for (let i = 0; i < 6; i++) {
    const y = -h * .48 - i * .022 + r() * .03
    wire(o, [[-w / 2 - .35, y + .02, .016], [-w / 2 - .3, y + r() * .04, .09], [-w / 2, y - r() * .03, .14 + r() * .02], [w * .05, y - .02 + r() * .03, .15], [w / 2 + .05, y + i * .018, .16], [w / 2 + .3, y + .14 - i * .02, .15], [w / 2 + .35, y + .15 - i * .02, .016]], .005 + r() * .007, [black, black, grey, black, brown, grey][i])
  }
  const lead = old('#2a2428')
  at(-w * .12, -h * .52, .13, .05, .09, .05, lead)
  wire(o, [[-w * .12, -h * .6, .175], [w * .3, -h * .48, .178], [w / 2 + .3, -h * .28, .175], [w / 2 + .36, -h * .26, .016]], .009, grey)
  for (let i = 0; i < 7; i++) {
    const x = -w / 2 - .25 + r() * .2, y = -h * .5 - r() * .08
    wire(o, [[x, y, .12], [x + .05 + r() * .06, y + (r() - .5) * .1, .17], [x + .12 + r() * .08, y - r() * .07, .13]], .003 + r() * .005, i % 3 ? black : brown)
  }
}

// The pier that stands out to the right: rendered by hand, so it leans and swells, its arrises knocked away.
function pier(o: T.Object3D, w: number, h: number, field: T.Texture, r: () => number) {
  const tall = h + .5, g = new T.BoxGeometry(.2, tall, .12, 8, 56, 4), p = g.attributes.position
  const colors = new Float32Array(p.count * 3)
  const chips = Array.from({ length: 16 }, (_, i) => ({ side: i % 5 < 3 ? -1 : 1, y: (r() - .5) * tall, half: .012 + r() * r() * .07, deep: .006 + r() * .018 }))
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), side = Math.sign(x)
    const arris = Math.abs(x) > .099 ? 1 : Math.abs(x) > .074 ? .35 : 0, front = z > .059 ? 1 : z > .029 ? .35 : 0
    let chip = 0
    for (const c of chips) if (c.side === side) chip = Math.max(chip, c.deep * Math.max(0, 1 - ((y - c.y) / c.half) ** 2))
    // The break is ragged, not a smooth scoop.
    chip *= .75 + .25 * Math.sin(y * 410 + x * 90) + .2 * Math.sin(y * 170)
    const bite = chip * arris * front, worn = .006 * arris * front
    const swell = Math.sin(y * 7.3 + 1) * .004 + Math.sin(y * 23 + x * 31) * .0018
    p.setXYZ(i, x - side * (bite + worn) + swell, y + (Math.abs(y) > tall / 2 - .001 ? Math.sin(x * 67) * .012 + Math.sin(x * 190) * .004 : 0),
      z - bite * .9 - worn + (z > 0 ? Math.sin(x * 47 + y * 19) * .0016 + swell * .5 : 0))
    // Fresh breaks show the sandy bedding under the grimy face.
    const bare = Math.min(1, bite / .008)
    colors.set([1 + bare * .35, 1 + bare * .2, 1 - bare * .05], i * 3)
  }
  g.setAttribute('color', new T.BufferAttribute(colors, 3))
  g.computeVertexNormals()
  const map = field.clone(); map.repeat.set(.3, 1); map.offset.set(0, 0)
  const m = new T.Mesh(g, new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.6, color: '#c9c3e6', roughness: .95, vertexColors: true }))
  m.position.set(w / 2 + .17, -.02, .07)
  o.add(m)
}
