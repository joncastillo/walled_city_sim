import { reflectBathroom } from './basin-mirror'
import { towel } from './towel'
import railMap from './rail-metal.webp'
import * as T from 'three'
import { random, rod } from '../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import { metal, soft, turned } from '../../../../../../../components/household/fittings'

export function towelRail(g: T.Group, x: number, y: number, z: number, bay: number) {
  const finish = railFinish()
  for (const dx of [-.31, .31]) {
    const socket = turned(g, 'Towel rail socket', [x + dx, y, z + .085], [
      [.012, -.014], [.014, -.014], [.016, -.012], [.016, .012],
      [.014, .014], [.012, .014],
    ], finish, 24)
    socket.rotation.z = Math.PI / 2
    const cap = turned(g, 'Rounded rail end', [x + Math.sign(dx) * .33, y, z + .085], [
      [.012, -.004], [.013, -.004], [.013, 0], [.012, .002], [.009, .004], [0, .005],
    ], finish, 24)
    cap.rotation.z = -Math.sign(dx) * Math.PI / 2
    const foot = turned(g, 'Rail bracket', [x + dx, y, z], [
      [0, 0], [.029, 0], [.029, .004], [.028, .006], [.025, .007],
      [.016, .007], [.014, .009], [.013, .013], [.011, .014], [0, .014],
    ], finish, 32)
    foot.rotation.x = Math.PI / 2
    for (const side of [-1, 1]) {
      const at = x + dx + side * .021
      rod(g, [at, y, z + .007], [at, y, z + .009], .0035, metal('#655a45'), 12)
      soft(g, 'Bracket screw slot', [at, y, z + .0092], [.005, .0008, .0004], .0001, '#382d25').rotation.z = side * .74 + dx
    }
    rod(g, [x + dx, y, z + .013], [x + dx, y, z + .085], .011, finish, 20)
  }
  rod(g, [x - .33, y, z + .085], [x + .33, y, z + .085], .012, finish, 24)
  if (bay === 0) {
    towel(g, x - .144, y, z + .085, 0, .25, .48)
    towel(g, x + .123, y, z + .085, 2, .21, .35)
  } else towel(g, x + (bay === 1 ? .03 : -.09), y, z + .085, bay, .36, .43)
}

// A hazy silver backing with black spots where water has crept under the edges.
let silver: T.MeshPhongMaterial
function oldGlass() {
  if (silver) return silver
  const map = canvasMap(256, 320, c => {
    const r = random(184)
    const wash = c.createLinearGradient(0, 0, 152, 320)
    for (const [i, color] of ['#666a61', '#969d90', '#c5ccc2', '#818d8a', '#687272', '#40443b'].entries())
      wash.addColorStop(i / 5, color)
    c.fillStyle = wash
    c.fillRect(0, 0, 256, 320)
    // Silver backing lifts in small clusters at wet edges, especially below.
    for (let i = 0; i < 90; i++) {
      const along = r(), inset = r() ** 3
      const x = i < 40 ? (i % 2 ? inset * 8 : 256 - inset * 6) : along * 256
      const y = i < 40 ? along * 320 : i < 52 ? inset * 4 : 320 - inset * 14
      const size = .6 + 4 * r() ** 2
      for (let j = 0; j < 16; j++) {
        c.fillStyle = j % 3 ? '#30211cdc' : '#916d49a1'
        c.beginPath()
        c.arc(x + (r() - .5) * size * 2, y + (r() - .5) * size, .2 + r(), 0, 2 * Math.PI)
        c.fill()
      }
    }
    for (let i = 0; i < 870; i++) {
      const x = r() * 256, y = 320 * (1 - r() ** 2)
      const a = r() * Math.PI * 2
      c.strokeStyle = '#fff9e766'
      c.lineWidth = .35 + r() * .6
      c.beginPath()
      c.arc(x, y, .4 + r() ** 4 * 2, a, a + 2 + r() * 4)
      c.stroke()
    }
  })
  return silver = new T.MeshPhongMaterial({ map, shininess: 18, specular: '#a5a69a' })
}

export function washStand(g: T.Group, wall: number, y: number, z: number, bay: number) {
  const trim = ['#5c776e', '#6d3929', '#c2ac78'][bay]
  const mid = y + 1.57
  soft(g, 'Mirror surround', [wall - .016, mid, z], [.032, .466, .375], .012, trim)
  const mirror = new T.Mesh(new T.PlaneGeometry(.337, .425), oldGlass())
  mirror.rotation.y = -Math.PI / 2
  mirror.position.set(wall - .0325, mid, z)
  mirror.name = 'Foxed glass'
  g.add(mirror)
  reflectBathroom(g, mirror, mirror.material.map!)
  for (const dy of [-.21, .21]) for (const dz of [-.12, .12])
    soft(g, 'Glass clip', [wall - .035, mid + dy, z + dz], [.006, .034, .019], .002, metal('#988e7c'))
  const cx = wall - .062, cz = z - .16, base = y + 1.254
  soft(g, 'Tumbler ledge', [wall - .055, base - .009, cz], [.11, .018, .135], .006, trim)
  turned(g, 'Enamel tumbler', [cx, base, cz], [
    [0, 0], [.033, 0], [.041, .093], [.038, .093], [.03, .006], [0, .006],
  ], '#d3ceb4')
  turned(g, 'Enamel lip', [cx, base, cz], [[.041, .088], [.042, .093], [.038, .094]], trim)
  for (const side of bay === 2 ? [-1] : [-1, 1]) {
    const colour = side < 0 ? '#934434' : '#266969'
    rod(g, [cx, base + .006, cz + .013 * side], [cx, base + .182, cz + .044 * side], .005, colour)
    soft(g, 'Toothbrush head', [cx, base + .175, cz + .043 * side], [.009, .03, .011], .004, colour)
    soft(g, 'Bristles', [cx - .009, base + .175, cz + .043 * side], [.01, .027, .009], .001, '#d5c796')
  }
}

let rail: T.Material
function railFinish() {
  if (rail) return rail
  // P-H3-Image seed 186, inferred from the drawn metal UV guide.
  const map = new T.TextureLoader().load(railMap)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  map.wrapS = map.wrapT = T.RepeatWrapping
  rail = new T.MeshPhongMaterial({ map, shininess: 27, specular: '#908670' })
  return rail
}
