import * as T from 'three'
import { box, random } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'
import { aged } from '../../../../../materials/oxidation'

// Dark edge among the low signs in study-5. The weave, hem and rail section are inferred.
export const railY = .128
const railHeight = .03

function wornCanvas() {
  const map = canvasMap(512, 128, c => {
    const r = random(851)
    const fade = c.createLinearGradient(0, 0, 0, 128)
    fade.addColorStop(0, '#373833')
    fade.addColorStop(.14, '#545553')
    fade.addColorStop(.73, '#686a68')
    fade.addColorStop(.94, '#50514d')
    fade.addColorStop(1, '#383731')
    c.fillStyle = fade
    c.fillRect(0, 0, 512, 128)
    // Water collects at the low end of the sloping rail and along the folded edge.
    for (let i = 0; i < 110; i++) {
      const x = 512 * r() ** 1.6, y = i % 3 ? 128 * r() : 124
      const radius = 4 + r() * 36
      const stain = c.createRadialGradient(x, y, 0, x, y, radius)
      stain.addColorStop(0, 'rgba(46,32,16,.24)')
      stain.addColorStop(1, 'rgba(46,32,16,0)')
      c.fillStyle = stain
      c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    }
    for (let i = 0; i < 6000; i++) {
      c.fillStyle = r() < .5 ? 'rgba(25,22,19,.14)' : 'rgba(228,218,194,.11)'
      c.fillRect(r() * 512, r() * 128, i % 2 ? 1 : 4, i % 2 ? 3 : 1)
    }
    c.fillStyle = '#978e79'
    for (let x = 0; x < 512; x += 4) c.fillRect(x, 122, 2, 1)
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .002, roughness: .92, side: T.DoubleSide })
}

// Local x runs uphill along the rail. The street is toward -z.
export function signAwning(length: number) {
  const group = new T.Group()
  box(group, [0, railY, 0], [length + .02, railHeight, .04], aged('#6e4a34'))
  const cloth = new T.PlaneGeometry(1, 1, 64, 20)
  const { position, uv } = cloth.attributes
  const top = railY - railHeight / 2 - .001
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i), v = 1 - uv.getY(i)
    const drop = .235 + .035 * Math.sin(Math.PI * u) + .016 * Math.sin(19 * u - 1) + .004 * Math.sin(71 * u)
    const fold = .012 * Math.sin(26 * u + v * 2) + .005 * Math.sin(57 * u - v * 3)
    const lip = .005 * Math.exp(-(((v - .96) / .035) ** 2))
    position.setXYZ(i, (u - .5) * length, top - v * drop, v * (fold - .009) - lip)
  }
  cloth.computeVertexNormals()
  group.add(new T.Mesh(cloth, wornCanvas()))
  return group
}
