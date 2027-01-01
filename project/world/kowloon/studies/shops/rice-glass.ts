// Filled glass bottles for the rice store's stand: a see-through shell, the liquid inside it with its own
// surface, a paper label with its age, and a crown cork, screw cap or papered cork. Shapes are inferred.
import { T, rod, place, random, canvasMap } from './kit'
import { tier } from '../../../../../engine/quality'
import { glossy, shopReflection } from '../../../../materials/shop-reflection'

export type Bottled = {
  shape: 'sauce' | 'oil' | 'wine' | 'soda', tall: number, girth: number, glass: string, liquid: string, clear?: boolean,
  closure: 'crown' | 'screw' | 'cork', cap: string, name: string, caption: string, paper: string, ink: string,
}

// Radius in metres against height as a part of the whole. Each has a pushed-in foot and a beaded lip.
const foot = [[0, .034], [.018, .022], [.026, .002]]
const lip = (neck: number) => [[neck, .935], [neck + .0026, .944], [neck + .0026, .962], [neck + .0003, .968], [neck, .985]]
const shapes: Record<Bottled['shape'], number[][]> = {
  sauce: [...foot, [.0315, .003], [.033, .03], [.033, .56], [.0318, .62], [.0265, .695], [.018, .758], [.013, .815], ...lip(.0115)],
  oil: [...foot, [.0322, .004], [.0336, .03], [.0336, .6], [.0322, .665], [.026, .735], [.0175, .79], [.0135, .845], ...lip(.0124)],
  wine: [...foot, [.0295, .003], [.031, .028], [.031, .5], [.0292, .575], [.0228, .665], [.0158, .745], [.012, .83], ...lip(.011)],
  soda: [...foot, [.0285, .006], [.0305, .045], [.0305, .09], [.029, .12], [.029, .48], [.0302, .545], [.028, .615], [.019, .715], [.0128, .82], ...lip(.0115)],
}
// Where each label sits, as parts of the height: on the straight of the body.
const bands: Record<Bottled['shape'], [number, number]> = { sauce: [.2, .48], oil: [.2, .5], wine: [.17, .44], soda: [.17, .44] }
const levels = [.842, .862, .878]

const sides = () => tier === 'low' ? 12 : 24
const radiusAt = (profile: number[][], y: number) => {
  for (let i = foot.length; i < profile.length; i++) {
    const [r1, y1] = profile[i], [r0, y0] = profile[i - 1]
    if (y <= y1 && y1 > y0) return r0 + (r1 - r0) * Math.max(0, (y - y0) / (y1 - y0))
  }
  return profile.at(-1)![0]
}
const lathe = (points: number[][]) => new T.LatheGeometry(points.map(([a, b]) => new T.Vector2(a, b)), sides())

const geometries = new Map<string, T.BufferGeometry>()
function geometry(key: string, make: () => T.BufferGeometry) {
  let made = geometries.get(key)
  if (!made) geometries.set(key, made = make())
  return made
}
const shell = (shape: Bottled['shape']) => geometry(shape, () => lathe(shapes[shape]))
// The liquid keeps 1.8 mm inside the glass and ends flat, with the edge creeping a little up the wall.
const fill = (shape: Bottled['shape'], level: number) => geometry(shape + level, () => {
  const profile = shapes[shape], inner = (r: number) => Math.max(0, r - .0018)
  const wall = profile.slice(foot.length, -1).filter(p => p[1] < level - .004).map(([r, y]) => [inner(r), y + .006])
  const top = inner(radiusAt(profile, level))
  return lathe([[0, .042], [.019, .03], [.026, .012], ...wall, [top, level], [top * .7, level - .0035], [0, level - .0035]])
})

// Shallow waves in moulded glass break up the tube reflection. Keep the liquid smooth.
let ripples: T.Texture | undefined
function glassRelief() {
  if (tier === 'low') return null
  if (!ripples) {
    ripples = canvasMap(128, 128, c => {
      const pixels = c.createImageData(128, 128)
      for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
        const u = x * Math.PI / 64, v = y * Math.PI / 64
        const wave = 60 * Math.sin(9 * u + Math.sin(3 * v)) + 28 * Math.cos(17 * u - 2 * v)
        const i = (y * 128 + x) * 4
        pixels.data[i] = 128 + wave + 14 * Math.sin(28 * u + 5 * v)
        pixels.data[i + 3] = 255
      }
      c.putImageData(pixels, 0, 0)
    })
    ripples.colorSpace = T.NoColorSpace
  }
  return ripples
}

// Premultiplied, so that a nearly clear wall still carries its full glints.
const glasses = new Map<string, T.Material>()
function seeThrough(colour: string, opacity: number, shell: boolean) {
  const key = colour + opacity + shell
  let made = glasses.get(key)
  if (!made) glasses.set(key, made = new T.MeshPhongMaterial({
    color: new T.Color(colour).multiplyScalar(opacity), opacity, transparent: true, depthWrite: false,
    blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    specular: shell ? '#655e53' : '#161410', shininess: shell ? 220 : 60,
    bumpMap: shell ? glassRelief() : null, bumpScale: .00024,
    envMap: shopReflection(), combine: T.AddOperation, reflectivity: shell ? .34 : .04,
  }))
  return made
}

// Oil passes the light, so it keeps some of its colour in shadow.
const liquids = new Map<string, T.Material>()
function liquidFill(kind: Bottled) {
  let made = liquids.get(kind.liquid)
  if (!made) liquids.set(kind.liquid, made = glossy({
    color: kind.liquid, specular: '#211e18',
    emissive: new T.Color(kind.liquid).multiplyScalar(kind.shape === 'oil' ? .22 : 0),
  }, .04))
  return made
}

// Paper labels, three states of each kind: faded and foxed, run with drips, a corner gone.
const papers = new Map<string, T.Material>()
function label(kind: Bottled, state: number) {
  const key = kind.caption + state
  let made = papers.get(key)
  if (made) return made
  const map = canvasMap(384, 192, c => {
    const r = random(kind.caption.length * 97 + state * 13 + kind.name.codePointAt(0)!)
    c.fillStyle = kind.paper
    c.fillRect(0, 0, 384, 192)
    c.strokeStyle = c.fillStyle = kind.ink
    c.lineWidth = 6
    c.strokeRect(10, 10, 364, 172)
    c.lineWidth = 2
    c.strokeRect(19, 19, 346, 154)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 76px "KaiTi","Microsoft JhengHei",serif'
    c.fillText(kind.name, 192, 80, 176)
    c.fillRect(112, 128, 160, 3)
    c.font = 'bold 22px Georgia,serif'
    c.fillText(kind.caption, 192, 154, 172)
    // Side panels: a ruled roundel and two columns of small print.
    for (const x of [58, 326]) {
      c.beginPath(); c.arc(x, 66, 22, 0, Math.PI * 2); c.stroke()
      c.beginPath(); c.arc(x, 66, 12, 0, Math.PI * 2); c.fill()
      for (let i = 0; i < 6; i++) c.fillRect(x - 28, 108 + i * 10, 30 + r() * 26, 3)
    }
    // Sun and damp: a wash of yellow, foxing, rubbed ink and a drip down from the neck.
    c.fillStyle = ['#8a6a2a14', '#8a6a2a2c', '#5a3a1640'][state]
    c.fillRect(0, 0, 384, 192)
    for (let i = 0; i < 260; i++) {
      c.fillStyle = i % 4 ? '#5a361430' : '#e8dcc050'
      c.beginPath(); c.ellipse(r() * 384, r() * 192, .5 + r() * r() * 7, .5 + r() * 2.5, 0, 0, Math.PI * 2); c.fill()
    }
    for (let i = 0; i <= state; i++) {
      const x = 90 + r() * 200, long = 60 + r() * 120, run = c.createLinearGradient(0, 0, 0, long)
      run.addColorStop(0, '#3a1c0690')
      run.addColorStop(1, '#3a1c0630')
      c.fillStyle = run
      c.fillRect(x, 0, 3 + r() * 6, long)
    }
    if (state === 2) {
      const x = r() < .5 ? 96 : 288
      c.globalCompositeOperation = 'destination-out'
      c.beginPath(); c.moveTo(x - 46, 192); c.lineTo(x - 18, 164); c.lineTo(x - 4, 170); c.lineTo(x + 10, 150); c.lineTo(x + 38, 192); c.fill()
    }
  })
  papers.set(key, made = new T.MeshStandardMaterial({ map, roughness: .78, alphaTest: .5 }))
  return made
}

// The crimped skirt of a crown cork: every other corner drawn in.
const crown = () => geometry('crown', () => {
  const made = new T.CylinderGeometry(.0133, .0153, .0085, 42, 1), at = made.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), z = at.getZ(i)
    if (at.getY(i) > 0 || Math.hypot(x, z) < .001) continue
    const pinch = Math.round(Math.atan2(x, z) / (Math.PI * 2) * 42) % 2 ? .9 : 1
    at.setXYZ(i, x * pinch, at.getY(i), z * pinch)
  }
  made.computeVertexNormals()
  return made
})

// One pressed skirt from the tamper band to the rolled rim. The widest glass bead is 15 mm.
const screwCap = () => geometry('screw', () => {
  const segments = tier === 'low' ? 16 : 72
  const profile = [
    [0, .6], [15.3, .6], [15.3, -13.6], [15.9, -13.6], [16, -13.2], [16, -10.7], [15.5, -10.3], [15.5, -9.7],
    [16, -9.3], [16, -8.6], [16, -7.9], [16, 3.4], [16, 4], [16.1, 4.7],
    [15.8, 5.4], [15.1, 5.8], [13.8, 5.8], [13, 5.2], [0, 5.2],
  ]
  const cap = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r / 1000, y / 1000)), segments)
  const at = cap.attributes.position
  // Flute only the grip, leaving the rolled edges round.
  if (tier !== 'low') {
    for (let i = 1; i < segments; i += 3) {
      for (const j of [10, 11]) {
        const k = i * profile.length + j
        at.setXYZ(k, at.getX(k) * .975, at.getY(k), at.getZ(k) * .975)
      }
    }
    cap.computeVertexNormals()
    // The lathe duplicates the first column at the UV seam. Join the highlights there.
    const normals = cap.attributes.normal
    for (let i = 0; i < profile.length; i++) {
      const end = segments * profile.length + i
      const n = new T.Vector3().fromBufferAttribute(normals, i)
      n.add(new T.Vector3().fromBufferAttribute(normals, end)).normalize()
      normals.setXYZ(i, n.x, n.y, n.z)
      normals.setXYZ(end, n.x, n.y, n.z)
    }
  }
  return cap
})

const metals = new Map<string, T.Material>()
const metal = (colour: string) => metals.get(colour) ?? metals.set(colour, glossy({ color: colour }, .3)).get(colour)!

function closure(g: T.Object3D, kind: Bottled, top: number) {
  const cap = metal(kind.cap)
  if (kind.closure === 'crown') place(g, new T.Mesh(crown(), cap), 0, top + .0012, 0)
  else if (kind.closure === 'screw') {
    place(g, new T.Mesh(screwCap(), cap), 0, top, 0)
  } else {
    rod(g, [0, top, 0], [0, top + .013, 0], .0092, metal('#9a7446'), 12)
    // Red paper hooded over the cork and tied round the neck.
    place(g, new T.Mesh(geometry('hood', () => lathe([[.0158, -.028], [.0138, -.012], [.0136, .004], [.0104, .0145], [0, .016]])), cap), 0, top, 0)
    place(g, new T.Mesh(new T.TorusGeometry(.0138, .0011, 5, sides()), metal('#c8b88a')), 0, top - .012, 0).rotation.x = Math.PI / 2
  }
}

export function glassBottle(g: T.Object3D, x: number, y: number, z: number, kind: Bottled, tall: number, r: () => number) {
  const made = place(g, new T.Group(), x, y, z, (r() - .5) * .55), body = place(made, new T.Group(), 0, 0, 0)
  body.scale.set(kind.girth, 1, kind.girth)
  const level = levels[Math.floor(r() * levels.length)]
  const liquid = new T.Mesh(fill(kind.shape, level), kind.clear ? seeThrough(kind.liquid, .14, false) : liquidFill(kind))
  liquid.scale.y = tall
  body.add(liquid)
  const opacity = kind.shape === 'oil' ? .12 : kind.shape === 'soda' ? .46 : kind.clear ? .24 : .34
  const glass = new T.Mesh(shell(kind.shape), seeThrough(kind.glass, opacity, true))
  glass.scale.y = tall
  glass.renderOrder = 1
  body.add(glass)
  // The surface of a clear liquid shows as a bright line round the neck.
  if (kind.clear) place(body, new T.Mesh(new T.TorusGeometry(radiusAt(shapes[kind.shape], level) - .0012, .0007, 4, sides()), metal('#e4ead8')), 0, level * tall, 0).rotation.x = Math.PI / 2
  // The label goes two thirds round on the glass's own corners, so the two cannot cut through each other.
  const [low, high] = bands[kind.shape], step = Math.PI * 2 / sides(), arc = sides() * 2 / 3
  const radius = radiusAt(shapes[kind.shape], (low + high) / 2) + .0005
  const band = new T.Mesh(geometry('label' + radius + (high - low), () => new T.CylinderGeometry(radius, radius, high - low, arc, 1, true, -arc / 2 * step, arc * step)), label(kind, Math.floor(r() * 3)))
  band.scale.y = tall
  place(body, band, 0, (low + high) / 2 * tall + (r() - .5) * .006, 0)
  closure(body, kind, tall * .985)
}

// The dark ring a bottle leaves on a shelf, which also seats it.
let stain: T.MeshBasicMaterial | undefined
export function shelfRing(g: T.Object3D, x: number, y: number, z: number) {
  stain ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasMap(64, 64, c => {
    const fade = c.createRadialGradient(32, 32, 4, 32, 32, 31)
    fade.addColorStop(0, 'rgba(14,8,2,.55)')
    fade.addColorStop(.62, 'rgba(14,8,2,.4)')
    fade.addColorStop(.76, 'rgba(30,16,2,.75)')
    fade.addColorStop(1, 'rgba(14,8,2,0)')
    c.fillStyle = fade
    c.fillRect(0, 0, 64, 64)
  }) })
  place(g, new T.Mesh(geometry('ring', () => new T.PlaneGeometry(.072, .072).rotateX(-Math.PI / 2)), stain), x, y, z)
}
