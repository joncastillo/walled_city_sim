import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Outside size of the base, and the height its side picture covers.
const W = .27, D = .19, CORNER = .012, TALL = .11
// The base and lid as [inset from the outline, height]: a small round at the foot, and on the lid a hem
// standing just proud of the base, a rounded shoulder and the pressed panel for the handle.
const BASE: [number, number][] = [[.0032, .004], [.0012, .0047], [0, .0065], [0, .066]]
const LID: [number, number][] = [[.0018, .0645], [0, .0655], [0, .0674], [.0011, .0684], [.0006, .0952], [.0015, .0976], [.0034, .0991], [.0058, .0996]]
const PANEL: [number, number][] = [[.0058, .0996], [.022, .0996], [.0236, .1009], [.0256, .1015], [.028, .1012]]
const LIP = .0022, ROUND = 8, LEG = 12
const perimeter = (w: number, d: number) => 2 * (w + d - 4 * CORNER) + 2 * Math.PI * CORNER

// A closed rounded outline, counted from the middle of the back: [x, z, share of the way round].
function outline(w: number, d: number, inset: number) {
  const radius = Math.max(.0015, CORNER - inset), x = w / 2 - inset - radius, z = d / 2 - inset - radius
  const points: [number, number][] = [[0, -d / 2 + inset]]
  const straight = (ax: number, az: number, bx: number, bz: number) => {
    for (let i = 1; i <= LEG; i++) points.push([ax + (bx - ax) * i / LEG, az + (bz - az) * i / LEG])
  }
  const bend = (cx: number, cz: number, from: number) => {
    for (let i = 1; i <= ROUND; i++) {
      const a = from + i / ROUND * Math.PI / 2
      points.push([cx + Math.cos(a) * radius, cz + Math.sin(a) * radius])
    }
  }
  const e = d / 2 - inset, s = w / 2 - inset
  straight(0, -e, x, -e); bend(x, -z, -Math.PI / 2)
  straight(s, -z, s, z); bend(x, z, 0)
  straight(x, e, -x, e); bend(-x, z, Math.PI / 2)
  straight(-s, z, -s, -z); bend(-x, -z, Math.PI)
  straight(-x, -e, 0, -e)
  return points
}

// Skin a profile round the outline. Sides wrap the side picture at true scale; the top is mapped from above.
function shell(w: number, d: number, profile: [number, number][], top: boolean, cap?: 'up' | 'down') {
  const position: number[] = [], uv: number[] = [], index: number[] = []
  const flat = (x: number, z: number) => [x / (W + LIP * 2) + .5, .5 - z / (D + LIP * 2)]
  // The share of the way round comes from the full outline, so the picture stays upright on every ring.
  const full = outline(w, d, 0)
  const along = [0]
  for (let i = 1; i < full.length; i++) along.push(along[i - 1] + Math.hypot(full[i][0] - full[i - 1][0], full[i][1] - full[i - 1][1]))
  const n = full.length
  for (const [inset, y] of profile) outline(w, d, inset).forEach(([x, z], i) => {
    position.push(x, y, z)
    uv.push(...top ? flat(x, z) : [along[i] / along[n - 1], y / TALL])
  })
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i, b = a + 1, c = a + n, e = c + 1
    index.push(a, c, b, b, c, e)
  }
  if (cap) {
    const [inset, y] = profile[cap === 'up' ? profile.length - 1 : 0]
    const start = position.length / 3
    for (const [x, z] of outline(w, d, inset)) { position.push(x, y, z); uv.push(...flat(x, z)) }
    const middle = position.length / 3
    position.push(0, y, 0); uv.push(.5, .5)
    for (let i = 0; i < n - 1; i++) index.push(middle, ...cap === 'up' ? [start + i + 1, start + i] : [start + i, start + i + 1])
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return geo
}

// One flake of paint gone: a dull primer lip round bare steel, some of it browned. 'rm' holds roughness in
// green and metalness in blue; 'height' holds the dimples and the step down into the flake.
type Sheets = { c: CanvasRenderingContext2D, rm: CanvasRenderingContext2D, height: CanvasRenderingContext2D }
function chip(s: Sheets, r: () => number, x: number, y: number, rx: number, ry: number) {
  const edge = Array.from({ length: 13 }, (_, i) => [i / 13 * Math.PI * 2, .45 + r() * .8])
  const rusted = r() < .45
  for (const [grow, colour, finish, level] of [
    [1.35, '#8b8a72', 'rgb(0,150,30)', '#6c6c6c'],
    [1, rusted ? '#5c3a22' : '#6f706a', rusted ? 'rgb(0,215,45)' : 'rgb(0,105,225)', '#4a4a4a'],
  ] as const) for (const [c, fill] of [[s.c, colour], [s.rm, finish], [s.height, level]] as const) {
    c.fillStyle = fill
    c.beginPath()
    for (const [a, k] of edge) c.lineTo(x + Math.cos(a) * rx * k * grow, y + Math.sin(a) * ry * k * grow)
    c.fill()
  }
}

function scratch(s: Sheets, r: () => number, x: number, y: number, long: number, lean: number) {
  const bright = r() < .65
  s.c.strokeStyle = bright ? 'rgba(188,194,170,.34)' : 'rgba(18,22,14,.4)'
  s.rm.strokeStyle = bright ? 'rgba(0,90,120,.7)' : 'rgba(0,200,40,.6)'
  for (const c of [s.c, s.rm]) {
    c.lineWidth = .5 + r() * .9
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + long / 2, y + lean, x + long, y + lean * .6); c.stroke()
  }
}

// Hammer paint: close dimples that catch the light, a little darker in their hollows.
function hammered(w: number, h: number, color: string, seed: number, wear: (s: Sheets, r: () => number) => void) {
  const r = random(seed)
  let rm!: CanvasRenderingContext2D, height!: CanvasRenderingContext2D
  let shine!: T.CanvasTexture, relief!: T.CanvasTexture
  const map = canvasMap(w, h, c => {
    shine = canvasMap(w, h, rmContext => {
      relief = canvasMap(w, h, heightContext => {
        rm = rmContext; height = heightContext
        c.fillStyle = color; c.fillRect(0, 0, w, h)
        rm.fillStyle = 'rgb(0,128,50)'; rm.fillRect(0, 0, w, h)
        height.fillStyle = '#808080'; height.fillRect(0, 0, w, h)
        for (let i = 0; i < w * h / 26; i++) {
          const x = r() * w, y = r() * h, size = 1.4 + r() * 2.6, hollow = r() < .55
          for (const [ctx, tone] of [[c, hollow ? '8,18,8,.13' : '214,228,196,.08'], [height, hollow ? '30,30,30,.3' : '220,220,220,.24']] as const) {
            const dimple = ctx.createRadialGradient(x, y, 0, x, y, size)
            dimple.addColorStop(0, `rgba(${tone})`)
            dimple.addColorStop(.65, `rgba(${tone})`)
            dimple.addColorStop(1, 'rgba(128,128,128,0)')
            ctx.fillStyle = dimple
            ctx.fillRect(x - size, y - size, size * 2, size * 2)
          }
        }
        wear({ c, rm, height }, r)
      })
    })
  })
  shine.colorSpace = relief.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map, roughnessMap: shine, metalnessMap: shine, bumpMap: relief, bumpScale: .5, roughness: 1, metalness: 1 })
}

// Hands polish a patch smooth and pale.
function rubbed(s: Sheets, x: number, y: number, rx: number, ry: number) {
  for (const [c, tone] of [[s.c, '176,172,132,.3'], [s.rm, '0,62,60,.75']] as const) {
    c.save(); c.translate(x, y); c.scale(rx, ry)
    const patch = c.createRadialGradient(0, 0, .1, 0, 0, 1)
    patch.addColorStop(0, `rgba(${tone})`)
    patch.addColorStop(1, 'rgba(120,120,90,0)')
    c.fillStyle = patch; c.fillRect(-1, -1, 2, 2); c.restore()
  }
}

// The side picture runs once round the box, from the middle of the back.
function sidePaint(color: string) {
  const w = 2048, h = 256, round = perimeter(W, D)
  return hammered(w, h, color, 6011, (s, r) => {
    const row = (y: number) => h - y / TALL * h, column = (metres: number) => metres / round * w
    const straightW = W - 2 * CORNER, straightD = D - 2 * CORNER, arc = Math.PI * CORNER / 2
    const corners = [straightW / 2 + arc / 2]
    for (const run of [straightD, straightW, straightD]) corners.push(corners.at(-1)! + arc + run)
    // Dirt settles along the foot.
    const foot = s.c.createLinearGradient(0, row(.03), 0, h)
    foot.addColorStop(0, 'rgba(52,40,22,0)')
    foot.addColorStop(1, 'rgba(52,40,22,.55)')
    s.c.fillStyle = foot; s.c.fillRect(0, row(.03), w, h - row(.03))
    // The lid's hem shades the base and holds a line of grime; its own edge is rubbed bright.
    const shade = s.c.createLinearGradient(0, row(.0645), 0, row(.0595))
    shade.addColorStop(0, 'rgba(10,12,6,.85)')
    shade.addColorStop(1, 'rgba(10,12,6,0)')
    s.c.fillStyle = shade; s.c.fillRect(0, row(.0645), w, row(.0595) - row(.0645))
    s.c.fillStyle = 'rgba(178,180,146,.34)'; s.c.fillRect(0, row(.0676), w, row(.0658) - row(.0676))
    rubbed(s, column(round / 2), row(.084), column(.085), h * .16)
    for (let i = 0; i < 90; i++) scratch(s, r, r() * w, r() * h, 6 + r() ** 2 * 90, (r() - .5) * 16)
    // Corners take the knocks, then the lid hem and the foot.
    for (const at of corners) for (let i = 0; i < 20; i++) {
      const y = r() < .65 ? [.0055, .0665, .0975][i % 3] + (r() - .5) * .004 : .006 + r() * .09
      const size = 1 + r() ** 3 * 7
      chip(s, r, column(at + (r() - .5) * arc * 1.1), row(y), size, size * (.45 + r() * .5))
    }
    for (let i = 0; i < 100; i++) {
      const size = .8 + r() ** 4 * 6
      chip(s, r, r() * w, row([.0052, .0662, .0978][i % 3] + (r() - .5) * .0022), size * 1.5, size * .55)
    }
    // The swinging keys have scored an arc under the lock, on the middle of the front.
    for (let i = 0; i < 26; i++) {
      const sweep = .009 + r() * .018, from = .9 + r() * .7
      for (const c of [s.c, s.rm]) {
        c.strokeStyle = c === s.c ? 'rgba(180,184,162,.3)' : 'rgba(0,90,140,.6)'
        c.lineWidth = .7
        c.beginPath(); c.ellipse(column(round / 2), row(.046), column(sweep), sweep / TALL * h, 0, from, from + .25 + r() * .7); c.stroke()
      }
    }
  })
}

// The lid from above: polished round the handle, chipped on the shoulder and the pressed bead, dusty in the crease.
function topPaint(color: string) {
  const w = 1024, h = 720, across = W + LIP * 2, deep = D + LIP * 2
  return hammered(w, h, color, 7717, (s, r) => {
    const px = w / across
    const place = (inset: number) => outline(across, deep, inset).map(([x, z]) => [(x + across / 2) * px, (z + deep / 2) * px])
    s.c.strokeStyle = 'rgba(80,66,40,.32)'; s.c.lineWidth = .0024 * px
    s.c.beginPath()
    for (const [x, y] of place(.0215)) s.c.lineTo(x, y)
    s.c.stroke()
    rubbed(s, w / 2, h * .57, w * .3, h * .3)
    for (let i = 0; i < 150; i++) scratch(s, r, r() * w, r() * h, 8 + r() ** 2 * 110, (r() - .5) * 26)
    for (const [inset, count, biggest] of [[.0045, 90, 6], [.0256, 34, 3.5]] as const) {
      const ring = place(inset)
      for (let i = 0; i < count; i++) {
        // Knocks gather at the corners.
        const wanted = Math.floor(r() * ring.length)
        const [cx, cy] = ring[wanted]
        const corner = Math.abs(cx - w / 2) > w * .4 && Math.abs(cy - h / 2) > h * .38
        const size = .8 + r() ** 3 * biggest * (corner ? 1.5 : .6)
        chip(s, r, cx + (r() - .5) * 9, cy + (r() - .5) * 9, size, size * (.4 + r() * .6))
      }
    }
  })
}

const skins = new Map<string, [T.MeshStandardMaterial, T.MeshStandardMaterial]>()
function paintwork(color: string) {
  let made = skins.get(color)
  if (!made) skins.set(color, made = [sidePaint(color), topPaint(color)])
  return made
}

// A key's flat stamped bow and blade, lying in XY with the blade running down from the bow's hole.
function keyFlat(size: number) {
  const bow = new T.Shape()
  bow.absarc(0, 0, size, -1.25, Math.PI * 2 - 1.89, false)
  bow.lineTo(-size * .22, -size * 2.5)
  bow.lineTo(size * .12, -size * 2.8)
  for (const [x, y] of [[.3, -2.5], [.55, -2.3], [.28, -2.05], [.5, -1.75], [.28, -1.5]]) bow.lineTo(size * x, size * y)
  bow.closePath()
  const hole = new T.Path()
  hole.absarc(0, 0, size * .36, 0, Math.PI * 2, true)
  bow.holes.push(hole)
  return stamped(bow)
}

// A shape pressed from thin sheet, centred on its own plane. Indexed, so that it merges with other parts.
function stamped(shape: T.Shape) {
  const geo = new T.ExtrudeGeometry(shape, { depth: .0011, bevelEnabled: true, bevelThickness: .0003, bevelSize: .0003, bevelSegments: 1, curveSegments: 18 })
  geo.translate(0, 0, -.00055)
  geo.setIndex([...Array(geo.attributes.position.count).keys()])
  return geo
}

// A shopkeeper's steel cash box, shut, with its key left in the lock. Base at the origin, lock faces +Z.
export function cashBox(color = '#4f604c') {
  const g = new T.Group(), [side, top] = paintwork(color)
  const steel = new T.MeshStandardMaterial({ color: '#aaa89c', roughness: .34, metalness: .9 })
  const brass = new T.MeshStandardMaterial({ color: '#a8863f', roughness: .38, metalness: .85 })
  const dark = new T.MeshStandardMaterial({ color: '#171712', roughness: .7, metalness: .3 })
  const part = (geo: T.BufferGeometry, material: T.Material, x = 0, y = 0, z = 0) => {
    const mesh = new T.Mesh(geo, material)
    mesh.position.set(x, y, z)
    g.add(mesh)
    return mesh
  }
  const lw = W + LIP * 2, ld = D + LIP * 2
  part(shell(W, D, BASE, false, 'down'), side)
  part(shell(lw, ld, LID, false), side)
  part(shell(lw, ld, PANEL, true, 'up'), top)
  // A rivet head, domed toward `facing`.
  const rivet = (x: number, y: number, z: number, facing: 'up' | 'back') => {
    const head = part(new T.SphereGeometry(.0019, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2), steel, x, y, z)
    if (facing === 'back') head.rotation.x = -Math.PI / 2
  }

  // The folding handle, lying a little askew on the panel: one bent bar turned into two riveted clips.
  const grip = new T.Group(), lie = .1046
  grip.position.set(0, 0, -.004)
  grip.rotation.y = .03
  const bar = new T.CurvePath<T.Vector3>(), v = (x: number, z: number) => new T.Vector3(x, lie, z)
  bar.add(new T.LineCurve3(v(-.052, -.004), v(-.046, -.004)))
  bar.add(new T.QuadraticBezierCurve3(v(-.046, -.004), v(-.042, -.004), v(-.042, .001)))
  bar.add(new T.LineCurve3(v(-.042, .001), v(-.042, .016)))
  bar.add(new T.QuadraticBezierCurve3(v(-.042, .016), v(-.042, .026), v(-.031, .026)))
  bar.add(new T.LineCurve3(v(-.031, .026), v(.031, .026)))
  bar.add(new T.QuadraticBezierCurve3(v(.031, .026), v(.042, .026), v(.042, .016)))
  bar.add(new T.LineCurve3(v(.042, .016), v(.042, .001)))
  bar.add(new T.QuadraticBezierCurve3(v(.042, .001), v(.042, -.004), v(.046, -.004)))
  bar.add(new T.LineCurve3(v(.046, -.004), v(.052, -.004)))
  grip.add(new T.Mesh(new T.TubeGeometry(bar, 160, .0031, 10), steel))
  for (const end of [-1, 1]) {
    const clip = new T.Mesh(new T.CylinderGeometry(.0042, .0042, .011, 16, 1, false, -Math.PI / 2, Math.PI), steel)
    clip.rotation.set(-Math.PI / 2, 0, Math.PI / 2, 'ZXY')
    clip.position.set(end * .047, .1035, -.004)
    clip.scale.z = .9
    grip.add(clip)
    box(grip, [end * .047, .1022, -.004], [.011, .0014, .019], steel)
    for (const z of [-.0112, .0032]) {
      const head = new T.Mesh(new T.SphereGeometry(.0018, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2), steel)
      head.position.set(end * .047, .1029, z)
      grip.add(head)
    }
  }
  g.add(grip)

  // Two small knuckle hinges behind, a leaf riveted to the base and one to the lid.
  const back = -D / 2, pin = back - .0056
  for (const x of [-W * .3, W * .3]) {
    for (let k = -2; k <= 2; k++) rod(g, [x + k * .0082 - .0039, .0655, pin], [x + k * .0082 + .0039, .0655, pin], .0031, steel, 14)
    rod(g, [x - .0225, .0655, pin], [x + .0225, .0655, pin], .0014, dark, 8)
    for (const k of [-2, 0, 2]) box(g, [x + k * .0082, .0576, back - .0016], [.0078, .0128, .0024], steel)
    for (const k of [-1, 1]) box(g, [x + k * .0082, .0728, back - LIP - .0009], [.0078, .0128, .0012], steel)
    for (const k of [-2, 2]) rivet(x + k * .0082, .055, back - .0028, 'back')
    for (const k of [-1, 1]) rivet(x + k * .0082, .0752, back - LIP - .0015, 'back')
  }

  // The lock: a stepped bezel, the plug, and the key standing in it.
  const front = D / 2, high = .046
  const ringed = (profile: [number, number][], material: T.Material) =>
    part(new T.LatheGeometry(profile.map(([r, z]) => new T.Vector2(r, z)), 32), material, 0, high, front).rotation.x = Math.PI / 2
  ringed([[.0106, .0001], [.0104, .0018], [.009, .0032], [.0072, .0032], [.0068, .002]], steel)
  ringed([[.0068, .002], [.0064, .0042], [.0056, .0048], [0, .0048]], brass)
  box(g, [0, high, front + .0049], [.0022, .0078, .0004], dark)
  box(g, [0, high, front + .0105], [.0016, .0052, .0114], steel)
  box(g, [0, high, front + .0155], [.0024, .0086, .0016], steel)
  // The bow stands edge-on to the front, its ring threaded through the hole with a spare key hanging from it.
  const bowAt = front + .0236
  const head = new T.Shape()
  head.absarc(0, 0, .0085, 0, Math.PI * 2, false)
  const eye = new T.Path()
  eye.absarc(.0026, 0, .0027, 0, Math.PI * 2, true)
  head.holes.push(eye)
  const bow = part(stamped(head), steel, 0, high, bowAt)
  bow.rotation.y = -Math.PI / 2
  const eyeAt = bowAt + .0026, ring = .0076
  part(new T.TorusGeometry(ring, .00075, 8, 32), steel, 0, high - ring, eyeAt)
  const spare = part(keyFlat(.0064), brass, 0, high - ring * 2, eyeAt)
  spare.rotation.set(0, -.7, .12)

  for (const x of [-.11, .11]) for (const z of [-.07, .07]) part(new T.CylinderGeometry(.008, .009, .0034, 16), dark, x, .0021, z)
  return g
}

// The face of a worn coin: a raised rim, a ring of beads and a design rubbed too smooth to read.
let faces: T.Texture | undefined
function coinFace() {
  return faces ??= canvasMap(128, 128, c => {
    const r = random(881)
    c.fillStyle = '#d6d2c6'; c.fillRect(0, 0, 128, 128)
    const tarnish = c.createRadialGradient(64, 64, 20, 64, 64, 64)
    tarnish.addColorStop(0, 'rgba(120,96,60,0)')
    tarnish.addColorStop(1, 'rgba(70,52,30,.6)')
    c.fillStyle = tarnish; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 46; i++) {
      c.fillStyle = `rgba(64,50,30,${.12 + r() * .22})`
      c.beginPath(); c.ellipse(36 + r() * 56, 34 + r() * 60, 2 + r() * 9, 1 + r() * 5, r() * 3, 0, 7); c.fill()
    }
    for (let i = 0; i < 52; i++) {
      const a = i / 52 * Math.PI * 2
      c.fillStyle = 'rgba(60,46,28,.55)'
      c.beginPath(); c.arc(64 + Math.cos(a) * 51, 64 + Math.sin(a) * 51, 1.9, 0, 7); c.fill()
    }
  })
}

// One coin lying flat, its underside at the origin. `waves` gives a scalloped edge.
function coin(radius: number, thick: number, waves: number, material: T.Material) {
  const half = thick / 2
  const geo = new T.LatheGeometry([
    [0, -half], [radius * .86, -half], [radius * .9, -half - .00012], [radius * .97, -half - .00012], [radius, -half + .0003],
    [radius, half - .0003], [radius * .97, half + .00012], [radius * .9, half + .00012], [radius * .86, half], [0, half],
  ].map(([r, y]) => new T.Vector2(r, y)), waves ? waves * 8 : 40)
  const p = geo.attributes.position, uv = geo.attributes.uv
  for (let i = 0; i < p.count; i++) {
    if (waves) {
      const s = 1 + .035 * Math.cos(Math.atan2(p.getX(i), p.getZ(i)) * waves)
      p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * s)
    }
    uv.setXY(i, p.getX(i) / radius / 2 + .5, .5 - p.getZ(i) / radius / 2)
    p.setY(i, p.getY(i) + half + .00012)
  }
  geo.computeVertexNormals()
  return new T.Mesh(geo, material)
}

// Loose change left on the counter. Origin on the counter top.
export function looseChange(seed = 1) {
  const g = new T.Group(), r = random(seed * 331)
  const metal = (color: string) => new T.MeshStandardMaterial({ color, map: coinFace(), bumpMap: coinFace(), bumpScale: -.4, roughness: .4, metalness: .85 })
  const silver = metal('#c4c3bb'), brass = metal('#aa9364'), dull = metal('#8b785a')
  // Radius, thickness, scallops, metal and place. Three are stacked; the rest lie clear of each other.
  const coins: [number, number, number, T.Material, number, number][] = [
    [.0125, .0025, 0, silver, 0, 0], [.0112, .0022, 0, brass, .001, -.0006], [.0095, .0018, 12, dull, -.0004, .0008],
    [.0112, .0022, 0, dull, -.031, .006], [.0095, .0018, 12, brass, -.012, .029], [.0088, .0018, 0, dull, .027, .016],
    [.0125, .0025, 0, silver, .022, -.026], [.0088, .0018, 0, brass, -.022, -.022],
  ]
  let stacked = .0005
  coins.forEach(([radius, thick, waves, material, x, z], i) => {
    const piece = coin(radius, thick, waves, material)
    piece.position.set(x + (i > 2 ? (r() - .5) * .003 : 0), i < 3 ? stacked : .0005, z + (i > 2 ? (r() - .5) * .003 : 0))
    if (i < 3) stacked += thick + .0003
    piece.rotation.y = r() * 6
    g.add(piece)
  })
  return g
}
