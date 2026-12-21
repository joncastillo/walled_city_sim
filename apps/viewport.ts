import type { WebGLRenderer, PerspectiveCamera } from 'three'

export function fitViewport(renderer:WebGLRenderer,camera:PerspectiveCamera,mobile:boolean, onResize?: () => void, ratio?: number){
  const canvas=renderer.domElement
  const resize=()=>{
    const w=canvas.clientWidth, h=canvas.clientHeight
    if(!w || !h)return
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    renderer.setDrawingBufferSize(w,h,ratio ?? Math.min(devicePixelRatio,mobile?1:1.75))
    onResize?.()
  }
  new ResizeObserver(resize).observe(canvas)
  window.addEventListener('resize',resize)
  window.visualViewport?.addEventListener('resize',resize)
  resize()
}
