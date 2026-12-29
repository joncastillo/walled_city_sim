import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvasMap } from '../../../materials/canvas-map'
import { random, rod } from '../../../../engine/objects'
import { sheetSkin } from './sheet-skin'

// Blank paper, browned where damp has collected along the bottom of the holder.
let paper: T.MeshStandardMaterial | undefined
function fadedCard() {
  if (paper) return paper
  const map = canvasMap(128, 52, c => {
    const next = random(514)
    const wash = c.createLinearGradient(0, 0, 0, 52)
    wash.addColorStop(0, '#85755c')
    wash.addColorStop(.18, '#bdb396')
    wash.addColorStop(.72, '#b4a483')
    wash.addColorStop(1, '#786245')
    c.fillStyle = wash
    c.fillRect(0, 0, 128, 52)
    for (let i = 0; i < 900; i++) {
      c.fillStyle = next() < .55 ? 'rgba(70,43,20,.12)' : 'rgba(255,240,201,.14)'
      c.fillRect(next() * 128, next() * 52, 1 + next() * 3, 1)
    }
  }, true)
  paper = new T.MeshStandardMaterial({ map, roughness: .96 })
  return paper
}

// Local origin at the centre of the case, with depths measured from the door centre.
export function letterCase(door: T.Group, post: number, stud: T.Material, hollow: T.Material) {
  const g = new T.Group()
  g.position.set(-.07, post, 0)
  door.add(g)
  const tin = sheetSkin('tin')
  const outline = (halfWidth: number, halfHeight: number, y: number, r: number) => {
    const path = new T.Shape()
    const x = halfWidth, top = y + halfHeight, bottom = y - halfHeight
    path.moveTo(-x + r, bottom)
    path.lineTo(x - r, bottom)
    path.quadraticCurveTo(x, bottom, x, bottom + r)
    path.lineTo(x, top - r)
    path.quadraticCurveTo(x, top, x - r, top)
    path.lineTo(-x + r, top)
    path.quadraticCurveTo(-x, top, -x, top - r)
    path.lineTo(-x, bottom + r)
    path.quadraticCurveTo(-x, bottom, -x + r, bottom)
    return path
  }
  // Fold the texture round the sides at the same scale as the front.
  const pressing = (hole: T.Path, back: number, depth: number, bevel: number) => {
    const shape = outline(.124, .084, 0, .005)
    shape.holes.push(hole)
    const part = new T.ExtrudeGeometry(shape, {
      depth, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 3,
    }).translate(0, 0, back)
    const { position, uv, normal } = part.attributes
    for (let i = 0; i < uv.count; i++) {
      const inset = .072 - position.getZ(i)
      const x = position.getX(i), y = position.getY(i)
      const u = x - Math.sign(x) * inset * Math.abs(normal.getX(i))
      const v = y - Math.sign(y) * inset * Math.abs(normal.getY(i))
      uv.setXY(i, .5 + u / .25, .5 + v / .17)
    }
    return part
  }
  const sides = pressing(outline(.121, .081, 0, .003), .018, .050, .0006)
  const face = pressing(outline(.085, .009, .034, .003), .0696, .0016, .0008)
  g.add(new T.Mesh(mergeGeometries([sides, face]), tin))
  const inside = new T.Mesh(new T.PlaneGeometry(.24, .16), hollow)
  inside.position.z = .018
  g.add(inside)

  // The loose end of the hood has been bent up, exposing more of the mouth.
  const hood = new T.BoxGeometry(.184, .019, .0018, 16, 3, 1)
  const { position, uv } = hood.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), drop = .0095 - position.getY(i)
    const angle = .47 + .39 * ((x + .092) / .184) ** 4
    const z = position.getZ(i)
    position.setXYZ(i, x, .0522 - drop * Math.cos(angle) + z * Math.sin(angle),
      .076 + drop * Math.sin(angle) + z * Math.cos(angle))
    uv.setXY(i, .5 + (x + z) / .25, 1 - (drop + .001 + z) / .17)
  }
  hood.computeVertexNormals()
  g.add(new T.Mesh(hood, tin))
  for (const [a, b] of [[-.092, -.056], [-.055, .055], [.056, .092]]) {
    rod(g, [a, .0564, .076], [b, .0564, .076], .0032, stud, 12)
  }
  const card = new T.Mesh(new T.BoxGeometry(.074, .03, .0004), fadedCard())
  card.position.set(0, -.028, .0742)
  card.rotation.z = -.025
  g.add(card)
}
