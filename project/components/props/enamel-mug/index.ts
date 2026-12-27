import * as T from 'three'
import { shopFinish } from '../../../materials/shop-finish'

// A white enamel mug with a dark blue rolled rim, a strap handle and cold tea in it. Metres.
// The pivot is the middle of the underside. The flower faces +z and the handle +x.
const radius = .042, height = .086

export function enamelMug(tea = .7) {
  const g = new T.Group()
  const white = shopFinish('mugenamel', .2, 0, '#e6e2d8', .15)
  const blue = new T.MeshStandardMaterial({ map: white.map, color: '#1c3a8a', roughness: .22 })
  const drink = new T.MeshStandardMaterial({ color: '#3a1a06', roughness: .06, envMapIntensity: .8 })
  const lathe = (finish: T.Material, profile: number[][]) => {
    const geometry = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 40)
    const { position, uv } = geometry.attributes
    // Wrap the picture at its true height; its middle column sits at the front.
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + .25, position.getY(i) / height)
    g.add(new T.Mesh(geometry, finish))
  }
  white.map!.wrapS = T.RepeatWrapping
  lathe(white, [[0, .003], [radius - .006, .003], [radius - .004, 0], [radius - .001, .002], [radius - .002, .012], [radius, height - .003]])
  lathe(white, [[radius - .0022, height - .002], [radius - .0034, .009], [radius - .008, .006], [0, .006]])
  const rim = new T.Mesh(new T.TorusGeometry(radius - .0006, .0025, 8, 40), blue)
  rim.rotation.x = Math.PI / 2
  rim.position.y = height - .0012
  g.add(rim)
  const surface = new T.Mesh(new T.CircleGeometry(radius - .0032, 40), drink)
  surface.rotation.x = -Math.PI / 2
  surface.position.y = .006 + (height - .02) * tea
  g.add(surface)
  const path = new T.CatmullRomCurve3([[radius - .002, .069], [radius + .018, .07], [radius + .027, .052], [radius + .022, .03], [radius - .002, .018]]
    .map(([x, y]) => new T.Vector3(x, y, 0)))
  const handle = new T.Mesh(new T.TubeGeometry(path, 24, .0038, 8), white)
  handle.scale.z = 1.7
  g.add(handle)
  return g
}
