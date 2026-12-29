import * as T from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// P06 review notes in docs/research/tung-tau-tsuen-road.md describe a swan neck and a thin, wide foot.
// The bend, cap fittings and wear are inferred. The outlet faces -Z.
const bendStart = .565, bendRadius = .115
const bendEnd = bendStart + Math.PI * bendRadius / 2
const HEIGHT = .91 // Paint distance along the centre of the casting, including the bend.
const made = new Map<number, T.MeshStandardMaterial>()

// Old paint laid on by height, so that wear falls where it does on the street: sun bleach on the neck, chips on the
// edges, rust running down from the bolted joints and road dirt splashed round the foot.
function paint(seed: number) {
  let m = made.get(seed)
  if (m) return m
  const w = 1024, h = 1024
  const row = (y: number) => h * (1 - y / HEIGHT)
  const blot = (c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string, r: () => number) => {
    c.fillStyle = fill; c.beginPath()
    for (let i = 0; i < 15; i++) {
      const a = i / 15 * Math.PI * 2, k = .25 + r() * r() * 1.7
      c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k)
    }
    c.fill()
  }
  // Chips and runs are drawn three times so the seam behind the barrel does not cut them.
  const wrapped = (x: number, draw: (x: number) => void) => { for (const d of [-w, 0, w]) draw(x + d) }
  // Heights of the edges that get knocked and of the joints that leak rust.
  const edges = [.037, .494, .523, bendEnd + .025, bendEnd + .087], joints = [.491, .053]
  const chips: [number, number, number, number][] = []
  const q = random(seed * 97 + 5)
  for (let i = 0; i < 150; i++) {
    const onEdge = i < 100, y = onEdge ? edges[Math.floor(q() * edges.length)] + (q() - .5) * .012 : q() * .62
    const size = q() * q() * (onEdge ? 17 : 12) + 2.5
    chips.push([q() * w, row(y), size, size * (.45 + q() * .8)])
  }
  // Replay the same outlines for colour, roughness and relief, including across the seam.
  const flakes = (c: CanvasRenderingContext2D, mask?: string) => {
    // Each chip: a pale edge of broken paint, red lead under it, then brown iron.
    for (const [x, y, rx, ry] of chips) wrapped(x, x => {
      const s = random(Math.round((x + w) % w + y))
      const iron = s() < .35
      // A chip is a few flakes run together; most stop at the red lead.
      for (let k = 0; k < 3; k++) {
        const fx = x + (s() - .5) * rx * 2.4, fy = y + (s() - .5) * ry * 1.6
        blot(c, fx, fy - 1, rx * .95, ry * .8, mask ? 'transparent' : 'rgba(214,128,100,.7)', s)
        blot(c, fx, fy + .5, rx * .75, ry * .62, mask ?? (iron ? '#5d2c17' : '#8d3b25'), s)
        if (iron && !k) blot(c, fx, fy + 1, rx * .45, ry * .4, mask ?? '#38231a', s)
      }
    })
  }
  const map = canvasMap(w, h, c => {
    const r = random(seed * 31 + 1)
    c.fillStyle = '#a9291f'; c.fillRect(0, 0, w, h)
    // Repainted in patches, a shade apart.
    for (let i = 0; i < 26; i++) blot(c, r() * w, r() * h, 40 + r() * 110, 25 + r() * 80, r() < .5 ? 'rgba(130,24,18,.28)' : 'rgba(196,60,40,.2)', r)
    const sun = c.createLinearGradient(0, row(.74), 0, row(.56))
    sun.addColorStop(0, 'rgba(214,128,104,.5)'); sun.addColorStop(1, 'rgba(214,128,104,0)')
    c.fillStyle = sun; c.fillRect(0, 0, w, row(.56))
    for (let i = 0; i < 5200; i++) {
      c.fillStyle = r() < .55 ? 'rgba(52,14,8,.22)' : 'rgba(240,170,140,.14)'
      c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3)
    }
    // Brush drags left by the painter.
    for (let i = 0; i < 160; i++) {
      c.fillStyle = r() < .5 ? 'rgba(90,14,10,.14)' : 'rgba(230,110,80,.1)'
      c.fillRect(r() * w, r() * h, 1 + r() * 2.5, 30 + r() * 120)
    }
    for (const y of joints) for (let i = 0; i < 17; i++) {
      const x = r() * w, len = (.02 + r() * r() * .14) / HEIGHT * h, wide = 2 + r() * 7
      wrapped(x, x => {
        const run = c.createLinearGradient(0, row(y), 0, row(y) + len)
        run.addColorStop(0, 'rgba(92,44,16,.75)'); run.addColorStop(1, 'rgba(120,62,22,0)')
        c.fillStyle = run; c.fillRect(x - wide / 2, row(y), wide, len)
      })
    }
    flakes(c)
    // Rust bled into the paint round the flange and its bolts, and dogs' marks on the road side of the foot.
    for (let i = 0; i < 220; i++) {
      const y = r() < .65 ? .012 + r() * .075 : .49 + r() * .034
      blot(c, r() * w, row(y), 4 + r() * 22, 3 + r() * 9, 'rgba(104,52,18,' + (.18 + r() * .35) + ')', r)
    }
    for (let i = 0; i < 9; i++) {
      const x = w * (.55 + r() * .3), top = .09 + r() * .11
      const wet = c.createLinearGradient(0, row(top), 0, row(.03))
      wet.addColorStop(0, 'rgba(40,24,10,0)'); wet.addColorStop(1, 'rgba(40,24,10,.45)')
      c.fillStyle = wet; c.fillRect(x, row(top), 4 + r() * 12, row(.03) - row(top))
    }
    // Dirt: splashed up the foot, and settled under each ledge.
    const foot = c.createLinearGradient(0, row(0), 0, row(.2))
    foot.addColorStop(0, 'rgba(38,30,20,.92)'); foot.addColorStop(.4, 'rgba(60,46,30,.6)'); foot.addColorStop(1, 'rgba(80,66,44,0)')
    c.fillStyle = foot; c.fillRect(0, row(.2), w, h - row(.2))
    for (let i = 0; i < 700; i++) {
      const up = r() * r() * .26
      c.fillStyle = 'rgba(52,42,28,' + (.2 + r() * .45) + ')'
      c.beginPath(); c.arc(r() * w, row(up), 1 + r() * 3.5, 0, Math.PI * 2); c.fill()
    }
    for (const y of [.49, .052]) {
      const shade = c.createLinearGradient(0, row(y), 0, row(y - .05))
      shade.addColorStop(0, 'rgba(30,8,4,.5)'); shade.addColorStop(1, 'rgba(30,8,4,0)')
      c.fillStyle = shade; c.fillRect(0, row(y), w, row(y - .05) - row(y))
    }
  })
  // Glossy where the paint holds, dull on rust and dirt. The same picture gives the chips their depth.
  const gloss = canvasMap(512, 512, c => {
    c.scale(.5, .5)
    c.fillStyle = '#6b6b6b'; c.fillRect(0, 0, w, h)
    const r = random(seed + 9)
    for (let i = 0; i < 400; i++) { c.fillStyle = r() < .5 ? 'rgba(40,40,40,.3)' : 'rgba(170,170,170,.3)'; c.fillRect(r() * w, r() * h, 4 + r() * 30, 3 + r() * 14) }
    flakes(c, '#e8e8e8')
    const foot = c.createLinearGradient(0, row(0), 0, row(.16))
    foot.addColorStop(0, '#f0f0f0'); foot.addColorStop(1, 'rgba(240,240,240,0)')
    c.fillStyle = foot; c.fillRect(0, row(.16), w, h - row(.16))
  })
  const relief = canvasMap(512, 512, c => {
    c.scale(.5, .5)
    c.fillStyle = '#909090'; c.fillRect(0, 0, w, h)
    const r = random(seed + 23)
    // The orange-peel skin of sand cast iron under many coats.
    for (let i = 0; i < 5000; i++) { c.fillStyle = r() < .5 ? 'rgba(60,60,60,.25)' : 'rgba(200,200,200,.25)'; c.beginPath(); c.arc(r() * w, r() * h, 1.5 + r() * 4, 0, Math.PI * 2); c.fill() }
    flakes(c, '#404040')
  })
  gloss.colorSpace = relief.colorSpace = T.NoColorSpace
  m = new T.MeshStandardMaterial({ map, roughnessMap: gloss, roughness: 1, bumpMap: relief, bumpScale: .32, metalness: .12 })
  made.set(seed, m)
  return m
}

type Profile = [number, number][]

// Bend successive rings about X. Keeping the paint coordinates on the straight blank
// avoids stretching a single row of pixels over the horizontal outlet.
function casting() {
  const profile: Profile = [
    [.174, .012], [.178, .015], [.178, .032], [.175, .036], [.17, .037], [.126, .037],
    [.116, .039], [.107, .045], [.101, .055], [.097, .074], [.094, .12], [.09, .42],
    [.091, .47], [.095, .483], [.101, .489], [.12, .489], [.123, .492], [.123, .501],
    [.12, .504], [.115, .505], [.115, .508], [.12, .509], [.123, .512], [.123, .521],
    [.12, .524], [.094, .524], [.083, .527], [.074, .535], [.068, .547], [.065, bendStart],
  ]
  for (let i = 1; i <= 24; i++) {
    const t = i / 24
    profile.push([.065 - .019 * t * (2 - t), bendStart + (bendEnd - bendStart) * t])
  }
  // Rolled boss, recessed joint and the smaller screw cap.
  const cap: Profile = [
    [.046, .009], [.048, .014], [.053, .016], [.055, .019], [.055, .035], [.053, .038],
    [.043, .04], [.041, .042], [.041, .048], [.047, .05], [.049, .053], [.049, .08],
    [.048, .084], [.045, .087], [.038, .09], [.024, .092], [0, .092],
  ]
  for (const [r, d] of cap) profile.push([r, bendEnd + d])
  const geo = new T.LatheGeometry(profile.map(([r, d]) => new T.Vector2(r, d)), 48)
  const at = geo.getAttribute('position'), uv = geo.getAttribute('uv')
  for (let i = 0; i < at.count; i++) {
    const d = at.getY(i)
    // Carry the paint around the lip and across the flat end of the cap.
    const face = d > bendEnd + .085 ? .049 - Math.hypot(at.getX(i), at.getZ(i)) : 0
    uv.setY(i, (d + face) / HEIGHT)
    if (d <= bendStart) continue
    const angle = Math.min(Math.PI / 2, (d - bendStart) / bendRadius)
    const radius = bendRadius + at.getZ(i)
    at.setY(i, bendStart + radius * Math.sin(angle))
    at.setZ(i, radius * Math.cos(angle) - bendRadius - Math.max(0, d - bendEnd))
  }
  return toCreasedNormals(geo, .55)
}

let iron: T.Material | undefined, concrete: T.Material | undefined
function grounds() {
  iron ??= new T.MeshStandardMaterial({ roughness: .65, metalness: .55, map: canvasMap(64, 64, c => {
    c.fillStyle = '#4b3a2e'; c.fillRect(0, 0, 64, 64)
    const r = random(3)
    for (let i = 0; i < 220; i++) { c.fillStyle = r() < .5 ? 'rgba(150,84,36,.45)' : 'rgba(22,18,15,.45)'; c.fillRect(r() * 64, r() * 64, 1 + r() * 5, 1 + r() * 4) }
  }) })
  concrete ??= new T.MeshStandardMaterial({ roughness: .95, map: canvasMap(256, 256, c => {
    c.fillStyle = '#6d685e'; c.fillRect(0, 0, 256, 256)
    const r = random(17)
    for (let i = 0; i < 2600; i++) { c.fillStyle = r() < .5 ? 'rgba(225,220,205,.2)' : 'rgba(45,40,32,.25)'; c.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 3) }
    // Rust and damp soaked out from the flange in the middle.
    const soak = c.createRadialGradient(128, 128, 60, 128, 128, 126)
    soak.addColorStop(0, 'rgba(52,30,14,.8)'); soak.addColorStop(.55, 'rgba(84,56,30,.3)'); soak.addColorStop(1, 'rgba(60,50,36,0)')
    c.fillStyle = soak; c.fillRect(0, 0, 256, 256)
    c.strokeStyle = 'rgba(28,24,18,.75)'; c.lineWidth = 1.6
    for (let n = 0; n < 4; n++) {
      let x = 128, y = 128, a = r() * 7
      c.beginPath(); c.moveTo(x, y)
      for (let i = 0; i < 12; i++) { a += (r() - .5) * 1.1; x += Math.cos(a) * 14; y += Math.sin(a) * 14; c.lineTo(x, y) }
      c.stroke()
    }
  }) })
  return { iron, concrete }
}

export function hydrant(seed = 1) {
  const g = new T.Group(), red = paint(seed), { iron, concrete } = grounds()
  const add = (geo: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) => {
    const mesh = new T.Mesh(geo, m)
    mesh.position.set(x, y, z)
    g.add(mesh)
    return mesh
  }
  // The footing, a worn square of concrete a finger proud of the paving.
  const slab = new T.LatheGeometry([
    new T.Vector2(.285, .001), new T.Vector2(.276, .007), new T.Vector2(.262, .012), new T.Vector2(0, .012),
  ], 4).rotateY(Math.PI / 4)
  const flat = slab.getAttribute('position'), lay = slab.getAttribute('uv')
  for (let i = 0; i < flat.count; i++) lay.setXY(i, .5 + flat.getX(i) / .41, .5 - flat.getZ(i) / .41)
  add(toCreasedNormals(slab, .5), concrete)
  add(casting(), red)

  // Open undersides leave the seating faces to the casting. Chamfer the nut and exposed stud.
  const nut = toCreasedNormals(new T.LatheGeometry([
    new T.Vector2(.011, 0), new T.Vector2(.011, .01), new T.Vector2(.009, .012),
    new T.Vector2(.005, .012), new T.Vector2(.005, .016), new T.Vector2(.004, .017), new T.Vector2(0, .017),
  ], 6), .5)
  const q = random(seed * 13)
  for (const [y, radius, down] of [[.037, .148, false], [.524, .107, false], [.489, .107, true]] as const) {
    for (let i = 0; i < 8; i++) {
      const a = (i + .5) / 8 * Math.PI * 2
      const b = add(nut, iron, Math.sin(a) * radius, y, Math.cos(a) * radius)
      b.rotation.set(down ? Math.PI : 0, q() * 6, 0)
    }
  }
  const axis = bendStart + bendRadius
  const drive = new T.LatheGeometry([
    new T.Vector2(.018, 0), new T.Vector2(.017, .019), new T.Vector2(.014, .022), new T.Vector2(0, .022),
  ], 5).rotateX(-Math.PI / 2)
  add(toCreasedNormals(drive, .5), iron, 0, axis, -bendRadius - .092)
  g.add(keeper(iron, axis))
  return g
}

// Two half rings sit on the cylindrical lands under the boss and cap.
// Alternate the link planes along two straight drops and a round return.
function keeper(iron: T.Material, axis: number) {
  const group = new T.Group()
  const inner = bendRadius + .026, outer = bendRadius + .068
  const eye = new T.TorusGeometry(.007, .0016, 6, 12, Math.PI).rotateZ(Math.PI).rotateY(Math.PI / 2)
  for (const [d, r] of [[inner, .055], [outer, .049]]) {
    const ring = new T.Mesh(eye, iron)
    ring.position.set(0, axis - r, -d)
    group.add(ring)
  }
  const bottom = axis - .183, radius = (outer - inner) / 2
  const link = new T.TorusGeometry(.006, .00125, 6, 14).scale(1, 1.3, 1)
  const chain = new T.InstancedMesh(link, iron, 27)
  const pose = new T.Object3D()
  for (let i = 0; i <= 26; i++) {
    const angle = Math.PI * T.MathUtils.clamp((i - 10) / 6, 0, 1)
    const rise = i < 10 ? (10 - i) * .0116 : Math.max(0, i - 16) * .0122
    pose.position.set(0, bottom + rise - radius * Math.sin(angle), -inner - radius * (1 - Math.cos(angle)))
    pose.rotation.set(angle, i % 2 * Math.PI / 2, 0)
    pose.updateMatrix()
    chain.setMatrixAt(i, pose.matrix)
  }
  group.add(chain)
  return group
}
