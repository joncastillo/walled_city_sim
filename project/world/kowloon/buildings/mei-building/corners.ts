// The small corner room behind the stair, on the floors where the business or home that shares it left it bare.
// What each holds follows the trade on that floor. No photograph shows these rooms: the contents are inferred.
import * as T from 'three'
import { about } from '../../../../../engine/tag'
import { flourStack } from '../../../../components/props/flour-bag'
import { sack } from '../../../../components/props/sack'
import { steamer } from '../../../../components/props/steamer'
import { stool } from '../../../../components/props/stool'
import { broom } from '../../../../components/household/broom'
import { bareBulb, campBed, enamelMug, flask, hungSmock, slippers } from '../../../../components/household/rest-corner'
import { bolt, bristles, canes, carton, enamelBasin, jar, rack, rolledMat, timber, towel } from '../../../../components/household/storeroom'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { squareTin } from '../../../../components/props/biscuit-tin'
import { umbrella } from '../../../../components/household/umbrella'
import { bottle, calendar, mirror, pail, paperStack, quilt, seat, trunk, wallShelf, washboard } from './corner-goods'
import { inner } from './plan'
import { cornerBulb } from './corner-bulb'

// Signs of use: lengths, spills and offcuts, scattered with a fixed seed.
function litter(place: Place, seed: number, count: number, size: [number, number, number], colours: string[], x: number, high: number, z: number, wide: number, deep: number) {
  let n = seed
  const r = () => (n = (n * 16807) % 2147483647) / 2147483647
  const materials = colours.map(color => new T.MeshStandardMaterial({ color, roughness: .95 })), shape = new T.BoxGeometry(...size)
  const g = new T.Group()
  for (let i = 0; i < count; i++) {
    const piece = new T.Mesh(shape, materials[i % materials.length]), a = r() * Math.PI * 2, d = r() * r()
    piece.position.set(Math.cos(a) * d * wide, size[1] / 2 + r() * .002, Math.sin(a) * d * deep)
    piece.rotation.y = r() * Math.PI
    piece.scale.x = .5 + r()
    g.add(piece)
  }
  place(g, x, high, z)
}

// A length of cloth let hang from a shelf, falling in folds. It faces west, out from the east wall.
function hanging(color: string, wide: number, drop: number) {
  const shape = new T.PlaneGeometry(wide, drop, 24, 8), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const down = .5 - at.getY(i) / drop
    at.setXYZ(i, at.getX(i) * (1 + .12 * down), at.getY(i) - drop / 2, .018 * down * Math.sin(at.getX(i) * 48 + down * 3))
  }
  shape.computeVertexNormals()
  return new T.Mesh(shape, new T.MeshStandardMaterial({ color, roughness: .95, side: T.DoubleSide }))
}

type Place = (o: T.Object3D, x: number, y: number, z: number, turn?: number) => T.Object3D

// Room coordinates: x east from the west wall (2.28 wide), z south from the north wall (2 deep). The door is in the
// south wall from x .7 to 1.55 and its leaf stands open along x .72, so goods keep to the west and east walls.
const contents: Record<number, (place: Place, g: T.Group, at: (x: number, z: number) => [number, number]) => void> = {
  // Brothel: where the women wash and lie down.
  2: place => {
    place(campBed(.52, 1.72), 1.99, 0, .98)
    place(stool(timber(), .5, .17), .26, 0, .5)
    place(enamelBasin(.17), .26, .5, .5)
    place(stool(timber(), .36, .15), .24, 0, 1.02)
    place(flask(), .2, .365, .98, 1)
    place(enamelMug(), .32, .365, 1.08, 2)
    const rail = new T.Group(), steel = new T.MeshStandardMaterial({ color: '#8c8d84', roughness: .4, metalness: .7 })
    const bar = new T.Mesh(new T.CylinderGeometry(.008, .008, .66, 10), steel)
    bar.rotation.x = Math.PI / 2
    rail.add(bar, towel('#c2685c', 5, .24, .42), towel('#7f98a8', 9, .22, .36))
    rail.children[1].position.z = -.15
    rail.children[2].position.z = .16
    place(rail, .07, 1.32, .72)
    place(hungSmock('#b4707a', 21), .012, 1.72, 1.45, Math.PI / 2)
    place(slippers('#b0485a'), 1.55, 0, 1.45, .3)
    // By the bed: a shelf of oil, powder and paper under a mirror. By the door: the wash things.
    place(wallShelf(1.1, .18), 2.28, 1.12, .92)
    for (const [i, c] of ['#3f7256', '#8a4a20', '#b9c4c0', '#6b2230'].entries())
      place(bottle(c, .15 + .025 * (i % 3), .028 + .004 * (i % 2)), 2.18, 1.12, .48 + i * .085)
    place(squareTin(.15, .11, .1), 2.18, 1.175, .9, -Math.PI / 2 - .2)
    place(paperStack(), 2.18, 1.12, 1.12, .1)
    place(flask(), 2.17, 1.12, 1.36, 2.6)
    place(mirror(), 2.268, 1.5, .82, -Math.PI / 2)
    place(pail(), .27, 0, 1.5)
    place(washboard(), .09, 0, 1.78).rotation.set(-.16, Math.PI / 2, 0, 'YXZ')
  },
  // Sewing workshop: the cloth store.
  3: (place, g, at) => {
    place(rack(1.8, .34), 2.09, 0, 1)
    const cloths = [['#8f2f2a', '#e0cf9c'], ['#2f4c6e', '#c9d4dc'], ['#c9bfa6', '#6d5a44'], ['#566b4a', '#d8cda0'], ['#7a5470', '#e4c7cc'], ['#3b3a38', '#8d887c']]
    for (const [row, y] of [.12, .62, 1.12].entries()) for (let i = 0; i < 9; i++) {
      const [ground, print] = cloths[(i + row * 2) % cloths.length]
      if ((i * 7 + row) % 11 === 5) continue
      place(bolt(ground, print, i + row * 3, .38 + .03 * ((i + row) % 3), .062 + .008 * (i % 2)), 2.04, y, .2 + i * .19)
    }
    for (const [i, z] of [.35, .95, 1.5].entries()) place(carton(.36, .24 + i * .03, .42, '\u{88fd}\u{8863}'), 2.05, 1.62, z, .04 * (i - 1))
    place(carton(.45, .32, .36, '\u{5e03}\u{5339}'), .27, 0, .25, .06)
    place(carton(.4, .28, .34, '\u{9215}\u{6263}'), .25, .32, .24, -.1)
    const [x, z] = at(.3, 1.05)
    sack(g, [x, g.userData.floor + .25, z], [.23, .3, .25], [0, .6, 0], 2)
    for (let i = 0; i < 4; i++) place(bolt(cloths[i][0], cloths[i][1], i + 20, .95, .045), .17 + i * .07, .47, 1.55 + .02 * i, Math.PI / 2).rotation.set(0, Math.PI / 2, 1.32, 'ZYX')
    place(hungSmock('#6c7f9a', 33), .012, 1.72, .95, Math.PI / 2)
    place(broom(37), .62, 0, .09, Math.PI / 2)
    place(hanging('#8f2f2a', .3, .46), 1.85, 1.14, .62, -Math.PI / 2)
    place(hanging('#c9bfa6', .26, .34), 1.85, .64, 1.34, -Math.PI / 2)
    litter(place, 31, 70, [.07, .003, .018], ['#8f2f2a', '#2f4c6e', '#c9bfa6', '#566b4a'], 1.45, 0, 1.0, .4, .8)
  },
  // Dumpling works: flour, spare steamers and oil.
  6: place => {
    place(rack(1.8, .42, [.1, .66, 1.22]), 2.05, 0, .96)
    for (const [y, levels] of [[.1, 3], [.66, 2]]) for (const [i, z] of [.34, .96, 1.58].entries())
      place(flourStack(levels - (i === 2 ? 1 : 0), i + levels, .52, .32), 2.05, y, z, -Math.PI / 2)
    for (let i = 0; i < 3; i++) place(enamelBasin(.15), 2.04, 1.22 + i * .045, .36)
    place(jar(.3, .12), 2.04, 1.22, .95, -Math.PI / 2)
    place(jar(.3, .12), 2.04, 1.22, 1.25, -Math.PI / 2)
    place(steamer(5, 4), 1.35, 0, .28)
    place(jar(.52, .2), .26, 0, .28, Math.PI / 2)
    place(jar(.4, .17), .24, 0, .74, Math.PI / 2 + .3)
    for (const [dx, dz] of [[-.17, 0], [0, 0], [.17, 0]]) {
      const board = new T.Mesh(new T.BoxGeometry(.11, .04, .62), timber())
      place(board, .3 + dx, .02, 1.36 + dz)
    }
    place(flourStack(4, 9, .54, .34), .3, .04, 1.36, Math.PI / 2)
    place(hungSmock('#d8d2c0', 41), .012, 1.75, .5, Math.PI / 2)
    place(broom(43), .1, 0, 1.82, Math.PI)
    litter(place, 61, 1100, [.009, .001, .008], ['#a49d8c', '#8f8877', '#b4ad9b'], 1.55, 0, .9, .36, .55)
  },
  // Brush workshop: bristle and cane. The way through to the next building stays clear along the west side.
  9: place => {
    place(rack(1.8, .42, [.14, .66, 1.18, 1.7]), 2.05, 0, .96)
    for (const [row, y] of [.66, 1.18].entries()) for (let i = 0; i < 14; i++)
      place(bristles(i * 3 + row * 5 + 1, .15 + .02 * (i % 3), .042), 1.96 + (i % 2) * .15, y, .16 + i * .122)
    for (const [i, z] of [.34, .96, 1.56].entries()) place(carton(.36, .34, .48, ['\u{8c6c}\u{9b03}', '\u{5237}\u{628a}', '\u{9285}\u{7d72}'][i]), 2.05, .14, z)
    for (let i = 0; i < 3; i++) place(carton(.34, .2, .4, '\u{6bdb}\u{5237}'), 2.05, 1.7, .35 + i * .55, .05 * (i - 1))
    place(canes(5), 1.45, 0, .16)
    place(canes(8, 1.15, 26), 1.2, 0, .13)
    place(canes(13, 1.45), .14, 0, 1.3)
    place(carton(.34, .3, .42, '\u{8c6c}\u{9b03}'), .2, 0, 1.68, .1)
    for (let i = 0; i < 5; i++) place(bristles(i + 2, .15, .045), .12 + (i % 2) * .13, .3, 1.54 + i * .065)
    place(hungSmock('#5e6a52', 55), 2.268, 1.95, 1.75, -Math.PI / 2)
    litter(place, 91, 160, [.09, .005, .005], ['#b89a5c', '#8f7440', '#3a2c20'], 1.35, 0, .8, .45, .7)
  },
  // The flats on the roof: what the household has no other room for.
  10: (place, g, at) => {
    place(campBed(.52, 1.72), 1.99, 0, .98, Math.PI)
    place(rolledMat(1.3), .14, 0, .16)
    place(rolledMat(1.15, .07), .32, 0, .13)
    place(carton(.46, .34, .42, '\u{8863}\u{7269}'), .28, 0, .62, -.05)
    place(carton(.4, .3, .36, '\u{68c9}\u{88ab}'), .27, .34, .61, .12)
    place(jar(.36, .15), .24, 0, 1.12, Math.PI / 2)
    const [x, z] = at(.3, 1.55)
    sack(g, [x, g.userData.floor + .24, z], [.22, .28, .23], [0, 1.4, 0], 4)
    place(hungSmock('#7d8a96', 61), .012, 1.75, .9, Math.PI / 2)
    place(hungSmock('#9a6a4e', 67), .012, 1.68, 1.45, Math.PI / 2)
    place(broom(71, 'twig'), 1.15, 0, .09, Math.PI / 2)
    // Cases under the bed, the trunk under the window, and a shelf for what must stay dry.
    place(trunk(.56, .17, .34, '#5b4630'), 1.98, 0, .62, -Math.PI / 2)
    place(trunk(.46, .15, .32, '#38493f'), 2, 0, 1.36, -Math.PI / 2 + .07)
    place(trunk(.6, .3, .3, '#6d2b22'), 1.1, 0, .17)
    place(quilt('#8a3a34', '#d7b879', .26, .52), 1.1, .3, .17, Math.PI / 2)
    place(wallShelf(1.5), 2.28, 1.34, .92)
    place(quilt('#3f5570', '#c9c3ae'), 2.16, 1.34, .37)
    place(squareTin(.2, .24, .12), 2.16, 1.46, .72, -Math.PI / 2)
    place(squareTin(.16, .17, .11), 2.17, 1.425, .95, -Math.PI / 2 + .25)
    place(flask(), 2.15, 1.34, 1.19, 2)
    place(enamelMug(), 2.15, 1.34, 1.42, 1)
    place(enamelBasin(.15), 2.14, 1.34, 1.57)
    place(calendar('\u{6c38}\u{5b89}\u{7c73}\u{92ea}'), .012, 1.86, .36, Math.PI / 2)
    place(umbrella('#23252b', .8, 1), .05, 1.6, 1.18, Math.PI / 2)
  },
}

export function furnishCorner(g: T.Group, floor: number, y: number) {
  const build = contents[floor]
  if (!build) return
  const room = new T.Group()
  room.userData.floor = y
  const at = (x: number, z: number): [number, number] => [inner.west + x, inner.north + z]
  const place: Place = (o, x, high, z, turn = 0) => {
    o.position.set(inner.west + x, y + high, inner.north + z)
    o.rotation.y = turn
    room.add(o)
    return o
  }
  build(place, room, at)
  // A soft patch of shade under whatever stands on the floor.
  for (const o of [...room.children]) {
    const seat = new T.Box3().setFromObject(o), size = seat.getSize(new T.Vector3())
    if (seat.min.y - y > .05 || size.y < .1 || Math.max(size.x, size.z) > 2) continue
    const shade = contactShadow(size.x * 1.3, size.z * 1.3, .006)
    shade.position.set((seat.min.x + seat.max.x) / 2, y + .006, (seat.min.z + seat.max.z) / 2)
    room.add(shade)
  }
  seat(room, y)
  // The sewing store has the modelled fitting, clear of the tube over the middle of the room.
  if (floor === 3) room.add(cornerBulb([inner.west + 1.3, y + 2.17, inner.north + 1.4], y + 2.52, inner.north + 2, inner.west + 1.72))
  else place(bareBulb(.3), 1.14, 2.52, .9)
  about(g, 'home-walls', () => g.add(room))
}
