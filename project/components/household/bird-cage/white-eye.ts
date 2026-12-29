import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Millimetres from the perch. Each cross section runs from the underside to the back.
// The flight feathers narrow into the tail, with a shallow notch at the tip.
const profile = [
  // forward, bottom, top, half width
  [-62, 4, 5, 8], [-58, 4, 6, 9], [-43, 8, 11, 10], [-34, 11, 16, 11],
  [-29, 12, 21, 12], [-24, 13, 27, 14], [-17, 12, 33, 16], [-10, 11, 38, 18],
  [-3, 11, 42, 19], [4, 12, 45, 19], [10, 14, 48, 18], [14, 16, 54, 17],
  [18, 19, 59, 16], [22, 23, 62, 15], [26, 28, 63, 14], [30, 35, 62, 13],
  [34, 40, 60, 11], [37, 43, 57, 8], [39, 46, 54, 5], [40, 48, 52, 3],
  [44, 48, 51, 2], [49, 47, 49, 1], [53, 46, 46.4, .2],
]

function plumage() {
  // Side projection, four pixels per mm. Fine pale edges follow the lay of the feathers.
  return canvasMap(512, 256, c => {
    const r = random(318)
    c.scale(4, -4)
    c.translate(66, -64)
    const breast = c.createLinearGradient(8, 15, -1, 38)
    for (const [stop, colour] of [[0, '#e1dcc4'], [.37, '#b8b69a'], [.72, '#98a044'], [1, '#798329']] as const)
      breast.addColorStop(stop, colour)
    c.fillStyle = breast
    c.fillRect(-66, 0, 128, 64)
    const bib = c.createRadialGradient(33, 34, 4, 33, 34, 17)
    bib.addColorStop(0, '#f3cf37')
    bib.addColorStop(1, '#e1c53800')
    c.fillStyle = bib
    c.fillRect(14, 14, 40, 40)
    for (let i = 0; i < 5300; i++) {
      const x = r() * 105 - 65, y = r() * 64
      c.strokeStyle = r() < .5 ? '#302d1536' : '#fff3b537'
      c.lineWidth = .12 + r() * .28
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x - .4 - r() * 1.6, y - .2 - r() * 1.3)
      c.stroke()
    }
    c.fillStyle = '#383c22'
    c.beginPath()
    c.ellipse(35, 51, 6, 1.6, -.14, 0, Math.PI * 2)
    c.fill()
    for (const [radius, colour] of [[4.2, '#f9f5dc'], [2.9, '#46351e'], [2.2, '#15130f']] as const) {
      c.fillStyle = colour
      c.beginPath()
      c.arc(30, 52, radius, 0, Math.PI * 2)
      c.fill()
    }
    c.fillStyle = '#fffae4'
    c.beginPath()
    c.arc(31, 53, .58, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = '#282721'
    c.fillRect(39, 43, 22, 12)
    // Neutral patch for the legs.
    c.fillStyle = '#726451'
    c.fillRect(56, 0, 6, 6)
  })
}

function body(low: boolean) {
  const sides = low ? 24 : 48
  const positions: number[] = [], colours: number[] = [], uv: number[] = [], faces: number[] = []
  const smooth = T.MathUtils.smoothstep
  for (const [x, bottom, top, width] of profile) {
    const start = positions.length / 3
    for (let i = 0; i < sides; i++) {
      const a = i * 2 * Math.PI / sides, h = Math.cos(a), side = Math.sin(a)
      const y = bottom + (top - bottom) * (1 + h) / 2
      const tail = 1 - smooth(x, -34, -23)
      const inset = Math.abs(h - .12)
      const wing = (1 - smooth(x + inset * inset * 32, 5, 11)) * (1 - smooth(inset, .44, .56))
      const ridge = Math.cos((low ? 12 : 20) * a)
      const eye = 1 - smooth(Math.hypot(x - 30, y - 52), 0, 4)
      const z = side * (width + wing * (2.3 + ridge * .56) + eye * 1.3)
      const tip = x === -62 ? 3 * (1 - Math.abs(side)) + .5 * ridge : 0
      positions.push(x + tip, y + tail * Math.cos(12 * a) * .18, z)
      uv.push((x + 66) / 128, y / 64)
      const shade = 1 - Math.max(tail, wing) * (.71 - ridge * .22)
      colours.push(shade * (1 - wing * .25), shade, shade * .92)
      const j = start + i, k = start + (i + 1) % sides
      if (start) faces.push(j - sides, k - sides, j, j, k - sides, k)
    }
  }
  const end = positions.length / 3 - sides
  // Join the upper and lower faces across the notched end, one strip at a time.
  for (let i = -sides / 4; i < sides / 4; i++) {
    const a = (i + sides) % sides, b = (a + 1) % sides, c = sides / 2 - i
    if (a !== c) faces.push(a, c, b)
    if (b !== c - 1) faces.push(b, c, c - 1)
  }
  for (let i = 1; i < sides - 1; i++) faces.push(end, end + i, end + i + 1)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}

function perched(low: boolean) {
  const parts = [body(low)]
  function limb(points: XYZ[], radius: number) {
    const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
    const g = new T.TubeGeometry(path, points.length === 3 ? 5 : low ? 16 : 24, radius, 6)
    const count = g.attributes.position.count
    for (let i = 0; i < count; i++) g.attributes.uv.setXY(i, .975, .05)
    g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(count * 3).fill(1), 3))
    parts.push(g)
  }
  for (const z of [-7, 7]) {
    limb([[-4, 12, z], [-3, 10, z], [0, 6.35, z]], 1.1)
    // The inner edge of the grip clears the 4.8 mm radius cane.
    const toes: XYZ[] = []
    for (let i = -8; i <= 8; i++) {
      const angle = i * .3
      toes.push([5.66 * Math.sin(angle), 5.66 * Math.cos(angle), z])
    }
    limb(toes, .74)
  }
  const g = mergeGeometries(parts).scale(.001, .001, .001)
  // Turn the head gradually through the neck while both feet stay planted.
  const look = g.attributes.position.clone()
  for (let i = 0; i < look.count; i++) {
    const angle = .52 * T.MathUtils.smoothstep(look.getY(i), .034, .048)
    const x = look.getX(i) - .02, z = look.getZ(i)
    look.setX(i, .02 + x * Math.cos(angle) - z * Math.sin(angle))
    look.setZ(i, z * Math.cos(angle) + x * Math.sin(angle))
  }
  const turned = new T.BufferGeometry().setIndex(g.index).setAttribute('position', look)
  turned.computeVertexNormals()
  g.morphAttributes.position = [look]
  g.morphAttributes.normal = [turned.attributes.normal]
  return new T.Mesh(g, new T.MeshStandardMaterial({ map: plumage(), vertexColors: true, roughness: .81 }))
}

let model: T.Mesh | undefined
export function whiteEye(low: boolean, shift: number, turn: number) {
  const bird = (model ??= perched(low)).clone()
  bird.position.x = shift
  bird.rotation.y = turn - Math.PI / 2
  bird.userData.live = true
  bird.onBeforeRender = () => {
    const t = performance.now() * .001 + shift * 170 + turn
    bird.morphTargetInfluences![0] = T.MathUtils.smoothstep(Math.sin(t * 1.7) + .45 * Math.sin(t * 3.1), .3, .74)
  }
  return bird
}
