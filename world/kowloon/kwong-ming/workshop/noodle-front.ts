import * as T from 'three'
import { noodleBay } from './plan'
import { painted } from '../../../../materials/painted'
import { aged } from '../../../../materials/oxidation'
import { box, rod } from '../../../../engine/objects'

export function noodleFront(g:T.Group,tile:T.Material,wall:T.Material,steel:string) {
  const {inner,north,south,jamb,thickness}=noodleBay
  const edge=jamb+thickness
  const cheek=inner-thickness
  box(g,[(.956+inner)/2,.003,(edge+south)/2],[inner-.956,.018,south-edge],tile)
  box(g,[(1.07+inner)/2,3,(edge+south)/2],[inner-1.07,.12,south-edge],wall)
  box(g,[1.25,1.5,-.595],[.49,3,.16],tile)
  box(g,[(cheek+inner)/2,1.47,(north+jamb)/2],[thickness,3.06,jamb-north],tile)
  box(g,[(1.17+inner)/2,1.47,(jamb+edge)/2],[inner-1.17,3.06,thickness],tile)
  box(g,[1.07,2.74,-2],[.2,1.18,4],wall)
  box(g,[1.07,1.7,-4.24],[.2,3.4,.48],wall)
  box(g,[1.07,1.075,-3.94],[.2,2.15,.12],tile)
  box(g,[1.07,.438,-1.06],[.2,.876,2.12],tile)
  box(g,[1.049,.892,-1.065],[.3,.032,2.11],steel)
  for(const z of [-3.94,-2.06,-.55,-.065])
    box(g,[.952,1.12,z],[.084,2.24,.089],steel)
  for(const y of [.945,1.826,2.14])
    box(g,[.974,y,-1.06],[.062,.035,2.02],steel)
  box(g,[1.07,1.513,-.275],[.196,1.274,.55],wall)
  for(let i=0;i<9;i++)
    rod(g,[.957,.94,-1.9+i*.15],[.957,2.15,-1.9+i*.15],.009,steel,8)
  const gate=painted('gate')
  box(g,[.917,2.081,-3],[.094,.068,1.84],gate)
  box(g,[.936,.021,-3],[.056,.016,1.83],steel)
  for(let i=0;i<=10;i++){
    const z=-3.88+i*.024
    box(g,[.937,1.035,z],[.056,2.01,.014],gate)
    if(!i) continue
    for(let j=0;j<5;j++) for(const sign of [-1,1]){
      const h=.243+j*.396
      const x=.936+sign*.037
      rod(g,[x,h-sign*.197,z-.024],[x,h+sign*.197,z],.008,'#b7a88b',6)
    }
  }
  box(g,[.938,1.033,-3.605],[.079,2.01,.051],gate)
  for(let j=0;j<5;j++)
    rod(g,[.884,.243+j*.396,-3.605],[.9,.243+j*.396,-3.605],.012,steel,8)
  rod(g,[.877,.94,-3.6],[.877,1.16,-3.6],.014,steel)
  for(const y of [.94,1.16]) rod(g,[.877,y,-3.6],[.94,y,-3.6],.012,steel)
  const pane=new T.MeshPhongMaterial({color:'#b6c5ab',opacity:.16,transparent:true,depthWrite:false})
  box(g,[1.03,1.53,-1.3],[.008,1.22,1.414],pane)
}
