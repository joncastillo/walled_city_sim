import * as T from 'three'
import { addedFloors, rawStoreys } from './surface-detail-storeys'
import { grot } from './surface-detail-grot'
import { neglected } from './surface-detail-wear'
import { surfaceDetail, floorFill } from './surface-detail'
import { paintGeometry, paintedCells } from './painted-geometry'
import { box } from '../../../engine/objects'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { shed } from './shed'
import { batch, glow, grime, random } from '../../../engine/objects'
import { wallFinish } from '../../../materials/wall-finish'
import { rubbishPile } from '../../../components/props/rubbish'
import { enamel } from '../../../components/signs/enamel'
import { alleyA, alleyBMetres, alleyWidth, crossLane, fromPlan, type Plan } from './plan'
import { lots } from './lots'
import { infill } from './infill'
import { settle, shareMaterials } from './settle'
import { clearSpace, curveStretches, takeSpace } from './pipe-space'
import { boardSpaces, streetBoards } from './signboards'
import { photoSigns, throughBoard } from './photo-signs'
import { facadeDepth } from './facade-depth'
import { laneDressing } from './lane-dressing'
import { claim, claimOpening, claimed } from './wall-claims'
import { alleyGround, laneFill } from './ground'
import { tier } from '../../../engine/quality'
import { groundOutline, abreast, cycleRoom, groundHeight, shopGate, shops, laneRuns, rowLot, onBasin, onShopFace } from './shops'
import { originalShop } from './original-shops'
import { storeGoods } from './goods-detail-store'
import { workshopGoods } from './goods-detail-workshops'
import { pointAt, stair, stairEnabled, stairRise, storeyRise } from './elevation'
import { hairdresser } from '../studies/hairdresser'
import { worker } from '../../../components/characters/worker'
import { customer } from '../../../components/characters/worker/customer'
import { layout } from '../studies/hairdresser/layout'
import { salonMirror } from '../studies/hairdresser/mirror'
import { paintedAsphalt, paintedPaving } from '../../../materials/street'
import { keungShop, billboards } from './keung-shop'
import { laneWorkshop } from './lane-workshops'
import { stairwell } from './stairwell'
import { crossLights } from './cross-lights'
import { barberWashBay, openSalonSide } from './barber-side'
import { rollShutter } from './roll-shutter'
import { mirrorSalon } from '../studies/hairdresser/mirrored'
import { salon, barberSpot } from '../kwong-ming/workshop/salon'
import { cycleClutter, cycleMechanic } from '../south/walk/bike-clutter'
import { openShop } from '../tung-tau-tsuen/shops/open-shop'
import { awnings, awningWidth } from './awnings'
import { streetDoor, wallPapers } from './signage'
import { laneSigns } from './signs-detail'
import { bayRoom } from './road-grime'
import { foldGate } from '../kwong-ming/workshop/fold-gate'
import { hungTube } from '../../../components/household/hung-tube'
import { canvasMap } from '../../../materials/canvas-map'
import { casement, groundWindow } from './windows'
import { alleyFittings, door, wallHoses } from './fittings'

// A soft additive patch, standing in for a lamp's reflection on wet ground.
const wetSmear = () => new T.MeshBasicMaterial({ map: canvasMap(64, 64, c => {
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)')
  c.fillStyle = g; c.fillRect(0, 0, 64, 64)
}), color: '#9fb4cc', transparent: true, opacity: .13, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4 })

// Group painted boxes and tubes by location so the camera can skip distant fittings outside its view.
class Soup {
  parts: T.BufferGeometry[] = []
  add(geo: T.BufferGeometry, color: string, x = 0, y = 0, z = 0, yaw = 0, strap = false) {
    const g = paintGeometry(geo, color, x, y, z, yaw)
    // Neighbouring lots' doors and pipes run through the notches cut for the modelled shops; none may stand in a room.
    const b = g.boundingBox!, mx = (b.min.x + b.max.x) / 2, mz = (b.min.z + b.max.z) / 2
    if (b.min.y < 2.5 && Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) < 1.4 && shops.some(s => {
      if (s.kind === 'barber') return false
      const along = (mx - s.x) * s.tx + (mz - s.z) * s.tz, into = (mx - s.x) * s.nx + (mz - s.z) * s.nz
      return Math.abs(along) < s.width / 2 + .02 && into > .45 && into < s.depth - .05
    })) return
    if (b.min.y < 5.2 && b.max.y - b.min.y < 6 && Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) < 1.4 && onBasin(mx, mz, -.1)) return
    // Nor may balcony iron, air coolers or pipes pass through a shop's hanging board.
    if (Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) < 2.2 && b.max.y - b.min.y < 3 && throughBoard(b)) return
    // Pipes, hoses, their joints and straps give way to doors and pasted sheets (wall-claims.ts).
    if (geo.type === 'CylinderGeometry' || geo.type === 'TubeGeometry' || geo.type === 'SphereGeometry' || geo.type === 'TorusGeometry' || strap) {
      if (g.boundingBox!.min.y < 2.3 && g.boundingBox!.max.x - g.boundingBox!.min.x < 1.2 && g.boundingBox!.max.z - g.boundingBox!.min.z < 1.2) g.userData.gives = true
    }
    this.parts.push(g)
  }
  strap(color: string, x: number, y: number, z: number, sx: number, sy: number, sz: number, yaw = 0) {
    this.add(new T.BoxGeometry(sx, sy, sz), color, x, y, z, yaw, true)
  }
  box(color: string, x: number, y: number, z: number, sx: number, sy: number, sz: number, yaw = 0) {
    this.add(new T.BoxGeometry(sx, sy, sz), color, x, y, z, yaw)
  }
  mesh() {
    const clear = this.parts.filter(g => !(g.userData.gives && claimed(g.boundingBox!)))
    this.parts = [] // The unmerged pieces are some 200 MB, and later closures still hold this object.
    return paintedCells(clear, new T.MeshLambertMaterial({ vertexColors: true, map: grime }))
  }
}

// Boxes merged by material, for surfaces that take a scanned or painted finish at real scale (the finish projects its own UVs).
class Plain {
  parts: T.BufferGeometry[] = []
  box(x: number, y: number, z: number, sx: number, sy: number, sz: number, yaw = 0) {
    const g = new T.BoxGeometry(sx, sy, sz)
    g.rotateY(yaw)
    g.translate(x, y, z)
    this.parts.push(g)
  }
  mesh(material: T.Material) {
    const mesh = new T.Mesh(mergeGeometries(this.parts)!, material)
    this.parts = []
    return mesh
  }
}

const storey = 2.9
const walls = ['#8c8576', '#77776f', '#968d7b', '#6b6a62', '#857a6c', '#7d8279']
const dark = '#1c2022', bars = '#4a4a44', rust = '#6b4a35'

function inside(p: Plan, poly: Plan[]) {
  let c = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j]
    if (zi > p[1] !== zj > p[1] && p[0] < (xj - xi) * (p[1] - zi) / (zj - zi) + xi) c = !c
  }
  return c
}

function distToLine(p: Plan, line: Plan[]) {
  let best = 1e9
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i], [bx, bz] = line[i + 1]
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz
    const t = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - az) * dz) / l2))
    best = Math.min(best, Math.hypot(p[0] - ax - t * dx, p[1] - az - t * dz))
  }
  return best
}

// Blotches of black and green mould with brown water streaks, drawn once and shared.
export function mouldTextures() {
  return [11, 29, 47].map(seed => {
    const r = random(seed), c = document.createElement('canvas')
    c.width = 256; c.height = 512
    const x = c.getContext('2d')!
    // Colonies of small spots, thickest towards the wet foot of the wall. Soft round blobs read as smudges on the lens.
    for (let i = 0; i < 34; i++) {
      const cx = 30 + r() * 196, cy = 80 + 402 * Math.sqrt(r()), spread = 8 + r() * 30, green = r() < .35
      x.fillStyle = green ? 'rgba(54,72,36,.09)' : 'rgba(18,20,16,.1)'
      for (let k = 0; k < 90; k++) {
        const d = spread * r() ** .8, t = r() * Math.PI * 2, size = .6 + r() * r() * 5
        x.beginPath()
        x.ellipse(cx + Math.cos(t) * d, cy + Math.sin(t) * d * 1.35, size, size * (.7 + r()), r() * 3, 0, Math.PI * 2)
        x.fill()
      }
    }
    for (let i = 0; i < 9; i++) {
      const sx = r() * 256, len = 120 + r() * 340
      const gr = x.createLinearGradient(0, 0, 0, len)
      gr.addColorStop(0, 'rgba(58,42,28,.5)'); gr.addColorStop(1, 'rgba(58,42,28,0)')
      x.fillStyle = gr
      x.fillRect(sx, 0, 3 + r() * 8, len)
    }
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    return new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
  })
}

const boards = [
  ['\u{897f}\u{91ab}\u{8a3a}\u{6240}', '#dacbb0', '#342820'], ['\u{7259}\u{79d1}\u{91ab}\u{751f}', '#e5d9bb', '#772c22'],
  ['\u{4e2d}\u{91ab}\u{85e5}\u{884c}', '#d5b36a', '#3c3123'], ['\u{570b}\u{8853}\u{8dcc}\u{6253}', '#383e43', '#e2bc6a'],
  ['\u{8336}\u{9910}\u{5ef3}', '#8a2c23', '#e7c078'], ['\u{4e94}\u{91d1}\u{96dc}\u{8ca8}', '#d7cfb7', '#29352a'],
].map(([text, paper, ink], i) => enamel(text, .5, 1.5 + (i % 3) * .3, paper, ink))

export function northBlock(fittings: Promise<void>[]) {
  const root = new T.Group()
  clearSpace() // Every pipe, cable and hose below asks for its room first (pipe-space.ts).
  // The clinic's name board is claimed before them, so none hangs across it.
  for (const s of shops) if (s.kind === 'dentist') for (const y of [2.6, 2.95]) for (const d of [-.45, -.95, -1.45]) {
    const at = (a: number) => new T.Vector3(s.x + s.tx * a + s.nx * d, y, s.z + s.tz * a + s.nz * d)
    takeSpace([[at(-2.5), at(2.6), .25]])
  }
  // Nothing may hang across the front of Wah Sing below its sign.
  for (const s of shops) if (s.kind === 'store') for (const y of [.5, 1.1, 1.7, 2.3, 2.85]) for (const d of [-.2, -.5]) {
    const at = (a: number) => new T.Vector3(s.x + s.tx * a + s.nx * d, y, s.z + s.tz * a + s.nz * d)
    takeSpace([[at(-1.5), at(1.5), .2]])
  }
  // Nor across the doorways of the row of three.
  for (const s of shops) if (s.lot === rowLot) for (const y of [.5, 1.1, 1.7, 2.3]) for (const d of [-.15, -.45]) {
    const at = (a: number) => new T.Vector3(s.x + s.tx * a + s.nx * d, y, s.z + s.tz * a + s.nz * d)
    takeSpace([[at(.14 - s.width / 2), at(s.width / 2 - .14), .14]])
  }
  const soup = new Soup(), mould = mouldTextures()
  const r = random(7001), low = tier === 'low'
  const alley = alleyBMetres
  const cross = crossLane.map(fromPlan)
  const litter = random(515)
  const finishes = [0, 1, 2, 3].map(i => neglected(wallFinish(i % 2 ? 'exterior' : 'cement', 31 + i, ['#8c8576', '#77776f', '#968d7b', '#6b6a62'][i], .9)))
  // Blocks on the road were painted, and the paint is stained and patchy (city4, the panorama). Behind them stays bare grey.
  const painted = ['#c4b595', '#b39388', '#8fa58c', '#c9bda0', '#94a0a6', '#b59c70'].map((tint, i) => neglected(wallFinish(i % 2 ? 'exterior' : 'cement', 41 + i, tint, .95)))
  // Extension walls take scanned concrete, painted bare cement and cracked render, so no wall is flat colour.
  const plain = [
    { tint: '#8a8880', make: () => wallFinish('bare', 61, '#8a8880', .9), part: new Plain() },
    { tint: '#6f706b', make: () => wallFinish('cement', 62, '#6f706b', .9), part: new Plain() },
    { tint: '#8d877b', make: () => wallFinish('exterior', 63, '#8d877b', .9), part: new Plain() },
    { tint: '#5f605c', make: () => wallFinish('bare', 64, '#5f605c', .9), part: new Plain() },
  ]
  const detail = new T.Group()
  const decals: T.Mesh[] = []
  const tubes: T.Mesh[] = []
  const piles: T.Group[] = []
  const cladding = new Map<number, T.Material>() // each lot's wall finish, for the shopfronts in it
  const wallLines: Plan[][] = []
  const raw = rawStoreys()

  ;[...lots.map(l => ({ id: l.id, poly: l.poly.map(fromPlan), filler: false })), ...infill()].forEach(({ id, poly: outline, filler }, li) => {
    let poly = outline
    const area = poly.reduce((s, p, i) => { const q = poly[(i + 1) % poly.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0)
    if (area < 0) poly = poly.reverse()
    const height = (8 + Math.floor(r() * 7)) * storey, tone = walls[li % walls.length]
    const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cz = poly.reduce((s, p) => s + p[1], 0) / poly.length
    // The mass: an extruded outline, so the footprint is exactly the plan's.
    const mine = shops.filter(s => s.lot === id)
    const ground = groundOutline(poly, mine)
    wallLines.push(mine.length ? ground : poly)
    const solid = (pts: Plan[], from: number, to: number) => {
      const g = new T.ExtrudeGeometry(new T.Shape(pts.map(([x, z]) => new T.Vector2(x, z))), { depth: to - from, bevelEnabled: false })
      g.rotateX(Math.PI / 2)
      g.translate(0, to, 0)
      return g
    }
    // The top floors were added by residents (surface-detail-storeys.ts): the finished walls stop at the old roof.
    const added = addedFloors(li), oldRoof = height - added * storey, firstPart = soup.parts.length
    if (added) raw.core(li, solid(poly, oldRoof, height))
    const GH = groundHeight(id), geo = mine.length ? solid(poly, GH, oldRoof) : solid(poly, 0, oldRoof)
    const finish = poly.some(p => p[1] < 3) ? painted[li * 5 % painted.length] : finishes[li % finishes.length]
    cladding.set(id, finish)
    // The ground storey around the shop rooms. Without it the lot's walls are missing at street level.
    if (mine.length) root.add(new T.Mesh(solid(ground, 0, GH), [new T.MeshLambertMaterial({ color: '#6f6a60' }), finish]))
    const mass = new T.Mesh(geo, [new T.MeshLambertMaterial({ color: '#6f6a60' }), finish])
    root.add(mass)
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length]
      const L = Math.hypot(b[0] - a[0], b[1] - a[1])
      if (L < 1.4) return
      const mid: Plan = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
      let n: Plan = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]
      if (inside([mid[0] + n[0] * .3, mid[1] + n[1] * .3], poly)) n = [-n[0], -n[1]]
      const t: Plan = [n[1], -n[0]], yaw = Math.atan2(n[0], n[1])
      const at = (u: number, out: number): Plan => [mid[0] + t[0] * u + n[0] * out, mid[1] + t[1] * u + n[1] * out]
      // Infill plots behind the front row also show windows on the faces that look back over it to the road.
      const street = Math.max(a[1], b[1]) < 3 || (filler && n[1] < -.9)
      const nearAlley = distToLine(mid, alley) < alleyWidth / 2 + 3.2 || distToLine(mid, cross) < 3.4
      if (!street && !nearAlley) return
      // No window above the roof: the shortest towers are eight storeys.
      const lit = Math.min(street ? 11 : 8, height / storey)
      // A face with a shop in it keeps its ground floor for the shop.
      const shopHere = mine.some(s => s.edge === i || s.kind === 'dentist') // the clinic takes its lot's whole west side
      wallPapers(decals, { at, yaw, L, seed: li * 31 + i, opening: shopHere ? L : street ? Math.min(L - .8, 3.4) : undefined })
      // Ground floor: gated openings on the road, doors and shutters on the alley. Shop faces are left to the shop.
      // Lot 1's road face is a blank wall: its shops have moved into the lanes.
      if (shopHere || (street && id === 1)) { /* the shop builds its own front, or plain wall */ } else if (street) {
        const w = Math.min(L - .8, 3.4)
        const [x, z] = at(0, .03)
        soup.box(dark, x, 1.2, z, w, 2.4, .12, yaw)
        const [sx, sz] = at(0, .08)
        soup.box('#6b6a5a', sx, 2.55, sz, w + .2, .22, .1, yaw)
        {
          // A pleated steel gate pushed sideways along a head rail with a cut band along the top (study-4, study-14), and a
          // bare tube hung over the door, mostly dark (city2, study-1).
          const gate = new T.Group()
          foldGate(gate, -1, 0, 2.4, w - .1, .3 + r() * .45, ['#5f6c64', '#6b6a5a', '#56605f', '#6a5f52'][(li + id) % 4])
          const [gx, gz] = at(0, .16 - 1.43) // in front of the lit room, so the pleats show
          gate.position.set(gx, 0, gz)
          gate.rotation.y = yaw + Math.PI / 2
          detail.add(gate)
          claimOpening(at(-w / 2, .08), at(w / 2, .08), 2.4)
          const room = new T.Mesh(new T.PlaneGeometry(w - .04, 2.4), bayRoom((li + i) % 3))
          const [rx, rz] = at(0, .094)
          room.position.set(rx, 1.2, rz)
          room.rotation.y = yaw
          detail.add(room)
          const door = streetDoor(li + id)
          const [dx, dz] = at(w / 2 - .6, .1)
          door.position.set(dx, 0, dz)
          door.rotation.y = yaw
          detail.add(door)
          r() // was a tube over the door; the draw keeps the later random sequence
        }
        const b0 = boards[(li + id) % boards.length]
        const board = new T.Mesh(b0.geometry, b0.material)
        const [bx, bz] = at(w / 2 * (li % 2 ? 1 : -1), .55)
        board.position.set(bx, 3.6 + (li % 3) * 1.4, bz)
        board.rotation.y = yaw + Math.PI / 2
        // Not in the stretch matched to the photograph (photo-signs.ts).
        if (bx < -22 || bx > 1) detail.add(board)
      } else {
        for (let u = -L / 2 + 2; u < L / 2 - 1; u += 4 + r() * 3) {
          // A framed plank or sheet door with a step, hasp and handle, sometimes ajar (fittings.ts). The random draws match the old slab.
          const sheet = r() < .5, ajar = r() < .4
          door(soup, at, yaw, u, li * 53 + i * 5 + Math.round(u * 10), { sheet, ajar: ajar ? .3 : 0 })
          if (u - 2.2 > -L / 2 + .6) groundWindow(soup, { at, yaw, u: u - 2.2, y: 1.5, seed: 0, dark, bars })
        }
      }
      // Upper floors: barred windows every 2.4 m, rails along the road side, an air conditioner here and there.
      for (let f = 1; f < lit; f++) {
        for (let u = -L / 2 + 1.2; u < L / 2 - .5; u += 2.4) {
          if (r() < .12) continue
          const y = f * storey + 1.25
          if (shopHere && y < GH + .4) continue // the shop's own room and front fill this height
          const [x, z] = at(u, .035)
          const open = r() < .18
          casement(soup, { at, yaw, u, y, seed: li * 1009 + i * 53 + f * 7 + Math.round(u * 10), dark: open ? '#0d0f10' : dark, bars })
          // Tin hoods over some road windows, in whatever paint each household had. A separate draw, so nothing else moves.
          if (street) {
            const h = random(li * 613 + i * 97 + f * 29 + Math.round(u * 10))
            if (h() < .3 && !(at(u, 0)[0] > -22 && at(u, 0)[0] < 1)) { const [hx, hz] = at(u, .22); soup.box(['#5f8f72', '#9a5a41', '#b8ad8e', '#4d7f8c'][Math.floor(h() * 4)], hx, y + .66, hz, 1.45, .05, .42, yaw) }
          }
          const [sx, sz] = at(u, .12)
          soup.box('#777667', sx, y - .6, sz, 1.4, .07, .22, yaw)
          // Caged balconies with hanging laundry on the road faces (blue1, study-12).
          if (street && f > 1 && r() < .3) {
            // A walk-out cage 0.75 m deep: slab floor and roof, a grille on three sides, a clothes pole and things to see (blue1, study-12, study-11).
            for (let k = 0; k < 6; k++) r() // keeps the old draw count, so the rest of the facade does not move
            const q = random(li * 7919 + i * 131 + f * 17 + Math.round(u * 10)), W = 2.2, D = q() < .45 ? .55 : .92, H = 1.4, y0 = y - .78
            // In the stretch matched to the night photograph the ironwork reads dark (photo-signs.ts).
            const matched = at(u, 0)[0] > -22 && at(u, 0)[0] < 1 && at(u, 0)[1] < 4
            const painted = ['#7fae8a', '#c7bd9c', '#4f9485', '#b4674f'][Math.floor(q() * 4)], frame = matched ? '#2b2f29' : painted
            // The whole cage gives way to a documented board; the other boards give way to the cage (signboards.ts).
            const bulk = new T.Box3().setFromPoints([-1, 1].flatMap(s => [.04, D + .26].map(o => { const [x, z] = at(u + s * (W / 2 + .1), o); return new T.Vector3(x, y0, z) })))
            bulk.max.y = y0 + H + .15
            if (throughBoard(bulk) || boardSpaces.some(b => b.intersectsBox(bulk))) continue
            const [bx0, bz0] = at(u, .04 + D / 2)
            soup.box('#8d887b', bx0, y0 + .04, bz0, W + .1, .08, D + .08, yaw)
            soup.box('#6d695f', bx0, y0 + H + .04, bz0, W + .12, .08, D + .1, yaw)
            // A painted sheet panel along the foot of the grille and a tin hood over it (city4).
            { const [px, pz] = at(u, .06 + D); soup.box(frame, px, y0 + .27, pz, W, .4, .03, yaw); soup.box(frame, px, y0 + H + .1, pz, W + .2, .05, .4, yaw) }
            // Under the floor: close set ribs, a brace at each end down to the wall and its plate (U05-02, U02-02).
            for (let k = 0; k <= (low ? 4 : 11); k++) { const [ux, uz] = at(u - W / 2 + .06 + k * (W - .12) / (low ? 4 : 11), .04 + D / 2); soup.box(frame, ux, y0 - .025, uz, .03, .05, D, yaw) }
            for (const s of [-1, 1]) {
              for (let k = 0; k < 5; k++) { const [ux, uz] = at(u + s * (W / 2 - .08), .08 + D * (1 - k / 5) * .9); soup.box(frame, ux, y0 - .05 - k * .11, uz, .035, .12, D * .2, yaw) }
              const [px, pz] = at(u + s * (W / 2 - .08), .05)
              soup.box(frame, px, y0 - .28, pz, .09, .62, .02, yaw)
            }
            // Sheet closes one end of some cages (U05-01).
            if (q() < .4) { const [px, pz] = at(u + (q() < .5 ? -W : W) / 2, .04 + D / 2); soup.box(['#3f6f66', '#8a8f88', '#7a6a52'][Math.floor(q() * 3)], px, y0 + H * .55, pz, .015, H * (.55 + q() * .35), D - .06, yaw) }
            // Some bays are boarded or screened in with sheet, unevenly (U05-01, U01-01).
            if (q() < .45) {
              const from = -W / 2 + .1 + q() * W * .45, wide = .4 + q() * .65, tall = .35 + q() * .6, [px, pz] = at(u + from + wide / 2, .03 + D)
              soup.box(['#3f6f66', '#8a8f88', '#a7a08a', '#6b4a38'][Math.floor(q() * 4)], px, y0 + H - .1 - tall / 2, pz, wide, tall, .015, yaw)
            }
            // Pot plants crowded along the foot of the rail.
            if (!low && q() < .5) for (let k = 0, n = 2 + Math.floor(q() * 4), from = (q() - .5) * W * .6; k < n; k++) {
              const [px, pz] = at(u + from + k * .19, D - .06), big = .7 + q() * .6
              soup.add(new T.CylinderGeometry(.07 * big, .05 * big, .12 * big, 6), '#9a5238', px, y0 + .08 + .06 * big, pz, 0)
              soup.add(new T.IcosahedronGeometry(.11 * big, 0), ['#3f5a34', '#54703c', '#33482c'][k % 3], px, y0 + .14 + .14 * big, pz, k)
            }
            // Water stains run down the wall under the bay, and a small vent sits beside it (U23-01).
            for (let k = 0; k < (low ? 2 : 5); k++) { const tall = .25 + q() * .8, [sx, sz] = at(u - W / 2 + q() * W, .006); soup.box(['#5a5142', '#4a463b', '#6b5a44'][k % 3], sx, y0 - tall / 2 - .02, sz, .025 + q() * .05, tall, .004, yaw) }
            if (q() < .5) { const x = u + (q() < .5 ? -1 : 1) * (W / 2 + .16); const [vx, vz] = at(x, .02); soup.box('#3a3b37', vx, y0 + .9, vz, .2, .2, .02, yaw); for (let k = 0; k < 4; k++) { const [gx, gz] = at(x, .035); soup.box('#7d8079', gx, y0 + .84 + k * .04, gz, .17, .012, .01, yaw) } }
            // The room behind: dark, or lit warm on some, spilling light onto the floor of the cage.
            const warm = q() < .4
            const [wx, wz] = at(u, .06)
            soup.box(warm ? '#f0c878' : '#1a1c1e', wx, y0 + .7, wz, W - .3, H - .3, .02, yaw)
            if (warm) { const [px, pz] = at(u, .04 + D / 2); soup.box('#b89a60', px, y0 + .085, pz, W - .4, .01, D - .1, yaw) }
            // Grille: corner posts, a top and bottom rail and thin bars on the front; posts and rails on both ends.
            const nb = low ? 7 : 15
            for (let k = 0; k <= nb; k++) { const [gx, gz] = at(u - W / 2 + k * W / nb, .04 + D); soup.box(frame, gx, y0 + H / 2, gz, k % nb ? .018 : .045, H, k % nb ? .018 : .045, yaw) }
            for (const hy of low ? [.1, H - .05] : [.1, H * .5, H - .05]) { const [gx, gz] = at(u, .04 + D); soup.box(frame, gx, y0 + hy, gz, W, .035, .035, yaw) }
            for (const s of [-1, 1]) {
              const [gx, gz] = at(u + s * W / 2, .04 + D / 2)
              soup.box(frame, gx, y0 + .1, gz, .035, .035, D, yaw)
              soup.box(frame, gx, y0 + H - .05, gz, .035, .035, D, yaw)
              if (!low) { soup.box(frame, gx, y0 + H * .5, gz, .03, .03, D, yaw); for (const m of [.3, .6]) { const [mx, mz] = at(u + s * W / 2, .04 + D * m); soup.box(frame, mx, y0 + H / 2, mz, .018, H, .018, yaw) } }
            }
            // A clothes pole across the cage with laundry in several colours, and a second line out on the front rail.
            const cloth = ['#d8d4c6', '#a6483c', '#4a6a8c', '#c8a84a', '#c2909c', '#5a7e58', '#e6e4dc', '#d8d4c6']
            for (const [off, n2] of [[.28, low ? 2 : 4], [D - .06, low ? 0 : 2]] as const) {
              const [lx0, lz0] = at(u, .04 + off)
              soup.box('#5a564c', lx0, y0 + H - .14, lz0, W - .1, .02, .02, yaw)
              for (let k = 0; k < n2; k++) {
                const len = .4 + q() * .55, wd = .22 + q() * .3, [lx, lz] = at(u - W / 2 + .25 + (k + q() * .6) * (W - .5) / n2, .04 + off)
                soup.box(cloth[Math.floor(q() * cloth.length)], lx, y0 + H - .15 - len / 2, lz, wd, len, .02, yaw)
              }
            }
            if (!low) {
              // A plastic bucket or a potted plant standing on the floor.
              const [ox, oz] = at(u + (q() < .5 ? -1 : 1) * (.55 + q() * .4), .04 + D * .55)
              if (q() < .5) soup.add(new T.CylinderGeometry(.13, .1, .26, 8), ['#c0392b', '#2f6fb0', '#e2b838'][Math.floor(q() * 3)], ox, y0 + .21, oz, 0)
              else {
                soup.add(new T.CylinderGeometry(.11, .08, .2, 7), '#a0583a', ox, y0 + .18, oz, 0)
                soup.add(new T.IcosahedronGeometry(.17, 0), '#4f7a3c', ox, y0 + .4, oz, 0)
              }
            }
          }
          if (r() < .1 && !(street && mine.length && f === 1)) { const [ax, az] = at(u + .1, .3); soup.box('#b9b6a8', ax, y + .2, az, .8, .5, .4, yaw) }
        }
      }
      // Residents' own extensions on the road face: rough concrete and hollow block boxes on the upper floors, a barred window,
      // rebar stubs on top and a drip stain beneath (blue2, study-13). The first four floors stay clear above the shops.
      if (street && L > 3) {
        for (let q = 0; q < 2 + Math.floor(r() * 3); q++) {
          const f = 4 + Math.floor(r() * (lit - 5)), w = 1.8 + r() * 2.6, d = .55 + r() * .6, u = (r() - .5) * (L - w - .6)
          const block = r() < .5, tone = Math.floor(r() * plain.length)
          const [x, z] = at(u, d / 2 + .03), y = f * storey + storey / 2 - .1
          plain[tone].part.box(x, y, z, w, storey - .45, d, yaw)
          const [fx, fz] = at(u, d + .035)
          if (block) for (let k = 0; k < 6; k++) soup.box('#55554f', fx, y - storey / 2 + .5 + k * .4, fz, w, .03, .02, yaw)
          soup.box(dark, fx, y + .1, fz, w * .55, .9, .03, yaw)
          for (const k of [-.2, 0, .2]) { const [bx, bz] = at(u + k * w * .5, d + .06); soup.box(bars, bx, y + .1, bz, .025, .9, .03, yaw) }
          for (let k = 0; k < 3; k++) { const [rx, rz] = at(u - w / 2 + .3 + k * (w - .6) / 2, d * .5); soup.add(new T.CylinderGeometry(.008, .008, .45, 4), rust, rx, y + storey / 2 - .2 + .22, rz, 0) }
          const [sx, sz] = at(u, d + .02)
          soup.box('#3c3a34', sx, y - storey / 2 + .05, sz, w + .1, .1, .05, yaw)
        }
      }
      // Pipes: rust and grey runs up the wall.
      for (let k = 0; k < L / 3.2; k++) {
        const u = -L / 2 + 1 + r() * (L - 2), [x, z] = at(u, .07)
        const pipe = new T.CylinderGeometry(.04 + r() * .03, .04 + r() * .03, height * .9, 6), paintOf = r() < .6 ? rust : '#7b7d78'
        if (!shopHere) soup.add(pipe, paintOf, x, height * .45, z, 0) // None across a shop front.
      }
      // Thick black hoses climb road and cross lane walls (fittings.ts); the road ones keep clear of the shop opening.
      if (L > 2.5 && !shopHere) wallHoses(soup, at, yaw, L, li * 97 + i * 13 + 5, street ? 14 : 9, street ? .1 : .03, street ? Math.min(L - .8, 3.4) / 2 + .3 : 0, low)
      if (nearAlley && !street && L > 2.5 && !shopHere) {
        // The forward pipe bundles now run along the lane itself (see the lane runs below); a lot edge across the lane gets none.
        if (r() < .7) {
          const u = (r() - .5) * (L - 1)
          // No tubes on the bare walls: only some shop fronts are lit.
        }
      }
      if (nearAlley && !street && !shopHere) {
        // Mould and damp streaks on the lower walls, and litter at the foot.
        for (let k = 0; k < Math.max(1, Math.floor(L / (low ? 4.4 : 2.2))); k++) {
          const t = r(), size = Math.min(1.1 + r() * 1.5, L - .1), u = (t - .5) * Math.max(0, L - size) // Never past the end of the wall.
          const decal = new T.Mesh(new T.PlaneGeometry(size, size * 2), mould[Math.floor(r() * 3)])
          const [x, z] = at(u, .02)
          decal.position.set(x, 1.1 + r() * 2.2, z)
          decal.rotation.y = yaw
          decals.push(decal)
        }
        // Rubbish lies scattered and lined along the wall foot in low, thin strips, never heaped (study-0, blue5).
        if (L > 2.5 && distToLine(mid, cross) < 3.4) for (let u = -L / 2 + .8; u < L / 2 - .8; u += 2.4 + r() * 2.2) {
          if (r() < (low ? .6 : .35)) continue
          const pile = rubbishPile(.6 + r() * .5, .22 + r() * .08, litter, (['household', 'market', 'paper', 'builder'] as const)[Math.floor(r() * 4)])
          const [x, z] = at(u, 0)
          pile.position.set(x, 0, z)
          pile.rotation.y = Math.atan2(-n[1], n[0])
          pile.scale.y = .55
          piles.push(pile)
        }
      }
    })
    // A flat roof slab with a tank, and one or two tin and block sheds, as on the roofs in panorama.jpg.
    soup.box('#6f6a60', cx, height + .12, cz, 1.2, .24, 1.2)
    // Rails along the roof edges and a few rooftop rooms with their own doors and tin lids, so the tops step up and
    // down instead of ending flat (U21-02).
    {
      const q = random(li * 911 + 7)
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length], len = Math.hypot(b[0] - a[0], b[1] - a[1])
        if (len < 2.5 || q() < .3) continue
        const turn = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), n = Math.floor(len / (low ? 2.4 : 1.1))
        for (let k = 0; k <= n; k++) soup.box('#4c4f4c', a[0] + (b[0] - a[0]) * k / n, height + .62, a[1] + (b[1] - a[1]) * k / n, .04, 1, .04, turn)
        for (const y of [.75, 1.12]) soup.box('#4c4f4c', (a[0] + b[0]) / 2, height + y, (a[1] + b[1]) / 2, len, .035, .035, turn)
      }
      // A patch of chain mesh fence with creeper and pot shrubs growing through it (U08-02).
      for (let k = 0; k < (low ? 1 : 2); k++) {
        const x = cx + (q() - .5) * 7, z = cz + (q() - .5) * 7, turn = q() * 3, ux = Math.cos(turn), uz = -Math.sin(turn)
        if (!inside([x - 1.3, z - 1.3], poly) || !inside([x + 1.3, z + 1.3], poly)) continue
        for (let i = -5; i <= 5; i++) for (const lean of [-.6, .6]) soup.add(new T.BoxGeometry(.012, 1.45, .012).rotateZ(lean), '#777c78', x + ux * i * .22, height + .9, z + uz * i * .22, turn)
        for (const y of [.35, 1.45]) soup.box('#5c615d', x, height + y, z, 2.5, .03, .03, turn)
        for (let i = 0, n = low ? 6 : 18; i < n; i++) {
          const t = (q() - .5) * 2.4, leaf = .09 + q() * .16
          soup.add(new T.IcosahedronGeometry(leaf, 0), ['#3f5a34', '#557040', '#31442a'][i % 3], x + ux * t, height + .3 + q() * q() * 1.2, z + uz * t, i)
        }
      }
      for (let k = 0, n = low ? 1 : 3; k < n; k++) {
        const x = cx + (q() - .5) * 8, z = cz + (q() - .5) * 8, w = 1.4 + q() * 1.8, h = 1.6 + q() * 1.8, d = 1.2 + q() * 1.6, turn = q() * .3
        if (!inside([x - 1.2, z - 1.2], poly) || !inside([x + 1.2, z + 1.2], poly)) continue
        soup.box(['#8d8577', '#77806f', '#96846d', '#6f7478'][Math.floor(q() * 4)], x, height + .24 + h / 2, z, w, h, d, turn)
        soup.box(['#4f5f58', '#7a4a3a', '#8a8a82'][Math.floor(q() * 3)], x, height + .28 + h, z, w + .35, .06, d + .35, turn)
        soup.box('#232320', x - (d / 2 + .02) * Math.sin(turn), height + .95, z - (d / 2 + .02) * Math.cos(turn), .7, 1.4, .03, turn)
      }
    }
    // Thickets of television aerials, each a thin mast with cross elements at odd angles (U08-01).
    {
      const q = random(li * 577 + 41)
      for (let c = 0, clumps = low ? 2 : 5; c < clumps; c++) {
        const ax = cx + (q() - .5) * 7, az = cz + (q() - .5) * 7
        for (let k = 0, n = low ? 2 : 3 + Math.floor(q() * 5); k < n; k++) {
          const x = ax + (q() - .5) * 1.6, z = az + (q() - .5) * 1.6
          if (!inside([x, z], poly)) continue
          const tall = 1.2 + q() * 2.4, turn = q() * 3
          soup.box('#3a3d3c', x, height + tall / 2, z, .035, tall, .035, turn)
          for (let e = 0, bars = 2 + Math.floor(q() * 4); e < bars; e++) soup.box('#55585a', x, height + tall - e * .17, z, .35 + q() * .55, .018, .018, turn)
        }
      }
    }
    for (let k = 0; k < 2; k++) {
      const sx = cx + (r() - .5) * 5, sz = cz + (r() - .5) * 5
      if (!inside([sx, sz], poly)) continue
      soup.box('#8a8678', sx, height + .9, sz, 2 + r() * 1.5, 1.7, 1.6 + r(), r() * 3)
      soup.box(['#5b6a62', '#7a4a3a', '#6b5a40'][k + li % 2], sx, height + 1.82, sz, 2.5 + r(), .05, 2.2, r() * 3)
    }
    if (added) {
      // Old windows and ironwork above the old roof line give way to the added floors; what stands on the roof stays.
      soup.parts = soup.parts.filter((g, i) => i < firstPart || g.boundingBox!.min.y < oldRoof - .2 || g.boundingBox!.min.y > height - .1)
      poly.forEach((a, i) => {
        const b = poly[(i + 1) % poly.length]
        const L = Math.hypot(b[0] - a[0], b[1] - a[1])
        const mid: Plan = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
        if (L < 1.4 || !(Math.max(a[1], b[1]) < 3 || filler || distToLine(mid, alley) < alleyWidth / 2 + 3.2 || distToLine(mid, cross) < 3.4)) return
        let n: Plan = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]
        if (inside([mid[0] + n[0] * .3, mid[1] + n[1] * .3], poly)) n = [-n[0], -n[1]]
        raw.face(soup, (u, out) => [mid[0] + n[1] * u + n[0] * out, mid[1] - n[0] * u + n[1] * out], Math.atan2(n[0], n[1]), L, oldRoof, height, li * 31 + i, low)
      })
    }
  })

  // Residents' extensions close the lane down to its walking width: rough concrete and hollow block, stepped in height,
  // with barred slits and rebar stubs (blue2, study-13). The gaps the traced lots leave are filled up to alleyWidth.
  {
    const lr = random(3131), step = 1.3
    // Soft contact shade where the lane walls meet the floor and under each slab edge, so they do not read as flat cards.
    const shadeCanvas = document.createElement('canvas')
    shadeCanvas.width = 4
    shadeCanvas.height = 64
    const sc = shadeCanvas.getContext('2d')!, fade = sc.createLinearGradient(0, 64, 0, 0)
    fade.addColorStop(0, 'rgba(0,0,0,.62)'); fade.addColorStop(.35, 'rgba(0,0,0,.28)'); fade.addColorStop(1, 'rgba(0,0,0,0)')
    sc.fillStyle = fade; sc.fillRect(0, 0, 4, 64)
    const shade = new T.MeshBasicMaterial({ map: new T.CanvasTexture(shadeCanvas), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })
    const under = shade.clone()
    under.map = shade.map!.clone()
    under.map.flipY = false
    under.opacity = .8
    for (const side of [-1, 1]) {
      for (let k = 0; k < alley.length - 1; k++) {
        const [ax, az] = alley[k], [bx, bz] = alley[k + 1]
        const len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, nx = -dz, nz = dx
        const yaw = Math.atan2(dx, dz)
        for (let u = 0; u < len; u += step) {
          const px = ax + dx * (u + step / 2), pz = az + dz * (u + step / 2)
          if (pz < 6 || distToLine([px, pz], cross) < 1.7) continue
          const h = storey * (5 + Math.floor(lr() * 9)) + lr() * 1.2
          const o = alleyWidth / 2 + .4 + (lr() - .5) * .06, tone = Math.floor(lr() * plain.length)
          const x = px + nx * side * o, z = pz + nz * side * o
          if (onBasin(px + nx * side * alleyWidth / 2, pz + nz * side * alleyWidth / 2, .7)) continue // the clinic's washing place is open
          if (onShopFace(px + nx * side * alleyWidth / 2, pz + nz * side * alleyWidth / 2)) continue // shop walls follow the lot
          // In front of a shop the extension only starts above the door, and nothing hangs on it below.
          if (abreast(px + nx * side * alleyWidth / 2, pz + nz * side * alleyWidth / 2, .65)) {
            for (const run of laneRuns(px + nx * side * alleyWidth / 2, pz + nz * side * alleyWidth / 2, dx, dz, step / 2 + .01, nx * side, nz * side)) {
              const mid = (run.from + run.to) / 2, low = run.door ? 3.1 : 0
              plain[tone].part.box(x + dx * mid, (h + low) / 2, z + dz * mid, .8, h - low, run.to - run.from, yaw)
            }
            continue
          }
          plain[tone].part.box(x, h / 2, z, .8, h, step + .02, yaw)
          // Between the two shops the corridor is wider than the lane line, so wall dressing here would stand in mid-air.
          if (pz < 10.2) continue
          // A course of hollow blocks on a lower patch: darker bands every 0.2 m.
          if (lr() < .5) soup.box('#4d4e4a', px + nx * side * (alleyWidth / 2 + .005), 1 + lr() * 4, pz + nz * side * (alleyWidth / 2 + .005), .02, .2, step * .9, yaw)
          // Mould and damp streaks on the lane face, as on the lot walls they now cover (A showed them, B had lost them).
          if (lr() < (low ? .25 : .55)) {
            const size = Math.min(1 + lr() * 1.6, len - .05), decal = new T.Mesh(new T.PlaneGeometry(size, size * 2), mould[Math.floor(lr() * 3)])
            // Kept within this run of wall and clear of the shop openings, so no stain hangs in mid-air.
            const to = Math.max(size / 2, Math.min(len - size / 2, u + step / 2)) - u - step / 2, mx = px + dx * to, mz = pz + dz * to
            decal.position.set(mx + nx * side * (alleyWidth / 2 - .012), 1.2 + lr() * 2.2, mz + nz * side * (alleyWidth / 2 - .012))
            decal.rotation.y = Math.atan2(-nx * side, -nz * side)
            if (!abreast(mx + nx * side * alleyWidth / 2, mz + nz * side * alleyWidth / 2, size / 2)) decals.push(decal)
          }
          {
            const gx = px + nx * side * (alleyWidth / 2 - .006), gz = pz + nz * side * (alleyWidth / 2 - .006), turn = Math.atan2(-nx * side, -nz * side)
            const band = (material: T.Material, y: number, high: number) => {
              const m = new T.Mesh(new T.PlaneGeometry(step, high), material)
              m.position.set(gx, y, gz)
              m.rotation.y = turn
              decals.push(m)
            }
            band(shade, .3, .6)
            for (let q = 1; q < Math.min(h / storey, 4); q++) band(under, q * storey - .28, .42)
          }
          // Meters, conduit and pasted bills break up the bare slabs (study-0, blue5). All sit flat or above head height.
          const kit = random(7700 + k * 37 + Math.round(u * 10) + (side > 0 ? 1 : 0))
          const wallAt = (v: number, out: number): [number, number] => [px + dx * v - nx * side * out + nx * side * alleyWidth / 2, pz + dz * v - nz * side * out + nz * side * alleyWidth / 2]
          if (kit() < .35) {
            const count = 2 + Math.floor(kit() * 3), y = 1.75 + kit() * .35
            for (let m = 0; m < count; m++) {
              const v = (m - (count - 1) / 2) * .24, [mx, mz] = wallAt(v, .035)
              soup.box(['#565a55', '#2c2b28', '#8a8473'][Math.floor(kit() * 3)], mx, y, mz, .07, .26, .19, yaw)
              soup.box('#c9c6b4', ...[wallAt(v, .075)].map(([gx, gz]) => [gx, y + .04, gz] as const)[0], .008, .08, .09, yaw)
              const [cx, cz] = wallAt(v, .02)
              soup.box('#1c1b19', cx, (y + .13 + 2.75) / 2, cz, .014, 2.75 - y - .13, .014, yaw)
            }
          }
          for (const y of [2.72, 2.95]) if (kit() < .7) { const [cx, cz] = wallAt(0, .045); soup.box(y > 2.8 ? '#6d5a48' : '#23221f', cx, y + kit() * .04, cz, .03, .03, step + .02, yaw) }
          if (kit() < .3) wallPapers(decals, { at: (v: number, out: number) => wallAt(v, out + .004), yaw: Math.atan2(-nx * side, -nz * side), L: 3, seed: 9200 + Math.floor(kit() * 9999) })
          // Slab edges at each floor, and a vertical pipe or two (study-0, moma96).
          const face = alleyWidth / 2 - .02
          for (let q = 1; q < Math.min(h / storey, 9); q++) soup.box('#4a4b47', px + nx * side * (face + .0), q * storey + (lr() - .5) * .1, pz + nz * side * (face + .0), .07, .12, step, yaw)
          for (let q = 0; q < 2; q++) if (lr() < .6) {
            const pipe = new T.CylinderGeometry(.035 + lr() * .03, .035 + lr() * .03, h, 6), paintOf = lr() < .5 ? rust : '#7b7d78'
            const x = px + nx * side * (face - .02) + dx * (lr() - .5) * step, z = pz + nz * side * (face - .02) + dz * (lr() - .5) * step
            if (abreast(x, z, .1)) continue
            soup.add(pipe, paintOf, x, h / 2, z, 0)
            // Held by a strap to the wall every metre or so, standing on a concrete foot.
            for (let y = .5; y < Math.min(h, 7); y += 1.15) soup.strap('#2b2520', x + nx * side * .02, y, z + nz * side * .02, .13, .045, .13, yaw)
            soup.strap('#504e46', x, .07, z, .15, .14, .15, yaw)
          }
          for (let q = 1; q < Math.min(h / storey, 8); q++) if (lr() < .55) {
            const y = q * storey + 1.4, ix = px + nx * side * (face - .0), iz = pz + nz * side * (face - .0)
            soup.box('#0d0f10', ix, y, iz, .05, .8, .6, yaw)
            for (const g of [-.2, -.07, .07, .2]) soup.box(bars, px + nx * side * (face - .04) + dx * g, y, pz + nz * side * (face - .04) + dz * g, .02, .8, .02, yaw)
          }
          if (false) {
            const y = storey * (1 + Math.floor(lr() * 5)) + 1.3, ix = px + nx * side * (alleyWidth / 2 - .005), iz = pz + nz * side * (alleyWidth / 2 - .005)
            soup.box('#0d0f10', ix, y, iz, .06, .7, .5, yaw)
            for (const q of [-.15, 0, .15]) soup.box(bars, px + nx * side * (alleyWidth / 2 - .03), y, pz + nz * side * (alleyWidth / 2 - .03) + dz * 0 + dx * q * 0, .02, .7, .02, yaw)
          }
          if (lr() < .25) soup.add(new T.CylinderGeometry(.008, .008, .5 + lr() * .4, 4), rust, px + nx * side * (alleyWidth / 2 - .22) + dx * lr() * .5, h - .1, pz + nz * side * (alleyWidth / 2 - .22) + dz * lr() * .5, 0)
        }
      }
    }
  }
  // Plank and sheet doors with frames and steps, and hoses, along both walls of alley B (fittings.ts).
  alleyFittings(soup, alley, alleyWidth, (x, z) => z < 10.2 || distToLine([x, z], cross) < 1.9 || abreast(x, z, .9, 2.4), low)
  // The cable mat, painted numbers, notices and wet ground of the lane photographs (lane-dressing.ts).
  root.add(alleyGround(alley, alleyWidth, 41)) // Before the dressing, which rests things on it.
  root.add(alleyGround(cross, alleyWidth * .9, 43))
  root.add(floorFill(wallLines, [alley, cross, alleyA.map(fromPlan)], low))
  laneDressing(soup, decals, alley, alleyWidth, (x, z) => z < 10.2 /* the mouth and both shop fronts have no plain wall to dress */ || distToLine([x, z], cross) < 1.9 || abreast(x, z, .5, 2.4), low)
  // Rubbish along the foot of the extension walls in alley B: small flat strips and single items, alternating sides, left clear in the middle.
  {
    const rr = random(9091)
    for (let k = 0; k < alley.length - 1; k++) {
      const [ax, az] = alley[k], [bx, bz] = alley[k + 1]
      const len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, nx = -dz, nz = dx
      for (let u = .5 + rr() * 2; u < len - .5; u += 3 + rr() * 5) {
        if (rr() < (low ? .55 : .25)) continue
        const side = rr() < .5 ? -1 : 1, px = ax + dx * u, pz = az + dz * u
        if (pz < 6 || distToLine([px, pz], cross) < 1.7 || abreast(px, pz, .6, 2.4)) continue
        const pile = rubbishPile(.5 + rr() * .5, .2 + rr() * .08, litter, (['household', 'market', 'paper', 'builder'] as const)[Math.floor(rr() * 4)])
        const face = alleyWidth / 2 - .03
        pile.position.set(px + nx * side * face, 0, pz + nz * side * face)
        pile.rotation.y = Math.atan2(nz * side, -nx * side)
        pile.scale.y = .55
        piles.push(pile)
      }
    }
  }
  // Cables strung across the alley at several heights, and runs along the walls.
  const wr = random(88)
  for (let i = 0; i < (low ? 4 : 8); i++) {
    const k = Math.floor(wr() * (alley.length - 1)), t = wr()
    const [ax, az] = alley[k], [bx, bz] = alley[k + 1]
    const px = ax + (bx - ax) * t, pz = az + (bz - az) * t
    const len = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / len, nz = (bx - ax) / len
    const w = alleyWidth / 2 + .25, y = 5 + wr() * 7
    const curve = new T.CatmullRomCurve3([
      new T.Vector3(px + nx * w, y, pz + nz * w), new T.Vector3(px, y - .12 - wr() * .12, pz), new T.Vector3(px - nx * w, y, pz - nz * w)])
    const thick = .012 + wr() * .012, tone = wr() < .7 ? '#16181a' : '#44382c'
    if (takeSpace(curveStretches(curve, thick))) soup.add(new T.TubeGeometry(curve, 8, thick, 4), tone)
  }
  // Cables run forward along the lane high up, with a few tangles across it (study-0, moma96, blue0).
  // The bundle sits 0.2 m clear of the wall so the vertical pipes (face - 0.02) pass behind it and never cut through it.
  {
    const lane = alley.map(([x, z]) => new T.Vector3(x, 0, z)), seg: { s: number, len: number }[] = []
    let total = 0
    for (let k = 0; k < lane.length - 1; k++) { const len = lane[k].distanceTo(lane[k + 1]); seg.push({ s: total, len }); total += len }
    // The point on the lane at distance s, shifted o to the left of travel and raised to y.
    const lanePoint = (s: number, o: number, y: number) => {
      let k = 0
      while (k < seg.length - 1 && s > seg[k].s + seg[k].len) k++
      const t = Math.max(0, Math.min(1, (s - seg[k].s) / seg[k].len)), a = lane[k], b = lane[k + 1]
      const dx = (b.x - a.x) / seg[k].len, dz = (b.z - a.z) / seg[k].len
      return new T.Vector3(a.x + (b.x - a.x) * t - dz * o, y, a.z + (b.z - a.z) * t + dx * o)
    }
    // A run from s0 to s1 at offset o: straight between brackets every 2.5 m, sagging a little.
    const run = (s0: number, s1: number, o: number, y: number, rad: number, color: string, sag = .04) => {
      const pts: T.Vector3[] = []
      for (let s = s0, i = 0; s <= s1; s += 1.25, i++) pts.push(lanePoint(s, o, y - (i % 2 ? sag : 0)))
      const hook = (s: number, py: number) => lanePoint(s, Math.sign(o) * (alleyWidth / 2 + .03), py)
      if (pts.length > 1) pts.unshift(hook(s0 - .05, pts[0].y)), pts.push(hook(s1 + .05, pts[pts.length - 1].y)) // Into the wall.
      if (pts.length > 1) soup.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), pts.length * 3, rad, 5), color)
    }
    const br = random(4242)
    const wallSide = alleyWidth / 2 - .22
    // The low run of pipe along the left wall is now the bracketed one in lane-trunk.ts.
    // A second thinner bundle higher up on the same side, and a few cables higher still on the other.
    for (let s0 = 3; s0 < total; s0 += 9 + br() * 9) run(s0, Math.min(total, s0 + 6 + br() * 8), wallSide - .02, 4.1 + br() * 2.5, .014 + br() * .01, '#16181a')
    for (let s0 = 6; s0 < total; s0 += 12 + br() * 10) run(s0, Math.min(total, s0 + 5 + br() * 7), -wallSide + .05, 3.6 + br() * 3, .012 + br() * .01, '#16181a')
  }

  // A wall stair up to a first-storey gallery with a cage on the open side, as in study-4 and blue5. Off: no source places it here.
  if (stairEnabled) {
    const c = stair.edge - stair.width / 2, along = (s: number, off: number) => {
      const p = pointAt(s)
      return { x: p.x + p.nx * off, z: p.z + p.nz * off, yaw: Math.atan2(p.dx, p.dz) }
    }
    for (let k = 0; k < stair.treads; k++) {
      const a = along(stair.s + (k + .5) * stair.tread, c)
      plain[1].part.box(a.x, stairRise * (k + 1) / 2, a.z, stair.width, stairRise * (k + 1), stair.tread - .004, a.yaw)
    }
    const flight = stair.treads * stair.tread, mid = along(stair.s + flight + stair.run / 2, c)
    plain[1].part.box(mid.x, storeyRise - .07, mid.z, stair.width, .14, stair.run, mid.yaw)
    const open = c - stair.width / 2 + .02
    for (let u = 0; u <= stair.run; u += .16) {
      const a = along(stair.s + flight + u, open)
      soup.box('#2f3331', a.x, storeyRise + .5, a.z, .02, 1.0, .02, a.yaw)
    }
    for (const y of [storeyRise + .08, storeyRise + .55, storeyRise + 1.02]) {
      const a = along(stair.s + flight + stair.run / 2, open)
      soup.box('#2f3331', a.x, y, a.z, .03, .03, stair.run, a.yaw)
    }
    const lo = along(stair.s, open), hi = along(stair.s + flight, open)
    soup.add(new T.TubeGeometry(new T.LineCurve3(new T.Vector3(lo.x, .95, lo.z), new T.Vector3(hi.x, storeyRise + .95, hi.z)), 1, .025, 6), '#2f3331')
    // The way down at the far end, a mirror of the way up, with its rail.
    for (let k = 0; k < stair.treads; k++) {
      const a = along(stair.s + flight + stair.run + (k + .5) * stair.tread, c), h = Math.max(.02, storeyRise - stairRise * (k + 1))
      plain[1].part.box(a.x, h / 2, a.z, stair.width, h, stair.tread - .004, a.yaw)
    }
    const top = along(stair.s + flight + stair.run, open), end = along(stair.s + 2 * flight + stair.run, open)
    soup.add(new T.TubeGeometry(new T.LineCurve3(new T.Vector3(top.x, storeyRise + .95, top.z), new T.Vector3(end.x, .95, end.z)), 1, .025, 6), '#2f3331')
    // A tin roof over the passageway on posts, and a door part way along the wall.
    const roof = along(stair.s + flight + stair.run / 2, c)
    soup.box('#5b6a62', roof.x, storeyRise + 2.25, roof.z, stair.width + .35, .04, stair.run + .3, roof.yaw)
    for (const u of [0, stair.run / 3, 2 * stair.run / 3, stair.run]) {
      const a = along(stair.s + flight + u, open)
      soup.box('#2f3331', a.x, storeyRise + 1.12, a.z, .05, 2.25, .05, a.yaw)
    }
    for (const u of [2.5, 7.5]) {
      const door = along(stair.s + flight + u, stair.edge + .04)
      soup.box('#4a3a2b', door.x, storeyRise + .98, door.z, .08, 1.96, .95, door.yaw)
    }
  }
  // A few board bridges over the alley, as thin as a plank.
  // The photographs show open sky above the lanes (study-0, moma96): only three thin board bridges stay, narrow strips set high.
  for (const a of awnings.filter((_, i) => i % 3 === 1)) {
    const sheet = new T.BoxGeometry(awningWidth, .03, .16)
    sheet.rotateX(a.tilt)
    soup.add(sheet, ['#4b4f4a', '#6b5a40', '#5a6a60', '#7a4a3a'][a.color], a.x, a.y, a.z, a.yaw)
  }
  // Hung tubes over both road shop doors, and a sideways gate pushed open on the cycle shop (study-4, city2).
  for (const s of shops) {
    // Keung's has its own front (street-props.ts); a stair has neither.
    if (s.kind === 'provisions' || s.kind === 'stair') continue
    // Only every other front keeps a lamp, so pools of light alternate with dark stretches.
    const lit = s.kind === 'repair' || s.kind === 'noodle' || s.kind === 'barber' || s.kind === 'dentist'
    // Under the overhanging extensions there is room for a tube at door height only.
    const yaw = Math.atan2(s.nx, s.nz), front = new T.Group()
    front.position.set(s.x, 0, s.z)
    front.rotation.y = yaw
    const lamp = hungTube(Math.min(1.2, s.width - .6), lit ? .55 : 0) // Dead unless this front is one of the lit ones.
    lamp.position.set(0, 2.6, -.12)
    lamp.rotation.y = Math.PI / 2
    if (s.kind !== 'barber') front.add(lamp) // The hairdresser's hangs over its side door (barber-side.ts).
    if (s.kind === 'barber') {
      const sign = enamel('\u{6c38}\u{5b89}\u{9aee}\u{5ec8}', 1.7, .4, '#e6dab5', '#7a241c', 0, 'HAIR SALON')
      sign.position.set(0, 3.2, -.24)
      sign.rotation.y = Math.PI
      front.add(sign)
    }
    // The cycle shop and noodle factory share one rolled shutter, sized to each opening. The hairdresser's front is closed.
    // Coil, box and tracks sit in the wall's thickness, not out past it.
    if (s.kind === 'cycle' || s.kind === 'noodle') {
      const shutter = rollShutter(s.kind === 'cycle' ? s.width - .06 : s.width - .64, 2.5)
      shutter.position.z = .1
      front.add(shutter)
    }
    else if (s.kind !== 'dentist' && s.kind !== 'barber') front.add(shopGate(s)) // The clinic and the cycle shop have their own gates; the passage has none.
    detail.add(front)
    if (lit) {
      // One weak light under the fitting, and its smear on the wet paving. The noodle shop's stutters.
      const spill = new T.PointLight('#dce8ff', 2.4, 4.6, 1.6)
      spill.position.set(s.x - s.nx * .45, 2.4, s.z - s.nz * .45)
      root.add(spill)
      const smear = new T.Mesh(new T.PlaneGeometry(.9, 1.9).rotateX(-Math.PI / 2), wetSmear())
      smear.position.set(s.x - s.nx * .7, .04, s.z - s.nz * .7)
      smear.rotation.y = yaw
      root.add(smear)
      if (s.kind === 'noodle') (root.userData.tickers ??= []).push((time: number) => {
        const phase = time % 13
        spill.intensity = phase > .8 || Math.sin(phase * 61) + Math.sin(phase * 23) > -.2 ? 2.4 : .4
      })
    }
  }
  // Shop interiors: the cycle repair shop and (later) the barber, reusing the lane's fittings.
  for (const s of shops) {
    const room = new T.Group()
    room.position.set(s.x, 0, s.z)
    room.rotation.y = Math.atan2(s.nx, s.nz)
    root.add(room)
    ;(root.userData.rooms ??= []).push(room)
    if (s.kind === 'barber') {
      // The salon is built with its facade at local +x and the shop towards -x, so it is turned to face into the lot.
      const salonRoom = hairdresser(salon.advance)
      room.rotation.y = Math.atan2(s.nz, -s.nx)
      room.position.set(s.x + s.nx * salon.advance, 0, s.z + s.nz * salon.advance)
      // Flip the lettering before merging the fixed fittings. Actors and the mirror stay separate.
      openSalonSide(salonRoom, salon.advance)
      mirrorSalon(salonRoom)
      settle(salonRoom)
      room.add(salonRoom)
      barberWashBay(root, s)
      // The barber, his customer, the mirror and the pole, placed in the salon's own frame.
      const barber = worker(false, new T.Vector3(salon.x + layout.chairX - barberSpot.x, 1.315, salon.z + layout.seats[0] - barberSpot.z).applyAxisAngle(new T.Vector3(0, 1, 0), -2.98))
      barber.model.position.set(barberSpot.x - salon.x, 0, barberSpot.z - salon.z)
      barber.model.rotation.y = 2.98
      const client = customer()
      client.model.position.set(layout.chairX, 0, layout.seats[0])
      client.model.rotation.y = Math.PI / 2
      // A live reflection is a second render of the scene, so only High pays for it, and only close by.
      const liveMirror = tier === 'high' && !matchMedia('(pointer: coarse)').matches
      const pane = salonMirror(0, 0, !liveMirror)
      // The reflection redraws the whole street, so from beyond the lane (9 m) the glass keeps the last picture it took.
      let taken = false
      const reflect = pane.onBeforeRender.bind(pane), here = new T.Vector3(), eye = new T.Vector3()
      if (liveMirror) pane.onBeforeRender = (renderer, scene, camera, geometry, material, group) => {
        if (taken && here.setFromMatrixPosition(pane.matrixWorld).distanceTo(eye.setFromMatrixPosition(camera.matrixWorld)) > 9) return
        taken = true
        reflect(renderer, scene, camera, geometry, material, group)
      }
      // The block camera draws only layer 0.
      pane.layers.set(0)
      salonRoom.add(barber.model, client.model, pane)
      // Warm shop light from inside so the doorway glows against the dark road, as in the 1980s shop photographs.
      if (!low) {
        const glow = new T.PointLight('#ffc47a', 1.1, 4, 1.6) // the one light for the salon's one lamp
        glow.position.set(s.x + s.nx * 1.3, 2.45, s.z + s.nz * 1.3)
        root.add(glow)
      }
      ;(root.userData.tickers ??= []).push((time: number, dt: number, at: T.Vector3) => {
        const near = room.position.distanceToSquared(at) < 100
        barber.model.visible = client.model.visible = near
        if (liveMirror) pane.visible = near
        if (!near) return
        barber.update(time, dt, at)
        client.update(time, dt, at)
      })
    }
    if (s.kind === 'store' || s.kind === 'dentist') fittings.push(originalShop(room, s.kind, low))
    if (s.kind === 'store') storeGoods(room)
    if (s.kind === 'provisions') keungShop(root, room, s, low, cladding.get(s.lot)!)
    if (s.kind === 'noodle' || s.kind === 'repair') laneWorkshop(room, s, low, root, cladding.get(s.lot)!)
    if (s.kind === 'stair') {
      stairwell(room, s.width, '12')
      // The clinic's taller ground floor is on the same lot: close the wall above the stair door.
      const top = groundHeight(s.lot)
      if (top > 2.95) box(room, [0, (2.95 + top) / 2, .08], [s.width + .02, top - 2.95, .16], wallFinish('cement', 31, '#8c8576', .9))
      settle(room)
    }
    if (s.kind === 'cycle') {
      openShop(room, 0, 1, 0)
      cycleClutter(room, false)
      cycleRoom(room, low)
      const sign = enamel('\u{5408}\u{8a18}\u{55ae}\u{8eca}', 1.9, .46, '#e2d5b0', '#1f4a3a', 0, 'HOP KEE CYCLES')
      // Clear of the road lintel, and off centre so the facade downpipe does not cross the lettering.
      sign.position.set(-.45, 2.84, -.16)
      sign.rotation.y = Math.PI
      room.add(sign)
      settle(room)
      cycleMechanic(room)
    }
    workshopGoods(room, s.kind)
  }
  // Everything small and still is merged by material so a phone draws a few hundred meshes, not a thousand.
  detail.add(...decals.filter(d => d.isMesh), ...piles, ...tubes)
  shareMaterials(detail)
  batch(detail)
  for (const d of decals) if (d.userData.paper) claim(new T.Box3().setFromObject(d))
  root.add(...raw.meshes())
  root.add(soup.mesh(), detail, billboards(), ...decals.filter(d => !d.isMesh)) // Lamps and halos must stay out of the batching.
  for (const p of plain) if (p.part.parts.length) {
      // Street and sky bounce: undersides of the slabs were pure black, so give them a faint lift of their own colour.
      const m = neglected(p.make() as T.MeshStandardMaterial)
      m.emissive = new T.Color(p.tint)
      m.emissiveIntensity = .07
      root.add(p.part.mesh(m))
    }
  // The matched road front hangs on the walls just built.
  const signs = photoSigns(facadeDepth(root))
  root.add(streetBoards(facadeDepth(root, -50, 45)))
  shareMaterials(signs)
  batch(signs)
  root.add(signs)
  crossLights(root, low)
  root.add(laneSigns(root)) // Notices and painted boards on flat wall only.
  // The road, its pavement and a dark ground under the whole block.
  const under = new T.Mesh(new T.PlaneGeometry(500, 500), new T.MeshLambertMaterial({ color: '#2a2925' }))
  under.rotation.x = -Math.PI / 2; under.position.y = -.34 // Below the deepest pit and gutter of the lane floors.
  root.add(under)
  // Painted asphalt and paving slabs, darkened so the wet pavement does not glare against the block.
  const asphalt = paintedAsphalt(), slabs = paintedPaving()
  asphalt.color.set('#8a8a86')
  slabs.color.set('#8b877f')
  box(root, [0, -.11, -9.4], [300, .14, 14], asphalt)
  box(root, [0, .02, -.7], [300, .14, 3.8], slabs)
  if (!low) surfaceDetail(root)
  if (!low) grot(root)
  shed(root)
  return root
}
