import type * as T from 'three'
import { pictureMaterial } from '../../../../materials/picture-material'

// Painted pictures kept beside the shop's code. Each file starts as a drawn guide and is repainted later.
const files = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

export const shopPicture = (name: string, lift?: number, extra?: T.MeshStandardMaterialParameters) =>
  pictureMaterial(files, name, lift, extra)
