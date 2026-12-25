import * as T from 'three'
import { random, wire } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { asWater } from '../../../materials/water'

let made: ReturnType<typeof finishes> | undefined

// Moulded red plastic. u runs round the pail and v up its height, 0 to 0.31 m.
function skin(inside: boolean) {
  const map = canvasMap(512, 256, c => {
    const r = random(inside ? 58 : 57), at = (y: number) => 256 * (1 - y / .31)
    c.fillStyle = inside ? '#b0432f' : '#b8402c'
    c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 1600; i++) {
      c.fillStyle = i % 2 ? 'rgba(255,226,206,.09)' : 'rgba(40,8,4,.12)'
      c.fillRect(r() * 512, r() * 256, 1.5, 1.5)
    }
    // Scratches from being dragged and stacked.
    for (let i = 0; i < 130; i++) {
      const x = r() * 512, y = r() * 256
      c.strokeStyle = i % 4 ? 'rgba(244,196,176,.3)' : 'rgba(60,16,10,.35)'
      c.lineWidth = .5 + r()
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + (r() - .5) * 46, y + (r() - .5) * 12)
      c.stroke()
    }
    if (inside) {
      // Lime left where the water has stood at different heights.
      for (const [y, strength] of [[.222, .5], [.19, .24], [.15, .16]]) for (let x = 0; x < 512; x += 3) {
        c.fillStyle = `rgba(226,218,196,${strength * (.4 + r() * .8)})`
        c.fillRect(x, at(y) + Math.sin(x * .05) * 1.5 + r() * 2, 4, 1.5 + r() * 2.5)
      }
    } else {
      const foot = c.createLinearGradient(0, at(.09), 0, at(0))
      foot.addColorStop(0, 'rgba(52,34,20,0)')
      foot.addColorStop(1, 'rgba(44,30,18,.8)')
      c.fillStyle = foot
      c.fillRect(0, at(.09), 512, 256 - at(.09))
      for (let i = 0; i < 240; i++) {
        c.fillStyle = 'rgba(56,44,28,.45)'
        c.beginPath()
        c.arc(r() * 512, at(r() ** 3 * .11), .5 + r() * 2.2, 0, 7)
        c.fill()
      }
    }
  })
  // Named for the ageing laid on a pail long in use; 'fresh' keeps a room's general soiling off it.
  return new T.MeshStandardMaterial({ map, roughness: .34, side: T.DoubleSide, name: 'pail-plastic', userData: { fresh: true } })
}

function wetFloor() {
  const map = canvasMap(256, 256, c => {
    c.clearRect(0, 0, 256, 256)
    const r = random(91)
    for (let i = 0; i < 80; i++) {
      // Drips and slops crowd the foot and thin out away from it.
      const a = r() * 6.3, d = 68 + r() ** 2 * 46, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d
      const radius = i < 56 ? 10 + r() * 14 : 2 + r() * 4, pool = c.createRadialGradient(x, y, 0, x, y, radius)
      pool.addColorStop(0, 'rgba(28,32,28,.3)')
      pool.addColorStop(1, 'rgba(28,32,28,0)')
      c.fillStyle = pool
      c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    }
    const shade = c.createRadialGradient(128, 128, 68, 128, 128, 104)
    shade.addColorStop(0, 'rgba(0,0,0,.66)')
    shade.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = shade
    c.fillRect(0, 0, 256, 256)
  })
  return new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .08,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
}

// The clear water the modelled pails carry, so it mirrors the lamp and the rim from any side. The one disc is
// copied into every pail.
function stillWater() {
  const disc = new T.Mesh(new T.CircleGeometry(.1452, 40).rotateX(-Math.PI / 2))
  asWater(disc, { depth: .2, freeboard: .08, wall: '#a8382a', rim: '#c4503c' })
  return disc
}

const finishes = () => ({
  outer: skin(false), inner: skin(true), wet: wetFloor(),
  trim: new T.MeshStandardMaterial({ color: '#a8382a', roughness: .32, name: 'pail-plastic', userData: { fresh: true } }),
  scoop: new T.MeshStandardMaterial({ color: '#3c6c9c', roughness: .3, side: T.DoubleSide, userData: { fresh: true } }),
  steel: new T.MeshStandardMaterial({ color: '#8d8c82', roughness: .4, metalness: .75 }),
  grip: new T.MeshStandardMaterial({ color: '#d8d0ba', roughness: .5 }),
  water: stillWater(),
})

function turned(g: T.Object3D, profile: [number, number][], material: T.Material, x: number, y: number, z: number, sides = 40) {
  const geo = new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), sides)
  const p = geo.attributes.position, uv = geo.attributes.uv
  for (let i = 0; i < p.count; i++) uv.setY(i, p.getY(i) / .31)
  const m = new T.Mesh(geo, material)
  m.position.set(x, y, z)
  g.add(m)
  return m
}
function ring(g: T.Object3D, radius: number, tube: number, material: T.Material, x: number, y: number, z: number) {
  const m = new T.Mesh(new T.TorusGeometry(radius, tube, 8, 44), material)
  m.rotation.x = Math.PI / 2
  m.position.set(x, y, z)
  g.add(m)
  return m
}

// A plastic bucket of stored water with a long handled scoop resting in it. [x, y, z] is its foot.
// immersion sinks the scoop further, in metres.
export function bucketAndScoop(g: T.Object3D, x: number, y: number, z: number, immersion = 0) {
  made ??= finishes()
  const { outer, inner, trim, scoop, steel, grip, water } = made
  // Two moulded hoops stand proud of the wall, at the heights the pail's ageing catches them.
  turned(g, [[0, .008], [.112, .008], [.118, 0], [.126, .004], [.128, .02], [.133, .05], [.136, .054], [.135, .06],
    [.1374, .083], [.141, .086], [.1415, .091], [.1387, .095], [.1495, .197], [.153, .2], [.1535, .205], [.1508, .209],
    [.156, .258], [.162, .263], [.161, .27], [.158, .274], [.162, .3]], outer, x, y, z)
  turned(g, [[0, .016], [.11, .016], [.12, .026], [.155, .298]], inner, x, y, z)
  ring(g, .1605, .0075, trim, x, y + .302, z)
  const surface = water.clone()
  surface.position.set(x, y + .222, z)
  g.add(surface)
  // The wire bail has fallen behind, its grip resting against the wall of the pail, on a moulded lug each side.
  for (const side of [-1, 1]) {
    const lug = new T.Mesh(new T.CylinderGeometry(.017, .019, .014, 16), trim)
    lug.rotation.z = Math.PI / 2
    lug.position.set(x + side * .164, y + .272, z)
    g.add(lug)
  }
  const bail: [number, number, number][] = [[x - .172, y + .272, z], [x - .156, y + .219, z - .066], [x - .099, y + .17, z - .128],
    [x, y + .147, z - .156], [x + .099, y + .17, z - .128], [x + .156, y + .219, z - .066], [x + .172, y + .272, z]]
  wire(g, bail, .0036, steel)
  wire(g, [[x - .045, y + .1515, z - .1506], [x, y + .147, z - .156], [x + .045, y + .1515, z - .1506]], .0105, grip)
  // The scoop floats a little tilted, its handle propped on the rim.
  const low = y + .19 - immersion, cx = x + .048, cz = z - .025
  turned(g, [[0, 0], [.047, 0], [.055, .008], [.064, .072], [.068, .075], [.064, .078], [.06, .072], [.052, .012], [0, .009]], scoop, cx, low, cz, 28)
  const from = new T.Vector3(cx - .055, low + .07, cz + .028), rim = new T.Vector3(x - .146, y + .316, z + .075)
  const beyond = rim.clone().add(rim.clone().sub(from).multiplyScalar(.4))
  const along = beyond.clone().sub(from)
  const bar = new T.Mesh(new T.CylinderGeometry(.0105, .013, along.length(), 10), scoop)
  bar.position.copy(from).addScaledVector(along, .5)
  bar.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), along.clone().normalize())
  bar.scale.z = .6
  g.add(bar)
  const eye = new T.Mesh(new T.TorusGeometry(.014, .0055, 8, 20), scoop)
  eye.position.copy(beyond).addScaledVector(along.normalize(), .013)
  eye.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), along)
  g.add(eye)
  pailFoot(g, x, y, z)
}

// The shade under a pail's foot and the slops round it. [x, y, z] is the foot, as above. Also laid under a pail
// that is not built here.
export function pailFoot(g: T.Object3D, x: number, y: number, z: number) {
  made ??= finishes()
  const floor = new T.Mesh(new T.PlaneGeometry(.46, .46), made.wet)
  floor.rotation.x = -Math.PI / 2
  floor.position.set(x, y + .003, z)
  // Flat on the floor and see-through: it takes no patch of the light map.
  floor.userData.excludeFromBake = true
  g.add(floor)
}
