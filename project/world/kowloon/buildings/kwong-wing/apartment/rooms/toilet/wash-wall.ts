import { clipStrip } from './mirror-clip'
import { toothbrush } from './toothbrush'
import { tumbler } from './tumbler'
import { cupShelf } from './cup-shelf'
import { surround } from './surround'
import { reflectBathroom } from './basin-mirror'
import { towel } from './towel'
import { bentRail } from './bent-rail'
import railMap from './rail-metal.webp'
import * as T from 'three'
import { random, rod } from '../../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import { metal, soft, turned } from '../../../../../../../components/household/fittings'

export function towelRail(g: T.Group, x: number, y: number, z: number, bay: number) {
  const finish = railFinish()
  if (bay === 2) {
    bentRail(g, x, y, z, finish)
    towel(g, x - .09, y, z + .085, bay, .36, .43, true)
    return
  }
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
  surround(g, wall, mid, z, bay)
  const mirror = new T.Mesh(new T.PlaneGeometry(.337, .425), oldGlass())
  mirror.rotation.y = -Math.PI / 2
  mirror.position.set(wall - .0325, mid, z)
  mirror.name = 'Foxed glass'
  g.add(mirror)
  reflectBathroom(g, mirror, mirror.material.map!)
  mirrorClips(g, wall, mid, z, bay === 0)
  // Keep the rolled lip clear of the mirror while the foot rests on the shelf.
  const cx = wall - .077, cz = z - .16, base = y + 1.254
  cupShelf(g, wall, base, cz, trim, bay)
  tumbler(g, cx, base, cz, trim, bay)
  for (const side of bay === 2 ? [-1] : [-1, 1]) {
    toothbrush(g, cx, base, cz, side, bay)
  }
}

let rail: T.MeshPhongMaterial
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

function mirrorClips(g: T.Group, wall: number, mid: number, z: number, pressed: boolean) {
  const clip = metal('#988e7c').clone() as T.MeshPhongMaterial
  const baseMap = clip.map!
  clip.map = canvasMap(256, 128, c => {
    c.drawImage(baseMap.image, 0, 0)
    const r = random(511)
    for (let i = 0; i < 460; i++) {
      const u = i < 250 ? r() * 256 : i % 2 ? r() ** 2 * 28 : 256 - r() ** 2 * 28
      c.fillStyle = i % 3 ? '#59351b77' : '#bfe4c152'
      c.fillRect(u, r() * 128, 1 + r() ** 3 * 5, .5 + r())
    }
    if (!pressed) return
    // Dull crescent of trapped moisture around the screw, worn clean at the rim.
    c.save()
    c.translate(128, 27)
    c.scale(1, .28)
    const stain = c.createRadialGradient(0, 0, 48, 0, 5, 83)
    stain.addColorStop(0, '#311e12ad')
    stain.addColorStop(.65, '#59311765')
    stain.addColorStop(1, '#59311700')
    c.fillStyle = stain
    c.fillRect(-88, -88, 176, 180)
    c.restore()
    for (let i = 0; i < 160; i++) {
      const u = 8 + r() ** 2 * 8
      c.fillStyle = '#ffe6b966'
      c.fillRect(i % 2 ? u : 256 - u, r() * 128, 1, .5 + r() * 5)
    }
  })
  // Two raised halves leave a recess wide enough for a flat screwdriver.
  const half = new T.Shape()
  half.absarc(0, 0, .00355, .21, Math.PI - .21, false)
  half.closePath()
  const cap = new T.ExtrudeGeometry(half, {
    depth: .0007, bevelSize: .00033, bevelThickness: .00033, bevelSegments: 3,
  })
  const uv = cap.getAttribute('uv')
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, .5 + uv.getX(i) * 115, .5 + uv.getY(i) * 115)
  const brass = clip.clone()
  if (pressed) brass.map = baseMap
  brass.color.set('#ccbea4')
  const strip = pressed ? clipStrip() : undefined
  const rubber = strip && new T.MeshPhongMaterial({ color: '#493d31', map: brass.map, shininess: 4 })
  const screwX = wall - (pressed ? .03365 : .036)
  for (const side of [-1, 1]) for (const dz of [-.12, .12]) {
    const cy = mid + side * .22, cz = z + dz
    if (strip && rubber) {
      const edge = mid + side * .2125
      const part = new T.Mesh(strip, clip)
      part.name = 'Glass clip'
      part.position.set(wall - .0321, edge, cz)
      part.rotation.set(side < 0 ? Math.PI : 0, -Math.PI / 2, 0)
      g.add(part)
      soft(g, 'Clip seat', [wall - .0335, edge - side * .009, cz], [.0008, .012, .014], .0003, rubber)
    } else {
      soft(g, 'Glass clip', [wall - .0345, mid + side * .211, cz], [.003, .032, .018], .0014, clip)
      soft(g, 'Clip seat', [wall - .0325, cy, cz], [.001, .012, .014], .0004, '#66523e')
    }
    const screw = turned(g, 'Mirror screw', [screwX, cy, cz], [
      [0, 0], [.004, 0], [.004, .0005], [0, .0005],
    ], metal('#493721'), 24)
    screw.rotation.z = Math.PI / 2
    for (const angle of [0, Math.PI]) {
      const head = new T.Mesh(cap, brass)
      head.name = 'Slot head'
      head.position.set(screwX - (pressed ? .00087 : .0008), cy, cz)
      head.rotation.set(side * .7 + dz + angle, -Math.PI / 2, 0)
      g.add(head)
    }
  }
}
