import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import woHing from './wo-hing.webp?url'
import sideBoard from './side-board.webp?url'
import blackNotice from './black-notice.webp?url'

// Old painted boards screwed flat to a wall (study-14). Each face is one picture file, painted off this machine.
// Centred on the origin, facing +z, the back face at -depth / 2.
const boards = {
  'wo-hing': { url: woHing, width: .34, height: 1.07, edge: '#b3ab98' },
  side: { url: sideBoard, width: .15, height: .92, edge: '#a89e88' },
  notice: { url: blackNotice, width: .36, height: 1.2, edge: '#6c685c' },
}
export const boardDepth = .014

export function paintedBoard(name: keyof typeof boards) {
  const { url, width, height, edge } = boards[name]
  const g = new T.Group()
  g.add(new T.Mesh(new RoundedBoxGeometry(width, height, boardDepth, 2, .003),
    new T.MeshStandardMaterial({ color: edge, roughness: .85 })))
  const map = new T.TextureLoader().load(url)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  // A little of its own light: under one weak bulb the red is otherwise lost.
  const face = new T.Mesh(new T.PlaneGeometry(width - .006, height - .006),
    new T.MeshStandardMaterial({ map, roughness: .6, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .05 }))
  face.position.z = boardDepth / 2 + .002
  g.add(face)
  // Rusted screws near the corners.
  const rust = new T.MeshStandardMaterial({ color: '#5c3d28', roughness: .6, metalness: .5 })
  for (const x of [-1, 1]) for (const y of [-1, 1]) {
    const screw = new T.Mesh(new T.CylinderGeometry(.005, .006, .005, 10), rust)
    screw.rotation.x = Math.PI / 2
    screw.position.set(x * (width / 2 - .014), y * (height / 2 - .018), boardDepth / 2 + .004)
    g.add(screw)
  }
  return g
}
