import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { contact } from './contact'

// One rubber flip-flop: a waisted foam sole in two layers with a toe post and V strap, the footbed
// rubbed dark at heel and ball. Metres, toe toward -Z, mirrored by the side.
export function slipper(tone: string, side: 1 | -1 = 1) {
  const g = new T.Group()
  const outline = new T.Shape()
  const k = (x: number) => x * side
  // Shape y runs toward the toe.
  outline.moveTo(0, -.125)
  outline.bezierCurveTo(k(.042), -.128, k(.048), -.07, k(.036), -.02)
  outline.bezierCurveTo(k(.032), .02, k(.058), .05, k(.05), .085)
  outline.bezierCurveTo(k(.045), .13, k(-.02), .14, k(-.04), .11)
  outline.bezierCurveTo(k(-.058), .075, k(-.05), .02, k(-.042), -.03)
  outline.bezierCurveTo(k(-.038), -.09, k(-.042), -.128, 0, -.125)
  const layer = (high: number, y: number, material: T.Material) => {
    const geo = new T.ExtrudeGeometry(outline, { depth: high, bevelEnabled: true, bevelSize: .0025, bevelThickness: .0025, bevelSegments: 2 })
    geo.rotateX(-Math.PI / 2)
    const m = new T.Mesh(geo, material)
    m.position.y = y
    m.castShadow = true
    g.add(m)
  }
  layer(.008, .0025, new T.MeshStandardMaterial({ color: '#2b2622', roughness: .8 }))
  layer(.009, .0125, new T.MeshStandardMaterial({ color: tone, roughness: .6 }))
  const worn = canvasMap(64, 128, c => {
    c.fillStyle = '#000'; c.fillRect(0, 0, 64, 128)
    for (const [x, y, w, h] of [[32, 104, 12, 14], [32, 40, 17, 14], [36 - side * 6, 16, 6, 7], [32 + side * 6, 22, 5, 6]]) { c.fillStyle = '#fff'; c.filter = 'blur(4px)'; c.beginPath(); c.ellipse(x, y, w, h, 0, 0, 7); c.fill() }
  })
  worn.colorSpace = T.NoColorSpace
  const print = new T.Mesh(new T.PlaneGeometry(.1, .25).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#0d0a08', roughness: .5, alphaMap: worn, transparent: true, depthWrite: false, opacity: .55 }))
  print.position.y = .0246
  g.add(print)
  const rubber = new T.MeshStandardMaterial({ color: '#7c2018', roughness: .42 })
  const post: [number, number, number] = [k(-.012), .024, -.078]
  for (const end of [[k(.046), .022, .0], [k(-.048), .022, .005]] as const) {
    const curve = new T.QuadraticBezierCurve3(new T.Vector3(...post).setY(.033), new T.Vector3((post[0] + end[0]) / 2, .066, -.035), new T.Vector3(...end))
    g.add(new T.Mesh(new T.TubeGeometry(curve, 20, .0055, 8), rubber))
  }
  const toe = new T.Mesh(new T.CylinderGeometry(.0055, .0055, .014, 8), rubber)
  toe.position.set(post[0], .029, post[2])
  g.add(toe, contact(.15, .3, .6, [0, .001, 0]))
  return g
}
