import * as T from 'three'
import type { Person } from '../../../../../../components/characters/people'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { seeded, sheet } from './canvas-lorry-kit'

// A turned-down shirt collar as real cloth: a stand round the neck and a leaf folded over it, ending in two points
// at the top button. The shared figures have none worth the name. It is shaped in the unposed figure (metres,
// facing -z) and carried on the chest bone, so it follows the body and the head turns inside it.
export type Collar = {
  // Middle of the neck opening at the nape's height, and its half widths across and front to back.
  y: number, z: number, rx: number, rz: number,
  // How much lower the opening is at the throat, the stand's height, and the leaf's depth at the nape and points.
  drop: number, stand: number, leaf: number, point: number,
  color: string,
}

function cotton(color: string) {
  const r = seeded(31)
  const map = canvasMap(128, 64, c => {
    c.fillStyle = color; c.fillRect(0, 0, 128, 64)
    // Weave, a little grime in the fold, and the line of stitching a few millimetres in from the edge.
    for (let i = 0; i < 900; i++) { c.fillStyle = r() < .5 ? 'rgba(255,255,255,.05)' : 'rgba(60,55,45,.05)'; c.fillRect(r() * 128, r() * 64, 1 + r() * 2, 1) }
    const fold = c.createLinearGradient(0, 0, 0, 64)
    fold.addColorStop(0, 'rgba(70,60,45,.12)'); fold.addColorStop(.3, 'rgba(90,80,60,.06)'); fold.addColorStop(.5, 'rgba(70,60,45,0)')
    c.fillStyle = fold; c.fillRect(0, 0, 128, 64)
    c.strokeStyle = 'rgba(80,76,66,.5)'; c.lineWidth = 1; c.setLineDash([3, 1.5])
    c.beginPath(); c.moveTo(0, 57.5); c.lineTo(128, 57.5); c.stroke()
  })
  map.wrapS = T.RepeatWrapping
  return new T.MeshStandardMaterial({ name: 'shirt-collar', map, roughness: .9, side: T.DoubleSide })
}

// Take a shape made in the unposed figure into the chest bone's own space (read from a garment's skeleton), so
// that it can be hung on that bone and move with the chest.
export function onChest(body: Person, shape: T.BufferGeometry) {
  let placed = false
  body.model.traverse(o => {
    const skin = o as T.SkinnedMesh
    if (placed || !skin.isSkinnedMesh) return
    const at = skin.skeleton.bones.indexOf(body.bones.torso)
    if (at < 0) return
    shape.applyMatrix4(skin.skeleton.boneInverses[at])
    placed = true
  })
  return shape
}

export function collar(body: Person, k: Collar) {
  const rows = 49, cols = 7, gap = .1, spread = .016
  const cloth = sheet(rows, cols, (i, j) => {
    const u = i / (rows - 1) * 2 - 1, a = u * (Math.PI - gap), v = j / (cols - 1)
    // Toward the throat the leaf lengthens into its point and lies flatter on the chest.
    const front = T.MathUtils.smoothstep(Math.abs(u), .5, 1), long = T.MathUtils.lerp(k.leaf, k.point, front)
    const out = T.MathUtils.lerp(.45, .25, front), fall = T.MathUtils.lerp(.9, .97, front)
    // Across the cloth: up the stand against the neck, over the fold, and down the leaf.
    const profile: [number, number][] = [[0, 0], [-.002, k.stand * .55], [.0005, k.stand], [.005, k.stand + .0015], [.009, k.stand - .004], [.009 + long * out * .5, k.stand - long * fall * .5], [.009 + long * out, k.stand - long * fall]]
    const [reach, up] = profile[j]
    // The points spread: the leaf's edge swings back from the button as it falls.
    const swing = -Math.sign(u) * spread * front * Math.max(0, (j - 3) / 3) ** 1.5
    const sin = Math.sin(a), cos = Math.cos(a)
    const x = (k.rx + reach) * sin + swing * cos, z = k.z + (k.rz + reach) * cos - swing * sin
    const y = k.y - k.drop * (1 - cos) / 2 + up
    return [[x, y, z], [u * 3, 1 - v], null]
  })
  cloth.computeVertexNormals()
  const mesh = new T.Mesh(onChest(body, cloth), cotton(k.color))
  mesh.name = 'shirt-collar'
  body.bones.torso.add(mesh)
  return mesh
}
