import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { pbrFinish } from '../../../materials/pbr/maps'

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

// Map the shared 0.3 m resin tile at true scale from each part's final shape.
function tileUV(geometry: T.BufferGeometry) {
  const { position: at, normal, uv } = geometry.attributes
  for (let i = 0; i < at.count; i++) {
    const nx = Math.abs(normal.getX(i)), ny = Math.abs(normal.getY(i)), nz = Math.abs(normal.getZ(i))
    const [a, b] = nx >= ny && nx >= nz ? [at.getY(i), at.getZ(i)] : ny >= nz ? [at.getX(i), at.getZ(i)] : [at.getX(i), at.getY(i)]
    uv.setXY(i, a / .3, b / .3)
  }
}

export function plasticChair(color='#61847b') {
  const group=new T.Group()
  const resin=pbrFinish(maps,'prop-plastic-chair',{color,key:color,envMapIntensity:.4})
  function piece(w:number,h:number,d:number,x:number,y:number,z:number,r:number) {
    const part=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,r),resin)
    part.position.set(x,y,z)
    group.add(part)
    return part
  }
  const seat=piece(.454,.047,.421,0,.422,0,.022)
  const p=seat.geometry.attributes.position
  for(let i=0;i<p.count;i++)
    p.setY(i,p.getY(i)-.016*Math.cos(p.getX(i)*6.8)*Math.cos(p.getZ(i)*7))
  seat.geometry.computeVertexNormals()
  for(const side of [-1,1]){
    for(const end of [-1,1]){
      const leg=piece(.048,.416,.046,side*.182,.207,end*.164,.011)
      leg.rotation.z=side*.12
      leg.rotation.x=-end*.14
      const v=leg.geometry.attributes.position
      for(let i=0;i<v.count;i++){
        const scale=1+v.getY(i)*1.15
        v.setX(i,v.getX(i)*scale)
        v.setZ(i,v.getZ(i)*scale)
      }
      leg.geometry.computeVertexNormals()
    }
    piece(.043,.404,.042,side*.204,.608,-.198,.013).rotation.x=-.139
  }
  for(let j=-3;j<=3;j++){
    const slat=piece(.039,.304,.018,j*.05,.597,-.221+.003*j*j,.009)
    slat.rotation.x=-.138
    slat.rotation.y=-.11*j
  }
  const rim=piece(.45,.105,.044,0,.774,-.255,.02)
  const v=rim.geometry.attributes.position
  for(let i=0;i<v.count;i++){
    const t=v.getX(i)/.225
    v.setZ(i,v.getZ(i)+.036*t*t)
    v.setY(i,v.getY(i)-.023*t*t)
  }
  rim.geometry.computeVertexNormals()
  group.traverse(part=>{ if(part instanceof T.Mesh) tileUV(part.geometry) })
  return group
}
