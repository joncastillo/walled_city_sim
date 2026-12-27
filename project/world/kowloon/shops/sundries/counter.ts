import { canvasMap } from '../../../../materials/canvas-map'
import * as T from 'three'
import { box, paint, rod } from '../../../../../engine/objects'
export { telephone } from '../../../../components/props/telephone'

// A penny gumball machine: cast foot, red enamel body with a chrome coin plate, glass globe and lid.
export function dispenser(g: T.Group, x: number, y: number, z: number) {
  const envMap = shopGlints()
  const red = new T.MeshStandardMaterial({ color: '#a32a18', roughness: .2, metalness: .35, envMap })
  const chrome = new T.MeshStandardMaterial({ color: '#c0bba9', roughness: .16, metalness: .95, envMap })
  const dark = '#241d15'
  const turned = (profile: [number, number][], material: T.Material | string, base = 0) => {
    const m = new T.Mesh(new T.LatheGeometry(profile.map(([a, b]) => new T.Vector2(a, b)), 36), typeof material === 'string' ? paint(material) : material)
    m.position.set(x, y + base, z)
    g.add(m)
    return m
  }
  turned([[0, 0], [.136, 0], [.14, .008], [.132, .022], [.115, .03], [0, .03]], '#432f27')
  turned([[0, .03], [.116, .03], [.12, .04], [.108, .06], [.102, .13], [.108, .205], [.122, .222], [.124, .236], [.11, .244], [0, .244]], red)
  for (const [at, radius] of [[.046, .114], [.232, .123]]) {
    const band = new T.Mesh(new T.TorusGeometry(radius, .0055, 8, 40).rotateX(Math.PI / 2), chrome)
    band.position.set(x, y + at, z)
    g.add(band)
  }
  // Coin plate with slot, turning key and delivery flap.
  box(g, [x, y + .145, z - .108], [.092, .13, .016], chrome)
  box(g, [x, y + .187, z - .117], [.008, .03, .004], dark)
  rod(g, [x, y + .145, z - .114], [x, y + .145, z - .134], .024, chrome, 24)
  box(g, [x, y + .145, z - .141], [.062, .013, .014], chrome)
  box(g, [x, y + .072, z - .112], [.07, .048, .012], dark)
  const flap = box(g, [x, y + .07, z - .124], [.062, .04, .006], chrome)
  flap.rotation.x = -.35
  for (const dx of [-.035, .035]) for (const dy of [.1, .192]) rod(g, [x + dx, y + dy, z - .114], [x + dx, y + dy, z - .119], .0045, dark, 8)
  const glass = new T.MeshStandardMaterial({ color: '#b9d8cc', transparent: true, opacity: .2, roughness: .03, metalness: .6,
    depthWrite: false, envMap, envMapIntensity: 3 })
  const globe = new T.Mesh(new T.SphereGeometry(.152, 36, 26), glass)
  globe.position.set(x, y + .371, z)
  g.add(globe)
  const sweet = new T.SphereGeometry(.0255, 16, 12)
  const colours = ['#be3629', '#e19533', '#e5d7ae', '#539474'].map(color => new T.MeshStandardMaterial({ color, roughness: .12, envMap, envMapIntensity: 1.4 }))
  for (let row = 0; row < 5; row++) {
    const count = [10, 13, 15, 14, 8][row]
    for (let j = 0; j < count; j++) {
      const a = (j + row * .5) * Math.PI * 2 / count
      const r = [.078, .111, .123, .112, .065][row] + .004 * Math.sin(j * 7 + row)
      const ball = new T.Mesh(sweet, colours[(j * 3 + row * 2 + (j >> 2)) % 4])
      ball.position.set(x + r * Math.cos(a), y + .277 + .046 * row + .006 * Math.sin(j * 5), z + r * Math.sin(a))
      g.add(ball)
    }
  }
  // A lettered card on the front of the drum: one coin, turn the knob.
  const card = new T.Mesh(new T.CylinderGeometry(.1085, .106, .062, 24, 1, true, Math.PI * 1.25 - .5, 1), new T.MeshStandardMaterial({
    roughness: .6, map: canvasMap(256, 96, c => {
      c.fillStyle = '#d8c99c'; c.fillRect(0, 0, 256, 96)
      c.strokeStyle = c.fillStyle = '#7c2418'; c.lineWidth = 6; c.strokeRect(7, 7, 242, 82)
      c.textAlign = 'center'; c.font = 'bold 46px "KaiTi","Noto Serif CJK TC",serif'
      c.fillText('\u6bcf\u7c92\u4e00\u6beb', 128, 64)
    }) }))
  card.position.set(x, y + .14, z)
  g.add(card)
  turned([[0, .502], [.072, .502], [.098, .508], [.096, .52], [.07, .536], [.03, .546], [0, .548]], red)
  turned([[0, .546], [.012, .546], [.01, .556], [.018, .566], [.012, .576], [0, .578]], chrome)
}

// What bright things in the shop reflect: the doorway to the lane, one tube overhead and a warm lamp.
let glints: T.Texture | undefined
function shopGlints() {
  if (glints) return glints
  glints = canvasMap(256, 128, c => {
    c.fillStyle = '#171310'; c.fillRect(0, 0, 256, 128)
    c.fillStyle = '#8f9c9a'; c.fillRect(176, 34, 34, 66)
    c.fillStyle = '#f4f6ee'; c.fillRect(20, 16, 110, 7)
    const lamp = c.createRadialGradient(92, 48, 2, 92, 48, 30)
    lamp.addColorStop(0, '#ffe2ae'); lamp.addColorStop(1, '#ffe2ae00')
    c.fillStyle = lamp; c.fillRect(60, 18, 64, 62)
  })
  glints.mapping = T.EquirectangularReflectionMapping
  return glints
}
