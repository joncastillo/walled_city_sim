import * as T from 'three'
import { box, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

export type ClockStyle = 'sunburst' | 'round' | 'pendulum'
const radii = { sunburst: .105, round: .135, pendulum: .115 }

function dial(style: ClockStyle) {
  const map = canvasMap(512, 512, c => {
    const paper = c.createRadialGradient(256, 230, 40, 256, 256, 256)
    paper.addColorStop(0, style === 'round' ? '#f1ead6' : '#eadbb4')
    paper.addColorStop(1, style === 'round' ? '#d5c8a5' : '#c4a96f')
    c.fillStyle = paper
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
    c.font = 'bold 52px Georgia, serif'
    for (let h = 1; h <= 12; h++) {
      const a = h * Math.PI / 6
      c.fillText(String(h), Math.sin(a) * 182, -Math.cos(a) * 182 + 3)
    }
    c.font = 'bold 21px Arial, sans-serif'
    c.fillText('QUARTZ', 0, 82)
  })
  return new T.MeshStandardMaterial({ map, roughness: .7 })
}

// Origin on the wall, front faces +Z. Hands show the visitor's local time.
// Add it to the scene, not to a batched group, because the hands move.
export function wallClock(style: ClockStyle = 'round', color = '#a8322a') {
  const g = new T.Group(), r = radii[style]
  const shell = new T.MeshPhysicalMaterial({ color, roughness: .36, clearcoat: .4 })
  const gold = new T.MeshStandardMaterial({ color: '#b98f3e', metalness: .75, roughness: .38 })
  const wood = new T.MeshStandardMaterial({ color: '#5b3018', roughness: .5 })
  const rim = style === 'round' ? shell : gold
  if (style === 'sunburst') for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12, far = i % 2 ? .2 : .265
    const ray = box(g, [Math.sin(a) * (r + far) / 2, Math.cos(a) * (r + far) / 2, .014], [i % 2 ? .009 : .017, far - r + .02, .009], i % 2 ? gold : wood)
    ray.rotation.z = -a
  }
  if (style === 'pendulum') {
    box(g, [0, -.12, .03], [.3, .56, .06], wood)
    box(g, [0, .172, .037], [.34, .028, .078], wood)
    box(g, [0, -.412, .037], [.34, .028, .078], wood)
    box(g, [0, -.265, .0605], [.2, .24, .003], '#1d120c')
  }
  const front = style === 'pendulum' ? .062 : .03
  if (style !== 'pendulum') rod(g, [0, 0, 0], [0, 0, front], r + .006, rim, 48)
  const face = new T.Mesh(new T.CircleGeometry(r, 48), dial(style))
  face.position.z = front + .001
  const ring = new T.Mesh(new T.TorusGeometry(r + .004, .011, 10, 56), rim)
  ring.position.z = front + .004
  g.add(face, ring)
  const hand = (length: number, width: number, z: number, tone: string) => {
    const mesh = new T.Mesh(new T.PlaneGeometry(width, length * 1.18), new T.MeshStandardMaterial({ color: tone, roughness: .5 }))
    mesh.geometry.translate(0, length * .41, 0)
    mesh.position.z = front + z
    g.add(mesh)
    return mesh
  }
  const hours = hand(r * .5, .0105, .004, '#17120e'), minutes = hand(r * .76, .007, .006, '#17120e')
  const seconds = hand(r * .82, .0025, .008, '#b3261c')
  rod(g, [0, 0, front], [0, 0, front + .01], .006, gold, 12)
  const bob = new T.Group()
  if (style === 'pendulum') {
    bob.position.set(0, -.15, .066)
    rod(bob, [0, 0, 0], [0, -.17, 0], .0025, gold, 6)
    rod(bob, [0, -.18, -.002], [0, -.18, .003], .032, gold, 24)
    g.add(bob)
  }
  // Runs only while the clock is in view.
  face.onBeforeRender = () => {
    const now = new Date()
    const s = now.getSeconds(), m = now.getMinutes() + s / 60, h = now.getHours() % 12 + m / 60
    seconds.rotation.z = -s * Math.PI / 30
    minutes.rotation.z = -m * Math.PI / 30
    hours.rotation.z = -h * Math.PI / 6
    bob.rotation.z = .13 * Math.sin(now.getTime() / 1000 * Math.PI * 2)
  }
  return g
}
