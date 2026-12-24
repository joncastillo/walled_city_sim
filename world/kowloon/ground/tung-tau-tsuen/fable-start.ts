import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { tag } from '../../../../engine/tag'
import { notice } from '../../shops/shared/notices'
import { zone } from './fable-zone/plan'

// Where the stretch made only by Claude Fable begins: a temporary works sign by the kerb and a chalk line across the
// street. The words are the project's own, not a period record.
const words = 'Everything ahead is Exclusively Claude Fable'

export function fableStart(g: T.Group) {
  const sign = new T.Group(), width = .9, height = .62
  const face = canvasMap(720, 496, c => {
    c.fillStyle = '#e8a81e'; c.fillRect(0, 0, 720, 496)
    // Hazard stripes top and bottom.
    for (const top of [0, 436]) {
      c.save(); c.beginPath(); c.rect(0, top, 720, 60); c.clip()
      c.fillStyle = '#17140f'
      for (let x = -60; x < 780; x += 90) { c.beginPath(); c.moveTo(x, top + 60); c.lineTo(x + 60, top); c.lineTo(x + 105, top); c.lineTo(x + 45, top + 60); c.fill() }
      c.restore()
    }
    c.fillStyle = '#17140f'; c.textAlign = 'center'; c.textBaseline = 'middle'
    for (const [text, y, size] of [['EVERYTHING AHEAD IS', 122, 58], ['EXCLUSIVELY', 224, 92], ['CLAUDE FABLE', 348, 92]] as const) {
      c.font = 'bold ' + size + 'px "Arial Narrow", Arial, sans-serif'
      c.fillText(text, 360, y, 664)
    }
    // Scuffs and road dirt.
    for (let i = 0; i < 700; i++) { c.fillStyle = 'rgba(60,40,20,' + (.05 + (i % 5) * .04) + ')'; c.fillRect((i * 193) % 720, (i * 337) % 496, 1 + i % 9, 1 + i % 3) }
  })
  const paint = new T.MeshStandardMaterial({ map: face, roughness: .55, emissive: '#ffffff', emissiveMap: face, emissiveIntensity: .2 })
  const iron = new T.MeshStandardMaterial({ color: '#3b3a36', roughness: .6, metalness: .6 })
  const sack = new T.MeshStandardMaterial({ color: '#8d7c58', roughness: 1 })
  const add = (geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    sign.add(mesh)
    return mesh
  }
  const board = add(new T.BoxGeometry(.02, height, width), iron, 0, .86, 0)
  const front = add(new T.PlaneGeometry(width - .02, height - .02), paint, -.0115, .86, 0)
  front.rotation.y = -Math.PI / 2
  // Two splayed pairs of legs, a tie between each, and a sandbag across the feet.
  for (const side of [-1, 1]) {
    for (const lean of [-1, 1]) {
      const leg = add(new T.BoxGeometry(.028, 1.2, .028), iron, lean * .13, .575, side * (width / 2 - .03))
      leg.rotation.z = lean * .21
    }
    add(new T.BoxGeometry(.22, .016, .016), iron, 0, .34, side * (width / 2 - .03))
    const bag = add(new T.CapsuleGeometry(.075, .2, 4, 10).rotateZ(Math.PI / 2), sack, 0, .06, side * (width / 2 - .03))
    bag.scale.y = .7
  }
  // Lit live, so the baked light maps stay as they are.
  sign.traverse(o => { o.userData.excludeFromBake = true })
  // A metre past the chalk line and near the kerb: beside the line it stood between a basket, a crate and the kerb
  // beacon, and the three together left Mei no way along the pavement.
  sign.position.set(zone.west + .95, 0, -2.75)
  for (const part of sign.children) tag(part, 'fable-start')
  g.add(sign)
  const read = new T.Object3D()
  read.position.set(zone.west + .93, board.position.y, -2.75)
  read.rotation.y = -Math.PI / 2
  notice(g, read, 'fable-start', words + '.', width, height)

  // The chalk line, from the building line across the road to the far pavement, drawn by hand in broken strokes.
  const length = 18
  const chalk = canvasMap(64, 2048, c => {
    for (let i = 0; i < 5200; i++) {
      const y = (i * 397) % 2048, wobble = Math.sin(y / 190) * 7 + Math.sin(y / 47) * 2.5
      const off = ((i * 61) % 100 / 100 - .5) * 20
      c.fillStyle = 'rgba(238,236,224,' + (.18 + (i % 7) * .09) * (Math.sin(y / 31 + i % 3) > -.82 ? 1 : .2) + ')'
      c.fillRect(32 + wobble + off, y, 2 + i % 4, 3 + i % 6)
    }
  })
  const line = new T.Mesh(new T.PlaneGeometry(.17, length),
    new T.MeshLambertMaterial({ map: chalk, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, emissive: '#ffffff', emissiveMap: chalk, emissiveIntensity: .12 }))
  line.rotation.x = -Math.PI / 2
  line.position.set(zone.west, .014, -length / 2 - .02)
  line.userData.excludeFromBake = true
  g.add(tag(line, 'fable-start'))
}
