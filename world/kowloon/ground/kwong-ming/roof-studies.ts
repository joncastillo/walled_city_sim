import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { mottled, vec } from './roof-kit'

// Roadside things studied from reference photographs. Each stands on y = 0 and faces +Z. Copies no pixels.
// The rooftop studies have modules of their own beside this one.

// P02: the road's swan-neck lamps, a tapered post curving over to a cobra head.
export function streetLamp(height = 8) {
  const all = new T.Group()
  const steel = mottled(2, '#8c9096', '#474a50', '#c4c8cc', { size: 128, roughness: .45, metalness: .7 })
  const paleHead = mottled(3, '#b4b8bc', '#6c7074', '#e4e8ec', { size: 64, roughness: .35, metalness: .6 })
  const post = new T.Mesh(new T.CylinderGeometry(.11, .17, height * .72, 14), steel)
  post.position.y = height * .36
  const neck = new T.CubicBezierCurve3(vec(0, height * .72, 0), vec(-.05, height * .97, 0), vec(-.75, height * 1.09, 0), vec(-1.85, height * .945, 0))
  all.add(post, new T.Mesh(new T.TubeGeometry(neck, 40, .13, 12), steel))
  // A soft halo about the lit lens, as the tube shows in the night view.
  const halo = canvasMap(128, 128, c => {
    const g = c.createRadialGradient(64, 64, 4, 64, 64, 64)
    g.addColorStop(0, '#ffffffff'); g.addColorStop(.25, '#f8faffe8'); g.addColorStop(.5, '#e8ecff50'); g.addColorStop(1, '#e8ecff00')
    c.fillStyle = g; c.fillRect(0, 0, 128, 128)
  })
  const glow = new T.Sprite(new T.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, blending: T.AdditiveBlending }))
  glow.position.set(-2.1, height * .93, .1)
  glow.scale.setScalar(2.1)
  all.add(glow)
  for (const turn of [0, 1.05, 2.1]) {
    const ray = new T.Sprite(new T.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, blending: T.AdditiveBlending, rotation: turn + .3 }))
    ray.position.copy(glow.position)
    ray.scale.set(2.6, .1, 1)
    all.add(ray)
  }
  const collar = new T.Mesh(new T.CylinderGeometry(.16, .18, .5, 12), steel)
  collar.position.y = .25
  const head = new T.Mesh(new T.SphereGeometry(.28, 20, 12).scale(1.8, .65, .95), paleHead)
  head.position.set(-2.06, height * .95, 0)
  head.rotation.z = .1
  const lens = new T.Mesh(new T.SphereGeometry(.17, 16, 8, 0, 7, 1.6, 1.6).scale(1.6, 1, .95), new T.MeshStandardMaterial({ color: '#ffffff', emissive: '#f4f8ff', emissiveIntensity: 2.4 }))
  lens.position.set(-2.1, height * .945, 0)
  // Clamp bands up the post and the glass bowl hung under the head.
  for (const at of [.22, .48, .7]) {
    const band = new T.Mesh(new T.CylinderGeometry(.17 - at * .06, .17 - at * .06, .09, 14), steel)
    band.position.y = height * at
    all.add(band)
  }
  const bowl = new T.Mesh(new T.SphereGeometry(.19, 16, 10, 0, 7, 1.57, 1.6).scale(1.5, 1.15, 1), new T.MeshStandardMaterial({ color: '#e8f0ff', emissive: '#d8e4ff', emissiveIntensity: 1.4, roughness: .15 }))
  bowl.position.set(-2.12, height * .94, 0)
  all.add(collar, head, lens, bowl)
  return all
}
