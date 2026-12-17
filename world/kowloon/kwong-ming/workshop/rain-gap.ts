import * as T from 'three'
import { box } from '../../../../engine/objects'
import { front } from './home-plan'
import { halfWidth } from './map'

export const rainGap = { west: -.76, east: .76, north: front-.73, south: front-.19 }

export function passageRoof(g: T.Group, left: number, right: number, wall: T.Material) {
  const {west,east,north,south} = rainGap
  function slab(a: number, b: number, c: number, d: number) {
    box(g, [(a+b)/2,3.25,(c+d)/2], [b-a,.14,d-c], wall)
  }
  slab(left,west,front-2*halfWidth,front)
  slab(east,right,front-2*halfWidth,front)
  slab(west,east,front-2*halfWidth,north)
  slab(west,east,south,front)
  box(g,[0,3.152,south+.012],[east-west,.056,.036],'#453b2b')
}
