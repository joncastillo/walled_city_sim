import { girardCells, girardFloors } from './girard-floors'
import { centreBlock, centreBlockCells } from './centre-block'
import { rightSigns } from './right-signs'
import { study5Edges, study5Taken } from './study5'
import { study5Upper, study5UpperCells } from './study5-upper'
import { counter as grocer } from '../../../shops/grocer'
import { counter as clinic } from '../../../shops/clinic'
import { counter as herbs } from '../../../shops/herbalist'
import { about, tag } from '../../../../../../engine/tag'
import * as T from 'three'
import { dryingPole } from '../../../../../components/architecture/cage-balcony/drying-pole'
import { cageFronts } from '../../../../../components/architecture/cage-balcony'
import { tier } from '../../../../../../engine/quality'
import { weather } from '../../../../../materials/weathering'
import { box, light, random, rod, wire } from '../../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'
import { wallFinish } from '../../../../../materials/wall-finish'
import { canvasMap, worn } from '../../../../../materials/surfaces'
import { hungTube } from '../../../../../components/household/hung-tube'
import { shopCounter } from '../../../../../components/retail/shop-counter'
import { plankShelf } from '../../../../../components/retail/plank-shelf'
import { shopBackwall, terrazzoFloor } from '../../../../../components/architecture/shop-recess'
import { tinShed } from '../../../../../components/architecture/tin-shed'
import { yagiAerial } from '../../../../../components/electrical/yagi-aerial'
import { openShop } from '../../../shops/shared/open-shop'
import { bayCenter, bayWidth, businesses, gateHalfWidth, goodsFront, road, beamY, floorsAbove, roofTop } from './plan'
import { dentalWindow } from './dentist'
import { frontageSigns } from './signs'
import { gooseLamps } from '../../../../../components/signs/shop-emblems'
import { doorMat, priceSlips, tubeFittings, wallSwitch } from './shop-bits'
import { hungUpright, siuBoard } from '../../../studies/shops/signboards'
import { goodsSpill } from '../../../studies/shops/spill'
import { roadPieces, takenCells } from '../../kwong-ming/walls-pieces'
import { clinicSigns } from './clinic-signs'
import { u01Boards, u01Covers } from '../../../north-block/road-u01-boards'
import { roadUnits } from './unit-numbers'
import { city4Boards, city4Covers } from './city4-boards'
import { signBand } from './sign-band'
import { roofline } from '../../../north-block/road-roofline'
import { upperDressing } from '../../../north-block/road-upper-dressing'
import { study5Cells, study5Front } from './study5-front'
import { grilleBays, grilleFront, study5Fronts } from './study5-fronts'

// Each building was put up and painted on its own: cream, pale green, faded pink, blue-grey and ochre among the greys.
const wallColors = ['#8f9a86', '#c2a88c', '#c7bb9c', '#7f919c', '#b29a6c', '#b59087', '#a8a596']
let awningFinish: T.MeshStandardMaterial | undefined
// Rust runs down the sheet from the fixing rows, with soot held at the wall and lip.
function awningSheet() {
  return awningFinish ??= new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.68, metalness: 0.24,
    map: canvasMap(512, 256, c => {
      const r = random(4471)
      c.fillStyle = '#e9e6de'
      c.fillRect(0, 0, 512, 256)
      for (let i = 0; i < 150; i++) {
        const x = r() * 512, y = [4, 118, 236][i % 3] + r() * 8, long = 12 + r() * 90, wide = 1 + r() * 5
        const run = c.createLinearGradient(0, y, 0, y + long)
        run.addColorStop(0, i % 4 ? '#8a4a22d0' : '#4a2a18e0')
        run.addColorStop(1, '#8a4a2200')
        c.fillStyle = run
        c.fillRect(x, y, wide, long)
      }
      for (let i = 0; i < 2600; i++) {
        c.fillStyle = r() < .6 ? '#2d281e50' : '#ffffff40'
        c.fillRect(r() * 512, r() * 256, 1 + r() * 3, 1 + r() * 3)
      }
      for (const y of [0, 226]) {
        c.fillStyle = '#2a241a55'
        c.fillRect(0, y, 512, 30)
      }
      c.fillStyle = '#3b332a'
      for (let x = 8; x < 512; x += 36) for (const y of [8, 122, 240]) c.fillRect(x, y, 5, 5)
    }) })
}

// Floors above the ground floor: 10 to 14 storeys in all. No record gives each building, so these are inferred.

const counters = { grocer, clinic, herbs }

export function frontage(g: T.Group) {
  const lime = worn('plaster', 14)
  const cement = wallFinish('cement', 61, '#a19b8c')
  const shutter = worn('shutter', 35)
  const metal = aged('#5e5849')
  const renders = wallColors.map((tint, i) => wallFinish(i % 2 ? 'cement' : 'exterior', 80 + i * 7, tint))
  const sign = frontageSigns(g)
  const r = random(212)
  const low = tier === 'low'
  const fronts = cageFronts({ low })
  const cells: { x: number, y: number, z: number, bay: number, level: number }[] = []
  const pierFaces: number[] = []
  for (const side of [-1, 1]) {
    for (let bay = 0; bay < 5; bay++) {
      const i = bay + (side === 1 ? 5 : 0)
      const x = bayCenter(i)
      const tenant = businesses.find(b => b.bay === i)
      const finish = i % 4 === 2 ? lime : cement
      const bayStart = g.children.length
      const face = [0.09, 0.01, 0.23, 0.12, 0.26][bay]
      const beam = beamY(i)
      const closed = !tenant && (i === 1 || i === 3 || i === 8)
      shopBay(g, x, face, bayWidth, beam, i, finish, closed ? shutter : undefined)
      if (!closed && !tenant) {
        const batten = hungTube(1.22, .55, 1.01)
        batten.position.set(x - 0.32, 2.38, face + 0.43)
        batten.rotation.y = Math.PI / 2
        g.add(tag(batten, 'road-shop-tube'))
        const flies = tubeFittings(i + 1)
        flies.position.set(x + .5, 2.45, face + .34)
        const toggle = wallSwitch(2.45)
        toggle.position.set(x + bayWidth / 2 - .26, 0, face - .01)
        g.add(tag(flies, 'road-shop-tube'), tag(toggle, 'road-shop-tube'))
        const tube = light(g, [x - .32, 2.30, face + .43], '#e4efff', 9, 4)
        tube.userData.tube = { span: [0, 0, 1.22], radius: .019 }
        tube.userData.power = 9
        if (i === 0 || i === 6)
          light(g, [x, 1.95, face + .14], '#ffdb9e', 3.1, 3.1)
      }
      // The cycle shop's board left with it for South Street.
      // The shop's own board hangs out past the balcony brackets and above the folding shade, as in the road photos.
      const out = face - (i % 4 ? .84 + (i % 3) * .29 : .9) - .14, hang = Math.max(2.83, beam - .12)
      const size = 0.87 + r() * 0.34
      // The dentist's board over the dental window (P47) takes this place; its draw of the run is kept.
      if (i === 5) {
        const board = siuBoard()
        gooseLamps(board, 1.5, .8)
        hung(g, board, 'road-sign-siu', x - 0.17, hang + .05, out, Math.PI)
        // P47's two upright boards hang out above it, one higher than the other, seen along the pavement.
        for (const [kind, wide, tall, dx, y] of [['siu', .42, 1.42, -1.27, 4.55], ['tse', .38, 1.3, .62, 4.9]] as const) {
          const z = -1.95 - (kind === 'siu' ? .25 : 0)
          hung(g, hungUpright(kind, wide, tall, face + .06 - z), 'road-sign-siu', x + dx, y, z, Math.PI / 2)
        }
      }
      // An untenanted bay's invented board gives way where the boards copied from the photographs hang.
      else if (tenant || !(u01Covers(x) || city4Covers(x))) sign(tenant?.sign ?? (i === 1 ? 20 : i < 6 ? 6 + i : 18 + i - 6), x - 0.17, hang, out, size, false)
      if (i === 5 || tenant || !(u01Covers(x) || city4Covers(x))) for (const dx of [-.62, .28]) rod(g, [x + dx, hang + .25, out + .05], [x + dx, hang + .25, face], .018, metal)
      if (i % 4 !== 0)
        about(g, 'road-awning', () => { canopy(g, x - 0.06, beam - 0.50, face, bayWidth - 0.27, i) })

      const storeys = floorsAbove[i]
      for (let level = 0; level < storeys; level++) {
        const y = beam + level * 2.72
        const z = face + (level > 2 ? 0.24 : 0) + 0.06 - (i === 2 || i === 3 ? .34 : 0)
        about(g, 'road-walled-city-block', () => { box(g, [x, y + 1.36, z + 0.40], [bayWidth - 0.015, 2.72, 0.8], level < 3 ? finish : renders[(i * 3 + (level > 7 ? 2 : 0)) % renders.length])
          box(g, [x, y + .04, z - .03], [bayWidth - .03, .12, .066], cement)
          box(g, [x, y - .032, z - .016], [bayWidth - .05, .024, .034], '#2c2a25') })
        cells.push({ x, y, z, bay: i, level })
      }
      const roof = roofTop(i)
      const back = 5.2 + bay * .13
      const front = face + .413 + i * .001
      box(g, [x, (beam + roof) / 2, (front + back) / 2],
        [bayWidth + .018, roof - beam - .02, back - front], finish)
      box(g, [x, (beam + 2.48) / 2, 2.261], [bayWidth - .019, beam - 2.44, 4.08], finish)
      const returnDepth = 4.32, returnCenter = 2.23
      pierFaces[i] = Math.min(face, returnCenter - returnDepth / 2)
      for (const s of [-1, 1])
        box(g, [x + s * (bayWidth / 2 - .083), 1.24, returnCenter], [.157, 2.494, returnDepth], finish)
      box(g, [x, 1.24, 3.92], [bayWidth - .034, 2.5, .24], finish)
      const shed = tinShed(1.03 + r() * 0.48, .9, .95, i + 3)
      shed.position.set(x - bayWidth * 0.18, roof, face + 0.95)
      g.add(tag(shed, 'road-roof-shed'))
      if (i % 3 !== 2) {
        const aerial = yagiAerial(1.6 + (i % 4) * .2, i + 1)
        aerial.position.set(x + 0.62, roof, face + 0.5)
        g.add(tag(aerial, 'road-roof-aerial'))
      }
      about(g, 'road-drainpipe', () => { downpipe(g, x + bayWidth * 0.47, beam + 4.4, face - 0.042, i) })
      if (bay < 4) {
        // Slung above the fan cage where it stands, so the line does not cross its front.
        const lift = i >= 6 && i <= 8 ? .8 : 0
        about(g, 'road-front-wires', () => { frontWires(g, x, side, beam + 1.84 + lift, face, i, metal) })
      }
      for (const part of g.children.slice(bayStart)) part.userData.doc ??= 'road-walled-city-block'
    }
  }
  clinicSigns(g)
  roadUnits(g, pierFaces)
  const faces = [0.09, 0.01, 0.23, 0.12, 0.26]
  const wallAt = (x: number) => Math.abs(x) < gateHalfWidth || Math.abs(x) > road.frontEast ? null : faces[Math.min(4, Math.floor((Math.abs(x) - gateHalfWidth) / bayWidth))]
  study5Upper(g)
  u01Boards(g, wallAt)
  signBand(g, wallAt, city4Boards(g, wallAt))
  study5Fronts(g)
  // The floors read from Girard's photograph (public/references/study-5.jpg). Merges have dropped these calls twice:
  // without them the reserved cells are blank wall.
  girardFloors(g, cells)
  study5Edges(g)
  cages(g, fronts, cells, low)
  upperDressing(g, cells, low, new Set([...study5Cells, ...girardCells, ...study5UpperCells, ...centreBlockCells]))
  // The beige block of study-5 on the eastern bay: its wall is that bay's storey wall above the second floor.
  centreBlock(g, faces[4] + .3, level => beamY(9) + level * 2.72)
  stock(g)
  roadPieces(g, cells)
  roofline(g, cells, low)
  // Last, so that each piece can be checked against everything else already hung among the boards. An arm ends on
  // the shop front below the beam and on the storey wall, which stands proud of it, above.
  rightSigns(g, (x, y) => {
    const face = wallAt(x)
    if (face == null) return null
    const beam = beamY((x > 0 ? 5 : 0) + Math.min(4, Math.floor((Math.abs(x) - gateHalfWidth) / bayWidth)))
    return face + (y < beam ? 0 : y < beam + 3 * 2.72 ? .06 : .3)
  })
  // Leave the passage open to the sky between the shop rows.
  for (const side of [-1, 1]) {
    about(g, 'road-walled-city-block', () => { box(g, [side * (road.frontEast + .06), 17.3, 3.2], [.24, 34.64, 6.3], cement) })
    about(g, 'road-shop-floor', () => { box(g, [side * 11, -.09, 2.3], [20, .16, 4.6], cement) })
  }
}

function shopBay(g: T.Group, x: number, z: number, w: number, height: number,
  i: number, wall: T.Material, shutter?: T.Material) {
  const width = w - 0.38
  const sill = 2.48
  const trim = ['#665648', '#54625c', '#8c6d45', '#7e4534'][i % 4]
  box(g, [x, (height + sill) / 2, z + 0.22], [w, height - sill, 0.44], wall)
  for (const s of [-1, 1]) {
    box(g, [x + s * (w + width) / 4, sill / 2, z + 0.39], [0.19, sill, 0.78], wall)
    box(g, [x + s * width * 0.48, sill / 2, z - 0.035], [0.08, sill, 0.07], trim)
  }
  const tenant = businesses.find(b => b.bay === i)
  if (tenant) return openShop(g, x, counters[tenant.id], z)
  if (shutter && grilleBays.has(i)) return grilleFront(g, x, z, width, i)
  if (shutter) tag(box(g, [x, 1.24, z + 0.105], [width - 0.06, 2.46, 0.12], shutter), 'road-closed-shutter')
  else {
    const rear = shopBackwall(width - .06, i)
    rear.position.set(x, 0, z + .85)
    g.add(tag(rear, 'road-shop-backwall'))
  }
  if (shutter) return about(g, 'road-closed-shutter', () => { shutterFittings(g, x, z, width, shutter, i) })
  about(g, 'road-shop-floor', () => { box(g, [x, -0.035, (z + 0.83) / 2], [width - 0.012, 0.07, z + 0.83], terrazzoFloor(width - 0.012, z + 0.83, i + 1))
    box(g, [x, .006, z + .01], [width - .16, .016, .1], aged('#6d6250'))
    const mat = doorMat(i + 1)
    mat.position.set(x + .2, .002, z + .25)
    g.add(mat) })
  if (i === 5) return dentalWindow(g, x, z)
  if (i % 2 === 0) {
    const counter = shopCounter(1.35, .56, i + 1)
    counter.position.set(x - 0.51, 0, z + 0.30)
    g.add(tag(counter, 'road-shop-counter'))
  }
  const run = width - .52
  const shelves = plankShelf(run, [{ y: .68, kind: 'paper', stack: 2 }, { y: 1.16, kind: 'tins', stack: 2 }, { y: 1.62, kind: i % 3 ? 'boxes' : 'flat', stack: 3 }], .25, i + 1)
  shelves.position.set(x + 0.10 + run / 2, 0, z + 0.845)
  shelves.rotation.y = Math.PI
  g.add(tag(shelves, 'road-shop-shelves'))
  g.add(tag(priceSlips(x + .1, x + .1 + run, [.68, 1.16, 1.62], z + .845 - .25, i + 1), 'road-shop-shelves'))
}

function canopy(g: T.Group, x: number, y: number, z: number, w: number, i: number) {
  const awning = new T.Group()
  const paint = new T.Color(['#596d57', '#9b956f', '#416460', '#727b7b', '#866347'][i % 5])
  const exposed = new T.Color(i % 2 ? '#89877a' : '#776049')
  awning.position.set(x, y, z)
  awning.rotation.x = -0.19 - (i % 4) * 0.053
  g.add(awning)
  const depth = 0.84 + (i % 3) * 0.29
  const r = random(271 + i * 37)
  const positions: number[] = []
  const colors: number[] = []
  const indices: number[] = []
  const uvs: number[] = []
  const lip: [number, number, number][] = []
  const pitch = i % 2 ? 0.105 : 0.082
  const steps = Math.round(w / pitch) * 4
  const shade = new T.Color()
  // Rust runs down some ribs from the wall fixing, drawn apart so the folds stay as they were.
  const stain = random(911 + i * 13), rust = new T.Color('#6e3f22')
  let run = 0
  let panelWear = 0
  // Each column runs from the wall to the folded, uneven drip edge.
  for (let j = 0; j <= steps; j++) {
    if (j % 24 === 0) panelWear = r() * 0.45
    const xx = w * (j / steps - 0.5)
    const rib = Math.cos(j * Math.PI / 2) * 0.013
    const edge = depth - 0.026 + 0.014 * Math.sin(xx * 6 + i) - r() * 0.018
    const drop = 0.08 + (i % 3) * 0.048 + 0.023 * Math.sin(xx * 4 - i) + r() * 0.013
    positions.push(xx, rib, 0, xx, rib, -edge, xx, rib - drop, -edge + 0.015)
    uvs.push(xx / 1.6, 1, xx / 1.6, .12, xx / 1.6, 0)
    if (j % 8 === 0) lip.push([xx, rib - .018, -edge + .05])
    shade.copy(paint).lerp(exposed, panelWear).multiplyScalar(0.91 + r() * 0.13)
    run = stain() < .05 ? .5 + stain() * .4 : run * .72
    shade.lerp(rust, run)
    colors.push(shade.r, shade.g, shade.b)
    shade.lerp(exposed, 0.21)
    colors.push(shade.r, shade.g, shade.b)
    shade.lerp(exposed, r() * 0.48).multiplyScalar(0.83)
    colors.push(shade.r, shade.g, shade.b)
    if (j === 0) continue
    const a = (j - 1) * 3
    indices.push(a, a + 3, a + 1, a + 1, a + 3, a + 4,
      a + 1, a + 4, a + 2, a + 2, a + 4, a + 5)
  }
  const sheet = new T.BufferGeometry()
  sheet.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  sheet.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  sheet.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  sheet.setIndex(indices)
  sheet.computeVertexNormals()
  awning.add(new T.Mesh(sheet, awningSheet()))
  // A welded frame under the sheet: wall angle, front rail, side arms and braced struts.
  const iron = aged('#665a49')
  box(awning, [0, .03, -.014], [w + .03, .055, .028], iron)
  wire(awning, lip, .016, iron)
  for (const dx of [-w * .46, -w * .16, w * .16, w * .46]) {
    rod(awning, [dx, -.022, -.02], [dx, -.022, -depth + .09], .014, iron, 8)
    box(awning, [dx, -.03, -.012], [.06, .09, .018], iron)
  }
  const tilt = awning.rotation.x
  for (const dx of [-w * 0.46, w * 0.46]) {
    const reach = depth * .82
    rod(g, [x + dx, y - .34, z - .015], [x + dx, y + Math.sin(tilt) * reach - .03, z - Math.cos(tilt) * reach], .016, iron, 8)
    box(g, [x + dx, y - .34, z - .012], [.07, .1, .022], iron)
  }
}

function hung(g: T.Group, board: T.Group, id: string, x: number, y: number, z: number, yaw: number) {
  board.position.set(x, y, z)
  board.rotation.y = yaw
  g.add(tag(board, id))
}

// P07: the provisions shop's stock, out on the pavement in front of the bay west of the gate.
function stock(g: T.Group) {
  const goods = goodsSpill()
  goods.position.set(goodsFront.x, 0, goodsFront.z)
  goods.rotation.y = Math.PI
  g.add(tag(goods, 'road-shop-goods'))
}

// The flat front goes up first, then the cages households hung on it, kept clear of the signs and their irons.
function cages(g: T.Group, fronts: ReturnType<typeof cageFronts>, cells: { x: number, y: number, z: number, bay: number, level: number }[], low: boolean) {
  g.updateMatrixWorld(true)
  const signs = g.children.filter(o => o.userData.hung || String(o.userData.doc ?? '').startsWith('road-sign')).map(o => new T.Box3().setFromObject(o))
  for (const { x, y, z, bay, level } of cells) {
    if (takenCells.has(bay + ':' + level) || study5Cells.has(bay + ':' + level) || girardCells.has(bay + ':' + level) || study5UpperCells.has(bay + ':' + level) || centreBlockCells.has(bay + ':' + level)) continue
    const seed = bay * 977 + level * 131 + 5, pick = random(seed)
    for (let i = 0; i < 3; i++) pick()
    // The widest stretch of this floor that no sign or bracket reaches into.
    // Most households built out over the pipes to meet their neighbour; on some floors the stack is left clear.
    const meets = random(seed + 977)
    for (let i = 0; i < 3; i++) meets()
    // Where a photographed piece takes one end of the cell, the household has the rest.
    let west = x - bayWidth / 2, east = x + bayWidth / 2
    const claim = study5Taken.get(bay + ':' + level)
    if (claim) {
      if (claim[0] > west) east = Math.min(east, claim[0])
      else west = Math.max(west, claim[1])
      if (east - west < 1.15) continue
    }
    const wide = east - west, mid = (west + east) / 2
    let spans: [number, number][] = [[west + (meets() < .65 ? .07 : .46), east - .02]]
    const depth = level < 3 ? .66 : .8
    for (const s of signs) {
      if (s.max.y < y - .45 || s.min.y > y + 2.66 || s.max.z < z - depth - .28 || s.min.z > z) continue
      spans = spans.flatMap(([a, b]) => ([[a, Math.min(b, s.min.x - .06)], [Math.max(a, s.max.x + .06), b]] as [number, number][]).filter(([c, d]) => d - c > .2))
    }
    let [from, to] = spans.sort((a, b) => b[1] - b[0] - (a[1] - a[0]))[0] ?? [0, 0]
    const roll = pick()
    // One bay in seven never built out, and some households managed only a small one.
    const caged = (bay === 2 || bay === 3 ? level % 4 !== 3 : roll > .13) && to - from >= 1.15
    if (caged && roll < .2 && to - from > 2.1) { const small = (to - from) * (.6 + pick() * .2); if (pick() < .5) to = from + small; else from = to - small }
    const span = { x: mid, y, wall: z, width: wide - .02, seed }
    // A narrowed flat has room for a door only: two windows would run into each other.
    if (!caged) { fronts.facade(span, { door: !!claim }); continue }
    const centre = (from + to) / 2 - mid, room = to - from
    // The door opens onto the balcony wherever that stretch is.
    const doorAt = Math.max(-1, Math.min(1, (centre + (pick() - .5) * (room - 1)) / (wide / 2 - .55)))
    fronts.facade(span, { door: true, doorAt })
    // blue6, floor 2 bay B. The cell and the individual pieces of washing are inferred.
    if (bay === 1 && level === 2 && !low) {
      fronts.cage(from, to, y, z, seed + 3, depth, undefined, (x, floor, front, width) => {
        const pole = dryingPole(width)
        pole.position.set(x, floor + 1.78, front)
        pole.rotation.y = Math.PI
        about(g, 'road-front-washing', () => { g.add(pole) })
      })
    } else fronts.cage(from, to, y, z, seed + 3, depth)
  }
  // Pipes and cables climb each building's left edge, and its roof has a rail, aerials and what people put up there.
  for (const side of [-1, 1]) for (let bay = 0; bay < 5; bay++) {
    const i = bay + (side === 1 ? 5 : 0), x = side * (gateHalfWidth + (bay + .5) * bayWidth)
    const own = cells.filter(c => c.bay === i)
    own.forEach((c, n) => fronts.pipes(c.x - bayWidth / 2 + .09, c.y, c.z, 2.72, i * 53 + 7, own[n - 1]?.z))
    const top = own[own.length - 1]
    fronts.roof(x, top.y + 2.72, top.z, bayWidth - .06, i * 61 + 13)
  }
  // Washing strung across the narrow gap over the passage, and on poles from its side walls.
  for (const c of cells) {
    if (c.level < 1 || (c.bay !== 0 && c.bay !== 5)) continue
    const way = c.bay === 0 ? 1 : -1, edge = way * -(gateHalfWidth + .006), seed = c.level * 89 + c.bay
    if (c.bay === 0) {
      fronts.strung([-gateHalfWidth, c.y + 1.9, c.z + .25 + (c.level % 3) * .2], [gateHalfWidth, c.y + 1.5 + (c.level % 4) * .25, c.z + .3], seed)
      // A second line further in, on most floors.
      if (c.level % 3) fronts.strung([-gateHalfWidth, c.y + .9 + (c.level % 2) * .4, c.z + 1.3], [gateHalfWidth, c.y + 1.1, c.z + 1.6 + (c.level % 2) * .5], seed + 7)
    }
    if ((c.level + c.bay) % 3 !== 0) fronts.bracket(edge, c.y + 1.2 + (c.level % 3) * .3, c.z + .2 + (c.level % 2) * .3, way, seed + 3)
  }
  // Short links between neighbouring buildings, where no sign hangs.
  for (const side of [-1, 1]) for (const [bay, level] of [[1.5, 6], [3.5, 8]] as const) {
    // The rusted riser of girard-floors.ts stands where the link between bays 6 and 7 would go.
    if (side === 1 && bay === 1.5) continue
    const x = side * (gateHalfWidth + (bay + .5) * bayWidth), cell = cells.find(c => c.level === level && Math.abs(c.x - x) < bayWidth)!
    const box3 = new T.Box3(new T.Vector3(x - .7, cell.y, cell.z - 1), new T.Vector3(x + .7, cell.y + 2.2, cell.z))
    if (!signs.some(s => s.intersectsBox(box3))) fronts.link(x, cell.y, cell.z, 1.2, bay * 41 + level)
  }
  const group = fronts.build()
  if (!low) weather(group, { grime: .85, wet: .3 })
  g.add(group)
}

// Rolled steel slats in side guides under a hood, pulled down and padlocked to a floor staple.
function shutterFittings(g: T.Group, x: number, z: number, w: number, steel: T.Material, i: number) {
  const iron = aged('#565349'), face = z + .045
  for (let y = .2; y < 2.3; y += .074) rod(g, [x - w / 2 + .06, y, face + .006], [x + w / 2 - .06, y, face + .006], .019, steel, 8)
  for (const s of [-1, 1]) {
    box(g, [x + s * (w / 2 - .045), 1.2, face - .025], [.07, 2.4, .07], iron)
    for (let y = .25; y < 2.3; y += .5) rod(g, [x + s * (w / 2 - .045), y, face - .06], [x + s * (w / 2 - .045), y, face - .068], .011, iron, 8)
  }
  box(g, [x, 2.385, face - .06], [w + .02, .186, .15], iron)
  rod(g, [x - w / 2, 2.3, face - .1], [x + w / 2, 2.3, face - .1], .028, iron, 10)
  // The stiff bottom bar with its two lift handles, hasps and padlock.
  box(g, [x, .12, face - .018], [w - .12, .115, .05], iron)
  box(g, [x, .03, face - .012], [w - .14, .06, .03], '#22211c')
  for (const s of [-1, 1]) {
    wire(g, [[x + s * .5 - .07, .14, face - .045], [x + s * .5 - .05, .14, face - .085], [x + s * .5 + .05, .14, face - .085], [x + s * .5 + .07, .14, face - .045]], .009, iron)
    box(g, [x + s * (w / 2 - .17), .11, face - .048], [.11, .045, .012], iron)
  }
  box(g, [x + w / 2 - .19, .058, face - .07], [.075, .085, .035], '#a8863f')
  wire(g, [[x + w / 2 - .215, .095, face - .07], [x + w / 2 - .21, .135, face - .065], [x + w / 2 - .17, .135, face - .065], [x + w / 2 - .165, .095, face - .07]], .008, '#8c8a80')
  // Rust bleeding from the foot and from the guides, and hand dirt round the lift handles.
  const worn = canvasMap(256, 256, c => {
    const r = random(211 + i)
    for (let k = 0; k < 130; k++) {
      const foot = k % 3 > 0, u = foot ? r() * 256 : k % 2 ? r() * 14 : 242 + r() * 14
      const high = foot ? 8 + r() * r() * 80 : 20 + r() * 90, v = foot ? 256 - high : r() * 230
      c.fillStyle = k % 4 ? '#6a371648' : '#3c241458'
      c.fillRect(u, v, 1 + r() * 5, high)
    }
    for (const u of [64, 192]) {
      const hand = c.createRadialGradient(u, 240, 2, u, 240, 34)
      hand.addColorStop(0, '#15100a90')
      hand.addColorStop(1, '#15100a00')
      c.fillStyle = hand
      c.fillRect(u - 34, 206, 68, 50)
    }
  })
  const film = new T.Mesh(new T.PlaneGeometry(w - .14, 2.1), new T.MeshLambertMaterial({ map: worn, transparent: true, depthWrite: false }))
  film.position.set(x, 1.23, face - .014)
  film.rotation.y = Math.PI
  g.add(film)
  // A paper notice pasted on: to let, or closed for the day.
  const words = i === 1 ? '\u65fa\u92ea\u62db\u79df' : i === 3 ? '\u4f11\u606f\u4e00\u5929' : '\u5167\u9032\u88dd\u4fee'
  const map = canvasMap(128, 384, c => {
    const r = random(97 + i)
    c.fillStyle = i === 1 ? '#b32f22' : '#d8cdac'
    c.fillRect(0, 0, 128, 384)
    c.fillStyle = i === 1 ? '#17100a' : '#6e1c12'
    c.font = 'bold 72px "Noto Serif CJK TC", "Microsoft JhengHei", serif'
    c.textAlign = 'center'
    for (let k = 0; k < 4; k++) c.fillText(words[k], 64, 90 + k * 82)
    for (let k = 0; k < 500; k++) {
      c.fillStyle = k % 2 ? '#3a2c1822' : '#f4ecd430'
      c.fillRect(r() * 128, r() * 384, 1 + r() * 9, 1 + r() * 9)
    }
    for (let k = 0; k < 4; k++) c.clearRect(k % 2 ? 112 + r() * 8 : 0, k < 2 ? 0 : 364 + r() * 6, 10 + r() * 10, 10 + r() * 14)
  })
  const paper = new T.Mesh(new T.PlaneGeometry(.2, .6), new T.MeshLambertMaterial({ map, alphaTest: .5 }))
  paper.position.set(x - .42 + (i % 3) * .35, 1.45, face - .017)
  paper.rotation.set(0, Math.PI, (i % 2 ? 1 : -1) * .025)
  g.add(paper)
}

// Cast lengths socketed into each other, eared to the wall, from a hopper head down to a shoe over the pavement.
function downpipe(g: T.Group, x: number, top: number, z: number, i: number) {
  const iron = aged(['#5e5849', '#52605a', '#6a5446'][i % 3]), dark = aged('#423c32')
  rod(g, [x, .24, z], [x, top, z], .034, iron, 14)
  for (let y = .55; y < top - .3; y += 1.22) {
    rod(g, [x, y, z], [x, y + .12, z], .044, iron, 14)
    rod(g, [x, y + .11, z], [x, y + .135, z], .049, dark, 14)
    // Two ears nailed back to the render below each socket.
    box(g, [x, y + .03, z + .024], [.15, .034, .014], dark)
    for (const s of [-1, 1]) rod(g, [x + s * .06, y + .03, z + .02], [x + s * .06, y + .03, z + .006], .009, dark, 6)
  }
  wire(g, [[x, .26, z], [x, .17, z - .012], [x, .12, z - .07], [x, .1, z - .12]], .033, iron)
  rod(g, [x, top - .02, z], [x, top + .05, z], .048, iron, 14)
  box(g, [x, top + .14, z - .012], [.17, .18, .108], iron)
  box(g, [x, top + .24, z - .014], [.2, .028, .13], dark)
  // The stain where it has leaked for years.
  box(g, [x - .006, .07, z + .0405], [.13, .14, .002], '#35342a')
  // Waste branches from the flats join it through swept bends, some patched with sacking and wire.
  for (let y = 3.9 + (i % 3) * .4, n = 0; y < top - .6; y += 2.72, n++) {
    if ((n + i) % 3 === 2) continue
    const side = -(.3 + ((n * 7 + i) % 4) * .08)
    wire(g, [[x + side, y + .2, z + .02], [x + side, y + .13, z - .035], [x + side * .55, y + .08, z - .04], [x - .06, y - .02, z - .02], [x, y - .1, z]], .022, dark)
    rod(g, [x + side, y + .2, z + .05], [x + side, y + .2, z], .03, iron, 10)
    if ((n + i) % 4 === 0) for (let k = 0; k < 4; k++) rod(g, [x, y - .16 - k * .022, z], [x, y - .143 - k * .022, z], .041, k % 2 ? '#8a7a5c' : '#6d604a', 10)
  }
  // Green damp fanning down the render from the leaking joint above the shoe.
  for (const [dx, y, w, h] of [[-.012, .5, .12, .34], [.014, .27, .09, .2]]) box(g, [x + dx, y, z + .0408], [w, h, .0015], '#3d442e')
}

// A tangle of supply and telephone lines from bay to bay, tied to brackets through porcelain bobbins.
function frontWires(g: T.Group, x: number, side: number, y: number, face: number, i: number, metal: T.Material) {
  const r = random(1600 + i * 41), far = x + side * bayWidth
  for (const [n, rise] of [-.09, .03, .13].entries()) {
    const out = face - .68 + n * .075, sag = .34 + r() * .2, thick = n === 0 ? .016 : .008
    wire(g, [[x, y + rise, out], [x + side * bayWidth * .25, y + rise - sag * .72, out - .14 - r() * .08], [x + side * bayWidth * .55, y + rise - sag, out - .2],
      [x + side * bayWidth * .8, y + rise - sag * .6, out - .08], [far, y + rise + .08, out + .08]], thick, n === 2 ? '#3a3a34' : '#1f1f1b')
  }
  for (const [at, end] of [[x, y], [far, y + .08]]) {
    const drop = at === x ? 0 : .08
    rod(g, [at, end - .09, face - .7 + drop], [at, end - .09, face], .014, metal)
    rod(g, [at, end - .34, face], [at, end - .09, face - .42 + drop], .01, metal)
    rod(g, [at, end - .13, face - .605 + drop], [at, end + .17, face - .605 + drop], .012, metal)
    for (const [n, rise] of [-.09, .03, .13].entries()) {
      const out = face - .68 + n * .075 + drop
      rod(g, [at, end + rise - .025, out], [at, end + rise + .025, out], .024, '#d9d5c6', 10)
    }
  }
  // A tin terminal box under the near bracket, its drops looping down into the shop, and ties round the bundle.
  box(g, [x + side * .24, y - .2, face - .035], [.16, .2, .06], '#57604f')
  box(g, [x + side * .24, y - .085, face - .045], [.19, .016, .09], '#3f463a')
  for (let k = 0; k < 3; k++) {
    const to = x + side * (.14 + k * .1)
    wire(g, [[x + side * (.06 + k * .03), y - .09, face - .68 + k * .075], [to - side * .05, y - .34 - k * .05, face - .34], [to, y - .29, face - .075], [to, y - .24, face - .04]], .005, '#1f1f1b')
    wire(g, [[to, y - .3, face - .04], [to + side * .03, y - .52 - r() * .16, face - .08], [to + side * (.16 + r() * .2), y - .6, face - .02]], .004, k % 2 ? '#3a2418' : '#1f1f1b')
  }
  for (const t of [.25, .55, .8]) {
    const sag = .34 * (t === .55 ? 1 : .68)
    rod(g, [x + side * bayWidth * t - .02, y - sag - .02, face - .86], [x + side * bayWidth * t + .02, y - sag - .02, face - .86], .024, '#2c2a22', 6)
    wire(g, [[x + side * bayWidth * t, y - sag - .03, face - .86], [x + side * bayWidth * t + .015, y - sag - .2 - r() * .14, face - .87]], .0028, '#1f1f1b')
  }
  // A spare coil left hanging and a taped joint where someone made good.
  if (i % 3 === 0) for (let k = 0; k < 3; k++) {
    const coil = new T.Mesh(new T.TorusGeometry(.13 + k * .012, .006, 5, 24), new T.MeshLambertMaterial({ color: '#1f1f1b' }))
    coil.position.set(x + side * .1, y - .2 - k * .008, face - .66 - k * .014)
    g.add(coil)
  }
  if (i % 4 === 1) rod(g, [x + side * bayWidth * .52, y - .47, face - .87], [x + side * bayWidth * .58, y - .465, face - .87], .03, '#4a3f2c', 8)
}
