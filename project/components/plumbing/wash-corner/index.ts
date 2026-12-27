import * as T from 'three'
import { box, rod, wire } from '../../../../engine/objects'
import { galvanised, showerRose, valveWheel } from '../wet-kit'

const pipe='#807765'
const bowl=new T.LatheGeometry([
  new T.Vector2(.017,-.136),new T.Vector2(.111,-.122),
  new T.Vector2(.197,-.072),new T.Vector2(.222,0),
  new T.Vector2(.218,.009),new T.Vector2(.202,.009),
  new T.Vector2(.182,-.053),new T.Vector2(.11,-.098),new T.Vector2(.016,-.116)
],32)
const ceramic=new T.MeshStandardMaterial({color:'#c8c0a6',roughness:.32})

function basin(g:T.Group){
  const sink=new T.Mesh(bowl.clone(),ceramic)
  sink.position.set(0,.808,.151)
  sink.scale.z=.65
  g.add(sink)
  box(g,[0,.778,.037],[.36,.056,.078],ceramic)
  rod(g,[0,.672,.151],[0,.695,.151],.019,'#453e35')
  wire(g,[[0,.68,.151],[0,.534,.151],[0,.52,.104],[0,.579,.063],[0,.579,0]],.016,pipe)
  for(const x of [-.123,.123]) rod(g,[x,.58,0],[x,.692,.145],.012,pipe)
}

function shower(g:T.Group,x:number){
  const zinc=galvanised()
  rod(g,[0,0,.025],[0,.902,.025],.012,zinc,12)
  wire(g,[[0,.902,.025],[0,.947,.025],[0,.965,.144],[0,.932,.144]],.012,'#8d897c')
  rod(g,[-.054,.888,.025],[.054,.888,.025],.009,zinc,10)
  rod(g,[0,.405,.025],[x,.405,.025],.012,zinc,12)
  rod(g,[x,.393,.025],[x,1.905,.025],.012,zinc,12)
  rod(g,[x,1.905,.025],[x,1.89,.2],.012,zinc,12)
  // Elbows and unions.
  for(const [px,y] of [[0,.405],[x,.405],[x,1.905]]) rod(g,[px,y-.02,.025],[px,y+.02,.025],.019,zinc,12)
  const rose=showerRose()
  rose.position.set(x,1.888,.2)
  rose.rotation.x=-.45
  g.add(rose)
  const wheel=valveWheel()
  wheel.position.set(x,.96,.025)
  g.add(wheel)
  for(const y of [.66,1.62]){
    rod(g,[x,y,0],[x,y,.025],.008,zinc,8)
    rod(g,[x,y-.01,.025],[x,y+.01,.025],.018,zinc,12)
  }
}

export function washCorner(parent:T.Group,at:[number,number,number],yaw:number,
  mode:'carried'|'shower', showerOffset=-1.02){
  const g=new T.Group()
  parent.add(g)
  g.position.set(...at)
  g.rotation.y=yaw
  basin(g)
  if(mode==='shower') shower(g,showerOffset)
  const plastic=mode==='carried'?'#7e9f94':'#c19579'
  box(g,[0,1.228,.018],[.39,.105,.025],plastic)
  box(g,[0,1.21,.071],[.39,.014,.141],plastic)
  box(g,[0,1.23,.137],[.39,.037,.011],plastic)
  box(g,[-.104,1.236,.08],[.113,.036,.063],'#d2be8f').rotation.y=.14
  for(const [x,h,tint] of [[.029,.164,'#d7cbac'],[.122,.209,'#548c83']] as const){
    rod(g,[x,1.217,.08],[x,1.217+h,.08],.037,tint,16)
    rod(g,[x,1.258,.08],[x,1.321,.08],.038,x<.1?'#a65d47':'#d6c89f',16)
    rod(g,[x,1.217+h,.08],[x,1.244+h,.08],.021,'#673a32')
  }
}
