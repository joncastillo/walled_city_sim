// The lower flights' own nosings and tiles, laid over the shared stairTread piece. The planes stay, so the floor's
// baked light keeps its layout; each step takes its own strip of the tile map (tools-project/blender/b1/treads.py).
import * as T from 'three'
import { b1Finish, b1Part } from '../../../../components/architecture/b1-parts'
import { photoParts } from '../../../../components/architecture/b1-parts/photo'

// Strip heights in the 1792 high map: four treads of 288, then four risers of 160.
const strip = (top: number, high: number) => [(top + 2) / 1792, (high - 4) / 1792]

export function treadParts(piece: T.Group, wide: number, at: number) {
  const skin = b1Finish('treadskin')
  if (!skin) return
  const [tread, riser, rod] = piece.children as T.Mesh[]
  const k = at % 4, flip = (at >> 2) % 2 === 1
  for (const [mesh, [top, high]] of [[tread, strip(k * 288, 288)], [riser, strip(1152 + ((k + 1) % 4) * 160, 160)]] as const) {
    const uv = mesh.geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, flip ? 1 - uv.getX(i) : uv.getX(i), top + (1 - uv.getY(i)) * high)
    mesh.material = skin
  }
  const nose = new T.Group()
  nose.scale.x = wide
  if (b1Part(nose, 'nose' + ((at + 1) % 4))) { photoParts(nose); piece.add(nose); rod.visible = false }
}
