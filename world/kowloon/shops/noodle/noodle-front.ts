import { sections } from '../../ground/kwong-ming/said'
import * as T from 'three'
import { repairDoor, workshop } from '../../ground/kwong-ming/plan'
import { gatePaint } from '../../../../materials/shop-metal'
import { aged } from '../../../../materials/oxidation'
import { box, rod } from '../../../../engine/objects'

// The lane front of the noodle workshop: a barred window each side of its one doorway.
export function noodleFront(g:T.Group,tile:T.Material,wall:T.Material,steel:string) {
  const {north,south,partition,front}=workshop
  const said=sections(g)
  const deep=(north+south)/2, width=south-north
  box(g,[(.956+front)/2,.003,deep],[front-.956,.018,width],tile)
  box(g,[(1.07+front-.12)/2,3,deep],[front-.12-1.07,.12,width],wall)
  // The strip of wall between the porch ceiling and the lower ceiling of the room.
  box(g,[front-.04,2.8775,deep],[.12,.365,width+.04],wall)
  box(g,[(1.005+front)/2,1.5,south+.08],[front-1.005,3,.16],tile)
  box(g,[(1.17+front)/2,1.5,(partition+north)/2],[front-1.17,3,north-partition],tile)
  box(g,[1.07,2.74,-2],[.2,1.18,4],wall)
  box(g,[1.07,1.7,-4.24],[.2,3.4,.48],wall)
  // South window over the counter, then the north window.
  box(g,[1.07,.438,-1.06],[.2,.876,2.12],tile)
  box(g,[1.049,.892,-1.065],[.3,.032,2.11],steel)
  box(g,[1.07,.438,-3.54],[.2,.876,.92],tile)
  box(g,[1.049,.892,-3.54],[.3,.032,.92],steel)
  for(const z of [-3.96,-3.1,-2.06,-.55,-.065])
    box(g,[.952,1.12,z],[.084,2.24,.089],steel)
  for(const [z,length] of [[-1.06,2.02],[-3.53,.86]])
    for(const y of [.945,1.826,2.14])
      box(g,[.974,y,z],[.062,.035,length],steel)
  box(g,[1.07,1.513,-.275],[.196,1.274,.55],wall)
  for(let i=0;i<9;i++)
    rod(g,[.957,.94,-1.9+i*.15],[.957,2.15,-1.9+i*.15],.009,steel,8)
  for(let i=0;i<4;i++)
    rod(g,[.957,.94,-3.76+i*.15],[.957,2.15,-3.76+i*.15],.009,steel,8)
  said('shop-noodle-front')
  const gate=gatePaint()
  box(g,[.917,2.081,-2.56],[.094,.068,1],gate)
  box(g,[.936,.021,-2.56],[.056,.016,.99],steel)
  for(let i=0;i<=5;i++){
    const z=-3.02+i*.024
    box(g,[.937,1.035,z],[.056,2.01,.014],gate)
    if(!i) continue
    for(let j=0;j<5;j++) for(const sign of [-1,1]){
      const h=.243+j*.396
      const x=.936+sign*.037
      rod(g,[x,h-sign*.197,z-.024],[x,h+sign*.197,z],.008,'#b7a88b',6)
    }
  }
  box(g,[.938,1.033,-2.87],[.079,2.01,.051],gate)
  for(let j=0;j<5;j++)
    rod(g,[.884,.243+j*.396,-2.87],[.9,.243+j*.396,-2.87],.012,steel,8)
  rod(g,[.877,.94,-2.865],[.877,1.16,-2.865],.014,steel)
  for(const y of [.94,1.16]) rod(g,[.877,y,-2.865],[.94,y,-2.865],.012,steel)
  said('shop-noodle-gate')
  const pane=new T.MeshPhongMaterial({color:'#b6c5ab',opacity:.16,transparent:true,depthWrite:false})
  box(g,[1.03,1.53,-1.3],[.008,1.22,1.414],pane)
  box(g,[1.03,1.53,-3.53],[.008,1.22,.84],pane)
  said('shop-noodle-front')
  shutterUp(g)
  said('shop-repair-shutter')
}

// The repair stall has a roller shutter wound up above its own opening, at the back of the bay.
function shutterUp(g:T.Group) {
  const [from,to]=repairDoor, iron=aged('#5d6b63'), z=(from+to)/2, half=(to-from)/2
  const x=1.485
  for(const end of [-1,1]) box(g,[x,1.06,z+end*(half-.02)],[.03,2.04,.035],iron)
  rod(g,[x-.06,2.02,z-half],[x-.06,2.02,z+half],.07,iron,18)
  for(let i=0;i<3;i++) box(g,[x-.055,1.93-i*.052,z],[.016,.044,half*2-.08],iron)
  box(g,[x-.055,1.8,z],[.036,.026,half*2-.06],steelBar)
  rod(g,[x-.08,1.79,z],[x-.08,1.71,z],.007,steelBar,8)
}
const steelBar='#4a4740'
