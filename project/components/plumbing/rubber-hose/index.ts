import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { aged } from '../../../materials/oxidation'
import { random, type XYZ } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'

// Rubber and PVC hose along a smooth path, in metres, with the joints a tenant's line collects.
const skins = new Map<string, T.Material>()
let scuffs: T.Texture | undefined

function skin(tone: string) {
  if (skins.has(tone)) return skins.get(tone)!
  scuffs ??= (() => {
    const map = canvasMap(256, 64, c => {
      const r = random(818)
      c.fillStyle = '#d8d8d8'; c.fillRect(0, 0, 256, 64)
      for (let i = 0; i < 900; i++) {
        c.fillStyle = i % 4 ? 'rgba(70,60,48,.28)' : 'rgba(255,252,240,.55)'
        c.fillRect(r() * 256, r() * 64, 1 + r() * r() * 18, 1 + r() * 2)
      }
    })
    map.wrapS = map.wrapT = T.RepeatWrapping
    return map
  })()
  const made = new T.MeshStandardMaterial({ color: tone, map: scuffs, roughness: .34, metalness: .05, bumpMap: scuffs, bumpScale: .6 })
  skins.set(tone, made)
  return made
}

export function hose(o: T.Object3D, points: XYZ[], radius: number, tone: string, { joint = 0 } = {}) {
  const path = new T.CatmullRomCurve3(points.map(v => new T.Vector3(...v)), false, 'centripetal')
  const low = tier === 'low', length = path.getLength()
  const geometry = new T.TubeGeometry(path, low ? points.length * 4 : Math.ceil(length * 28), radius, low ? 5 : 10)
  const uv = geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * length * 3)
  const mesh = new T.Mesh(geometry, skin(tone))
  o.add(mesh)
  const made: T.Mesh[] = [mesh]
  // A repair: a short brass barb with a worm drive clip either side.
  if (joint > 0 && joint < 1) {
    const at = path.getPointAt(joint), turn = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), path.getTangentAt(joint))
    const piece = (r: number, long: number, along: number, material: T.Material, sides: number) => {
      const part = new T.Mesh(new T.CylinderGeometry(r, r, long, sides), material)
      part.position.copy(at).addScaledVector(path.getTangentAt(joint), along)
      part.quaternion.copy(turn)
      o.add(part); made.push(part)
    }
    const brass = aged('#9b8048'), steel = aged('#9a9a92')
    piece(radius * 1.28, radius * 2.2, 0, brass, 6)
    for (const s of [-1, 1]) { piece(radius * 1.18, radius * 1.1, s * radius * 2.6, steel, 16); piece(radius * .45, radius * 1.1, s * radius * 2.6, steel, 4) }
  }
  return made
}
