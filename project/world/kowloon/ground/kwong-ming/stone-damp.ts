import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'

// Where a stone has lain by a standpipe: a dark wet ring on the floor under it. study-14 shows bare stone, no moss.
let wet: T.Material | undefined
export function dampStone(g: T.Object3D, stone: T.Mesh, radius: number, seed: number) {
  wet ??= new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .12, map: canvasMap(128, 128, c => {
    const fade = c.createRadialGradient(64, 64, 12, 64, 64, 63)
    fade.addColorStop(0, 'rgba(12,11,8,.85)')
    fade.addColorStop(.7, 'rgba(14,13,9,.5)')
    fade.addColorStop(1, 'rgba(14,13,9,0)')
    c.fillStyle = fade
    c.fillRect(0, 0, 128, 128)
  }) })
  const stain = new T.Mesh(new T.PlaneGeometry(radius * 4.2, radius * 3.4).rotateX(-Math.PI / 2), wet)
  stain.position.set(stone.position.x, .004 + seed * .0002, stone.position.z)
  g.add(stain)
}
