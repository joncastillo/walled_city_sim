import { upperRail } from './stair-rail-upper'
import { roofWashing } from './roof-washing'
import { brushStair } from './brush-stair'
import { brushFloor } from './brush-floor'
import { toiletExtras } from './toilet-extras'
import { slidingSash } from '../../../../components/architecture/sliding-sash'
import { upperFittings } from './upper-fittings'
import { ninthFittings } from './ninth-fittings'
import { neighbourWindow } from './neighbour-windows'
import { washDress } from './washroom-dress'
import { dressShower } from './shower-dress'
import { dumplingSquatPan } from './dumpling-squat-pan'
import { washroomFittings } from './washroom-fittings'
import { opening as link } from '../../../../components/architecture/workshop-link'
import * as T from 'three'
import { registerRoom } from '../../../../engine/batch-visibility'
import { box, rod } from '../../../../engine/objects'
import { about, tag } from '../../../../engine/tag'
import { flightLitter } from './litter'
import { sinkGrout } from '../../../../materials/grout'
import { wallFinish, withRelief } from '../../../../materials/wall-finish'
import { aged } from '../../../../materials/oxidation'
import { aerials } from './aerials'
import { roofMast } from '../../../../components/electrical/roof-mast'
import { pigeonLoft } from '../../../../components/architecture/pigeon-loft'
import { firstEntry, floorY, inner, lot, stack, stair, stairDoor, toilets, top, toiletDoor, toiletWalls } from './plan'
import { bucketAndScoop, pailFoot, rationedFrom, shower, wallBasin } from '../../../../components/plumbing/wet-kit'
import { stairLeaves } from './stair-litter'
import { b1Part, hasB1Part } from '../../../../components/architecture/b1-parts'
import { photoParts } from '../../../../components/architecture/b1-parts/photo'
import { furnishCorner } from './corners'
import { atticFrom, doorWall, fitted, doorway, floorPlan, ladder, street, windowsOn, type Placed, rect } from './layout'
import { alcove } from './rooms/alcove'
import { doorHead, wallThickness } from './rooms/module'
import { stairLanding, stairTread } from '../../../../components/props/ground'
import { meisMaterials, meisRoomSurfaces } from './rooms/meis-home/surfaces'
import { clinicRoomSurfaces, clinicMaterials } from './clinic-finish'
import { acupuncturistSurfaces } from './acupuncturist-finish'
import { brothelSurfaces } from './brothel-finish'
import { sewingSurfaces } from './sewing-finish'
import { brushSurfaces } from './brush-finish'
import { meiFloor, meiToilet, meiLadder, meiUpstairs, meiWashroom, meiDoor } from './mei-finish'
import { roofTenements } from './roof-tenements'
import { plankSteps, roofStepTimber } from './roof-steps'
import { meiLamps } from './lamps'
import { altarRoomFinish } from './altar-room-finish'
import { altarRoomWalls } from './altar-room-walls'
import { atticFinish } from './attic-finish'
import { atticWalls } from './attic-walls'
import { floorFittings } from './fittings'
import { agedPail, dressWash } from './toilet-wear'
import { dampWell, dressUpper, plasterWell } from './stair-wear'
import { tileTheatre } from './theatre-tiles'
import { paintTheatreWalls } from './clinic-partitions'
import { surfaceTheatre } from './theatre-surfaces'
import { theatreFittings } from './theatre-fittings'
import { laneFinish } from './lane-finish'
import { lightMeiFloors } from './lighting'
import { stairDetail, stairRail, stairServices } from './stair-detail'
import { clinicBills } from './bills'
import { stairBills } from './stair-bills'
import { upperClinicRoom } from './upper-clinic'
import { upperLanding } from './upper-landing'
import { passageSurfaces } from './passage-finish'
import { treadParts, wearTiles } from './stair-treads'
import { upperFloorDetails } from './upper-details'
import { downpipe } from '../../../../components/plumbing/downpipe'
import { tenthFlats } from './tenth-flats'
import { tenthToilet } from './tenth-toilets'
import { roofFittings } from './roof-fittings'
import { familyFinish } from './family-finish'
import { landingNorthWall } from './landing-wall'
import { landingEast } from './landing-east'
import { neighboursEastWall } from './neighbours-finish'
import { southFace } from './south-face'
import { neighbourWestWall } from './neighbour-west-wall'
import { westFace } from './west-face'

// The bare building: outer walls, floors and one stair. Nothing is furnished.
export function meiBuilding(parent: T.Group, scene?: T.Scene) {
  const g = new T.Group()
  parent.add(g)
  const concrete = withRelief(wallFinish('cement', 33, '#8f8c84', .9))
  const outer = withRelief(laneFinish(wallFinish('plaster', 41, '#a7a294', 1.1, undefined, new T.Vector4(stack.x, stack.z, stack.z, stack.z))))
  const inside = withRelief(wallFinish('plaster', 58, '#b9b3a0', .7))
  const shopFront = laneFinish(wallFinish('plaster', 58, '#b9b3a0', .7))
  const raw = laneFinish(wallFinish('bare', 62, '#b4aa94', 1))
  const rail = aged('#6b5142'), iron = aged('#55514a')
  const porcelain = wallFinish('plaster', 77, '#d8d6cc', .4), drain = aged('#4d4a45')
  const { west, east, north, south } = lot

  function span(a: number, b: number, c: number, d: number, low: number, high: number, finish: T.Material) {
    box(g, [(a + b) / 2, (low + high) / 2, (c + d) / 2], [b - a, high - low, d - c], finish)
  }
  const unseen = new T.MeshStandardMaterial({ visible: false })
  const leafWood = aged('#7c6148'), panel = aged('#5d4634')
  // A door leaf standing open from its hinge, running into the room: (dx, dz) is one step along the leaf.
  function openLeaf(x: number, z: number, dx: number, dz: number, width: number, floor: number, wood: T.Material = leafWood, raised: T.Material = panel) {
    const part = (from: number, to: number, thick: number, low: number, top: number, finish: T.Material) => span(
      dx ? Math.min(x + dx * from, x + dx * to) : x - thick / 2, dx ? Math.max(x + dx * from, x + dx * to) : x + thick / 2,
      dz ? Math.min(z + dz * from, z + dz * to) : z - thick / 2, dz ? Math.max(z + dz * from, z + dz * to) : z + thick / 2,
      floor + low, floor + top, finish)
    part(0, width, .04, .012, doorHead - .02, wood)
    for (const [low, top] of [[.14, .84], [1.14, 1.86]]) part(.09, width - .09, .052, low, top, raised)
    part(width - .12, width - .07, .11, .98, 1.04, iron)
    // Marked so that wall paint passes over the joinery.
    for (const mesh of g.children.slice(-4)) mesh.userData.leaf = true
  }
  type Hole = { from: number, to: number, sill: number, head: number }
  // An outer wall with its openings. It runs along z on the east face, along x on the north and south.
  function face(side: 'north' | 'south' | 'east', low: number, high: number, floor: number, holes: Hole[]) {
    const finish = floor === floorY(10) ? raw : outer
    const [start, end] = side === 'east' ? [north, south] : [west, inner.east]
    const piece = (a: number, b: number, from: number, to: number) =>
      side === 'east' ? span(inner.east, east, a, b, from, to, finish)
        : side === 'north' ? span(a, b, north, inner.north, from, to, finish)
          : span(a, b, inner.south, south, from, to, finish)
    let at = start
    for (const { from, to, sill, head } of holes) {
      piece(at, from, low, high)
      if (sill > 0) piece(from, to, low, floor + sill)
      piece(from, to, floor + head, high)
      at = to
    }
    piece(at, end, low, high)
  }
  // The walls all round, then bars across every window.
  function shell(low: number, high: number, floor: number, rooms: Placed[], stairWindow: Hole[] = []) {
    const finish = floor === floorY(10) ? raw : outer
    span(west, inner.west, inner.north, inner.south, low, high, finish)
    const holes = { north: windowsOn('north', rooms), south: [...windowsOn('south', rooms), ...(rooms.length ? toilets.map(t => ({ ...t.vent, sill: 1.7, head: 2.05 })) : [])].sort((a, b) => a.from - b.from), east: [...stairWindow, ...windowsOn('east', rooms)] }
    // The former alcove vent on 9/F has been knocked down to the slab.
    if (floor === floorY(link.floor)) holes.north = [{ from: link.from, to: link.to, sill: 0, head: link.head }]
    if (scene) {
      // The room partitions change by floor. Use the enclosing shell and
      // its actual openings, including the flights and any attic ladder.
      const box = (a:number,b:number,c:number,d:number,e:number,f:number) =>
        new T.Box3(new T.Vector3(a,b,c), new T.Vector3(d,e,f))
      const openings = holes.east.map(h =>
        box(inner.east,floor+h.sill,h.from,inner.east,floor+h.head,h.to))
      for (const side of ['north','south'] as const) {
        const z = inner[side]
        for (const h of holes[side]) openings.push(box(h.from,floor+h.sill,z,h.to,floor+h.head,z))
      }
      for (const y of [floor,high]) {
        openings.push(box(stair.west,y,inner.north,stair.entry,y,stair.south))
        if (fitted.rooms && atticFrom.some(n => floorY(y === floor ? n+1 : n) === floor))
          openings.push(box(ladder.west,y,ladder.top,ladder.east,y,ladder.bottom))
      }
      registerRoom(scene,box(inner.west,floor,inner.north,inner.east,high,inner.south),openings)
    }
    for (const side of ['north', 'south', 'east'] as const) {
      face(side, low, high, floor, holes[side])
      if (floor === floorY(link.floor) && side === 'north') continue
      about(g, 'home-window-flat', () => { for (const { from, to, sill, head } of holes[side])
        for (let v = from + .12; v < to - .05; v += .17) {
          const [x, z] = side === 'east' ? [east - .07, v] : [v, side === 'north' ? north + .07 : south - .07]
          rod(g, [x, floor + sill, z], [x, floor + head, z], .011, iron, 6)
        } })
      if (fitted.rooms) about(g, 'home-window-flat', () => {
        const theirs = rooms.find(p => p.name === "Neighbour's flat" && p.room !== alcove)
        for (const hole of theirs ? windowsOn(side, [theirs]) : []) neighbourWindow(g, side, floor, hole, side === 'east' ? 1 : 4)
      })
      if (floor === floorY(7)) about(g, 'home-window-flat', () => ironwork(side, floor, holes[side]))
      // The dumpling works' rooms have sliding sashes; its stair window and washroom vents do not.
      if (floor === floorY(6)) about(g, 'home-window-flat', () => sashes(side, floor, windowsOn(side, rooms)))
      if (floor === floorY(8) && side === 'north') about(g, 'home-window-flat', () => swept(floor))
    }
  }

  function sashes(side: 'north' | 'south' | 'east', floor: number, holes: Hole[]) {
    for (const { from, to, sill, head } of holes) {
      const window = new T.Group(), mid = (from + to) / 2
      slidingSash(window, { width: to - from, height: head - sill, seed: Math.round(mid * 10) })
      if (side === 'east') window.position.set(inner.east + .035, floor + sill, mid)
      else window.position.set(mid, floor + sill, side === 'north' ? inner.north - .035 : inner.south + .035)
      window.rotation.y = side === 'east' ? -Math.PI / 2 : side === 'north' ? 0 : Math.PI
      window.traverse(o => { o.userData.excludeFromBake = true })
      g.add(window)
    }
  }

  // The clinic floor's window bars are tied by a flat rail, set in rusty collars over a drip ledge.
  function ironwork(side: 'north' | 'south' | 'east', floor: number, holes: Hole[]) {
    const rust = new T.MeshStandardMaterial({ color: '#6a3a1e', roughness: .9, metalness: .3 })
    const stone = new T.MeshStandardMaterial({ color: '#8a877c', roughness: .95 })
    const add = (geometry: T.BufferGeometry, finish: T.Material, u: number, y: number, depth: number) => {
      const mesh = new T.Mesh(geometry, finish)
      if (side === 'east') mesh.position.set(east - depth, y, u)
      else mesh.position.set(u, y, side === 'north' ? north + depth : south - depth)
      if (side === 'east') mesh.rotation.y = Math.PI / 2
      mesh.userData.excludeFromBake = true
      g.add(mesh)
    }
    for (const { from, to, sill, head } of holes) {
      const wide = to - from, mid = (from + to) / 2
      for (const y of [sill + .07, (sill + head) / 2, head - .07]) add(new T.BoxGeometry(wide, .022, .006), rust, mid, floor + y, .056)
      for (let v = from + .12; v < to - .05; v += .17) for (const y of [sill + .012, head - .012]) add(new T.BoxGeometry(.038, .024, .038), rust, v, floor + y, .07)
      if (sill > .3) add(new T.BoxGeometry(wide + .06, .035, .11), stone, mid, floor + sill - .018, .05)
    }
  }

  // Dirt the broom leaves along the foot of the walls, with scraps of paper and peel in it.
  function swept(floor: number) {
    const dirt = new T.MeshStandardMaterial({ color: '#17130e', roughness: 1, transparent: true, opacity: .3, depthWrite: false })
    const scraps = ['#bdb49a', '#c9822e', '#8d7a54', '#9a3a2c'].map(color => new T.MeshStandardMaterial({ color, roughness: .95 }))
    const lie = (geometry: T.BufferGeometry, finish: T.Material, x: number, y: number, z: number, turn: number) => {
      const mesh = new T.Mesh(geometry, finish)
      mesh.position.set(x, y, z)
      mesh.rotation.set(-Math.PI / 2, 0, turn)
      mesh.userData.excludeFromBake = true
      mesh.receiveShadow = true
      g.add(mesh)
    }
    const part = (n: number) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s) }
    const blot = new T.CircleGeometry(1, 9), scrap = new T.CircleGeometry(1, 4)
    for (let i = 0; i < 150; i++) {
      const along = part(i), off = .02 + part(i + 300) ** 2 * .3, edge = i % 3
      const x = edge === 2 ? inner.west + off : inner.west + along * (inner.east - inner.west)
      const z = edge === 0 ? inner.north + off : edge === 1 ? inner.south - off : inner.north + along * (inner.south - inner.north)
      // Nothing lies over the stair well.
      if (x > stair.west - .15 && x < stair.entry + .15 && z < stair.south + .15) continue
      lie(blot, dirt, x, floor + .004 + i * .000004, z, part(i + 7) * 6)
      g.children[g.children.length - 1].scale.set(.05 + part(i + 11) * .1, .03 + part(i + 13) * .06, 1)
      if (i % 3) continue
      lie(scrap, scraps[i % scraps.length], x + .05, floor + .006, z + .04, part(i + 17) * 6)
      g.children[g.children.length - 1].scale.set(.012 + part(i + 19) * .022, .01 + part(i + 23) * .012, 1)
    }
  }

  // Each room's wall on its door side.
  function partitions(low: number, high: number, floor: number, rooms: Placed[]) {
    const finish = floor === floorY(10) ? raw : inside
    for (const placed of fitted.rooms ? rooms : []) {
      for (const [a, b, c, d] of placed.room.walls ?? []) span(placed.x + a, placed.x + b, placed.z + c, placed.z + d, floor, high, finish)
      for (const [a, b, c, d] of placed.room.doors ?? []) span(placed.x + a, placed.x + b, placed.z + c, placed.z + d, floor + doorHead, high, finish)
      if (placed.wall === 'none') continue
      const [a, b, c, d] = doorWall(placed)
      if (placed.wall === 'closed') { span(a, b, c, d, low, high, finish); continue }
      const door = doorway(placed)
      if (door.along === 'x') {
        span(a, door.west, c, d, low, high, finish)
        span(door.east, b, c, d, low, high, finish)
      } else {
        span(a, b, c, door.north, low, high, finish)
        span(a, b, door.south, d, low, high, finish)
      }
      span(door.west, door.east, door.north, door.south, floor + doorHead, high, finish)
      // The acupuncturist's door stands open, modelled in Blender, and the old resident's is drawn open with their
      // room (eighth-home.ts). The closed leaf is still built, unseen, so the floor's light bake, matched by mesh
      // count, stays valid.
      const held = (placed.name === 'Acupuncturist\'s home' || fitted.rooms && placed.name === 'Old resident\'s room') && placed.room !== alcove
      if (placed.shut || held) {
        // A closed door leaf with its knob, and a strip of red New Year paper.
        const ns = door.along === 'x', mid = ns ? (door.north + door.south) / 2 : (door.west + door.east) / 2
        const along = (a: number, b: number, thick: number, low: number, top: number, finish: T.Material | string) => ns
          ? box(g, [(a + b) / 2, (low + top) / 2, mid], [b - a, top - low, thick], finish)
          : box(g, [mid, (low + top) / 2, (a + b) / 2], [thick, top - low, b - a], finish)
        const [from, to] = ns ? [door.west, door.east] : [door.north, door.south]
        const at = g.children.length
        along(from, to, .045, floor, floor + doorHead, rail)
        along(to - .14, to - .09, .1, floor + .98, floor + 1.03, iron)
        along((from + to) / 2 - .09, (from + to) / 2 + .09, .056, floor + 1.45, floor + 1.72, '#a3241c')
        if (held) for (const o of g.children.slice(at)) if (o instanceof T.Mesh) o.material = unseen
      } else {
        const into = placed.room.door!.side
        if (into === 'north') {
          const pale = placed.name === 'Acupuncture clinic' ? clinicMaterials().leaf : undefined
          // The clinic's leaf is modelled in Blender. The plain one is still built so the floor's light bake, matched
          // by mesh count, stays valid, and is hidden once the part is in.
          const at = g.children.length
          openLeaf(door.west + .02, door.south, 0, 1, door.east - door.west - .04, floor, pale, pale)
          const drawn = g.children.slice(at)
          if (pale && b1Part(g, 'clinic-door')) {
            tag(g.children[g.children.length - 1], 'home-doorframe').position.set(door.west + .02, floor, door.south)
            for (const o of drawn) if (o instanceof T.Mesh) o.material = unseen
          }
        }
        else if (into === 'south') {
          // The 2/F and 3/F corner doors are modelled with their frames; the plain leaf stays, unseen, for the floor's
          // light bake.
          const at = g.children.length
          openLeaf(door.west + .02, door.north, 0, -1, door.east - door.west - .04, floor)
          if ((floor === floorY(2) || floor === floorY(3)) && hasB1Part('sh2-corner-door'))
            for (const o of g.children.slice(at)) if (o instanceof T.Mesh) o.material = unseen
        }
        else if (into === 'east') {
          const wood = placed.name === 'Mei\'s home' ? meisMaterials().wood : undefined
          openLeaf(door.west, door.north + .02, -1, 0, door.south - door.north - .04, floor, wood, wood)
        } else openLeaf(door.east, door.north + .02, 1, 0, door.south - door.north - .04, floor)
      }
    }
  }

  // Some households have put in a seated toilet, as the cutaway draws. The pick is fixed by where it stands.
  const seated = (floor: number, t: typeof toilets[number]) => (Math.abs(Math.sin(floor * 12.9898 + t.west * 78.233)) * 43758.5453) % 1 < .45

  // A seated pan with its lid up, a low cistern on the wall and the waste out to the stack.
  function seatedToilet(x: number, back: number, floor: number) {
    const z = back - .4
    rod(g, [x, floor, z + .04], [x, floor + .24, z + .04], .105, porcelain, 12)
    rod(g, [x, floor + .241, z], [x, floor + .37, z], .175, porcelain, 16)
    rod(g, [x, floor + .371, z], [x, floor + .374, z], .122, iron, 16)
    const seat = new T.Mesh(new T.TorusGeometry(.148, .026, 8, 20), leafWood)
    seat.position.set(x, floor + .398, z)
    seat.rotation.x = Math.PI / 2
    g.add(seat)
    span(x - .1, x + .1, back - .26, back - .2, floor + .25, floor + .37, porcelain)
    box(g, [x, floor + .56, back - .23], [.3, .32, .025], porcelain)
    span(x - .23, x + .23, back - .19, back - .012, floor + .62, floor + .94, porcelain)
    span(x - .245, x + .245, back - .2, back - .006, floor + .941, floor + .975, porcelain)
    rod(g, [x - .16, floor + .86, back - .21], [x - .09, floor + .86, back - .21], .012, iron, 6)
    rod(g, [x + .14, floor + .62, back - .06], [x + .14, floor + .14, back - .06], .011, iron, 6)
  }

  // These floors' wash rooms are painted plaster over a cement floor. The others are tiled.
  const painted = (n: number) => n <= 4 || n === 7

  // Puts a toilet part on floor n: they are modelled standing on the first floor, and the floors are all one stack.
  function washPart(n: number, name: string) {
    // The tiled rooms (washroom-dress.ts) lay their own walls, floor and trap, and take the rest.
    if (n < 1 || (!painted(n) && /^(walls|floor|drain)/.test(name))) return false
    const lifted = new T.Group()
    if (!b1Part(lifted, name)) return false
    lifted.position.y = floorY(n) - floorY(1)
    dressWash(lifted, name, n)
    g.add(lifted)
    return true
  }

  // The toilet fittings are modelled in Blender (tools-project/blender/b1/wc.py). The plain stand-in is still
  // built so the floor's light bake, matched by mesh count, stays valid, and is hidden once the part is in.
  function modelled(n: number, t: typeof toilets[number], name: string, standIn: () => void) {
    const at = g.children.length
    standIn()
    const drawn = g.children.slice(at)
    // Static batching joins meshes by finish whatever their own visibility, so the finish is what is hidden.
    if (washPart(n, name + toilets.indexOf(t))) for (const o of drawn) o.traverse(m => { if (m instanceof T.Mesh) m.material = unseen })
  }

  // The toilets on a floor: a squat pan with its cistern up on the wall, or a seated one, and the drain out.
  function lavatories(floor: number, fittings = toilets, n = 0) {
    for (const t of fittings) {
      const x = (t.west + t.east) / 2, sits = seated(floor, t)
      about(g, sits ? 'home-seated-toilet' : 'shop-squat-pan', () => {
        if (sits) modelled(n, t, 'seated', () => seatedToilet(x, t.south, floor))
        else {
          modelled(n, t, 'pan', () => {
            span(x - .2, x + .2, t.south - .62, t.south - .1, floor, floor + .06, porcelain)
            span(x - .09, x + .09, t.south - .52, t.south - .2, floor + .061, floor + .064, iron)
          })
          modelled(n, t, 'cistern', () => {
            span(x - .2, x + .2, t.south - .16, t.south, floor + 1.95, floor + 2.2, porcelain)
            rod(g, [x, floor + 1.95, t.south - .08], [x, floor + .12, t.south - .08], .018, iron, 6)
            rod(g, [x + .17, floor + 1.95, t.south - .15], [x + .17, floor + 1.2, t.south - .15], .006, iron, 4)
          })
        }
        // Through the wall and along to the stack.
        rod(g, [x, floor + .08, stack.z], [stack.x, floor - .08, stack.z], .045, drain, 8)
      })
    }
  }

  // Walls, door, sink, shower and water bucket round each toilet upstairs.
  function washRooms(n: number, floor: number, high: number) {
    about(g, 'shop-washroom', () => {
      for (const [i, t] of toilets.entries()) {
        for (const [a, b, c, d] of toiletWalls(t)) span(a, b, c, d, floor, high, inside)
        const mid = (t.west + t.east) / 2
        span(mid - toiletDoor / 2, mid + toiletDoor / 2, t.north, t.north + .05, floor + doorHead, high, inside)
        // The door stands open inside, hung on the west jamb.
        if (fitted.rooms && n === meiFloor && i === meiToilet) meiDoor(g, floor)
        else {
          const standIn = () => openLeaf(mid - toiletDoor / 2 + .025, t.north + .05, 0, 1, toiletDoor - .06, floor)
          // 10/F has no light bake and the modelled door glared there: it takes its own (tenth-toilets.ts).
          if (fitted.rooms && n === 10) {
            const at = g.children.length
            standIn()
            for (const o of g.children.slice(at)) if (o instanceof T.Mesh) o.material = unseen
            tenthToilet(g, t, floor, i)
          } else modelled(n, t, 'door', standIn)
        }
        // Mei's has its own tiles, sink and ledge, from the photograph.
        if (fitted.rooms && n === meiFloor && i === meiToilet) meiWashroom(g, floor, high)
        else about(g, 'washroom-basin', () => modelled(n, t, 'basin', () => wallBasin(g, t.east - .05, floor, t.north + .36, -1)))
        about(g, 'shop-shower', () => modelled(n, t, 'shower', () => shower(g, t.east - .05, floor, t.south - .42, -1)))
        // The dumpling works' cooks wash off the flour and grease here.
        if (n === 6) about(g, 'shop-shower', () => dressShower(g, t, floor, n * 2 + i))
        // Lower floors have running water, and only some keep a bucket.
        if (n >= rationedFrom || (n + i) % 3) about(g, 'washroom-bucket', () => {
          // The tiled rooms' pail stands further back, clear of the open door and the side wall.
          const built = n > 4 && n !== 7 && n !== 10, from = g.children.length
          // Their floor stands 5 cm up (washroom-dress.ts), and the pail stands on the tiles.
          const x = t.west + (built ? .235 : .2), foot = floor + (built ? .05 : 0), z = t.south - (built ? .28 : .38)
          modelled(n, t, 'bucket', () => bucketAndScoop(g, x, foot, z, 0, true))
          if (!built) return
          for (const part of g.children.slice(from)) agedPail(part, foot)
          // The Blender pail brings no shade or slops of its own, and the stand-in's are hidden with it.
          if (hasB1Part('bucket0')) pailFoot(g, t.west + .24, foot, z)
        })
        for (const part of ['walls', 'floor', 'ceiling', 'vent', 'drain']) washPart(n, part + i)
        if (fitted.rooms && n === meiFloor && i === meiToilet) continue
        // 1/F up to Mei's floor have their bulbs fitted with the other lamps.
        if (painted(n)) {
          toiletExtras(g, t, floor, n * 2 + i, n > meiFloor)
          washroomFittings(g, { west: t.west + .055, east: t.east - .055, north: t.north + .055, south: t.south - .005 }, floor, n * 2 + i, !seated(floor, t))
        } else washDress(g, t, floor, n * 2 + i, !seated(floor, t))
        // 6/F is the dumpling works.
        if (n === 6 && !seated(floor, t)) dumplingSquatPan(g, t, floor)
      }
    })
  }

  function ladderUp(n: number) {
    const low = floorY(n), h = floorY(n + 1) - low
    if (n === meiFloor) return about(g, 'home-core-rail', () => meiLadder(g, low, h))
    about(g, 'home-core-rail', () => {
      for (const x of [ladder.west + .12, ladder.east - .12])
        rod(g, [x, low, ladder.bottom], [x, low + h + .5, ladder.top - .26], .028, rail, 8)
      for (let i = 1; i < 10; i++) {
        const z = ladder.bottom + (ladder.top - ladder.bottom) * i / 10, y = low + h * i / 10
        rod(g, [ladder.west + .12, y, z], [ladder.east - .12, y, z], .018, iron, 6)
      }
    })
  }

  // The storeys whose flights take the modelled cheek, rail, infill, soffit and nosings.
  const modelledStair = (n: number) => n <= 3 || n >= 5 && n <= 7
  // Two flights and the half landing between floor n and the one above.
  function flights(n: number) {
    const low = floorY(n), h = floorY(n + 1) - low, rise = h / 16
    const entry = n ? stair.entry : firstEntry, head = entry - 8 * stair.tread
    const solid = g.children.length
    for (let i = 0; i < 8; i++) {
      const up = entry - i * stair.tread
      span(up - stair.tread, up, inner.north + .004, stair.mid - .05, Math.max(0, low + (i + 1) * rise - .2), low + (i + 1) * rise, concrete)
      const back = stair.turn + i * stair.tread, at = low + h / 2 + (i + 1) * rise
      span(back, back + stair.tread, stair.mid + .05, stair.south - .004, at - .2, at, concrete)
    }
    span(stair.west, stair.turn, inner.north + .002, stair.south - .002, low + h / 2 - .18, low + h / 2, concrete)
    // The longer half landing above the first flight.
    if (head > stair.turn) span(stair.turn, head, inner.north + .004, stair.mid, low + h / 2 - .18, low + h / 2, concrete)
    // The flights up to the roof are timber (roof-steps.ts). The concrete stays, unseen, for 10/F's baked light.
    if (n === 10) for (const old of g.children.slice(solid)) (old as T.Mesh).material = unseen
    // Small square tiles with grooved nosings on every step (P38), and the mosaic landing inside the street
    // door (P22).
    about(g, n === 10 ? 'home-roof-steps' : 'home-stair-steps', () => {
      if (n === 10) {
        plankSteps(g, low, rise, false, true)
        return roofStepTimber(g, low, rise)
      }
      if (n === 9) plankSteps(g, low, rise, true)
      const step = (x: number, y: number, z: number, wide: number, yaw: number, variant: number) => {
        const piece = stairTread(wide, stair.tread, rise, variant % 3)
        piece.position.set(x, y, z)
        piece.rotation.y = yaw
        if (modelledStair(n)) treadParts(piece, wide, variant + n * 2 + (yaw > 0 ? 0 : 3))
        const laid = sinkGrout(piece)
        if (modelledStair(n)) wearTiles(laid)
        dressUpper(laid, 'treads', n)
        g.add(laid)
      }
      const up = stair.mid - .05 - inner.north - .004, back = stair.south - .004 - stair.mid - .05
      for (let i = 0; i < 8; i++) {
        step(entry - i * stair.tread + .006, low + (i + 1) * rise + .001, inner.north + .004 + up / 2, up, Math.PI / 2, i)
        if (n !== 9) step(stair.turn + i * stair.tread - .006, low + h / 2 + (i + 1) * rise + .001, stair.mid + .05 + back / 2, back, -Math.PI / 2, i + 1)
      }
      if (n) return
      // The mosaic runs wall to wall across the entrance.
      const hall = stair.south - inner.north - .008, landing = stairLanding(hall, .68, .01, false, true)
      landing.position.set(entry + .7, 0, inner.north + .004 + hall / 2)
      landing.rotation.y = Math.PI
      g.add(sinkGrout(landing))
      // The worn dark sill behind the mosaic.
      span(entry, entry + .05, inner.north + .004, inner.north + .004 + up, 0, .045, wallFinish('cement', 91, '#5a574a', .3))
    })
    // The cheek, rail and soffit after P38.
    const detail = g.children.length
    if (modelledStair(n)) stairDetail(g, n, entry)
    // Added after the floors above 1/F were baked, so lit live there.
    if (n > 1) for (const part of g.children.slice(detail)) part.traverse(o => { o.userData.excludeFromBake = true })
    // The closed side of the flight steps up beside the rail in broken render blocks (P38).
    about(g, 'home-stair-steps', () => {
      const render = wallFinish('cement', 92, '#b0a98f', .3)
      // Debris on the treads.
      g.add(flightLitter(95 + n, entry, low, rise, inner.north, n >= 2 && n <= 7))
      if (n <= 1) g.add(stairLeaves(n, entry))
      // Above 1/F the modelled cheek takes their place, but the floor's light bake counts these, so they stay, unseen.
      const blocks = g.children.length
      for (let i = 0; n > 1 && i < 8; i++) {
        const front = entry - i * stair.tread, y = low + (i + 1) * rise, z = stair.mid - .105
        box(g, [front - stair.tread / 2 - .012, y + .035, z], [stair.tread - .025, .07, .13], render)
        for (let k = 0; k < 3; k++) box(g, [front - .05 - k * .075, y + .074, z + (k % 2) * .014], [.062 - (i + k) % 3 * .008, .012, .09], render).rotation.y = (k - 1) * .14
        box(g, [front - .02 - (i % 3) * .012, y + .012, z - .06 - (i % 2) * .02], [.05 + (i % 3) * .015, .025, .045], render).rotation.y = i * .7
      }
      if (modelledStair(n) || n === 9 || n === 10) for (const old of g.children.slice(blocks)) (old as T.Mesh).material = unseen
    })
    // Where the modelled rail is, it replaces the plain rods, which stay unseen so the light bake's mesh count holds.
    const plain = g.children.length
    if (n > 3) about(g, 'home-core-rail', () => {
      rod(g, [entry, low + .9, stair.mid - .09], [n ? stair.turn : head, low + h / 2 + .9, stair.mid - .09], .024, rail, 8)
      if (!n) rod(g, [head, low + h / 2 + .9, stair.mid - .09], [stair.turn, low + h / 2 + .9, stair.mid - .09], .024, rail, 8)
      rod(g, [stair.turn, low + h / 2 + .9, stair.mid + .09], [stair.entry, low + h + .9, stair.mid + .09], .024, rail, 8)
      rod(g, [stair.turn, low + h / 2, stair.mid], [stair.turn, low + h / 2 + .95, stair.mid], .03, rail, 8)
    })
    // The flights into and out of the family home on 5/F and the flight up from 8/F have the modelled rail too, lit
    // live. So does the brush works' flight, which has a barred balustrade of its own.
    const bare = g.children.length
    let railed = n === 7 || n === 9
    if (n === 4 || n === 5 || n === 8) about(g, 'home-core-rail', () => { railed = stairRail(g, n) })
    // The flight to the roof has a welded balustrade of its own.
    if (n === 10) about(g, 'home-core-rail', () => { upperRail(g, n, entry); railed = true })
    for (const part of g.children.slice(bare)) part.traverse(o => { o.userData.excludeFromBake = true })
    if (railed) for (const old of g.children.slice(plain, bare)) old.traverse(o => { if (o instanceof T.Mesh) o.material = unseen })
    if (n === 9) brushStair(g)
  }

  // The stair's own walls: a doorway on to each floor, and a wall behind the half landing.
  function well(low: number, high: number, floor: number) {
    const finish = floor === floorY(10) ? raw : inside
    const s = stair.south
    span(stair.west - .12, stairDoor.from, s, s + .12, low, high, finish)
    span(stairDoor.to, inner.east, s, s + .12, low, high, finish)
    span(stairDoor.from, stairDoor.to, s, s + .12, floor + 2.05, high, finish)
    span(stair.west - .12, stair.west, inner.north, s, low, high, finish)
  }

  // Street level: the stair door and the open fronts.
  about(g, 'home-walls', () => {
    const high = floorY(1) - .2
    span(west, east, north, south, -.14, .004, concrete)
    span(west, inner.west, inner.north, inner.south, .004, high, outer)
    span(west, inner.east, north, inner.north, .004, high, outer)
    span(west, inner.east, inner.south, south, .004, high, outer)
    const fronts = street.map(p => ({ from: p.z, to: p.z + p.room.depth, sill: 0, head: 2.3 }))
    face('east', .004, high, 0, [{ from: inner.north, to: stair.south - .05, sill: 0, head: 2.3 }, ...fronts])
    span(stair.west - .12, inner.east, stair.south, stair.south + .12, .004, high, inside)
    span(stair.west - .12, stair.west, inner.north, stair.south, .004, high, inside)
    // The street door stands open, back against the north wall.
    const before = g.children.length
    openLeaf(inner.east - .004, inner.north + .062, -1, 0, .5, .004)
    // The folding door and its frame (tools-project/blender/b1/streetdoor.py). The plain leaf stays, unseen, so the
    // ground floor's baked light keeps its layout.
    if (hasB1Part('streetdoor')) {
      for (const leaf of g.children.slice(before)) leaf.traverse(o => { if (o instanceof T.Mesh) o.material = unseen })
      const door = new T.Group()
      b1Part(tag(door, 'home-doorframe'), 'streetdoor')
      photoParts(door)
      door.traverse(o => { o.userData.excludeFromBake = true })
      g.add(door)
    }
  })
  // The wall that seals off the back half, where the other shop is.
  about(g, 'home-walls', () => {
    const at = rect(street[0]).west
    span(at - wallThickness, at, stair.south + .12, inner.south, .004, floorY(1) - .2, inside)
  })
  // The shop's own walls.
  about(g, 'shop-salon-walls', () => {
    const high = floorY(1) - .2
    for (const p of street) {
      // On the street face the lintel above 2.3 is already there, so the shop's wall stops under it.
      const front = (a: number) => p.x + a > inner.east - .001
      const top = (a: number) => front(a) ? 2.3 : high
      for (const [a, b, c, d] of p.room.walls ?? []) span(p.x + a, p.x + b, p.z + c, p.z + d, .004, top(a), front(a) ? shopFront : inside)
      for (const [a, b, c, d] of p.room.doors ?? []) span(p.x + a, p.x + b, p.z + c, p.z + d, doorHead, top(a), front(a) ? shopFront : inside)
    }
  })
  // The shop's toilet, on the same stack.
  lavatories(.004, [toilets[1]])
  about(g, 'home-core-steps', () => flights(0))
  stairServices(g)

  const starts = [0]
  for (let n = 1; n <= top; n++) {
    starts.push(g.children.length)
    const y = floorY(n), roof = n === top
    // The floor, open over the flights.
    about(g, roof ? 'home-roof-floor' : 'home-walls', () => {
      span(inner.west, inner.east, stair.south, inner.south, y - .2, y, concrete)
      // Above a ladder the floor is cut open.
      if (fitted.rooms && atticFrom.includes(n - 1)) {
        span(inner.west, stair.west, inner.north, ladder.top, y - .2, y, concrete)
        span(inner.west, stair.west, ladder.bottom, stair.south, y - .2, y, concrete)
        span(ladder.east, stair.west, ladder.top, ladder.bottom, y - .2, y, concrete)
      } else span(inner.west, stair.west, inner.north, stair.south, y - .2, y, concrete)
      span(stair.entry, inner.east, inner.north, stair.south, y - .2, y, concrete)
    })
    if (roof) {
      about(g, 'home-roof-parapet', () => {
        for (const [a, b, c, d] of [[west, inner.east, north, inner.north], [west, inner.east, inner.south, south],
          [west, inner.west, inner.north, inner.south], [inner.east, east, north, south]]) span(a, b, c, d, y - .2, y + 1, outer)
      })
      // The stair head.
      about(g, 'home-walls', () => {
        well(y, y + 2.3, y)
        span(stair.west - .12, inner.east, inner.north, stair.south + .12, y + 2.3, y + 2.42, concrete)
      })
      // The roof objects from the old building: aerials, the lashed mast and the pigeon loft.
      aerials(g, y, false)
      const mast = roofMast()
      mast.position.set(-5.2, y, 1.3)
      mast.rotation.y = Math.PI
      g.add(tag(mast, 'home-aerials'))
      const loft = pigeonLoft(61)
      loft.position.set(-7.22, y, -3.5)
      g.add(tag(loft, 'home-pigeon-loft'))
      break
    }
    const high = floorY(n + 1) - .2, rooms = floorPlan(n)
    if (fitted.rooms && atticFrom.includes(n)) ladderUp(n)
    if (fitted.rooms) furnishCorner(g, n, y)
    // 10/F is the tenants' own storey on the old roof; Mei tells its story instead of the plain wall lines.
    about(g, n === 10 ? 'home-roof-extension' : 'home-walls', () => {
      shell(y - .2, high, y, rooms, [{ from: -3.6, to: -2.7, sill: 1, head: 2.1 }])
      well(y, high, y)
      partitions(y, high, y, rooms)
      if (n === 10 && fitted.rooms) roofTenements(g, y, rooms)
      lavatories(y, toilets, n)
      washRooms(n, y, high)
    })
    about(g, 'home-core-steps', () => flights(n))
    if (fitted.rooms && n === 1) about(g, 'home-walls', () => passageSurfaces(g, y, high))
    const needles = rooms.find(p => p.name === 'Acupuncture clinic' && p.room !== alcove)
    if (fitted.rooms && needles) about(g, 'home-walls', () => {
      const a = rect(needles), gate = doorway(needles), [eastWin, southWin] = needles.room.windows, wc = toilets[1]
      clinicRoomSurfaces(g, {
        ...a, floor: y, ceiling: high,
        washroom: { east: wc.east, north: wc.north, doorFrom: (wc.west + wc.east - toiletDoor) / 2, doorTo: (wc.west + wc.east + toiletDoor) / 2, head: doorHead },
        door: { from: gate.west, to: gate.east, head: doorHead },
        eastWindow: { from: a.north + eastWin.from, to: a.north + eastWin.to, sill: eastWin.sill, head: eastWin.head },
        southWindow: { from: a.west + southWin.from, to: a.west + southWin.to, sill: southWin.sill, head: southWin.head },
      })
    })
    const [home, corner] = [false, true].map(back => rooms.find(p => p.name === 'Acupuncturist\'s home' && (p.room === alcove) === back))
    if (fitted.rooms && home && corner) about(g, 'home-walls', () => {
      const a = rect(home), gate = doorway(home), back = doorway(corner), [win] = home.room.windows, [light] = corner.room.windows, wc = toilets[0], mid = (wc.west + wc.east) / 2
      acupuncturistSurfaces(g, {
        floor: y, ceiling: high, home: a, corner: rect(corner),
        washroom: { west: wc.west + .05, east: wc.east - .05, north: wc.north + .05, south: wc.south },
        cornerDoor: { from: back.west, to: back.east, head: doorHead }, door: { from: gate.north, to: gate.south, head: doorHead },
        window: { from: a.west + win.from, to: a.west + win.to, sill: win.sill, head: win.head },
        washroomDoor: { from: mid - toiletDoor / 2, to: mid + toiletDoor / 2 },
        cornerWindow: { from: rect(corner).west + light.from, to: rect(corner).west + light.to, sill: light.sill, head: light.head },
      })
    })
    if (fitted.rooms && n === 2) about(g, 'home-walls', () => brothelSurfaces(g))
    if (fitted.rooms && n === 7) {
      upperClinicRoom(g)
      upperLanding(g)
    }
    if (fitted.rooms && n === 3) about(g, 'home-walls', () => sewingSurfaces(g))
    if (fitted.rooms && n === 9) about(g, 'home-walls', () => brushSurfaces(g, y))
    const next = rooms.find(p => p.name === 'Neighbour\'s flat' && p.room !== alcove)
    if (fitted.rooms && next) about(g, 'home-walls', () => {
      const a = rect(next), win = next.room.windows.find(w => w.side === 'east')!, stove = next.z + 1.25
      neighboursEastWall(g, { x: inner.east, floor: y, ceiling: high, north: a.north, south: a.south, stove,
        window: { from: a.north + win.from, to: a.north + win.to, sill: win.sill, head: win.head } })
    })
    const neighbour = rooms.find(p => p.name === 'Neighbour\'s flat')
    // The eastern washroom takes the flat's south-west corner, so its west wall stops there.
    if (fitted.rooms && neighbour) about(g, 'home-walls', () => neighbourWestWall(g, rect(neighbour).west, toilets[1].north, rect(neighbour).north, y))
    const mei = rooms.find(p => p.name === 'Mei\'s home' && p.room !== alcove)
    if (fitted.rooms && mei) about(g, 'home-walls', () => {
      const a = rect(mei), [win] = mei.room.windows, gate = doorway(mei), wc = toilets[0]
      meisRoomSurfaces(g, {
        ...a, floor: y, ceiling: high, northFrom: stair.west - .12,
        washroom: { west: wc.west, north: wc.north, doorFrom: (wc.west + wc.east - toiletDoor) / 2, doorTo: (wc.west + wc.east + toiletDoor) / 2 },
        door: { from: gate.north, to: gate.south, head: doorHead },
        window: { from: a.west + win.from, to: a.west + win.to, sill: win.sill, head: win.head },
      })
    })
  }
  starts.push(g.children.length)
  for (let n = 0; n <= top; n++) {
    for (const part of g.children.slice(starts[n], starts[n + 1])) part.userData.storey = n
  }
  plasterWell(g, concrete)
  for (const n of [2, 3, 4, 5, 6, 7, 8]) dampWell(g, n, [inside, outer], floorY(n) - .2, floorY(n + 1) - .2)
  const theatrePaint = fitted.rooms ? paintTheatreWalls(g, [inside, outer]) : []
  if (fitted.rooms) tileTheatre(g, [inside, outer, ...theatrePaint])
  if (fitted.rooms) surfaceTheatre(g)
  for (const n of [2, 3, 4, 7]) dampWell(g, n, [inside, outer], floorY(n) - .2, floorY(n + 1) - .2)
  // After the damp, so its paint lies over the wear on the same wall.
  if (fitted.rooms) landingNorthWall(g, 4)
  if (fitted.rooms) tileTheatre(g, [inside, outer])
  if (fitted.rooms) meiUpstairs(g)
  if (fitted.rooms) meiLamps(g)
  if (fitted.rooms) about(g, 'home-walls', () => floorFittings(g))
  // The drain stack, from the lane up past the roof where it vents.
  about(g, 'shop-drainpipe', () => {
    const pipe = downpipe(floorY(top) + 1.5, .065)
    pipe.position.set(stack.x, 0, stack.z)
    pipe.userData.excludeFromBake = true
    g.add(pipe)
    // Rusty socket collars and clamp ears round the stack where it passes the 7/F washroom.
    const rusty = new T.MeshStandardMaterial({ color: '#5e3c28', roughness: .65, metalness: .5 })
    for (const y of [.3, 1.0, 1.75, 2.45]) {
      const collar = new T.Mesh(new T.CylinderGeometry(.082, .082, .065, 16), rusty), ears = new T.Mesh(new T.BoxGeometry(.21, .025, .03), rusty)
      collar.position.set(stack.x, floorY(7) + y, stack.z)
      ears.position.set(stack.x, floorY(7) + y - .05, stack.z)
      for (const part of [collar, ears]) { part.userData.excludeFromBake = true; g.add(part) }
    }
  })
  // Close the gaps to the neighbouring lane walls.
  about(g, 'lane-wall-return', () => {
    span(-1.7, -1.5, -6, lot.north - .002, 2.564, 3.4, outer)
    span(-1.7, -1.5, lot.south + .002, 4, 0, 3.4, outer)
  })
  westFace(g)
  if (fitted.rooms) lightMeiFloors(g)
  // Pasted on after the light, which was baked on the walls under them.
  if (fitted.rooms) clinicBills(g)
  if (fitted.rooms) stairBills(g)
  if (fitted.rooms) theatreFittings(g)
  if (fitted.rooms) {
    const rooms = floorPlan(6)
    upperFloorDetails(g, { north: windowsOn('north', rooms), south: windowsOn('south', rooms), east: windowsOn('east', rooms) })
  }
  const brushRooms = floorPlan(9)
  upperFittings(g, (['north', 'south', 'east'] as const).flatMap(side => windowsOn(side, brushRooms).map(h => ({ side, ...h }))))
  if (hasB1Part('bucket0')) ninthFittings(g)
  // Wear and litter over the brush works' screed. Lit live, like the screed itself.
  if (fitted.rooms) about(g, 'home-walls', () => brushFloor(g))
  if (fitted.rooms) tenthFlats(g)
  if (fitted.rooms) familyFinish(g)
  roofFittings(g)
  roofWashing(g)
  // Sheets and fittings of the altar room on 8/F, all outside the light bake.
  if (fitted.rooms) about(g, 'home-walls', () => { altarRoomFinish(g); altarRoomWalls(g) })
  if (fitted.rooms) about(g, 'home-walls', () => { atticFinish(g); atticWalls(g) })
  if (fitted.rooms) landingEast(g)
  southFace(g)
  return g
}
