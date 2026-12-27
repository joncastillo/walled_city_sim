import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random, type XYZ } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'
import { galvanised } from '../wet-kit'

// A short length of old rubber hose pushed over a tap's nose and left lying on the floor, in metres. It is stretched
// over the nose under a screw clip, has a wall and a bore at its cut end, takes a crease where it turns, and settles
// a little flat where it rests. The first point is where the rubber starts up the nose.
const skins = new Map<string, T.Material>()
let wrap: T.Texture | undefined

// The print of the cloth it was cured in: a fine crossed weave, two mould lines along it and years of scratches.
function wrapMap() {
  return wrap ??= canvasMap(256, 128, c => {
    const r = random(4117)
    c.fillStyle = '#d4d4d4'; c.fillRect(0, 0, 256, 128)
    c.lineWidth = 1.6
    for (const [lean, tone] of [[1, 'rgba(60,56,50,.3)'], [-1, 'rgba(255,252,244,.3)']] as const) {
      c.strokeStyle = tone
      for (let x = -128; x < 384; x += 8) {
        c.beginPath(); c.moveTo(x, 0); c.lineTo(x + lean * 128, 128); c.stroke()
      }
    }
    c.fillStyle = 'rgba(50,44,38,.4)'
    for (const y of [31, 95]) c.fillRect(0, y, 256, 2)
    for (let i = 0; i < 420; i++) {
      c.fillStyle = i % 3 ? 'rgba(45,38,30,.35)' : 'rgba(255,248,236,.6)'
      c.fillRect(r() * 256, r() * 128, 1 + r() * r() * 22, .6 + r() * 1.4)
    }
  })
}

function skin(tone: string) {
  if (!skins.has(tone)) skins.set(tone, new T.MeshStandardMaterial({ color: tone, map: wrapMap(), bumpMap: wrapMap(),
    bumpScale: .9, roughness: .46, metalness: .03, vertexColors: true }))
  return skins.get(tone)!
}

// One ring of the sweep: how far along the path, its radius, and how much light the rubber there gives back.
type Ring = { at: number, radius: number, shade: number }

export function tapHose(o: T.Object3D, points: XYZ[], tone: string, { radius = .0135, floor = 0, slip = .032, seed = 1 } = {}) {
  const r = random(seed)
  const path = new T.CatmullRomCurve3(points.map(v => new T.Vector3(...v)), false, 'centripetal')
  const length = path.getLength(), low = tier === 'low'
  const steps = Math.ceil(length * (low ? 40 : 130)), sides = low ? 7 : 18
  const frames = path.computeFrenetFrames(steps, false)
  const smooth = T.MathUtils.smoothstep

  // The sharpest turn low down is where it has been bent most often, and has creased.
  const bendAt = (u: number) => path.getTangentAt(Math.min(1, u + .025)).sub(path.getTangentAt(Math.max(0, u - .025)))
  let crease = .6, sharpest = 0
  for (let i = 0; i <= 100; i++) {
    const u = i / 100, turn = bendAt(u).length()
    if (u > .15 && u < .92 && path.getPointAt(u).y < floor + .2 && turn > sharpest) { sharpest = turn; crease = u }
  }

  // Stretched over the nose, then easing back to its own size.
  const outer = (s: number) => radius * (1 + .18 * (1 - smooth(s, slip, slip + .018)))
  const bore = radius * .66
  const rings: Ring[] = [{ at: 0, radius: bore, shade: .5 }, { at: 0, radius: outer(0), shade: .9 }]
  // The corners of the profile are doubled so each keeps a hard edge.
  for (let i = 0; i <= steps; i++) rings.push({ at: i / steps, radius: outer(i / steps * length), shade: 1 })
  rings.push({ at: 1, radius, shade: .75 }, { at: 1, radius: bore, shade: .75 }, { at: 1, radius: bore, shade: .12 },
    { at: 1 - .04 / length, radius: bore, shade: .03 })

  const position: number[] = [], uv: number[] = [], color: number[] = [], index: number[] = []
  const phase = r() * 6.3, offset = new T.Vector3(), flat = new T.Vector3()
  for (const [i, ring] of rings.entries()) {
    const u = ring.at, s = u * length, centre = path.getPointAt(u)
    const frame = Math.round(u * steps), normal = frames.normals[frame], binormal = frames.binormals[frame]
    const rest = 1 - smooth(centre.y - floor, radius, radius * 2.6)
    centre.y = Math.max(centre.y, floor + radius * .84)
    const pinch = Math.exp(-(((u - crease) * length / .018) ** 2))
    const inward = bendAt(u).normalize()
    for (let j = 0; j <= sides; j++) {
      const a = j / sides * Math.PI * 2
      offset.copy(normal).multiplyScalar(Math.cos(a)).addScaledVector(binormal, Math.sin(a))
      const across = offset.dot(inward)
      // Folded flat across the bend at the crease, spreading to the sides.
      flat.copy(offset).multiplyScalar(1 + .16 * pinch).addScaledVector(inward, -across * .5 * pinch)
      flat.x *= 1 + .07 * rest
      flat.z *= 1 + .07 * rest
      flat.y *= 1 - .16 * rest
      const p = flat.multiplyScalar(ring.radius).add(centre)
      position.push(p.x, p.y, p.z)
      uv.push(s / .1, j / sides)
      // Mottled age, black scum where it lies in the wet, a chalky tide above that and pale stress at the crease.
      const height = p.y - floor
      const mottle = 1 + .13 * Math.sin(s * 37 + phase) * Math.sin(s * 11.3 + a * 2 + phase) + .06 * Math.sin(s * 143 + a * 3)
      const scum = 1 - smooth(height, .004, .075 + .025 * Math.sin(a * 3 + s * 29))
      const tide = Math.exp(-(((height - .055 - .012 * Math.sin(s * 61 + a)) / .008) ** 2))
      const stress = pinch * smooth(Math.abs(across), .35, 1) * (.6 + .4 * Math.sin(a * 11 + s * 700))
      const shade = ring.shade * mottle
      color.push(shade * (1 - .48 * scum + .3 * tide + .7 * stress), shade * (1 - .46 * scum + .9 * tide + 1.8 * stress),
        shade * (1 - .5 * scum + .9 * tide + 1.8 * stress))
    }
    if (i) for (let j = 0; j < sides; j++) {
      const b = i * (sides + 1) + j, a = b - sides - 1
      index.push(a, a + 1, b, a + 1, b + 1, b)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  // The two columns of the seam share their normals, so no line shows along the hose.
  const normals = geometry.attributes.normal, first = new T.Vector3(), last = new T.Vector3()
  for (let i = 0; i < rings.length; i++) {
    const a = i * (sides + 1), b = a + sides
    first.fromBufferAttribute(normals, a).add(last.fromBufferAttribute(normals, b)).normalize()
    normals.setXYZ(a, first.x, first.y, first.z)
    normals.setXYZ(b, first.x, first.y, first.z)
  }
  o.add(new T.Mesh(geometry, skin(tone)))

  // A worm drive clip holds it to the nose: a thin band, the screw's housing and its slotted head.
  const clip = new T.Group(), steel = galvanised(), u = slip * .45 / length, band = outer(0)
  clip.position.copy(path.getPointAt(u))
  clip.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), path.getTangentAt(u))
  clip.add(new T.Mesh(new T.LatheGeometry([[band, -.0045], [band + .0014, -.0045], [band + .0014, .0045], [band, .0045]]
    .map(([x, y]) => new T.Vector2(x, y)), low ? 10 : 28), steel))
  const housing = new T.Mesh(new T.BoxGeometry(.012, .011, .009), steel)
  housing.position.z = band + .004
  const head = new T.Mesh(new T.CylinderGeometry(.0045, .0045, .006, 6), steel)
  head.rotation.z = Math.PI / 2
  head.position.set(.009, 0, band + .0045)
  const slot = new T.Mesh(new T.BoxGeometry(.0008, .0072, .0014), new T.MeshStandardMaterial({ color: '#1b1915', roughness: .8 }))
  slot.position.set(.0121, 0, band + .0045)
  clip.add(housing, head, slot)
  clip.rotateY(r() * 1.2 - .6)
  o.add(clip)
}
