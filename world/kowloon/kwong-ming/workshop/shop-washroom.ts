import { washCorner } from '../../../../components/plumbing/wash-corner'
import { exhaustFan } from '../../../../components/household/exhaust-fan'
import * as T from 'three'
import { box, rod } from '../../../../engine/objects'
import { reclaimed } from '../../../../materials/reclaimed'
import { squatPan, washBucket } from './washroom'
import { washstand } from './washstand'

export function shopWashroom(g:T.Group,tile:T.Material,wall:T.Material) {
  box(g,[5.17,1.35,.19],[.1,2.7,.38],wall)
  box(g,[5.17,1.35,1.88],[.1,2.7,1.12],wall)
  box(g,[5.17,2.385,.85],[.1,.63,.94],wall)
  box(g,[5.93,-.06,.92],[1.62,.12,1.68],tile)
  for(const z of [.13,1.71]) box(g,[5.98,1.31,z],[1.52,2.62,.10],tile)
  box(g,[6.79,1.31,.92],[.1,2.62,1.68],tile)
  box(g,[6.03,2.695,.92],[1.62,.15,1.68],wall)
  box(g,[5.69,1.02,.35],[.94,2.04,.043],reclaimed(4))
  rod(g,[6.05,1,.31],[6.05,1,.425],.028,'#695642')
  exhaustFan(g,[6.74,2.06,.89],-Math.PI/2,.10,1)
  squatPan(g,6.34,.695)
  washBucket(g,5.52,0,1.43)
  const stand=new T.Group()
  stand.scale.z=.8
  stand.position.set(5.24,0,-1.48)
  washstand(stand)
  washCorner(g,[6.74,0,1.26],-Math.PI/2,'existing')
  g.add(stand)
}
