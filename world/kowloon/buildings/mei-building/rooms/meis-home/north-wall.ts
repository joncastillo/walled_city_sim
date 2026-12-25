// The stub of north wall left beside Mei's door, and its end at the open corner behind the stair: the paint carried
// round the end, a knocked arris, lifted flakes, the corner's skirting carried on and two old nails. Metres.
// Nothing here goes into the light bake, so the room's baked map keeps its layout.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { fbm, hash, mix, smooth } from '../module'
import { material, meisMaterials, northStart, paint, wallSpan, wallTall, wallTexel, type Texel } from './surfaces'

export type NorthStub = {
  // The stub runs west from 'east' to 'end' on the face 'north', and is wall as far back as 'back'.
  east: number, end: number, north: number, back: number, floor: number, ceiling: number,
}

// How far the room's wall sheet stands off the structure.
const lift = .003

// Grey sand and cement render, where the corner has lost its paint and skim.
function renderTexel(u: number, v: number): Texel {
  const sand = fbm(u, v, 48, 48, 131, 3), cloud = fbm(u, v, 5, 5, 137, 3)
  const color = mix([112, 104, 92], [158, 148, 130], sand * .7 + cloud * .3)
  return { color, height: .3 + sand * .6, rough: .96 }
}

function materials() {
  const paintOnArris = (meisMaterials().wall as T.MeshStandardMaterial).clone()
  paintOnArris.vertexColors = true
  return {
    arris: paintOnArris,
    render: material(paint(128, 128, renderTexel), 1.2),
    // The chalky underside of a lifted flake.
    back: new T.MeshStandardMaterial({ color: '#9d8474', roughness: .95 }),
    rust: new T.MeshStandardMaterial({ color: '#4d2f1f', roughness: .7, metalness: .45 }),
  }
}
let made: ReturnType<typeof materials> | undefined

function buffer() {
  const position: number[] = [], uv: number[] = [], color: number[] = [], index: number[] = []
  return {
    position, uv, color, index,
    mesh(finish: T.Material) {
      const shape = new T.BufferGeometry()
      shape.setAttribute('position', new T.Float32BufferAttribute(position, 3))
      shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      if (color.length) shape.setAttribute('color', new T.Float32BufferAttribute(color, 3))
      shape.setIndex(index)
      shape.computeVertexNormals()
      const mesh = new T.Mesh(shape, finish)
      mesh.receiveShadow = true
      return mesh
    },
  }
}

// One surface unrolled round the corner: s runs west along the north face from the east wall, then back along the
// end face. 'out' stands a point off it. The wall picture is laid by s, so it turns the corner without a break.
function surface({ east, end, north, floor }: NorthStub) {
  const long = east - end
  return {
    long,
    at(s: number, y: number, out: number): [number, number, number] {
      return s <= long ? [east - s, floor + y, north + lift + out] : [end - lift - out, floor + y, north - (s - long)]
    },
    map: (s: number, y: number): [number, number] => [(northStart + s) / wallSpan, y / wallTall],
  }
}
type Surface = ReturnType<typeof surface>

// The end face had only the stair's bare partition: give it the room's paint.
function endPaint(stub: NorthStub, face: Surface) {
  const flat = buffer(), far = face.long + stub.north - stub.back, high = stub.ceiling - stub.floor
  for (const [s, y] of [[far, 0], [face.long, 0], [face.long, high], [far, high]]) {
    // At s = long the point belongs to the end face here, not to the north face.
    flat.position.push(stub.end - lift, stub.floor + y, stub.north - (s - face.long))
    flat.uv.push(...face.map(s, y))
  }
  flat.index.push(0, 1, 2, 0, 2, 3)
  return flat.mesh(meisMaterials().wall)
}

// The outside corner, rounded by many coats and knocked through to the render by furniture, pails and shoulders.
function arris(stub: NorthStub, face: Surface) {
  // Across the corner: [east of it, south of it], from the north face round to the end face.
  const bends = [[.017, .0002], [.007, .0026], [-.0016, .0022], [-.0028, -.006], [-.0002, -.017]]
  const painted = buffer(), bare = buffer()
  const x = stub.end - lift, z = stub.north + lift, high = stub.ceiling - stub.floor, rows = 500, fine = 3
  const n = (bends.length - 1) * fine + 1
  for (let j = 0; j <= rows; j++) {
    const y = high * j / rows, hands = (1 - smooth(.15, .55, Math.abs(y - 1.15))) * smooth(.3, .7, fbm(.3, y / high, 4, 40, 149))
    for (let i = 0; i < n; i++) {
      const k = Math.min(bends.length - 2, Math.floor(i / fine)), part = i / fine - k, t = i / (n - 1)
      const [dx, dz] = [0, 1].map(c => mix([bends[k][c]], [bends[k + 1][c]], part)[0])
      // The two outer edges wander, so the repair has no ruled line.
      const ragged = 1 + Math.abs(t * 2 - 1) ** 3 * (fbm(t, y / high, 3, 60, 151) - .5) * 1.6
      const swell = (fbm(t, y / high, 5, 90, 157) - .5) * .0014
      const px = x + dx * ragged + swell * .5, pz = z + dz * ragged + swell * .5
      painted.position.push(px, stub.floor + y, pz)
      painted.uv.push(...face.map(face.long - dx * ragged - dz * ragged, y))
      const shade = 1 - hands * (.42 - Math.abs(t - .5) * .3)
      painted.color.push(shade, shade * .96, shade * .93)
      bare.position.push(px, stub.floor + y, pz)
      bare.uv.push((dx - dz) / .12, y / .12)
    }
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < n - 1; i++) {
    const y = high * (j + .5) / rows, t = (i + .5) / (n - 1), edge = Math.abs(t * 2 - 1)
    // Most of the damage is low down, with one bigger knock at hip height, and it keeps to the sharp of the corner.
    const worn = fbm(t, y / high, 4, 110, 163, 4) - edge * edge * .2 +
      (1 - smooth(0, 1.3, y)) * .08 + (1 - smooth(.02, .14, Math.abs(y - .82))) * .14
    const to = worn > .6 ? bare : painted
    const a = j * n + i, b = a + 1, c = a + n, d = c + 1
    to.index.push(a, c, b, b, c, d)
  }
  return [painted.mesh(made!.arris), bare.mesh(made!.render)]
}

// Pink paint curling off where the old green shows. The wall's own picture says where those edges are.
function flakes(stub: NorthStub, face: Surface) {
  const front = buffer(), back = buffer()
  const texel = (s: number, y: number) => wallTexel(...face.map(s, y)).color
  const pink = ([r, g]: number[]) => r - g > 28, green = ([r, g]: number[]) => g - r > 12
  const far = face.long + stub.north - stub.back, cell = .04
  let count = 0
  for (let i = 0; i * cell < far - .03; i++) for (let j = 0; j < 38 && count < 60; j++) {
    const s = .015 + i * cell + hash(i, j, 167) * .012, y = .1 + j * cell + hash(i, j, 173) * .012
    // Clear of the corner itself, which the arris owns.
    if (Math.abs(s - face.long) < .04 || !pink(texel(s, y))) continue
    const toward = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([ds, dy]) => [.022, .045].every(d => green(texel(s + ds * d, y + dy * d))))
    if (!toward) continue
    const [ds, dy] = toward, wide = .008 + hash(i, j, 179) * .012, long = .012 + hash(i, j, 181) * .018
    const curl = .002 + hash(i, j, 191) ** 2 * .006, first = front.position.length / 3
    // Hinge along the sound paint, broken free edge over the green: [across, out from the hinge].
    const edge = [[-1, 0], [1, 0], [1.05, .35], [.72, .7], [.3, .68], [.08, 1], [-.35, .84], [-.8, .8], [-.82, .4]]
    edge.forEach(([across, out], k) => {
      const uneven = out ? .8 + hash(i + k, j, 193) * .4 : 1, a = across * wide * uneven, b = out * long * uneven
      for (const [skin, grow, under] of [[front, 1, 0], [back, 1.05, .0003]] as const) {
        const ps = s + ds * (.008 + b * grow) + dy * a * grow, py = y + dy * (.008 + b * grow) - ds * a * grow
        skin.position.push(...face.at(ps, py, .0007 - under + curl * (b / long) ** 2))
        // The flake carries the pink from behind its hinge.
        skin.uv.push(...face.map(ps - ds * (long + .012), py - dy * (long + .012)))
      }
    })
    for (let k = 1; k < edge.length - 1; k++) {
      front.index.push(first, first + k + 1, first + k)
      // The underside faces out too: a little larger, it shows as the chalky broken rim.
      back.index.push(first, first + k + 1, first + k)
    }
    count++
  }
  if (!count) return []
  const skins = [front.mesh(meisMaterials().wall), back.mesh(made!.back)]
  for (const skin of skins) skin.castShadow = true
  return skins
}

// The corner room's dark skirting, carried round the end and along the stub, and two nails left in the plaster.
function fittings({ east, end, north, back, floor }: NorthStub) {
  const parts: T.Mesh[] = []
  const board = (west: number, right: number, rear: number, fore: number) => {
    const mesh = new T.Mesh(new RoundedBoxGeometry(right - west, .07, fore - rear, 2, .004), meisMaterials().wood)
    mesh.position.set((west + right) / 2, floor + .045, (rear + fore) / 2)
    parts.push(mesh)
  }
  board(end - .012, end, back, north + .012)
  board(end, east, north, north + .012)
  for (const [x, y, droop] of [[end + .085, 1.63, .25], [east - .17, 2.19, -.12]]) {
    const shank = new T.Mesh(new T.CylinderGeometry(.0022, .0022, .026, 6), made!.rust)
    shank.position.set(x, floor + y, north + lift + .012)
    shank.rotation.x = Math.PI / 2 - droop
    const head = new T.Mesh(new T.CylinderGeometry(.0058, .0058, .0025, 10), made!.rust)
    head.position.set(0, .013, 0)
    shank.add(head)
    parts.push(shank)
  }
  for (const part of parts) part.castShadow = part.receiveShadow = true
  return parts
}

export function meisNorthWall(parent: T.Object3D, stub: NorthStub) {
  made ??= materials()
  const face = surface(stub), wall = new T.Group()
  wall.add(endPaint(stub, face), ...arris(stub, face), ...flakes(stub, face), ...fittings(stub))
  wall.userData.excludeFromBake = true
  parent.add(wall)
}
