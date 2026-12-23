import { about, tag } from '../../../../../engine/tag'
import * as T from 'three'
import { box, random, rod } from '../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'
import { scan } from '../../../../../materials/scans'
import { paintedAsphalt, paintedPaving } from '../../../../../materials/street'
import { canvasMap } from '../../../../../materials/surfaces'
import { frontage } from './frontage'
import { distantStreet } from './distance'
import { roadWear } from './roadwork'
import { parked, railings, road, stalls } from './plan'
import { lampPost } from '../../../../../components/street/lamp-post'
import { taxi } from '../../../../../components/vehicles/taxi'

export function roadside(g: T.Group, _scene: T.Scene) {
  distantStreet(g)
  const cab = taxi()
  cab.position.set(parked.x, 0, parked.z)
  cab.rotation.y = Math.PI
  g.add(tag(cab, 'road-taxi-parked'))
  const shade = canvasMap(128, 64, (c) => {
    c.scale(2, 1)
    const fade = c.createRadialGradient(32, 32, 9, 32, 32, 32)
    fade.addColorStop(0, '#130f0be8')
    fade.addColorStop(1, '#130f0b00')
    c.fillStyle = fade
    c.fillRect(0, 0, 64, 64)
  })
  const contact = new T.Mesh(new T.PlaneGeometry(5.95, 2.95),
    new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false }))
  contact.rotation.x = -Math.PI / 2
  contact.position.set(parked.x, 0.004, parked.z)
  g.add(contact)
  const { curb, farCurb, farWalk } = road
  for (const lx of [-15.5, -6.5, 3.5, 13.5]) {
    const lamp = lampPost(1.6)
    lamp.position.set(lx, 0, curb + .28)
    lamp.rotation.y = Math.PI
    g.add(tag(lamp, 'road-lamp-post'))
  }
  const slabs = paintedPaving()
  const metal = aged('#686558')
  const run = 58
  about(g, 'road-asphalt', () => { box(g, [0, -0.07, (curb + farCurb) / 2], [run, 0.14, curb - farCurb], paintedAsphalt())
  roadWear(g, curb, farCurb, run) })
  about(g, 'road-pavement', () => { box(g, [0, -0.065, curb / 2], [run, 0.13, -curb], slabs)
  box(g, [0, -0.062, (farCurb + farWalk) / 2], [run, 0.124, farCurb - farWalk], slabs) })
  about(g, 'road-kerb', () => { for (const z of [curb + 0.078, farCurb - 0.078]) {
    for (let x = -28.6; x < 29; x += 0.64)
      box(g, [x, 0.012, z], [0.631, 0.024, 0.15], x % 2 < 0.5 ? '#807d6b' : '#8b8574')
  } })
  about(g, 'road-lane-markings', () => { for (let x = -27; x < 29; x += 4.35)
    box(g, [x, 0.0015, -7.05], [2.0, 0.003, 0.075], '#b7af96') })
  about(g, 'road-drain', () => { for (const x of [-14.6, -9.6, -2.6, 2.7, 11.45, 15.74]) drain(g, x, curb - 0.16) })
  about(g, 'road-railing', () => { for (const fence of railings) {
    const z = (fence.north + fence.south) / 2
    const length = fence.east - fence.west
    const segments = Math.ceil(length / 1.75)
    for (let i = 0; i <= segments; i++) {
      const x = fence.west + length * i / segments
      rod(g, [x, 0.025, z], [x, 0.98, z], 0.034, metal)
    }
    for (const y of [0.40, 0.86])
      rod(g, [fence.west, y, z], [fence.east, y, z], 0.023, metal)
  } })
  frontage(g)
  streetStalls(g, metal)
  estate(g)
}

// A cast iron gully grating in its frame, silted and littered, with a throat cut into the kerb behind it.
let castIron: T.Material | undefined
function drain(g: T.Group, x: number, z: number) {
  castIron ??= new T.MeshStandardMaterial({ color: '#4a4740', roughness: .55, metalness: .6 })
  const q = random(Math.round(x * 10) + 700)
  box(g, [x, .0016, z], [.52, .003, .29], '#0d0d0b')
  for (const s of [-1, 1]) {
    box(g, [x, .007, z + s * .134], [.54, .014, .028], castIron)
    box(g, [x + s * .256, .007, z], [.028, .013, .24], castIron)
  }
  box(g, [x, .006, z], [.484, .011, .018], castIron)
  for (let i = 0; i < 8; i++) for (const s of [-1, 1])
    rod(g, [x - .208 + i * .059 - s * .012, .008, z + .008 * s], [x - .208 + i * .059 + s * .012, .008, z + .122 * s], .0085, castIron, 8)
  for (const s of [-1, 1]) for (const d of [-1, 1]) rod(g, [x + s * .256, .012, z + d * .134], [x + s * .256, .018, z + d * .134], .011, '#6a5138', 8)
  box(g, [x, .0125, z + .172], [.46, .025, .03], '#121210')
  box(g, [x, .029, z + .174], [.54, .009, .042], castIron)
  for (let i = 0; i < 34; i++) {
    const bit = box(g, [x + (q() - .5) * .66, .015 + q() * .004, z + (q() - .5) * .3], [.008 + q() * .04, .003 + q() * .005, .006 + q() * .018],
      ['#6e5a34', '#3d3424', '#8d8062', '#4c5230', '#c9c2a8'][Math.floor(q() * q() * 5)])
    bit.rotation.y = q() * 3
  }
}

function streetStalls(g: T.Group, metal: T.Material) {
  for (const [i, stall] of stalls.entries()) {
    const x = (stall.west + stall.east) / 2
    const z = (stall.north + stall.south) / 2
    const w = stall.east - stall.west
    const d = stall.south - stall.north
    const wood = ['#7f5e42', '#8e7956', '#786b43', '#9c664e'][i]
    const from = g.children.length
    for (const xx of [stall.west + 0.09, stall.east - 0.09]) {
      for (const zz of [stall.north + 0.065, stall.south - 0.065]) {
        rod(g, [xx, 0.035, zz], [xx, 0.83, zz], 0.032, metal)
      }
    }
    box(g, [x, 0.85, z], [w, 0.045, d], wood)
    if (i === 0 || i === 2) {
      for (const xx of [stall.west + 0.04, stall.east - 0.04])
        rod(g, [xx, 0.84, stall.south - 0.04], [xx, 2.24, stall.south - 0.04], 0.024, metal)
      const cover = box(g, [x, 2.16, z], [w + 0.17, 0.052, d + 0.27], i === 0 ? '#755842' : '#657962')
      cover.rotation.x = -0.17
      box(g, [x, 2.045, stall.north - 0.12], [w + 0.17, 0.115, 0.035], i === 0 ? '#a18b66' : '#7d8972')
    }
    for (const part of g.children.slice(from)) tag(part, 'road-stall-' + (i + 1))
    const goods = g.children.length
    const r = random(682 + i * 31)
    for (let j = 0; j < 4; j++) {
      const xx = x + (j - 1.5) * w * 0.22
      const zz = z + r() * 0.24 - 0.08
      const tray = box(g, [xx, 0.93, zz], [0.36, 0.11, 0.40], '#937951')
      tray.rotation.y = (r() - 0.5) * 0.18
      if (i === 1 || i === 3) {
        for (let k = 0; k < 6; k++) {
          const h = 0.10 + r() * 0.09
          rod(g, [xx + (k % 3 - 1) * 0.095, 0.985, zz + (k > 2 ? 0.079 : -0.063)],
            [xx + (k % 3 - 1) * 0.095, 0.985 + h, zz + (k > 2 ? 0.079 : -0.063)],
            0.03 + r() * 0.011, k % 2 ? '#bab580' : '#857c57', 8)
        }
      } else {
        const produce = ['#a57735', '#75804b', '#ab8e54', '#8c5441'][j]
        for (let k = 0; k < 8; k++) {
          const mesh = rod(g, [xx + (k % 4 - 1.5) * 0.067, 0.987, zz + (k > 3 ? 0.085 : -0.052)],
            [xx + (k % 4 - 1.5) * 0.067, 1.037 + r() * 0.029, zz + (k > 3 ? 0.085 : -0.052)],
            0.035, produce, 8)
          mesh.rotation.z += (r() - 0.5) * 0.64
        }
      }
    }
    for (const part of g.children.slice(goods)) tag(part, i % 2 ? 'road-stall-bottles' : 'road-stall-produce')
    tag(box(g, [x - 0.31, 0.14, z + 0.065], [0.41, 0.28, 0.43], i % 2 ? '#675944' : '#5e6854'), 'road-stall-crate')
  }
}

function estate(g: T.Group) {
  about(g, 'road-estate-ground', () => { box(g, [0, -0.09, -19.1], [58, 0.18, 11.8], '#777965') })
  about(g, 'road-estate-wall', () => { box(g, [0, 0.43, -14.7], [58, 0.86, 0.34], '#858373') })
  about(g, 'road-estate', () => { for (const [x, z, w, levels] of [[-20.3, -24, 14, 6], [-3.1, -28.0, 16, 7], [16.3, -25.5, 17.6, 6]]) {
    const height = levels * 2.65
    box(g, [x, height / 2, z], [w, height, 4.2], '#a6a392')
    box(g, [x, height + 0.18, z + 0.22], [w + 0.26, 0.36, 4.10], '#828679')
    for (let level = 1; level < levels; level++) {
      const y = level * 2.65
      box(g, [x, y, z + 2.175], [w, 0.17, 0.15], '#858879')
      for (let j = 0; j < 8; j++) {
        const xx = x + w * ((j + 0.5) / 8 - 0.5)
        box(g, [xx, y + 1.02, z + 2.14], [w / 13, 0.95, 0.082], j % 3 ? '#626b63' : '#797c6b')
      }
    }
  } })
}
