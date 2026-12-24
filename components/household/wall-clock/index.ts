import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

export type ClockStyle = 'round' | 'square'

let paper: T.Material | undefined
function dial() {
  if (paper) return paper
  const map = canvasMap(512, 512, c => {
    const faded = c.createRadialGradient(256, 230, 40, 256, 256, 256)
    faded.addColorStop(0, '#e9e4d6')
    faded.addColorStop(1, '#cdc2a2')
    c.fillStyle = faded
    c.fillRect(0, 0, 512, 512)
    c.translate(256, 256)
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
    c.font = 'bold 21px Arial, sans-serif'
    c.fillText('QUARTZ', 0, 82)
  })
  return paper = new T.MeshStandardMaterial({ map, roughness: .7 })
}

// Cheap battery clocks in thin moulded plastic. Origin on the wall, front faces +Z.
// Hands show the visitor's local time, so add it to the scene and not to a batched group.
export function wallClock(style: ClockStyle = 'round', color = '#a8322a') {
  const g = new T.Group(), r = .118, front = .022
  const shell = new T.MeshStandardMaterial({ color, roughness: .62 })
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
  const hand = (length: number, width: number, z: number, tone: string) => {
    const mesh = new T.Mesh(new T.PlaneGeometry(width, length * 1.18), new T.MeshStandardMaterial({ color: tone, roughness: .5 }))
    mesh.geometry.translate(0, length * .41, 0)
    mesh.position.z = front + z
    g.add(mesh)
    return mesh
  }
  const hours = hand(r * .5, .0105, .004, '#17120e'), minutes = hand(r * .76, .007, .006, '#17120e')
  const seconds = hand(r * .82, .0025, .008, '#b3261c')
  rod(g, [0, 0, front], [0, 0, front + .01], .006, '#26211c', 12)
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
