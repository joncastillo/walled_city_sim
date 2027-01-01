import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { random, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

type Lead = [number, number, number][]

// Metres of steel covered by one repeat of the paint picture.
const tile = .3

// Old paint on sheet steel: faded and blotched, chipped through to brown primer and rust, with rust run down it.
let paintMap: T.Texture | undefined
const wornPaint = () => paintMap ??= canvasMap(256, 256, c => {
  const r = random(57)
  c.fillStyle = '#66705f'; c.fillRect(0, 0, 256, 256)
  // Everything is drawn again across each edge, so the repeat has no join.
  const wrapped = (draw: () => void) => {
    for (const x of [-256, 0, 256]) for (const y of [-256, 0, 256]) { c.save(); c.translate(x, y); draw(); c.restore() }
  }
  const blot = (x: number, y: number, w: number, h: number, tone: string) =>
    wrapped(() => { c.fillStyle = tone; c.beginPath(); c.ellipse(x, y, w, h, 0, 0, 7); c.fill() })
  for (let i = 0; i < 70; i++) blot(r() * 256, r() * 256, 6 + r() * 26, 8 + r() * 30, i % 2 ? 'rgba(150,152,128,.16)' : 'rgba(34,34,26,.16)')
  for (let i = 0; i < 46; i++) {
    const x = r() * 256, y = r() * 256, w = 1.5 + r() * r() * 9, h = 1.5 + r() * r() * 7
    const long = 14 + r() * 70
    wrapped(() => {
      const run = c.createLinearGradient(0, y, 0, y + long)
      run.addColorStop(0, 'rgba(132,66,26,.55)'); run.addColorStop(1, 'rgba(132,66,26,0)')
      c.fillStyle = run; c.fillRect(x - w * .35, y, w * .7, long)
    })
    blot(x, y, w + 1.2, h + 1.2, 'rgba(176,170,140,.7)')
    blot(x, y, w, h, '#5a2e1c')
    blot(x + w * .2, y + h * .2, w * .5, h * .45, '#8a4a22')
  }
  for (let i = 0; i < 2600; i++) { c.fillStyle = i % 3 ? 'rgba(24,20,14,.3)' : 'rgba(196,190,160,.22)'; c.fillRect(r() * 255, r() * 255, 1, 1) }
})

// Maps a box by its size in metres, upright on every side face, so rust always runs downward.
function trueScale(geometry: T.BufferGeometry, x: number, y: number, z: number) {
  const at = geometry.attributes.position, n = geometry.attributes.normal, uv = geometry.attributes.uv
  for (let i = 0; i < at.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i))
    const u = ax > ay && ax > az ? at.getZ(i) + z : at.getX(i) + x
    const v = ay > ax && ay > az ? at.getZ(i) + z : at.getY(i) + y
    uv.setXY(i, u / tile, v / tile)
  }
}

type Add = (geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => T.Mesh

// The folded cheeks and back upstand that carry the hood off the top of the frame, riveted over.
function closedHood(add: Add, steel: T.Material, side: number, y: number, depth: number) {
  // The hood's underside at a distance z out from the back, a hair inside its thickness.
  const half = (depth + .045) / 2, slope = .22
  const under = (z: number) => y + .028 - (z - half) * Math.tan(slope) - .006 / Math.cos(slope) + .0006
  const foot = y + rimRise, front = depth + .006
  const profile = new T.Shape([[.002, foot], [front, foot], [front, under(front)], [.002, under(.002)]]
    .map(([z, up]) => new T.Vector2(z, up)))
  for (const s of [-1, 1]) {
    const cheek = new T.ExtrudeGeometry(profile, { depth: .0025, bevelEnabled: false }).rotateY(-Math.PI / 2)
    trueScale(cheek, 0, 0, 0)
    add(cheek, steel, s * side + .00125, 0, 0)
  }
  const upstand = new T.BoxGeometry(side * 2 - .0029, under(.0035) - foot, .0025)
  trueScale(upstand, 0, 0, 0)
  add(upstand, steel, 0, (under(.0035) + foot) / 2, .0033)
}

// How far above the middle of the top rail its upper face lies, less the hair that beds a part into it.
const rimRise = .0105

// Model one side of the screwdriver slot in units of the head radius. The dark seat
// shows through between the two halves. Both sizes of screw share these meshes.
function panHeads(add: Add) {
  const seat = new T.CylinderGeometry(1, 1.04, .23, 24).rotateX(Math.PI / 2)
  const oxide = new T.MeshStandardMaterial({ color: '#492b1c', roughness: .82, metalness: .2 })
  const cap = new T.Shape()
  cap.absarc(0, 0, .91, .19, Math.PI - .19, false)
  cap.closePath()
  const half = new T.ExtrudeGeometry(cap, {
    depth: .12, bevelThickness: .065, bevelSize: .07, bevelSegments: 2, curveSegments: 6,
  })
  const steel = new T.MeshStandardMaterial({ color: '#97826a', roughness: .46, metalness: .52 })
  return (x: number, y: number, front: number, radius: number, turn: number) => {
    const base = front + .00012
    add(seat, oxide, x, y, base + .115 * radius).scale.setScalar(radius)
    for (const angle of [turn, turn + Math.PI]) {
      const side = add(half, steel, x, y, base + .305 * radius)
      side.scale.setScalar(radius)
      side.rotation.z = angle
    }
  }
}

// Rust washed down the flat centre of the rolled rail, which is only 6.6 mm wide.
function rustTrail() {
  const map = canvasMap(48, 256, c => {
    const r = random(59)
    for (let i = 0; i < 64; i++) {
      const x = 24 + (r() - .5) * 36, length = 50 + r() ** 3 * 205
      const run = c.createLinearGradient(0, 0, 0, length)
      run.addColorStop(0, 'rgba(74,31,11,.62)')
      run.addColorStop(.5, 'rgba(148,64,19,.32)')
      run.addColorStop(1, 'rgba(135,59,19,0)')
      c.fillStyle = run
      c.fillRect(x, 0, 1 + r() * 4, length)
    }
  })
  map.wrapT = T.ClampToEdgeWrapping
  return new T.MeshStandardMaterial({ map, roughness: .85, transparent: true, depthWrite: false })
}

function frameJoints(add: Add, screw: ReturnType<typeof panHeads>, x: number, y: number, height: number, front: number) {
  const dark = new T.MeshStandardMaterial({ color: '#1d150f', roughness: .85, metalness: .2 })
  const stain = rustTrail()
  const r = random(58)
  for (const sx of [-1, 1]) for (const sy of [-1, 1])
    add(new T.BoxGeometry(.024, .0011, .0006), dark, sx * x, sy * y, front + .0001).rotation.z = sx * sy * Math.PI / 4
  for (const s of [-1, 1]) for (const at of [-.42, -.14, .14, .42]) {
    const px = s * x, py = at * height + (r() - .5) * .012
    const length = .022 + .026 * Math.abs(at + s * .35)
    const trail = add(new T.PlaneGeometry(.0064, length), stain, px, py - length / 2, front + .00006)
    trail.scale.x = s
    screw(px, py, front, .0054, r() * Math.PI)
  }
}

// The sheet-steel case round a lit wall sign: a rolled frame proud of the face, a sloped rain hood,
// screws and a power lead. The sign face is the caller's. Origin at the back middle, facing +Z.
// `worn` paints the steel with old chipped paint, holds the face in with a screwed bead, closes the hood
// and shows the frame's joints and slotted screws. `lead` replaces
// the usual run of the power lead where the wall behind asks for another.
export function lightboxCase(o: T.Object3D, width: number, height: number, depth: number,
  { worn = false, lead }: { worn?: boolean, lead?: Lead } = {}) {
  // A little of its own light on the paint: these cases hang in shade.
  const steel = worn
    ? new T.MeshStandardMaterial({ map: wornPaint(), bumpMap: wornPaint(), bumpScale: .6, roughness: .52, metalness: .15,
      emissive: '#ffffff', emissiveMap: wornPaint(), emissiveIntensity: .05 })
    : new T.MeshStandardMaterial({ color: '#57514a', roughness: .5, metalness: .55 })
  const rust = new T.MeshStandardMaterial({ color: '#6b3f24', roughness: .75, metalness: .3 })
  const add = (geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const m = new T.Mesh(geometry, material)
    m.position.set(x, y, z); o.add(m)
    return m
  }
  const bar = (w: number, h: number, d: number, x: number, y: number, z: number, material: T.Material = steel) => {
    const geometry = new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * .35)
    if (worn) trueScale(geometry, x, y, z)
    return add(geometry, material, x, y, z)
  }
  const rim = .022, x = width / 2 + rim / 2 - .006, y = height / 2 + rim / 2 - .006
  for (const s of [-1, 1]) {
    bar(rim, height + rim * 2 - .012, depth + .012, s * x, 0, (depth + .012) / 2)
    bar(width + rim * 2 - .012, rim, depth + .012, 0, s * y, (depth + .012) / 2)
    if (!worn) for (const at of [-.42, 0, .42])
      add(new T.SphereGeometry(.0055, 10, 8), rust, s * x, at * height, depth + .012).scale.z = .6
  }
  bar(width + .09, .012, depth + .045, 0, y + .028, (depth + .045) / 2).rotation.x = .22
  if (worn) {
    const screw = panHeads(add), turn = random(60)
    // The bead that traps the face. Its bare edge catches the light coming through.
    const bead = new T.MeshStandardMaterial({ color: '#8d8268', roughness: .4, metalness: .35, emissive: '#ffc27a', emissiveIntensity: .12 })
    const inX = width / 2 - .009, inY = height / 2 - .009, z = depth + .002
    for (const s of [-1, 1]) {
      bar(.007, height - .012, .005, s * inX, 0, z, bead)
      bar(width - .026, .007, .005, 0, s * inY, z, bead)
      for (const at of [-.47, -.16, .16, .47]) screw(s * inX, at * height, z + .0025, .0027, turn() * Math.PI)
    }
    // The hood's turned-down front lip, which throws the rain clear of the face.
    const hood = depth + .045
    bar(width + .09, .016, .004, 0, y + .028 - Math.sin(.22) * hood / 2 - .006, hood / 2 * (1 + Math.cos(.22)) - .002)
    closedHood(add, steel, width / 2 + .012, y, depth)
    frameJoints(add, screw, x, y, height, depth + .012)
  }
  wire(o, lead ?? [[width * .3, y + .02, .012], [width * .36, y + .09, .016], [width * .62, y + .11, .01], [width * .66, y + .2, .006]], .006, '#191714')
}
