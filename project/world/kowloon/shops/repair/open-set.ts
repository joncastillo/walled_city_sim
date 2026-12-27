import * as T from 'three'
import { openedSet } from '../../../../components/household/crt/opened'
import { removedBack } from '../../../../components/household/crt/removed-back'
import { newspaper, newspaperHeight } from '../../../../components/props/newspaper'
import { solderScraps } from '../../../../components/props/solder-scraps'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { box, rod } from '../../../../../engine/objects'
import { solderingKit } from './soldering-kit'

// The bench boards under their wear film, and where the newspaper lies on them.
const bench = .8458, sheet = { x: 3.36, y: .846, z: -4.9, yaw: .06, width: .62, depth: .44 }

// Height of whatever is under a point: the creased newspaper, or the bare boards past its edges.
function under(x: number, z: number) {
  const dx = x - sheet.x, dz = z - sheet.z, cos = Math.cos(sheet.yaw), sin = Math.sin(sheet.yaw)
  const u = (dx * cos - dz * sin) / sheet.width * 2, v = (dx * sin + dz * cos) / sheet.depth * 2
  return Math.abs(u) > 1 || Math.abs(v) > 1 ? bench : sheet.y + newspaperHeight(u, v)
}

// The set on the bench with its back off: newspaper under it, the back beside it, four screws in a tin lid,
// the soldering kit, and the solder and snippings dropped round the work. Stall frame.
export function openSet(g: T.Group) {
  const metal = new T.MeshStandardMaterial({ color: '#a9aca4', roughness: .3, metalness: .85 })
  const put = (piece: T.Group, x: number, y: number, z: number, yaw: number) => {
    piece.position.set(x, y, z)
    piece.rotation.y = yaw
    g.add(piece)
    return piece
  }
  // Contact shade draped over the fold and the paper's edge, so neither cuts through it.
  const shade = (x: number, z: number, w: number, d: number, yaw = 0) => {
    const patch = contactShadow(w, d)
    const geometry = new T.PlaneGeometry(w, d, 40, 12).rotateX(-Math.PI / 2).rotateY(yaw).translate(x, 0, z)
    const at = geometry.attributes.position
    for (let i = 0; i < at.count; i++) at.setY(i, under(at.getX(i), at.getZ(i)) + .0004)
    patch.geometry = geometry
    patch.position.set(0, 0, 0)
    patch.rotation.set(0, 0, 0)
    g.add(patch)
  }
  put(newspaper(sheet.width, sheet.depth), sheet.x, sheet.y, sheet.z, sheet.yaw)

  const x = 3.3, z = -5.02, yaw = -.3
  put(openedSet(), x, .848, z, yaw)
  shade(x, z, .74, .44, yaw)
  // A tighter patch where each foot bears on the paper.
  for (const sx of [-.19, .19]) for (const sz of [-.1, .1])
    shade(x + sx * Math.cos(yaw) + sz * Math.sin(yaw), z - sx * Math.sin(yaw) + sz * Math.cos(yaw), .058, .058, yaw)
  put(removedBack(), 3.82, .847, -5.025, -.22).scale.set(.94, 1, .84)
  shade(3.82, -5.025, .68, .46, -.22)

  // Screws saved in the lid of a tin.
  shade(3.6, -4.73, .11, .11)
  rod(g, [3.6, .848, -4.73], [3.6, .851, -4.73], .034, '#8e7f5a', 24)
  const lip = new T.Mesh(new T.TorusGeometry(.034, .002, 6, 28).rotateX(Math.PI / 2), metal)
  lip.position.set(3.6, .854, -4.73)
  g.add(lip)
  for (const [dx, dz, a] of [[-.012, -.006, .4], [.008, .01, 2.1], [.014, -.012, 4], [-.006, .014, 5.2]]) {
    const sx = 3.6 + dx, sz = -4.73 + dz, ex = sx + Math.cos(a) * .016, ez = sz + Math.sin(a) * .016
    rod(g, [sx, .8544, sz], [ex, .8527, ez], .0016, metal, 6)
    rod(g, [sx, .8545, sz], [sx - Math.cos(a) * .0022, .8545, sz - Math.sin(a) * .0022], .0034, metal, 10)
    // The slot across the head.
    box(g, [sx - Math.cos(a) * .0023, .8545, sz - Math.sin(a) * .0023], [.0009, .0048, .0009], '#1a1815').rotation.set(.6, -a, 0)
  }

  solderingKit(g)
  shade(3.068, -4.73, .22, .11)
  shade(2.93, -4.72, .12, .09)
  shade(2.99, -4.67, .085, .085)

  // Where the joints are made, in front of the open back; then under the tip and along the lead.
  for (const patch of [
    { at: [3.245, -4.835] as [number, number], wide: .34, deep: .085, yaw, count: 72, seed: 4177 },
    { at: [3.17, -4.695] as [number, number], wide: .17, deep: .035, count: 22, seed: 911 },
    { at: [2.978, -4.755] as [number, number], wide: .04, deep: .05, count: 9, seed: 53 },
  ]) g.add(solderScraps({ ...patch, lie: under }))
}
