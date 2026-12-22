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
  const stripe = (u: number, v: number) => sable.clone().lerp(dark, T.MathUtils.smoothstep(
    Math.sin(46 * v + .47 * Math.cos(tau * u) + .5 * Math.sin(v * 13)), -.6, .44) * .81 + .18)
  const tail: Point[] = sit ? [[-114, 51, -8], [-144, 30, 44], [-142, 26, 77], [-138, 15, 105],
    [-146, -44, 120], [-132, -119, 110], [-96, -169, 112], [-81, -169, 117]]
    : [[-116, 60, 2], [-168, 39, 22], [-155, 24, 64], [-81, 23, 91], [14, 22, 94], [78, 20, 84], [117, 23, 71]]
  fur.strand(tail, 21, 13, stripe, 40, 10)
  fur.oval(tail[tail.length - 1], [13, 13, 13], () => dark)
  if (sit) {
    // The shoulders roll into the forelegs. Set the haunches low behind
    // them, gathering the flanks just above the folded hind paws.
    const rows = [
      [307, 77, 16, 22], [281, 69, 46, 49], [255, 61, 57, 56], [226, 49, 73, 65],
      [204, 43, 85, 72], [175, 28, 98, 75], [151, 12, 103, 70], [128, -12, 102, 73],
      [110, -29, 95, 78], [79, -40, 101, 86], [46, -48, 99, 84],
      [19, -46, 91, 74], [4, -45, 69, 59], [0, -45, 45, 40],
    ]
    fur.patch(36, 32, (u, v) => {
      const [h, x, rx, rz] = section(rows, v), a = (u - .5) * tau
      const px = x + rx * Math.sin(a)
      const muscle = (cx: number, cy: number, w: number, h0: number) =>
        Math.exp(-(((px - cx) / w) ** 2 + ((h - cy) / h0) ** 2))
      const haunch = 19 * muscle(-22, 89, 55, 41)
      const shoulder = 14 * muscle(69, 164, 36, 57)
      return [px, Math.max(h, 0), (rz + haunch + shoulder) * Math.cos(a) - 9 * v]
    }, 'body')
  } else {
    const rows = [[-169, 77, 0, 0], [-153, 83, 50, 55], [-120, 90, 73, 80],
      [-76, 93, 85, 87], [-27, 88, 80, 85], [23, 87, 78, 78], [64, 94, 83, 75],
      [99, 102, 85, 72], [135, 105, 78, 68], [155, 96, 66, 60], [167, 99, 41, 39], [171, 104, 0, 0]]
    fur.patch(32, (rows.length - 1) * 3, (u, v) => {
      const [x, y, h, w] = section(rows, v)
      return [x, Math.max(0, y + h * Math.sin(tau * (u - .5)) - 12), w * Math.cos(tau * (u - .5))]
    }, 'body')
  }
  for (const s of [-1, 1]) {
    const x = (sit ? 109 : 143) - s * (sit ? 8 : 10), z = s * (sit ? 35 : 31)
    if (sit) {
      const sock = new T.Color('#f4ede5'), shoulder = new T.Color('#997961')
      fur.loft([[210, 61, 31, 26, z], [173, 73, 37, 32, z * 1.18],
        [143, 77, 37, 28, z * 1.25], [124, 79, 32, 24, z * 1.16], [96, x - 22, 24, 21, z],
        [60, x - 17, 20, 18, z], [36, x - 16, 18, 17, z], [23, x - 11, 22, 18, z], [11, x - 3, 20, 17, z]],
        (u, v) => shoulder.clone().lerp(sock, T.MathUtils.smoothstep(v, .22, .64) + .05 * Math.sin(tau * u)), 16)
      fur.loft([[48, -25, 27, 14, s * 61], [29, -9, 41, 20, s * 58],
        [17, 2, 51, 22, s * 54], [5, 5, 42, 18, s * 52], [0, 7, 24, 11, s * 52]], white, 14)
    } else {
      fur.oval([123, 28, z], [45, 25, 27], white, 12)
    }
    fur.oval([x - 3, 15, z], [29, 15, 21], white, 12)
    for (const offset of [-11, 0, 11]) fur.oval([x + 13 - Math.abs(offset) / 4, 10, z + offset], [15, 10, 9], white, 8)
  }
  const yaw = Math.PI / 2 - turn - (sit ? .35 : .5)
  fur.frame.makeRotationFromEuler(new T.Euler(sit ? -.055 : .15, yaw, sit ? -.11 : -.045, 'YXZ'))
  fur.frame.setPosition(sit ? 69 : 133, sit ? 289 : 170, 0)
  eyes.frame.copy(fur.frame)
  catFace(fur, eyes, sit)
  group.add(fur.mesh(shelfCoat(sit)), eyes.mesh(new T.MeshStandardMaterial({
    vertexColors: true, roughness: .26, side: T.DoubleSide,
  })))
}
