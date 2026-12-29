import * as T from 'three'
import { random, rod, wire } from '../../../../../engine/objects'
import { stoneFinish } from '../../../../components/props/worn-stone'
import { wallFinish } from '../../../../materials/wall-finish'
import { aged } from '../../../../materials/oxidation'

// P09 stair study, surfaces-12. The hidden run and dimensions are provisional.
// Metres from the wall face, looking into -Z from the lane.
export const stairOpening = { half: .44, height: 2.2 }
const { half, height } = stairOpening
const sill = .095, rise = .155, going = .22, count = 7
const depth = (count + 1) * going
const top = sill + count * rise

// One continuous skin from the paving to the last tread. Each pair of rows
// shares its edge with the next strip, including the chips in the nosing.
function flight(o: T.Group) {
  const r = random(483), columns = 64
  const positions: number[] = [], uv: number[] = [], colors: number[] = [], indices: number[] = []
  const row = (distance: number, y: number, tone: number, wear: number, chips: number[]) => {
    const first = positions.length / 3
    for (let j = 0; j <= columns; j++) {
      const x = half * (2 * j / columns - 1)
      const track = Math.exp(-((x / .226) ** 2))
      const chip = chips[j] * wear
      const dip = wear * (.011 * track + .0015 * Math.sin(x * 63 + y * 12))
      const d = distance + chip
      const h = y - dip - chip * .65
      positions.push(x, h, -d)
      uv.push((x + half) / .56, (h + d) / .56)
      const edge = Math.abs(x / half) ** 8
      const value = tone * (1 - .48 * edge + .3 * track * wear) * (1 - .58 * d / depth)
      colors.push(value, value, value)
      if (first && j) {
        const b = first + j, a = b - columns - 1
        indices.push(a - 1, a, b, a - 1, b, b - 1)
      }
    }
  }
  const chips = new Array<number>(columns + 1).fill(0)
  row(0, .001, .26, 0, chips)
  for (let i = 0; i <= count; i++) {
    const d = i * going, h = sill + i * rise
    chips.fill(0)
    for (let k = 0; k < 5; k++) {
      const at = 2 + Math.floor(r() * (columns - 4))
      const bite = .003 + r() ** 2 * .014
      for (let j = -2; j <= 2; j++) chips[at + j] = Math.max(chips[at + j], bite * (1 - .42 * Math.abs(j)))
    }
    row(d, h - .046, .48, 0, chips)
    row(d, h - .016, .56, .7, chips)
    row(d + .005, h - .005, .94, 1, chips)
    row(d + .018, h, 1.12, 1, chips)
    row(d + .075, h, .87, .55, chips)
    row(d + going - .022, h, .64, 0, chips)
    row(d + going, h, .32, 0, chips)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const stone = stoneFinish('#908575', .62).clone()
  stone.vertexColors = true
  stone.roughnessMap = stone.map
  o.add(new T.Mesh(geometry, stone))
}

function handrail(o: T.Group) {
  const iron = aged('#584637')
  const grip = iron.clone() as T.MeshStandardMaterial
  grip.color.set('#d5c5ad')
  grip.roughness = .43
  grip.metalness = .55
  const x = half - .085, radius = .017
  const level = (d: number) => sill + .78 + d * rise / going
  rod(o, [x, level(.08), -.08], [x, level(depth - .1), .1 - depth], radius, grip, 16)
  for (const d of [.18, .84, 1.5]) {
    const y = level(d)
    rod(o, [half - .012, y, -d], [half - .001, y, -d], .034, iron, 16)
    rod(o, [x + radius, y, -d], [half - .013, y, -d], .009, iron)
    for (const dy of [-.022, .022]) {
      rod(o, [half - .017, y + dy, -d], [half - .0125, y + dy, -d], .005, iron, 6)
    }
  }
}

export function threshold(o: T.Group) {
  flight(o)
  handrail(o)
  // wallFinish already replaces the map shader. Keep the lane weather pass off these materials.
  function lining(kind: 'stairs' | 'cement', seed: number, tint: string, exposure: number) {
    const finish = wallFinish(kind, seed, tint, exposure)
    finish.userData.weathered = true
    return finish
  }
  // The head clears the wall thickness before rising into the well.
  const crown = 2.59, lip = .16
  for (const side of [-1, 1]) {
    const shape = new T.Shape()
    shape.moveTo(0, 0)
    shape.lineTo(depth, 0)
    shape.lineTo(depth, crown)
    shape.lineTo(lip, height)
    shape.lineTo(0, height)
    const geo = new T.ShapeGeometry(shape)
    geo.rotateY(Math.PI / 2)
    geo.translate(side * half, 0, 0)
    const plaster = lining('stairs', 481 + side, side < 0 ? '#82866b' : '#978876', .7)
    if (side > 0) plaster.side = T.BackSide
    o.add(new T.Mesh(geo, plaster))
  }
  const head = lining('cement', 487, '#655e51', .62)
  const soffit = new T.Mesh(new T.PlaneGeometry(2 * half, lip), head)
  soffit.rotation.x = Math.PI / 2
  soffit.position.set(0, height, -lip / 2)
  o.add(soffit)
  const slope = new T.Mesh(new T.PlaneGeometry(2 * half, Math.hypot(depth - lip, crown - height)), head)
  slope.rotation.x = Math.PI / 2 + Math.atan2(crown - height, depth - lip)
  slope.position.set(0, (height + crown) / 2, -(depth + lip) / 2)
  o.add(slope)
  const rear = new T.Mesh(new T.PlaneGeometry(2 * half, crown - top), lining('stairs', 472, '#53483e', .42))
  rear.position.set(0, (top + crown) / 2, -depth)
  o.add(rear)
  const pipe = aged('#918772')
  rod(o, [-half + .001, 2, -.12], [half - .001, 2, -.12], .026, pipe, 14)
  wire(o, [[-half + .002, 2.095, -.09], [-.14, 2.045, -.09], [half - .002, 2.09, -.09]], .006, '#40382e')
}
