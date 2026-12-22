import * as T from 'three'
import { catFace } from './face'
import { shelfCoat } from './coat'
import { Skin, type Point, tau, section } from './skin'

// Shelf edges in local mm are +80 for the seated cat and +120 for the loaf.
// Only the descending tail passes below the shelf, beyond the front lip.
export function shelfCat(group: T.Group, turn: number, sit: boolean) {
  const fur = new Skin(), eyes = new Skin()
  const white = '#efe8dd', dark = new T.Color(sit ? '#684634' : '#423630')
  const sable = new T.Color(sit ? '#b28b60' : '#907055')
  const stripe = (u: number, v: number) => sable.clone().lerp(dark, .62 + .33 * Math.sin(46 * v + .26 * Math.cos(tau * u)))
  const tail: Point[] = sit ? [[-114, 51, -8], [-144, 30, 44], [-142, 26, 77], [-138, 15, 105],
    [-146, -44, 120], [-132, -119, 110], [-96, -169, 112], [-81, -169, 117]]
    : [[-116, 60, 2], [-168, 39, 22], [-155, 24, 64], [-81, 23, 91], [14, 22, 94], [78, 20, 84], [117, 23, 71]]
  fur.strand(tail, 21, 13, stripe, 40, 10)
  fur.oval(tail[tail.length - 1], [13, 13, 13], () => dark)
  if (sit) {
    fur.loft([[315, 72, 18, 20], [274, 63, 52, 54], [242, 55, 66, 64],
      [215, 46, 79, 73], [182, 35, 89, 76], [144, 18, 95, 72],
      [105, -19, 106, 86], [82, -37, 106, 92], [52, -42, 101, 88],
      [22, -46, 89, 77], [5, -42, 70, 62], [0, -41, 43, 41]], 'body', 36)
  } else {
    const rows = [[-169, 77, 0, 0], [-153, 83, 50, 55], [-120, 90, 73, 80],
      [-76, 93, 85, 87], [-27, 88, 80, 85], [23, 87, 78, 78], [64, 96, 87, 75],
      [104, 107, 81, 70], [142, 105, 80, 64], [169, 95, 61, 52], [184, 101, 24, 31], [187, 104, 0, 0]]
    fur.patch(32, (rows.length - 1) * 3, (u, v) => {
      const [x, y, h, w] = section(rows, v)
      return [x, Math.max(0, y + h * Math.sin(tau * (u - .5)) - 12), w * Math.cos(tau * (u - .5))]
    }, 'body')
  }
  for (const s of [-1, 1]) {
    const x = (sit ? 108 : 155) + s * 4, z = s * (sit ? 33 : 28)
    if (sit) {
      const sock = new T.Color('#f1ede5'), shoulder = new T.Color('#e6e3e0')
      fur.loft([[221, 67, 23, 19, z], [182, 77, 33, 26, z], [146, 79, 34, 24, z], [101, 88, 24, 21, z],
        [56, 93, 19, 18, z], [28, 94, 17, 16, z], [12, 98, 18, 16, z]],
        (u, v) => shoulder.clone().lerp(sock, T.MathUtils.smoothstep(v, .16, .72) + .05 * Math.sin(tau * u)), 16)
      fur.oval([5, 16, s * 55], [49, 16, 20], white)
    } else {
      fur.oval([131, 27, z], [46, 24, 24], white, 12)
    }
    fur.oval([x - 4, 16, z], [29, 16, 22], white, 16)
    for (const offset of [-11, 0, 11]) fur.oval([x + 13 - Math.abs(offset) / 4, 10, z + offset], [16, 10, 9], white, 9)
  }
  const yaw = Math.PI / 2 - turn - (sit ? .04 : .39)
  fur.frame.makeRotationFromEuler(new T.Euler(sit ? -.07 : .012, yaw, sit ? .045 : -.05, 'YXZ'))
  fur.frame.setPosition(sit ? 73 : 138, sit ? 296 : 184, 0)
  eyes.frame.copy(fur.frame)
  catFace(fur, eyes, sit)
  group.add(fur.mesh(shelfCoat(sit)), eyes.mesh(new T.MeshStandardMaterial({
    vertexColors: true, roughness: .26, side: T.DoubleSide,
  })))
}
