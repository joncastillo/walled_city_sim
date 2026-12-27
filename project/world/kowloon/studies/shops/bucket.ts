import * as T from 'three'
import { random, canvasMap } from './kit'

// A scuffed plastic pail with a rolled rim and a wire handle. Base at the origin.
export function bucket(radius: number, height: number, color: string) {
  const g = new T.Group()
  const map = canvasMap(256, 128, c => {
    const r = random(91)
    c.fillStyle = color
    c.fillRect(0, 0, 256, 128)
    for (let i = 0; i < 500; i++) {
      c.fillStyle = r() < .6 ? '#3a1c0a26' : '#ffd8b81c'
      c.fillRect(r() * 256, r() * 128, 1 + r() * 9, 1 + r() * 3)
    }
    c.fillStyle = '#2a14082c'
    c.fillRect(0, 96, 256, 32)
  })
  const skin = new T.MeshStandardMaterial({ map, roughness: .38, side: T.DoubleSide })
  const body = new T.Mesh(new T.CylinderGeometry(radius, radius * .8, height, 28, 1, true), skin)
  body.position.y = height / 2
  g.add(body)
  for (const [y, rad, thick] of [[height, radius, .014], [height * .9, radius * .985, .007]]) {
    const rim = new T.Mesh(new T.TorusGeometry(rad, thick, 8, 32), skin)
    rim.rotation.x = Math.PI / 2
    rim.position.y = y
    g.add(rim)
  }
  const base = new T.Mesh(new T.CircleGeometry(radius * .8, 24), skin)
  base.rotation.x = -Math.PI / 2
  base.position.y = .006
  g.add(base)
  const handle = new T.Mesh(new T.TorusGeometry(radius * 1.02, .006, 5, 24, Math.PI), new T.MeshStandardMaterial({ color: '#c8c8c0', metalness: .7, roughness: .35 }))
  handle.position.y = height * .93
  handle.rotation.x = Math.PI * .72
  g.add(handle)
  return g
}
