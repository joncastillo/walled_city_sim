import * as T from 'three'
import { catFace } from './face'
import { ginger, shelfCoat } from './coat'
import { growFur } from './fuzz'
import { contactShadow } from '../../vehicles/contact-shadow'
import { Skin, type Point, tau, section } from './skin'

// Shelf edges in local mm are +80 for the seated cat and +120 for the loaf.
// Only the descending tail passes below the shelf, beyond the front lip.
export function shelfCat(group: T.Group, turn: number, sit: boolean, tint = '#ffffff') {
  const fur = new Skin(), eyes = new Skin()
  const white = '#efe8dd', dark = new T.Color(tint === ginger ? '#874525' : sit ? '#684634' : '#423630')
  const sable = new T.Color(tint === ginger ? '#be7e49' : sit ? '#b28b60' : '#907055')
  const stripe = (u: number, v: number) => sable.clone().lerp(dark, T.MathUtils.smoothstep(
    Math.sin(45 * v + .47 * Math.cos(tau * u) + .5 * Math.sin(v * 13)), -.6, .44) * .81 + .18)
  const tail: Point[] = sit ? [[-114, 51, -8], [-144, 30, 44], [-142, 26, 77], [-138, 18, 105],
    [-146, -44, 120], [-132, -119, 110], [-96, -169, 112], [-71, -166, 121]]
    : [[-116, 60, 2], [-168, 39, 22], [-155, 20, 64], [-81, 18, 91], [14, 16, 94], [78, 15, 84], [128, 17, 72]]
  fur.strand(tail, 21, 13, stripe, 48, 10, sit ? 'drape' : 'curl')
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
    const rows = [[-169, 77, 0, 0], [-161, 80, 36, 41], [-120, 90, 73, 80],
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
      const sock = new T.Color('#f4ede5'), shoulder = new T.Color('#c19e7d')
      fur.loft([[210, 61, 31, 26, z], [173, 73, 37, 30, z * 1.18],
        [143, 77, 36, 26, z * 1.25], [124, 79, 32, 23, z * 1.16], [96, x - 22, 24, 21, z],
        [60, x - 17, 20, 18, z], [36, x - 16, 18, 17, z], [23, x - 11, 22, 18, z], [11, x - 3, 20, 17, z]],
        (u, v) => {
          const inside = Math.sin(tau * (u - .5))
          const bib = T.MathUtils.smoothstep(inside, -.58, .29)
          const pale = Math.max(bib, T.MathUtils.smoothstep(v, .15, .51))
          return shoulder.clone().lerp(sock, pale).multiplyScalar(.86 - .18 * Math.cos(tau * u) * s)
        }, 16)
      fur.loft([[44, -27, 17, 9, s * 55], [31, -15, 30, 16, s * 56],
        [22, 0, 41, 21, s * 55], [14, 5, 45, 21, s * 54], [6, 8, 40, 19, s * 53], [0, 8, 30, 14, s * 53]],
        u => shoulder.clone().lerp(sock, T.MathUtils.smoothstep(Math.sin(tau * (u - .5)), -.8, .38)), 14)
    } else {
      fur.oval([122, 25, z], [43, 23, 26], (_, v) =>
        new T.Color('#dad0c2').multiplyScalar(.43 + .54 * Math.sin(v * Math.PI)), 12)
    }
    fur.oval([x - 3, 15, z], [29, 15, 21], white, 12)
    for (const offset of [-11, 0, 11]) fur.oval([x + 13 - Math.abs(offset) / 4, 10, z + offset], [15, 10, 9], white, 8)
  }
  const yaw = Math.PI / 2 - turn - (sit ? .35 : .5)
  fur.frame.makeRotationFromEuler(new T.Euler(sit ? -.055 : .15, yaw, sit ? -.11 : -.045, 'YXZ'))
  fur.frame.setPosition(sit ? 69 : 133, sit ? 289 : 170, 0)
  eyes.frame.copy(fur.frame)
  catFace(fur, eyes, sit)
  const coat = fur.mesh(shelfCoat(sit, tint))
  growFur(coat.geometry)
  // The shade where the body rests on its ledge, kept within the ledge's width.
  const rest = contactShadow(sit ? .24 : .36, .15, .0015)
  rest.position.x = sit ? -.01 : 0
  group.add(coat, eyes.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .26, side: T.DoubleSide })), rest)
  return coat
}
