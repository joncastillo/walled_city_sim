// What hangs on and runs over the clinic's south wall, the one with the window on the south lane: a half curtain,
// a surface-wired socket feeding the desk end, a clip of blank slips and the leak marks under the sill. No record
// or photo of this wall is known, so all of it is provisional, inferred from ordinary tenement fit-out.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { asCloth } from '../../../../materials/grain'
import { fbm, hash, smooth } from '../../../../materials/lattice-noise'
import { tag } from '../../../../../engine/tag'

export type SouthWall = {
  // The plaster's face (the room lies to the north of it), the floor and ceiling, and the wall's east end.
  face: number, floor: number, ceiling: number, east: number,
  window: { from: number, to: number, sill: number, head: number },
}

type V3 = [number, number, number]

// Nothing here is in the floor's light bake, which is matched by mesh count.
function put(g: T.Group, geometry: T.BufferGeometry, finish: T.Material, at: V3 = [0, 0, 0], shadow = true) {
  const mesh = new T.Mesh(geometry, finish)
  mesh.position.set(...at)
  mesh.userData.excludeFromBake = true
  mesh.receiveShadow = true
  mesh.castShadow = shadow
  g.add(mesh)
  return mesh
}

const skin = (color: string, roughness: number, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness })

function cord(g: T.Group, points: V3[], radius: number, finish: T.Material) {
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
  put(g, new T.TubeGeometry(curve, points.length * 10, radius, 6), finish)
}

// A thin cotton panel gathered on the wire: deeper folds toward the hem, yellowed, grubby where it is drawn by hand.
function panel(g: T.Group, cloth: T.Material, from: number, to: number, top: number, hem: number, z: number, folds: number, seed: number, drawn: 1 | -1) {
  const cols = folds * 10, rows = 24
  const sheet = new T.PlaneGeometry(1, 1, cols, rows), at = sheet.attributes.position
  const colours = new Float32Array(at.count * 3)
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) + .5, down = .5 - at.getY(i)
    const wave = u * folds * Math.PI * 2 + seed + 1.3 * Math.sin(u * 7 + seed)
    const deep = .0025 + .0075 * smooth(0, .5, down)
    // The wire sags, and the hem hangs a little unevenly.
    const y = top - .012 * Math.sin(Math.PI * u) - down * (top - hem) + down * (.008 * Math.sin(u * 9 + seed) + .004 * Math.sin(wave))
    at.setXYZ(i, from + u * (to - from), y, z + Math.sin(wave) * deep)
    const age = fbm(u, down, 5, 4, 471 + seed, 4)
    const foot = smooth(.82, 1, down + (age - .5) * .2)
    const hand = (1 - smooth(0, .22, Math.hypot(drawn > 0 ? 1 - u : u, (down - .55) * .7))) * .7
    // Sun has bleached the ridges less than the dust has settled in the troughs.
    const shade = 1 - .12 * Math.max(0, Math.sin(wave))
    const dirt = Math.min(1, foot * .7 + hand + smooth(.55, .75, age) * .4)
    colours.set([shade * (1 - .25 * dirt), shade * (1 - .34 * dirt), shade * (1 - .48 * dirt)], i * 3)
  }
  sheet.setAttribute('color', new T.BufferAttribute(colours, 3))
  sheet.computeVertexNormals()
  put(g, sheet, cloth)
}

function curtain(g: T.Group, { face, floor, window: win }: SouthWall) {
  const cloth = asCloth(new T.MeshStandardMaterial({ color: '#cfccb8', roughness: .95, side: T.DoubleSide, vertexColors: true }))
  const steel = skin('#8b867a', .45, .7), brass = skin('#8d7538', .45, .7)
  // Clear of the casings and latches; the hem stops short of the things standing on the sill.
  const z = face - .05, wire = floor + 1.6, hem = floor + 1.055
  const from = win.from + .018, to = win.to - .018, mid = (from + to) / 2
  cord(g, [[from, wire, z], [(from + mid) / 2, wire - .009, z], [mid, wire - .012, z], [(mid + to) / 2, wire - .009, z], [to, wire, z]], .0018, steel)
  for (const x of [from, to]) {
    put(g, new T.TorusGeometry(.007, .0017, 6, 12), brass, [x, wire, z])
    const shank = put(g, new T.CylinderGeometry(.0022, .0022, .024, 6), brass, [x, wire, z + .013])
    shank.rotation.x = Math.PI / 2
  }
  // The pane by the desk has been pushed back to let in light.
  panel(g, cloth, from + .025, mid - .006, wire + .012, hem, z, 6, 1, 1)
  panel(g, cloth, mid + .11, to - .022, wire + .012, hem + .006, z, 7, 4, -1)
}

// A 13 A square-pin socket on a surface box, its trunking up to the ceiling and a flex dropping behind the desk.
function socket(g: T.Group, { face, floor, ceiling, east }: SouthWall) {
  const ivory = skin('#c9c0a2', .42), aged = skin('#b5aa88', .6), dark = skin('#1d1a16', .6), steel = skin('#77736a', .4, .7)
  const flex = skin('#2a2724', .55)
  const x = east - .27, y = floor + 1.06, deep = .034, front = face - deep
  const plate = (w: number, h: number, d: number, finish: T.Material, at: V3, round = .003) =>
    put(g, new RoundedBoxGeometry(w, h, d, 2, Math.min(round, d / 2.2)), finish, at)
  plate(.086, .086, .026, aged, [x, y, face - .013])
  plate(.09, .09, .009, ivory, [x, y, front + .0045], .004)
  for (const sx of [-1, 1]) {
    const screw = put(g, new T.CylinderGeometry(.0035, .0035, .0016, 10), steel, [x + sx * .033, y, front - .0006])
    screw.rotation.x = Math.PI / 2
  }
  // The rocker, switched on.
  plate(.014, .022, .007, ivory, [x - .022, y + .026, front - .002]).rotation.x = .16
  plate(.004, .004, .001, skin('#8f2a1e', .5), [x - .022, y + .034, front - .0062], .0004)
  // The plug, and its flex sagging to the floor in the gap behind the desk.
  plate(.052, .05, .026, skin('#d2ccb6', .4), [x + .004, y - .012, front - .013], .009)
  cord(g, [[x + .004, y - .036, front - .014], [x + .006, y - .09, front - .006], [x - .012, y - .3, face - .012],
    [x + .02, y - .7, face - .008], [x - .03, floor + .02, face - .014], [x - .2, floor + .007, face - .02]], .0038, flex)
  // Snap-on trunking in two lengths, its joint and the grime line along one edge.
  const low = y + .045, joint = floor + 1.93
  for (const [a, b, off] of [[low, joint - .001, 0], [joint + .001, ceiling - .004, .0012]]) {
    plate(.019, b - a, .012, ivory, [x + off, (a + b) / 2, face - .006], .002)
    put(g, new T.BoxGeometry(.0012, b - a - .002, .001), aged, [x + off - .006, (a + b) / 2, face - .0123], false)
    for (let h = a + .12; h < b - .05; h += .41) put(g, new T.SphereGeometry(.0026, 8, 6), steel, [x + off + .002, h, face - .012])
  }
  plate(.026, .022, .014, aged, [x, low + .008, face - .007])
  put(g, new T.BoxGeometry(.004, .012, .003), dark, [x - .001, joint, face - .0115], false)
}

// Blank slips held by a sprung clip on a nail, curling away at the foot. Ruled lines only: no wording is recorded.
function slips(g: T.Group, { face, floor, east }: SouthWall) {
  const size = 64, data = new Uint8Array(size * size * 4)
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const age = fbm(i / size, j / size, 4, 5, 487, 4), ruled = j % 7 === 3 && j < 50 && i > 6 && i < 58
    const tone = 1 - smooth(.45, .75, age) * .22
    data.set((ruled ? [150, 138, 122] : [218, 208, 178]).map(c => c * tone).concat(255), (j * size + i) * 4)
  }
  const map = new T.DataTexture(data, size, size)
  map.colorSpace = T.SRGBColorSpace
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = map.needsUpdate = true
  const paper = new T.MeshStandardMaterial({ map, roughness: .93, side: T.DoubleSide })
  const steel = skin('#4c4a44', .35, .8)
  const x = east - .56, top = floor + 1.43, wide = .098, long = .146
  for (let n = 0; n < 7; n++) {
    const leaf = new T.PlaneGeometry(wide, long - hash(n, 1, 491) * .014, 4, 10), at = leaf.attributes.position
    for (let i = 0; i < at.count; i++) {
      const down = .5 - at.getY(i) / long
      at.setZ(i, -(down ** 3) * (.004 + n * .0022) - n * .0005 - .003)
    }
    leaf.computeVertexNormals()
    const sheet = put(g, leaf, paper, [x + (hash(n, 2, 493) - .5) * .007, top - long / 2, face])
    sheet.rotation.z = (hash(n, 3, 495) - .5) * .06
  }
  put(g, new T.BoxGeometry(.062, .024, .008), steel, [x, top - .006, face - .01])
  put(g, new T.TorusGeometry(.015, .0018, 6, 16), steel, [x, top + .019, face - .009])
  const nail = put(g, new T.CylinderGeometry(.0022, .0022, .018, 6), steel, [x, top + .031, face - .009])
  nail.rotation.x = Math.PI / 2
}

// Water stains multiply the plaster under them, so they keep its light, baked or live.
function stain(g: T.Group, x0: number, x1: number, y0: number, y1: number, z: number,
  strength: (u: number, v: number) => number) {
  const w = 256, h = 256, data = new Uint8Array(w * h * 4)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = i / (w - 1), v = j / (h - 1)
    // Faded out at the edges so the patch has no outline.
    const s = strength(u, v) * smooth(0, .06, u) * smooth(0, .06, 1 - u)
    data.set([255 - s * 80, 255 - s * 118, 255 - s * 165, 255], (j * w + i) * 4)
  }
  const map = new T.DataTexture(data, w, h)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = map.needsUpdate = true
  const finish = new T.MeshBasicMaterial({ map, blending: T.MultiplyBlending, premultipliedAlpha: true, transparent: true,
    depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1 })
  const patch = put(g, new T.PlaneGeometry(x1 - x0, y1 - y0), finish, [(x0 + x1) / 2, (y0 + y1) / 2, z], false)
  patch.rotation.y = Math.PI
  patch.receiveShadow = false
}

function leaks(g: T.Group, { face, floor, ceiling, east, window: win }: SouthWall) {
  const z = face - .0008, wide = win.to - win.from
  // Rain gets in at the corners of the sill and runs down, leaving a tide line where it dries. v rises up the wall;
  // the plane is turned round, so u runs from the window's east end to its west.
  stain(g, win.from, win.to + .05, floor + .012, floor + win.sill - .046, z, (u, v) => {
    const along = u * (wide + .05)
    const bend = (fbm(u, v, 5, 9, 501, 4) - .5) * .09
    let s = 0
    for (const [at, width, reach] of [[.1, .045, .95], [.19, .016, .6], [wide - .06, .06, .8]]) {
      const off = Math.abs(along - at + bend) / (width * (1.25 - .5 * v))
      s = Math.max(s, (1 - smooth(.35, 1, off)) * smooth(1 - reach - .12, 1 - reach + .2, v) * (.45 + .4 * fbm(u, v, 30, 6, 503, 3)))
    }
    const tide = v + (fbm(u, v, 8, 6, 505, 4) - .5) * .3
    const soaked = 1 - smooth(.17, .19, tide), rim = smooth(.15, .175, tide) * (1 - smooth(.185, .2, tide))
    return Math.min(1, Math.max(s, soaked * .28 + rim * .4))
  })
  // A leak from the floor above has spread from the corner under the ceiling.
  stain(g, east - .6, east - .004, floor + 1.95, ceiling - .004, z, (u, v) => {
    // u is nought at the east corner.
    const reach = Math.hypot(u * 1.15, (1 - v) * 1.3) + (fbm(u, v, 7, 7, 507, 5) - .5) * .7
    const inside = 1 - smooth(.66, .7, reach), rim = smooth(.6, .67, reach) * (1 - smooth(.69, .73, reach))
    return inside * (.22 + .2 * fbm(u, v, 14, 14, 509, 3)) + rim * .35
  })
}

export function clinicSouthWall(parent: T.Object3D, wall: SouthWall) {
  const g = new T.Group()
  curtain(g, wall)
  for (const mesh of g.children) tag(mesh, 'room-window')
  socket(g, wall)
  slips(g, wall)
  leaks(g, wall)
  // Added one by one: each keeps its own place in the building.
  parent.add(...g.children)
}
