import * as T from 'three'
import url from './pavement.png?url'

export function pavementLight(floor:T.Mesh<T.PlaneGeometry,T.MeshStandardMaterial>){
  const params=new URLSearchParams(location.search)
  if(params.get('neon')==='off' || params.get('bake')==='off') return
  const map=new T.TextureLoader().load(url)
  map.colorSpace=T.SRGBColorSpace
  map.channel=1
  const position=floor.geometry.attributes.position
  const coords=new T.BufferAttribute(new Float32Array(position.count*2),2)
  for(let i=0;i<position.count;i++){
    const z=floor.position.z-position.getY(i)
    coords.setXY(i,.5+position.getX(i)/3,.5-z/14)
  }
  floor.geometry.setAttribute('uv1',coords)
  const material=floor.material
  material.lightMap=map
  material.lightMapIntensity=params.get('bounce')==='off'?0:1
  window.addEventListener('keydown',event=>{
    if(event.code==='KeyG' && !event.repeat && !event.ctrlKey && !event.metaKey)
      material.lightMapIntensity=1-material.lightMapIntensity
  })
}
