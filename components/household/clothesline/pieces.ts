import * as T from 'three'
import { drape } from '../../../engine/cloth'

// Which meshes of a modelled prop or Blender part are cloth, by material name. Everything else stays still.
const cloth: Record<string, RegExp> = {
  // Room furnishings (tools-project/blender/home-props.py).
  bedcurtain: /^home-(sheet|slate)/, clothespole: /^home-(white|slate|darkwood|red|ochre|blue)/,
  // The curtain and towel of the bed with another slung over it (hung-bed/over-bed.ts).
  hungbed: /^hung-cloth/, hungbed2: /^hung-cloth/,
  // Building 1 parts (tools-project/blender/b1/).
  'sw-dresses': /^sw-(floral|rose|frog|button)/, 'sw-rail': /^sw-(white|floral)/,
  'br-dresses': /^br-(robe|seam|pillow|greensilk|frog)/, 'br-partitions': /^br-(curtain|hem|sash)/,
  'sh2-window-east': /^sh2-cloth/, 'sh2-window-south': /^sh2-cloth/,
  // The acupuncturist's home (tools-project/blender/b1/acu.py).
  // Mei's washing (tools-project/blender/b1/mei-wash.py): the cloth sways, hangers and clips stay.
  'mei-wash-a': /^sw-mg-/, 'mei-wash-b': /^sw-mg-/, 'mei-wash-cage': /^sw-mg-/, 'mei-wash-nail': /^sw-mg-/, 'mei-wash-rag': /^sw-mg-/,
  'acu-curtain': /^curtain/, 'acu-pole': /^sw-(?!steel|wood)/, 'acu-line': /^sw-(?!steel|wood)/,
}

export function hangPiece(piece: T.Object3D, name: string) {
  // ?cloth=off leaves modelled cloth batched and still, to compare looks and cost.
  if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('cloth') === 'off') return
  const match = cloth[name]
  if (match) drape(piece, mesh => match.test((mesh.material as T.Material).name))
}
