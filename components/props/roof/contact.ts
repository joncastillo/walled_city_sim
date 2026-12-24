import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'

// A soft dark patch where something stands on a floor that gets no cast shadow.
let soft: T.Texture | undefined
export function contact(wide: number, long: number, dark: number, at: [number, number, number]) {
  if (!soft) {
    soft = canvasMap(128, 128, c => {
      const fade = c.createRadialGradient(64, 64, 8, 64, 64, 63)
      fade.addColorStop(0, '#fff'); fade.addColorStop(.6, '#888'); fade.addColorStop(1, '#000')
      c.fillStyle = fade; c.fillRect(0, 0, 128, 128)
    })
    soft.colorSpace = T.NoColorSpace
  }
  const m = new T.Mesh(new T.PlaneGeometry(wide, long).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: '#000', alphaMap: soft, transparent: true, depthWrite: false, opacity: dark, polygonOffset: true, polygonOffsetFactor: -2 }))
  m.position.set(...at)
  return m
}
