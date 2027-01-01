import * as T from 'three'
import type { Person } from '../../../components/characters/people'
import { canvasMap } from '../../../materials/canvas-map'
import { tone } from './road-kit'
import { fitShopCuffs } from './road-shop-cuffs'

// P06: the man in a white shirt standing at a shop front, his back to the road. He looks in with his hands clasped
// behind him, a packet of herbs from the medicine shop hanging from his fingers by its string, keys at his belt.
export function browsing(body: Person, holder: T.Group) {
  const bones = body.bones
  fitShopCuffs(body)
  bones.hips.position.y -= .008
  bones.hipL.rotation.z = -.07; bones.ankleL.rotation.z = .055
  bones.hipR.rotation.z = .02; bones.ankleR.rotation.z = -.02
  bones.torso.rotation.x = .025
  // Head up a little and to one side, reading the drawer labels.
  bones.neck.rotation.set(.05, -.14, 0); bones.head.rotation.set(.06, -.2, .04)
  holder.updateMatrixWorld(true)
  const hips = bones.hips.getWorldPosition(new T.Vector3())
  holder.worldToLocal(hips)
  for (const side of ['L', 'R'] as const) {
    const s = side === 'L' ? -1 : 1
    body.reach(side, holder.localToWorld(new T.Vector3(s * .028, hips.y - .012 + (s < 0 ? .018 : -.012), .165 + s * .012)),
      new T.Vector3(s * .9, -.35, .75))
    // Palms turned out behind him, one hand lying in the other.
    bones[`hand${side}`].rotation.set(0, s * 1.15, -s * .5)
    body.close(side, side === 'R' ? .7 : .4)
    holder.updateMatrixWorld(true)
  }
  const grip = holder.worldToLocal(bones.gripR.getWorldPosition(new T.Vector3()))
  const packet = herbs()
  packet.position.set(grip.x, grip.y - .012, grip.z + .012)
  holder.add(packet)
  holder.updateMatrixWorld(true)
  bones.handR.attach(packet)

  // A belt with a tin buckle, and a ring of keys on a clip at the right hip, set where the waist actually is.
  const p = new T.Vector3(), waist = hips.y + .078, rim: T.Vector3[] = []
  holder.traverse(part => {
    if (!(part instanceof T.SkinnedMesh) || !part.name.endsWith('Bottom')) return
    part.skeleton.update()
    for (let i = 0; i < part.geometry.attributes.position.count; i++) {
      part.getVertexPosition(i, p)
      if (Math.abs(p.y - waist) < .022 && Math.abs(p.x) < .2) rim.push(p.clone())
    }
  })
  const centre = rim.reduce((sum, q) => sum.add(q), new T.Vector3()).divideScalar(Math.max(1, rim.length))
  const sides = 64, reach = new Array<number>(sides).fill(0)
  for (const q of rim) {
    const a = (Math.round(Math.atan2(q.z - centre.z, q.x - centre.x) / (Math.PI * 2) * sides) + sides) % sides
    reach[a] = Math.max(reach[a], Math.hypot(q.x - centre.x, q.z - centre.z))
  }
  for (let i = 0; i < sides; i++) for (let d = 1; !reach[i] && d < sides; d++) reach[i] = Math.max(reach[(i + d) % sides], reach[(i - d + sides) % sides])
  const smooth = reach.map((v, i) => Math.max(v, (reach[(i + sides - 2) % sides] + reach[(i + 2) % sides]) / 2) + .0035)
  const at = (i: number, y: number, out = 0) => {
    const a = i / sides * Math.PI * 2, far = smooth[((i % sides) + sides) % sides] + out
    return new T.Vector3(centre.x + Math.cos(a) * far, y, centre.z + Math.sin(a) * far)
  }
  const position: number[] = [], index: number[] = []
  for (let i = 0; i <= sides; i++) {
    for (const y of [waist - .017, waist + .017]) position.push(...at(i, y).toArray())
    if (i) { const k = i * 2; index.push(k - 2, k, k - 1, k - 1, k, k + 1) }
  }
  const band = new T.BufferGeometry()
  band.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  band.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(position.length / 3 * 2).map((_, i) => i % 2 ? (i >> 1) % 2 : (i >> 2) / 8), 2))
  band.setIndex(index)
  band.computeVertexNormals()
  const girdle = new T.Group()
  const leather = tone('#2a1a10', .45, 2).clone()
  leather.side = T.DoubleSide
  girdle.add(new T.Mesh(band, leather))
  const steel = tone('#a39c88', .3, 2), brass = tone('#a8873f', .35, 2)
  const buckle = new T.Mesh(new T.BoxGeometry(.05, .034, .008), steel)
  buckle.position.copy(at(Math.round(sides * .75), waist, .004))
  girdle.add(buckle)
  // Behind the right hip, where they show from the road.
  const hook = at(Math.round(sides * .14), waist - .014, .006)
  const ring = new T.Mesh(new T.TorusGeometry(.016, .0022, 6, 20), steel)
  ring.position.set(hook.x, hook.y - .022, hook.z + .004)
  girdle.add(ring)
  for (let i = 0; i < 4; i++) {
    const key = new T.Group(), material = i % 2 ? brass : steel
    const bow = new T.Mesh(new T.CylinderGeometry(.0095, .0095, .003, 12).rotateX(Math.PI / 2), material)
    const blade = new T.Mesh(new T.BoxGeometry(.0065, .034 + i % 3 * .006, .0022), material)
    blade.position.y = -.024
    key.add(bow, blade)
    key.position.set(ring.position.x + (i - 1.5) * .007, ring.position.y - .02, ring.position.z + i * .0025)
    key.rotation.z = (i - 1.5) * .17
    girdle.add(key)
  }
  holder.add(girdle)
  holder.updateMatrixWorld(true)
  bones.hips.attach(girdle)
}

// A paper twist of medicine herbs: a squared bundle of brown paper with a red slip, tied crosswise with string that
// ends in a loop round the fingers.
function herbs() {
  const g = new T.Group()
  const paper = new T.MeshStandardMaterial({ roughness: .9, map: canvasMap(256, 256, c => {
    c.fillStyle = '#c3a574'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 2400; i++) { c.fillStyle = i % 2 ? 'rgba(236,216,170,.3)' : 'rgba(110,82,44,.25)'; c.fillRect((i * 97) % 256, (i * 57 + (i >> 3)) % 256, 1 + i % 4, 1) }
    c.strokeStyle = 'rgba(90,66,36,.35)'; c.lineWidth = 2
    c.beginPath(); c.moveTo(0, 30); c.lineTo(128, 80); c.lineTo(256, 30); c.stroke()
    c.fillStyle = '#b4382c'; c.fillRect(92, 70, 72, 132)
    c.fillStyle = '#f0ddb0'; c.font = '700 34px serif'; c.textAlign = 'center'
    for (const [i, ch] of ['\u{767e}', '\u{8349}', '\u{5802}'].entries()) c.fillText(ch, 128, 106 + i * 40)
  }) })
  const bundle = new T.BoxGeometry(.11, .095, .062, 6, 6, 4), at = bundle.attributes.position, p = new T.Vector3()
  for (let i = 0; i < at.count; i++) {
    p.fromBufferAttribute(at, i)
    // Soft paper round a loose filling: corners drawn in, faces pinched where the string crosses.
    const corner = 1 - .14 * (Math.abs(p.x / .055) * Math.abs(p.y / .0475)) ** 2
    const tied = 1 - .13 * Math.max(Math.exp(-((p.x / .007) ** 2)), Math.exp(-((p.y / .007) ** 2)))
    at.setXYZ(i, p.x * corner, p.y * corner, p.z * corner * tied * (1 + .05 * Math.sin(p.x * 190 + p.y * 140)))
  }
  bundle.computeVertexNormals()
  const parcel = new T.Mesh(bundle, paper)
  parcel.position.y = -.105
  g.add(parcel)
  const string = tone('#e3d9bd', .9, 1)
  const cord = (points: number[][]) => g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(q => new T.Vector3(...q as [number, number, number])), false, 'catmullrom', .1), 40, .0016, 5), string))
  cord([[0, -.058, .028], [0, -.105, .03], [0, -.152, .027], [0, -.154, 0], [0, -.152, -.027], [0, -.105, -.03], [0, -.058, -.028], [0, -.056, 0], [0, -.058, .028]])
  cord([[-.053, -.105, .028], [0, -.105, .031], [.053, -.105, .028], [.056, -.105, 0], [.053, -.105, -.028], [0, -.105, -.031], [-.053, -.105, -.028], [-.056, -.105, 0], [-.053, -.105, .028]])
  cord([[0, -.056, 0], [-.012, -.02, 0], [0, .004, 0], [.012, -.02, 0], [0, -.056, 0]])
  return g
}
