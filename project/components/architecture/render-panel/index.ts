import * as T from 'three'
import { box, random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { wallFinish } from '../../../materials/wall-finish'

// A length of rendered wall standing proud of a front: a pier, a repair or the face of a later floor. Rain has run
// down it from the top edge and soot has settled at its foot. Origin: middle of its back face; it faces +z.
let runs: T.MeshLambertMaterial | undefined

export function streaks(o: T.Object3D, width: number, height: number, z: number, seed: number) {
  runs ??= new T.MeshLambertMaterial({ transparent: true, depthWrite: false, map: canvasMap(256, 512, c => {
    const r = random(8821)
    for (let i = 0; i < 110; i++) {
      const x = r() * 250, long = 40 + r() * r() * 400, top = i % 5 ? 0 : r() * 300
      const run = c.createLinearGradient(0, top, 0, top + long)
      run.addColorStop(0, i % 6 ? 'rgba(40,32,22,.34)' : 'rgba(112,62,28,.4)')
      run.addColorStop(1, 'rgba(40,32,22,0)')
      c.fillStyle = run
      c.fillRect(x, top, 1 + r() * r() * 12, long)
    }
    const foot = c.createLinearGradient(0, 430, 0, 512)
    foot.addColorStop(0, 'rgba(30,26,18,0)')
    foot.addColorStop(1, 'rgba(30,26,18,.42)')
    c.fillStyle = foot
    c.fillRect(0, 430, 256, 82)
    for (let i = 0; i < 500; i++) {
      c.fillStyle = i % 3 ? 'rgba(36,30,20,.22)' : 'rgba(236,228,206,.18)'
      c.fillRect(r() * 256, r() * 512, 1 + r() * 5, 1 + r() * 4)
    }
  }) })
  const plane = new T.PlaneGeometry(width, height)
  // Each sheet shows its own stretch of the picture, so no two walls run alike.
  const q = random(seed), from = q() * .4, part = Math.min(1, width / 1.2 + .15)
  const uv = plane.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setX(i, from * (1 - part) + uv.getX(i) * part)
  const sheet = new T.Mesh(plane, runs)
  sheet.position.z = z
  o.add(sheet)
  return sheet
}

export function renderPanel(width: number, height: number, depth: number, tint: string, seed: number) {
  const g = new T.Group()
  const skin = wallFinish('exterior', seed, tint)
  box(g, [0, 0, depth / 2], [width, height, depth], skin)
  streaks(g, width - .008, height - .008, depth + .003, seed)
  return g
}
