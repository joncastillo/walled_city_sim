import { sections } from './said'
import { washCorner } from '../../../../components/plumbing/wash-corner'
import { washTile } from '../../../../components/plumbing/wash-corner/tile'
import { exhaustFan } from '../../../../components/household/exhaust-fan'
import * as T from 'three'
import { box, random } from '../../../../engine/objects'
import { enamel } from '../../../../components/signs/enamel'
import { squatPan, washBucket } from './washroom'
import { tag } from '../../../../engine/tag'

export function sharedToilet(parent:T.Group, plaster:T.Material, x:number,y:number,z:number,door:string) {
  const g=new T.Group()
  g.position.z=z+1.1
  parent.add(g)
  const said=sections(g)
  for (const z of [-2.05,-.15]) box(g,[x+.79,y+1.2,z],[1.58,2.4,.1],plaster)
  for (const h of [-.075,2.475]) box(g,[x+.79,y+h,-1.1],[1.58,.15,2],plaster)
  box(g,[x+1.63,y+1.2,-1.1],[.1,2.4,2],plaster)
  for(const z of [-1.79,-.41]) box(g,[x+.063,y+1.2,z],[.126,2.4,.42],plaster)
  box(g,[x+.063,y+2.23,-1.1],[.126,.34,.96],plaster)
  box(g,[x+.55,y+1,-1.54],[.82,1.99,.04],door)
  said('shop-common-toilet')
  const label = enamel('\u516c\u5ec1',.53,.198,'#f5f0dc','#304638',.47)
  label.rotation.y = -Math.PI/2
  label.position.set(x-.022,y+2.22,-1.1)
  g.add(label)
  said('shop-toilet-sign')
  exhaustFan(g,[x+1.58,y+1.985,-1.15],-Math.PI/2,.1,Math.round(y))
  said('shop-exhaust-fan')
  box(g,[x+.853,y+.003,-1.1],[1.454,.006,1.8],washTile(1.45,1.8,true))
  box(g,[x+1.574,y+.812,-1.1],[.012,1.62,1.8],washTile(1.8,1.62))
  for(const side of [-1.994,-.206])
    box(g,[x+.847,y+.812,side],[1.442,1.62,.012],washTile(1.44,1.62))
  said('shop-common-toilet')
  washCorner(g,[x+1.568,y,-.57],-Math.PI/2,y<6?'shower':'carried')
  said('shop-shower')
  const pan = new T.Group()
  pan.position.set(x+1.18,y,-1.09)
  squatPan(pan,0,0)
  washBucket(g,x+1.29,y,-.435)
  if(y===0) groundPanMarks(pan)
  g.add(tag(pan,'shop-squat-pan'))
}

function groundPanMarks(pan:T.Group){
  const r=random(319)
  const stain=new T.MeshLambertMaterial({color:'#52341f',transparent:true,opacity:.74,depthWrite:false})
  for(const [x,z,y] of [[.243,.104,.019],[.308,.139,.007]]){
    for(let i=0;i<8;i++){
      const spot=new T.Mesh(new T.CircleGeometry(i===0?.015:.002+r()*.005,7),stain)
      spot.position.set(x+.044*(r()-.5),y,z+.081*(r()-.5))
      spot.rotation.set(-Math.PI/2,0,r()*Math.PI)
      spot.scale.x=.55+.44*r()
      pan.add(spot)
    }
  }
}
