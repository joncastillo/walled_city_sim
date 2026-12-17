import * as T from 'three'

export function bounceControls(floor:T.Mesh<T.PlaneGeometry,T.MeshStandardMaterial>,
  setBounce:(amount:number)=>void){
  const params=new URLSearchParams(location.search)
  const material=floor.material
  const map=material.lightMap
  const button=document.querySelector<HTMLButtonElement>('#bounce')
  const isolate=document.querySelector<HTMLButtonElement>('#isolate')
  if(!button || !isolate)return
  const surface:T.Mesh=floor
  const reflection=floor.parent?.getObjectByName('pavement-reflection')
  const debug=new T.MeshBasicMaterial({map,fog:false})
  let isolated=params.get('isolate')==='1'
  const update=()=>{
    const enabled=material.lightMapIntensity>0
    setBounce(material.lightMapIntensity)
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
