import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { canvasMap } from '../../../materials/canvas-map'
import { run } from '../canopy'

// A narrow lightwell: damp walls, a slab at every storey, pipes, ropes, washing and rubbish.
// Walls are at x = +-width/2 and z = +-depth/2; y runs from 0 to height.

// Wet, patched plaster or cement. The same picture drives the shine, so streaks glisten.
function damp(base: string, seed: number, across: number, up: number) {
  const r = random(seed)
  let c0!: CanvasRenderingContext2D
  const map = canvasMap(512, 1024, c => {
    c0 = c
    c.fillStyle = base
    c.fillRect(0, 0, 512, 1024)
    for (let i = 0; i < 70; i++) {
      c.fillStyle = ['#d8ccb024', '#2a20182e', '#6b4a2a26', '#51585030'][i % 4]
      c.beginPath()
      const x = r() * 512, y = r() * 1024, s = 20 + r() * 90
      for (let k = 0; k < 11; k++) c.lineTo(x + Math.cos(k * .57) * s * (.4 + r()), y + Math.sin(k * .57) * s * (.4 + r()))
      c.fill()
    }
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = i % 3 ? '#0d0a0748' : '#efe6d030'
      c.fillRect(r() * 512, r() * 1024, 1 + r() * 2.5, 1 + r() * 2.5)
    }
    for (let i = 0; i < 520; i++) {
      c.fillStyle = ['#0b09073c', '#120e0a2a', '#3a220f24', '#e9dfc812'][i % 4]
      c.fillRect(r() * 512, r() * 1024, 1 + r() ** 3 * 30, 14 + r() ** 2 * 320)
    }
    for (let i = 0; i < 60; i++) {
      const x = r() * 512, y = r() * 1024, s = 18 + r() * 110
      const blot = c.createRadialGradient(x, y, 0, x, y, s)
      blot.addColorStop(0, '#070504b0')
      blot.addColorStop(1, '#07050400')
      c.fillStyle = blot
      c.fillRect(x - s, y - s, 2 * s, 2 * s)
    }
    // Cracks.
    c.strokeStyle = '#0c0906a0'
    for (let i = 0; i < 26; i++) {
      let x = r() * 512, y = r() * 1024
      c.lineWidth = .6 + r() * 1.6
      c.beginPath(); c.moveTo(x, y)
      for (let k = 0; k < 9; k++) c.lineTo(x += (r() - .5) * 26, y += 8 + r() * 22)
      c.stroke()
    }
  })
  // Soot gathers in the corners.
  if (across === 1) for (const [x, to] of [[0, 130], [512, 382]]) {
    const corner = c0.createLinearGradient(x, 0, to, 0)
    corner.addColorStop(0, '#050403e8')
    corner.addColorStop(1, '#05040300')
    c0.fillStyle = corner
    c0.fillRect(Math.min(x, to), 0, 130, 1024)
  }
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(across, up)
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.4, roughness: .62, metalness: .05 })
}

const flat = new Map<string, T.Material>()
function cloth(color: string) {
  let made = flat.get(color)
  if (!made) flat.set(color, made = new T.MeshStandardMaterial({ color, roughness: .9, side: T.DoubleSide }))
  return made
}

// Cloth or plastic hung from its top edge: gathered at the top, falling in deep folds with a ragged hem.
function drape(wide: number, long: number, seed: number, material: T.Material) {
  const r = random(seed), geometry = new T.PlaneGeometry(wide, long, 24, 30), v = geometry.attributes.position
  const a = r() * 6, b = r() * 6
  for (let k = 0; k < v.count; k++) {
    const u = v.getX(k) / wide, down = .5 - v.getY(k) / long
    const fold = Math.sin(u * 17 + a + Math.sin(down * 4 + b)) * .6 + Math.sin(u * 31 + b) * .25
    v.setXYZ(k,
      u * wide * (.45 + .7 * Math.sin(down * 2.3 + .35) + .12 * Math.sin(down * 9 + a)),
      -down * long * (1 + .06 * Math.sin(u * 7 + a) * down + .025 * Math.sin(u * 23 + b) * down),
      fold * wide * .22 * (.35 + down) + Math.sin(down * 6 + u * 5) * wide * .08)
  }
  for (let k = 0; k < v.count; k++) v.setZ(k, v.getZ(k) + (r() - .5) * .006 + Math.sin(v.getY(k) * 23 + v.getX(k) * 19 + a) * Math.sin(v.getX(k) * 41 - v.getY(k) * 11 + b) * .012)
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, material)
}

// A crumpled lump of paper, rag or bag.
function wad(size: number, seed: number, material: T.Material) {
  const geometry = new T.IcosahedronGeometry(size, 2), v = geometry.attributes.position
  for (let k = 0; k < v.count; k++) {
    const x = v.getX(k), y = v.getY(k), z = v.getZ(k)
    const s = 1 + Math.sin(x * 190 + seed) * .3 + Math.sin(z * 230 - y * 150 + seed) * .25
    v.setXYZ(k, x * s, y * s * .25, z * s * .8)
  }
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, material)
}

export function lightwellRuns({ width = 1.6, depth = 1.4, height = 9, seed = 6, walls = true } = {}) {
  const g = new T.Group(), r = random(seed), hw = width / 2, hd = depth / 2, steel = aged('#3a332b')
  const dark = new T.MeshStandardMaterial({ color: '#0b0a09', roughness: 1 })
  const rust = ['#3d2218', '#27201c', '#4e2a1a', '#2c2a26'].map((c) => aged(c))
  const litter = ['#aeaca6', '#8a8880', '#736f66', '#4c4d52', '#9a988f'].map(cloth)
  function heap(y: number, z: number, deep: number, count: number) {
    for (let i = 0; i < count; i++) {
      const piece = wad(.022 + r() ** 2 * .065, i, litter[i % 5])
      piece.position.set((r() - .5) * width * .95, y + r() * r() * .1, z + (r() - .5) * deep)
      piece.rotation.set((r() - .5), r() * 3, (r() - .5))
      g.add(piece)
    }
  }
  const storey = 1.55
  if (walls) {
    const face = (w: number, h: number, material: T.Material, x: number, y: number, z: number, turn: number) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), material)
      m.position.set(x, y, z); m.rotation.y = turn; g.add(m)
    }
    face(depth, height, damp('#8f7d60', seed + 1, 1, height / 3), -hw, height / 2, 0, Math.PI / 2)
    face(depth, height, damp('#3f3731', seed + 2, 1, height / 3), hw, height / 2, 0, -Math.PI / 2)
    face(width, height, damp('#96805c', seed + 3, 1, height / 3), 0, height / 2, -hd, 0)
    face(width, height * .4, new T.MeshLambertMaterial({ color: '#17130f' }), 0, height * .2, hd, Math.PI)
    const slab = damp('#938871', seed + 4, 2, .12), edge = damp('#4d4336', seed + 5, 2, .1)
    for (let y = 1.15, n = 0; y < height; y += storey, n++) {
      // A slab juts from the back wall at every storey, its edge broken and heaped with rubbish.
      const out = .14 + r() * .2
      box(g, [0, y, -hd + out / 2], [width, .09, out], edge)
      box(g, [0, y + .17, -hd + .025], [width, .26, .05], slab)
      heap(y + .07, -hd + out * .75, out * .5, Math.max(20, 90 - n * 8))
      // A window recess above it, barred, beside a patched door.
      const x = (n % 2 ? -1 : 1) * width * .2
      box(g, [x, y + .82, -hd + .012], [.46, .72, .02], dark)
      for (let k = -2; k <= 2; k++) rod(g, [x + k * .09, y + .46, -hd + .05], [x + k * .09, y + 1.18, -hd + .05], .006, steel, 5)
      for (const dy of [.62, 1.02]) box(g, [x, y + dy, -hd + .05], [.5, .016, .016], steel)
      box(g, [-x * 1.3, y + .72, -hd + .02], [.3, .74, .03], rust[n % 4])
      // Openings and ledges on the side walls.
      for (const side of [-1, 1]) {
        const z = (r() - .5) * depth * .45
        box(g, [side * (hw - .008), y + .8, z], [.014, .7, .44], dark)
        box(g, [side * (hw - .05), y + .42, z], [.1, .05, .52], edge)
        for (let k = -2; k <= 2; k++) rod(g, [side * (hw - .04), y + .45, z + k * .09], [side * (hw - .04), y + 1.15, z + k * .09], .006, steel, 5)
      }
    }
    // Rusty sheet shutters and a frame down the dark wall.
    for (let y = .7; y < height * .62; y += .62) for (const z of [-.45, 0, .45]) {
      if (r() < .25) continue
      box(g, [hw - .06, y + r() * .06, z * depth / 1.4], [.014, .54, .36], rust[Math.floor(r() * 4)])
    }
    for (let z = -hd * .92; z <= hd * .92; z += .31) rod(g, [hw - .09, .3, z], [hw - .09, height * .66, z], .011, steel, 5)
    for (let y = .4; y < height * .66; y += .62) box(g, [hw - .09, y, 0], [.025, .025, depth * .94], steel)
  }
  // Risers climb the walls, two of them stout.
  const tones = ['#5f5a4e', '#3f3d37', '#4d392b', '#6a6254']
  for (let i = 0; i < 14; i++) {
    const side = i % 3, radius = i < 3 ? .05 + r() * .015 : .01 + r() ** 2 * .024
    const along = (r() - .5) * .85
    const wall: [number, number] = side === 0 ? [-hw, along * depth] : side === 1 ? [hw, along * depth] : [along * width, -hd]
    const out: [number, number] = side === 0 ? [1, 0] : side === 1 ? [-1, 0] : [0, 1]
    const off = radius + .05 + r() * .09, x = wall[0] + out[0] * off, z = wall[1] + out[1] * off
    const top = height * (.55 + r() * .45), low = r() * height * .2
    run(g, [[wall[0], low, wall[1]], [x, low, z], [x + (r() - .5) * .08, (low + top) / 2, z], [x, top, z], [wall[0], top, wall[1]]], radius, tones[i % 4])
    for (let y = low + .5; y < top - .2; y += 1.1) box(g, [(x + wall[0]) / 2, y, (z + wall[1]) / 2], [side < 2 ? off : .03, .025, side < 2 ? .03 : off], steel)
  }
  const eye = (p: XYZ, side: number) => rod(g, p, [p[0] - side * .04, p[1], p[2]], .016, steel, 6)
  // Long ropes run up the shaft, a few lines cross it.
  for (let i = 0; i < 30; i++) {
    const side = i % 2 ? 1 : -1, z = (r() - .5) * depth * .8
    const foot: XYZ = [hw * side, .2 + r() * 2.5, z], top: XYZ = [hw * side * (r() < .7 ? 1 : -1), height * (.6 + r() * .4), z * .4 + (r() - .5) * .4]
    wire(g, [foot, [(foot[0] + top[0]) * .5 * (.45 + r() * .4), (foot[1] + top[1]) / 2, (z + top[2]) / 2 + (r() - .5) * .25], top],
      .0022 + r() ** 2 * .006, ['#8c7d5c', '#5f5a4c', '#161513', '#a3946f'][(i >> 1) % 4])
    eye(foot, side); eye(top, Math.sign(top[0]))
  }
  for (let i = 0; i < 9; i++) {
    const a: XYZ = [-hw, 1.5 + r() * (height - 1.5), (r() - .5) * depth], b: XYZ = [hw, a[1] + (r() - .35) * 2.4, (r() - .5) * depth]
    wire(g, [a, [(r() - .5) * .2, (a[1] + b[1]) / 2 - r() * r() * .4, (a[2] + b[2]) / 2], b], .0025 + r() * .004, '#1a1917')
    eye(a, -1); eye(b, 1)
  }
  // The plaster low on the back wall is paler, patched over many times.
  if (walls) for (const [x, y, w, h] of [[-.14, 1.75, .62, .9], [.34, 3.2, .5, .7], [-.3, 4.9, .45, .8]]) {
    const patch = new T.Mesh(new T.PlaneGeometry(w, h), damp('#c2a77a', seed + Math.round(y * 9), 1, 1))
    patch.position.set(x, y, -hd + .022)
    g.add(patch)
  }
  // A pole of washing across the middle.
  const rail = 2.9, rz = -hd * .6
  rod(g, [-hw, rail, rz], [hw, rail + .06, rz], .016, steel, 8)
  const wash = ['#27366b', '#8f7c2c', '#706a5d', '#1e2450', '#8f897c', '#3f2a44', '#2b407e', '#93802f']
  for (let i = 0; i < 8; i++) {
    const piece = drape(.1 + r() * .06, .35 + r() * .55, i * 7 + 1, cloth(wash[i]))
    piece.position.set(-.06 + i * .055, rail + .02 - (i % 3) * .05, rz + (i % 2) * .03)
    piece.rotation.y = (r() - .5) * .9
    g.add(piece)
  }
  // A long sack of old plastic hangs down the left side under a knot of bright cloth.
  const plastic = new T.MeshStandardMaterial({ color: '#54493a', roughness: .72, side: T.DoubleSide })
  for (const [dx, dz, wide, long] of [[0, 0, .17, 1.5], [.05, .06, .1, 1.1], [-.04, -.05, .11, 1.75]] as const) {
    const sack = drape(wide, long, 3 + Math.round(dx * 90), plastic)
    sack.position.set(-hw * .55 + dx, 2.2, .1 + dz)
    sack.rotation.y = .8 + dx * 4
    g.add(sack)
  }
  for (const [dx, dy, color] of [[0, 0, '#8d7628'], [.06, -.06, '#74332f'], [-.05, -.09, '#75694a']] as const) {
    const knot = wad(.1, 4 + dy * 100, cloth(color))
    knot.scale.y = 1.8
    knot.position.set(-hw * .55 + dx, 2.22 + dy, .11)
    g.add(knot)
  }
  wire(g, [[-hw, 2.27, .02], [-hw * .55, 2.22, .1], [hw, 2.9, -.05]], .007, '#a3946f')
  // Old pale ropes, hauled tight from low on the left to high in the middle of the back wall.
  for (let i = 0; i < 6; i++) {
    const foot: XYZ = [-hw, .5 + i * .3 + r() * .2, .3 - i * .07], top: XYZ = [-.3 + r() * .6, height * (.55 + r() * .35), -hd + .03]
    wire(g, [foot, top], .006 + r() * .004, i % 2 ? '#b9a577' : '#9c8c6a')
    eye(foot, -1); rod(g, top, [top[0], top[1], -hd], .016, steel, 6)
  }
  // Torn paper and plastic stuck on the back wall and dangling from the slab edges.
  for (let i = 0; walls && i < 26; i++) {
    const rag = drape(.03 + r() * .09, .06 + r() ** 2 * .3, i * 5 + 9, cloth(['#9f9d97', '#77736a', '#56524a', '#b0ada4'][i % 4]))
    rag.position.set((r() - .5) * width * .85, 1.12 + storey * Math.floor(r() * 3), -hd + .16 + r() * .18)
    rag.rotation.y = (r() - .5) * .8
    g.add(rag)
  }
  // Deep window openings step up the left wall, and a white tank sits by the washing.
  if (walls) for (let y = 2.6, n = 0; y < height; y += .95, n++) {
    const z = .02 + (n % 3) * .2
    box(g, [-hw + .012, y, z], [.02, .52, .3], dark)
    box(g, [-hw + .06, y - .29, z], [.12, .05, .36], rust[1])
    box(g, [-hw + .05, y + .29, z], [.1, .035, .34], rust[3])
    for (let k = -1; k <= 1; k++) rod(g, [-hw + .05, y - .26, z + k * .08], [-hw + .05, y + .26, z + k * .08], .007, steel, 5)
  }
  // The tank, sheet and gate stand on the slabs and floor, so they come only with the walls.
  const standing = g.children.length
  rod(g, [-.16, 2.45, -hd + .2], [-.16, 2.85, -hd + .2], .12, cloth('#a9a69c'), 20)
  box(g, [-.16, 2.43, -hd + .17], [.32, .03, .34], steel)
  // A pale sheet of old plastic propped at the foot, beside a barred gate.
  const sheetAt = drape(.17, .42, 91, cloth('#77736a'))
  sheetAt.position.set(.2, .98, -hd + .36)
  g.add(sheetAt)
  wire(g, [[-hw, 1.16, -hd + .36], [.2, .98, -hd + .36], [hw, 1.2, -hd + .36]], .005, '#242119')
  for (let x = -hw * .75; x < -hw * .15; x += .055) rod(g, [x, .1, -hd + .3], [x, 1.05, -hd + .3], .007, steel, 5)
  for (const y of [.2, .62, 1.02]) box(g, [-hw * .45, y, -hd + .3], [hw * .66, .022, .022], steel)
  if (!walls) g.remove(...g.children.slice(standing))
  // Rags caught over lines.
  for (let i = 0; i < 16; i++) {
    const x = (r() - .5) * width * .7, y = 1 + r() ** 1.4 * height * .7, z = (r() - .5) * depth * .7
    const rag = drape(.05 + r() * .12, .12 + r() ** 2 * .5, i * 11 + 2, cloth(['#4f4a40', '#38342d', '#625d51', '#232a35', '#44331a'][i % 5]))
    rag.position.set(x, y, z)
    rag.rotation.y = (r() - .5) * 1.6
    g.add(rag)
    wire(g, [[-hw, y + .02, z], [x, y, z], [hw, y + .08, z]], .0035, '#242119')
  }
  return g
}
