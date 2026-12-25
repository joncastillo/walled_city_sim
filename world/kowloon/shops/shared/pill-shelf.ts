import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random, rod } from '../../../../engine/objects'
import { shelfTag } from '../../../../components/retail/shelf-tag'
import { pictureMaterial } from '../../../../materials/picture-material'

// The remedy end of a shelf: patent pill cartons, brown bottles, a tin of balm, a jar of loose pills and
// twists of headache powder. In the cabinet's frame, front toward -X, y the shelf top.
const files = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

export function pillShelf(g: T.Group, y: number) {
  const r = random(771)
  const labels = pictureMaterial(files, 'medicine-labels', .09)
  // One of the four labels in the picture, facing the aisle.
  const label = (kind: number, width: number, height: number, x: number, up: number, z: number) => {
    const geometry = new T.PlaneGeometry(width, height), uv = geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setX(i, (kind + uv.getX(i)) / 4)
    const face = new T.Mesh(geometry, labels)
    face.rotation.y = -Math.PI / 2
    face.position.set(x, y + up, z)
    g.add(face)
  }
  const solid = (size: [number, number, number], at: [number, number, number], finish: T.Material, turn = 0, round = .003) => {
    const mesh = new T.Mesh(new RoundedBoxGeometry(...size, 2, round), finish)
    mesh.position.set(at[0], y + at[1], at[2])
    mesh.rotation.y = turn
    g.add(mesh)
  }
  const card = ['#d8cba4', '#a02c22', '#d9d0b4', '#2c6a54'].map(color => new T.MeshStandardMaterial({ color, roughness: .8, emissive: color, emissiveIntensity: .07 }))
  // Cartons in two stacks: tall ones, one more lying across the top.
  for (const [kind, x, z] of [[0, -.118, .2], [1, -.108, .262]] as const) {
    solid([.045, .105, .056], [x, .0525, z], card[kind])
    label(kind, .052, .099, x - .023, .0525, z)
    solid([.045, .105, .056], [x + .056, .0525, z + .004], card[kind])
  }
  solid([.05, .034, .09], [-.112, .122, .229], card[2], .12)
  label(2, .03, .03, -.14, .122, .226)
  // Brown glass bottles with screw caps.
  const glass = new T.MeshStandardMaterial({ color: '#5a2c0e', roughness: .12, metalness: .1, envMapIntensity: .9, emissive: '#1c0d04' })
  const cap = new T.MeshStandardMaterial({ color: '#d9d4c4', roughness: .45 })
  const shape = [[0, 0], [.02, 0], [.022, .006], [.022, .066], [.011, .082], [.011, .09], [0, .09]].map(([x, h]) => new T.Vector2(x, h))
  for (const [x, z, kind] of [[-.125, .312, 1], [-.07, .325, 0]] as const) {
    const bottle = new T.Mesh(new T.LatheGeometry(shape, 18), glass)
    bottle.position.set(x, y, z)
    g.add(bottle)
    rod(g, [x, y + .089, z], [x, y + .102, z], .0128, cap, 14)
    label(kind, .028, .044, x - .0228, .038, z)
  }
  // The jar of loose pills.
  const clear = new T.MeshPhongMaterial({ color: '#d4e2da', transparent: true, opacity: .24, depthWrite: false, shininess: 100 })
  const pill = new T.SphereGeometry(.0058, 7, 5)
  const tones = ['#c9701a', '#a52623', '#e8e0c8'].map(color => new T.MeshStandardMaterial({ color, roughness: .4, emissive: color, emissiveIntensity: .1 }))
  for (let i = 0; i < 90; i++) {
    const a = r() * 6.3, d = Math.sqrt(r()) * .025
    const one = new T.Mesh(pill, tones[i % 3])
    one.position.set(-.135 + Math.cos(a) * d, y + .007 + r() * .045, .362 + Math.sin(a) * d)
    g.add(one)
  }
  rod(g, [-.135, y, .362], [-.135, y + .078, .362], .033, clear, 18)
  rod(g, [-.135, y + .078, .362], [-.135, y + .093, .362], .027, '#a42a22', 18)
  // A flat tin of balm on the lid and powders folded in paper along the lip.
  rod(g, [-.135, y + .093, .362], [-.135, y + .108, .362], .022, '#c6a23c', 20)
  label(3, .017, .013, -.1575, .1005, .362)
  for (let i = 0; i < 5; i++) {
    const z = .19 + i * .026
    solid([.028, .004, .042], [-.163, .0025 + (i % 2) * .0015, z], card[2], (r() - .5) * .5, .001)
  }
  const slip = shelfTag('\u982d\u75db\u7c89', '\u6bcf\u5305 2\u6beb', .11)
  slip.position.set(-.184, y - .025, .3)
  slip.rotation.y = -Math.PI / 2
  g.add(slip)
}
