import { sections } from './said'
import * as T from 'three'
import { noodleBay, stallWall } from './plan'
import { gatePaint } from '../../../../materials/shop-metal'
import { aged } from '../../../../materials/oxidation'
import { box, rod } from '../../../../engine/objects'

export function noodleFront(g:T.Group,tile:T.Material,wall:T.Material,steel:string) {
  const {inner,north,south,jamb,thickness}=noodleBay
  const edge=jamb+thickness
  const said=sections(g)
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
  said('shop-noodle-front')
  const gate=gatePaint()
  // A solid pier gives each business its own narrow doorway.
  box(g,[1.07,1.075,stallWall],[.2,2.15,.24],tile)
  box(g,[.952,1.12,stallWall],[.05,2.24,.256],wall)
  box(g,[.917,2.081,-2.47],[.094,.068,.8],gate)
  box(g,[.936,.021,-2.47],[.056,.016,.79],steel)
  shutterUp(g)
  said('shop-repair-shutter')
  for(let i=0;i<=5;i++){
    const z=-2.855+i*.024
    box(g,[.937,1.035,z],[.056,2.01,.014],gate)
    if(!i) continue
    for(let j=0;j<5;j++) for(const sign of [-1,1]){
      const h=.243+j*.396
      const x=.936+sign*.037
      rod(g,[x,h-sign*.197,z-.024],[x,h+sign*.197,z],.008,'#b7a88b',6)
    }
  }
  box(g,[.938,1.033,-2.7],[.079,2.01,.051],gate)
  for(let j=0;j<5;j++)
    rod(g,[.884,.243+j*.396,-2.7],[.9,.243+j*.396,-2.7],.012,steel,8)
  rod(g,[.877,.94,-2.695],[.877,1.16,-2.695],.014,steel)
  for(const y of [.94,1.16]) rod(g,[.877,y,-2.695],[.94,y,-2.695],.012,steel)
  said('shop-noodle-gate')
  const pane=new T.MeshPhongMaterial({color:'#b6c5ab',opacity:.16,transparent:true,depthWrite:false})
  box(g,[1.03,1.53,-1.3],[.008,1.22,1.414],pane)
  said('shop-noodle-front')
}

// The repair stall has a roller shutter wound up above its own opening.
function shutterUp(g:T.Group) {
  const iron=aged('#5d6b63'), z=-3.5
  for(const end of [-1,1]) box(g,[.94,1.04,z+end*.37],[.05,2.08,.035],iron)
  rod(g,[.93,2.1,z-.375],[.93,2.1,z+.375],.075,iron,18)
  for(let i=0;i<3;i++) box(g,[.935,2.015-i*.052,z],[.016,.044,.7],iron)
  box(g,[.935,1.882,z],[.036,.026,.712],steelBar)
  rod(g,[.91,1.87,z],[.91,1.79,z],.007,steelBar,8)
}
const steelBar='#4a4740'
