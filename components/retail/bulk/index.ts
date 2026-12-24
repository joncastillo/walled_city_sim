import * as T from 'three'
import { box, random, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { glossy } from '../../../materials/shop-reflection'
import { reclaimed } from '../../../materials/reclaimed'
import { pbrFinish } from '../../../materials/pbr/maps'

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

let rice: T.Material | undefined, beer: T.Material | undefined

// An open wooden barrel heaped with rice, with a price strip. Base at the origin.
export function riceBarrel(name: string, price: string, radius = .19, height = .56) {
  const g = new T.Group(), wood = reclaimed(3)
  const staves = 18
  for (let i = 0; i < staves; i++) {
    const a = i / staves * Math.PI * 2
    const stave = box(g, [Math.cos(a) * radius, height / 2, Math.sin(a) * radius], [.016, height, radius * Math.PI * 2 / staves * 1.03], wood)
    stave.rotation.y = -a
  }
  for (const y of [.1, height - .1]) {
    const hoop = new T.Mesh(new T.TorusGeometry(radius + .009, .006, 5, 36), new T.MeshLambertMaterial({ color: '#5a4a38' }))
    hoop.rotation.x = Math.PI / 2
    hoop.position.y = y
    g.add(hoop)
  }
  rice ??= pbrFinish(maps, 'prop-rice-heap', { envMapIntensity: .2 })
  const heap = new T.SphereGeometry(radius * .97, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), at = heap.attributes.position, uv = heap.attributes.uv
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / .31, at.getZ(i) / .31)
  heap.scale(1, .42, 1)
  const mound = new T.Mesh(heap, rice)
  mound.position.y = height - .05
  g.add(mound)
  const strip = new T.MeshLambertMaterial({ map: canvasMap(64, 256, c => {
    c.fillStyle = '#efdc8a'
    c.fillRect(0, 0, 64, 256)
    c.fillStyle = '#2b1d15'
    c.textAlign = 'center'
    c.font = 'bold 38px "KaiTi",serif'
    for (const [i, letter] of [...name].entries()) c.fillText(letter, 32, 46 + i * 42)
    c.fillStyle = '#b3231b'
    c.font = 'bold 30px Georgia,serif'
    c.fillText(price, 32, 238, 60)
  }) })
  box(g, [0, height + .16, 0], [.066, .26, .002], strip)
  rod(g, [0, height - .04, -.004], [0, height + .28, -.004], .003, '#a88652', 5)
  return g
}

// A plastic crate of 24 beer bottles. Base at the origin, front faces +Z.
export function beerCrate(color: string, name: string, filled = true) {
  const g = new T.Group(), shell = new T.MeshPhongMaterial({ color, shininess: 24 }), w = .42, d = .29, h = .25
  box(g, [0, .01, 0], [w, .02, d], shell)
  for (const s of [-1, 1]) {
    for (const [y, tall] of [[.065, .11], [h - .025, .05]]) {
      box(g, [0, y, s * (d / 2 - .006)], [w, tall, .012], shell)
      box(g, [s * (w / 2 - .006), y, 0], [.012, tall, d], shell)
    }
    for (const x of [-1, 0, 1]) box(g, [x * (w / 2 - .012), h / 2, s * (d / 2 - .006)], [.024, h, .014], shell)
  }
  const sign = new T.Mesh(new T.PlaneGeometry(.2, .075), new T.MeshLambertMaterial({ transparent: true, map: canvasMap(256, 96, c => {
    c.fillStyle = '#efe4c8'
    c.textAlign = 'center'
    c.font = 'bold 62px "KaiTi",serif'
    c.fillText(name, 128, 68)
  }) }))
  // Clear of the middle rib, whose face was level with the lettering and cut through it.
  sign.position.set(0, .066, d / 2 + .0028)
  g.add(sign)
  beer ??= glossy({ color: '#3a1d0c' }, .16)
  if (filled) for (let i = 0; i < 24; i++) {
    const x = (i % 6 - 2.5) * .066, z = (Math.floor(i / 6) - 1.5) * .066
    const bottle = new T.Mesh(new T.LatheGeometry([[0, 0], [.028, 0], [.029, .15], [.024, .18], [.012, .21], [.011, .262], [0, .262]].map(([a, b]) => new T.Vector2(a, b)), 10), beer)
    bottle.position.set(x, .02, z)
    g.add(bottle)
    rod(g, [x, .279, z], [x, .287, z], .0135, i % 5 ? '#c7a23b' : '#a9a493', 10)
    // A paper neck band on the outer bottles shows through the slots and lifts the dark inside.
    if (Math.abs(i % 6 - 2.5) > 2 || Math.abs(Math.floor(i / 6) - 1.5) > 1) rod(g, [x, .1, z], [x, .145, z], .0296, '#cdbd8e', 10)
  }
  return g
}
