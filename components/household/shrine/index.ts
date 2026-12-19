import * as T from 'three'
import { box, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A small shop shrine on a wall shelf: a red paper panel, a red bulb, an incense cup with burning sticks and oranges.
// Origin at the middle of the shelf's back edge, facing +Z. Uses no real light, only glowing parts.
export function shrine() {
  const g = new T.Group()
  const wood = new T.MeshStandardMaterial({ color: '#4a2c1c', roughness: .65, metalness: 0 })
  const red = new T.MeshStandardMaterial({ color: '#a3241c', roughness: .6, metalness: 0 })
  const panel = canvasMap(128, 192, c => {
    c.fillStyle = '#a3241c'
    c.fillRect(0, 0, 128, 192)
    c.fillStyle = '#d9a93d'
    c.fillRect(8, 8, 112, 4); c.fillRect(8, 180, 112, 4); c.fillRect(8, 8, 4, 176); c.fillRect(116, 8, 4, 176)
    for (let i = 0; i < 4; i++) c.fillRect(46, 34 + i * 34, 36, 14)
    c.fillStyle = '#00000030'
    c.fillRect(0, 150, 128, 42)
  })
  box(g, [0, 0, .09], [.5, .025, .18], wood)
  box(g, [0, .19, .004], [.2, .3, .008], new T.MeshStandardMaterial({ map: panel, roughness: .7 }))
  const bulb = new T.Mesh(new T.SphereGeometry(.018, 12, 10), new T.MeshBasicMaterial({ color: '#ff5a3c' }))
  bulb.position.set(-.13, .3, .03)
  g.add(bulb)
  rod(g, [-.13, .32, .01], [-.13, .3, .03], .004, '#222', 6)
  const cup = new T.Mesh(new T.CylinderGeometry(.04, .03, .05, 16), new T.MeshStandardMaterial({ color: '#8a6a3a', roughness: .4, metalness: .7 }))
  cup.position.set(0, .04, .12)
  g.add(cup)
  for (let i = 0; i < 5; i++) {
    const a = (i - 2) * .09
    const stick = new T.Mesh(new T.CylinderGeometry(.0013, .0013, .16, 4), new T.MeshStandardMaterial({ color: '#8c5a32', roughness: .8 }))
    stick.position.set(Math.sin(a) * .08, .12, .12)
    stick.rotation.z = -a * .8
    g.add(stick)
    const tip = new T.Mesh(new T.SphereGeometry(.003, 6, 5), new T.MeshBasicMaterial({ color: '#ff8a3c' }))
    tip.position.set(Math.sin(a) * .08 + Math.sin(-a * .8) * -.08, .2, .12)
    g.add(tip)
  }
  for (const x of [.16, .2]) {
    const orange = new T.Mesh(new T.SphereGeometry(.03, 12, 10), new T.MeshStandardMaterial({ color: '#e07a1c', roughness: .6 }))
    orange.position.set(x, .04, .1 + (x - .16) * 1.5)
    g.add(orange)
  }
  rod(g, [-.18, .013, .12], [-.18, .03, .12], .018, red, 12)
  return g
}
