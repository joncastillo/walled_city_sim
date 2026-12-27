// A bed made up on the floor: a thin stuffed mattress in striped ticking, piped round its edges, and on it a summer
// mat of split bamboo, stitched with cotton cord and bound in cloth tape. Its length runs along X, the head at -X,
// its middle at the origin and the floor at y 0. All of it is inferred: no photograph shows these mats.
import * as T from 'three'
import { canvasMap } from '../../materials/canvas-map'
import { asCloth } from '../../materials/grain'
import { lightGraphics } from '../../../engine/quality'
import { random, type XYZ } from '../../../engine/objects'
import { pad } from '../household/hung-bed/pad'
import { print } from '../household/hung-bed/cloth'

const long = 1.6, wide = .67, slats = 128, pitch = long / slats
const cords = [-.23, -.078, .078, .23]

// The height of the mat's slat crowns: hollowed a little where the sleeper lies, one foot corner curled up.
function crown(x: number, z: number) {
  const hollow = .004 * Math.exp(-(((x + .12) / .42) ** 2) - (z / .2) ** 2)
  const curl = .016 * Math.max(0, (x / long + z / wide - .7) / .3) ** 2
  return .0845 - hollow + curl + .0004 * Math.sin(x * 17 + z * 9)
}

function mesh(to: T.Object3D, shape: T.BufferGeometry, material: T.Material, at: XYZ = [0, 0, 0]) {
  const made = new T.Mesh(shape, material)
  made.position.set(...at)
  to.add(made)
  return made
}
function surface(position: number[], uv: number[], index: number[]) {
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shape.setIndex(index)
  shape.computeVertexNormals()
  return shape
}
const tube = (points: T.Vector3[], radius: number, sides = 4, closed = false) =>
  new T.TubeGeometry(new T.CatmullRomCurve3(points, closed), points.length * 2, radius, sides, closed)

let finishes: ReturnType<typeof make> | undefined
function make() {
  // One column of the picture to each slat, so the colour changes where the groove is.
  const map = canvasMap(1024, 512, c => {
    const r = random(877)
    for (let i = 0; i < slats; i++) {
      const x = i * 8, t = r(), green = r() < .08
      c.fillStyle = green ? `rgb(${138 + t * 22},${128 + t * 20},${80 + t * 16})` : `rgb(${150 + t * 44},${122 + t * 36},${76 + t * 26})`
      c.fillRect(x, 0, 8, 512)
      c.fillStyle = 'rgba(66,40,14,.6)'
      c.fillRect(x, 0, 1, 512)
      c.fillRect(x + 7, 0, 1, 512)
      // Fibres along the slat, and here and there a joint of the cane.
      for (let k = 0; k < 7; k++) {
        c.fillStyle = r() < .5 ? 'rgba(92,60,24,.35)' : 'rgba(255,232,176,.3)'
        c.fillRect(x + 1 + r() * 5, r() * 512, 1, 20 + r() * 120)
      }
      if (r() < .55) {
        const y = r() * 500
        c.fillStyle = 'rgba(96,58,20,.55)'
        c.fillRect(x, y, 8, 2 + r() * 2)
      }
    }
    // Skin and sweat have turned the middle a glossy red brown; the edges are grey with dust.
    for (const [x, y, rx, ry, ink] of [[430, 256, 300, 150, '128,58,14,.34'], [200, 250, 120, 120, '96,42,10,.3'],
      [770, 330, 130, 90, '120,56,16,.2']] as const) {
      c.save()
      c.translate(x, y)
      c.scale(rx, ry)
      const soft = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      soft.addColorStop(0, `rgba(${ink})`)
      soft.addColorStop(1, 'rgba(110,50,12,0)')
      c.fillStyle = soft
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
    for (let i = 0; i < 2600; i++) {
      const x = r() * 1024, y = r() < .7 ? (r() < .5 ? r() * r() * 90 : 512 - r() * r() * 90) : r() * 512
      c.fillStyle = `rgba(48,34,18,${r() * .42})`
      c.fillRect(x, y, 1 + r() * 3, 1 + r() * 4)
    }
    // Small dark specks of damp.
    for (let i = 0; i < 70; i++) {
      c.fillStyle = 'rgba(52,40,20,.45)'
      c.beginPath()
      c.arc(820 + (r() - .5) * 180, 100 + (r() - .5) * 120, .8 + r() * 2.2, 0, 7)
      c.fill()
    }
  })
  // The tape: two rows of running stitch, faded along its crest, with a thread come loose here and there.
  const braid = canvasMap(512, 32, c => {
    const r = random(419)
    c.fillStyle = '#56616b'
    c.fillRect(0, 0, 512, 32)
    c.fillStyle = 'rgba(190,188,170,.22)'
    c.fillRect(0, 9, 512, 9)
    for (let x = 0; x < 512; x += 2) { c.fillStyle = r() < .5 ? 'rgba(20,24,30,.25)' : 'rgba(215,215,205,.14)'; c.fillRect(x, 0, 1, 32) }
    c.fillStyle = '#b4ad95'
    for (const y of [3, 22]) for (let x = 0; x < 512; x += 9) if (r() < .93) c.fillRect(x, y + r(), 5, 1.5)
    for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(36,28,18,${r() * .3})`; c.fillRect(r() * 512, r() * 32, 2 + r() * 12, 1 + r() * 5) }
  })
  const fresh = <M extends T.Material>(m: M) => {
    // It carries its own wear, so a home's wear pass leaves it alone.
    m.userData.fresh = true
    return m
  }
  return {
    bamboo: fresh(new T.MeshStandardMaterial({ map, bumpMap: lightGraphics ? null : map, bumpScale: .5, roughness: .46, side: T.DoubleSide })),
    tape: fresh(asCloth(new T.MeshStandardMaterial({ map: braid, roughness: .92, side: T.DoubleSide }))),
    cord: fresh(new T.MeshStandardMaterial({ color: '#c3b593', roughness: .9 })),
    piping: fresh(asCloth(new T.MeshStandardMaterial({ color: '#465872', roughness: .9 }))),
    sole: fresh(new T.MeshStandardMaterial({ color: '#56704f', roughness: .65 })),
    strap: fresh(new T.MeshStandardMaterial({ color: '#2f4a36', roughness: .5 })),
  }
}
const skin = () => finishes ??= make()

// Every slat rounded across, its ends sawn a little unevenly.
function canes() {
  const r = random(61), position: number[] = [], uv: number[] = [], index: number[] = []
  const across = lightGraphics ? [[0, -.0018], [.5, 0], [1, -.0018]] : [[0, -.0018], [.14, -.0005], [.5, 0], [.86, -.0005], [1, -.0018]]
  const rows = lightGraphics ? 8 : 16
  for (let i = 0; i < slats; i++) {
    const from = -wide / 2 + (r() - .5) * .006, to = wide / 2 + (r() - .5) * .006, start = position.length / 3
    for (let k = 0; k <= rows; k++) {
      const z = from + (to - from) * k / rows
      for (const [f, dip] of across) {
        const x = -long / 2 + (i + f) * pitch
        position.push(x, crown(x, z) + dip, z)
        uv.push((i + f) / slats, z / wide + .5)
      }
    }
    for (let k = 0; k < rows; k++) for (let j = 0; j < across.length - 1; j++) {
      const a = start + k * across.length + j, b = a + across.length
      index.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  return surface(position, uv, index)
}

// Cloth tape along one edge of the mat, turned down over it. 'at' gives the floor point t of the way along,
// s of the way in from the edge.
function binding(at: (t: number, s: number) => [number, number], steps: number) {
  const position: number[] = [], uv: number[] = [], index: number[] = []
  // In from the edge, and above the mat: the inner hem, the crest, the edge and the lip under it.
  const section = [[.028, .0009], [.014, .0022], [0, .0016], [-.002, -.0045]]
  for (let k = 0; k <= steps; k++) for (const [j, [inward, up]] of section.entries()) {
    const [x, z] = at(k / steps, inward)
    position.push(x, crown(x, z) + up + .0005 * Math.sin(k * 2.3 + j), z)
    uv.push(k / steps * steps / 40, j / 3)
  }
  for (let k = 0; k < steps; k++) for (let j = 0; j < 3; j++) {
    const a = k * 4 + j, b = a + 4
    index.push(a, b, a + 1, b, b + 1, a + 1)
  }
  return surface(position, uv, index)
}

export function sleepingMat() {
  const g = new T.Group(), m = skin(), r = random(233)
  pad(g, [0, .041, 0], [1.68, .07, .72], print('ticking'), .028, .0012, 4)
  // Piping round the top and bottom seams, its corners rounded with the mattress.
  for (const y of [.02, .062]) {
    const points: T.Vector3[] = []
    for (const [cx, cz, from] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let k = 0; k <= 3; k++) {
      const a = (from + k / 3) * Math.PI / 2
      points.push(new T.Vector3(cx * .812 + Math.cos(a) * .0245, y + .0006 * Math.sin(k * 5 + from), cz * .332 + Math.sin(a) * .0245))
      // Points along the straight sides, or the curve bellies out between the corners.
      if (k === 3) for (let n = 1; n < 8; n++) points.push(from % 2
        ? new T.Vector3(cx * (.8365), y, cz * .332 * (1 - n / 4))
        : new T.Vector3(cx * .812 * (1 - n / 4), y, cz * .3565))
    }
    mesh(g, tube(points, .0034, 5, true), m.piping)
  }

  mesh(g, canes(), m.bamboo)
  // Cotton cord over each slat and down between them.
  for (const z of cords) {
    const points: T.Vector3[] = []
    for (let i = 0; i < slats * 2; i++) {
      const x = -long / 2 + (i + 1) * pitch / 2
      points.push(new T.Vector3(x - pitch / 4, crown(x, z) + (i % 2 ? -.0012 : .0004), z + .0012 * Math.sin(i * .37)))
    }
    mesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(points), slats * (lightGraphics ? 2 : 4), .001, 3), m.cord)
  }

  const x = long / 2 + .002, z = wide / 2 + .003
  mesh(g, binding((t, s) => [-x + 2 * x * t, -z + s], 60), m.tape)
  // On the open side the tape has worn through and parted, and the slat ends show.
  mesh(g, binding((t, s) => [-x + (x + .27) * t, z - s], 40), m.tape)
  mesh(g, binding((t, s) => [.4 + (x - .4) * t, z - s], 14), m.tape)
  for (const s of [-1, 1]) mesh(g, binding((t, inward) => [s * (x - inward), -z + 2 * z * t], 24), m.tape)
  // Loose threads at the torn ends of the tape.
  for (const [from, turn] of [[.27, .4], [.4, 2.7]]) for (let i = 0; i < 6; i++) {
    const a = turn + (r() - .5) * 1.6, far = .018 + r() * .03, edge = z - r() * .02, y = crown(from, edge)
    const end = new T.Vector3(from + Math.cos(a) * far, 0, edge + Math.sin(a) * far)
    end.y = Math.abs(end.x) < .83 && Math.abs(end.z) < .35 ? crown(end.x, end.z) + .001 : y - .012
    mesh(g, tube([new T.Vector3(from, y + .0016, edge), new T.Vector3((from + end.x) / 2, y + .004, (edge + end.z) / 2), end], .0006, 3), m.cord)
  }
  return g
}

/** A towel-covered pillow at the head and the quilt folded at the foot, on a sleeping mat at the parent's origin. */
export function matBedding(parent: T.Object3D) {
  const quilt = print('peony')
  pad(parent, [-.62, .13, .01], [.27, .095, .46], print('pillow'), .044, .007, 5)
  for (let k = 0; k < 3; k++) pad(parent, [.57 + k * .008, .105 + k * .033, -.008 * k], [.36 - k * .022, .035, .64 - k * .018], quilt, .017, .004, 11 + k)
  // The rounded fold that joins the layers on the side toward the head.
  const fold = new T.CylinderGeometry(.033, .033, .61, 14).rotateX(Math.PI / 2)
  mesh(parent, fold, quilt, [.41, .121, -.004])
}

/** A pair of rubber slippers on the floor, toes toward -Z, one kicked a little askew. */
export function matSlippers(parent: T.Object3D, x: number, z: number) {
  const m = skin()
  const sole = new T.Shape()
  sole.moveTo(0, -.115)
  sole.bezierCurveTo(.052, -.115, .056, -.03, .041, .012)
  sole.bezierCurveTo(.03, .05, .042, .11, 0, .112)
  sole.bezierCurveTo(-.042, .11, -.03, .05, -.041, .012)
  sole.bezierCurveTo(-.056, -.03, -.052, -.115, 0, -.115)
  const shape = new T.ExtrudeGeometry(sole, { depth: .012, bevelThickness: .003, bevelSize: .003, bevelSegments: 2, curveSegments: 10 })
    .rotateX(Math.PI / 2)
  for (const s of [-1, 1]) {
    const one = new T.Group()
    one.position.set(x + s * .065, 0, z + s * .012)
    one.rotation.y = s * .06 + (s > 0 ? .22 : 0)
    parent.add(one)
    mesh(one, shape.clone(), m.sole, [0, .021, 0])
    for (const side of [-1, 1]) mesh(one, tube([new T.Vector3(side * .042, .022, .005), new T.Vector3(side * .024, .048, -.026),
      new T.Vector3(0, .033, -.066), new T.Vector3(0, .022, -.07)], .0048, 6), m.strap)
  }
}
