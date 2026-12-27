// The dumpling works' own things: the tool rail, the rack of dumplings put by, the long shelves of enamel basins and
// the works clock. Each is built in its own frame: its back on z = 0 facing +z, floor at y = 0, so wall pieces carry
// their own height. All of it is inferred, after the trade rooms of public/references/grand-panorama-1.jpg to 5.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { glossEnamel } from '../../../materials/enamel'
import { worksRail } from '../hung-bags/works-rail'

type P = [number, number, number]
const made = new Map<string, T.Material>()
const once = <M extends T.Material>(key: string, make: () => M) => (made.get(key) ?? made.set(key, make()).get(key)!) as M

// Speckled, streaked surfaces drawn once: grain runs along u.
function skin(key: string, base: string, { streak = 0, spots = 500, spot = '#2a1c0c', roughness = .7, metalness = 0 } = {}) {
  return once(key, () => new T.MeshStandardMaterial({ roughness, metalness, map: canvasMap(256, 256, c => {
    const r = random(key.length * 97 + key.charCodeAt(0))
    c.fillStyle = base; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < streak; i++) {
      c.strokeStyle = 'rgba(' + (i % 3 ? '40,22,8,' : '240,215,165,') + (.08 + r() * .22) + ')'
      c.lineWidth = .5 + r() * 2.2
      const y = r() * 256
      c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(80, y + r() * 9 - 4, 170, y + r() * 9 - 4, 256, y); c.stroke()
    }
    c.fillStyle = spot
    for (let i = 0; i < spots; i++) { c.globalAlpha = .08 + r() * .3; c.fillRect(r() * 256, r() * 256, 1 + r() * r() * 5, 1 + r() * 2) }
    c.globalAlpha = 1
    for (let i = 0; i < 14; i++) {
      const x = r() * 256, y = r() * 256, far = 14 + r() * 40, g = c.createRadialGradient(x, y, 0, x, y, far)
      g.addColorStop(0, 'rgba(50,30,10,.2)'); g.addColorStop(1, 'rgba(50,30,10,0)')
      c.fillStyle = g; c.fillRect(x - far, y - far, far * 2, far * 2)
    }
  }) }))
}
const wood = () => skin('works-wood', '#8a6238', { streak: 130, roughness: .62 })
const darkwood = () => skin('works-darkwood', '#4e3420', { streak: 110, roughness: .55 })
const bamboo = () => skin('works-bamboo', '#b99a5c', { streak: 90, spots: 260, roughness: .48 })
const steel = () => skin('works-steel', '#a9a89e', { streak: 40, spots: 700, spot: '#5a4632', roughness: .34, metalness: .72 })
const iron = () => skin('works-iron', '#46423a', { spots: 900, spot: '#7a4420', roughness: .5, metalness: .5 })
const dough = () => skin('works-dough', '#e6dabb', { spots: 260, spot: '#f8f4e6', roughness: .85 })
// Carbon steel gone grey with use, and pin wood that never quite loses its flour.
const carbon = () => skin('works-carbon', '#6c6a63', { streak: 50, spots: 900, spot: '#33271c', roughness: .42, metalness: .7 })
const pinwood = () => skin('works-pinwood', '#a97f4e', { streak: 80, spots: 800, spot: '#eee6d0', roughness: .7 })
const enamel = () => glossEnamel('#d8d4c4', { chips: 1.3 })
const blue = () => once('works-blue', () => new T.MeshStandardMaterial({ color: '#2a447a', roughness: .25 }))
const red = () => skin('works-red', '#9a2c22', { spots: 200, roughness: .25, metalness: .15 })
const cotton = (stripe: string) => once('works-cotton' + stripe, () => new T.MeshStandardMaterial({ roughness: .97, side: T.DoubleSide, map: canvasMap(256, 256, c => {
  const r = random(stripe.charCodeAt(1) * 13 + 5)
  c.fillStyle = '#d6cfba'; c.fillRect(0, 0, 256, 256)
  c.fillStyle = stripe
  for (const [y, h] of [[24, 14], [46, 5], [205, 5], [218, 14]]) c.fillRect(0, y, 256, h)
  for (let i = 0; i < 256; i += 3) { c.fillStyle = 'rgba(90,76,50,.1)'; c.fillRect(i, 0, 1, 256); c.fillRect(0, i, 256, 1) }
  for (let i = 0; i < 26; i++) {
    const x = r() * 256, y = 90 + r() * 170, far = 6 + r() * 34, g = c.createRadialGradient(x, y, 0, x, y, far)
    g.addColorStop(0, 'rgba(110,80,36,.26)'); g.addColorStop(1, 'rgba(110,80,36,0)')
    c.fillStyle = g; c.fillRect(x - far, y - far, far * 2, far * 2)
  }
}) }))
// A soft ragged patch for grime on the wall and flour on the floor.
const patch = (color: string, opacity: number) => once('works-patch' + color + opacity, () => new T.MeshLambertMaterial({ color, opacity, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, map: canvasMap(128, 128, c => {
  const r = random(41)
  for (let i = 0; i < 90; i++) {
    const a = r() * 6.3, far = r() * 40, x = 64 + Math.cos(a) * far, y = 64 + Math.sin(a) * far, size = 5 + r() * 19
    const g = c.createRadialGradient(x, y, 0, x, y, size)
    g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)')
    c.fillStyle = g; c.fillRect(x - size, y - size, size * 2, size * 2)
  }
}) }))

function add(g: T.Group, geo: T.BufferGeometry, material: T.Material, at: P = [0, 0, 0], turn: P = [0, 0, 0]) {
  const m = new T.Mesh(geo, material)
  m.position.set(...at)
  m.rotation.set(...turn)
  g.add(m)
  return m
}
const box = (g: T.Group, size: P, at: P, material: T.Material, turn?: P) => add(g, new T.BoxGeometry(...size), material, at, turn)
const tube = (g: T.Group, points: P[], r: number, material: T.Material, sides = 7) =>
  add(g, new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), false, 'catmullrom', .15), Math.max(2, points.length * 5), r, sides), material)
function rod(g: T.Group, from: P, to: P, r: number, material: T.Material, sides = 10, r2 = r) {
  const a = new T.Vector3(...from), b = new T.Vector3(...to)
  const m = add(g, new T.CylinderGeometry(r2, r, a.distanceTo(b), sides), material, a.clone().lerp(b, .5).toArray())
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize())
  return m
}
const lathe = (g: T.Group, profile: [number, number][], material: T.Material, at: P, sides = 28) =>
  add(g, new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), sides), material, at)
const ring = (g: T.Group, r: number, thick: number, at: P, material: T.Material, turn?: P, arc?: number) =>
  add(g, new T.TorusGeometry(r, thick, 6, 28, arc), material, at, turn)
function shade(g: T.Group, w: number, h: number, at: P, color = '#171209', opacity = .8, flat = false) {
  add(g, new T.PlaneGeometry(w, h), patch(color, opacity), at, flat ? [-Math.PI / 2, 0, 0] : [0, 0, 0])
}
// A plane pushed into shape point by point, u and v running 0 to 1.
function sheet(g: T.Group, material: T.Material, nu: number, nv: number, shape: (u: number, v: number) => P) {
  const geo = new T.PlaneGeometry(1, 1, nu, nv), at = geo.attributes.position, uv = geo.attributes.uv
  for (let i = 0; i < at.count; i++) at.setXYZ(i, ...shape(uv.getX(i), uv.getY(i)))
  geo.computeVertexNormals()
  return add(g, geo, material)
}
// A cloth hanging from a point: gathered at the top, falling in folds.
function rag(g: T.Group, [x, y, z]: P, wide: number, long: number, stripe: string, seed: number) {
  sheet(g, cotton(stripe), 14, 14, (u, v) => {
    const down = 1 - v, spread = .3 + .7 * Math.min(1, down * 2.2)
    return [x + (u - .5) * wide * spread, y - down * long + Math.sin(u * 7 + seed) * .012 * down,
      z + Math.sin(u * 15 + seed + down * 2) * .016 * (1 - .4 * down) * Math.min(1, down * 6)]
  })
}
// A tube with its cut ends closed.
function wire(g: T.Group, points: P[], r: number, material: T.Material, sides = 7) {
  tube(g, points, r, material, sides)
  for (const p of [points[0], points[points.length - 1]]) add(g, new T.SphereGeometry(r, sides, 4), material, p)
}
// An S hook over a rail, its foot at y - .045.
const hook = (g: T.Group, x: number, y: number, z: number) =>
  wire(g, [[x, y - .006, z - .01], [x, y + .012, z - .004], [x, y + .01, z + .011], [x, y - .012, z + .009], [x, y - .032, z - .002], [x, y - .045, z + .008], [x, y - .036, z + .017]], .0022, iron(), 5)

// ---- Tools ----
// Each hangs from the hook's foot at (x, y, z).
function cleaver(g: T.Group, x: number, y: number, z: number) {
  ring(g, .011, .0028, [x, y - .008, z], iron())
  rod(g, [x, y - .018, z], [x, y - .11, z], .014, darkwood(), 10, .012)
  rod(g, [x, y - .11, z], [x, y - .123, z], .012, steel())
  const s = new T.Shape()
  s.moveTo(-.018, 0); s.lineTo(.038, 0); s.lineTo(.046, -.17); s.quadraticCurveTo(.02, -.188, -.04, -.178); s.lineTo(-.04, -.035); s.quadraticCurveTo(-.04, -.012, -.018, 0)
  const hole = new T.Path()
  hole.absarc(-.022, -.04, .007, 0, Math.PI * 2, true)
  s.holes.push(hole)
  const blade = new T.ExtrudeGeometry(s, { depth: .003, bevelEnabled: true, bevelSize: .0012, bevelThickness: .0012, bevelSegments: 1 })
  blade.attributes.uv.array.forEach((v, i, a) => { (a as Float32Array)[i] = v * 5 })
  // The tang runs in line with the spine, so the blade hangs to one side of its handle.
  add(g, blade, carbon(), [x - .024, y - .12, z - .0015])
  rod(g, [x, y - .103, z], [x, y - .121, z], .0128, iron())
  // The edge, bright from the stone.
  box(g, [.009, .135, .0058], [x - .0592, y - .226, z], steel())
}
function ladle(g: T.Group, x: number, y: number, z: number, long: number, r: number) {
  ring(g, .01, .0028, [x, y - .007, z], steel())
  wire(g, [[x, y - .016, z], [x, y - long * .6, z + .002], [x, y - long + .03, z + .001], [x, y - long - .006, z]], .0055, steel())
  // The bowl hangs mouth outward, its rim riveted to the foot of the handle. A shell with an inside and an outside.
  const at = (radius: number, a: number) => new T.Vector2(Math.max(.001, radius * Math.sin(a)), -radius * Math.cos(a))
  const turns = Array.from({ length: 9 }, (_, i) => i / 8 * Math.PI / 2)
  const bowl = new T.LatheGeometry([...turns.map(a => at(r, a)), ...[...turns].reverse().map(a => at(r - .002, a))], 24).rotateX(Math.PI / 2)
  add(g, bowl, iron(), [x, y - long - r, z])
  ring(g, r - .001, .0028, [x, y - long - r, z], steel())
  for (const k of [.008, .02]) add(g, new T.SphereGeometry(.003, 6, 4), iron(), [x, y - long + k - .006, z + .0055])
}
function skimmer(g: T.Group, x: number, y: number, z: number) {
  ring(g, .009, .0025, [x, y - .006, z], iron())
  rod(g, [x, y - .014, z], [x, y - .2, z], .011, bamboo())
  for (const k of [.05, .12, .19]) ring(g, .0113, .0014, [x, y - k, z], darkwood(), [Math.PI / 2, 0, 0])
  const R = .075, cy = y - .2 - R
  ring(g, R, .004, [x, cy, z], steel())
  // The handle's ferrule, and the two wires it grips that fork onto the hoop.
  rod(g, [x, y - .182, z], [x, y - .207, z], .0125, iron())
  for (const s of [-1, 1]) wire(g, [[x + s * .007, y - .19, z], [x + s * .02, y - .2, z + .003], [x + s * .037, cy + R * .87, z]], .0025, steel(), 5)
  // A net of twisted wire, sagging outward.
  for (let i = -4; i <= 4; i++) {
    const off = i * .0158, half = Math.sqrt(R * R - off * off), sag = .016 * (1 - (off / R) ** 2)
    tube(g, [[x + off, cy - half, z], [x + off, cy, z + sag], [x + off, cy + half, z]], .0009, steel(), 4)
    tube(g, [[x - half, cy + off, z], [x, cy + off, z + sag], [x + half, cy + off, z]], .0009, steel(), 4)
  }
}
function pin(g: T.Group, x: number, y: number, z: number, long: number) {
  tube(g, [[x - .006, y - .045, z], [x, y, z], [x + .006, y - .045, z]], .0016, cotton('#8a3a30'), 4)
  const half = long / 2
  lathe(g, [[.001, -half], [.009, -half], [.012, -half * .7], [.0165, 0], [.012, half * .7], [.009, half], [.001, half]], pinwood(), [x, y - .042 - half, z], 18)
}
function scraper(g: T.Group, x: number, y: number, z: number) {
  ring(g, .01, .0025, [x, y - .007, z], iron())
  rod(g, [x, y - .016, z], [x, y - .085, z], .004, steel(), 6)
  rod(g, [x - .055, y - .095, z], [x + .055, y - .095, z], .013, wood())
  box(g, [.125, .085, .0022], [x, y - .148, z], steel())
}
function shears(g: T.Group, x: number, y: number, z: number) {
  for (const s of [-1, 1]) {
    ring(g, .019, .0045, [x + s * .016, y - .02, z + s * .003], iron(), [0, 0, s * .4])
    wire(g, [[x + s * .012, y - .038, z + s * .003], [x, y - .085, z + s * .003], [x - s * .012, y - .115, z + s * .003]], .0035, iron(), 5)
    rod(g, [x - s * .01, y - .11, z + s * .002], [x - s * .022, y - .2, z + s * .002], .0075, steel(), 4, .0008)
  }
  ring(g, .004, .002, [x, y - .09, z + .006], steel())
}

// What years of hanging tools leave on the paint: their shadow of grime, scuffs where they swing against the wall,
// rust run down from the screws and grease dripped from the ladles. Metres across and down, centred on the rail.
const marks = () => once('works-toolmarks', () => new T.MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, map: canvasMap(512, 320, c => {
  const r = random(613), k = 512 / 1.04
  const X = (x: number) => 256 + x * k, Y = (y: number) => (1.72 - y) * k
  const soft = (x: number, y: number, wide: number, tall: number, rgb: string, a: number) => {
    c.save(); c.translate(X(x), Y(y)); c.scale(wide * k, tall * k)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(.55, 'rgba(' + rgb + ',' + a * .6 + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)')
    c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore()
  }
  // Each tool's shadow, a little below it under the ceiling tubes: [x, middle, half width, half height].
  for (const [x, y, w, h] of [[-.37, 1.42, .025, .17], [-.37, 1.31, .058, .058], [-.27, 1.41, .028, .15], [-.215, 1.39, .028, .17],
    [-.135, 1.385, .06, .12], [-.015, 1.445, .075, .07], [.13, 1.32, .095, .095], [.13, 1.46, .022, .12], [.255, 1.45, .042, .12], [.335, 1.39, .044, .044], [.42, 1.42, .06, .2]])
    soft(x + .008, y - .022, w * 1.25, h * 1.15, '30,20,10', .34)
  // Scuffs where the heavy ends knock: short curved strokes through the paint.
  c.lineCap = 'round'
  for (const [x, y] of [[-.37, 1.27], [-.135, 1.29], [-.015, 1.41], [.13, 1.25], [.335, 1.36]])
    for (let i = 0; i < 16; i++) {
      const sx = X(x + (r() - .5) * .08), sy = Y(y + (r() - .5) * .05), long = (.008 + r() * .024) * k
      c.strokeStyle = i % 4 ? 'rgba(58,42,26,' + (.18 + r() * .28) + ')' : 'rgba(222,214,190,' + (.25 + r() * .3) + ')'
      c.lineWidth = .6 + r() * 1.3
      c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(sx + long / 2, sy + 2 + r() * 4, sx + long, sy - r() * 3); c.stroke()
    }
  // Rust from the two brackets' screws.
  for (const x of [-.4, .4])
    for (let i = 0; i < 9; i++) soft(x + (r() - .5) * .012, 1.63 - i * .012 - r() * .01, .007 - i * .0005, .016, '128,66,22', .5 - i * .045)
  // Grease and dough water flicked off, thickest under the ladles and the skimmer.
  for (let i = 0; i < 230; i++) {
    const x = [-.37, .13, .335, -.015][i % 4] + (r() - .5) * .14, y = 1.11 + r() * r() * .3
    soft(x, y, .0016 + r() * r() * .006, .0016 + r() * r() * .009, i % 7 ? '96,66,30' : '232,224,200', .25 + r() * .4)
  }
  // Floury finger marks by the pins, where a hand reaches up.
  for (let i = 0; i < 40; i++) soft(-.245 + (r() - .5) * .13, 1.35 + (r() - .5) * .16, .006 + r() * .008, .01 + r() * .012, '238,232,212', .12 + r() * .2)
}) }))

// The wiping cloth, thrown over the rail at (y, z): a short fall behind and a long one in front.
function towel(g: T.Group, x: number, y: number, z: number) {
  const R = .0095, back = .1, over = Math.PI * R, front = .33
  sheet(g, cotton('#35507c'), 14, 40, (u, v) => {
    const s = (1 - v) * (back + over + front), a = Math.min(Math.PI, Math.max(0, (s - back) / R))
    const down = s < back ? back - s : Math.max(0, s - back - over), loose = Math.min(1, down * 9)
    const ahead = s > back + over ? 1 : 0
    return [x + (u - .5) * .08 * (1 + ahead * .25 * loose) + Math.sin(down * 17) * .004 * ahead,
      y - (s < back ? down : 0) + Math.sin(a) * R - (ahead ? down + Math.sin(u * 5 + 1) * .007 * loose : 0),
      z - Math.cos(a) * R + (ahead ? (Math.sin(u * 14 + down * 5) * .007 + .003) * loose : 0)]
  })
}

function dtools() {
  const g = new T.Group(), top = 1.66, at = top - .02
  shade(g, 1.05, .7, [.02, 1.44, .002], '#171209', .45)
  add(g, new T.PlaneGeometry(1.04, .65), marks(), [0, 1.395, .003])
  add(g, new RoundedBoxGeometry(.9, .055, .018, 2, .004), darkwood(), [0, top, .01])
  // Flour and dust lying on the batten's top edge.
  shade(g, .84, .016, [-.03, top + .0282, .01], '#d9d2c0', .7, true)
  for (const x of [-.4, .4]) {
    // An iron strap bracket, two slotted screws through its plate.
    add(g, new RoundedBoxGeometry(.022, .05, .004, 2, .0015), iron(), [x, top, .021])
    for (const [dy, turn] of [[.015, .5], [-.012, 2.1]]) {
      add(g, new T.SphereGeometry(.0058, 10, 6).scale(1, 1, .5), iron(), [x, top + dy, .023])
      box(g, [.009, .0013, .001], [x, top + dy, .0261], darkwood(), [0, 0, turn])
    }
    wire(g, [[x, top, .02], [x, top - .008, .04], [x, at, .055]], .005, iron())
    ring(g, .0095, .0028, [x, at, .055], iron(), [0, Math.PI / 2, 0])
  }
  rod(g, [-.45, at, .055], [.45, at, .055], .0075, steel())
  for (const x of [-.45, .45]) add(g, new T.SphereGeometry(.0085, 10, 6), steel(), [x, at, .055])
  // Put back in a hurry: none hangs quite plumb. [x, lean, tool]
  const tools: [number, number, (to: T.Group) => void][] = [
    [-.37, .035, to => ladle(to, 0, 0, .002, .24, .043)],
    [-.27, -.07, to => pin(to, 0, 0, .002, .24)],
    [-.215, .02, to => pin(to, 0, 0, .002, .29)],
    [-.112, -.045, to => cleaver(to, 0, 0, .002)],
    [-.015, .06, to => scraper(to, 0, 0, .002)],
    [.13, -.03, to => skimmer(to, 0, 0, .002)],
    [.255, .08, to => shears(to, 0, 0, .002)],
    [.335, -.025, to => ladle(to, 0, 0, .002, .17, .032)],
  ]
  for (const [x, lean, make] of tools) {
    hook(g, x, at, .055)
    const hung = new T.Group()
    hung.position.set(x, at - .045, .055)
    hung.rotation.z = lean
    make(hung)
    g.add(hung)
  }
  // The cloth the hands are wiped on, over the end of the rail.
  towel(g, .415, at, .055)
  return g
}

// ---- Tray rack ----
// A crescent dumpling, flat underneath, its seam pinched into pleats along the top. No two hands fold alike, so there
// are three, their pleats set differently.
const parcels: T.BufferGeometry[] = []
function dumpling(fold: number) {
  if (parcels[fold]) return parcels[fold]
  const geo = new T.SphereGeometry(1, 20, 12), at = geo.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i)
    let y = at.getY(i), z = at.getZ(i)
    const top = Math.max(0, y), pleat = x * (10 + fold) + fold * .9
    if (y < 0) y *= .28
    z *= 1 - .78 * top * top
    y += top ** 4 * (.16 * Math.abs(Math.sin(pleat)) + .06)
    z += x * x * (.95 + fold * .1) - .3 + top ** 4 * Math.sin(pleat) * .16
    at.setXYZ(i, x * .037, (y + .28) * .027, z * .019)
  }
  geo.computeVertexNormals()
  return parcels[fold] = geo
}

type Parcel = { x: number, z: number, turn: number, size: number, fold: number }
// Where the dumplings lie on a tray: four rows of eight, set down by hand from the back left.
function laid(seed: number, filled: number) {
  const r = random(seed), out: Parcel[] = []
  for (let row = 0; row < 4; row++) for (let i = 0; i < 8; i++) {
    if ((row * 8 + i) / 32 >= filled) return out
    out.push({ x: -.287 + i * .082 + (r() - .5) * .008, z: .09 + row * .094 + (r() - .5) * .008, turn: (r() - .5) * .3, size: .93 + r() * .13, fold: Math.floor(r() * 3) })
  }
  return out
}

// A tray with its floor at y + .012, drawn out from the rack by `out`. `hidden` leaves off what a cloth covers.
function tray(g: T.Group, y: number, out: number, parcels: Parcel[], hidden = Infinity) {
  box(g, [.682, .01, .392], [0, y + .007, .232 + out], wood())
  for (const z of [.028, .436]) box(g, [.69, .04, .012], [0, y + .02, z + out], bamboo())
  for (const x of [-.339, .339]) {
    box(g, [.012, .04, .396], [x, y + .02, .232 + out], bamboo())
    // The nails through the corners, and flour packed into the joint.
    for (const h of [.01, .029]) add(g, new T.SphereGeometry(.0028, 6, 4), iron(), [x * .982, y + h, .442 + out])
  }
  shade(g, .66, .38, [0, y + .0126, .232 + out], '#efe8d4', .55, true)
  // Floury thumbs have taken hold of the front lip at both ends.
  for (const x of [-.22, .2]) shade(g, .15, .034, [x, y + .026, .4432 + out], '#e8e0ca', .5)
  for (const d of parcels) {
    if (d.x > hidden) continue
    add(g, dumpling(d.fold), dough(), [d.x, y + .012, d.z + out], [0, d.turn, 0]).scale.setScalar(d.size)
  }
}

// A damp cloth thrown over the full top tray, a little askew: it rests on the lips, rises over each dumpling under it
// and falls over the front. The left end of the tray is left showing.
function dampCloth(g: T.Group, y: number, parcels: Parcel[]) {
  const left = -.19, wide = .508, back = .034, lip = .447, fall = .17
  sheet(g, cotton('#8a3a30'), 56, 66, (u, v) => {
    const x = left + u * wide + (1 - v) * .012, run = (1 - v) * (lip - back + fall + Math.sin(u * 5.3) * .016)
    const over = Math.max(0, run - (lip - back)), z = back + Math.min(run, lip - back)
    // Slack at the loose end, taut across the lips elsewhere.
    let h = .025 + .018 * T.MathUtils.smoothstep(u, 0, .12)
    for (const d of parcels) h = Math.max(h, .058 * d.size - ((x - d.x) / .045) ** 2 * .024 - ((z - d.z) / .042) ** 2 * .024)
    h += .0022 * Math.max(0, Math.sin(u * 31 + v * 13) * Math.sin(u * 9 - v * 23))
    const hang = Math.min(1, over * 12)
    return [x + Math.sin(run * 9) * .006, y + h - over, z + Math.min(over, .012) * .8 + hang * (Math.sin(u * 27) * .009 + .008)]
  })
}

// Bamboo's grain runs up a pole, so the map is turned to suit: u by height, v round the pole.
function pole(g: T.Group, x: number, z: number, nodes: number[], tall: number) {
  const radius = (y: number) => .019 - .003 * y / tall
  const profile: [number, number][] = [[.001, 0], [radius(0) * .9, 0], [radius(0), .006]]
  for (const y of nodes) profile.push([radius(y), y - .016], [radius(y) + .0032, y], [radius(y) * .95, y + .005], [radius(y), y + .02])
  // Cut off above a node, the end open.
  profile.push([radius(tall), tall], [radius(tall) * .68, tall], [radius(tall) * .6, tall - .022], [.001, tall - .022])
  const m = lathe(g, profile, bamboo(), [x, 0, z], 18), at = m.geometry.attributes.position, uv = m.geometry.attributes.uv
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getY(i) / tall * 1.6, uv.getX(i))
  for (const y of nodes) ring(g, radius(y) + .0024, .0013, [x, y + .001, z], darkwood(), [Math.PI / 2, 0, 0])
  // Its foot is black from years of mop water, unevenly up the pole.
  const wet = new T.CylinderGeometry(radius(0) + .0006, radius(0) + .0006, .07, 18, 1, true), foot = wet.attributes.position
  for (let i = 0; i < foot.count; i++) if (foot.getY(i) > 0) foot.setY(i, .012 + Math.sin(Math.atan2(foot.getZ(i), foot.getX(i)) * 3 + x * 20 + z * 9) * .016)
  add(g, wet, skin('works-bamboo-foot', '#4a3820', { streak: 40, roughness: .4 }), [x, .036, z])
}

// Split rattan wound three times round a joint, `deep` enough to take in a rail tied in front of the pole.
function lashing(g: T.Group, x: number, y: number, z: number, deep: number) {
  const turns: P[] = Array.from({ length: 37 }, (_, i) => {
    const a = i / 12 * Math.PI * 2
    return [x + Math.cos(a) * .0205, y + (i / 36 - .5) * .026, z + Math.sin(a) * deep]
  })
  tube(g, turns, .0026, skin('works-rattan', '#8c6a34', { streak: 30, roughness: .5 }), 5)
  // The loose end, tucked under and left sticking out.
  tube(g, [turns[36], [x + .027, y + .018, z + .008], [x + .034, y + .008, z + .012]], .0018, skin('works-rattan', '#8c6a34'), 4)
}

// Flour shaken off the trays onto the floor: a dusting, thickest under the front, with crumbs of dough in it.
function spilt(g: T.Group) {
  const material = once('works-spilt', () => new T.MeshStandardMaterial({ roughness: .98, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, map: canvasMap(512, 256, c => {
    const r = random(613)
    for (let i = 0; i < 2600; i++) {
      // Two draws summed, to heap the specks toward the middle.
      const x = 256 + (r() + r() - 1) * 240, y = 128 + (r() + r() - 1) * 120, size = .5 + r() ** 3 * 3.2
      c.fillStyle = 'rgba(226,218,198,' + (.18 + r() * .55) + ')'
      c.beginPath(); c.ellipse(x, y, size, size * (.5 + r() * .5), r() * 3.1, 0, Math.PI * 2); c.fill()
    }
    // A heel has dragged through it.
    c.globalCompositeOperation = 'destination-out'
    c.fillStyle = 'rgba(0,0,0,.75)'
    c.beginPath(); c.ellipse(318, 140, 22, 46, .7, 0, Math.PI * 2); c.fill()
    c.globalCompositeOperation = 'source-over'
  }) }))
  add(g, new T.PlaneGeometry(.82, .4), material, [.03, .009, .53], [-Math.PI / 2, 0, 0])
  const r = random(71)
  for (let i = 0; i < 9; i++) {
    const size = .004 + r() * .006
    add(g, new T.SphereGeometry(size, 7, 5), dough(), [(r() - .5) * .56, size * .3, .47 + r() * .19], [0, r() * 3, 0]).scale.set(1.3, .34, .9)
  }
}

function dtrayrack() {
  const g = new T.Group(), tall = 1.755
  shade(g, .95, .7, [0, .004, .25], '#0c0a08', .9, true)
  shade(g, .9, .55, [.04, .007, .48], '#d9d2c0', .34, true)
  shade(g, .95, 1.95, [.03, .92, .002], '#171209', .55)
  spilt(g)
  for (const x of [-.36, .36]) {
    for (const z of [.03, .434]) pole(g, x, z, [0, 1, 2, 3, 4].map(k => .12 + k * .39 + (z > .1 ? .05 : 0)), tall)
    // A runner under each tray, its front end rubbed round.
    for (const y of [.17, .41, .65, .89, 1.13, 1.37, 1.61]) {
      box(g, [.022, .018, .4], [x * .955, y - .01, .232], darkwood())
      rod(g, [x * .955, y - .01, .43], [x * .955, y - .01, .446], .009, wood(), 8, .006)
    }
  }
  // The brace goes behind the trays, the two front rails across the face of the poles.
  rod(g, [-.36, .09, .011], [.36, 1.7, .011], .008, darkwood(), 8)
  for (const y of [.1, 1.72]) rod(g, [-.385, y, .457], [.385, y, .457], .012, bamboo())
  for (const [x, y] of [[-.36, .09], [.36, 1.7]]) lashing(g, x, y, .026, .024)
  for (const x of [-.36, .36]) for (const y of [.1, 1.72]) lashing(g, x, y, .445, .028)
  // Filled as the morning goes: the lower trays are waiting. They are pushed home unevenly; the upper ones sit square
  // behind the cloths.
  const out = [.024, .006, .018, .01, 0, 0, 0]
  ;[0, .25, 1, 1, .7, 1].forEach((filled, n) => tray(g, .17 + n * .24, out[n], laid(17 + n, filled)))
  const top = laid(23, 1)
  tray(g, 1.61, 0, top, -.11)
  dampCloth(g, 1.61, top)
  add(g, new T.SphereGeometry(.006, 8, 6), iron(), [.36, 1.47, .453])
  ring(g, .02, .003, [.36, 1.45, .456], iron())
  rag(g, [.355, 1.435, .465], .17, .4, '#35507c', 4)
  return g
}

// ---- Shelves ----
// An enamel basin with a rolled blue rim, its foot at y.
function basin(g: T.Group, x: number, y: number, z: number, r: number) {
  const h = r * .46
  lathe(g, [[.001, .004], [r * .6, .004], [r * .66, 0], [r * .72, .006], [r * .93, h * .72], [r, h], [r * 1.05, h + .004],
    [r, h + .007], [r * .95, h + .002], [r * .86, h * .66], [r * .62, .014], [.001, .012]], enamel(), [x, y, z])
  ring(g, r * 1.035, .0045, [x, y + h + .005, z], blue(), [Math.PI / 2, 0, 0])
}
function flask(g: T.Group, x: number, y: number, z: number) {
  lathe(g, [[.001, 0], [.058, 0], [.063, .012], [.063, .2], [.052, .222], [.001, .222]], red(), [x, y, z])
  for (const h of [.02, .195]) ring(g, .0635, .004, [x, y + h, z], steel(), [Math.PI / 2, 0, 0])
  lathe(g, [[.036, .218], [.042, .226], [.042, .268], [.036, .274], [.001, .274]], steel(), [x, y, z])
  tube(g, [[x + .06, y + .19, z + .018], [x + .098, y + .175, z + .03], [x + .098, y + .07, z + .03], [x + .06, y + .05, z + .018]], .0075, steel())
}
// wide is the plank's length, at its height. Stacks are [x, basins, radius]. under hangs the cloths and ladles.
function shelf(wide: number, at: number, stacks: [number, number, number][], under: boolean, flaskAt?: number) {
  const g = new T.Group(), half = wide / 2
  shade(g, wide * 1.12, under ? .85 : .4, [.02, at - (under ? .22 : .08), .002], '#171209', .65)
  box(g, [wide, .032, .36], [0, at, .19], darkwood())
  box(g, [wide, .03, .008], [0, at + .001, .374], wood())
  for (const s of [-1, 1]) {
    const x = s * (half - .06)
    box(g, [.028, .24, .007], [x, at - .136, .004], iron())
    box(g, [.028, .007, .31], [x, at - .019, .156], iron())
    tube(g, [[x, at - .23, .008], [x, at - .09, .1], [x, at - .024, .29]], .007, iron())
    for (const h of [.05, .21]) add(g, new T.SphereGeometry(.009, 8, 6), iron(), [x, at - h, .009])
  }
  const top = at + .016, r = random(Math.round(wide * 100))
  stacks.forEach(([x, count, radius], n) => {
    for (let i = 0; i < count; i++) basin(g, x + (r() - .5) * .014, top + i * radius * .2, .19 + (r() - .5) * .016, radius)
    const lip = top + (count - 1) * radius * .2 + radius * .46
    // The middle stack's top basin holds dough proving under a cloth.
    if (n === 1) {
      add(g, new T.SphereGeometry(radius * .84, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .34, 1), dough(), [x, lip - .018, .19])
      sheet(g, cotton('#35507c'), 14, 14, (u, v) => {
        const px = (u - .5) * radius * 1.7, pz = (v - .5) * radius * 1.7, out = Math.hypot(px, pz) / radius
        return [x + px, lip - .018 + radius * .34 * Math.sqrt(Math.max(0, 1 - out * out * 1.3)) + .006 + Math.sin(u * 17 + v * 9) * .003 - Math.max(0, out - .9) * .07, .19 + pz]
      })
    }
  })
  if (flaskAt !== undefined) flask(g, flaskAt, top, .2)
  if (!under) return g
  const rail = at - .06
  rod(g, [-half + .06, rail, .34], [half - .06, rail, .34], .006, steel())
  for (const x of [-half + .08, half - .08]) tube(g, [[x, rail, .34], [x, at - .014, .34]], .004, iron())
  const kit = [
    (x: number, y: number) => rag(g, [x, y, .345], .16, .34, '#8a3a30', 1),
    (x: number, y: number) => ladle(g, x, y, .34, .2, .04),
    (x: number, y: number) => rag(g, [x, y, .345], .17, .4, '#35507c', 5),
    (x: number, y: number) => skimmer(g, x, y, .34),
    (x: number, y: number) => rag(g, [x, y, .345], .14, .28, '#47684a', 3),
    (x: number, y: number) => ladle(g, x, y, .34, .15, .032),
  ]
  const count = Math.floor((wide - .2) / .2) + 1
  for (let i = 0; i < count; i++) {
    const x = -half + .1 + i * (wide - .2) / (count - 1)
    hook(g, x, rail, .34)
    kit[i % kit.length](x, rail - .045)
  }
  return g
}

// ---- Clock ----
function dclock() {
  const g = new T.Group(), y = 2.02, R = .16
  shade(g, .46, .52, [.035, y - .07, .002], '#141008', .9)
  const flat = (profile: [number, number][], material: T.Material) =>
    add(g, new T.LatheGeometry(profile.map(([r, d]) => new T.Vector2(r, d)), 48), material, [0, y, 0], [Math.PI / 2, 0, 0])
  flat([[.001, .004], [R * .9, .004], [R * .98, .014], [R, .042], [R * .97, .056], [R * .9, .058], [R * .85, .046], [R * .85, .034]], darkwood())
  add(g, new T.TorusGeometry(R * .865, .0042, 8, 48), once('works-brass', () => new T.MeshStandardMaterial({ color: '#b08d4a', roughness: .3, metalness: .85 })), [0, y, .052])
  add(g, new T.CircleGeometry(R * .86, 48), once('works-dial', () => new T.MeshStandardMaterial({ roughness: .55, map: canvasMap(512, 512, c => {
    const r = random(1989)
    c.fillStyle = '#e8e0c8'; c.fillRect(0, 0, 512, 512)
    c.translate(256, 256)
    const aged = c.createRadialGradient(0, 0, 90, 0, 0, 260)
    aged.addColorStop(0, 'rgba(150,110,50,0)'); aged.addColorStop(1, 'rgba(150,110,50,.34)')
    c.fillStyle = aged; c.fillRect(-256, -256, 512, 512)
    c.fillStyle = '#1e1812'; c.textAlign = 'center'; c.textBaseline = 'middle'
    for (let i = 0; i < 60; i++) { c.save(); c.rotate(i * Math.PI / 30); c.fillRect(i % 5 ? -1.5 : -5, -244, i % 5 ? 3 : 10, i % 5 ? 14 : 30); c.restore() }
    c.font = 'bold 56px Arial, sans-serif'
    for (let h = 1; h <= 12; h++) c.fillText(String(h), Math.sin(h * Math.PI / 6) * 176, -Math.cos(h * Math.PI / 6) * 176 + 3)
    c.font = '24px Arial'; c.fillText('QUARTZ', 0, 92)
    c.fillStyle = '#8c2a1c'; c.font = 'bold 36px serif'; c.fillText('\u{77F3}\u{82F1}\u{9418}', 0, -86)
    for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(90,64,30,' + (.08 + r() * .2) + ')'; c.fillRect(r() * 480 - 240, r() * 480 - 240, 1 + r() * 4, 1 + r() * 3) }
  }) })), [0, y, .036])
  const black = once('works-hand', () => new T.MeshStandardMaterial({ color: '#141210', roughness: .4, metalness: .3 }))
  // Twenty past four.
  for (const [angle, long, wide, z] of [[Math.PI * 2 * (4 + 1 / 3) / 12, .072, .0095, .039], [Math.PI * 2 / 3, .112, .0062, .0415], [Math.PI * 2 * .62, .12, .0022, .044]]) {
    const back = long * .18, mid = (long - back) / 2
    box(g, [wide, long + back, .0012], [Math.sin(angle) * mid, y + Math.cos(angle) * mid, z], wide < .003 ? red() : black, [0, 0, -angle])
  }
  rod(g, [0, y, .036], [0, y, .047], .007, black)
  // The glass, hardly there but for its shine.
  add(g, new T.SphereGeometry(.34, 40, 8, 0, Math.PI * 2, 0, Math.asin(R * .86 / .34)).rotateX(Math.PI / 2), once('works-glass', () => new T.MeshStandardMaterial({ color: '#cfd8d4', roughness: .05, metalness: .4, transparent: true, opacity: .12, depthWrite: false })), [0, y, .056 - .34 * Math.cos(Math.asin(R * .86 / .34))])
  add(g, new T.SphereGeometry(.008, 8, 6), iron(), [0, y + R + .035, .008])
  tube(g, [[-.04, y + R * .96, .012], [0, y + R + .036, .014], [.04, y + R * .96, .012]], .0022, iron(), 5)
  return g
}

export const dumplingThings: Record<string, () => T.Object3D> = {
  dtools,
  dtrayrack,
  // Over the windows, where only the basins go; and on a clear stretch of wall with the cloths below.
  dtubshelf: () => shelf(1.3, 1.72, [[-.43, 4, .17], [.02, 2, .185], [.45, 5, .15]], true),
  dtubshelfsmall: () => shelf(.8, 1.72, [[-.2, 3, .15], [.18, 4, .15]], true),
  dclock,
  // The bag rails. The second hangs over the mop and broom, so nothing is nailed below it.
  dbags: () => worksRail(3),
  dbagsrail: () => worksRail(8, false),
}
