import { about, tag } from '../../../../../engine/tag'
import * as T from 'three'
import { box, glow, random, rod } from '../../../../../engine/objects'
import { enamel } from '../../../../../components/signs/enamel'
import { aged } from '../../../../../materials/oxidation'
import { wallFinish } from '../../../../../materials/wall-finish'
import { scan } from '../../../../../materials/scans'
import { firstY, hall, nextFlight } from './plan'
import { roof, sideWall, centerWall } from './ascent'

const { start: east, end: west, tread, rise, steps } = nextFlight
const count = steps / 2
const mid = (west + east) / 2
const [mouth, south] = hall
const turn = mouth - count * tread
const north = turn - 1.3
const shell = .12
const spine = centerWall
const pitch = steps * rise
const thickness = .21

function wornStep(width: number, seed: number) {
  const segments = 20
  const geometry = new T.BoxGeometry(width, thickness, tread, segments, 4, 4)
  const { position, normal, uv } = geometry.attributes
  const rng = random(seed)
  const center = .34 + rng() * .32
  const patch = Array.from({ length: segments + 1 }, () => rng())
  const colors = new Float32Array(position.count * 3)
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const across = x / width + .5
    const column = Math.round(across * segments)
    const grain = patch[column]
    const ends = T.MathUtils.smoothstep(Math.min(across, 1 - across), 0, .16)
    const traffic = ends * Math.exp(-((across - center) ** 2) / .085)
    const down = Math.round((.5 - position.getY(i) / thickness) * 4)
    const back = Math.round((.5 - position.getZ(i) / tread) * 4)
    const y = -[0, .018, .045, .12, thickness][down]
    const z = -[0, .024, .07, .15, tread][back]
    const chip = ends * Math.max(0, grain - .56) / .44
    const nose = back === 0 ? Math.max(0, 1 + y / .048) : 0
    const loss = nose * (.002 + .005 * traffic + .026 * chip)
    position.setXYZ(i, x, y - loss * .6, z - loss)

    const top = normal.getY(i) > .5
    uv.setXY(i, x / 1.5 + seed * .071, (top ? -z : y) / 1.5 + seed * .113)
    const shade = top
      ? 1.04 + .34 * traffic + .09 * grain - .19 * chip * nose
      : .96 + .12 * grain + nose * (.09 * traffic + .48 * chip)
    colors.set([shade, shade * .97, shade * .91], 3 * i)
  }
  geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}

export function stairCore(g: T.Group, concrete: T.Material) {
  const first = g.children.length
  const step = new T.MeshStandardMaterial({
    ...scan('concrete_floor_worn_001'),
    vertexColors: true,
    roughness: .88,
    normalScale: new T.Vector2(.46, .46),
  })
  const paint = wallFinish('stairs',57,'#c6bba8',.6)
  const lime = paint
  const rail = aged('#785342')
  const metal = '#44504b'
  const tube = glow('#ecffdb', 1.1)
  const base = firstY - thickness
  const cap = roof.y + pitch - thickness

  function span(a: number, b: number, c: number, d: number,
    low: number, high: number, finish: T.Material) {
    box(g, [(a+b)/2, (low+high)/2, (c+d)/2], [b-a, high-low, d-c], finish)
  }

  function lamp(y: number, z: number) {
    const ceiling = y + pitch - thickness
    about(g, 'home-core-lamp', () => { box(g, [mid, ceiling-.062, z], [1.04, .124, .13], metal)
    rod(g, [mid-.47, ceiling-.14, z], [mid+.47, ceiling-.14, z], .026, tube) })
  }

  function flight(a: number, b: number, y: number, direction: number) {
    const z = direction < 0 ? mouth : turn
    const wallX = direction < 0 ? b : a
    const railX = wallX + direction * .11
    for (let i = 0; i < count; i++) {
      const h = y + (i+1)*rise
      const edge = z + direction*i*tread
      const mesh = new T.Mesh(wornStep(b-a, Math.round(h * 3931)), step)
      mesh.position.set((a+b)/2, h, edge)
      mesh.rotation.y = direction < 0 ? 0 : Math.PI
      g.add(tag(mesh, 'home-core-steps'))
      if (i % 3 === 0)
        tag(rod(g, [wallX,h+.79,edge], [railX,h+.79,edge], .016, rail), 'home-core-rail')
    }
    tag(rod(g, [railX,y+.79+rise,z], [railX,y+.79+(count+1)*rise,z+direction*count*tread], .033, rail), 'home-core-rail')
  }

  span(west, east, north-shell, north, base, cap, paint)
  span(west, east, south, south+shell, base, cap, lime)
  span(west, west+sideWall, north, mouth, base, cap, paint)
  span(east-sideWall, east, north, mouth, base, cap, paint)
  span(mid-spine, mid+spine, turn, mouth, base, cap, lime)
  span(west, east, north-shell, south+shell, cap, cap+.17, concrete)

  // Close the unused half of the stairwell at the lowest and highest stops.
  span(west+sideWall, mid-spine, mouth-.12, mouth, base, firstY+pitch-thickness, paint)
  span(mid+spine, east-sideWall, mouth-.12, mouth, roof.y-thickness, cap, paint)
  for (let level = 0; level <= 5; level++) {
    const y = firstY + level * pitch
    const exitWest = level === 1 || level === 5
    const entryEast = level < 5
    const left = exitWest ? west : west + shell
    const right = entryEast ? east : east - shell
    span(left, right, mouth, south, y-thickness, y, concrete)
    if (!exitWest) span(west, left, mouth, south, y-thickness, y+pitch-thickness, lime)
    if (!entryEast) span(right, east, mouth, south, y-thickness, y+pitch-thickness, lime)
    const label = enamel(level === 5 ? 'R / F' : (level+1)+' / F', .48, .22, '#d2c4a2', '#34413d', .54)
    label.position.set(mid, y+1.62, south-.012)
    label.rotation.y = Math.PI
    g.add(tag(label, 'home-floor-number'))
    lamp(y, (mouth+south)/2)
    if (level === 5) break
    const half = y + count * rise
    flight(mid+spine, east-sideWall, y, -1)
    flight(west+sideWall, mid-spine, half, 1)
    span(west+sideWall, east-sideWall, north, turn, half-thickness, half, concrete)
    lamp(half, (north+turn)/2)
    if (level === 4) {
      about(g, 'home-core-lamp', () => { for (const x of [mid-.38, mid+.38])
        rod(g, [x,half+pitch-thickness,(north+turn)/2], [x,cap,(north+turn)/2], .012, metal) })
    }
    const h = half+.79+rise
    about(g, 'home-core-rail', () => { 
    rod(g, [west+sideWall, h, turn], [west+sideWall+.11, h, turn], .016, rail)
    rod(g, [east-sideWall, h, turn], [east-sideWall-.11, h, turn], .016, rail)
    rod(g, [west+sideWall+.11,h,north+.1], [east-sideWall-.11,h,north+.1], .033, rail)
    for (const x of [west+sideWall+.11, east-sideWall-.11])
      rod(g, [x,h,north+.1], [x,h,turn], .033, rail) })
  }
  for (const part of g.children.slice(first)) part.userData.doc ??= 'home-core-walls'
}
