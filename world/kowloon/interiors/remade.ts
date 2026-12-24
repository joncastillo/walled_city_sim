// Things modelled afresh with their own finishes, fittings and wear, under the names the room modules use. They take
// the place of the older prop of the same name and are given nothing further when stood.
import type * as T from 'three'
import { brushWheel } from '../../../components/props/brush-works/wheel'

export const remade: Record<string, (seed: number) => T.Object3D> = {
  brushwheel: brushWheel,
}
