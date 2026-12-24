import * as T from 'three'
import { random, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { lampSmears } from '../ground'
import { contact } from './contact'

// A folding aluminium sunlounger: striped canvas sleeved over two bent side tubes, head raised, a red
// cloth pegged over the head rail. Metres, origin on the floor under the middle, head toward -X.

const HALF = .29, TUBE = .014
// Side profile of the canvas: head, seat hollow, knee, foot.
const PROFILE: [number, number][] = [[-.86, .72], [-.62, .52], [-.34, .3], [-.02, .31], [.3, .41], [.62, .42], [.86, .46]]

// A tube through straight runs with rounded bends, as bent stock is.
function bent(g: T.Group, points: [number, number, number][], radius: number, material: T.Material, round = .045) {
  const path = new T.CurvePath<T.Vector3>(), p = points.map(q => new T.Vector3(...q))
  let from = p[0]
  for (let i = 1; i < p.length - 1; i++) {
    const into = p[i].clone().sub(p[i - 1]), out = p[i + 1].clone().sub(p[i])
    const a = p[i].clone().addScaledVector(into.clone().normalize(), -Math.min(round, into.length() / 2))
    const b = p[i].clone().addScaledVector(out.clone().normalize(), Math.min(round, out.length() / 2))
    path.add(new T.LineCurve3(from, a)); path.add(new T.QuadraticBezierCurve3(a, p[i], b))
    from = b
  }
  path.add(new T.LineCurve3(from, p[p.length - 1]))
  const m = new T.Mesh(new T.TubeGeometry(path, points.length * 16, radius, 10), material)
  m.castShadow = true
  g.add(m)
}

function weave() {
  const paint = (relief: boolean) => canvasMap(512, 512, c => {
    const r = random(88)
    c.fillStyle = relief ? '#808080' : '#a83222'; c.fillRect(0, 0, 512, 512)
    if (!relief) for (const [at, wide, tone] of [[30, 30, '#e6dfc6'], [68, 8, '#2f4a66'], [204, 14, '#e0a838'], [236, 6, '#e6dfc6'], [262, 6, '#e6dfc6'], [294, 14, '#e0a838'], [436, 8, '#2f4a66'], [452, 30, '#e6dfc6']] as const) { c.fillStyle = tone; c.fillRect(0, at, 512, wide) }
    // Warp and weft threads.
    for (let i = 0; i < 512; i += 4) {
      c.fillStyle = relief ? '#c0c0c0' : 'rgba(255,235,215,.1)'; c.fillRect(0, i, 512, 2)
      c.fillStyle = relief ? 'rgba(20,20,20,.55)' : 'rgba(40,12,8,.14)'; c.fillRect(i, 0, 2, 512)
    }
    if (relief) return
    // Sun bleach, sweat where the back and seat lie, mildew spots and frayed threads.
    const blot = (x: number, y: number, far: number, tone: string) => {
      const soft = c.createRadialGradient(x, y, 0, x, y, far)
      soft.addColorStop(0, `rgba(${tone})`); soft.addColorStop(1, 'rgba(0,0,0,0)')
      c.fillStyle = soft; c.fillRect(x - far, y - far, far * 2, far * 2)
    }
    for (let i = 0; i < 26; i++) blot(r() * 512, r() * 512, 30 + r() * 80, '232,208,190,.2')
    for (let i = 0; i < 30; i++) blot(110 + r() * 180, 130 + r() * 250, 20 + r() * 55, '52,24,14,.3')
    for (let i = 0; i < 240; i++) { c.fillStyle = `rgba(28,26,16,${.2 + r() * .4})`; c.beginPath(); c.arc(r() * 512, r() * r() * 90 + (r() < .5 ? 0 : 420), .6 + r() * 2.6, 0, 7); c.fill() }
    for (let i = 0; i < 1600; i++) { c.fillStyle = i % 2 ? 'rgba(40,20,14,.2)' : 'rgba(255,240,220,.16)'; c.fillRect(r() * 512, r() * 512, 2 + r() * 14, 1) }
  })
  const map = paint(false), bump = paint(true)
  bump.colorSpace = T.NoColorSpace
  return { map, bump }
}

export function sunlounger() {
  const all = new T.Group()
  const alloy = new T.MeshStandardMaterial({ color: '#c9ced0', roughness: .26, metalness: .85, envMap: lampSmears(), envMapIntensity: 1.3 })
  const wood = new T.MeshStandardMaterial({ color: '#5a3520', roughness: .4 })
  const plastic = new T.MeshStandardMaterial({ color: '#22211f', roughness: .5 })
  const curve = new T.CatmullRomCurve3(PROFILE.map(([x, y]) => new T.Vector3(x, y, 0)))

  // The canvas hangs between the rails and turns round each one into a stitched sleeve.
  const NX = 90, NZ = 36, sleeve = 6, across = NZ + sleeve * 2
  const geo = new T.PlaneGeometry(1, 1, NX, across), p = geo.attributes.position, uv = geo.attributes.uv
  for (let j = 0; j <= across; j++) for (let i = 0; i <= NX; i++) {
    const n = j * (NX + 1) + i, along = .015 + i / NX * .97, at = curve.getPoint(along)
    const way = curve.getTangent(along), up = new T.Vector2(-way.y, way.x)
    const inner = T.MathUtils.clamp((j - sleeve) / NZ, 0, 1) * 2 - 1
    let z = inner * HALF, lift = TUBE + .002
    const turn = j < sleeve ? (sleeve - j) / sleeve : j > NZ + sleeve ? (j - NZ - sleeve) / sleeve : 0
    if (turn) {
      const a = turn * Math.PI * 1.35
      z = Math.sign(inner) * (HALF + Math.sin(a) * (TUBE + .002))
      lift = Math.cos(a) * (TUBE + .002)
    }
    const slack = 1 - inner * inner
    // It bellies most where a body has lain, and puckers toward the rails.
    const sag = slack * (.03 + .045 * Math.exp(-(((along - .42) / .22) ** 2)))
    const creases = Math.sin(along * 46 + inner * 5) * .0035 * Math.abs(inner) * slack * 2 + Math.sin(along * 13 - inner * 8) * .004 * slack
    p.setXYZ(n, at.x + up.x * (lift - sag + creases), at.y + up.y * (lift - sag + creases), z)
    uv.setXY(n, i / NX * 1, j / across)
  }
  geo.computeVertexNormals()
  const { map, bump } = weave()
  const cloth = new T.Mesh(geo, new T.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 1.4, color: '#cfc2ba', roughness: .92, side: T.DoubleSide }))
  cloth.castShadow = cloth.receiveShadow = true
  all.add(cloth)

  for (const z of [-HALF, HALF]) {
    const rail = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(PROFILE.map(([x, y]) => new T.Vector3(x, y, z))), 64, TUBE, 10), alloy)
    rail.castShadow = true
    all.add(rail)
    // The wide U legs under the seat, the smaller pair under the foot and the crossing braces.
    bent(all, [[-.5, .42, z], [-.34, .022, z * 1.07], [.12, .022, z * 1.07], [-.04, .31, z]], .0145, alloy)
    bent(all, [[.62, .42, z], [.74, .022, z * 1.05], [.44, .022, z * 1.05], [.36, .41, z]], .0125, alloy)
    rod(all, [-.5, .42, z * 1.03], [.12, .14, z * 1.06], .007, alloy, 8)
    // Flat wooden arm, slanting up toward the head, on two alloy struts.
    const arm = new T.Mesh(new T.CapsuleGeometry(.024, .55, 4, 10).rotateZ(Math.PI / 2).scale(1, .6, 1.25), wood)
    arm.position.set(-.3, .525, z * 1.13); arm.rotation.z = -.35
    arm.castShadow = true
    all.add(arm)
    bent(all, [[-.54, .605, z * 1.12], [-.6, .52, z * 1.02]], .009, alloy)
    bent(all, [[-.07, .43, z * 1.12], [-.04, .31, z * 1.02]], .009, alloy)
    // Pivot bolts and black feet.
    for (const [x, y] of [[-.5, .42], [-.04, .31], [.62, .42], [.36, .41], [-.19, .28]]) rod(all, [x, y, z + Math.sign(z) * .008], [x, y, z + Math.sign(z) * .03], .011, plastic, 8)
    for (const [x, k] of [[-.3, 1.07], [.08, 1.07], [.7, 1.05], [.48, 1.05]]) {
      const foot = new T.Mesh(new T.BoxGeometry(.06, .024, .042), plastic)
      foot.position.set(x, .012, z * k)
      all.add(foot)
    }
  }
  bent(all, [[-.86, .72, -HALF], [-.94, .8, -HALF + .06], [-.94, .8, HALF - .06], [-.86, .72, HALF]], .0145, alloy)
  bent(all, [[.86, .46, -HALF], [.93, .47, -HALF + .06], [.93, .47, HALF - .06], [.86, .46, HALF]], .0135, alloy)
  for (const x of [-.34, .74]) rod(all, [x, .022, -HALF * 1.06], [x, .022, HALF * 1.06], .011, alloy, 10)
  all.add(hung())
  all.add(contact(1.5, .72, .7, [0, .004, 0]))
  return all
}

// The red cloth thrown over the head rail: a short fall behind, a long one in front, gathered into folds.
function hung() {
  const g = new T.Group(), wide = .3, back = .2, front = .46
  const geo = new T.PlaneGeometry(wide, back + front, 36, 48), p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), s = front - (p.getY(i) + (back + front) / 2) // below 0 behind the rail
    const r = .019, over = r * Math.PI / 2, drop = Math.max(0, Math.abs(s) - over), a = Math.min(Math.abs(s), over) / r
    const side = s < 0 ? 1 : -1
    const fold = (Math.sin(x * 62 + 1) * .013 + Math.sin(x * 131) * .004) * Math.min(1, drop * 6)
    p.setXYZ(i, side * Math.sin(a) * r - .002 + side * (fold + drop * .03), Math.cos(a) * r - drop - Math.abs(Math.sin(x * 40)) * .006 * (drop > .1 ? 1 : 0), x * (1 - drop * .3))
  }
  geo.computeVertexNormals()
  const map = canvasMap(256, 512, c => {
    const r = random(12)
    c.fillStyle = '#b3251b'; c.fillRect(0, 0, 256, 512)
    for (let i = 0; i < 512; i += 3) { c.fillStyle = 'rgba(60,6,4,.16)'; c.fillRect(0, i, 256, 1) }
    for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(${i % 2 ? '50,10,6' : '232,140,110'},${.05 + r() * .1})`; c.beginPath(); c.ellipse(r() * 256, r() * 512, 8 + r() * 36, 6 + r() * 26, r() * 3, 0, 7); c.fill() }
    c.strokeStyle = 'rgba(60,4,2,.6)'; c.lineWidth = 3; c.setLineDash([7, 4]); c.strokeRect(9, 9, 238, 494)
  })
  const cloth = new T.Mesh(geo, new T.MeshStandardMaterial({ map, roughness: .85, side: T.DoubleSide }))
  cloth.castShadow = true
  g.add(cloth)
  const peg = new T.MeshStandardMaterial({ color: '#c29a5c', roughness: .6 })
  for (const z of [-.09, .1]) {
    const m = new T.Mesh(new T.BoxGeometry(.012, .07, .014), peg)
    m.position.set(0, .032, z); m.rotation.x = z
    g.add(m)
  }
  g.position.set(-.94, .8, .08)
  return g
}
