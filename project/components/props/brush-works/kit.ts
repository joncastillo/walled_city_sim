// Worn finishes and a part collector for the brush works' things. Sizes are metres. Each collector merges what is
// added into one mesh a finish, with the maps laid at true scale on whichever face they fall.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvasMap } from '../../../materials/canvas-map'
import { scan } from '../../../materials/scans'
import { random } from '../../../../engine/objects'

export type XYZ = [number, number, number]

// Blotches of handling, damp and dust, fine specks and scratches over a near white ground.
function dirt(seed: number, streaks = 0) {
  const map = canvasMap(256, 256, c => {
    const r = random(seed)
    c.fillStyle = '#f2eee6'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 130; i++) {
      const x = r() * 256, y = r() * 256, d = 4 + r() * r() * 52, g = c.createRadialGradient(x, y, 0, x, y, d)
      g.addColorStop(0, 'rgba(62,46,28,' + (.08 + r() * .24) + ')'); g.addColorStop(1, 'rgba(62,46,28,0)')
      c.fillStyle = g; c.fillRect(x - d, y - d, d * 2, d * 2)
    }
    for (let i = 0; i < 2200; i++) {
      c.fillStyle = r() < .65 ? 'rgba(30,22,12,.18)' : 'rgba(255,250,232,.35)'
      c.fillRect(r() * 256, r() * 256, 1 + r(), 1)
    }
    for (let i = 0; i < 60 + streaks; i++) {
      const x = r() * 256, y = r() * 256, down = i >= 60
      c.strokeStyle = r() < .5 ? 'rgba(40,28,14,.2)' : 'rgba(255,246,222,.3)'
      c.lineWidth = down ? 1 + r() * 2 : .7
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (down ? r() * 4 - 2 : r() * 46 - 23), y + (down ? 20 + r() * 80 : r() * 14 - 7)); c.stroke()
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}

type Spec = { color: string, roughness?: number, metalness?: number, scan?: 'wood_table_001' | 'rusty_metal_02' | 'weathered_brown_planks',
  tile?: number, side?: T.Side, streaks?: number }
const specs = {
  wood: { color: '#c9a883', scan: 'wood_table_001', tile: .9, roughness: .8 },
  darkwood: { color: '#a8805c', scan: 'wood_table_001', tile: .7, roughness: .7 },
  plank: { color: '#c2b4a2', scan: 'weathered_brown_planks', tile: 1.1, roughness: .85 },
  iron: { color: '#66625a', roughness: .5, metalness: .25, tile: .4, streaks: 30 },
  rust: { color: '#d8b196', scan: 'rusty_metal_02', tile: .5, roughness: .8, metalness: .05 },
  steel: { color: '#b4b5ae', roughness: .34, metalness: .45, tile: .35 },
  tin: { color: '#a9ab9f', roughness: .46, metalness: .3, tile: .45, side: T.DoubleSide, streaks: 40 },
  green: { color: '#56705f', roughness: .45, metalness: .1, tile: .4, streaks: 25 },
  cream: { color: '#d8d0b4', roughness: .4, tile: .5, streaks: 30 },
  white: { color: '#e4e1d4', roughness: .35, tile: .5 },
  brass: { color: '#b89a52', roughness: .36, metalness: .45, tile: .3 },
  black: { color: '#2a2825', roughness: .55, tile: .4 },
  leather: { color: '#5e4230', roughness: .7, tile: .3, side: T.DoubleSide },
  red: { color: '#a83a2c', roughness: .5, tile: .3 },
  bristle: { color: '#c9a96a', roughness: .85, tile: .2 },
  fibre: { color: '#7c5830', roughness: .95, tile: .2 },
  dust: { color: '#a98c60', roughness: 1, tile: .15 },
  paper: { color: '#d8d0b6', roughness: .9, tile: .3, side: T.DoubleSide },
  cord: { color: '#c4ac7a', roughness: .95, tile: .15 },
  worn: { color: '#e4d2b4', scan: 'weathered_brown_planks', tile: 1.1, roughness: .55 },
  paint: { color: '#62806f', roughness: .55, tile: .6, streaks: 35 },
  blue: { color: '#3f5f82', roughness: .35, tile: .4 },
  cloth: { color: '#8c5a50', roughness: .95, tile: .3 },
  sacking: { color: '#a8966e', roughness: 1, tile: .25 },
} satisfies Record<string, Spec>
export type Finish = keyof typeof specs

const made = new Map<string, T.Material>()
export function finish(name: Finish) {
  let m = made.get(name)
  if (m) return m
  const s: Spec = specs[name]
  const maps = s.scan ? scan(s.scan) : { map: dirt(name.length * 71 + name.charCodeAt(0), s.streaks) }
  m = new T.MeshStandardMaterial({ ...maps, color: s.color, roughness: s.roughness ?? .8, metalness: s.metalness ?? 0, side: s.side ?? T.FrontSide })
  m.name = 'brushworks-' + name
  made.set(name, m)
  return m
}

let pane: T.Material | undefined, dim: T.Material | undefined
const glassFinish = () => pane ??= new T.MeshStandardMaterial({ color: '#b9cbc4', map: dirt(911, 30), transparent: true, opacity: .2,
  roughness: .08, metalness: .1, depthWrite: false })
const shadeFinish = () => dim ??= new T.MeshBasicMaterial({ color: '#0b0806', transparent: true, depthWrite: false,
  polygonOffset: true, polygonOffsetFactor: -2, map: canvasMap(64, 64, c => {
    const g = c.createRadialGradient(32, 32, 4, 32, 32, 32)
    g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(.6, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)')
    c.fillStyle = g; c.fillRect(0, 0, 64, 64)
  }) })

// Lays the finish at true scale: each vertex takes the two axes its normal faces least, the longer run along u.
function trueScale(shape: T.BufferGeometry, tile: number, shift: number) {
  shape.computeBoundingBox()
  const size = shape.boundingBox!.getSize(new T.Vector3()).toArray()
  const at = shape.attributes.position, up = shape.attributes.normal
  const uv = new Float32Array(at.count * 2)
  for (let i = 0; i < at.count; i++) {
    const n = [Math.abs(up.getX(i)), Math.abs(up.getY(i)), Math.abs(up.getZ(i))]
    const [u, v] = [0, 1, 2].filter(a => a !== n.indexOf(Math.max(...n))).sort((a, b) => size[b] - size[a])
    uv[i * 2] = at.getComponent(i, u) / tile + shift
    uv[i * 2 + 1] = at.getComponent(i, v) / tile + shift * 2.7
  }
  shape.setAttribute('uv', new T.BufferAttribute(uv, 2))
}

export function parts(seed = 1) {
  const sorted = new Map<Finish, T.BufferGeometry[]>()
  const rng = random(seed)
  function add(name: Finish, shape: T.BufferGeometry, keepUv = false) {
    const flat = shape.index ? shape.toNonIndexed() : shape
    if (!keepUv) trueScale(flat, (specs[name] as Spec).tile ?? .5, rng())
    if (!sorted.has(name)) sorted.set(name, [])
    sorted.get(name)!.push(flat)
  }
  const place = (shape: T.BufferGeometry, at: XYZ, turn: XYZ = [0, 0, 0]) =>
    shape.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...at), new T.Quaternion().setFromEuler(new T.Euler(...turn)), new T.Vector3(1, 1, 1)))
  // A box with its edges eased, centred on 'at'.
  function box(name: Finish, size: XYZ, at: XYZ, turn?: XYZ, ease = .004) {
    const r = Math.min(ease, Math.min(...size) * .4)
    add(name, place(r > .0008 ? new RoundedBoxGeometry(...size, 1, r) : new T.BoxGeometry(...size), at, turn))
  }
  // A round bar from a to b, thinner or thicker at the far end if 'end' is given.
  function rod(name: Finish, a: XYZ, b: XYZ, radius: number, sides = 10, end = radius) {
    const from = new T.Vector3(...a), to = new T.Vector3(...b), along = to.clone().sub(from)
    const shape = new T.CylinderGeometry(end, radius, along.length(), sides)
    shape.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), along.normalize()))
    add(name, shape.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2))
  }
  function tube(name: Finish, points: XYZ[], radius: number, sides = 6, closed = false) {
    const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), closed, 'catmullrom', .35)
    add(name, new T.TubeGeometry(path, points.length * 8, radius, sides, closed))
  }
  // A shape turned about the upright, from [radius, height] pairs.
  function lathe(name: Finish, profile: [number, number][], at: XYZ, sides = 24, turn?: XYZ) {
    add(name, place(new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), sides), at, turn))
  }
  function ball(name: Finish, radius: number, at: XYZ, squash: XYZ = [1, 1, 1]) {
    add(name, new T.SphereGeometry(radius, 12, 8).scale(...squash).translate(...at))
  }
  // Old window glass with its film of grease, and the soft shade a thing casts on what is behind or under it.
  const panes: T.BufferGeometry[] = [], shades: T.BufferGeometry[] = []
  function glass(size: XYZ, at: XYZ, turn?: XYZ) { panes.push(place(new T.BoxGeometry(...size).toNonIndexed(), at, turn)) }
  function shade(wide: number, high: number, at: XYZ, flat = false) {
    const shape = new T.PlaneGeometry(wide, high).toNonIndexed()
    if (flat) shape.rotateX(-Math.PI / 2)
    shades.push(shape.translate(...at))
  }
  function build(name: string) {
    const group = new T.Group()
    group.name = name
    for (const [key, shapes] of sorted) {
      const mesh = new T.Mesh(mergeGeometries(shapes), finish(key))
      mesh.castShadow = mesh.receiveShadow = true
      group.add(mesh)
    }
    if (panes.length) group.add(new T.Mesh(mergeGeometries(panes), glassFinish()))
    if (shades.length) {
      const mesh = new T.Mesh(mergeGeometries(shades), shadeFinish())
      mesh.userData.excludeFromBake = true
      group.add(mesh)
    }
    return group
  }
  return { add, box, rod, tube, lathe, ball, place, glass, shade, build, rng }
}
export type Parts = ReturnType<typeof parts>
