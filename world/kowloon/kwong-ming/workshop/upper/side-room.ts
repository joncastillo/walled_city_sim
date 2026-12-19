import * as T from 'three'
import { box } from '../../../../../engine/objects'
import { roomBack, roomFront, rowStart } from './households'

// The empty side room on 2/F. Its floor, ceiling and walls only: no fittings are sourced.
export function sideRoom(g:T.Group,_scene:T.Scene,y:number,floor:T.Material,wall:T.Material) {
  const left=-16.42, width=rowStart-left, mid=left+width/2
}
