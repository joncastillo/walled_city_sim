import * as T from 'three'
import { stairTread } from '../../../../../../components/props/ground'
import { random, rod } from '../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { aged } from '../../../../../../materials/oxidation'
import { wallFinish } from '../../../../../../materials/wall-finish'
import { tier } from '../../../../../../../engine/quality'
import { entryGoing, floorY, lot, stair } from '../../plan'
import { wellDoor } from '../../lightwell'
import { streetEdge, streetNosing } from './entry-nosing'
import { streetMosaic } from './entry-mosaic'

// P38 shows small tiles, grooved nosings, a rendered stair cheek and a
// painted rail with bent steel infill. The colours and exact run are inferred.
const { tread, landing, turn, divide } = stair
const first = floorY(1), rise = (floorY(2) - first) / 16

// Keep the structural boxes and their second UV set for the floor light maps.
// Borrow the shared stair finish without laying another face on the concrete.
function mosaic() {
  const map = canvasMap(1024, 1024, c => {
    const r = random(8031)
    c.fillStyle = '#80796a'
    c.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 4; i++) {
      const skins = stairTread(1.05, tread, .18, i)
      for (const [j, h] of [152, 102].entries()) {
        const image = (skins.children[j] as T.Mesh<T.PlaneGeometry, T.MeshStandardMaterial>).material.map!.image
        c.filter = j ? 'saturate(56%) contrast(60%) brightness(89%)' : 'saturate(62%) contrast(82%) brightness(123%)'
        c.drawImage(image, 0, 256 * i + j * 153, 512, h)
      }
      c.filter = 'none'
      // A darker band at the tile joints and at the edge against each wall.
      const soil = c.createLinearGradient(0, 0, 512, 0)
      for (const x of [0, 1]) soil.addColorStop(x, '#221d1999')
      for (const x of [.18, .82]) soil.addColorStop(x, '#291a1200')
      c.fillStyle = soil
      c.fillRect(0, i * 256, 512, 256)
      for (let j = 0; j < 34; j++) for (let k = 0; k < 5; k++) {
        c.fillStyle = r() > .56 ? '#201b1237' : '#dacba802'
        c.fillRect(j * 512 / 34, i * 256 + 153 + k * 20.4, 14, 19)
      }
      // The tread lip loses chips where shoes catch the edge.
      for (let k = 0; k < 70; k++) {
        c.fillStyle = k % 3 ? '#59493385' : '#d4c4a979'
        c.fillRect(r() * 512, 256 * i + 148 + r() * 6, 1 + r() * 9, 1 + r() * 4)
      }
    }
    // A continuous landing with a two-course border.
    const colors = ['#a59e8a', '#aea58f', '#978d7d', '#b3ab95', '#848475']
    for (let i = 0; i < 48; i++) for (let j = 0; j < 66; j++) {
      const edge = Math.min(i, j, 47 - i, 65 - j)
      c.fillStyle = edge === 1 ? '#574b3f' : colors[Math.floor(r() * colors.length)]
      c.fillRect(518 + i * 10.4, 10 + j * 12.6, 9.5, 11.6)
    }
    // The exposed underside of the neighbouring flight is rough cement.
    c.fillStyle = '#706d65'
    c.fillRect(515, 850, 509, 174)
    for (let i = 0; i < 11000; i++) {
      c.fillStyle = r() < .5 ? '#261f1b3d' : '#dbcaaa33'
      c.fillRect(515 + r() * 509, 850 + r() * 174, 1 + 2 * r(), 1 + 2 * r())
    }
    for (let i = 0; i < 420; i++) {
      const x = 538 + r() * 469, y = r() * 1024
      const mark = c.createRadialGradient(x, y, 0, x, y, 11 + r() * 55)
      mark.addColorStop(0, i % 4 ? '#3e37252b' : '#deccb127')
      mark.addColorStop(1, '#312a2100')
      c.fillStyle = mark
      c.fillRect(Math.max(x - 66, 515), y - 66, 132, 132)
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .46, roughness: .64 })
}

export function entryFinish(details: T.Group) {
  const tiles = mosaic()
  let edgeStone: T.MeshStandardMaterial | undefined, streetTiles: T.MeshStandardMaterial | undefined
  let bullnose: T.MeshStandardMaterial | undefined
  let returnEdge: T.MeshStandardMaterial | undefined
  return (step: T.Mesh, direction: -1 | 0 | 1, i = 0, street = false) => {
    const { position: p, normal, uv } = step.geometry.attributes
    const { width, height, depth } = (step.geometry as T.BoxGeometry).parameters
    if (!street) for (let j = 0; j < p.count; j++) {
      const x = p.getX(j) / width, z = p.getZ(j) / depth, y = .5 - p.getY(j) / height
      let u = 518 + (x + .5) * 499, v = 10 + (z + .5) * 830
      if (direction && (normal.getY(j) > .5 || normal.getX(j) === direction)) {
        u = 2 + (.5 + (i % 2 ? z : -z)) * 508
        v = 256 * (i % 4) + (normal.getY(j) > .5 ? 2 + (.5 + direction * x) * 148 : 155 + y * 97)
      } else if (direction || normal.getY(j) < .5) {
        u = 520 + (z + .5) * 490
        v = 860 + (normal.getY(j) < -.5 ? x + .5 : y) * 152
      }
      uv.setXY(j, u / 1024, 1 - v / 1024)
    }
    step.material = street ? (streetTiles ??= streetMosaic(tiles.map!)) : tiles
    if (direction) {
      const profile = street ? streetNosing(step.geometry as T.BoxGeometry, i) : nosing(depth, i, direction < 0)
      const finish = street ? (edgeStone ??= streetEdge())
        : direction < 0 ? (bullnose ??= stoneLip()) : (returnEdge ??= stoneLip(9159))
      const lip = new T.Mesh(profile, finish)
      lip.position.set(direction * width / 2, height / 2, 0)
      if (direction < 0) lip.rotation.y = Math.PI
      lip.position.add(step.position)
      details.add(lip)
    }
  }
}

function stoneLip(seed = 9154) {
  const r = random(seed)
  const map = canvasMap(768, 256, c => {
    for (let i = 0; i < 8; i++) {
      const row = i * 32
      const wash = c.createLinearGradient(0, row, 0, row + 32)
      wash.addColorStop(0, '#a1967c')
      wash.addColorStop(.42, '#92836e')
      wash.addColorStop(1, '#5a5247')
      c.fillStyle = wash
      c.fillRect(0, row, 768, 32)
      for (let k = 0; k < 6; k++) {
        const centre = 86 + r() * 600
        for (let j = 0; j < 5; j++) {
          const x = centre + 22 * r(), y = row + 1 + 6 * r()
          c.fillStyle = '#322c2084'
          c.beginPath()
          c.ellipse(x, y, .55 + r() * 2, .75 + r(), r(), 0, Math.PI * 2)
          c.fill()
          c.fillStyle = '#f3deb688'
          c.fillRect(x, y + 1, .7 + r() * 2.1, .9)
        }
      }
      if (seed === 9159) {
        for (let k = 0; k < 24; k++) {
          const x = 157 + r() * 424
          c.fillStyle = k % 3 ? '#3f302539' : '#eee1c74c'
          c.fillRect(x, row + 4 + 11 * r(), 1 + r() * 19, .4 + r())
        }
      }
      for (let j = 0; j < 4700; j++) {
        c.fillStyle = r() < .55 ? '#342d2122' : '#f5e8d425'
        c.fillRect(r() * 768, row + r() * 31, .7 + r(), .5 + r())
      }
    }
  })
  const roughnessMap = canvasMap(768, 256, c => {
    c.fillStyle = '#ededed'
    c.fillRect(0, 0, 768, 256)
    for (let row = 0; row < 256; row += 32) {
      const x = 374 + (r() - .5) * 104
      c.save()
      c.translate(x, row + 9)
      c.scale(23, 1)
      const path = c.createRadialGradient(0, 0, 1, 0, 0, 13)
      path.addColorStop(0, '#626262')
      path.addColorStop(1, '#ededed00')
      c.fillStyle = path
      c.fillRect(-14, -9, 28, 25)
      c.restore()
    }
  })
  roughnessMap.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .21, roughnessMap, roughness: seed === 9159 ? .56 : .62, vertexColors: true })
}

// Round over the exposed tile lip. It butts against the riser and stays
// below the tread plane. Worn edges expose lighter aggregate beneath.
function nosing(width: number, seed: number, ascending: boolean) {
  const r = random((ascending ? 7413 : 7469) + seed * 67)
  const points: number[] = [], colors: number[] = [], faces: number[] = []
  const tex: number[] = []
  const cuts = tier === 'low' ? 8 : 64
  const profile = Array.from({ length: 9 }, (_, j) => {
    const a = Math.PI * j / 8
    return [Math.sin(a), .009 * (Math.cos(a) - 1)]
  })
  const stride = profile.length
  for (let i = 0; i <= cuts; i++) {
    const z = width * (i / cuts - .5), chip = r() < .18 ? r() : 0
    const projection = .009 - chip * .0022
    const tone = .76 + r() * .34 + chip * .31
    for (const [j, [u, v]] of profile.entries()) {
      tex.push(i / cuts, 1 - (32 * seed + 1 + 30 * j / (stride - 1)) / 256)
      points.push(projection * u, v, z)
      const wear = v > -.011 ? Math.exp(-(((i / cuts - .5) / .29) ** 2)) : 0
      colors.push(tone + .09 * wear, tone + .12 * wear, tone + .18 * wear)
    }
    if (i) for (let k = i * stride; k < i * stride + stride - 1; k++) faces.push(k - stride, k, k + 1, k - stride, k + 1, k - stride + 1)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  return geo
}

// Make a continuous enamel grip with a smooth crown polished by hands.
// The straight lengths and bends share a tangent, including the wall returns.
export function grip(group: T.Group, points: number[][], bend = false) {
  const curve = new T.CatmullRomCurve3(points.map(([x,y,z]) => new T.Vector3(x,y,z)))
  const geo = new T.TubeGeometry(curve, points.length * (tier === 'low' ? 4 : 8), .023, tier === 'low' ? 8 : 16)
  const { normal, uv } = geo.attributes
  const length = curve.getLength()
  const color = new T.BufferAttribute(new Float32Array(normal.count * 3), 3)
  for (let i = 0; i < normal.count; i++) {
    const distance = uv.getX(i) * length
    const top = T.MathUtils.smoothstep(normal.getY(i), .16, .83)
    const shine = top * (.74 + .19 * Math.sin(23 * distance) + .07 * Math.sin(87 * distance))
    color.setXYZ(i, .68 + .52 * shine, .71 + .72 * shine, .69 + .64 * shine)
    uv.setXY(i, distance / .77, uv.getY(i) * .19)
  }
  geo.setAttribute('color', color)
  const paint = (aged('#913921') as T.MeshStandardMaterial).clone()
  paint.normalScale.set(.11, .11)
  paint.vertexColors = true
  paint.roughness = .51
  paint.metalness = .18
  if (bend) {
    // Keep the straight runs and their original end rings. Add samples
    // only around the tight turn above the first floor landing.
    const { tubularSegments: count, radialSegments: sides } = geo.parameters
    const start = Math.floor(count * .29), end = Math.ceil(count * .46)
    const subdivisions = 5
    const stride = sides + 1, steps = (end - start) * subdivisions
    const elbow = new T.BufferGeometry()
    const positions: number[] = [], normals: number[] = [], colors: number[] = []
    const coords: number[] = [], faces: number[] = []
    for (let ring = 0; ring <= steps; ring++) {
      const sample = start + ring / subdivisions, base = Math.floor(sample)
      const t = sample / count, centre = curve.getPointAt(t), tangent = curve.getTangentAt(t)
      for (let j = 0; j < stride; j++) {
        const i = base * stride + j, f = sample - base
        const n = new T.Vector3().fromBufferAttribute(normal, i)
        const pos = new T.Vector3().fromBufferAttribute(geo.attributes.position, i)
        const c = new T.Vector3().fromBufferAttribute(color, i)
        if (f) {
          n.lerp(new T.Vector3().fromBufferAttribute(normal, i + stride), f)
          n.projectOnPlane(tangent).normalize()
          pos.copy(centre).addScaledVector(n, .023)
          c.lerp(new T.Vector3().fromBufferAttribute(color, i + stride), f)
        }
        positions.push(pos.x, pos.y, pos.z)
        normals.push(n.x, n.y, n.z)
        const fade = Math.sin(Math.PI * ring / steps) ** 2
        const wear = fade * Math.max(0, n.y + .12) ** 3 * (.6 + .27 * Math.sin(42 * t) + .26 * Math.cos(416 * t))
        colors.push(c.x + .16 * wear, c.y + 1.18 * wear, c.z + .91 * wear)
        coords.push(t * length / .77, T.MathUtils.lerp(uv.getY(i), .1 + n.y * .072, fade))
        if (ring && j) {
          const d = ring * stride + j, b = d - stride
          faces.push(b - 1, d - 1, b, d - 1, d, b)
        }
      }
    }
    elbow.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    elbow.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
    elbow.setAttribute('uv', new T.Float32BufferAttribute(coords, 2))
    elbow.setIndex(faces)
    const tint = new T.Float32BufferAttribute(colors, 3)
    elbow.setAttribute('color', tint)
    const indices = Array.from(geo.index!.array)
    indices.splice(start * sides * 6, (end - start) * sides * 6)
    // The upper run ends at the first ring of the landing bend.
    const run = new T.BufferGeometry()
    for (const [name, attr] of Object.entries(geo.attributes)) {
      run.setAttribute(name, new T.BufferAttribute(attr.array.slice(0, (start + 1) * stride * attr.itemSize), attr.itemSize))
    }
    run.setIndex(indices.splice(0, start * sides * 6))
    geo.setIndex(indices)
    const surface = run.attributes
    for (let i = 0; i < surface.position.count; i++) {
      const u = Math.floor(i / stride) / start, fade = Math.sin(Math.PI * u)
      const top = Math.max(0, surface.normal.getY(i))
      const polish = fade * top ** 3 * (.7 + .3 * Math.sin(27 * u) + .17 * Math.cos(51 * u))
      const old = surface.uv.getY(i)
      surface.uv.setY(i, old + fade * (.64 * u + .05 * Math.sin(32 * u) + old * 1.27))
      const c = surface.color
      c.setXYZ(i, c.getX(i) + .21 * polish, c.getY(i) + .95 * polish, c.getZ(i) + .81 * polish)
    }
    const enamel = paint.clone()
    enamel.roughness = .59
    enamel.normalScale.set(.063, .063)
    const rail = new T.Mesh(run, enamel)
    rail.name = 'Ascending grip'
    group.add(rail)
    const finish = paint.clone()
    finish.roughness = .6
    finish.normalScale.set(.064, .064)
    const mesh = new T.Mesh(elbow, finish)
    mesh.name = 'Landing grip'
    group.add(mesh)
  }
  group.add(new T.Mesh(geo, paint))
}

export function entranceRail(g: T.Group) {
  const steel = aged('#473e32')
  const start = wellDoor.from - .09, z = lot.south - .081
  const height = (x: number) => .9 + (stair.foot - x) * first / (16 * entryGoing)
  // Return both cut ends into the wall instead of leaving an open pipe.
  grip(g, [
    [start + .056, height(start) - .038, lot.south],
    [start + .045, height(start) - .03, z + .025],
    [start, height(start), z],
    [start - .15, height(start - .15), z],
    [landing + .15, height(landing + .15), z],
    [landing, height(landing), z],
    [landing - .06, height(landing) + .023, z + .02],
    [landing - .08, height(landing) + .023, lot.south],
  ])
  for (const [x, y] of [[start + .056, height(start) - .038], [landing - .08, height(landing) + .023]]) {
    rod(g, [x, y, lot.south - .011], [x, y, lot.south], .036, steel, 16)
  }
  for (let i = 0; i < 5; i++) {
    const x = start - .11 + (landing - start + .22) * i / 4, y = height(x)
    const bracket = new T.Group()
    bracket.position.set(x, y - .085, z)
    rod(bracket, [0, 0, .073], [0, 0, .081], .045, steel, 12)
    rod(bracket, [0, 0, .073], [0, 0, 0], .012, steel, 8)
    rod(bracket, [0, 0, 0], [0, .083, 0], .012, steel, 8)
    for (const s of [-1, 1]) rod(bracket, [s * .028, 0, .069], [s * .028, 0, .073], .006, steel, 6)
    const slope = first / (16 * entryGoing)
    rod(bracket, [-.034, .067 + slope * .034, 0], [.034, .067 - slope * .034, 0], .014, steel, 12)
    g.add(bracket)
  }
}

// The cheek closes the open side between the street flight and the stair
// rising from 1/F. It stays inside the same 100 mm strip as the divider.
export function landingGuard() {
  const group = new T.Group()
  const wall = new T.Shape()
  wall.moveTo(landing, 0)
  for (let i = 0; i < 8; i++) {
    const y = first + (i + 1) * rise + (i === 7 ? 0 : .05)
    wall.lineTo(landing + i * tread, y)
    wall.lineTo(landing + (i + 1) * tread, y)
  }
  wall.lineTo(turn, 0)
  wall.closePath()
  const spine = new T.ExtrudeGeometry(wall, { depth: .1, bevelEnabled: false })
  spine.translate(0, 0, divide - .05)
  group.add(new T.Mesh(spine, wallFinish('stairs', 83, '#d9cebd', .9)))
  const steel = aged('#453e34')
  const z = divide - .08
  const h = (x: number) => first + .9 + (x - landing) * rise / tread
  const post = (i: number) => landing + (i + .5) * tread

  // P38 shows staggered diagonal returns between the straight uprights.
  const infill = (steel as T.MeshStandardMaterial).clone()
  infill.roughness = .6
  infill.metalness = .24
  infill.normalScale.set(.24, .24)
  for (const [a, b] of [[0, 3], [3, 7]]) {
    const left = post(a), right = post(b)
    rod(group, [left, h(left) - .64, z], [right, h(right) - .64, z], .009, steel, 6)
    for (let i = a; i < b; i++) {
      const x = post(i), end = post(i + 1), mid = (x + end) / 2
      if (i !== a) {
        const vertical = rod(group, [x, h(x) - .64, z], [x, h(x), z], .009, infill, 10)
        const uv = vertical.geometry.attributes.uv
        for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) * 2 + .137 * i, uv.getY(j) * 1.8 + .213 * i)
      }
      const at = (s: number, drop: number) => new T.Vector3(s, h(s) - drop, z)
      const line = new T.CurvePath<T.Vector3>()
      const lower = at(mid, .55), upper = at(mid, .14)
      const corner = at(mid, .151), tip = at(mid + .01, .14)
      const toe = at(mid - .01, .55), heel = at(mid, .539)
      line.add(new T.LineCurve3(at(x, .55), toe))
      line.add(new T.QuadraticBezierCurve3(toe, lower, heel))
      line.add(new T.LineCurve3(heel, corner))
      line.add(new T.QuadraticBezierCurve3(corner, upper, tip))
      line.add(new T.LineCurve3(tip, at(end, .14)))
      const bar = new T.TubeGeometry(line, tier === 'low' ? 32 : 80, .006, tier === 'low' ? 6 : 10)
      const uv = bar.attributes.uv
      for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) * 1.82 + .13 * i, uv.getY(j) * .135 + .257 * i)
      const piece = new T.Mesh(bar, infill)
      piece.name = 'Stair infill'
      group.add(piece)
    }
  }
  // One polished grip over both flights. The bend wraps around the
  // cheek into the downhill run without a cut end above the landing.
  const down = divide + .086
  const lower = (x:number) => first+.9-(x-landing)*first/(stair.foot-landing)
  const points = [
    [turn, h(turn), z], [landing+.32,h(landing+.32),z],
    [landing+.12,h(landing+.12),z], [landing,h(landing)+.02,z],
    [landing-.093,h(landing)+.002,divide-.062],
    [landing-.137,h(landing)-.018,divide],
    [landing-.092,h(landing)-.042,divide+.065],
    [landing,lower(landing)-.058,down],
    [landing+.14,lower(landing+.14),down],
    [landing+.44,lower(landing+.44),down],
    [stair.foot-.19,lower(stair.foot-.19),down],
    [stair.foot-.11,lower(stair.foot-.11),down],
    [stair.foot-.071,.92,down-.012],
    [stair.foot-.06,.88,divide+.046],
  ]
  // Saddle weld around each upright where it meets the sloping pipe.
  for (const i of [0, 3, 7]) {
    const x = post(i)
    const line = Array.from({ length: 16 }, (_, j) => {
      const a = j * Math.PI / 8, dx = .018 * Math.cos(a), dz = .018 * Math.sin(a)
      const depth = Math.sqrt(.023 ** 2 - dz ** 2) * Math.hypot(1, rise / tread)
      return new T.Vector3(x + dx, h(x + dx) - depth, z + dz)
    })
    const seam = new T.CatmullRomCurve3(line, true)
    group.add(new T.Mesh(new T.TubeGeometry(seam, 16, .0038, 6, true), steel))
  }
  grip(group, points, true)
  for (let i=0;i<16;i+=2) {
    const x=landing+(i+.5)*entryGoing
    const y=first*(16-i)/16
    rod(group,[x,y,down],[x,lower(x)-(i===0?.015:0),down],.013,steel,8)
    rod(group,[x,y,down],[x,y+.038,down],.023,steel,10)
  }
  return group
}

// The sections show flights carried on a continuous raking waist. Keep the
// thin timber extension open on its existing steel stringers.
export function concreteFlight(g: T.Group, y: number, h: number, finish: T.Material) {
  const run = turn - landing
  for (const returning of [false, true]) {
    const start = returning ? divide + .05 : stair.inner + .06
    const end = returning ? lot.south : divide - .05
    const a = returning ? y + h : y, b = y + h / 2
    const shape = new T.Shape()
    shape.moveTo(0, a - .008)
    shape.lineTo(run, b - .008)
    shape.lineTo(run, b - .22)
    shape.lineTo(0, a - .22)
    shape.closePath()
    const waist = new T.ExtrudeGeometry(shape, {depth: end - start - .004, bevelEnabled: false})
    waist.translate(landing, 0, start + .002)
    g.add(new T.Mesh(waist, finish))
  }
}

// P38. Return rails meet over each landing. Keep the return between the
// two runs, clear of the walking line. The old rods ended in mid-air.
export function landingRails(g: T.Group, y: number, h: number, firstRun: boolean, finalRun: boolean) {
  const steel = aged('#4c463e')
  const firstZ = divide - .08, backZ = divide + .08
  const mid = y + .9 + h / 2, top = y + .9 + h
  const points = [
    [turn - .13, mid - .13 * rise / tread, firstZ],
    [turn, mid, firstZ], [turn + .05, mid, divide - .055],
    [turn + .064, mid, divide], [turn + .05, mid, divide + .055],
    [turn, mid, backZ], [turn - .13, mid + .13 * rise / tread, backZ],
    [landing + .14, top - .14 * rise / tread, backZ], [landing, top, backZ],
  ]
  if (!firstRun) points.unshift([landing, y + .9, firstZ], [landing + .13, y + .9 + .13 * rise / tread, firstZ])
  if (finalRun) {
    points.push([landing - .05, top - .04, backZ], [landing - .06, top - .18, backZ])
    rod(g, [landing - .06, top - .9, backZ], [landing - .06, top - .17, backZ], .018, steel, 8)
  } else points.push([landing - .055, top, divide + .05], [landing - .07, top, divide],
    [landing - .055, top, divide - .05], [landing, top, firstZ])
  grip(g, firstRun ? points.slice(1) : points)
  rod(g, [turn + .064, mid - .9, divide], [turn + .064, mid, divide], .022, steel, 10)
  for (const z of [firstZ, backZ]) {
    if (firstRun && z === firstZ) continue
    const at = (x: number) => mid + (turn - x) * (z === backZ ? rise : -rise) / tread
    const left = landing + tread / 2, right = turn - tread / 2
    rod(g, [left, at(left) - .62, z], [right, at(right) - .62, z], .012, steel, 8)
    for (let i = 1; i < 7; i++) {
      if (i === 3) continue
      const x = left + i * tread
      rod(g, [x, at(x) - .62, z], [x, at(x), z], .009, steel, 6)
    }
  }
}
