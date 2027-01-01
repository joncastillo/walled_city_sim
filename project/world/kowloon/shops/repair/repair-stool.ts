import * as T from 'three'
import { cushionAt, stoolCushion } from '../../../../components/props/stool'
import { random, type XYZ } from '../../../../../engine/objects'
import { fine } from '../../../../materials/fine'
import { canvasMap } from '../../../../materials/canvas-map'
import { repairFrame } from './repair-stool-wear'

// The repairer's stool before the bench: the shared padded stool, its vinyl split and taped up, the foam
// showing, a duster left on it and a leg once mended with a wired splint. Stall frame. Inferred from the trade.
const x = 3.2, z = -4.38, height = .52, radius = .165

export function repairStool(g: T.Group) {
  const r = random(2741)
  const seat = new T.Group()
  seat.position.set(x, 0, z)
  seat.rotation.y = .5
  repairFrame(seat, height, radius)
  seat.add(vinyl())
  g.add(seat)
  split(g, r)
  // Two crossed lengths of parcel tape over an older tear.
  tape(g, [.084, -.043], -.5, .08, .0009, r)
  tape(g, [.087, -.045], .7, .064, .0018, r)
  duster(g, [-.058, -.068], r)
}

// Lay the grain across the seat so it does not pinch to a point in the middle.
function vinyl() {
  const r = random(481)
  const cover = canvasMap(512, 512, c => {
    c.fillStyle = '#ddd6cb'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 32000; i++) {
      c.fillStyle = r() < .55 ? 'rgba(68,38,22,.17)' : 'rgba(255,247,220,.36)'
      c.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r())
    }
    // Short scuffs where the cover stretches over the rim.
    for (let i = 0; i < 160; i++) {
      const a = r() * Math.PI * 2, d = 180 + r() * 70
      c.strokeStyle = r() < .4 ? 'rgba(255,239,201,.44)' : 'rgba(59,32,22,.3)'
      c.lineWidth = .5 + r()
      c.beginPath()
      c.arc(256, 256, d, a, a + .005 + r() ** 3 * .14)
      c.stroke()
    }
  })
  const seat = stoolCushion(height, radius, cover)
  const { position, uv } = seat.geometry.attributes
  // Measure down the rolled edge as well as across the top. A flat projection
  // stretches the grain on the vertical face and reverses it below the roll.
  const rings = seat.geometry.parameters.points
  const distance = rings.map(() => 0)
  for (let j = rings.length - 2; j > 0; j--) {
    distance[j] = distance[j + 1] + rings[j].distanceTo(rings[j + 1])
  }
  for (let i = 0; i < position.count; i++) {
    const dx = position.getX(i), dz = position.getZ(i)
    const scale = distance[i % rings.length] / ((Math.hypot(dx, dz) || 1) * 2.65 * radius)
    uv.setXY(i, .5 + dx * scale, .5 - dz * scale)
  }
  // Keep the shared leather scans at their original scale for other props.
  const material = seat.material
  if (material.normalMap && material.roughnessMap) {
    material.normalMap = material.normalMap.clone()
    material.roughnessMap = material.roughnessMap.clone()
    material.normalMap.repeat.set(2, 2)
    material.roughnessMap.repeat.set(2, 2)
  }
  seat.material.roughness = .68
  return seat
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
  const grain = canvasMap(128, 128, c => {
    const r = random(930)
    c.fillStyle = '#e4ddce'
    c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 3200; i++) {
      c.fillStyle = r() < .5 ? 'rgba(80,51,26,.28)' : 'rgba(255,251,238,.48)'
      c.fillRect(r() * 128, r() * 128, 1, 1 + r() * 2)
    }
  })
  const soft = { vertexColors: true, roughness: 1, side: T.DoubleSide }
  return {
    foam: new T.MeshStandardMaterial({ ...soft, map: grain }),
    tape: new T.MeshStandardMaterial({ map: grain, vertexColors: true, roughness: .34, side: T.DoubleSide }),
    cloth: new T.MeshStandardMaterial({ ...soft, map: fine('tape') }),
  }
}
const finishes = () => made ??= makeFinishes()

// The split runs across the front of the cushion: a ragged gape, dark under its lips, with yellowed foam within.
function split(g: T.Group, r: () => number) {
  const steps = 36
  const line = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps, swell = Math.sin(t * Math.PI)
    return { dx: -.085 + t * .105, dz: .045 + Math.sin(t * 15) * .002 + (r() - .5) * .003,
      near: swell * (.007 + r() * .004), far: swell * (.008 + r() * .005), swell }
  })
  // One continuous relief from curled backing through the foam to the flatter near lip.
  const dark = new T.Color('#2a0f09'), foam = new T.Color('#c39955')
  const backing = new T.Color('#b3765d'), lip = new T.Color('#732b20')
  g.add(sheet(steps, 12, (u, v) => {
    const p = line[Math.round(u * steps)]
    const curl = v === 1 / 12 ? .0045 : v === 11 / 12 ? .0018 : 0
    const crumb = v > .2 && v < .8 ? .0006 + r() ** 2 * .0022 : 0
    return onSeat(p.dx, p.dz - p.far + v * (p.far + p.near), .00065 + p.swell * (curl + crumb))
  }, (_, v) => {
    if (v < .15) return v === 0 ? lip : backing
    if (v > .85) return lip
    return dark.clone().lerp(foam, Math.sin((v - 1 / 6) * Math.PI * 1.5) ** 2 * (.52 + r() * .48))
  }, finishes().foam, [1.2, .25]))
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
  // Turn the hem up in the same mesh so it follows the creases around the rim.
  const border = (u: number, v: number) => Math.min(u, v, 1 - u, 1 - v) < .025
  const place = (u: number, v: number): XYZ => {
    const draw = 1 - folds(u, v) * 5, a = (u - .5) * wide * draw, b = (v - .5) * deep * draw
    return onSeat(cx + a * cos - b * sin, cz + a * sin + b * cos, .0028 + folds(u, v) + (border(u, v) ? .0016 : 0))
  }
  const cloth = new T.Color('#9a8652'), soil = new T.Color('#43382a')
  // Dirt gathers in the creases and where it has wiped the bench.
  g.add(sheet(48, 44, place, (u, v) => {
    if (border(u, v)) return cloth.clone().lerp(soil, .52 + r() * .18)
    const smear = Math.max(0, 1 - Math.hypot(u - .68, v - .35) * 2.6)
    return cloth.clone().lerp(soil, Math.min(.85, smear * .8 + (.008 - folds(u, v)) * 28 + r() * .12))
  }, f.cloth, [wide / .03, deep / .03]))
}
