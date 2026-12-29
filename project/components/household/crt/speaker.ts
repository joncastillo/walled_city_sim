import * as T from 'three'
import { random, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { casing } from './wear'
import type { Condition } from '../../../materials/condition'

const designs = {
  tabletop: { width: .083, height: .092, slots: 14, banks: 1, vertical: false, tint: '#756e60' },
  stereo: { width: .056, height: .266, slots: 9, banks: 3, vertical: true, tint: '#565755' },
  portable: { width: .08, height: .029, slots: 13, banks: 1, vertical: true, tint: '#332f2b' },
}
type Design = keyof typeof designs
const panels = new Map<Design, T.BufferGeometry>()
let cloth: T.Material | undefined

// A thin pierced moulding. Leave cross braces along the tall speaker banks.
function grille(design: Design) {
  const saved = panels.get(design)
  if (saved) return saved
  const { width, height, vertical, slots, banks } = designs[design]
  const w = vertical ? width : height, h = vertical ? height : width
  const plate = new T.Shape()
  plate.moveTo(-w / 2, -h / 2)
  plate.lineTo(w / 2, -h / 2)
  plate.lineTo(w / 2, h / 2)
  plate.lineTo(-w / 2, h / 2)
  plate.closePath()
  const pitch = (w - .005) / slots, span = (h - .003) / banks
  const radius = pitch * .27
  for (let i = 0; i < slots; i++) for (let j = 0; j < banks; j++) {
    const x = (i + .5 - slots / 2) * pitch, y = (j + .5 - banks / 2) * span
    const half = span / 2 - radius - .002
    const hole = new T.Path()
    hole.absarc(x, y + half, radius, 0, Math.PI, false)
    hole.absarc(x, y - half, radius, Math.PI, Math.PI * 2, false)
    hole.closePath()
    plate.holes.push(hole)
  }
  const geo = new T.ExtrudeGeometry(plate, {
    depth: .0018, curveSegments: 2, bevelSegments: 1, bevelSize: .00035, bevelThickness: .0004,
  })
  if (!vertical) geo.rotateZ(Math.PI / 2)
  const { position, uv } = geo.attributes
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, .5 + position.getX(i) / width, .5 + position.getY(i) / height)
  geo.clearGroups()
  panels.set(design, geo)
  return geo
}

function weave() {
  const r = random(281)
  const map = canvasMap(64, 64, c => {
    c.fillStyle = '#13110f'
    c.fillRect(0, 0, 64, 64)
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      c.fillStyle = r() < .1 ? '#524837' : '#2c2925'
      if ((x + y) % 2) c.fillRect(x * 4, y * 4, 4, 2)
      else c.fillRect(x * 4, y * 4, 2, 4)
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: .96 })
}

// Position is the centre of the supporting face in metres, facing +Z.
export function speaker(g: T.Group, design: Design, [x, y, z]: XYZ, state: Condition) {
  const { width, height, tint } = designs[design]
  const fabric = new T.PlaneGeometry(width, height)
  const uv = fabric.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * width / .02, uv.getY(i) * height / .02)
  const backing = new T.Mesh(fabric, cloth ??= weave())
  backing.position.set(x, y, z + .00025)
  const cover = new T.Mesh(grille(design), casing(tint, state))
  cover.position.set(x, y, z + .00085)
  g.add(backing, cover)
}
