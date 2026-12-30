import { cockle, loosen, layOver, turnCorner, pasteSmear } from '../../../../components/signs/pasted-paper'
import { handbill, type Picture } from '../../../../components/signs/handbill'
import { tag } from '../../../../../engine/tag'
import { notice } from '../../shops/shared/notices'
import * as T from 'three'
import { bareBlock } from '../../../../components/architecture/bare-block'
import { coupling, flange, saddle, stopcock } from '../../../../components/plumbing/pipe-fittings'
import { junctionBox } from '../../../../components/electrical/junction-box'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { patch, tinSheet, type PatchKind } from './wall-patches'
import { aged } from '../../../../materials/oxidation'
import { halfWidth, laneStart } from '../../survey/map'
import { street } from '../../survey/south'
import { bikeShop, meiWaPhone, passageTips } from '../south/walk/plan'
import { wornHandbill } from '../../../../components/signs/worn-handbill'
import { doorHead, doorWidth, houseDoors } from './residential-front'

type Kind = PatchKind | 'iron'

// Handbills pasted over one another: trade, a line of detail and a telephone number. All are fictional.
// Each trade has three firms, so no two sheets on the walls are alike: [headline, detail, what it says].
const ids = ['drains', 'flat', 'bonesetter', 'buyer', 'tailor', 'movers', 'tutor', 'repairs', 'domestic', 'dentist']
const trades: [string, string, string][][] = [
  [['\u{901a}\u{6e20}', '\u{5ec1}\u{6240}\u{5eda}\u{623f} \u{5373}\u{53eb}\u{5373}\u{5230}', 'Blocked drains / Kitchens and toilets. Call anytime.'], ['\u{585e}\u{6e20}', '\u{4f55}\u{8a18} \u{901a}\u{5bb5}\u{670d}\u{52d9}', 'Ho Kee clears blocked pipes, all night.'], ['\u{6c34}\u{5589}', '\u{6f0f}\u{6c34}\u{7206}\u{5589} \u{5feb}\u{4fee}', 'Leaks and burst pipes mended quickly.']],
  [['\u{62db}\u{79df}', '\u{4e8c}\u{6a13}\u{55ae}\u{4f4d} \u{5305}\u{6c34}\u{96fb}', 'Second-floor flat to let. Water and electricity included.'], ['\u{5e8a}\u{4f4d}', '\u{7537}\u{58eb}\u{9650}\u{5b9a} \u{6708}\u{79df}\u{5ec9}', 'Bed space to let, men only, low monthly rent.'], ['\u{5409}\u{5c4b}', '\u{5411}\u{8857}\u{6709}\u{7a97} \u{5373}\u{4f4f}', 'Vacant room facing the street, move in today.']],
  [['\u{8dcc}\u{6253}', '\u{9673}\u{5e2b}\u{5085} \u{98a8}\u{6fd5}\u{9aa8}\u{75db}', 'Master Chan / Traditional treatment for joint pain.'], ['\u{6b63}\u{9aa8}', '\u{9ec3}\u{5e2b}\u{5085} \u{626d}\u{50b7}\u{7600}\u{816b}', 'Master Wong sets bones and treats sprains and bruises.'], ['\u{85e5}\u{9152}', '\u{7956}\u{50b3}\u{79d8}\u{65b9} \u{8212}\u{7b4b}\u{6d3b}\u{7d61}', 'Family recipe liniment to ease the muscles.']],
  [['\u{6536}\u{8cb7}', '\u{820a}\u{96fb}\u{5668} \u{50a2}\u{4fec}', 'Buying old appliances and furniture.'], ['\u{56de}\u{6536}', '\u{9285}\u{9435}\u{7d19}\u{76ae} \u{9ad8}\u{50f9}', 'Good prices for copper, iron and cardboard.'], ['\u{820a}\u{9336}', '\u{91d1}\u{5668}\u{53e4}\u{9322} \u{73fe}\u{91d1}', 'Cash for old watches, gold and coins.']],
  [['\u{88c1}\u{8863}', '\u{6539}\u{886b} \u{63db}\u{62c9}\u{934a}', 'Alterations and replacement zips.'], ['\u{65d7}\u{888d}', '\u{5ea6}\u{8eab}\u{8a02}\u{9020} \u{50f9}\u{5ec9}', 'Cheongsams made to measure at a fair price.'], ['\u{8eca}\u{8863}', '\u{5916}\u{767c}\u{52a0}\u{5de5} \u{591a}\u{52de}\u{591a}\u{5f97}', 'Sewing piecework to take home.']],
  [['\u{642c}\u{904b}', '\u{4e0a}\u{9580}\u{642c}\u{5c4b} \u{5e73}\u{50f9}', 'House moves at low rates.'], ['\u{64d4}\u{62ac}', '\u{6a13}\u{68af}\u{8ca8}\u{7269} \u{5305}\u{9001}', 'Porters carry goods up the stairs.'], ['\u{9001}\u{6c34}', '\u{5927}\u{6876}\u{5c0f}\u{6876} \u{4e0a}\u{6a13}', 'Water carried upstairs by the drum.']],
  [['\u{88dc}\u{7fd2}', '\u{4e2d}\u{5c0f}\u{5b78} \u{82f1}\u{6578}', 'English and maths tutoring.'], ['\u{591c}\u{6821}', '\u{6210}\u{4eba}\u{82f1}\u{6587} \u{6703}\u{8a71}', 'Evening English conversation for adults.'], ['\u{66f8}\u{6cd5}', '\u{6bdb}\u{7b46}\u{73ed} \u{9031}\u{672b}\u{6388}\u{8ab2}', 'Weekend brush calligraphy classes.']],
  [['\u{6c34}\u{96fb}', '\u{7dad}\u{4fee} \u{63a5}\u{99c1}', 'Plumbing and electrical repairs.'], ['\u{96fb}\u{5de5}', '\u{62c9}\u{7dda}\u{88dd}\u{71c8} \u{98a8}\u{6247}', 'Wiring, lamps and fans fitted.'], ['\u{96ea}\u{6ac3}', '\u{51b7}\u{6c23}\u{7dad}\u{4fee} \u{96ea}\u{7a2e}', 'Refrigerator and cooler repairs.']],
  [['\u{5bb6}\u{50ad}', '\u{4ecb}\u{7d39}\u{5de5}\u{4f5c}', 'Domestic work available.'], ['\u{8acb}\u{4eba}', '\u{81a0}\u{82b1}\u{5ee0} \u{5373}\u{65e5}\u{4e0a}\u{5de5}', 'Plastic flower factory hiring, start today.'], ['\u{5fb5}\u{5de5}', '\u{8336}\u{9910}\u{5ef3} \u{5305}\u{5169}\u{9910}', 'Cafe seeks help, two meals provided.']],
  [['\u{7259}\u{79d1}', '\u{9472}\u{7259} \u{812b}\u{7259}', 'Dentist / Dentures and extractions.'], ['\u{9472}\u{7259}', '\u{91d1}\u{7259}\u{74f7}\u{7259} \u{5373}\u{65e5}\u{8d77}\u{8ca8}', 'Gold and porcelain teeth, ready the same day.'], ['\u{812b}\u{7259}', '\u{7121}\u{75db}\u{5feb}\u{6377} \u{6536}\u{8cbb}\u{5e73}', 'Quick, painless extractions at low cost.']],
]

const names = [['\u767c\u8a18\u6c34\u5589', '\u4f55\u8a18\u901a\u6e20', '\u6c38\u5b89\u6c34\u5589'], ['\u9ec3\u8a18\u79df\u52d9', '\u5408\u79df\u516c\u5bd3', '\u65fa\u79df\u4ee3\u7406'],
  ['\u9673\u5e2b\u5085\u91ab\u9928', '\u9ec3\u5e2b\u5085\u91ab\u9928', '\u4ec1\u548c\u5802'], ['\u5229\u8a18\u6536\u8cb7', '\u74b0\u5229\u884c', '\u91d1\u5c71\u627e\u63db'], ['\u7f8e\u83ef\u8eca\u8863', '\u4e0a\u6d77\u670d\u88dd', '\u8069\u8a18\u5236\u8863'],
  ['\u548c\u8a18\u642c\u904b', '\u82e6\u529b\u9928', '\u6c5f\u8a18\u9001\u6c34'], ['\u5553\u660e\u88dc\u7fd2\u793e', '\u5fb7\u6210\u591c\u6821', '\u58a8\u9999\u66f8\u9662'], ['\u660c\u8a18\u6c34\u96fb', '\u5149\u660e\u96fb\u5668', '\u96ea\u5c71\u51b7\u6c23'],
  ['\u798f\u5b89\u4ecb\u7d39\u6240', '\u5927\u751f\u81a0\u82b1\u5ee0', '\u65b0\u6a02\u8336\u9910\u5ef3'], ['\u5eb7\u6a02\u7259\u79d1', '\u4ff1\u6a02\u7259\u79d1', '\u5b89\u5fc3\u7259\u79d1']]
const pictures: Record<number, Picture[]> = { 0: ['drain', 'drain', 'leak'], 3: ['television', 'steelyard', 'watch'], 4: ['scissors', 'scissors', 'scissors'], 5: ['truck', 'porter', 'drum'] }

// The detail line set as two lines: split at its space, with a stock phrase under it when it has none.
function services(line: string): [string, string] {
  const [first, second] = line.split(' ')
  return [first, second ?? '\u6b61\u8fce\u60e0\u9867']
}

function bill(sheet: number) {
  const seed = 211 + sheet * 29, r = random(seed)
  const trade = (sheet * 7 + 3) % trades.length, firm = Math.floor(sheet / trades.length) % 3
  const [head, line, translation] = trades[trade][firm]
  const paper = ['#d9d1b4', '#c5694a', '#d0ae55', '#cfd1c6', '#d8a9a0', '#b9c4a8'][Math.floor(r() * 6)]
  const ink = paper === '#c5694a' ? '#1f140c' : r() < .5 ? '#8a2018' : '#1c1a16'
  const number = '3-' + (20 + Math.floor(r() * 79)) + ' ' + String(Math.floor(r() * 10000)).padStart(4, '0')
  if (ids[trade] === 'buyer') {
    // Lift the outer corner of each spread, away from the telephone line.
    const buyer = wornHandbill(.24, .34, seed, {
      firm: names[trade][firm], head, services: services(line), number, picture: pictures[trade][firm], layout: firm, paper, ink,
    }, [firm === 1 ? 1 : -1, firm === 1 ? -1 : 1], true)
    buyer.name = translation
    return tag(buyer, 'poster-bill-buyer')
  }
  // The tailors' bills are built torn and worn in their own right, with the number left whole.
  if (ids[trade] === 'tailor') {
    // Each lets go on the side where no other sheet is pasted beside it.
    const worn = wornHandbill(.24, .34, seed, { firm: names[trade][firm], head, services: services(line),
      number: firm ? number : meiWaPhone, picture: pictures[trade][firm], layout: firm, paper, ink }, [firm ? 1 : -1, -1])
    worn.name = translation
    return tag(worn, 'poster-bill-tailor')
  }
  const drains = ids[trade] === 'drains'
  const scale = drains ? 2 : 1.5
  const map = canvasMap(256 * scale, 360 * scale, c => {
    c.scale(scale, scale)
    // Ragged edges, sometimes with a corner or the lower half ripped away.
    // Keep the drain numbers on the paper.
    const torn = r() < .3 ? 250 + r() * 60 : 350, low = drains ? 350 : torn
    c.beginPath()
    c.moveTo(6 + r() * 8, 6 + (r() < .25 ? 40 : 0))
    for (let x = 16; x < 250; x += 8) c.lineTo(x, 4 + r() * 4)
    c.lineTo(250, 8)
    for (let y = 20; y < low; y += 9) c.lineTo(248 + r() * 4, y)
    const foot: number[] = []
    for (let x = 250; x > 8; x -= 7) {
      const y = low - r() * (low < 350 ? 22 : 7)
      if (drains) foot.push(y)
      c.lineTo(x, y)
    }
    c.closePath()
    c.fillStyle = paper
    c.fill()
    // Pale torn fibres round the edge.
    c.strokeStyle = 'rgba(248,240,214,.45)'
    c.lineWidth = drains ? .6 : 2.4
    if (!drains) c.setLineDash([13, 6, 3, 9, 22, 4])
    c.stroke()
    c.setLineDash([])
    c.save()
    c.clip()
    // Each firm lays its sheet out its own way.
    // The printer lays out the whole canvas itself, so it takes the canvas unscaled; the torn outline still clips it.
    c.save()
    c.setTransform(1, 0, 0, 1, 0, 0)
    handbill(c, { firm: names[trade][firm], head, services: services(line), number, picture: pictures[trade]?.[firm],
      layout: firm, paper, ink })
    c.restore()
    c.textAlign = 'center'
    // Years of damp: faded ink, grime, runs, fly spots, creases, mould and missing patches.
    const fade = .2 + r() * .25
    c.fillStyle = 'rgba(160,145,112,' + (drains ? fade * .32 : fade) + ')'
    c.fillRect(0, 0, 256, 360)
    // A damp mark has a wandering edge, where the water stopped and left its dirt as a thin tide line.
    function blotch(x: number, y: number, size: number, tone: string, strength: number) {
      const phase = r() * 6
      c.beginPath()
      for (let k = 0; k < 40; k++) {
        const a = k / 40 * Math.PI * 2, far = size * (.75 + .18 * Math.sin(a * 3 + phase) + .1 * Math.sin(a * 7 + phase * 2) + .12 * r())
        c.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far * 1.25)
      }
      c.closePath()
      c.fillStyle = 'rgba(' + tone + ',' + strength * .5 + ')'
      c.fill()
      // Wide and faint under fine and darker, so the line bleeds into the paper.
      c.strokeStyle = 'rgba(' + tone + ',' + strength * .2 + ')'
      c.lineWidth = 5
      c.stroke()
      c.strokeStyle = 'rgba(' + tone + ',' + strength * .35 + ')'
      c.lineWidth = .8
      c.stroke()
    }
    // Moisture wicks in from the torn sides. Keep the small service type legible.
    for (let i = 0; i < 9; i++) {
      const x = r() * 256
      const edge = x < 128 ? x * .25 : 256 - (256 - x) * .25
      blotch(drains ? edge : x, r() * 360, 10 + r() * 40, r() < .7 ? '112,80,36' : '54,52,32', .18 + r() * .24)
    }
    for (let i = 0; i < 9; i++) {
      const x = r() * 256, top = r() * 160, long = 60 + r() * 220
      const run = c.createLinearGradient(0, top, 0, top + long)
      run.addColorStop(0, 'rgba(92,62,26,0)')
      run.addColorStop(1, 'rgba(92,62,26,' + (.1 + r() * .18) + ')')
      c.fillStyle = run
      c.fillRect(x, top, 2 + r() * 6, long)
    }
    for (let i = 0; i < 1100; i++) {
      c.fillStyle = 'rgba(52,34,14,' + r() * .45 + ')'
      c.fillRect(r() * 256, r() * 360, .7 + r() * 2.2, .7 + r() * 2.2)
    }
    for (let i = 0; i < 6; i++) {
      // Short scuffs where a bag or a shoulder has caught the paper.
      c.strokeStyle = i % 2 ? 'rgba(232,222,196,.45)' : 'rgba(40,30,18,.45)'
      c.lineWidth = 1 + r() * 2
      c.beginPath()
      const x = r() * 256, y = r() * 360
      c.moveTo(x, y)
      c.quadraticCurveTo(x + r() * 40 - 20, y + r() * 24 - 12, x + r() * 70 - 35, y + r() * 30 - 15)
      c.stroke()
    }
    const stain = c.createLinearGradient(0, 360, 0, drains ? 272 : 90)
    if (drains) stain.addColorStop(.32, 'rgba(34,26,14,.14)')
    stain.addColorStop(0, 'rgba(34,26,14,.55)')
    stain.addColorStop(1, 'rgba(34,26,14,0)')
    c.fillStyle = stain
    c.fillRect(0, 0, 256, 360)
    if (drains) {
      // Fine paper fibres catch the light along the torn foot.
      c.strokeStyle = 'rgba(245,228,190,.4)'
      c.lineWidth = .55
      for (let i = 0; i < 320; i++) {
        // Start each fibre on the actual tear, interpolating between the torn edge vertices.
        const t = r() * (foot.length - 1), j = Math.floor(t)
        const x = 250 - t * 7, y = foot[j] + (foot[j + 1] - foot[j]) * (t - j) - r() * .6
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(x + r() * 3 - 1.5, y - r() * 5)
        c.stroke()
      }
    }
    // Holes and picked edges show the wall through.
    c.globalCompositeOperation = 'destination-out'
    c.fillStyle = '#000'
    for (let i = 0; i < 2 + r() * 4; i++) {
      const x = r() < .5 ? 0 : 256, y = r() * 360, size = 6 + r() * 20
      c.beginPath()
      for (let k = 0; k < 9; k++) c.lineTo(x + Math.cos(k * .7) * size * (.3 + r()), y + Math.sin(k * .7) * size * (.3 + r()))
      c.fill()
    }
    c.globalCompositeOperation = 'source-over'
    c.restore()
  })

  const mesh = new T.Mesh(new T.PlaneGeometry(.24, .34), new T.MeshLambertMaterial({ map, bumpMap: cockle(360, seed), bumpScale: .8, transparent: true, alphaTest: .4 }))
  mesh.name = translation
  loosen(mesh, seed, .008, true)
  pasteSmear(mesh, .24, .34, seed)
  if ([0, 5].includes(trade)) mesh.userData.loose = { side: r() < .5 ? -1 : 1, size: .026 + r() * .016, paper }
  tag(mesh, 'poster-bill-' + ids[trade])
  return mesh
}

// Stains, repairs, paper and pipes along the arrival passage. Placements are inferred.
export function passageWalls(g: T.Group) {
  const r = random(907), iron = aged('#56554a'), rust = aged('#6e4730')
  const north = laneStart - halfWidth, south = laneStart + halfWidth
  let count = 0
  function hang(mesh: T.Object3D, side: number, x: number, y: number, turn = 0, clearance?: number) {
    // side -1 is the north wall, facing +Z.
    const layer = .003 + count++ * .00035
    const out = clearance ?? layer
    mesh.position.set(x, y, side < 0 ? north + out : south - out)
    mesh.rotation.set(0, side < 0 ? 0 : Math.PI, turn || mesh.rotation.z)
    g.add(mesh)
  }
  const scars: [number, number, number, Kind, number, number, string][] = [
    [-1, 2.1, 1.7, 'hollowblock', .9, 1.3, '#cfc6b8'], [-1, 3.3, .45, 'iron', 1.1, .85, '#8d857a'],
    [-1, 4.3, 2.35, 'oldhall', 1.0, .9, '#b9ae98'], [-1, 5.5, 1.15, 'stairplaster', 1.2, 1.5, '#a9a294'],
    [-1, 6.7, 2.55, 'hollowblock', .75, .7, '#b7a793'], [-1, 8.77, .6, 'lanefloor', .36, 1.0, '#b9b0a2'],
    [-1, 8.77, 1.9, 'plaster', .38, 1.2, '#8f8676'], [1, 2.205, .98, 'gate', .19, .98, '#9c9288'],
    [1, 3.9, 2.0, 'stairplaster', .9, 1.0, '#97907e'], [1, 4.55, .5, 'hollowblock', .8, .85, '#c4bbae'],
    [1, 5.7, 1.45, 'oldhall', 1.1, 1.7, '#c2b7a0'], [1, 8.15, 2.3, 'iron', .9, .8, '#b0a595'],
    [1, 8.4, .82, 'plaster', .7, .9, '#7e776a'],
  ]
  const clear = (side: number, x: number) => side > 0 || x < 3.7 || x > 8.54
  // Each broken patch, with its outline, for the fallen pieces and cracks that belong to it.
  const broken: { side: number, x: number, y: number, width: number, tint: string, rim: T.Vector2[] }[] = []
  scars.forEach(([side, x, y, kind, width, height, tint], i) => {
    if (!clear(side, x)) return
    const seed = 31 + i * 17
    if (kind === 'iron') {
      hang(tag(tinSheet(width, height, seed), 'lane-patch-rust'), side, x, y)
    } else if (kind === 'hollowblock') {
      hang(tag(bareBlock(width * .8, height * .8, 31 + i), 'lane-patch-block'), side, x, y)
    } else {
      // Seat the broken edge against the wall, below even the first layer of paper.
      const scar = patch(kind, width, height, seed, tint, y, true)
      hang(tag(scar, 'lane-patch-plaster'), side, x, y, 0, .00065)
      broken.push({ side, x, y, width, tint, rim: scar.userData.rim })
    }
  })
  // The south wall is a house front: two doorways, and a skirting standing proud of its foot.
  const doors = houseDoors(2.07, street.west, false)
  const open = (side: number, x: number, y: number) => {
    if (x > street.west - .01) return true
    if (side < 0) return (x > bikeShop.west - .02 && x < bikeShop.east + .02) || Math.abs(x - 7.3) < .07 || (x > 7.39 && x < 8.55 && y<2.36)
    return x < 2.08 || y < .34 || (y < doorHead + .1 && doors.some(at => Math.abs(x - at) < doorWidth / 2 + .02))
  }
  // Plaster that has dropped off lies crumbled along the foot of the wall under its patch: thin broken pieces,
  // resting on the floor clear of the wall and the pipes.
  const standing = [[-1, 2.45], [-1, 3.85], [-1, 3.98], [-1, 7.3], [1, 1.93]], lying: T.Box3[] = []
  broken.forEach(({ side, x, width, tint }, i) => {
    const bits = random(511 + i * 13)
    const crumbs = new T.MeshStandardMaterial({ color: new T.Color(tint).multiplyScalar(.62), roughness: .97, flatShading: true })
    for (let k = 0; k < 26; k++) {
      const size = k < 3 ? .02 + bits() * .022 : .004 + bits() ** 2 * .013
      const stone = new T.DodecahedronGeometry(size, 0), spot = stone.attributes.position
      // Push the corners about, the same way wherever faces share one, so the piece stays closed.
      const skew = bits() * 9
      for (let v = 0; v < spot.count; v++) {
        const by = 1 + .45 * Math.sin((spot.getX(v) * 3 + spot.getY(v) * 5 + spot.getZ(v) * 7) / size + skew)
        spot.setXYZ(v, spot.getX(v) * by * 1.3, spot.getY(v) * by * .4, spot.getZ(v) * by)
      }
      stone.rotateX((bits() - .5) * .4).rotateY(bits() * 6.3).rotateZ((bits() - .5) * .4)
      stone.computeVertexNormals()
      stone.computeBoundingBox()
      const bounds = stone.boundingBox!, at = x + (bits() - .5) * width * .85
      const away = (side < 0 ? .006 : .024) + (side < 0 ? -bounds.min.z : bounds.max.z) + bits() ** 2 * .1
      const lay = new T.Vector3(at, .0008 - bounds.min.y, side < 0 ? north + away : south - away)
      // None lies against a pipe, under a heap of rubbish or through another piece.
      if (standing.some(([wall, pipe]) => wall === side && Math.abs(pipe - at) < .13)) continue
      const room = bounds.clone().translate(lay)
      const overlaps = (centre: number, half: number) => room.max.x > centre - half && room.min.x < centre + half
      if (side > 0 && doors.some(door => overlaps(door, doorWidth / 2 + .02))) continue
      if (passageTips.some(tip => tip.side === side && overlaps(tip.x, tip.length / 2 + .04))) continue
      if (lying.some(other => other.intersectsBox(room))) continue
      lying.push(room)
      const crumb = new T.Mesh(stone, crumbs)
      crumb.position.copy(lay)
      g.add(tag(crumb, 'lane-patch-plaster'))
    }
  })
  // Cracks run on from corners of each break into the coat round it: one unbroken line, wandering, forking and
  // thinning to nothing.
  const split = new T.MeshBasicMaterial({ color: '#241d14', transparent: true, opacity: .68, depthWrite: false, side: T.DoubleSide })
  broken.forEach(({ side, x, y, rim }, i) => {
    const at = random(733 + i * 19), points: number[] = []
    // A patch on the south wall is turned round, so its own left is the world's right.
    const turn = side < 0 ? 1 : -1, z = side < 0 ? north + .0003 : south - .0003
    const crack = (px: number, py: number, heading: number, steps: number, thick: number) => {
      let angle = heading, last: number[] | undefined
      for (let n = 0; n <= steps; n++) {
        const half = thick * (1 - n / steps) + .00012
        const ox = -Math.sin(angle) * half, oy = Math.cos(angle) * half
        const here = [px - ox, py - oy, px + ox, py + oy]
        if (open(side, px, py)) break
        if (last) {
          const [a, b, c, d] = last, [e, f, h, j] = here
          points.push(a, b, z, e, f, z, h, j, z, a, b, z, h, j, z, c, d, z)
        }
        last = here
        angle += (at() - .5) * 1.1 + (heading - angle) * .3
        const long = .012 + at() * .024
        px += Math.cos(angle) * long
        py += Math.sin(angle) * long
        if (py < .03) break
        if (n === Math.floor(steps * .4) && thick > .0016) crack(px, py, angle + (at() < .5 ? .8 : -.8), Math.floor(steps * .45), thick * .5)
      }
    }
    for (let k = 0; k < 4; k++) {
      const from = rim[Math.floor((k + at() * .7) / 4 * rim.length)]
      crack(x + turn * from.x, y + from.y, Math.atan2(from.y, turn * from.x) + (at() - .5) * .9, 9 + Math.floor(at() * 10), .0017 + at() * .0012)
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    g.add(tag(new T.Mesh(geometry, split), 'lane-patch-plaster'))
  })
  // [side, x, height, sheets, step along the wall] for each pasted cluster. The first stands clear of the pipe at 2.45.
  const clusters = [[-1, 2.9, 1.5, 5, .215], [-1, 8.77, 1.98, 6], [1, 4.35, 1.48, 4, .215], [1, 5.55, 1.62, 3], [1, 8.05, 1.45, 4]]
  let sheet = 0
  for (const [side, x, y, sheets, step = .17] of clusters) {
    // All six bills remain on the narrow pier beside the new opening.
    const pier = side < 0 && x > 8.54
    const cluster = Array.from({ length: sheets }, (_, i) => {
      const across = pier ? 0 : (i % 3) - 1, down = pier ? i : Math.floor(i / 3)
      const poster = bill(sheet++)
      const place = [x + across * .212 + (r() - .5) * .05, y - down * .285 + (r() - .5) * .07, (r() - .5) * .22] as const
      return { poster, place }
    })
    // The buyer's sticker came round last, so those sheets lie on top with their numbers clear.
    cluster.sort((a, b) => Number(a.poster.userData.doc === 'poster-bill-buyer') - Number(b.poster.userData.doc === 'poster-bill-buyer'))
    const posters = cluster.map(({ poster, place }) => {
      hang(poster, side, ...place)
      return poster
    })
    posters.forEach((poster, i) => {
      layOver(poster, posters.slice(0, i))
      notice(g,poster,poster.userData.doc,poster.name,.24,.34)
    })
    posters.forEach((poster, i) => {
      const loose = poster.userData.loose
      if (loose) turnCorner(poster, loose.side, loose.size, loose.paper, posters.slice(i + 1))
    })
  }
  // Pipes of different gauges with their clamps, and a junction box feeding loose flex.
  const pipes = g.children.length
  for (const [x, radius, finish] of [[2.45, .036, iron], [3.85, .055, rust], [3.98, .022, iron], [7.3, .03, rust]] as const) {
    const z = north + .08
    rod(g, [x, 0, z], [x, 3.18, z], radius, finish, 20)
    for (const y of [.5 + r() * .4, 1.8 + r() * .5]) {
      box(g, [x, y, north + .02], [radius * 2 + .06, .05, .04], '#3c3a32')
      saddle(g, [x, y, z], 'y', radius)
    }
    coupling(g, [x, 1.22 + x % .3, z], 'y', radius, finish)
    flange(g, [x, 2.72, z], 'y', radius)
    if (radius > .035) stopcock(g, [x, .92 + x % .2, z], 'y', radius, -Math.PI / 2)
  }
  for (const part of g.children.slice(pipes)) tag(part, 'lane-passage-pipes')
  const boxes = g.children.length
  const feed = junctionBox(.24, .3, .09, { seed: 6, tails: 4 })
  feed.position.set(7.7, 2.64, north + .048)
  const spare = junctionBox(.18, .22, .08, { tone: '#6b5b45', seed: 9, tails: 2 })
  spare.position.set(2.3, 2.45, south - .043)
  spare.rotation.y = Math.PI
  g.add(feed, spare)
  for (const part of g.children.slice(boxes)) tag(part, 'lane-junction-box')
  const flex = g.children.length
  for (let i = 0; i < 6; i++) {
    const y = 2.76 - i * .012, from = 7.65 + i * .02, up = 3.0 + i * .022
    wire(g, [[from, y - .1, north + .08], [from - .2, up, north + .06 + r() * .03],
      [from - 2.4 - r(), up + r() * .06, north + .05], [1.7 + r() * .5, 2.9 + r() * .2, north + .06]], .006 + r() * .006, ['#242320', '#5a2a1e', '#77705c'][i % 3])
  }
  for (const part of g.children.slice(flex)) tag(part, 'wires')
}
