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
  const button=document.querySelector<HTMLButtonElement>('#bounce')
  const isolate=document.querySelector<HTMLButtonElement>('#isolate')
  if(!button || !isolate)return
  const surface:T.Mesh=floor
  const reflection=floor.parent?.getObjectByName('pavement-reflection')
  const debug=new T.MeshBasicMaterial({map,fog:false})
  let isolated=params.get('isolate')==='1'
  const update=()=>{
    const enabled=material.lightMapIntensity>0
    debug.color.setScalar(enabled?1:0)
    surface.material=isolated?debug:material
    if(reflection)reflection.visible=!isolated
    isolate.setAttribute('aria-pressed',String(isolated))
    isolate.textContent=isolated?'Restore floor':'Isolate bounce'
    button.setAttribute('aria-pressed',String(enabled))
    button.textContent='G  Bounce '+(enabled?'on':'off')
  }
  function toggle(){
    material.lightMapIntensity=1-material.lightMapIntensity
    update()
  }
  isolate.hidden=false
  isolate.onclick=()=>{
    isolated=!isolated
    update()
  }
  button.hidden=false
  update()
  button.onclick=toggle
  window.addEventListener('keydown',event=>{
    if(event.repeat || event.ctrlKey || event.metaKey || event.altKey)return
    if(event.code==='KeyG' || event.key?.toLowerCase()==='g')toggle()
  })
}
