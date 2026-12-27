import * as T from 'three'
import picture from './danger-label.webp'
import { box, random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { sceneImage } from '../../../../engine/scene-image'
import { hold } from '../../../materials/painted'
import { shell } from './case'

let label: T.MeshStandardMaterial | undefined
function warning() {
  if (label) return label
  const map = new T.Texture()
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  hold(sceneImage(picture).then(image => { map.image = image; map.needsUpdate = true }))
  return label = new T.MeshStandardMaterial({ map, roughness: .7 })
}

let board: T.MeshStandardMaterial | undefined
// Pressed fibreboard: flecked brown, browned by heat over the neck, dusty round the vents and thumbed at the edges.
function fibreboard() {
  return board ??= new T.MeshStandardMaterial({ roughness: .88, map: canvasMap(512, 384, c => {
    const r = random(2207)
    c.fillStyle = '#7a5636'
    c.fillRect(0, 0, 512, 384)
    for (let i = 0; i < 7000; i++) {
      c.fillStyle = i % 3 ? `rgba(48,30,14,${.15 + r() * .35})` : `rgba(186,148,104,${.12 + r() * .3})`
      c.fillRect(r() * 512, r() * 384, 1 + r() * 4, 1)
    }
    const stain = (x: number, y: number, rad: number, rgb: string, a: number) => {
      const fade = c.createRadialGradient(x, y, 0, x, y, rad)
      fade.addColorStop(0, `rgba(${rgb},${a})`)
      fade.addColorStop(1, `rgba(${rgb},0)`)
      c.fillStyle = fade
      c.fillRect(x - rad, y - rad, rad * 2, rad * 2)
    }
    stain(150, 245, 110, '38,18,6', .55)
    for (let i = 0; i < 40; i++) stain(40 + r() * 432, 45 + r() * 100, 10 + r() * 30, '176,166,146', .16)
    for (let i = 0; i < 24; i++) stain(i % 2 ? r() * 512 : i % 4 ? 8 : 504, i % 2 ? (i % 4 === 1 ? 8 : 376) : r() * 384, 14 + r() * 24, '28,17,8', .4)
    // Scratches from being leant on things, and the edges rubbed pale.
    for (let i = 0; i < 30; i++) {
      const x = r() * 512, y = r() * 384
      c.strokeStyle = `rgba(206,172,128,${.15 + r() * .3})`
      c.lineWidth = .8
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 90, y + (r() - .5) * 30); c.stroke()
    }
    c.strokeStyle = 'rgba(188,152,108,.5)'
    c.lineWidth = 5
    c.strokeRect(2, 2, 508, 380)
  }) })
}

// The fibreboard back of a set, taken off and laid outer face up: vent slots, a neck cover and the maker's warning.
// Origin on the surface it lies on, its top edge toward -Z. About .44 x .34 m.
export function removedBack() {
  const g = new T.Group()
  const fibre = fibreboard()
  const slot = '#130d08'
  shell(g, [0, .0055, 0], [.44, .009, .32], .003, fibre)
  for (let i = 0; i < 13; i++) {
    const x = -.18 + i * .03
    box(g, [x, .0102, -.095], [.009, .0008, .085], slot)
    // The punched lip catches the light along one side of each slot.
    box(g, [x + .0058, .0106, -.095], [.0022, .0014, .085], fibre)
  }
  // Moulded cover over the neck of the tube.
  shell(g, [-.09, .024, .045], [.11, .03, .1], .012, fibre)
  for (let i = 0; i < 4; i++) box(g, [-.12 + i * .02, .0393, .045], [.008, .0008, .06], slot)
  const sheet = new T.Mesh(new T.PlaneGeometry(.15, .0586).rotateX(-Math.PI / 2), warning())
  sheet.position.set(.09, .0104, .055)
  sheet.rotation.y = .04
  g.add(sheet)
  // Screw holes, and the mains lead still clamped through the bottom edge.
  for (const x of [-.205, .205]) for (const z of [-.145, .145]) rod(g, [x, .009, z], [x, .0103, z], .0065, slot, 10)
  box(g, [.11, .0125, .148], [.04, .007, .022], '#1d1b18')
  // The lead lies looped back over the board, ending in its two-pin plug.
  wire(g, [[.11, .0135, .15], [.165, .0138, .142], [.19, .0138, .09], [.18, .0138, .025], [.12, .0138, .002], [.055, .0138, .008]], .0034, '#1b1917')
  box(g, [.04, .017, .009], [.03, .014, .022], '#24201b')
  for (const z of [.003, .015]) rod(g, [.025, .017, z], [.01, .017, z], .0021, new T.MeshStandardMaterial({ color: '#a8843c', roughness: .35, metalness: .85 }), 8)
  return g
}
