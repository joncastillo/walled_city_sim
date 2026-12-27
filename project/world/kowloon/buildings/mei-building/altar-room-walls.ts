// The walls of the 8/F altar room: lime wash browned by years of incense over a dark green gloss dado. Inferred:
// no photograph shows the room. The east washroom takes the south-west corner, so its two outer walls are walls of
// this room too.
import * as T from 'three'
import { box, rod, wire, random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { painted } from '../../../../materials/scans'
import merit from './art/merit-roll-8f.webp'
import { wallSocket } from '../../../../components/electrical/wall-socket'
import { floorPlan, doorway, rect } from './layout'
import { floorY, toilets, toiletDoor } from './plan'
import { doorHead } from './rooms/module'
import { picture, wallSheet, worn, type Hole, type Picture } from './worn-paint'

const e = .004

type Wall = { wide: number, seed: number,
  // Where the incense smoke climbs, metres along the picture, and how strongly.
  smoke?: [number, number][],
  // Windows as [from, to, low, high] along the picture.
  holes?: [number, number, number, number][],
  // Fittings that hands go to, as [along, high] in metres.
  handled?: [number, number][] }

const dado = 1.08

// Lime wash, smoke, a gloss dado, damp at the foot and the flakes that show the older coats.
function wallPaint({ wide, seed, smoke = [], holes = [], handled = [] }: Wall) {
  return picture(wide, 2.52, seed, b => {
    const { r } = b
    b.rect(0, 0, wide, 2.52, '#c3b28b', .55, .92)
    for (let i = 0; i < wide * 60; i++) b.soft(r() * wide, dado + r() * 1.5, .1 + r() * .6, .1 + r() * .4, r() < .6 ? '128,98,52' : '232,222,192', .08 + r() * .14)
    // The upright strokes of a wide brush.
    for (let i = 0; i < wide * 90; i++) b.rect(r() * wide, dado + r() * 1.35, .008 + r() * .03, .08 + r() * .28, r() < .5 ? 'rgba(240,232,204,.07)' : 'rgba(112,88,50,.05)')
    // The older pale blue-green coat and grey render where the lime has come away.
    const loss = (x: number, y: number, size: number) => {
      for (let k = 0; k < 38; k++) b.flake(x + (r() - .5) * size * 1.6, y + (r() - .5) * size, size * (.1 + r() * .28), r() < .5 ? '#d8cca8' : '#7f9791', .68, .9)
      for (let k = 0; k < 30; k++) b.flake(x + (r() - .5) * size * 1.3, y + (r() - .5) * size * .75, size * (.08 + r() * .24), ['#86a09a', '#93a8a0', '#778f8a'][k % 3], .36, .9)
      for (let k = 0; k < 14; k++) b.flake(x + (r() - .5) * size * .7, y + (r() - .5) * size * .4, size * (.06 + r() * .2), ['#8d877a', '#7b756a', '#9d9688'][k % 3], .16, .96)
    }
    for (let i = 0; i < Math.round(wide * 1.3); i++) loss(r() * wide, r() < .6 ? 2.0 + r() * .5 : dado + .15 + r() * .8, .09 + r() * .17)
    // Smoke under the ceiling, heaviest where the incense rises.
    for (let i = 0; i < 26; i++) b.rect(0, 2.52 - (i + 1) * .03, wide, .032, `rgba(74,50,22,${.3 * (1 - i / 26) ** 1.6})`)
    for (let i = 0; i < wide * 26; i++) b.soft(r() * wide, 2.52 - r() * r() * .6, .15 + r() * .5, .1 + r() * .3, '66,44,20', .12 + r() * .16)
    for (const [x, strong] of smoke) {
      for (let h = 1.25; h < 2.6; h += .08) b.soft(x + (r() - .5) * .14, h, .34 + (h - 1.2) * .5, .34, '40,26,12', .13 * strong)
      b.soft(x, 2.52, 1.5, .8, '34,22,10', .5 * strong)
    }
    // Paper that hung here before: paler squares, old paste, torn red corners.
    for (let i = 0; i < Math.round(wide * 1.2); i++) {
      const x = r() * (wide - .25), y = 1.3 + r() * .55, w = .1 + r() * .14, h = .14 + r() * .3
      b.rect(x, y, w, h, 'rgba(228,214,176,.3)')
      for (const [dx, dy] of [[0, 0], [w - .025, 0], [0, h - .02], [w - .025, h - .02]]) {
        if (r() < .45) b.flake(x + dx + .012, y + dy + .01, .02 + r() * .022, r() < .6 ? '#8e3426' : '#b59c66', .66, .8)
      }
    }
    for (let i = 0; i < wide * 6; i++) {
      const x = r() * wide, y = 1.2 + r() * 1.1
      b.flake(x, y, .007, '#2a2018', .1, .6)
      b.run(x - .002, y, .03 + r() * .09, .004, '96,52,26', .5)
    }
    for (const [from, to, low] of holes) {
      // Rain that gets in under the frame.
      for (let i = 0; i < 26; i++) b.run(from + r() * (to - from), low, .2 + r() * .65, .004 + r() * .02, '110,74,36', .2 + r() * .35)
      for (const x of [from, to]) b.crack(x, low, .25 + r() * .35, x === from ? -2.3 : -.8, 'rgba(58,42,26,.75)')
      b.crack(to, 2.15, .3, .9, 'rgba(58,42,26,.6)')
    }
    for (let i = 0; i < wide * .9; i++) b.crack(r() * wide, 2.52, .3 + r() * .9, -Math.PI / 2 + (r() - .5), 'rgba(52,38,22,.55)')

    // The dado: gloss oil paint, newer patches brushed over old knocks, and the ruled red line that edges it.
    b.rect(0, 0, wide, dado, '#43604c', .56, .42)
    for (let i = 0; i < wide * 40; i++) b.soft(r() * wide, r() * dado, .1 + r() * .45, .08 + r() * .3, r() < .55 ? '24,34,26' : '128,156,128', .08 + r() * .15)
    for (let i = 0; i < wide * 3; i++) b.rect(r() * wide, r() * .8, .07 + r() * .2, .05 + r() * .2, `rgba(${r() < .5 ? '82,118,92' : '48,74,62'},.38)`, .6, .3)
    b.rect(0, dado - .006, wide, .024, '#6b241c', .6, .35)
    b.rect(0, dado + .018, wide, .004, 'rgba(240,226,180,.35)')
    // Chips show cream lime under the green, thick at chair height.
    for (let i = 0; i < wide * 38; i++) {
      const x = r() * wide, y = r() < .55 ? .5 + (r() - .5) * .3 : r() * dado
      b.flake(x, y, .004 + r() * r() * r() * .05, r() < .6 ? '#968a68' : '#565046', .3, .85)
    }
    for (let i = 0; i < wide * 16; i++) b.rect(r() * wide, .15 + r() * .75, .02 + r() * .09, .0025, `rgba(${r() < .6 ? '20,16,12' : '205,196,164'},${.3 + r() * .4})`)
    // Hands, shoulders and chair backs leave a dull greasy band.
    for (let i = 0; i < wide * 12; i++) b.soft(r() * wide, .9 + r() * .35, .12 + r() * .3, .1 + r() * .2, '54,40,24', .2)
    for (const [x, h] of handled) {
      b.soft(x, h, .2, .24, '44,30,16', .5)
      for (let i = 0; i < 22; i++) b.flake(x + (r() - .5) * .16, h + (r() - .5) * .18, .004 + r() * .012, 'rgba(38,26,14,.5)')
    }
    // Damp climbing from the floor, its salt line and blistered paint.
    for (let i = 0; i < wide * 34; i++) {
      const x = r() * wide, high = .06 + r() * r() * .34
      b.soft(x, 0, .1 + r() * .3, high * 2, '36,28,16', .35 + r() * .2)
      if (r() < .5) b.flake(x, high, .012 + r() * .022, `rgba(214,206,176,${.35 + r() * .4})`, .72, .95)
    }
    for (let i = 0; i < wide * 130; i++) b.flake(r() * wide, r() * r() * .22, .004 + r() * .022, ['#6c675a', '#2d3326', '#a39b80'][i % 3], .28, .95)
    // The corners of a room collect shade and dirt.
    for (const x of [0, wide]) b.soft(x, 1.26, .34, 3.4, '26,18,10', .5)
    b.soft(wide / 2, 0, wide * 1.6, .14, '20,14,8', .55)
    b.grain(Math.round(wide * 9000), .2, .1)
  })
}

export function altarRoomWalls(parent: T.Object3D) {
  const placed = floorPlan(8).find(p => p.name === 'Altar room')!
  const a = rect(placed), y = floorY(8), tall = floorY(9) - .2 - y
  const [eastWindow, southWindow] = placed.room.windows, wc = toilets[1], gate = doorway(placed)
  const g = new T.Group()
  const sheet = (p: Picture) => worn(p, .09)
  const solid = (color: string, roughness: number) => new T.MeshStandardMaterial({ color, roughness })

  // East: the window wall, with the shrine's smoke in its north corner and rain runs under the sill.
  const ewin: Hole = [a.north + eastWindow.from, a.north + eastWindow.to, eastWindow.sill, eastWindow.head]
  const east = wallPaint({ wide: a.south - a.north, seed: 8102, smoke: [[.3, .35]], holes: [[ewin[0] - a.north, ewin[1] - a.north, ewin[2], ewin[3]]] })
  wallSheet(g, 'e', a.east - e, a.north, a.south, y, tall, sheet(east), east, [ewin])
  // A feather duster on a nail between the window and the hung bags.
  {
    const x = a.east - .03, z = a.north + 2.69, r = random(5), cane = solid('#8a6a3c', .7)
    rod(g, [a.east, y + 1.84, z], [a.east - .045, y + 1.846, z], .004, solid('#3f3a34', .5), 6)
    wire(g, [[x - .012, y + 1.845, z], [x, y + 1.8, z - .01], [x - .006, y + 1.77, z], [x, y + 1.8, z + .01], [x - .012, y + 1.845, z]], .002, '#8c2a1c')
    rod(g, [x, y + 1.78, z], [x, y + 1.38, z], .009, cane, 8)
    const feathers = ['#5a3418', '#7c4a22', '#2c1c10', '#a8742f'].map(c => solid(c, .95))
    for (let i = 0; i < 90; i++) {
      const at = r(), turn = r() * Math.PI * 2, from = y + 1.4 - at * .16, out = .02 + .035 * Math.sin(Math.PI * (.15 + at * .75))
      rod(g, [x, from, z], [x + Math.cos(turn) * out * .4, from - .05 - r() * .05, z + Math.sin(turn) * out], .0035, feathers[i % 4], 3)
    }
  }
  // Surface wiring run along the head of the wall, clipped down, to a socket under the oil shelf.
  const wx = a.east - .009
  wire(g, [[wx, y + 2.34, a.south - .1], [wx, y + 2.33, a.north + 1.6], [wx, y + 2.34, a.north + .9], [wx, y + 2.33, a.north + .2]], .006, '#c9c2aa')
  wire(g, [[wx, y + 2.33, a.north + .2], [wx, y + 2.25, a.north + .15], [wx, y + 1.5, a.north + .15], [wx, y + .72, a.north + .16], [wx, y + .5, a.north + .16]], .006, '#c9c2aa')
  const china = solid('#d5d0bd', .3)
  box(g, [a.east - .014, y + .48, a.north + .16], [.026, .086, .086], china)
  for (const dz of [-.017, .017]) box(g, [a.east - .028, y + .475, a.north + .16 + dz], [.003, .022, .007], solid('#171514', .5))
  for (let z = a.north + .3; z < a.south - .1; z += .42) box(g, [a.east - .012, y + 2.335, z], [.02, .02, .012], china)

  // North: the shrine wall, black with smoke above the altar, with the door at its west end.
  const north = wallPaint({ wide: a.east - a.west, seed: 8101, smoke: [[-2.73 - a.west, 1], [-3.35 - a.west, .45], [-2.1 - a.west, .45]], handled: [[.125, .36]] })
  wallSheet(g, 'n', a.north + e, a.west, a.east, y, tall, sheet(north), north, [[gate.west, gate.east, 0, doorHead]])
  // The wiring on the strip of partition between the corner and the door: a lead through from the landing into a
  // round box, the switch's feed off to the west wall, and twin flex clipped down to a socket on a wooden block.
  {
    const x = a.west + .125, z = a.north + e
    const china = solid('#d8d3c2', .28), bakelite = solid('#3a2618', .34), teak = solid('#4a2f1b', .6), iron = solid('#4a453d', .55)
    rod(g, [x, y + 2.47, z], [x, y + 2.47, z + .016], .011, china, 12)
    wire(g, [[x, y + 2.47, z + .014], [x + .004, y + 2.43, z + .016], [x, y + 2.39, z + .012]], .005, '#cfc8b2')
    rod(g, [x, y + 2.36, z], [x, y + 2.36, z + .016], .042, teak, 20)
    rod(g, [x, y + 2.36, z + .016], [x, y + 2.36, z + .03], .033, bakelite, 20)
    for (const s of [-1, 1]) rod(g, [x + s * .016, y + 2.36, z + .03], [x + s * .016, y + 2.36, z + .032], .0035, iron, 8)
    wire(g, [[x - .03, y + 2.37, z + .012], [a.west + .02, y + 2.41, z + .015], [a.west + .012, y + 2.42, a.north + .07]], .006, '#cfc8b2')
    // The flex sags a little between its clips.
    const clips = [2.24, 1.93, 1.6, 1.28, .97, .66]
    const run: [number, number, number][] = [[x, y + 2.325, z + .012]]
    for (const [i, h] of clips.entries()) run.push([x, y + h, z + .007], [x + (i % 2 ? .006 : -.005), y + h - .16, z + .008])
    run.push([x, y + .415, z + .012])
    wire(g, run, .0045, '#cfc8b2')
    for (const h of clips) {
      box(g, [x, y + h, z + .007], [.022, .008, .012], china)
      rod(g, [x + .008, y + h, z + .012], [x + .008, y + h, z + .015], .0022, iron, 6)
    }
    box(g, [x, y + .36, z + .009], [.11, .11, .018], teak)
    const outlet = wallSocket(false)
    outlet.position.set(x, y + .36, z + .018)
    g.add(outlet)
  }
  // Cut red paper pennants pasted along the lintel at New Year, faded and one torn away.
  {
    const r = random(12), papers = ['#a8281a', '#8f2416', '#b4452c'].map(c => new T.MeshStandardMaterial({ color: c, roughness: .9, side: T.DoubleSide, emissive: '#1c0402' }))
    const gold = new T.MeshStandardMaterial({ color: '#b8933c', roughness: .5, metalness: .5 }), wide = (gate.east - gate.west) / 5
    for (let i = 0; i < 5; i++) {
      if (i === 3) continue
      const x = gate.west + wide * (i + .5), top = y + doorHead + .24 + r() * .008, w = wide * .82
      // A swallow-tailed slip with slits cut through its foot, curling off the wall.
      const shape = new T.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, -.17], [w * .3, -.14], [w * .12, -.19], [0, -.15], [-w * .14, -.19], [-w * .3, -.14], [-w / 2, -.17]].map(([u, v]) => new T.Vector2(u, v)))
      for (const u of [-.25, 0, .25]) shape.holes.push(new T.Path([[u * w - .007, -.055], [u * w + .007, -.055], [u * w + .007, -.115], [u * w - .007, -.115]].map(([p, q]) => new T.Vector2(p, q))))
      const geo = new T.ShapeGeometry(shape), at = geo.attributes.position
      for (let k = 0; k < at.count; k++) at.setZ(k, at.getY(k) ** 2 * (.2 + r() * .5))
      geo.computeVertexNormals()
      const slip = new T.Mesh(geo, papers[i % 3])
      slip.position.set(x, top, a.north + .012); slip.rotation.z = (r() - .5) * .06
      g.add(slip)
      const seal = new T.Mesh(new T.CircleGeometry(.019, 4), gold)
      seal.position.set(x, top - .035, a.north + .0135); seal.rotation.z = slip.rotation.z
      g.add(seal)
    }
  }
  // The door god's incense at the foot of the jamb: a tin of sand bristling with burnt sticks.
  {
    const x = gate.east + .085, z = a.north + .075, r = random(44)
    const tin = solid('#8a5a32', .55), ash = solid('#8a857c', 1), stick = solid('#9a3426', .9)
    const can = new T.Mesh(new T.CylinderGeometry(.038, .036, .085, 18), tin)
    can.position.set(x, y + .046, z); g.add(can)
    const bed = new T.Mesh(new T.CircleGeometry(.034, 18).rotateX(-Math.PI / 2), ash)
    bed.position.set(x, y + .0895, z); g.add(bed)
    for (let i = 0; i < 17; i++) {
      const dx = (r() - .5) * .045, dz = (r() - .5) * .045, high = .06 + r() * .1
      rod(g, [x + dx, y + .088, z + dz], [x + dx * 1.9, y + .088 + high, z + dz * 1.9 + .004], .0016, stick, 4)
    }
    for (let i = 0; i < 70; i++) {
      const flake = new T.Mesh(new T.CircleGeometry(.002 + r() * .005, 5).rotateX(-Math.PI / 2), ash)
      flake.position.set(x + (r() - .5) * .22, y + .0062 + i * .00001, z + r() * .14 - .035); g.add(flake)
    }
  }

  // South: the window on the lane, from the washroom wall to the corner.
  const swin: Hole = [a.west + southWindow.from, a.west + southWindow.to, southWindow.sill, southWindow.head]
  const south = wallPaint({ wide: a.east - wc.east, seed: 8103, holes: [[a.east - swin[1], a.east - swin[0], swin[2], swin[3]]] })
  wallSheet(g, 's', a.south - e, wc.east, a.east, y, tall, sheet(south), south, [swin])
  // Two water pipes that neighbours have run through the room to the washroom, strapped along the head of the wall,
  // with a joint that weeps down the lime.
  {
    const z = a.south - .034, iron = new T.MeshStandardMaterial({ color: '#4d463e', roughness: .55, metalness: .5 })
    const lagged = new T.MeshStandardMaterial({ color: '#7d7866', roughness: .8 }), rust = new T.MeshStandardMaterial({ color: '#713c1e', roughness: .75, metalness: .3 })
    for (const [h, radius, finish] of [[2.38, .019, lagged], [2.3, .012, iron]] as const) {
      rod(g, [wc.east + .004, y + h, z], [a.east - .004, y + h, z], radius, finish, 14)
      for (let x = wc.east + .22; x < a.east - .1; x += .56) {
        rod(g, [x, y + h, z], [x + .022, y + h, z], radius + .004, rust, 14)
        rod(g, [x + .011, y + h, z], [x + .011, y + h, a.south], .005, rust, 6)
      }
    }
    for (const x of [a.east - .62, wc.east + .12]) rod(g, [x - .028, y + 2.3, z], [x + .028, y + 2.3, z], .019, rust, 12)
    const stain = canvasMap(64, 256, c => {
      const r = random(27)
      for (let i = 0; i < 16; i++) {
        const long = 60 + r() * 190, fade = c.createLinearGradient(0, 0, 0, long)
        fade.addColorStop(0, `rgba(122,66,24,${.3 + r() * .4})`); fade.addColorStop(1, 'rgba(122,66,24,0)')
        c.fillStyle = fade; c.fillRect(22 + r() * 18, 0, 1 + r() * 4, long)
      }
    })
    const weep = new T.Mesh(new T.PlaneGeometry(.11, .5), new T.MeshStandardMaterial({ map: stain, transparent: true, depthWrite: false, roughness: .6 }))
    weep.position.set(a.east - .62, y + 2.04, a.south - e - .002); weep.rotation.y = Math.PI
    g.add(weep)
  }
  // West: the wall by the door, and the two outer walls of the washroom that stand in the room.
  const west = wallPaint({ wide: wc.north - a.north, seed: 8104 })
  const washN = wallPaint({ wide: wc.east - a.west, seed: 8105 })
  const washE = wallPaint({ wide: a.south - wc.north, seed: 8106 })
  const mid = (wc.west + wc.east) / 2
  wallSheet(g, 'w', a.west + e, a.north, wc.north, y, tall, sheet(west), west)
  wallSheet(g, 's', wc.north - e, a.west, wc.east, y, tall, sheet(washN), washN, [[mid - toiletDoor / 2, mid + toiletDoor / 2, 0, doorHead]])
  wallSheet(g, 'w', wc.east + e, wc.north, a.south, y, tall, sheet(washE), washE)
  // The flat's porcelain fuses on a varnished board by the door, the leads climbing from them to the ceiling.
  {
    const x = a.west, z = a.north + 1.5, h = y + 2.3
    const board = solid('#3d2517', .55), china = solid('#d8d3c2', .28), black = solid('#171514', .5), copper = solid('#9a5c30', .4)
    box(g, [x + .012, h, z], [.022, .17, .3], board)
    for (const dz of [-.085, 0, .085]) {
      box(g, [x + .04, h - .012, z + dz], [.036, .085, .055], china)
      box(g, [x + .062, h - .012, z + dz], [.012, .05, .036], china)
      for (const dy of [-.03, .03]) rod(g, [x + .058, h - .012 + dy, z + dz], [x + .064, h - .012 + dy, z + dz], .006, copper, 8)
    }
    box(g, [x + .026, h + .062, z], [.006, .012, .25], black)
    wire(g, [[x + .022, h + .08, z - .085], [x + .012, h + .16, z - .1], [x + .012, y + tall - .004, z - .13]], .005, '#2a2622')
    wire(g, [[x + .022, h + .08, z + .085], [x + .012, h + .15, z + .09], [x + .012, y + tall - .004, z + .07]], .005, '#c9c2aa')
  }
  // The hall's merit roll, pasted on the washroom's side wall where it faces the altar end.
  {
    const red = painted(merit)
    const roll = new T.Mesh(new T.PlaneGeometry(.5, .667, 8, 8), new T.MeshStandardMaterial({ map: red, roughness: .85, side: T.DoubleSide,
      emissive: '#ffffff', emissiveMap: red, emissiveIntensity: .18 }))
    const p = roll.geometry.attributes.position
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 31 + p.getY(i) * 9) * .0025 + (Math.abs(p.getX(i)) > .2 && p.getY(i) < -.27 ? .012 : 0))
    roll.geometry.computeVertexNormals()
    roll.position.set(wc.east + .012, y + 1.55, 2.45)
    roll.rotation.set(0, Math.PI / 2, .012)
    g.add(roll)
    const brass = solid('#8d6f34', .42)
    for (const dz of [-.23, .23]) rod(g, [wc.east + .002, y + 1.87, 2.45 + dz], [wc.east + .02, y + 1.87, 2.45 + dz], .009, brass, 8)
  }

  g.traverse(o => { o.userData.excludeFromBake = true })
  parent.add(g)
}
