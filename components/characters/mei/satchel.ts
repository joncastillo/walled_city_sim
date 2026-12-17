import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, wire } from '../../../engine/objects'

function cloth(g:T.Group, width:number, height:number, depth:number, y:number, z:number, tint:string) {
  const shape=new RoundedBoxGeometry(width,height,depth,4,Math.min(.048,depth*.45))
  const p=shape.attributes.position
  const dye=new T.Color(tint)
  const colors=[]
  const rand=random(38)
  for(let i=0;i<p.count;i++){
    const x=p.getX(i), h=p.getY(i), d=p.getZ(i)
    const u=2*x/width, v=2*h/height
    const crease=Math.sin(12*u+v*4)*Math.pow(Math.abs(v),4)
    const fray=Math.pow(Math.abs(v*u),3)
    p.setXYZ(i,x*(1-.084*v),h+.008*u*u+.004*u,d+.005*crease-.012*u*u+.007*(1-v*v))
    const c=.88+.23*fray+.06*rand()+.09*crease-.13*v
    colors.push(dye.r*c,dye.g*c,dye.b*c)
  }
  shape.computeVertexNormals()
  shape.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const mesh=new T.Mesh(shape,new T.MeshLambertMaterial({vertexColors:true}))
  mesh.position.set(0,y,z)
  g.add(mesh)
}

export function satchel(torso:T.Group){
  const bag=new T.Group()
  torso.add(bag)
  const trim='#553622'
  for(const s of [-1,1]){
    wire(torso,[[s*.105,.089,.096],[s*.142,.15,.02],[s*.112,.23,-.082],[s*.094,.33,-.079],
      [s*.088,.402,-.012],[s*.087,.344,.104]],.014,trim)
  }
  cloth(bag,.245,.299,.132,.212,.143,'#837151')
  cloth(bag,.215,.105,.062,.136,.205,'#685337')
  cloth(bag,.235,.14,.037,.274,.201,'#a18a5f')
  wire(bag,[[-.041,.348,.116],[-.033,.381,.107],[.035,.384,.1],[.046,.349,.113]],.009,trim)
  wire(bag,[[-.115,.272,.204],[-.11,.22,.213],[0,.207,.224],[.104,.224,.215],[.116,.269,.206]],.003,trim)
  for(const s of [-1,1]){
    const x=s*.075
    wire(bag,[[x,.248,.218],[x,.216,.219],[x,.188,.229],[x,.131,.235]],.009,trim)
    box(bag,[x,.18,.235],[.027,.019,.009],'#c09b5c')
  }
  const patch=box(bag,[.046,.287,.225],[.065,.031,.005],'#cbb992')
  patch.rotation.z=.07
  for(let i=0;i<3;i++)box(bag,[.027+i*.019,.286+i*.001,.229],[.012,.003,.002],trim)
  return bag
}
