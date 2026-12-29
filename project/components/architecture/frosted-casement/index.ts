import * as T from 'three'
import { pegStay } from './peg-stay'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod, wire, random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { pebbled } from '../../../materials/pebbled-glass'
import { roomGlow, wallShade } from '../opening-light'

// Old green paint on steel: chipped to grey primer, with rust bleeding from the chips. `scale` adds the heavier
// flaking of a member that water stands on.
function paintedSteel(seed: number, scale = 0) {
  const r = random(seed)
  const map = canvasMap(256, 256, c => {
    c.fillStyle = '#48564a'; c.fillRect(0, 0, 256, 256)
    const bloom = (tone: string, count: number, most: number) => {
      for (let i = 0; i < count; i++) {
        const x = r() * 256, y = r() * 256, R = 3 + r() * most, g = c.createRadialGradient(x, y, 0, x, y, R)
        g.addColorStop(0, tone); g.addColorStop(1, 'rgba(90,80,50,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
      }
    }
    bloom('rgba(34,40,28,.5)', 60, 34); bloom('rgba(120,132,108,.3)', 40, 24); bloom('rgba(128,66,26,.62)', 46, 17); bloom('rgba(158,166,148,.34)', 34, 15)
    // Ragged chips, mostly rust, a few down to dull primer.
    for (let i = 0; i < 300; i++) {
      const x = r() * 256, y = r() * 256, R = .4 + r() ** 4 * 3
      c.fillStyle = i % 4 ? 'rgba(98,52,24,.8)' : 'rgba(146,146,128,.75)'; c.beginPath()
      for (let k = 0; k < 7; k++) { const a = k * .9, d = R * (.35 + r()); c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * 1.5) }
      c.fill()
    }
    bloom('rgba(92,44,14,.82)', scale, 20); bloom('rgba(30,18,10,.6)', scale >> 1, 9)
    for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(112,56,20,' + (.15 + r() * .3) + ')'; c.fillRect(r() * 256, r() * 256, 1 + r() * 2, 8 + r() * 40) }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  const made = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.4, roughness: .55, metalness: .15,
    emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .06 })
  made.userData.grain = .45
  return made
}

// A length of rolled steel: arrises softened so each catches its own line of light, and the paint laid at true
// size, one tile of the map to 32 cm, each bar taking its own part of it.
function section(o: T.Object3D, at: [number, number, number], size: [number, number, number], material: T.Material, r: () => number) {
  const geometry = new RoundedBoxGeometry(...size, 1, Math.min(.0026, Math.min(...size) * .22))
  const p = geometry.attributes.position, n = geometry.attributes.normal, uv = geometry.attributes.uv
  const du = r(), dv = r()
  for (let i = 0; i < uv.count; i++) {
    const x = p.getX(i) + at[0], y = p.getY(i) + at[1], z = p.getZ(i) + at[2]
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i))
    const [u, v] = ax > ay && ax > az ? [z, y] : ay > az ? [x, z] : [x, y]
    uv.setXY(i, u / .32 + du, v / .32 + dv)
  }
  const m = new T.Mesh(geometry, material)
  m.position.set(...at)
  o.add(m)
}

// Old linseed putty gone hard: dun, split across, and black where it has parted from the steel.
function oldPutty(seed: number) {
  const r = random(seed)
  const map = canvasMap(512, 32, c => {
    c.fillStyle = '#7c755f'; c.fillRect(0, 0, 512, 32)
    for (let i = 0; i < 150; i++) {
      c.fillStyle = ['rgba(48,42,28,.3)', 'rgba(164,156,132,.3)', 'rgba(72,82,66,.3)'][i % 3]
      c.beginPath(); c.ellipse(r() * 512, r() * 32, 2 + r() * 15, 1 + r() * 7, 0, 0, 7); c.fill()
    }
    // A few splits across it, most stopping part way.
    for (let i = 0; i < 16; i++) {
      const x = r() * 512, from = r() < .5 ? 0 : 32, to = from ? 32 - 10 - r() * 22 : 10 + r() * 22
      c.strokeStyle = 'rgba(30,26,16,' + (.3 + r() * .4) + ')'; c.lineWidth = .5 + r() * 1.1
      c.beginPath(); c.moveTo(x, from); c.lineTo(x + (r() - .5) * 4, (from + to) / 2); c.lineTo(x + (r() - .5) * 7, to); c.stroke()
    }
    // Sand in the mix and grit stuck to it.
    for (let i = 0; i < 700; i++) { c.fillStyle = i % 3 ? 'rgba(36,30,20,' + r() * .5 + ')' : 'rgba(176,168,146,' + r() * .4 + ')'; c.fillRect(r() * 512, r() * 32, 1 + r(), 1 + r()) }
    // The dirty seam against the steel.
    c.fillStyle = 'rgba(20,18,12,.55)'; c.fillRect(0, 0, 512, 4)
  })
  map.wrapS = T.RepeatWrapping
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.2, roughness: .93, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .02 })
}

// The bead round a pane of w by h: a knifed slope from the steel down to the glass, mitred at the corners, its
// lower edge wandering and here and there broken away. The pane's centre is x, y and its face is at z = glass.
function puttyBead(o: T.Object3D, x: number, y: number, w: number, h: number, glass: number, material: T.Material, r: () => number) {
  const points: number[] = [], uvs: number[] = []
  for (let side = 0; side < 4; side++) {
    const long = side % 2 ? h : w, deep = (side % 2 ? w : h) / 2, turn = side * Math.PI / 2
    const cos = Math.round(Math.cos(turn)), sin = Math.round(Math.sin(turn)), steps = Math.ceil(long / .012), shift = r()
    let lost = 0
    const rows = Array.from({ length: steps + 1 }, (_, i) => {
      const u = -long / 2 + long * i / steps, end = i === 0 || i === steps
      if (!end && !lost && r() < .045) lost = 1 + Math.floor(r() * 3)
      const bare = !end && lost > 0
      if (lost) lost--
      const wide = end ? .01 : bare ? .004 + r() * .002 : .009 + r() * .0022
      const inner = Math.max(-long / 2 + wide, Math.min(long / 2 - wide, u))
      // Outer edge against the steel, the back of the knifed face, and its foot on the glass.
      const at = (along: number, in_: number, z: number) => {
        const a = along, b = -deep + in_
        return [x + a * cos - b * sin, y + a * sin + b * cos, z]
      }
      return { u: u / .5 + shift, p: [at(u, 0, glass + (bare ? .0022 : .0068 + r() * .0012)), at(inner, wide, glass + .0006)] }
    })
    for (let i = 0; i < steps; i++) {
      const a = rows[i], b = rows[i + 1]
      for (const [row, edge] of [[a, 0], [b, 0], [b, 1], [a, 0], [b, 1], [a, 1]] as const) {
        points.push(...row.p[edge]); uvs.push(row.u, edge ? 0 : 1)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geometry.computeVertexNormals()
  o.add(new T.Mesh(geometry, material))
}

// Old brown packing tape: torn across at both ends, creased, dusty at the edges.
function tapeStrip(seed: number) {
  const r = random(seed)
  const map = canvasMap(256, 64, c => {
    c.clearRect(0, 0, 256, 64)
    c.fillStyle = 'rgba(122,92,48,.82)'; c.beginPath()
    for (let y = 4; y <= 60; y += 7) c.lineTo(3 + r() * 12, y)
    for (let y = 60; y >= 4; y -= 7) c.lineTo(253 - r() * 12, y + (r() - .5) * 3)
    c.fill()
    c.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 26; i++) {
      const x = r() * 256
      c.strokeStyle = i % 2 ? 'rgba(214,182,122,.4)' : 'rgba(56,38,16,.4)'; c.lineWidth = .6 + r() * 2
      c.beginPath(); c.moveTo(x, r() * 30); c.lineTo(x + (r() - .5) * 26, 34 + r() * 30); c.stroke()
    }
    c.fillStyle = 'rgba(40,30,16,.45)'; c.fillRect(0, 4, 256, 4); c.fillRect(0, 56, 256, 4)
    for (let i = 0; i < 420; i++) { c.fillStyle = 'rgba(30,24,14,' + r() * .5 + ')'; c.fillRect(r() * 256, r() * 64, 1 + r(), 1 + r()) }
    c.globalCompositeOperation = 'source-over'
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  return new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .34, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .05 })
}

// Cement cast in place: mottled and sooty in the pits.
function castCement(seed: number) {
  const r = random(seed)
  const map = canvasMap(256, 256, c => {
    c.fillStyle = '#77736a'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 110; i++) {
      const x = r() * 256, y = r() * 256, R = 4 + r() * 30, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, i % 3 ? 'rgba(44,40,30,.42)' : 'rgba(176,170,152,.34)'); g.addColorStop(1, 'rgba(100,96,84,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    // Sand and grit, fine and uneven.
    for (let i = 0; i < 7000; i++) { c.fillStyle = i % 3 ? 'rgba(38,35,28,' + r() * .34 + ')' : 'rgba(196,188,170,' + r() * .3 + ')'; c.fillRect(r() * 256, r() * 256, .5 + r() ** 3 * 2, .5 + r() ** 3 * 1.6) }
    for (let i = 0; i < 14; i++) {
      let x = r() * 256, y = r() * 256
      c.strokeStyle = 'rgba(30,27,20,' + (.3 + r() * .35) + ')'; c.lineWidth = .5 + r() * .8; c.beginPath(); c.moveTo(x, y)
      for (let k = 0; k < 7; k++) c.lineTo(x += (r() - .5) * 11, y += r() * 7)
      c.stroke()
    }
  })
  // Extruded faces take their UVs in metres.
  map.repeat.set(1.7, 1.7)
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.6, roughness: .95, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .025 })
}

// A length of sill or lintel from x0 to x1, its section given as [z, y] points, with arrises knocked about.
function moulding(o: T.Object3D, x0: number, x1: number, section: [number, number][], material: T.Material, breaks: [number, number][] = []) {
  const shape = new T.Shape(section.map(([z, y]) => new T.Vector2(-z, y)))
  const geometry = new T.ExtrudeGeometry(shape, { depth: x1 - x0, steps: 90, bevelEnabled: false })
  geometry.rotateY(Math.PI / 2).translate(x0, 0, 0)
  const at = geometry.attributes.position, back = Math.min(...section.map(([z]) => z)), front = Math.max(...section.map(([z]) => z))
  const middle = (Math.min(...section.map(([, y]) => y)) + Math.max(...section.map(([, y]) => y))) / 2
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    // The same point always moves the same way, so the faces stay closed. Chips only cut inward.
    const wave = .5 + .5 * Math.sin(x * 41 + y * 90) * Math.sin(x * 17 + 2), chip = Math.max(0, Math.sin(x * 23 + z * 50) * Math.sin(x * 57 + y * 31)) ** 6
    // Corners knocked off the front arrises where something carried past has struck them.
    const bite = breaks.reduce((deep, [bx, size]) => Math.max(deep, size * T.MathUtils.smoothstep(1 - Math.abs(x - bx) / (size * 3), 0, .8)), 0)
    const struck = z > front - .012 ? bite * (.8 + .2 * Math.sin(x * 110 + y * 40)) : 0
    if (z > back + .001) at.setXYZ(i, x, y - wave * .0018 - chip * .003 - (y > middle ? struck : -struck * .6), z - wave * .0025 - chip * .007 - struck)
  }
  geometry.computeVertexNormals()
  const { uv, normal } = geometry.attributes
  for (let i = 0; i < uv.count; i++) {
    if (Math.abs(normal.getX(i)) > .7) uv.setXY(i, at.getZ(i), at.getY(i))
    else uv.setXY(i, at.getX(i), at.getY(i) - at.getZ(i))
  }
  dirty(geometry, (x, y, z) => {
    // Soot lies thickest in the angle against the frame and at the two ends, green-black where water stands.
    const corner = Math.max(0, 1 - (z - back) / .06), ends = Math.max(0, 1 - Math.min(x - x0, x1 - x) / .09)
    const patch = .5 + .5 * Math.sin(x * 29 + z * 61) * Math.sin(x * 11 + y * 17 + 1)
    const k = 1 - .3 * corner - .25 * ends - .2 * patch
    return [k * .98, k, k * .94]
  })
  const m = new T.Mesh(geometry, material)
  o.add(m)
  return m
}

// Grime laid over a cement surface as a tint at each point.
function dirty(geometry: T.BufferGeometry, tone: (x: number, y: number, z: number) => number[]) {
  const p = geometry.attributes.position
  const colours = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) colours.set(tone(p.getX(i), p.getY(i), p.getZ(i)), i * 3)
  geometry.setAttribute('color', new T.BufferAttribute(colours, 3))
}

// The mortar a frame is made good with: trowelled up against one jamb and feathered out, raggedly, onto the wall.
// `edge` is the frame's outer face and `out` the way from it, -1 to the left and 1 to the right. It stops short of
// the wall plane at z = -.043.
function makingGood(o: T.Object3D, edge: number, out: number, y0: number, y1: number, material: T.Material, seed: number) {
  const r = random(seed)
  // Across the band: distance out as a part of its width, and how far it stands.
  const across: [number, number][] = [[0, -.0415], [0, .003], [.22, .005], [.45, -.006], [.7, -.025], [.88, -.036], [1, -.0415]]
  const steps = Math.ceil((y1 - y0) / .012)
  // A wandering line: random values some centimetres apart, eased between.
  const knots = Array.from({ length: 64 }, () => r())
  const drift = (y: number, pitch: number, from: number) => {
    const u = (y - y0) / pitch + from, i = Math.floor(u)
    return T.MathUtils.lerp(knots[i % 64], knots[(i + 1) % 64], T.MathUtils.smoothstep(u - i, 0, 1))
  }
  const points: number[] = [], uvs: number[] = [], index: number[] = []
  for (let i = 0; i <= steps; i++) {
    const y = y0 + (y1 - y0) * i / steps
    // The trowel's edge wanders, and here and there a flake has come away.
    const flake = Math.max(0, drift(y, .045, 31) - .72) * 1.3
    const width = (.04 + drift(y, .13, 0) * .018 + (r() - .5) * .003) * (1 - flake)
    across.forEach(([t, z], k) => {
      const inside = k > 1 && k < across.length - 1
      const x = edge + out * (.001 + t * width)
      const lumpy = inside ? Math.max(-.0405, z + (drift(y, .06, k * 9) - .5) * .006 + (r() - .5) * .0012) : z
      // A foot that stops short of the sill dies back to the wall, so its end is not left open.
      const deep = i === 0 && y0 > .1 && k ? -.0415 : lumpy
      points.push(x, y, deep); uvs.push(x - out * deep, y)
    })
  }
  const n = across.length
  for (let i = 0; i < steps; i++) for (let k = 0; k < n - 1; k++) {
    const a = i * n + k, b = a + 1, d = a + n, c = d + 1
    index.push(...out > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c])
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  dirty(geometry, (x, y, z) => {
    // A black seam where it has shrunk from the steel, damp rising from the sill, grime at the feather edge.
    const far = Math.abs(x - edge)
    const seam = far < .004 ? .45 : 0, damp = .35 * Math.max(0, 1 - (y - y0) / .45), lip = z < -.03 ? .1 : 0
    const patch = .5 + .5 * Math.sin(y * 23 + x * 90) * Math.sin(y * 7.1 + seed)
    const k = 1.04 - seam - damp - lip - .26 * patch
    return [k, k * .98, k * .93]
  })
  o.add(new T.Mesh(geometry, material))
}

// The dirty water that has run off the sill: a soaked band under the drip and a rust tail from the drain hole.
function sillRuns(o: T.Object3D, x: number, top: number, w: number, h: number, z: number, seed: number) {
  const r = random(seed)
  const map = canvasMap(256, 256, c => {
    // Water finds its own way down rough render: each trail wanders, thins, and leaves its silt in broken patches.
    const run = (at: number, wide: number, long: number, tone: string, strength: number) => {
      let x = at
      for (let y = 0; y < long; y += 3) {
        const left = 1 - y / long
        x += (r() - .5) * 2.2
        c.fillStyle = 'rgba(' + tone + ',' + strength * left * (.45 + r() * .55) + ')'
        c.beginPath(); c.ellipse(x + (r() - .5) * wide * .5, y, Math.max(.5, wide * (.35 + left * .65) * (.6 + r() * .6)), 2.6 + r() * 2, 0, 0, 7); c.fill()
      }
    }
    c.filter = 'blur(1px)'
    for (let i = 0; i < 90; i++) run(14 + r() * 228, .6 + r() * r() * 4, 16 + r() ** 3 * 200, '22,19,11', .12 + r() * .28)
    // The soaked, mouldy line just under the drip.
    for (let i = 0; i < 420; i++) {
      c.fillStyle = 'rgba(24,23,13,' + (.08 + r() * .22) + ')'; c.beginPath()
      c.ellipse(14 + r() * 228, r() * r() * 34, 1 + r() * 4, 1 + r() * 3, 0, 0, 7); c.fill()
    }
    // Heavier at the sill's ends, where the water gathers, and rust from the drain hole.
    run(22, 5, 215, '22,18,10', .5); run(233, 4, 180, '22,18,10', .46)
    run(176, 3.5, 240, '106,52,20', .7); run(180, 1.6, 170, '146,78,30', .65)
    c.filter = 'none'
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .95 }))
  m.position.set(x, top - h / 2, z)
  o.add(m)
}

// A steel casement with pebbled glass: a fixed column of three panes, one leaf swung out to its left and, under
// both, a low light across the whole width, split into a narrow and a wide pane.
// The fixed column is centred on x = 0; the bottom of the frame sits on y = 0.
// Nothing reaches behind z = -.043, so the wall may stand just behind that. `leftWallFrom` is the height from which
// there is wall behind the left jamb, for a window that laps over an opening lower down.
export function frostedCasement(o: T.Object3D, { height = 1.42, open = .62, seed = 9, leftWallFrom = .0475 } = {}) {
  const r = random(seed)
  const steel = paintedSteel(seed + 1)
  const putty = oldPutty(seed + 6)
  // Its own streams, so the glass keeps its dirt whatever is drawn on the steel.
  const cut = random(seed + 7), knife = random(seed + 8)
  const rusted = new T.MeshStandardMaterial({ color: '#5c3a24', roughness: .7, metalness: .35, emissive: '#1a0e06', emissiveIntensity: .3 })
  // Iron fittings gone brown, bright only where hands have rubbed them.
  const brassWorn = new T.MeshStandardMaterial({ map: paintedSteel(seed + 2).map, color: '#c29a68', roughness: .36, metalness: .6, emissive: '#2a1c0c', emissiveIntensity: .25 })
  const cement = castCement(seed + 3)
  cement.vertexColors = true
  // The bottom rail, where rain and washing water stand.
  const scaled = paintedSteel(seed + 9, 70)
  // Rails fit between the stiles. Leave a hairline at each joint and under the raised rib.
  const half = .015, gap = .0004
  const stile = (p: T.Object3D, x: number, low: number, top: number, z = 0) => {
    section(p, [x, (low + top) / 2, z - .004], [2 * half, top - low, .027], steel, cut)
    section(p, [x, (low + top) / 2, z + .014], [.011, top - low - .012, .0084], steel, cut)
  }
  const rail = (p: T.Object3D, left: number, right: number, y: number, z = .004, finish = steel) => {
    const span = right - left - 2 * gap, x = (left + right) / 2
    section(p, [x, y, z - .004], [span, 2 * half, .027], finish, cut)
    section(p, [x, y, z + .014], [span - .005, .011, .0084], finish, cut)
  }
  // The head of a fixing screw on a stile's rib where a rail crosses it, its slot turned as it was left.
  const screw = (p: T.Object3D, x: number, y: number, z = 0) => {
    rod(p, [x, y, z + .0185], [x, y, z + .0205], .0046, rusted, 10)
    const slot = box(p, [x, y, z + .021], [.0074, .0012, .0006], '#17110c')
    slot.rotation.z = cut() * Math.PI
  }
  // Measure the glass between the inside edges of the uprights and the centres of the two rails.
  function pane(p: T.Object3D, left: number, right: number, low: number, top: number,
    warm: number, lift: number, silt: number, crack?: [number, number]) {
    const x = (left + right) / 2, y = (low + top) / 2
    const w = right - left - 2 * gap, h = top - low - 2 * (half + gap)
    box(p, [x, y, -.01], [w, h, .008], pebbled(r, warm, lift, w, h, crack, silt))
    puttyBead(p, x, y, w, h, -.006, putty, knife)
  }
  const upper = new T.Group()
  upper.position.y = .425
  o.add(upper)
  const head = height - upper.position.y
  for (const x of [-.15, .15]) stile(upper, x, half + gap, head + half)
  for (const y of [.275, .615, head]) rail(upper, -.135, .135, y)
  pane(upper, -.135, .135, 0, .275, .75, .2, .55)
  pane(upper, -.135, .135, .275, .615, .75, .2, .3, [.6, .28])
  pane(upper, -.135, .135, .615, head, .75, .2, .12)

  // The transom runs over both lower lights. Only the left jamb continues past it.
  const foot = new T.Group()
  o.add(foot)
  pane(foot, -.32, .14, .063, .425, .4, .17, .7)
  pane(foot, -.5, -.35, .063, .425, .15, .09, .4)
  for (const x of [-.335, .155]) stile(foot, x, .063 + half + gap, .425 - half - gap, .002)
  rail(foot, -.5, .17, .063, .006, scaled)
  rail(foot, -.5, .17, .425, .006)
  stile(o, -.515, .048, height + .02)
  rail(o, -.533, .17, height + .036, .002)
  // The room behind the leaf, with two security bars.
  const room = roomGlow(o, .365, height - .39, {
    x: -.335, y: (height + .43) / 2, z: -.035, seed: seed + 4, tone: [128, 100, 70], lampAt: [.3, .4],
  }).material
  // A lamp is on somewhere inside, so the opening is dim rather than a black hole.
  room.emissive.set('#ffffff'); room.emissiveMap = room.map; room.emissiveIntensity = .55
  for (const x of [-.472, -.29]) rod(o, [x, .441, -.02], [x, height + .02, -.02], .007, steel, 8)

  const inner = new T.Group()
  const hinge = new T.Vector3(-.176, 0, .014)
  inner.rotation.y = open
  inner.position.set(-.023, 0, 0).applyEuler(inner.rotation).add(hinge)
  o.add(inner)
  for (const x of [-.34, 0]) stile(inner, x, .445, height + .011)
  for (const y of [.46, .76, 1.08, height - .004]) rail(inner, -.325, -.015, y)
  for (const [low, top] of [[.46, .76], [.76, 1.08], [1.08, height - .004]]) {
    pane(inner, -.325, -.015, low, top, .2, .11, low < .5 ? .45 : .2)
  }
  for (const x of [-.15, .15]) for (const y of [.275, .615]) screw(upper, x, y)
  for (const x of [-.335, .145]) for (const y of [.063, .425]) screw(foot, x, y, .006)
  for (const y of [.76, 1.08]) screw(inner, -.34, y)
  // Butt hinges on the hung side and a cockspur handle.
  for (const y of [.58, height - .14]) {
    for (const offset of [-.03, 0, .03]) {
      const at = y + offset
      rod(o, [hinge.x, at - .0147, hinge.z], [hinge.x, at + .0147, hinge.z], .006, steel, 12)
      // The outer knuckles strap to the fixed rib, the middle one turns with the sash.
      if (offset) section(o, [-.1633, at, .014], [.0128, .025, .006], steel, cut)
      else box(inner, [.016, at, 0], [.0015, .025, .008], steel)
    }
    for (const sign of [-1, 1]) {
      const end = y + sign * .045
      rod(o, [hinge.x, end, hinge.z], [hinge.x, end + sign * .003, hinge.z], .007, brassWorn, 12)
    }
  }
  rod(inner, [-.34, .9, .0186], [-.34, .9, .054], .009, brassWorn, 12)
  wire(inner, [[-.34, .9, .0615], [-.332, .87, .066], [-.3, .825, .06]], .007, brassWorn)
  const onLeaf = (x: number, y: number, z: number) =>
    new T.Vector3(x, y, z).applyEuler(inner.rotation).add(inner.position)
  pegStay(o, inner, onLeaf(-.23, .481, -.035), steel, brassWorn)
  // A cord from the handle of the open leaf, sagging across the fixed light to an eye on the frame.
  const hook = onLeaf(-.326, .886, .066)
  const twine = new T.MeshStandardMaterial({ color: '#8a7d62', roughness: .96, emissive: '#8a7d62', emissiveIntensity: .03 })
  wire(o, [[hook.x, hook.y, hook.z], [(hook.x + .13) / 2, .6, .12], [.13, .4345, .038]], .002, twine)
  rod(o, [.13, .425, .0246], [.13, .425, .043], .007, steel, 8)
  // Shade where the frame stands off the wall.
  wallShade(o, .72, height, { x: -.18, y: height / 2 + .02, z: -.042, strength: .55 })
  // The cracked pane is held with two strips of brown tape, one lapped over the other, clear of the glass.
  for (const [x, y, turn, len, z, mark] of [[.03, .93, .68, .17, -.0054, 4], [-.012, .962, -.5, .085, -.0046, 5]] as const) {
    const strip = new T.Mesh(new T.PlaneGeometry(len, .036), tapeStrip(seed + mark))
    strip.position.set(x, y - .425, z); strip.rotation.z = turn
    upper.add(strip)
  }
  // A weathered cement sill, sloped to throw water off a drip lip, and a thin lintel over the head.
  moulding(o, -.6, .232, [[-.04, -.028], [.066, -.028], [.072, -.04], [.096, -.036], [.096, .03], [.088, .037], [.03, .047], [-.04, .047]], cement, [[-.47, .008], [-.02, .007], [.205, .018]])
  moulding(o, -.6, .232, [[-.04, height + .053], [.04, height + .053], [.046, height + .06], [.046, height + .085], [-.04, height + .108]], cement, [[-.57, .014], [.1, .006]])
  // The frame is bedded in mortar down both jambs, between sill and lintel, wherever there is wall to hold it.
  makingGood(o, -.533, -1, leftWallFrom, height + .05, cement, seed + 10)
  makingGood(o, .171, 1, .0475, height + .05, cement, seed + 11)
  sillRuns(o, -.18, -.041, .78, .46, -.038, seed + 5)
  // A telephone lead run flat on the wall, from one joint box over the head, down past the right jamb, to another
  // below the sill. Saddles pin it.
  const lead = new T.MeshStandardMaterial({ color: '#4c4a42', roughness: .5, emissive: '#100f0c' })
  const zinc = new T.MeshStandardMaterial({ color: '#77756b', roughness: .48, metalness: .65, emissive: '#14130f' })
  const ivory = new T.MeshStandardMaterial({ color: '#6f6650', roughness: .6, emissive: '#0d0b06' })
  const flat = -.036, run: [number, number][] = [[-.33, height + .15], [-.12, height + .141], [.08, height + .146], [.222, height + .132], [.247, height + .11], [.253, height + .05], [.254, height - .12], [.251, .98], [.255, .7], [.251, .36], [.254, .02], [.252, -.125]]
  wire(o, run.map(([x, y]) => [x, y, flat] as [number, number, number]), .0055, lead)
  for (const [x, y] of [[-.358, height + .15], [.252, -.155]]) {
    section(o, [x, y, -.0325], [.056, .062, .018], ivory, cut)
    for (const e of [-.017, .017]) rod(o, [x, y + e, -.024], [x, y + e, -.0222], .0038, rusted, 8)
  }
  for (const [x, y] of [[.2535, 1.14], [.253, .84], [.253, .52], [.2525, .18]]) {
    const saddle = new T.Mesh(new T.TorusGeometry(.0072, .0018, 6, 10, Math.PI), zinc)
    saddle.position.set(x, y, flat); saddle.rotation.x = Math.PI / 2
    o.add(saddle)
    for (const e of [-1, 1]) {
      box(o, [x + e * .0095, y, -.0385], [.0052, .008, .006], zinc)
      rod(o, [x + e * .01, y, -.0365], [x + e * .01, y, -.035], .0024, rusted, 8)
    }
  }
}
