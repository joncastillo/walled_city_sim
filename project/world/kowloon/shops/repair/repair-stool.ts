import * as T from 'three'
import { cushionAt, stool } from '../../../../components/props/stool'
import { random, wire, type XYZ } from '../../../../../engine/objects'
import { fine } from '../../../../materials/fine'
import { reclaimed } from '../../../../materials/reclaimed'
import { floorShade, legSplint, wornTimber } from './repair-stool-wear'

// The repairer's stool before the bench: the shared padded stool, its vinyl split and taped up, the foam
// showing, a duster left on it and a leg once mended with a wired splint. Stall frame. Inferred from the trade.
const x = 3.2, z = -4.38, height = .52, radius = .165

export function repairStool(g: T.Group) {
  const r = random(2741)
  const seat = stool(reclaimed(3), height, radius)
  seat.position.set(x, 0, z)
  seat.rotation.y = .5
  wornTimber(seat, height, radius)
  legSplint(seat, height, radius)
  floorShade(seat, radius)
  g.add(seat)
  split(g, r)
  // Two crossed lengths of parcel tape over an older tear.
  tape(g, [.066, -.05], -.5, .08, .0009, r)
  tape(g, [.069, -.052], .7, .064, .0018, r)
  duster(g, [-.045, -.075], r)
}

// A point 'lift' metres off the vinyl, dx and dz metres over the seat from its middle.
function onSeat(dx: number, dz: number, lift: number): XYZ {
  const along = Math.hypot(dx, dz), { out, y, normal } = cushionAt(radius, along)
  const reach = (out + normal[0] * lift) / (along || 1)
  return [x + dx * reach, height + y + normal[1] * lift, z + dz * reach]
}

// A sheet laid over the seat. 'place' gives each point for u and v in 0..1; 'tone' its colour.
function sheet(across: number, down: number, place: (u: number, v: number) => XYZ, tone: (u: number, v: number) => T.Color,
  material: T.Material, tile: [number, number]) {
  const points: number[] = [], colors: number[] = [], uvs: number[] = [], index: number[] = []
  for (let i = 0; i <= across; i++) for (let j = 0; j <= down; j++) {
    const u = i / across, v = j / down
    points.push(...place(u, v))
    colors.push(...tone(u, v).toArray())
    uvs.push(u * tile[0], v * tile[1])
    if (i === across || j === down) continue
    const a = i * (down + 1) + j, b = a + down + 1
    index.push(a, a + 1, b, a + 1, b + 1, b)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, material)
}

let made: ReturnType<typeof makeFinishes> | undefined
function makeFinishes() {
  const soft = { vertexColors: true, roughness: 1, side: T.DoubleSide }
  return {
    foam: new T.MeshStandardMaterial({ ...soft, map: fine('paper') }),
    tufts: ['#a8884a', '#8c6c34'].map(color => new T.MeshStandardMaterial({ color, roughness: 1, flatShading: true })),
    lip: new T.MeshStandardMaterial({ color: '#6d2a20', roughness: .7 }),
    torn: new T.MeshStandardMaterial({ color: '#a4604c', roughness: .85 }),
    tape: new T.MeshStandardMaterial({ map: fine('paper'), vertexColors: true, roughness: .34, side: T.DoubleSide }),
    cloth: new T.MeshStandardMaterial({ ...soft, map: fine('tape') }),
    hem: new T.MeshStandardMaterial({ color: '#77653e', roughness: 1 }),
  }
}
const finishes = () => made ??= makeFinishes()

// The split runs across the front of the cushion: a ragged gape, dark under its lips, with yellowed foam within.
function split(g: T.Group, r: () => number) {
  const steps = 16, f = finishes()
  const line = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps, swell = Math.sin(t * Math.PI)
    return { dx: -.085 + t * .105, dz: .045 + (r() - .5) * .007, near: swell * (.008 + r() * .006), far: swell * (.008 + r() * .006) }
  })
  const dark = new T.Color('#2a0f09'), foam = new T.Color('#b08e4c')
  g.add(sheet(steps, 4, (u, v) => {
    const p = line[Math.round(u * steps)]
    return onSeat(p.dx, p.dz - p.far + v * (p.far + p.near), .0008)
  }, (_, v) => dark.clone().lerp(foam, Math.sin(v * Math.PI) ** 2 * (.55 + r() * .45)), f.foam, [1.2, .25]))
  // The near lip lies flat; the far one curls up and shows the pale cloth backing.
  wire(g, line.map(p => onSeat(p.dx, p.dz + p.near, .0011)), .0012, f.lip)
  wire(g, line.map((p, i) => onSeat(p.dx, p.dz - p.far, .0016 + Math.sin(i / steps * Math.PI) * .0022)), .0012, f.torn)
  // Crumbling foam pushes up out of the gape.
  for (let i = 0; i < 46; i++) {
    const p = line[1 + Math.floor(r() * (steps - 1))], size = .0012 + r() * .0022
    const tuft = new T.Mesh(new T.IcosahedronGeometry(size, 0), f.tufts[i % 2])
    tuft.position.set(...onSeat(p.dx + (r() - .5) * .007, p.dz + (r() - .5) * (p.near + p.far) * .6, .001))
    tuft.scale.y = .6
    tuft.rotation.set(r() * 3, r() * 3, r() * 3)
    g.add(tuft)
  }
}

// A torn length of brown tape pressed to the vinyl: creased, grimed along its edges and lifting at one end.
function tape(g: T.Group, [cx, cz]: [number, number], turn: number, long: number, lift: number, r: () => number) {
  const wide = .024, cos = Math.cos(turn), sin = Math.sin(turn), kraft = new T.Color('#96784a'), grime = new T.Color('#4a3820')
  // Each end is torn across, not cut.
  const ragged = [0, 1].map(() => Array.from({ length: 7 }, () => (r() - .5) * .006))
  g.add(sheet(14, 6, (u, v) => {
    let a = (u - .5) * long
    if (u === 0 || u === 1) a += ragged[u][Math.round(v * 6)]
    const b = (v - .5) * wide, peel = Math.max(0, u - .84) * .03 * v
    return onSeat(cx + a * cos - b * sin, cz + a * sin + b * cos, lift + Math.abs(Math.sin(u * 23 + v * 4)) * .0005 + peel)
  }, (u, v) => kraft.clone().lerp(grime, Math.abs(v - .5) ** 2 * 2.4 + r() * .18 + (u > .86 ? .25 : 0)),
  finishes().tape, [long / .09, wide / .09]))
}

// A duster flung down on the back of the seat, rumpled, one corner hanging over the edge.
function duster(g: T.Group, [cx, cz]: [number, number], r: () => number) {
  const wide = .15, deep = .14, cos = Math.cos(-.5), sin = Math.sin(-.5), f = finishes()
  const folds = (u: number, v: number) => Math.abs(Math.sin(u * 9 + v * 5)) * .007 + Math.abs(Math.sin(v * 11 - u * 4)) * .004
  const place = (u: number, v: number): XYZ => {
    const draw = 1 - folds(u, v) * 5, a = (u - .5) * wide * draw, b = (v - .5) * deep * draw
    return onSeat(cx + a * cos - b * sin, cz + a * sin + b * cos, .0032 + folds(u, v))
  }
  const cloth = new T.Color('#9a8652'), soil = new T.Color('#43382a')
  // Dirt gathers in the creases and where it has wiped the bench.
  g.add(sheet(24, 22, place, (u, v) => {
    const smear = Math.max(0, 1 - Math.hypot(u - .68, v - .35) * 2.6)
    return cloth.clone().lerp(soil, Math.min(.85, smear * .8 + (.008 - folds(u, v)) * 28 + r() * .12))
  }, f.cloth, [wide / .03, deep / .03]))
  // The stitched hem gives the edge its thickness.
  const edge = Array.from({ length: 49 }, (_, i) => {
    const s = i % 48 / 12, t = s % 1
    const [u, v] = [[t, 0], [1, t], [1 - t, 1], [0, 1 - t]][Math.floor(s)]
    return place(u, v)
  })
  wire(g, edge, .0011, f.hem)
}
