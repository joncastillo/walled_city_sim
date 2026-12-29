import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { heap } from '../../../../components/retail/produce'
import { lycheeModel } from '../../shops/shared/lychee-bunches'

// Positions in metres from the centre of the paper bed. Keep the bottom row inside
// the four posts and centre each higher row over the hollows in the one below.
type Fruit = { centre: T.Vector3, radius: number, mesh: T.Mesh }

// The outermost point of the actual skin in a given direction from its centre.
function reach({ mesh, centre }: Fruit, direction: T.Vector3) {
  const vertices = mesh.geometry.attributes.position
  const axis = direction.clone().applyQuaternion(mesh.quaternion.clone().invert())
  const point = new T.Vector3()
  let furthest = -Infinity
  for (let i = 0; i < vertices.count; i++) {
    furthest = Math.max(furthest, point.fromBufferAttribute(vertices, i).dot(axis))
  }
  return furthest * mesh.scale.x + mesh.position.clone().sub(centre).dot(direction)
}

function settle(piece: Fruit, below: Fruit[]) {
  const { centre, mesh, radius } = piece
  const down = new T.Vector3(0, -1, 0)
  let height = reach(piece, down)
  for (const support of below) {
    const axis = centre.clone().sub(support.centre)
    if (support.centre.y + support.radius + radius <= height) continue
    const distance = radius + support.radius
    const horizontal = axis.x ** 2 + axis.z ** 2
    if (horizontal >= distance ** 2) continue
    // Start at sphere contact. Move down until a plane between the two skins
    // just separates them. Avoid near-horizontal planes at the edge of a row.
    axis.y = Math.sqrt(distance ** 2 - horizontal)
    const top = support.centre.y + axis.y
    axis.normalize()
    const gap = distance - reach(support, axis) - reach(piece, axis.clone().negate())
    height = Math.max(height, top - gap / Math.max(.5, axis.y))
  }
  centre.y = height + .0002
  mesh.position.y += centre.y
}

// The shared pear tray has a narrower frame. Use the scans here with this stand's spacing.
export function packedTray(group: T.Group, kind: 'pear' | 'lychee', x: number, y: number, z: number, seed: number) {
  const pear = kind === 'pear', r = random(seed + 718)
  const cols = pear ? 5 : 11, rows = pear ? 3 : 7, pitch = pear ? .088 : .039
  const samples = new T.Group(), top = pear ? 2 : 3
  // A single spot per draw keeps the set of cloned scans small.
  if (pear) for (let i = 0; i < 4; i++) heap(samples, 'pear', [0, 0, 0], [.01, .01], 1, r)
  const batches = new Map<T.BufferGeometry, T.Mesh[]>()
  const below: Fruit[] = []
  for (let layer = 0; layer <= top; layer++) {
    const level: Fruit[] = []
    const across = cols - layer, deep = rows - layer
    for (let i = 0; i < across; i++) for (let j = 0; j < deep; j++) {
      if (layer === top && r() < .28) continue
      const mesh = pear ? (samples.children[Math.floor(r() * samples.children.length)] as T.Mesh).clone()
        : lycheeModel(layer === top, r())
      const geo = mesh.geometry
      if (!geo.boundingSphere) geo.computeBoundingSphere()
      const sphere = geo.boundingSphere!
      const radius = pitch * (.462 + r() * .025)
      const tilt = pear ? .48 : 2.4
      mesh.rotation.set((r() - .5) * tilt, r() * Math.PI * 2, (r() - .5) * tilt)
      mesh.scale.setScalar(radius / sphere.radius)
      const centre = new T.Vector3(
        (i - (across - 1) / 2 + (r() - .5) * .02) * pitch, 0,
        (j - (deep - 1) / 2 + (r() - .5) * .02) * pitch)
      mesh.position.copy(sphere.center).multiplyScalar(-mesh.scale.x).applyQuaternion(mesh.quaternion).add(centre)
      const piece = { mesh, centre, radius }
      settle(piece, below)
      level.push(piece)
      const batch = batches.get(geo) ?? []
      batch.push(mesh)
      batches.set(geo, batch)
    }
    below.push(...level)
  }
  for (const [geometry, pieces] of batches) {
    const batch = new T.InstancedMesh(geometry, pieces[0].material, pieces.length)
    batch.position.set(x, y, z)
    pieces.forEach((piece, i) => {
      piece.updateMatrix()
      batch.setMatrixAt(i, piece.matrix)
    })
    group.add(batch)
  }
}

// Clip the packing at the corner posts. The loose end rises inside the front
// slat, creases over its top and hangs to the left of the price stick.
export function paperBed(group: T.Group, paper: T.Material, x: number, base: number, z: number, seed: number) {
  const outline = new T.Shape()
  outline.moveTo(-.2, -.15)
  for (const [u, v] of [[.2, -.15], [.235, -.115], [.235, .115], [.2, .15],
    [-.2, .15], [-.235, .115], [-.235, -.115]]) outline.lineTo(u, v)
  const bed = new T.ExtrudeGeometry(outline, { depth: .0925, bevelEnabled: false })
  bed.rotateX(-Math.PI / 2)
  const uv = bed.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / .47 + .5, uv.getY(i) / .3 + .5)
  const packing = new T.Mesh(bed, paper)
  packing.position.set(x, base + .0125, z)
  group.add(packing)

  const r = random(539 + seed)
  const profile = [[.1505, .104], [.153, .161], [.155, .17], [.165, .172], [.169, .166], [.171, .14], [.179, .106]]
  const fold = new T.PlaneGeometry(1, 1, 16, profile.length - 1)
  const points = fold.attributes.position
  const width = .14 + r() * .045
  for (let col = 0; col <= 16; col++) {
    const crease = r() - .5
    profile.forEach(([depth, height], row) => {
      const loose = Math.max(0, row - 4)
      points.setXYZ(row * 17 + col, (col / 16 - .5) * width,
        height + crease * .002 + (row === 6 ? r() * .012 : 0), depth + loose * crease * .004)
    })
  }
  fold.computeVertexNormals()
  const flap = new T.Mesh(fold, paper)
  flap.position.set(x - .1, base, z)
  group.add(flap)
}
