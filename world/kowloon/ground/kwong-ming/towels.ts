import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { random, rod } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { tag } from '../../../../engine/tag'

function weave() {
  const r = random(93)
  return canvasMap(256, 448, c => {
    c.fillStyle = '#ede7dc'
    c.fillRect(0, 0, 256, 448)
    c.fillStyle = '#958979'
    for (const y of [12, 19, 398, 406, 409, 434]) c.fillRect(0, y, 256, y === 406 ? 5 : 2)
    c.fillStyle = '#43362e44'
    for (const x of [2, 6, 250, 254]) c.fillRect(x, 0, 1, 448)
    for (let n = 0; n < 39000; n++) {
      c.fillStyle = r() < .5 ? '#63554742' : '#ffffff68'
      c.fillRect(r()*256, r()*448, 1, 3)
    }
  })
}

export function hangTowels(scene: T.Scene) {
  tag(rod(scene, [1.31, 2.18, 2.42], [1.31, 2.18, 4.12], .024, aged('#706753'), 16), 'towel')
  const map = weave()
  const cloths = [2.67, 3.12, 3.68].map((z, i) => {
    const length = .64 + i * .065
    const geometry = new T.PlaneGeometry(.41, length, 18, 14)
    const p = geometry.attributes.position
    for (let n = 0; n < p.count; n++) {
      const u = p.getX(n)
      const drop = length / 2 - p.getY(n)
      const fold = .017 * Math.sin(u * 46 + i) + .012 * Math.sin(u * 20 + drop * 3)
      p.setXYZ(n, u, -drop + drop * .012 * Math.sin(u * 23), fold * Math.min(1, drop * 12))
    }
    geometry.userData.live = true
    const material = new T.MeshStandardMaterial({
      map, color: ['#b77657','#e8dcb9','#7395a8'][i], side: T.DoubleSide, roughness: .95,
    })
    const cloth = new T.Mesh(geometry, material)
    cloth.position.set(1.286, 2.18, z)
    cloth.rotation.y = -Math.PI / 2
    scene.add(tag(cloth, 'towel'))
    cloth.name = 'wash-towel-' + i
    let touch = 0
    cloth.userData.flick = () => { touch = 1 }
    const rest = p.array.slice()
    return (time: number, dt:number) => {
      touch = Math.max(0,touch-dt*.66)
      const sway = .17*touch*touch*Math.sin(17*(1-touch)) + .017 * Math.sin(time * 1.05 - i * .49) + .007 * Math.sin(time * .64 + i)
      for (let n = 0; n < p.count; n++) {
        const d = -p.getY(n) / length
        const ripple = .006 * Math.sin(1.7 * time - 3 * d + 9 * p.getX(n) + i)
        p.setZ(n, rest[3*n+2] + d * (.031 + sway + d * ripple))
      }
      p.needsUpdate = true
      geometry.computeVertexNormals()
    }
  })
  return (time: number, dt:number) => {
    for (const sway of cloths) sway(time,dt)
  }
}
