import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { grime, random, rod } from '../../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import { bedding, type cotton } from '../bedding'

let coating: T.MeshStandardMaterial

// Fine broken grain and short drag marks in the dyed covering. Keep the
// leather scan's roughness and normals, and the shell's faded edge colours.
export function wornCover(leather: T.MeshStandardMaterial) {
  if (coating) return coating
  const rand = random(1531)
  coating = leather.clone()
  coating.map = canvasMap(512, 512, c => {
    const grain = c.createImageData(512, 512)
    for (let i = 0; i < grain.data.length; i += 4) {
      const shade = 220 + 35 * rand() - 44 * rand() ** 8
      grain.data.fill(shade, i, i + 3)
      grain.data[i + 3] = 255
    }
    c.putImageData(grain, 0, 0)
    for (let i = 0; i < 340; i++) {
      const x = rand() * 512, y = rand() * 512
      c.strokeStyle = rand() < .6 ? '#60412c38' : '#fff6dc88'
      c.lineWidth = .4 + rand()
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + 2 + 26 * rand() ** 4, y + 8 * rand() - 4)
      c.stroke()
    }
  })
  return coating
}

// The binding occupies its own slice between the two shells. The lower
// shell is inset 2.5 mm, so its handle mounts sit behind the lid catches.
export function caseFittings(parent: T.Object3D, centre: T.Vector3Tuple, w: number, d: number) {
  const g = new T.Group()
  g.position.set(...centre)
  parent.add(g)
  const front = d / 2
  const brass = new T.MeshStandardMaterial({ color: '#b49059', map: grime, metalness: .54, roughness: .44 })
  const binding = new T.MeshStandardMaterial({ color: '#422d24', map: grime, roughness: .72 })
  function part(at: T.Vector3Tuple, size: T.Vector3Tuple, radius: number, material: T.Material) {
    const mesh = new T.Mesh(new RoundedBoxGeometry(...size, 2, radius), material)
    mesh.position.set(...at)
    g.add(mesh)
  }
  part([0, 0, 0], [w, .0092, d], .004, binding)
  for (const side of [-1, 1]) {
    const x = side * w * .315
    part([x, 0, front + .002], [.026, .049, .0032], .0015, brass)
    part([x, -.002, front + .006], [.017, .026, .004], .0018, binding)
    part([x, .001, front + .0095], [.013, .017, .0024], .001, brass)
    for (const y of [-.019, .019]) {
      rod(g, [x, y, front + .004], [x, y, front + .0052], .0021, brass, 10)
    }
    part([side * .05, -.034, front], [.023, .025, .004], .002, brass)
  }

  // A single cut leather strap hangs from the two riveted mounts.
  const strap = new T.Shape()
  strap.moveTo(-.058, -.027)
  strap.lineTo(-.042, -.027)
  strap.bezierCurveTo(-.042, -.059, .042, -.059, .042, -.027)
  strap.lineTo(.058, -.027)
  strap.bezierCurveTo(.058, -.084, -.058, -.084, -.058, -.027)
  const grip = new T.Mesh(new T.ExtrudeGeometry(strap, {
    depth: .005, bevelThickness: .001, bevelSize: .001, bevelSegments: 2,
  }), binding)
  grip.position.z = front + .0035
  g.add(grip)
  for (const side of [-1, 1]) {
    const x = side * .05
    rod(g, [x, -.034, front + .01], [x, -.034, front + .0115], .0034, brass, 12)
  }
}

// Stagger the open edges, but keep both halves level under the quilt.
export function foldedTowel(g: T.Object3D, at: T.Vector3Tuple, size: T.Vector3Tuple, print: Parameters<typeof cotton>[0], layer: number) {
  const [x, y, z] = at, [w, h, d] = size
  for (const half of [0, 1]) {
    const tuck = half * (.012 + layer * .004)
    const cloth = bedding(g, [x + layer * .005, y + half * h / 2, z - tuck / 2],
      [w - layer * .008 - half * .004, h / 2 - .0004, d - layer * .006 - tuck], print, 'bolt')
    cloth.rotation.y = [-.036, .052, -.015][layer]
    const geo = cloth.geometry
    const p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getZ(i)
      const ripple = .003 * Math.sin(38 * u + layer) + .0016 * Math.sin(77 * u + half)
      p.setZ(i, v + ripple * (2 * v / d) ** 4)
    }
    geo.computeVertexNormals()
  }
}
