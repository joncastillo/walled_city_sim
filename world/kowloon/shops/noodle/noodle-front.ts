//<repair-shutter
import { shutterWear } from './shutter-wear'
//repair-shutter>
import { sections } from '../shared/said'
import * as T from 'three'
import { repairDoor, workshop } from '../shared/workshop-plan'
import { frontDressing } from './front-dressing'
import { gatePaint } from '../../../../materials/shop-metal'
import { aged } from '../../../../materials/oxidation'
import { box, rod, wire } from '../../../../engine/objects'

// The folding gate stands drawn a little way out: the gap between its uprights and the lead post's place.
const fold=.052, lead=-3.02+5*fold+.03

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
    const z=-3.02+i*fold
    box(g,[.937,1.035,z],[.056,2.01,.014],gate)
    if(!i) continue
    for(let j=0;j<5;j++) for(const sign of [-1,1]){
      const h=.243+j*.396
      const x=.936+sign*.037
      rod(g,[x,h-sign*.197,z-fold],[x,h+sign*.197,z],.0075,sign>0?'#8f8672':'#6f6858',6)
    }
  }
  box(g,[.938,1.033,lead],[.079,2.01,.051],gate)
  for(let j=0;j<5;j++)
    rod(g,[.884,.243+j*.396,lead],[.9,.243+j*.396,lead],.012,steel,8)
  rod(g,[.877,.94,lead+.005],[.877,1.16,lead+.005],.014,steel)
  for(const y of [.94,1.16]) rod(g,[.877,y,lead+.005],[.94,y,lead+.005],.012,steel)
  gateIron(g,gate,steel)
  said('shop-noodle-gate')
  const pane=new T.MeshPhongMaterial({color:'#b6c5ab',opacity:.16,transparent:true,depthWrite:false})
  box(g,[1.03,1.53,-1.3],[.008,1.22,1.414],pane)
  box(g,[1.03,1.53,-3.53],[.008,1.22,.84],pane)
  joinery(g,steel)
  frontDressing(g)
  said('shop-noodle-front')
  shutterUp(g)
  said('shop-repair-shutter')
}

// Running gear of the folding gate, gathered open: rollers in the head track, rivets through every crossing,
// foot shoes on the floor rail, the pull handle's hasp and a padlock hung on it.
function gateIron(g:T.Group,gate:T.Material,steel:string) {
  const bright='#9a9488', dark='#2e2a25', brass='#8d7436'
  // Both tracks sit clear of the head and floor rails, a little short of their ends.
  for(const y of [2.031,.045]) for(const dx of [-.02,.02]) box(g,[.917+dx,y,-2.56],[.007,.028,.984],gate)
  for(let i=0;i<=5;i++){
    const z=-3.02+i*fold
    rod(g,[.903,2.028,z],[.931,2.028,z],.012,dark,12)
    box(g,[.917,.04,z],[.044,.026,.017],dark)
    // Each upright is a pressed channel: two lips stand proud of its face.
    // The last upright laps the lead post, so it takes no lips.
    if(i<5) for(const dz of [-.006,.006]) box(g,[.907,1.035,z+dz],[.008,1.94,.003],steel)
    if(!i) continue
    for(let j=0;j<5;j++){
      const h=.243+j*.396
      rod(g,[.89,h,z-fold/2],[.897,h,z-fold/2],.0065,bright,8)
      for(const end of [-.19,.19]) rod(g,[.891,h+end,z],[.898,h+end,z],.0055,bright,8)
    }
  }
  box(g,[.893,1.24,lead-.002],[.012,.085,.035],gate)
  wire(g,[[.887,1.245,lead-.002],[.862,1.245,lead-.002],[.862,1.222,lead-.002],[.887,1.222,lead-.002]],.0035,bright)
  wire(g,[[.866,1.228,lead-.016],[.866,1.246,lead-.012],[.866,1.246,lead+.008],[.866,1.228,lead+.012]],.0045,bright)
  box(g,[.866,1.204,lead-.002],[.02,.048,.042],brass)
  box(g,[.855,1.2,lead-.002],[.003,.015,.006],dark)
}

// What makes the windows read as joinery: a bullnosed sill and drip rail, a middle rail through the bars,
// iron corner straps, coach screws and the latches that once held the casements.
function joinery(g:T.Group,steel:string) {
  const iron='#3a332c', head='#8b8272'
  for(const [z,length] of [[-1.06,2.08],[-3.53,.9]]){
    rod(g,[.9,.892,z-length/2],[.9,.892,z+length/2],.019,steel,14)
    box(g,[.93,.858,z],[.03,.014,length-.04],iron)
    rod(g,[.956,1.42,z-length/2+.04],[.956,1.42,z+length/2-.04],.011,iron,8)
    box(g,[.955,2.186,z],[.05,.03,length+.02],steel)
  }
  for(const [z,side] of [[-2.06,1],[-.065,-1],[-3.96,1],[-3.1,-1]]){
    for(const [y,up] of [[.945,1],[1.826,-1]]){
      box(g,[.906,y,z+side*.07],[.006,.026,.15],iron)
      box(g,[.906,y+up*.06,z+side*.008],[.006,.14,.026],iron)
      for(const [dy,dz] of [[0,.008],[0,.12],[.11,.008]]) rod(g,[.897,y+up*dy,z+side*dz],[.904,y+up*dy,z+side*dz],.0075,head,8)
    }
    for(const y of [.3,.62]) rod(g,[.9,y+1,z],[.9,y+1.075,z],.01,iron,8)
  }
  for(const z of [-1.33,-3.53]){
    box(g,[.938,1.42,z],[.012,.028,.075],head)
    rod(g,[.93,1.42,z-.02],[.915,1.37,z-.02],.006,head,8)
  }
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
  //<repair-shutter
  shutterWear(g,x,z,half)
  //repair-shutter>
}
const steelBar='#4a4740'
