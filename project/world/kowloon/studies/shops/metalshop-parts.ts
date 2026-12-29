import { T, box, rod, place, random, wire } from './kit'
import { grimy } from './flour-wear'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'

// Pieces of the sheet metal shop: offcut tubs, the hand tools on its walls and the hooks goods hang from.
const materials = () => ({
  galvanised: new T.MeshStandardMaterial({ map: grimy('#8f938c', 311, { dirt: 1.1, flour: 0, rust: true }).map, metalness: .65, roughness: .45, side: T.DoubleSide }),
  bright: new T.MeshStandardMaterial({ color: '#c6c9c2', metalness: .82, roughness: .3, side: T.DoubleSide }),
  forged: aged('#35322b'),
  handle: reclaimed(2),
})
let made: ReturnType<typeof materials> | undefined
const use = () => made ??= materials()

// P65 study, front row. Dimensions in metres are estimates. Each pressed
// shoulder bears on the rolled lip below it, leaving the tapered walls clear.
export function nestedPails(g: T.Group, r: () => number) {
  const { galvanised } = use()
  const clean = galvanised.clone()
  clean.color.setRGB(1.25, 1.25, 1.22)
  clean.roughness = .34
  const pitch = .055
  const profile = [
    [0, .007], [.104, .007], [.107, .001], [.109, 0], [.111, .001], [.112, .004],
    [.112, .009], [.134, .19], [.136, .193], [.142, .195], [.144, .197],
    [.143, .2], [.137, .203], [.136, .206], [.14, .245],
    [.141, .248], [.143, .2498], [.146, .249], [.147, .246], [.146, .243], [.143, .242],
  ]
  const shape = new T.LatheGeometry(profile.map(([radius, y]) => new T.Vector2(radius, y)), 40)
  // Keep the grime at the foot and the zinc bright where the rims rub.
  const uv = shape.getAttribute('uv')
  const colors = []
  for (let i = 0; i < uv.count; i++) {
    const [radius, y] = profile[i % profile.length]
    uv.setY(i, radius < .105 ? .05 + radius : .16 + y * 3.3)
    const tone = y > .245 ? 1.48 : y < .01 ? .57 : y < .193 ? .83 : 1
    colors.push(tone, tone, tone)
  }
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const worn = galvanised.clone()
  worn.vertexColors = clean.vertexColors = true
  // Before the shop spreads its left half 550 mm outwards. Stay inside
  // the threshold and ahead of the stock on the trestle (z = -.37).
  const stacks = [[-1.82, -.184, 1.18, 6], [-1.46, -.16, 1, 4]]
  return stacks.map(([x, z, scale, count]) => {
    const stack = place(g, new T.Group(), x, .0025, z)
    stack.scale.setScalar(scale)
    for (let i = 0; i < count; i++) {
      place(stack, new T.Mesh(shape, r() < .6 ? clean : worn), 0, i * pitch, 0, r() * Math.PI * 2)
    }
    return stack
  })
}

// An oval sheet tub with a rolled rim, a soldered seam and two lug handles, heaped with curled swarf and
// snipped corners. Origin on the floor at its middle.
export function offcutTub(g: T.Object3D, x: number, z: number, seed: number, wide = .24, high = .28) {
  const { galvanised, bright, forged } = use(), r = random(seed * 53 + 7), tub = place(g, new T.Group(), x, 0, z, (r() - .5) * .3)
  tub.scale.z = .72
  const wall = new T.LatheGeometry([[0, .012], [wide * .84, .012], [wide * .86, .004], [wide, high]].map(([u, v]) => new T.Vector2(u, v)), 40), at = wall.attributes.position
  // Knocks in the sides from years on the floor.
  const knocks = Array.from({ length: 4 }, () => [r() * Math.PI * 2, high * (.25 + r() * .5)])
  for (let i = 0; i < at.count; i++) {
    const turn = Math.atan2(at.getZ(i), at.getX(i)), y = at.getY(i)
    const dent = knocks.reduce((sum, [a, h]) => sum + .02 * Math.exp(-(((turn - a) / .25) ** 2) - ((y - h) / .05) ** 2), 0)
    at.setXYZ(i, at.getX(i) * (1 - dent / wide), y, at.getZ(i) * (1 - dent / wide))
  }
  wall.computeVertexNormals()
  tub.add(new T.Mesh(wall, galvanised))
  for (const [radius, y, thick] of [[wide, high, .009], [wide * .93, high * .55, .004], [wide * .87, .012, .006]]) {
    const bead = place(tub, new T.Mesh(new T.TorusGeometry(radius, thick, 8, 40), galvanised), 0, y, 0)
    bead.rotation.x = Math.PI / 2
  }
  rod(tub, [0, .02, wide * .87], [0, high - .01, wide * 1.005], .0045, forged, 6)
  for (const s of [-1, 1]) {
    const lug = place(tub, new T.Mesh(new T.TorusGeometry(.04, .007, 6, 16, Math.PI), forged), s * (wide + .006), high - .05, 0, Math.PI / 2)
    lug.rotation.z = Math.PI
  }
  // Swarf: tight curls of strip off the shears, each a flattened spiral.
  for (let i = 0; i < 34; i++) {
    const turns = 1 + r() * 1.8, radius = .012 + r() * .024, pitch = .006 + r() * .012, start = r() * 6
    const coil = Array.from({ length: 24 }, (_, k) => {
      const t = k / 23, a = start + t * turns * Math.PI * 2
      return new T.Vector3(Math.cos(a) * radius * (1 - t * .3), (t - .5) * turns * pitch, Math.sin(a) * radius * (1 - t * .3))
    })
    const strip = new T.TubeGeometry(new T.CatmullRomCurve3(coil), 32, .0028, 3)
    const spread = Math.sqrt(r()) * (wide - .05), a = r() * Math.PI * 2
    const curl = place(tub, new T.Mesh(strip, i % 3 ? bright : galvanised), Math.cos(a) * spread, high - .02 + r() * .055 * (1 - spread / wide), Math.sin(a) * spread)
    curl.rotation.set(r() * 3, r() * 3, r() * 3)
  }
  // Triangles and slivers snipped from sheet corners.
  for (let i = 0; i < 26; i++) {
    const s = new T.Shape([new T.Vector2(0, 0), new T.Vector2(.04 + r() * .09, r() * .02), new T.Vector2(r() * .05, .02 + r() * .06)])
    const sliver = place(tub, new T.Mesh(new T.ExtrudeGeometry(s, { depth: .0016, bevelEnabled: false }), i % 4 ? galvanised : bright), (r() - .5) * wide * 1.2, high - .045 + r() * .05, (r() - .5) * wide)
    sliver.rotation.set(-Math.PI / 2 + (r() - .5), (r() - .5) * .8, r() * 6)
  }
  box(tub, [0, high - .08, 0], [wide * 1.25, .02, wide * 1.25], forged)
}

// Hand tools hung flat on nails against a wall facing +Z. (x, y) is the nail.
const tools: ((g: T.Group) => void)[] = [
  // Tin snips: two crossed levers, looped grips below, short jaws above.
  g => {
    const { forged, bright } = use()
    for (const s of [-1, 1]) {
      rod(g, [s * .012, -.1, 0], [-s * .006, -.2, 0], .008, forged, 8)
      place(g, new T.Mesh(new T.TorusGeometry(.028, .007, 8, 20), forged), s * .022, -.065, 0).scale.y = 1.5
      const jaw = place(g, new T.Mesh(new T.ConeGeometry(.012, .09, 4), bright), -s * .012, -.25, s * .004)
      jaw.rotation.z = Math.PI + s * .12
      jaw.scale.z = .35
    }
    rod(g, [0, -.19, -.008], [0, -.19, .012], .007, bright, 8)
  },
  // Round wooden mallet for dressing seams.
  g => {
    const { forged, handle } = use()
    rod(g, [0, -.02, 0], [0, -.27, 0], .014, handle, 10)
    rod(g, [-.07, -.3, 0], [.07, -.3, 0], .042, handle, 16)
    for (const x of [-.05, .05]) rod(g, [x - .006, -.3, 0], [x + .006, -.3, 0], .0435, forged, 16)
  },
  // Cross peen hammer.
  g => {
    const { forged, handle, bright } = use()
    rod(g, [0, -.02, 0], [0, -.3, 0], .012, handle, 8)
    box(g, [0, -.31, 0], [.11, .035, .032], forged)
    rod(g, [.055, -.31, 0], [.07, -.31, 0], .019, bright, 12)
    const peen = place(g, new T.Mesh(new T.ConeGeometry(.02, .045, 4), forged), -.077, -.31, 0)
    peen.rotation.z = Math.PI / 2
  },
  // Steel square.
  g => {
    const { bright } = use()
    box(g, [0, -.2, 0], [.028, .34, .004], bright)
    box(g, [.09, -.356, 0], [.21, .028, .004], bright)
  },
  // Flat file with a wooden grip.
  g => {
    const { forged, handle } = use()
    rod(g, [0, -.02, 0], [0, -.11, 0], .015, handle, 10)
    box(g, [0, -.23, 0], [.022, .25, .007], forged)
  },
  // A paper template on a wire loop: a developed cone.
  g => {
    const { galvanised } = use(), s = new T.Shape()
    s.absarc(0, 0, .2, -Math.PI * .72, -Math.PI * .28, false)
    s.absarc(0, 0, .08, -Math.PI * .28, -Math.PI * .72, true)
    place(g, new T.Mesh(new T.ShapeGeometry(s, 16), galvanised), 0, -.03, 0)
    rod(g, [0, -.02, 0], [0, -.11, 0], .0018, use().forged, 5)
  },
]

export function hungTool(g: T.Object3D, x: number, y: number, z: number, kind: number, tilt = 0) {
  const tool = place(g, new T.Group(), x, y, z)
  tool.rotation.z = tilt
  tools[kind % tools.length](tool)
  wire(tool, [[-.012, -.03, -.004], [0, .006, -.004], [.012, -.03, -.004]], .0018, '#5a4a34')
  rod(tool, [0, .004, -.03], [0, .004, .012], .0045, use().forged, 6)
}

// An S hook from a rail at `top` down to the goods at `bottom`.
export function sHook(g: T.Object3D, x: number, top: number, bottom: number, z: number) {
  wire(g, [[x, top - .02, z + .02], [x, top + .005, z], [x, top - .02, z - .016], [x, top - .045, z]], .0045, '#4a453a')
  wire(g, [[x, top - .045, z], [x, bottom + .03, z]], .0045, '#4a453a')
  wire(g, [[x, bottom + .03, z], [x, bottom + .004, z + .014], [x, bottom + .026, z + .022]], .0045, '#4a453a')
}

// A pail's wire bail, raised to the hook, with an ear riveted each side. (x, y) is the pail's rim.
export function bail(g: T.Object3D, x: number, y: number, z: number, radius: number) {
  const arc = Array.from({ length: 13 }, (_, i) => {
    const a = i / 12 * Math.PI
    return [x + Math.cos(a) * radius, y + Math.sin(a) * radius * .85, z] as [number, number, number]
  })
  wire(g, arc, .003, '#5c574a')
  for (const s of [-1, 1]) rod(g, [x + s * (radius - .006), y - .006, z], [x + s * (radius + .008), y - .006, z], .009, use().forged, 8)
}
