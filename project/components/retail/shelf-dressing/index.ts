import * as T from 'three'
import { bakedMap } from '../../../materials/pbr/maps'
import { canvasMap } from '../../../materials/canvas-map'
import { box, random, rod } from '../../../../engine/objects'

// What years of use leave on an open plank cabinet: newsprint over each shelf edge, a nosing rubbed pale by
// goods dragged over it, cleats under the boards, nail heads with rust runs, and shade gathered in the corners.
// The cabinet's front is -X, its back board's face at x = .182, its end boards' inner faces at z = +-.405.

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

let paper: T.Material | undefined, worn: T.Material | undefined, nail: T.Material | undefined
let shade: T.Material | undefined, rust: T.Material | undefined

function materials() {
  paper ??= new T.MeshLambertMaterial({ map: bakedMap(maps, 'shelf-newsprint', true), alphaTest: .5, side: T.DoubleSide })
  worn ??= new T.MeshStandardMaterial({ color: '#7c5a38', roughness: .5 })
  nail ??= new T.MeshStandardMaterial({ color: '#3a302a', roughness: .5, metalness: .6 })
  // Dark at the top edge of the picture, fading to nothing.
  shade ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasMap(16, 64, c => {
    const fade = c.createLinearGradient(0, 0, 0, 64)
    fade.addColorStop(0, 'rgba(8,4,0,.78)'); fade.addColorStop(.35, 'rgba(8,4,0,.38)'); fade.addColorStop(1, 'rgba(8,4,0,0)')
    c.fillStyle = fade; c.fillRect(0, 0, 16, 64)
  }) })
  rust ??= new T.MeshLambertMaterial({ transparent: true, depthWrite: false, map: canvasMap(32, 128, c => {
    const run = c.createLinearGradient(0, 0, 0, 128)
    run.addColorStop(0, 'rgba(96,48,22,.6)'); run.addColorStop(1, 'rgba(96,48,22,0)')
    c.fillStyle = run
    c.beginPath(); c.moveTo(9, 0); c.lineTo(23, 0); c.lineTo(17, 128); c.lineTo(14, 80); c.fill()
  }) })
}

function sheet(parent: T.Object3D, w: number, h: number, material: T.Material, at: [number, number, number], turn: [number, number, number]) {
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), material)
  mesh.position.set(...at)
  mesh.rotation.set(...turn, 'YXZ')
  parent.add(mesh)
  return mesh
}

// One shelf board whose centre is at height y, .039 thick.
export function dressShelf(cabinet: T.Object3D, y: number, seed: number) {
  materials()
  const r = random(seed), top = y + .0195, under = y - .0195
  // The liner is one length of newsprint a board, shifted so no two shelves repeat.
  const skirt = sheet(cabinet, .8, .05, paper!, [-.1815, y - .024, 0], [0, -Math.PI / 2, 0])
  const uv = skirt.geometry.attributes.uv, shift = r()
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) + shift)
  const map = (paper as T.MeshLambertMaterial).map!
  map.wrapS = T.RepeatWrapping
  skirt.rotation.x = (r() - .5) * .012
  rod(cabinet, [-.1795, top - .005, -.4], [-.1795, top - .005, .4], .0052, worn!, 8)
  for (const side of [-1, 1]) {
    box(cabinet, [.01, under - .009, side * .398], [.33, .018, .014], worn!)
    // Two nails through the end board into the shelf, one of them weeping rust.
    for (const x of [-.196, -.165]) rod(cabinet, [x - .0145, y, side * .43], [x - .012, y, side * .43], .0028, nail!, 7)
    if (r() < .6) sheet(cabinet, .012, .05 + r() * .06, rust!, [-.2106, y - .04, side * .43 + (r() - .5) * .004], [0, -Math.PI / 2, 0])
  }
  // Shade: at the back of the board, on the back boards under the next one up, and against both ends.
  sheet(cabinet, .81, .13, shade!, [.117, top + .0006, 0], [-Math.PI / 2, -Math.PI / 2, 0])
  sheet(cabinet, .81, .17, shade!, [.1822, under - .085, 0], [0, -Math.PI / 2, 0])
  for (const side of [-1, 1]) sheet(cabinet, .33, .06, shade!, [.015, top + .0008, side * .375], [-Math.PI / 2, side < 0 ? 0 : Math.PI, 0])
}

// Floor grime splashed up the front of both end boards.
export function dressFoot(cabinet: T.Object3D) {
  materials()
  for (const side of [-1, 1]) sheet(cabinet, .05, .24, shade!, [-.2108, .12, side * .43], [0, -Math.PI / 2, 0]).rotateZ(Math.PI)
}
