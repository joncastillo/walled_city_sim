import * as T from 'three'
import { box, glow, light, rod } from '../../../../../engine/objects'
import { reclaimed } from '../../../../../materials/reclaimed'
import { roomBack, roomFront, rowStart } from './households'

export function barSeating(g:T.Group,scene:T.Scene,y:number,floor:T.Material,wall:T.Material) {
  const left=-16.42, width=rowStart-left, mid=left+width/2
  const wood=reclaimed(3)
  box(g,[mid,y-.08,2.215],[width,.16,4.35],floor)
  box(g,[mid,y+2.48,2.215],[width,.16,4.35],wall)
  box(g,[left-.06,y+1.2,2.215],[.12,2.4,4.35],wall)
  box(g,[mid,y+1.2,roomBack+.07],[width,2.4,.14],wall)
  box(g,[rowStart+.07,y+1.2,(.06+roomFront)/2],[.14,2.4,.06-roomFront],wall)
  for(const [i,x] of [-15.55,-13.72].entries()){
    const vinyl=i?'#6c3829':'#54302a'
    box(g,[x,y+.22,3.97],[1.61,.44,.73],wood)
    box(g,[x,y+.48,3.94],[1.59,.094,.651],vinyl)
    box(g,[x,y+.82,4.24],[1.62,.65,.139],vinyl).rotation.x=.085
    rod(g,[x,y,3.05],[x,y+.71,3.05],.046,'#39352c')
    box(g,[x,y+.739,3.05],[1.26,.058,.68],wood)
    for(const dx of [-.41,.38]){
      rod(g,[x+dx,y+.77,3.14],[x+dx,y+.91,3.14],.038,'#bf9f6b',12)
      rod(g,[x+dx,y,2.29],[x+dx,y+.423,2.29],.044,'#392e28')
      rod(g,[x+dx,y+.419,2.29],[x+dx,y+.51,2.29],.19,vinyl,18)
    }
    rod(g,[x,y+2.4,3.04],[x,y+1.91,3.04],.009,'#302722')
    rod(g,[x,y+1.82,3.04],[x,y+1.92,3.04],.114,glow('#ffcd85',1.8))
    light(scene,[x,y+1.75,3.04],'#ffae66',3.6,3.2)
  }
}
