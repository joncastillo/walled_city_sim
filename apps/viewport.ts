import type { WebGLRenderer, PerspectiveCamera } from 'three'

export function fitViewport(renderer:WebGLRenderer,camera:PerspectiveCamera,mobile:boolean){
  const canvas=renderer.domElement
  const resize=()=>{
    const w=canvas.clientWidth, h=canvas.clientHeight
    if(!w || !h)return
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    renderer.setDrawingBufferSize(w,h,Math.min(devicePixelRatio,mobile?1:1.75))
  }
  new ResizeObserver(resize).observe(canvas)
  window.addEventListener('resize',resize)
  window.visualViewport?.addEventListener('resize',resize)
  resize()
  const toggle=document.querySelector<HTMLButtonElement>('#controls-toggle')!
  // On a desktop the panel starts open, on a phone it starts closed. Either can be hidden.
  if(!matchMedia('(pointer: coarse), (max-width: 600px)').matches){
    toggle.setAttribute('aria-expanded','true')
    toggle.textContent='Hide panel'
  }
  toggle.onclick=()=>{
    const open=toggle.getAttribute('aria-expanded')!=='true'
    toggle.setAttribute('aria-expanded',String(open))
    toggle.textContent=open?(matchMedia('(pointer: coarse), (max-width: 600px)').matches?'Close':'Hide panel'):'Controls'
  }
}
