import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { contactShadow } from '../../vehicles/contact-shadow'

// The zebra crossing beacon of 1980s Hong Kong: an amber globe on a post painted in black and white bands.
// Origin on the pavement under the post. Sizes are judged against people in the road photographs.
let bands: T.MeshStandardMaterial | undefined, iron: T.MeshStandardMaterial | undefined, amber: T.MeshStandardMaterial | undefined

function paintedBands() {
  return bands ??= new T.MeshStandardMaterial({ roughness: .45, metalness: .2, map: canvasMap(128, 1024, c => {
    const r = random(88)
    for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#d9d6c8' : '#1d1c19'; c.fillRect(0, i * 128, 128, 128) }
    // Road dust, chips down to rust and the black of hands and tyres at the foot.
    for (let i = 0; i < 700; i++) {
      c.fillStyle = r() < .45 ? '#6b4a2a70' : r() < .6 ? '#00000040' : '#cfc7b060'
      c.fillRect(r() * 128, r() * r() * -500 + 1024 - r() * 520, 1 + r() * 5, 1 + r() * 9)
    }
    const foot = c.createLinearGradient(0, 760, 0, 1024)
    foot.addColorStop(0, '#2b221600'); foot.addColorStop(1, '#2b2216d0')
    c.fillStyle = foot; c.fillRect(0, 760, 128, 264)
  }) })
}

export function belishaBeacon() {
  const g = new T.Group()
  iron ??= new T.MeshStandardMaterial({ color: '#2a2925', roughness: .55, metalness: .55 })
  amber ??= new T.MeshStandardMaterial({ color: '#d99512', emissive: '#c77c08', emissiveIntensity: .38, roughness: .22, map: canvasMap(128, 64, c => {
    const r = random(7)
    c.fillStyle = '#ffd35a'; c.fillRect(0, 0, 128, 64)
    for (let i = 0; i < 180; i++) { c.fillStyle = r() < .6 ? '#8a5a1422' : '#fff3c030'; c.fillRect(r() * 128, r() * 64, 1 + r() * 4, 1 + r() * 3) }
    const soot = c.createLinearGradient(0, 0, 0, 24)
    soot.addColorStop(0, '#4a320aa0'); soot.addColorStop(1, '#4a320a00')
    c.fillStyle = soot; c.fillRect(0, 0, 128, 24)
  }) })
  const add = (geometry: T.BufferGeometry, m: T.Material, y: number) => { const mesh = new T.Mesh(geometry, m); mesh.position.y = y; g.add(mesh); return mesh }
  add(new T.CylinderGeometry(.043, .043, 2.3, 20), paintedBands(), 1.15)
  add(new T.CylinderGeometry(.07, .085, .045, 20), iron, .022)
  add(new T.CylinderGeometry(.052, .06, .09, 20), iron, .085)
  for (let i = 0; i < 4; i++) {
    const bolt = add(new T.CylinderGeometry(.008, .008, .018, 8), iron, .05)
    bolt.position.set(Math.cos(i * Math.PI / 2 + .6) * .068, .05, Math.sin(i * Math.PI / 2 + .6) * .068)
  }
  add(new T.CylinderGeometry(.075, .05, .08, 20), iron, 2.33)
  add(new T.SphereGeometry(.15, 32, 22), amber, 2.5)
  add(new T.CylinderGeometry(.03, .052, .025, 16), iron, 2.652)
  add(new T.TorusGeometry(.082, .009, 8, 28).rotateX(Math.PI / 2), iron, 2.372)
  g.add(contactShadow(.42, .42))
  return g
}
