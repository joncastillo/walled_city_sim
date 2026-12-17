import * as T from 'three'
import { box, rod, wire } from '../../../engine/objects'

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

function shower(g:T.Group){
  const x=-1.02
  rod(g,[0,0,.025],[0,.902,.025],.012,pipe)
  wire(g,[[0,.902,.025],[0,.947,.025],[0,.965,.144],[0,.932,.144]],.012,pipe)
  rod(g,[-.054,.888,.025],[.054,.888,.025],.009,'#494b44')
  rod(g,[0,.405,.025],[x,.405,.025],.012,pipe)
  rod(g,[x,.393,.025],[x,1.825,.025],.012,pipe)
  wire(g,[[x,1.825,.025],[x,1.866,.025],[x,1.905,.17],[x,1.878,.204]],.012,pipe)
  rod(g,[x,.96,0],[x,.96,.103],.023,pipe)
  rod(g,[x-.067,.96,.103],[x+.067,.96,.103],.01,'#8f4632')
  rod(g,[x,1.88,.20],[x,1.857,.222],.06,'#a2997f',18)
  rod(g,[x,1.857,.222],[x,1.85,.229],.052,'#a69982',18)
  for(let i=0;i<17;i++){
    const a=i*2.4, radius=.01*Math.sqrt(i)
    const px=x+radius*Math.cos(a), offset=radius*Math.sin(a)*Math.SQRT1_2
    rod(g,[px,1.852+offset,.227+offset],[px,1.848+offset,.231+offset],.003,'#413b2f',5)
  }
  for(const y of [.66,1.62]){
    rod(g,[x,y,0],[x,y,.025],.019,pipe)
    rod(g,[x,y-.013,.025],[x,y+.013,.025],.016,'#554939')
  }
}

export function washCorner(parent:T.Group,at:[number,number,number],yaw:number,
  mode:'carried'|'shower'|'existing'){
  const g=new T.Group()
  parent.add(g)
  g.position.set(...at)
  g.rotation.y=yaw
  if(mode!=='existing') basin(g)
  if(mode==='shower') shower(g)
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
