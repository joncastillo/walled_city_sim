import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { canvasMap } from '../../../materials/canvas-map'
import { entryLines } from './entry-lines'
import { wornLedge } from './ledge'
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

// Washed thin and hung in the damp for weeks: the weave, faded patches, soot at the folds and a dirty hem.
const flat = new Map<string, T.MeshStandardMaterial>()
function cloth(color: string) {
  let made = flat.get(color)
  if (made) return made
  const r = random(parseInt(color.slice(1), 16) + 5)
  const map = canvasMap(256, 256, c => {
    c.fillStyle = color; c.fillRect(0, 0, 256, 256)
    for (let y = 0; y < 256; y += 3) { c.fillStyle = y % 2 ? '#0000000e' : '#ffffff05'; c.fillRect(0, y, 256, 1); c.fillRect(y, 0, 1, 256) }
    // Upright creases.
    for (let i = 0; i < 26; i++) {
      c.fillStyle = i % 3 ? '#0d0a072a' : '#f0e8d618'
      c.fillRect(r() * 256, r() * 80, 2 + r() * r() * 16, 80 + r() * 200)
    }
    for (let i = 0; i < 34; i++) {
      const x = r() * 256, y = r() * 256, size = 8 + r() * 52
      const blot = c.createRadialGradient(x, y, 0, x, y, size)
      blot.addColorStop(0, i % 4 ? '#1c140c58' : '#cfc3a840'); blot.addColorStop(1, i % 4 ? '#1c140c00' : '#cfc3a800')
      c.fillStyle = blot; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    const hem = c.createLinearGradient(0, 256, 0, 150)
    hem.addColorStop(0, '#140f0a80'); hem.addColorStop(1, '#140f0a00')
    c.fillStyle = hem; c.fillRect(0, 150, 256, 106)
    c.fillStyle = '#00000040'; c.fillRect(0, 244, 256, 3); c.fillRect(0, 8, 256, 3)
  })
  flat.set(color, made = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.2, roughness: .94, side: T.DoubleSide }))
  return made
}

// Old polythene: creased all over, smeared brown, shining along the creases.
function polythene(color: string, seed: number) {
  const r = random(seed)
  const map = canvasMap(256, 512, c => {
    c.fillStyle = color; c.fillRect(0, 0, 256, 512)
    for (let i = 0; i < 240; i++) {
      const x = r() * 256, y = r() * 512, dx = (r() - .5) * 60, dy = 10 + r() * 90
      c.strokeStyle = i % 2 ? '#120e0850' : '#e6dcc030'
      c.lineWidth = 1 + r() * r() * 7
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + dx, y + dy * .4, x + dx * .4, y + dy); c.stroke()
    }
    for (let i = 0; i < 40; i++) {
      const x = r() * 256, y = r() * 512, size = 14 + r() * 80
      const blot = c.createRadialGradient(x, y, 0, x, y, size)
      blot.addColorStop(0, '#1a120a66'); blot.addColorStop(1, '#1a120a00')
      c.fillStyle = blot; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.6, roughness: .66, metalness: 0, side: T.DoubleSide })
}

// Rags knotted up into a soft lumpy bundle.
function bundle(size: number, seed: number, material: T.Material) {
  const geometry = new T.SphereGeometry(size, 26, 18), v = geometry.attributes.position, p = new T.Vector3()
  for (let k = 0; k < v.count; k++) {
    p.fromBufferAttribute(v, k).multiplyScalar(1 / size)
    const lump = 1 + .2 * Math.sin(p.x * 5 + seed) * Math.sin(p.y * 4 - p.z * 3) + .07 * Math.sin(p.y * 9 + p.x * 7 + seed)
    v.setXYZ(k, p.x * size * lump * .85, p.y * size * lump * (p.y < 0 ? 1.25 : .8), p.z * size * lump * .7)
  }
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, material)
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
function wad(size: number, seed: number, material: T.Material, detail = 2) {
  const geometry = new T.IcosahedronGeometry(size, detail), v = geometry.attributes.position
  for (let k = 0; k < v.count; k++) {
    const x = v.getX(k), y = v.getY(k), z = v.getZ(k)
    const s = 1 + Math.sin(x * 190 + seed) * .3 + Math.sin(z * 230 - y * 150 + seed) * .25
    v.setXYZ(k, x * s, y * s * .25, z * s * .8)
  }
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, material)
}

// storey and first place the ledges. tall adds washing poles, lines and rags up a high shaft. door is a way in through
// the +x wall, as [from, to, head] along z.
export function lightwellRuns({ width = 1.6, depth = 1.4, height = 9, seed = 6, walls = true, storey = 1.55, first = 1.15,
  tall = false, door = undefined as [number, number, number] | undefined, endOpen = 0 } = {}) {
  const g = new T.Group(), r = random(seed), hw = width / 2, hd = depth / 2, steel = aged('#3a332b')
  const dark = new T.MeshStandardMaterial({ color: '#0b0a09', roughness: 1 })
  const rust = ['#3d2218', '#27201c', '#4e2a1a', '#2c2a26'].map((c) => aged(c))
  const litter = (tall ? ['#8b877d', '#6c675c', '#524a3c', '#37383c', '#776f5c'] : ['#aeaca6', '#8a8880', '#736f66', '#4c4d52', '#9a988f']).map(cloth)
  function heap(y: number, z: number, deep: number, count: number, grille = false) {
    for (let i = 0; i < count; i++) {
      const piece = wad(.022 + r() ** 2 * .065, i, litter[i % 5], tall ? 1 : 2)
      piece.position.set((r() - .5) * width * .95, y + r() * r() * .1, z + (r() - .5) * deep)
      piece.rotation.set((r() - .5), r() * 3, (r() - .5))
      if (tall) {
        // Seat the lowest vertex on the ledge or the nearest bar of the grille.
        const bottom = new T.Vector3(0, Infinity, 0), v = new T.Vector3()
        const vertices = piece.geometry.attributes.position
        for (let j = 0; j < vertices.count; j++) {
          v.fromBufferAttribute(vertices, j).applyQuaternion(piece.quaternion)
          if (v.y < bottom.y) bottom.copy(v)
        }
        piece.position.y = y - bottom.y
        const toe = piece.position.x + bottom.x
        piece.position.x = (grille
          ? -hw + .06 + .11 * T.MathUtils.clamp(Math.round((toe + hw - .06) / .11), 0, Math.floor((width - .06) / .11))
          : T.MathUtils.clamp(toe, -hw + .04, hw - .04)) - bottom.x
        piece.position.z = T.MathUtils.clamp(piece.position.z + bottom.z, z - deep / 2, z + deep / 2) - bottom.z
      }
      g.add(piece)
    }
  }
  // Whether a thing at z on the +x wall, this high up, would stand in the doorway.
  const barred = (z: number, low: number, half = 0) => !!door && low < door[2] && z + half > door[0] && z - half < door[1]
  if (walls) {
    const face = (w: number, h: number, material: T.Material, x: number, y: number, z: number, turn: number) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), material)
      m.position.set(x, y, z); m.rotation.y = turn; g.add(m)
    }
    face(depth, height, damp('#8f7d60', seed + 1, 1, height / 3), -hw, height / 2, 0, Math.PI / 2)
    const right = damp('#3f3731', seed + 2, 1, height / 3)
    if (door) {
      const [from, to, head] = door
      face(from + hd, head, right, hw, head / 2, (from - hd) / 2, -Math.PI / 2)
      face(hd - to, head, right, hw, head / 2, (to + hd) / 2, -Math.PI / 2)
      face(depth, height - head, right, hw, (height + head) / 2, 0, -Math.PI / 2)
    } else face(depth, height, right, hw, height / 2, 0, -Math.PI / 2)
    face(width, height, damp(tall ? '#8a6f4e' : '#96805c', seed + 3, 1, height / 3), 0, height / 2, -hd, 0)
    // Grey-brown drips run down the far wall from the joint under every ledge.
    if (tall) for (let y = first; y < height; y += storey) for (let i = 0; i < 5; i++) {
      const long = .25 + r() * 1.3
      const drip = new T.Mesh(new T.PlaneGeometry(.015 + r() * .05, long), cloth(['#241a10', '#3a2a18', '#17120d'][i % 3]))
      drip.position.set((r() - .5) * width * .9, y - long / 2, -hd + .006 + i * .001)
      g.add(drip)
    }
    // A barred window and a soil pipe with its branches low on the far wall.
    if (tall) {
      const centre = Math.min(.28, hw - .32), soil = Math.max(-.55, .08 - hw)
      box(g, [centre, 1.5, -hd + .012], [.6, .8, .02], dark)
      for (const y of [1.08, 1.92]) box(g, [centre, y, -hd + .04], [.6, .025, .08], steel)
      for (let x = centre - .28; x <= centre + .281; x += .08) rod(g, [x, 1.08, -hd + .07], [x, 1.92, -hd + .07], .008, steel, 5)
      run(g, [[soil, 0, -hd + .1], [soil, 2.1, -hd + .1], [-.3, 2.35, -hd + .1], [width / 2, 2.4, -hd + .1]], .06, '#4d392b')
      run(g, [[soil, 1.2, -hd + .1], [.1, .95, -hd + .14], [Math.min(.62, hw - .025), .9, -hd + .1]], .032, '#3f3d37')
    }
    // endOpen leaves the foot of the +z end clear, for a way in.
    face(width, height * .4 - endOpen, new T.MeshLambertMaterial({ color: '#17130f' }), 0, (height * .4 + endOpen) / 2, hd - .006, Math.PI)
    const slab = damp('#938871', seed + 4, 2, .12), edge = damp('#4d4336', seed + 5, 2, .1)
    for (let y = first, n = 0; y < height; y += storey, n++) {
      // A slab juts from the back wall at every storey, its edge broken and heaped with rubbish.
      // Up a tall shaft some ledges reach well out, as far as half the well.
      const out = (.14 + r() * .2) * (tall ? 1.3 + (n % 3) * .7 : 1)
      if (tall) wornLedge(g, width, -hd, y, out, edge, slab, seed + n * 137)
      else {
        box(g, [0, y, -hd + out / 2], [width, .09, out], edge)
        box(g, [0, y + .17, -hd + .025], [width, .26, .05], slab)
      }
      heap(y + (tall ? .045 : .07), -hd + out * .75, out * .5, tall ? Math.round(50 + out * 90) : Math.max(20, 90 - n * 8))
      if (tall) {
        // Paper and plastic hang off the broken edge over a drain pipe slung under it.
        rod(g, [-hw, y - .09, -hd + out - .05], [hw, y - .12 - r() * .1, -hd + out - .05], .022, rust[n % 4], 8)
        for (let i = 0; i < 6; i++) {
          const rag = drape(.04 + r() * .14, .08 + r() ** 2 * .55, n * 31 + i, cloth(['#77736a', '#5d5748', '#46423a', '#8a857a'][i % 4]))
          rag.position.set((r() - .5) * width * .9, y - .022, -hd + out)
          rag.rotation.y = (r() - .5) * .9
          g.add(rag)
        }
      }
      // A window recess above it, barred, beside a patched door.
      const x = (n % 2 ? -1 : 1) * width * .2
      box(g, [x, y + .82, -hd + .012], [.46, .72, .02], dark)
      for (let k = -2; k <= 2; k++) rod(g, [x + k * .09, y + .46, -hd + .05], [x + k * .09, y + 1.18, -hd + .05], .006, steel, 5)
      for (const dy of [.62, 1.02]) box(g, [x, y + dy, -hd + .03], [.5, .016, .06], steel)
      box(g, [-x * 1.3, y + .72, -hd + .015], [.3, .74, .03], rust[n % 4])
      // Openings and ledges on the side walls.
      for (const side of [-1, 1]) {
        const z = (r() - .5) * depth * .45
        if (side > 0 && barred(z, y + .4, .26)) continue
        box(g, [side * (hw - .008), y + .8, z], [.014, .7, .44], dark)
        box(g, [side * (hw - .05), y + .42, z], [.1, .05, .52], edge)
        for (let k = -2; k <= 2; k++) rod(g, [side * (hw - .04), y + .445, z + k * .09], [side * (hw - .04), y + 1.15, z + k * .09], .006, steel, 5)
      }
    }
    // Rusty sheet shutters and a frame down the dark wall.
    for (let y = .7; y < height * .62; y += .62) for (const z of [-.45, 0, .45]) {
      if (r() < .25 || barred(z * depth / 1.4, y - .3, .19)) continue
      box(g, [hw - .06, y + r() * .06, z * depth / 1.4], [.014, .54, .36], rust[Math.floor(r() * 4)])
    }
    for (let z = -hd * .92; z <= hd * .92; z += .31) rod(g, [hw - .09, barred(z, .3) ? door![2] : .3, z], [hw - .09, height * .66, z], .011, steel, 5)
    for (let y = door ? door[2] + .1 : .4; y < height * .66; y += .62) box(g, [hw - .09, y, 0], [.025, .025, depth * .94], steel)
  }
  // Risers climb the walls, two of them stout.
  const tones = ['#5f5a4e', '#3f3d37', '#4d392b', '#6a6254']
  for (let i = 0; i < 14; i++) {
    const side = i % 3, radius = i < 3 ? .05 + r() * .015 : .01 + r() ** 2 * .024
    const along = (r() - .5) * .85
    const wall: [number, number] = side === 0 ? [-hw, along * depth] : side === 1 ? [hw, along * depth] : [along * width, -hd]
    const out: [number, number] = side === 0 ? [1, 0] : side === 1 ? [-1, 0] : [0, 1]
    const off = radius + .05 + r() * .09, x = wall[0] + out[0] * off, z = wall[1] + out[1] * off
    const top = height * (.55 + r() * .45)
    let low = r() * height * .2
    // A riser over the doorway starts at its head.
    if (side === 1 && barred(along * depth, low, .08)) low = door![2] + .05
    run(g, [[wall[0], low, wall[1]], [x, low, z], [x + (r() - .5) * .08, (low + top) / 2, z], [x, top, z], [wall[0], top, wall[1]]], radius, tones[i % 4])
    for (let y = low + .5; y < top - .2; y += 1.1) box(g, [(x + wall[0]) / 2, y, (z + wall[1]) / 2], [side < 2 ? off : .03, .025, side < 2 ? .03 : off], steel)
  }
  const eye = (p: XYZ, side: number) => rod(g, p, [p[0] - side * .04, p[1], p[2]], .016, steel, 6)
  // Long ropes run up the shaft, a few lines cross it.
  for (let i = 0; i < 30; i++) {
    const side = i % 2 ? 1 : -1, z = (r() - .5) * depth * .8
    const foot: XYZ = [hw * side, .2 + r() * 2.5, z], top: XYZ = [hw * side * (r() < .7 ? 1 : -1), height * (.6 + r() * .4), z * .4 + (r() - .5) * .4]
    if (side > 0 && barred(z, foot[1], .1)) foot[1] = door![2] + .05
    wire(g, [foot, [(foot[0] + top[0]) * .5 * (.45 + r() * .4), (foot[1] + top[1]) / 2 - (tall ? r() * 4 : 0), (z + top[2]) / 2 + (r() - .5) * .25], top],
      .0022 + r() ** 2 * .006, (tall ? ['#4c4535', '#2b2923', '#161513', '#776b50'] : ['#8c7d5c', '#5f5a4c', '#161513', '#a3946f'])[(i >> 1) % 4])
    eye(foot, side); eye(top, Math.sign(top[0]))
  }
  for (let i = 0; i < 9; i++) {
    const a: XYZ = [-hw, 1.5 + r() * (height - 1.5), (r() - .5) * depth], b: XYZ = [hw, a[1] + (r() - .35) * 2.4, (r() - .5) * depth]
    wire(g, [a, [(r() - .5) * .2, (a[1] + b[1]) / 2 - r() * r() * .4, (a[2] + b[2]) / 2], b], .0025 + r() * .004, '#1a1917')
    eye(a, -1); eye(b, 1)
  }
  // The plaster low on the back wall is paler, patched over many times.
  if (walls) for (const [x, y, w, h] of tall ? [[-.5, 4.6, .5, .8], [.45, 8.1, .55, 1], [-.2, 13.4, .7, .9]] : [[-.14, 1.75, .62, .9], [.34, 3.2, .5, .7], [-.3, 4.9, .45, .8]]) {
    const patch = new T.Mesh(new T.PlaneGeometry(w, h), damp('#c2a77a', seed + Math.round(y * 9), 1, 1))
    patch.position.set(T.MathUtils.clamp(x, -hw+w/2, hw-w/2), y, -hd + .022)
    g.add(patch)
  }
  // A pole of washing across the middle.
  const rail = 2.9, rz = tall ? -hd + .88 : -hd * .6
  rod(g, [-hw, rail, rz], [hw, rail + .06, rz], .016, steel, 8)
  const wash = ['#333c5c', '#81723f', '#6b665a', '#252b44', '#837d70', '#40303f', '#394668', '#85763e']
  for (let i = 0; i < 8; i++) {
    const piece = drape(.1 + r() * .06, .35 + r() * .55, i * 7 + 1, cloth(wash[i]))
    if (tall) {
      const x = (i - 3.5) * Math.min(.18, (width - .2) / 7)
      piece.position.set(x, rail + .06 * (x + hw) / width, rz)
    } else piece.position.set(-.06 + i * .055, rail + .02 - (i % 3) * .05, rz + (i % 2) * .03)
    piece.rotation.y = (r() - .5) * .9
    g.add(piece)
  }
  // A long sack of old plastic hangs down the left side under a knot of bright cloth.
  const plastic = polythene('#5a4f3f', seed + 70)
  for (const [dx, dz, wide, long] of [[0, 0, .17, 1.5], [.05, .06, .1, 1.1], [-.04, -.05, .11, 1.75]] as const) {
    const sack = drape(wide, long, 3 + Math.round(dx * 90), plastic)
    sack.position.set(-hw * .55 + dx, 2.2, .1 + dz)
    sack.rotation.y = .8 + dx * 4
    g.add(sack)
  }
  for (const [dx, dy, color] of [[0, 0, '#7c6a37'], [.06, -.06, '#5f3a32'], [-.05, -.09, '#675e48']] as const) {
    const knot = bundle(.1, 4 + dy * 100, cloth(color))
    knot.scale.y = 1.5
    knot.position.set(-hw * .55 + dx, 2.22 + dy, .11)
    g.add(knot)
  }
  wire(g, [[-hw, 2.27, .02], [-hw * .55, 2.22, .1], [hw, 2.9, -.05]], .007, '#a3946f')
  // Up a tall shaft: more washing on poles, lines, rags and plastic at every floor.
  // The top two floors stay clear, so the patch of sky shows.
  if (tall) for (let y = first + storey * 1.6, n = 0; y < height - 6; y += storey, n++) {
    const z = ((n * 5) % 7 / 7 - .5) * depth * .7
    const rise = (r() - .5) * .2
    rod(g, [-hw, y, z], [hw, y + rise, z], .016, steel, 6)
    const from = Math.min((r() - .7) * width * .5, hw - .18 - (1 + n % 4) * .14)
    for (let i = 0; i < 2 + n % 4; i++) {
      const piece = drape(.16 + r() * .2, .5 + r() * .8, n * 17 + i, cloth(['#353d5e', '#a08f52', '#514260', '#827c6f', '#3a4566', '#93844c'][(n + i * 2) % 6]))
      const x = from + i * .14
      piece.position.set(x, y + rise * (x + hw) / width, z)
      piece.rotation.y = (r() - .5) * .9
      g.add(piece)
    }
    for (let i = 0; i < 2; i++) {
      const a: XYZ = [-hw, y + r() * storey, (r() - .5) * depth], b: XYZ = [hw, y + r() * storey, (r() - .5) * depth]
      wire(g, [a, [0, (a[1] + b[1]) / 2 - r() * .25, (a[2] + b[2]) / 2], b], .003 + r() * .006, ['#161513', '#242119', '#8c7d5c'][i % 3])
    }
    for (const side of [-1, 1]) {
      const rag = drape(.1 + r() * .2, .2 + r() * .6, n * 23 + side + 3, cloth(['#9f9d97', '#56524a', '#4f4a40', '#77736a'][(n + side + 1) % 4]))
      rag.position.set(side * hw * (.55 + r() * .3), y + storey * .5, (r() - .5) * depth * .8)
      const { x, y: at, z } = rag.position
      rod(g, [side * hw, at, z], [x, at, z], .012, steel, 6)
      rag.rotation.y = Math.PI / 2 + (r() - .5)
      g.add(rag)
    }
  }
  if (tall) {
    // Cables tied in bundles up both walls, slack between their ties.
    for (let i = 0; i < 22; i++) {
      const side = i % 2 ? 1 : -1, x = side * (hw - .1 - (i % 3) * .025), z = -hd * .7 + (i % 5) * depth * .16
      const points: XYZ[] = [[x, side > 0 && barred(z, 0, .2) ? door![2] : .4, z]]
      while (points[points.length - 1][1] < height - 2) points.push([x - side * r() * .12, points[points.length - 1][1] + 1.2 + r() * 1.6, z + (r() - .5) * .3])
      for (const p of [points[0], points[points.length - 1]])
        rod(g, [side * hw, p[1], p[2]], p, .014, steel, 6)
      wire(g, points, .005 + r() * .009, ['#161513', '#242119', '#3a3128'][i % 3])
    }
    // Caged balconies built out of the walls, stuffed with washing and junk.
    for (let y = first + storey * .55, n = 0; y < height - 2; y += storey, n++) {
      const side = n % 2 ? 1 : -1, out = .25 + (n % 3) * .08, long = .55 + r() * .5, z = (r() - .5) * (depth - long - .3)
      const x = side * (hw - out), mid = side * (hw - out / 2)
      box(g, [mid, y, z], [out, .05, long], rust[n % 4])
      for (let dz = -long / 2; dz <= long / 2 + .001; dz += long / 7) {
        rod(g, [x, y, z + dz], [x, y + .7, z + dz], .008, steel, 5)
        rod(g, [x, y, z + dz], [side * hw, y - .02, z + dz], .008, steel, 5)
      }
      for (const dy of [.36, .7]) rod(g, [x, y + dy, z - long / 2], [x, y + dy, z + long / 2], .012, steel, 6)
      for (let i = 0; i < 4; i++) {
        const piece = drape(.1 + r() * .12, .25 + r() * .5, n * 41 + i, cloth(['#6b665a', '#837d70', '#333c5c', '#4f4a40', '#81723f', '#66655f'][(n + i) % 6]))
        piece.position.set(x, y + .7, z + (i / 3 - .5) * long * .85 + (r() - .5) * .02)
        piece.rotation.y = Math.PI / 2 + (r() - .5) * .5
        g.add(piece)
      }
    }
    // A grille under the lowest ledge, with what has dropped on it: paper, bags and short lengths of pipe.
    const low = first - .34, far = -hd + .66
    for (let x = -hw + .06; x < hw; x += .11) rod(g, [x, low, -hd], [x, low, far], .008, steel, 5)
    for (const z of [-hd + .22, -hd + .44, far]) rod(g, [-hw, low, z], [hw, low, z], .014, steel, 6)
    heap(low + .008, -hd + .42, .42, 110, true)
    for (let i = 0; i < 7; i++) {
      const x0 = (r() - .5) * width * .8, z0 = -hd + .1 + r() * .115
      const x1 = (r() - .5) * width * .8, z1 = far - r() * .2
      const radius = .012 + r() * .022, rest = low + .014 + radius
      rod(g, [x0, rest, z0], [x1, rest, z1], radius, rust[i % 4], 6)
    }
    for (let i = 0; i < 12; i++) {
      const rag = drape(.04 + r() * .13, .08 + r() ** 2 * .5, 301 + i, cloth(['#77736a', '#5d5748', '#8a857a', '#6b604c'][i % 4]))
      rag.position.set((r() - .5) * width * .92, low, far - r() * .01)
      rag.rotation.y = (r() - .5)
      g.add(rag)
    }
    // Long sheets of old plastic caught high on the left side.
    const sheeting = polythene('#76684a', seed + 71)
    for (const [i, y] of [6.4, 10.9, 17.5].entries()) {
      const sheet = drape(.55 - i * .1, 3.2 - i * .5, 57 + i, sheeting)
      sheet.position.set(-hw + .32, y, (i - 1) * depth * .22)
      rod(g, [-hw, y, sheet.position.z], [-hw + .32, y, sheet.position.z], .012, steel, 6)
      sheet.rotation.y = 1.1 + i * .7
      g.add(sheet)
    }
  }
  // Keep the same random sequence for the paper and rags below.
  const overhead = tall && walls && depth >= 2.5 && endOpen > 0
  if (overhead) entryLines(g, hw, hd, endOpen, rust[2], seed)
  for (let i = 0; i < 6; i++) {
    const foot: XYZ = [-hw, .5 + i * .3 + r() * .2, .3 - i * .07]
    const top: XYZ = [-.3 + r() * .6, height * (.55 + r() * .35), -hd + .03]
    const radius = .006 + r() * .004
    if (overhead) continue
    wire(g, [foot, top], radius, i % 2 ? '#b9a577' : '#9c8c6a')
    eye(foot, -1)
    rod(g, top, [top[0], top[1], -hd], .016, steel, 6)
  }
  // Torn paper and plastic stuck on the back wall and dangling from the slab edges.
  for (let i = 0; walls && i < 26; i++) {
    const rag = drape(.03 + r() * .09, .06 + r() ** 2 * .3, i * 5 + 9, cloth((tall ? ['#77736a', '#5d5748', '#46423a', '#8a857a'] : ['#9f9d97', '#77736a', '#56524a', '#b0ada4'])[i % 4]))
    rag.position.set((r() - .5) * width * .85, 1.12 + storey * Math.floor(r() * 3), -hd + .16 + r() * .18)
    if (tall) {
      const { x, y, z } = rag.position
      rod(g, [x, y, -hd], [x, y, z], .006, steel, 5)
    }
    rag.rotation.y = (r() - .5) * .8
    g.add(rag)
  }
  // Deep window openings step up the left wall, and a white tank sits by the washing.
  if (walls) for (let y = 2.6, n = 0; y < height; y += .95, n++) {
    const z = .02 + (n % 3) * .2
    box(g, [-hw + .012, y, z], [.02, .52, .3], dark)
    box(g, [-hw + .06, y - .29, z], [.12, .05, .36], rust[1])
    box(g, [-hw + .05, y + .29, z], [.1, .035, .34], rust[3])
    for (let k = -1; k <= 1; k++) rod(g, [-hw + .05, y - .265, z + k * .08], [-hw + .05, y + .2725, z + k * .08], .007, steel, 5)
  }
  // The tank, sheet and gate stand on the slabs and floor, so they come only with the walls.
  const standing = g.children.length
  // Keep the tank below the grille and clear of the drain across the back wall.
  const base = tall ? first - .79 : 2.445
  rod(g, [-.16, base, -hd + .3], [-.16, base + .4, -hd + .3], .12, aged('#8b887c'), 20)
  for (const y of [.02, .2, .38]) rod(g, [-.16, base + y, -hd + .3], [-.16, base + y + .016, -hd + .3], .126, rust[1], 20)
  box(g, [-.16, base - .015, -hd + .225], [.32, .03, .45], steel)
  // A pale sheet of old plastic propped at the foot, beside a barred gate.
  const sheetAt = drape(.17, .42, 91, cloth('#77736a'))
  sheetAt.position.set(.2, .98, -hd + .36)
  g.add(sheetAt)
  wire(g, [[-hw, 1.16, -hd + .36], [.2, .98, -hd + .36], [hw, 1.2, -hd + .36]], .005, '#242119')
  for (let x = -hw * .75; x < -hw * .15; x += .055) rod(g, [x, 0, -hd + .3], [x, 1.05, -hd + .3], .007, steel, 5)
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
