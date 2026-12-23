import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'

// A soft dark patch under one cast-off, so it lies on the ground and does not hover over it.
let shade: T.Material | undefined
const plane = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
export function contact(g: T.Object3D, width: number, depth: number, y = .004) {
  shade ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: canvasMap(128, 128, c => {
    c.filter = 'blur(12px)'
    c.fillStyle = '#000000b8'
    c.beginPath(); c.ellipse(64, 64, 40, 40, 0, 0, 7); c.fill()
  }) })
  const patch = new T.Mesh(plane, shade)
  patch.scale.set(width, 1, depth)
  patch.position.y = y
  g.add(patch)
  return patch
}
