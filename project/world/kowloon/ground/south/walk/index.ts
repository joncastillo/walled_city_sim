import { paintedMap } from '../../../../../materials/painted'
import { canvasMap } from '../../../../../materials/canvas-map'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { sections } from '../../../shops/shared/said'
import { delivery } from './delivery'
//<bins
import { laneBin } from './lane-bins'
//bins>
//<end-shutter
import { rollShutter } from '../../../shops/shared/roll-shutter'
import { selfLight } from '../../../../../components/architecture/self-light'
//end-shutter>
import { exitElevation } from './exit-front'
import * as T from 'three'
import { balcony } from '../../../../../components/architecture/balcony'
import { box, random, rod, wire } from '../../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'
import { worn } from '../../../../../materials/surfaces'
import { mid as centre } from '../../../survey/south'
import { halfWidth } from '../../../survey/map'
import { shop, skyline as anchor, street, streetFurniture, porkShop } from './plan'
import { charSiu } from '../../../shops/roast-pork'
import { stallSurfaces } from './indirect'
import { sundries } from '../../../shops/sundries'
import { block } from '../frontage/block'
import { upperFloors } from '../../../../../components/architecture/upper-floors'
import { tier } from '../../../../../../engine/quality'
import { laneShops } from './lane-shops'
import { studyBays } from './study-bays'
import { concreteFloor } from '../../../../../materials/concrete'
import { wallFinish } from '../../../../../materials/wall-finish'
import { drainGrate } from '../../../../../components/street/drain-grate'
import { downpipe } from '../../../../../components/plumbing/downpipe'
import { scrap } from '../../../../../components/street/litter'
import { guardedCasement } from '../../../../../components/architecture/guarded-casement'

export function outdoor(g: T.Group, scene: T.Scene) {
  const { west, east, north, south } = street
  const length = east - west
  const width = south - north
  const mid = (west + east) / 2
  const paving = concreteFloor()
  paving.color.set('#a9a49c')
  paving.roughness = 0.66
  const said = sections(g)
  exitElevation(g)
  said('shop-south-facade')
  const skyline = block()
  skyline.position.set(anchor.x, 0, anchor.z)
  skyline.rotation.y = anchor.yaw
  g.add(skyline)
  said('shop-far-tower')
  const insideFloor = worn('paving', 112)
  const lime = worn('plaster', 52)
  const tile = worn('tile', 29)
  const shutter = worn('shutter', 16)
  const iron = aged('#636859')
  const slab = box(g, [mid, -0.04, (north + south) / 2], [length, 0.08, width], paving)
  said('shop-south-paving')
  const uv = slab.geometry.attributes.uv
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, uv.getX(i) * length / 3, uv.getY(i) * width / 3)
  for (const [a, b] of [[north, centre - halfWidth], [centre + halfWidth, south]]) {
    box(g, [west - 0.09, 1.6, (a + b) / 2], [0.18, 3.2, b - a], lime)
  }

  said('shop-south-walls')
  for (const [z, facing] of [[north, 1], [south, -1]]) {
    const step = length / 5
    for (let i = 0; i < 5; i++) {
      const x = west + (i + 0.5) * step
      // Every shop opening is cut out of the plain bays.
      const holes = facing === -1 ? [porkShop, shop, ...studyBays.south]
        : [...laneShops.map(s => ({ west: s.x - s.width / 2, east: s.x + s.width / 2 })), ...studyBays.north]
      const plain = facing === -1 ? lime : i % 2 ? tile : lime
      {
        let spans = [[west + i * step, west + (i + 1) * step]]
        for (const hole of holes) spans = spans.flatMap(([a, b]) =>
          [[a, Math.min(b, hole.west)], [Math.max(a, hole.east), b]].filter(([from, to]) => to - from > .01))
        for (const [a, b] of spans) {
          // Keep the filler above the return around the painted sign.
          if (facing === -1 && b >= east-.01 && a >= studyBays.south[1].east-.01)
            box(g, [(a+b)/2, 2.72, z+.115], [b-a,.76,.23], tile)
          else if (b - a > 1.8) groundBay(g, (a + b) / 2, b - a, z, facing, facing === -1 && a >= shop.east ? i + 1 : i, plain, shutter)
          else box(g, [(a + b) / 2, 1.55, z - facing * 0.115], [b - a, 3.1, 0.23], tile)
          said('shop-south-walls')
        }
      }
      const storeys = (facing === 1 ? [2, 2, 1, 2, 1] : [1, 2, 1, 1, 2])[i]
      for (let level = 0; level < storeys; level++) {
        const room = new T.Group()
        // The tall clinic fills two storeys of the bays it takes.
        const base = facing === 1 && i > 0 && i < 3 ? 5.27 : 3.1
        room.position.set(x, base + level * 2.9, z - facing * 0.045)
        room.scale.x = step / 3.4
        room.rotation.y = facing === 1 ? 0 : Math.PI
        g.add(room)
        balcony(room, {
          seed: 149 + i * 31 + level * 71 + facing * 17,
          cage: (i + level) % 3 !== 1,
          awning: i % 2 === 0 && level === 0,
          garments: (i + level + (facing === 1 ? 1 : 0)) % 4,
          extension: 0.52 + ((i + 2 * level) % 4) * 0.12,
        }, i % 3 ? lime : tile)
        // The projecting balcony slab sits just below the wall and post bases.
        for (const part of room.children) {
          if (!(part instanceof T.Mesh) || !(part.geometry instanceof T.BoxGeometry)) continue
          const { width, height } = part.geometry.parameters
          if (width !== 3.4 || height !== 0.16) continue
          part.position.y -= 0.008
          part.scale.x = 0.996
        }
        said('shop-south-balconies')
      }
      // Ten to fourteen floors in all, as in the cross section, with neighbours at different heights.
      const total = (facing === 1 ? [12, 10, 13, 11, 14] : [11, 13, 10, 14, 12])[i]
      const tall = facing === 1 && i > 0 && i < 3
      const above = new T.Group()
      above.position.set(x, (tall ? 5.27 : 3.1) + storeys * 2.9, z - facing * .045)
      above.rotation.y = facing === 1 ? 0 : Math.PI
      g.add(above)
      upperFloors(above, { width: step, floors: total - (tall ? 2 : 1) - storeys, seed: 601 + i * 29 + facing * 7, low: tier === 'low' })
      said('shop-south-facade')
      const doorway = facing === -1 && x + step * 0.41 > porkShop.west && x + step * 0.41 < porkShop.east
      const inShop = facing === 1 && laneShops.some(s => Math.abs(x + step * 0.41 - s.x) < s.width / 2 + .1)
      if (i % 2 === 0 && !doorway && !inShop) {
        const drainZ = z + facing * 0.06
        // Carry the last stack down the packing shop pier, clear of the turn.
        const pipeX = facing === -1 && i === 4 ? studyBays.south[1].east - .07 : x + step * .41
        const pipe = downpipe(2.91, .036, -facing)
        pipe.position.set(pipeX, .14, drainZ)
        g.add(pipe)
        said('shop-drainpipe')
      }
    }
  }
  // Wall over the shop studies, up to the balconies.
  for (const [bays, z, facing] of [[studyBays.north, north, 1], [studyBays.south, south, -1]] as const)
    for (const { west: a, east: b, head } of bays)
      box(g, [(a + b) / 2, (head + 3.16) / 2, z - facing * 0.115], [b - a, 3.16 - head, 0.23], lime)
  said('shop-south-walls')
  shutterCovers(g, west, length / 5, north, iron)
  said('shop-tin-awnings')
  // The end of the street stands open round the painted sign wall (study-shops.ts).
  for (const [a, b] of [[north, studyBays.east.north], [studyBays.east.south, south]])
    box(g, [east + 0.10, 1.58, (a + b) / 2], [0.2, 3.16, b - a], lime)
  box(g, [east + 0.10, 3.09, (studyBays.east.north + studyBays.east.south) / 2], [0.2, 0.14, studyBays.east.south - studyBays.east.north], lime)
  //<end-shutter
  // The steel shutter rolled up over the end opening, with its guides down both jambs.
  const gate = rollShutter(studyBays.east.south - studyBays.east.north, 3.03)
  gate.position.set(east + .11, 0, (studyBays.east.north + studyBays.east.south) / 2)
  gate.rotation.y = Math.PI / 2
  gate.userData.excludeFromBake = true
  // It hangs in the shade under the balconies and is left out of the baked light: without this it reads black.
  selfLight(gate, .08)
  g.add(gate)
  //end-shutter>
  said('shop-end-shutter')
  sundries(g, scene, tile, insideFloor)
  said('shop-sundries')
  const stall = new T.Group()
  charSiu(stall, scene)
  stallSurfaces(stall)
  g.add(stall)
  said('shop-kam-kee')
  dressing(g, iron)
  said('shop-litter')

  for (const [x, sag] of [[10.2, 0.51], [18.7, 0.86], [22.1, 0.72]]) {
    wire(g, [[x, 4, north], [x + sag, 3.9, north + 0.8], [x - 0.23, 4 - sag, centre],
      [x - 1, 4.18, south]], 0.012, '#34352b')
  }
  said('shop-south-wires')
}

function shutterCovers(g: T.Group, west: number, bay: number, north: number, iron: T.Material) {
  const positions: number[] = []
  const colors: number[] = []
  const indices: number[] = []
  const uvs: number[] = []
  const r = random(352)
  // Improvised sheet-metal covers based on the south frontage photographs.
  for (const cover of [
    { bay: 0.5, widths: [0.91, 0.83, 1.01], depths: [1.38, 1.46, 1.30], drop: 0.27,
      finishes: ['#4b645b', '#73756d', '#5d5345'] },
    { bay: 4.5, widths: [1.04, 1.13], depths: [0.98, 0.87], drop: 0.17,
      finishes: ['#656761', '#746347'] },
  ]) {
    const center = west + cover.bay * bay - 0.1
    const span = cover.widths.reduce((total, width) => total + width, 0)
    const height = 2.73
    let left = center - span / 2
    for (const [sheet, width] of cover.widths.entries()) {
      const depth = cover.depths[sheet]
      const finish = new T.Color(cover.finishes[sheet])
      const folds = Math.round(width / 0.038)
      const start = positions.length / 3
      for (let fold = 0; fold <= folds; fold++) {
        const x = left + width * fold / folds
        const rib = fold % 2 * 0.019
        const lip = depth + 0.065 * (fold / folds - 0.5) + (r() - 0.5) * 0.038
        positions.push(x, height + rib, north,
          x, height + rib - cover.drop * lip, north + lip)
        uvs.push((x - west) / .7, 0, (x - west) / .7, lip / .7)
        const back = finish.clone().multiplyScalar(0.87 + r() * 0.22)
        const edge = back.clone().lerp(new T.Color('#594737'), 0.18 + r() * 0.24)
        colors.push(back.r, back.g, back.b, edge.r, edge.g, edge.b)
        if (fold === 0) continue
        const a = start + (fold - 1) * 2
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
      }
      left += width + 0.004
    }
    const reach = Math.min(...cover.depths) - 0.12
    const railY = height - cover.drop * reach - 0.025
    box(g, [center, railY, north + reach], [span - 0.13, 0.05, 0.045], iron)
    for (const x of [center - span * 0.45, center + span * 0.45]) {
      rod(g, [x, height - 0.025, north], [x, railY, north + reach], 0.021, iron, 6)
      rod(g, [x, height - 0.43, north], [x, railY, north + reach], 0.018, iron, 6)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const covers = new T.Mesh(geometry, new T.MeshStandardMaterial({
    // The painted zinc spangle, tinted by each sheet's old paint.
    map: paintedMap('galvtin', 'color'), color: new T.Color(1.7, 1.7, 1.7), vertexColors: true, side: T.DoubleSide, roughness: 0.69,
  }))
  covers.castShadow = true
  covers.receiveShadow = true
  g.add(covers)
}

function groundBay(g: T.Group, x: number, width: number, z: number, facing: number, i: number,
  wall: T.Material, shutter: T.Material) {
  const said = sections(g)
  box(g, [x, 1.55, z - facing * 0.115], [width, 3.1, 0.23], wall)
  said('shop-south-walls')
  if (i % 3 !== 0) {
    const w = width * (i % 3 === 1 ? 0.78 : 0.6)
    box(g, [x - 0.1, 1.13, z + facing * 0.014], [w, 2.26, 0.028], shutter)
    for (const dx of [-w / 2, w / 2])
      box(g, [x - 0.1 + dx, 1.14, z + facing * 0.031], [0.06, 2.28, 0.065], '#745848')
    said('shop-south-shutter')
  } else {
    const window = new T.Group()
    window.position.set(x - 0.38 - facing * 0.26, 1.86, z)
    window.rotation.y = facing > 0 ? 0 : Math.PI
    guardedCasement(window, { width: 0.68, seed: i + 3 })
    g.add(window)
    said('shop-south-window')
  }
}

// A slat bench on steel legs: paint worn off where people sit, nails, stretchers and feet on tiles.
function slatBench(g: T.Group, bench: { west: number, east: number, north: number, south: number }, iron: T.Material) {
  const length = bench.east - bench.west, middle = (bench.west + bench.east) / 2
  const r = random(2207)
  const grain = canvasMap(512, 64, c => {
    c.fillStyle = '#7a5b40'
    c.fillRect(0, 0, 512, 64)
    for (let i = 0; i < 90; i++) {
      c.strokeStyle = i % 3 ? '#3c281a66' : '#c5a37a55'
      c.lineWidth = .6 + r() * 1.8
      const y = r() * 64
      c.beginPath(); c.moveTo(0, y)
      c.bezierCurveTo(170, y + (r() - .5) * 9, 340, y + (r() - .5) * 9, 512, y + (r() - .5) * 6)
      c.stroke()
    }
    // Rubbed pale in the middle, grimy at both ends.
    const worn = c.createRadialGradient(256, 32, 8, 256, 32, 170)
    worn.addColorStop(0, '#d9bc9066'); worn.addColorStop(1, '#d9bc9000')
    c.fillStyle = worn
    c.fillRect(0, 0, 512, 64)
    for (const x of [0, 482]) { c.fillStyle = '#1f160e77'; c.fillRect(x, 0, 30, 64) }
    for (let i = 0; i < 40; i++) {
      c.fillStyle = '#2a1c1055'
      c.beginPath(); c.arc(r() * 512, r() * 64, .8 + r() * 3, 0, 7); c.fill()
    }
  })
  const wood = new T.MeshLambertMaterial({ map: grain })
  for (let i = 0; i < 4; i++) {
    const z = bench.north + .055 + i * .128
    const slat = new T.Mesh(new RoundedBoxGeometry(length - .012 * r(), .042, .108, 2, .009), wood)
    slat.position.set(middle + (r() - .5) * .02, .44 + (r() - .5) * .005, z)
    slat.rotation.y = (r() - .5) * .012
    g.add(slat)
    for (const x of [bench.west + .08, bench.east - .08]) for (const dz of [-.025, .025])
      rod(g, [x, .46, z + dz], [x, .464, z + dz], .0065, '#3a2d24', 8)
  }
  for (const x of [bench.west + .08, bench.east - .08]) {
    for (const z of [bench.north + .05, bench.south - .05]) {
      box(g, [x, .22, z], [.045, .44, .045], iron)
      box(g, [x, .012, z], [.072, .024, .072], '#5a4636')
    }
    box(g, [x, .405, (bench.north + bench.south) / 2], [.05, .03, bench.south - bench.north - .04], iron)
    box(g, [x, .14, (bench.north + bench.south) / 2], [.022, .022, bench.south - bench.north - .09], iron)
  }
  box(g, [middle, .14, (bench.north + bench.south) / 2], [length - .17, .022, .022], iron)
}

function dressing(g: T.Group, iron: T.Material) {
  const [bench, crates, bins] = streetFurniture
  const said = sections(g)
  slatBench(g, bench, iron)
  // Someone has left a folded newspaper and a palm leaf fan on the seat.
  const news = canvasMap(128, 96, c => {
    const r = random(2211)
    c.fillStyle = '#bdb6a0'; c.fillRect(0, 0, 128, 96)
    c.fillStyle = '#2e2b25'; c.fillRect(8, 7, 112, 12)
    for (let y = 26; y < 90; y += 5) for (const x of [8, 48, 88]) c.fillRect(x, y, 20 + r() * 14, 2)
    c.fillStyle = '#6e6a5f'; c.fillRect(48, 26, 36, 28)
  })
  const paper = box(g, [bench.west + .42, .462, (bench.north + bench.south) / 2], [.3, .014, .22], new T.MeshStandardMaterial({ map: news, roughness: .95 }))
  paper.rotation.y = .28
  const palm = new T.MeshStandardMaterial({ color: '#b59a5e', roughness: .85 })
  const leaf = new T.Mesh(new T.CylinderGeometry(.11, .11, .007, 24), palm)
  leaf.position.set(bench.east - .42, .46, (bench.north + bench.south) / 2)
  leaf.scale.x = .85
  g.add(leaf)
  rod(g, [bench.east - .34, .462, (bench.north + bench.south) / 2], [bench.east - .2, .462, (bench.north + bench.south) / 2 + .05], .009, '#8a6a34', 8)
  said('shop-bench')
  delivery(g, crates.west, crates.north)
  //<bins
  laneBin(g, bins.west + .23, (bins.north + bins.south) / 2, .65, 61)
  laneBin(g, bins.east - .18, (bins.north + bins.south) / 2, .47, 62, .42)
  //bins>
  //!bins for (const [x, h] of [[bins.west + 0.23, 0.65], [bins.east - 0.18, 0.47]]) { const z = (bins.north + bins.south) / 2 rod(g, [x, 0, z], [x, h, z], 0.17, iron, 16) rod(g, [x, h, z], [x, h + 0.055, z], 0.185, '#7d826e', 16) box(g, [x, h + 0.065, z], [0.09, 0.04, 0.035], '#4b5348') }
  said('shop-bins')
  for (const [x, z] of [[10.45, 6.02], [14.16, street.south-1.21], [18.74, 5.81], [22.78, street.south-.82]]) {
    const grate = drainGrate()
    grate.position.set(x, 0, z)
    g.add(grate)
  }
  said('shop-drain-grate')
  const r = random(422)
  for (let i = 0; i < 29; i++) {
    const x = street.west + 0.4 + r() * (street.east - street.west - 0.8)
    const z = i % 2 ? street.north + 0.32 + r() ** 2 * 1.4 : street.south - 0.32 - r() ** 2 * 1.4
    r(); r() // Keeps each piece where it lay before.
    const piece = scrap(i)
    // The dentist's forecourt stands 6 cm over the street.
    piece.position.set(x, x > 11.9 && x < 18.3 && z < 7.36 ? .062 : .009, z)
    piece.rotation.y = r() * Math.PI
    g.add(piece)
  }
  said('shop-litter')
}
