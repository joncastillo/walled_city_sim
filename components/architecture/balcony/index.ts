import * as T from 'three'
import { box,random,rod,wire } from '../../../engine/objects'
import { aged } from '../../../materials/oxidation'

export type Household={
  seed:number
  cage:boolean
  awning:boolean
  garments:number
  extension:number
}
const clothes=['#dedbc1','#ddbd95','#cf271d','#27456e','#25444c','#e8dbcd','#f0e7cf','#88645a']

function laundry(g:T.Group,r:()=>number,x:number,y:number,z:number){
  const fabric=clothes[Math.floor(r()*clothes.length)]
  const length=.52+r()*.65
  const shirt=r()>.48
  const geo=new T.PlaneGeometry(.42,length,12,15)
  const pos=geo.attributes.position
  for(let i=0;i<pos.count;i++){
    const u=pos.getX(i),v=pos.getY(i),t=.5-v/length
    const sleeve=shirt&&t<.34?1+.68*Math.sin(t*9):1
    pos.setXYZ(i,u*sleeve,v-length*.5+.018*Math.sin(19*u),.038*Math.sin(33*u+2*t)+.08*t*t)
  }
  geo.computeVertexNormals()
  const cloth=new T.Mesh(geo,new T.MeshLambertMaterial({color:fabric,side:T.DoubleSide}))
  cloth.position.set(x,y,z)
  g.add(cloth)
  for(const offset of [-.16,.16])box(g,[x+offset,y,z],[.026,.095,.036],'#674622')
}

// One bay is 3.4 m wide. The slab faces local +Z.
export function balcony(g:T.Group,h:Household,finish:T.Material){
  const r=random(h.seed), metal=aged(r()>.45?'#37695d':'#64594d')
  const d=h.extension
  box(g,[0,1.45,-.16],[3.4,2.9,.32],finish)
  box(g,[0,1.54,.02],[2.83,2.07,.08],'#1d211e')
  const open=Math.floor(r()*4)
  for(let j=0;j<4;j++){
    const x=(j-1.5)*.69
    if(j!==open){
      box(g,[x,1.55,.082],[.67,1.94,.055],['#484b42','#293c3f','#bbab87','#655346'][Math.floor(r()*4)])
      box(g,[x,1.62,.134],[.66,.042,.04],metal)
    }
    box(g,[x-.345,1.54,.13],[.041,2,.065],metal)
  }
  box(g,[0,.08,d*.5],[3.4,.16,d+.23],finish)
  for(const x of [-1.55,1.55])
    rod(g,[x,.13,d],[x,2.84,d],.036,metal)
  const height=h.cage?2.83:1.05
  for(let j=0;j<=19;j++){
    const x=-1.52+j*.16
    box(g,[x,height*.5,d],[.023,height,.023],metal)
  }
  for(const y of h.cage?[.21,1,1.11,2.13,2.72]:[.21,1])
    box(g,[0,y,d],[3.15,.052,.045],metal)
  if(h.awning) {
    const cover=box(g,[0,2.65,d*.68],[3.28,.067,d*1.6],aged('#746d54'))
    cover.rotation.x=.14
  }
  if(h.garments){
    for(const x of [-1.31,1.31])rod(g,[x,1.24,.08],[x,1.91,d+.92],.025,'#9b8256')
    rod(g,[-1.37,1.85,d+.78],[1.37,1.85,d+.78],.017,metal)
    for(let i=0;i<h.garments;i++)laundry(g,r,-1.06+i*.55,1.85,d+.78)
  }
  if(r()<.6){
    box(g,[.96,.62,d-.22],[.88,.57,.44],'#beb89f')
    for(let i=0;i<9;i++)box(g,[.96,.42+i*.05,d+.01],[.74,.018,.026],'#514d41')
  }
  for(let j=0;j<3;j++){
    if(r()<.42)continue
    const x=-1.27+j*.33
    rod(g,[x,.18,d-.15],[x,.43,d-.15],.128,'#83462e')
    for(let i=0;i<5;i++)
      rod(g,[x,.43,d-.15],[x+r()*.32-.16,.51+r()*.36,d-r()*.29],.043,'#486134',5)
  }
  wire(g,[[-1.67,2.68,d],[.16,2.2+r()*.43,d+.18],[1.67,2.66,d]],.013)
}
