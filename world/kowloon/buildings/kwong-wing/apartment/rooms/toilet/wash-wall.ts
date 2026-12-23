import * as T from 'three'
import { random, rod } from '../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import { metal, soft, turned } from '../../../../../../../components/household/fittings'

// A domestic adaptation of the woven border on the hanging cloth in U16.
// One continuous sheet runs up the back, around the rail and down the front.
function towel(g: T.Group, x: number, y: number, z: number, style: number, width: number, drop: number) {
  const dye = ['#9c3c31', '#357471', '#3a515e'][style]
  const map = canvasMap(256, 512, c => {
    const r = random(91 + style)
    c.fillStyle = ['#e4d9c0', '#aac3ab', '#d0b796'][style]
    c.fillRect(0, 0, 256, 512)
    c.fillStyle = dye
    for (const v of [0, 512]) {
      const sign = v ? -1 : 1
      for (const row of [8, 12, 31, 35, 58, 62])
        c.fillRect(0, v + row * sign, 256, sign * 2)
      for (let i = 0; i < 10; i++) {
        c.save()
        c.translate(13 + i * 25.6, v + 47 * sign)
        c.rotate(Math.PI / 4)
        c.fillRect(-6, -6, 12, 12)
        c.restore()
      }
    }
    // Faded side selvages and rows of small stitched blossoms, informed
    // by the narrow printed border on the draped cloth at the left in U16.
    c.globalAlpha = .62
    for (const edge of [6, 12, 242, 248]) c.fillRect(edge, 0, 2, 512)
    for (const v of [96, 416]) {
      for (let i = 0; i < 5; i++) {
        c.save()
        c.translate(36 + 46 * i, v)
        for (let j = 0; j < 6; j++) {
          c.rotate(Math.PI / 3)
          c.beginPath()
          c.ellipse(0, 7, 3, 6, 0, 0, Math.PI * 2)
          c.fill()
        }
        c.restore()
      }
    }
    c.globalAlpha = 1
    for (let i = 0; i < 22000; i++) {
      c.fillStyle = i % 2 ? '#47341c22' : '#fffee536'
      c.fillRect(r() * 256, r() * 512, 1, 2)
    }
    c.fillStyle = '#321e102d'
    for (let j = 1; j < 256; j += 3) c.fillRect(j, 0, 1, 512)
  })
  const cloth = new T.PlaneGeometry(1, 1, 26, 28)
  const pos = cloth.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i), row = 14 - pos.getY(i) * 28
    const angle = Math.PI * T.MathUtils.clamp((row - 12) / 4, 0, 1)
    const v = Math.max(0, Math.abs(row - 14) - 2) / 12
    const fold = Math.sin(16 * u + style + v) + .4 * Math.cos(34 * u - 2 * v)
    const length = drop * (row < 14 ? .78 : 1) + .039 * u + .012 * fold
    pos.setXYZ(i, width * u * (1 - .08 * v) + .022 * v,
      .013 * Math.sin(angle) - length * v,
      -.013 * Math.cos(angle) + v * (.021 * fold + .012))
  }
  cloth.computeVertexNormals()
  const mesh = new T.Mesh(cloth, new T.MeshLambertMaterial({ map, side: T.DoubleSide }))
  mesh.position.set(x, y, z)
  mesh.name = 'Woven face towel'
  g.add(mesh)
}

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
let silver: T.Material
function oldGlass() {
  if (silver) return silver
  const map = canvasMap(256, 320, c => {
    const r = random(184)
    const wash = c.createLinearGradient(0, 0, 152, 320)
    for (const [i, color] of ['#666a61', '#969d90', '#c5ccc2', '#818d8a', '#687272', '#40443b'].entries())
      wash.addColorStop(i / 5, color)
    c.fillStyle = wash
    c.fillRect(0, 0, 256, 320)
    for (let i = 0; i < 1900; i++) {
      const x = r() * 256, y = r() * 320
      const edge = Math.min(x, 256 - x, y, 320 - y)
      c.fillStyle = edge < 2 + r() ** 5 * 24 ? '#3b2515aa' : '#f8f3dc29'
      c.fillRect(x, y, 1 + r() * 2, r() ** 5 * 10 + 1)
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
  const map = canvasMap(128, 512, c => {
    const r = random(259)
    const metal = c.createLinearGradient(0, 0, 128, 0)
    for (const [i, shade] of ['#8c806f', '#b4ab98', '#928574', '#c4bca6',
      '#857969', '#a8a18e', '#8c806f'].entries()) metal.addColorStop(i / 6, shade)
    c.fillStyle = metal
    c.fillRect(0, 0, 128, 512)
    for (let i = 0; i < 3500; i++) {
      c.fillStyle = i % 2 ? '#63463330' : '#fffee429'
      c.fillRect(r() * 128, r() * 512, 1, 1 + r() ** 3 * 10)
    }
    for (let i = 0; i < 175; i++) {
      const x = r() * 128, y = i < 85 ? 25 + r() ** 2 * 35 : 487 - r() ** 2 * 35
      for (let j = 0; j < 12; j++) {
        c.fillStyle = j % 4 ? '#7041217c' : '#4f655273'
        c.fillRect(x + r() * 6, y + r() * 4, 1, 1)
      }
    }
  })
  rail = new T.MeshPhongMaterial({ map, shininess: 27, specular: '#908670' })
  return rail
}
