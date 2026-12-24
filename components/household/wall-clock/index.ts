import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random, rod } from '../../../engine/objects'
import { casing } from '../crt/wear'
import { canvasMap } from '../../../materials/canvas-map'

export type ClockStyle = 'round' | 'square'

let paper: T.Material | undefined
let metal: T.Material | undefined
const plate = () => metal ??= new T.MeshStandardMaterial({ color: '#b9b3a0', roughness: .32, metalness: .8 })
function dial() {
  if (paper) return paper
  const map = canvasMap(512, 512, c => {
    const faded = c.createRadialGradient(256, 230, 40, 256, 256, 256)
    faded.addColorStop(0, '#e9e4d6')
    faded.addColorStop(1, '#cdc2a2')
    c.fillStyle = faded
    c.fillRect(0, 0, 512, 512)
    // Years of smoke: foxing freckles, and dust slumped along the bottom inside the crystal.
    const r = random(29)
    for (let i = 0; i < 260; i++) {
      c.fillStyle = `rgba(128,92,44,${.05 + r() * .22})`
      c.beginPath(); c.arc(r() * 512, r() * 512, .6 + r() ** 4 * 7, 0, 7); c.fill()
    }
    const dust = c.createLinearGradient(0, 390, 0, 512)
    dust.addColorStop(0, '#6f614600')
    dust.addColorStop(1, '#6f614690')
    c.fillStyle = dust
    c.fillRect(0, 390, 512, 122)
    c.translate(256, 256)
    c.strokeStyle = '#2a211a'
    c.lineWidth = 2
    c.beginPath(); c.arc(0, 0, 238, 0, 7); c.stroke()
    c.fillStyle = '#2a211a'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (let i = 0; i < 60; i++) {
      c.save()
      c.rotate(i * Math.PI / 30)
      c.fillRect(i % 5 ? -1.5 : -4, -236, i % 5 ? 3 : 8, i % 5 ? 11 : 20)
      c.restore()
    }
    c.font = 'bold 54px Arial, sans-serif'
    for (let h = 1; h <= 12; h++) {
      const a = h * Math.PI / 6
      c.fillText(String(h), Math.sin(a) * 182, -Math.cos(a) * 182 + 3)
    }
    c.font = 'bold 30px "KaiTi","Noto Serif CJK TC",serif'
    c.fillStyle = '#8c1f16'
    c.fillText('\u5e78\u904b\u724c', 0, -88)
    c.fillStyle = '#2a211a'
    c.font = 'bold 21px Arial, sans-serif'
    c.fillText('QUARTZ', 0, 82)
    c.font = '13px Arial, sans-serif'
    c.fillText('MADE IN HONG KONG', 0, 146)
  })
  return paper = new T.MeshStandardMaterial({ color: '#e4ded0', map, roughness: .7 })
}

// Cheap battery clocks in thin moulded plastic. Origin on the wall, front faces +Z.
// Hands show the visitor's local time, so add it to the scene and not to a batched group.
export function wallClock(style: ClockStyle = 'round', color = '#a8322a') {
  const g = new T.Group(), r = .118, front = .022
  // The same worn, scratched moulding as the television cases.
  const shell = casing(color, 'used') as T.Material
  const face = new T.Mesh(new T.CircleGeometry(r, 40), dial())
  face.position.z = front + .001
  g.add(face)
  if (style === 'square') {
    const body = new T.Mesh(new RoundedBoxGeometry(.27, .27, front, 2, .01), shell)
    body.position.z = front / 2
    g.add(body)
  } else rod(g, [0, 0, 0], [0, 0, front], r + .012, shell, 40)
  const ring = new T.Mesh(new T.TorusGeometry(r + .004, .007, 8, 44), shell)
  ring.position.z = front + .003
  g.add(ring)
  // A thin plated ring steps down from the moulding to the dial.
  const bezel = new T.Mesh(new T.TorusGeometry(r - .0045, .0018, 6, 60), plate())
  bezel.position.z = front + .003
  g.add(bezel)
  // Pressed metal hands: broad at the boss, narrowing to the tip, with a short tail.
  const hand = (length: number, width: number, z: number, tone: string) => {
    const shape = new T.Shape()
    shape.moveTo(-width * .35, -length * .18)
    shape.lineTo(width * .35, -length * .18)
    shape.lineTo(width / 2, length * .08)
    shape.lineTo(width * .12, length)
    shape.lineTo(-width * .12, length)
    shape.lineTo(-width / 2, length * .08)
    const mesh = new T.Mesh(new T.ShapeGeometry(shape), new T.MeshStandardMaterial({ color: tone, roughness: .5 }))
    mesh.position.z = front + z
    g.add(mesh)
    return mesh
  }
  const hours = hand(r * .52, .013, .004, '#17120e'), minutes = hand(r * .77, .0095, .0055, '#17120e')
  const seconds = hand(r * .83, .0032, .007, '#a3241a')
  rod(g, [0, 0, front], [0, 0, front + .0095], .0062, plate(), 16)
  // A domed crystal catches the light, and the clock hangs by a loop from a nail.
  const crystal = new T.Mesh(new T.SphereGeometry(.36, 32, 6, 0, Math.PI * 2, 0, Math.asin(r / .36)),
    new T.MeshStandardMaterial({ color: '#cfd8d6', roughness: .06, metalness: .6, transparent: true, opacity: .13, depthWrite: false }))
  crystal.rotation.x = Math.PI / 2
  crystal.position.z = front + .012 - .36 * Math.cos(Math.asin(r / .36))
  g.add(crystal)
  const top = style === 'square' ? .135 : r + .012
  const loop = new T.Mesh(new T.TorusGeometry(.012, .0022, 5, 14), shell)
  loop.position.set(0, top + .008, .006)
  g.add(loop)
  rod(g, [0, top + .017, 0], [0, top + .017, .012], .0025, '#8b8c84', 6)
  rod(g, [0, top + .017, .011], [0, top + .017, .014], .0055, plate(), 10)
  // Runs only while the clock is in view.
  face.onBeforeRender = () => {
    const now = new Date()
    const s = now.getSeconds(), m = now.getMinutes() + s / 60, h = now.getHours() % 12 + m / 60
    seconds.rotation.z = -s * Math.PI / 30
    minutes.rotation.z = -m * Math.PI / 30
    hours.rotation.z = -h * Math.PI / 6
  }
  return g
}
