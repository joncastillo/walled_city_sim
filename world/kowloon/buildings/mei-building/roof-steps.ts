// Offcuts laid across the last concrete flights in lieu of the tiled stair finish: thick boards screwed down, their
// front edges rounded pale by feet, ends sawn at odd lengths, one or two patched with tin. All of it is inferred.
import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { paintedMap } from '../../../../materials/painted'
import { reclaimed } from '../../../../materials/reclaimed'
import { inner, stair } from './plan'
import { riser } from './stair-risers'

let worn: T.MeshStandardMaterial | undefined, joint: T.Material | undefined, head: T.Material | undefined
let tin: T.Material | undefined

// Everything added here is lit live: the plank boxes alone belong to the floor's baked light.
function lay(g: T.Object3D, geometry: T.BufferGeometry, finish: T.Material, x: number, y: number, z: number, turn = 0) {
  const mesh = new T.Mesh(geometry, finish)
  mesh.position.set(x, y, z)
  mesh.rotation.y = turn
  mesh.userData.excludeFromBake = true
  mesh.receiveShadow = mesh.castShadow = true
  g.add(mesh)
  return mesh
}

// The front edge of a board: a half round along z, its timber bleached and polished where soles catch it.
function nose(long: number) {
  if (!worn) {
    worn = reclaimed(0).clone()
    worn.color.set('#fff0d0')
    worn.roughness = .55
    worn.name = 'worn timber edge'
  }
  const shape = new T.CylinderGeometry(.013, .013, long, 9, 8), at = shape.attributes.position
  // Dished in the middle, where most feet land, with a few bites out of it.
  for (let i = 0; i < at.count; i++) {
    const v = at.getY(i) / long + .5, x = at.getX(i)
    const dish = Math.sin(Math.PI * v) * .0035 + Math.max(0, Math.sin(v * 41 + long * 90) - .8) * .012
    if (Math.abs(x) > .001) at.setX(i, x * (1 - dish / .013))
  }
  // The grain runs along the edge, at the scan's own scale.
  const uv = shape.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (at.getY(i) / long + .5) * long / 1.8, uv.getX(i) * .045)
  shape.computeVertexNormals()
  return shape.rotateX(Math.PI / 2)
}

function step(g: T.Group, i: number, x: number, z: number, h: number, wide: number, front: 1 | -1) {
  const t = stair.tread, r = random(i * 71 + 5)
  joint ??= new T.MeshStandardMaterial({ color: '#160f09', roughness: 1 })
  head ??= new T.MeshStandardMaterial({ color: '#57493d', roughness: .5, metalness: .7 })
  const top = h + .018, edge = x + front * (t - .007) / 2
  const lip = nose(wide - .012)
  lay(g, lip, worn!, edge, top - .0128, z)
  // Two or three boards to a tread: the dark joints between them, not quite straight.
  const boards = i % 3 === 0 ? 2 : 3
  for (let k = 1; k < boards; k++) {
    const off = -(t - .02) / 2 + k * (t - .02) / boards + (r() - .5) * .014
    lay(g, new T.BoxGeometry(.0045, .0016, wide - .006), joint, x + off, top + .0003, z, (r() - .5) * .016)
  }
  // Screws and nails in two rows over the bearers, some sunk in a rust stain.
  for (const side of [-1, 1]) for (let k = 0; k < boards; k++) {
    const px = x - (t - .02) / 2 + (k + .5) * (t - .02) / boards + (r() - .5) * .02
    lay(g, new T.CylinderGeometry(.0062, .007, .0028, 8), head, px, top + .0012, z + side * (wide / 2 - .075 + (r() - .5) * .025))
  }
  // Sawn ends stand out past the step at the open side, no two alike.
  const open = i < 8 ? 1 : -1
  for (let k = 0; k < boards; k++) {
    // Short on the lower flight, where the rendered kerb closes the open side.
    const w = (t - .02) / boards, out = .004 + r() * (i < 8 ? .014 : .032)
    const px = x - (t - .02) / 2 + (k + .5) * w
    lay(g, new T.BoxGeometry(w - .006, .017, out), reclaimed(i + k + 1), px, h + .0088, z + open * (wide / 2 + out / 2))
  }
  // Where a board has split, a flattened kerosene tin is nailed over it.
  if (i % 6 === 2) {
    tin ??= new T.MeshStandardMaterial({ map: paintedMap('iron', 'color'), color: '#e4e8da', roughness: .5, metalness: .12 })
    const long = .2 + r() * .14, deep = t * .62, at = z + (r() - .5) * .2
    lay(g, new T.BoxGeometry(deep, .0022, long), tin, x - front * .03, top + .0012, at, (r() - .5) * .12)
    for (const a of [-1, 1]) for (const b of [-1, 1])
      lay(g, new T.CylinderGeometry(.0048, .0055, .003, 7), head, x - front * .03 + a * (deep / 2 - .016), top + .0032, at + b * (long / 2 - .018))
  }
}

export function plankSteps(g: T.Group, y: number, rise: number, lastHalf = false) {
  const t = stair.tread
  for (let i = lastHalf ? 8 : 0; i < 16; i++) {
    const x = i < 8 ? stair.entry - (i + .5) * t : stair.turn + (i - 7.5) * t
    const z = stair.mid + (i < 8 ? -.59 : .53), h = y + (i + 1) * rise, wide = i < 8 ? .78 : .92
    box(g, [x, h + .009, z], [t - .007, .018, wide], reclaimed(i))
    for (const side of [-1, 1]) rod(g, [x, h + .018, z + side * .32], [x, h + .021, z + side * .32], .009, '#4d382d', 6)
    step(g, i, x, z, h, wide, i < 8 ? 1 : -1)
    // The concrete face below, across the whole width of the flight.
    const [north, south] = i < 8 ? [inner.north + .004, stair.mid - .05] : [stair.mid + .05, stair.south - .004]
    const face = i < 8 ? stair.entry - i * t : stair.turn + (i - 8) * t
    riser(g, i, face, h, rise, (north + south) / 2, south - north, i < 8 ? 1 : -1)
  }
}
