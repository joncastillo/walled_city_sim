// The 7/F clinic's own furnishings (world/kowloon/buildings/mei-building/rooms/clinic). Each stands in the place and
// frame of a simpler drawn prop: back to -Z on the wall at z 0, floor at y 0.
import type * as T from 'three'
import { cabinet } from './cabinet'
import { chart } from './chart'
import { coat } from './coat'
import { coil } from './coil'
import { drip, spareDrip } from './drip'
import { fan } from './fan'
import { shelf } from './shelf'

export const surgeryProps: Record<string, () => T.Object3D> = {
  surgshelf: shelf,
  surgcab: cabinet,
  surgchart: chart,
  surgfan: fan,
  surgcoat: coat,
  surgcoil: coil,
  surgdrip: drip,
  surgdripspare: spareDrip,
}
