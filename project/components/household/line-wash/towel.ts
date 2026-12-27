import * as T from 'three'
import { suspend } from '../../../../engine/cloth'
import { clothesPeg } from '../clothes-peg'
import print from './good-morning-towel.webp'

let cloth: T.MeshStandardMaterial | undefined
function material() {
  if (cloth) return cloth
  const map = new T.TextureLoader().load(print)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return cloth = new T.MeshStandardMaterial({ map, color: '#d9d6cd', roughness: 1, side: T.DoubleSide })
}

// A cotton face towel folded over the line: the printed end faces -z, toward the roof.
export function towelOverLine(g: T.Object3D, at: number, line: (x: number) => number, z: number) {
  const width = .32, length = .74, front = .45, round = .011
  const geometry = new T.PlaneGeometry(width, length, 24, 60)
  const points = geometry.attributes.position, uv = geometry.attributes.uv
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i), along = uv.getY(i) * length
    // Distance past the top of the fold: negative in front, positive behind.
    const past = along - front, turn = Math.max(-1, Math.min(1, past / (Math.PI * round / 2)))
    const angle = turn * Math.PI / 2
    const depth = Math.max(0, Math.abs(past) - Math.PI * round / 2)
    const fold = Math.sin(x * 38 + 2) * .009 * Math.min(1, depth / .2)
    // Seen from -z, so the print runs from +x to -x.
    uv.setX(i, 1 - uv.getX(i))
    points.setXYZ(i, at + x * (1 - depth * .08), line(at + x) - depth + Math.cos(angle) * round,
      z + Math.sin(angle) * (round + depth * .03) + fold)
  }
  geometry.computeVertexNormals()
  const sheet = new T.Mesh(geometry, material())
  sheet.userData.excludeFromBake = true
  const hung = new T.Group()
  hung.add(sheet)
  suspend(hung, width, front, .05, .012, 1.9)
  g.add(hung)
  for (const dx of [-.12, .11]) {
    const peg = clothesPeg(at * 17 + dx * 30)
    peg.position.set(at + dx, line(at + dx) + .014, z)
    peg.rotation.z = dx * .8
    g.add(peg)
  }
}
