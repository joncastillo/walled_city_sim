import type { WebGLRenderer, PerspectiveCamera } from 'three'

export function fitViewport(renderer:Pick<WebGLRenderer, 'domElement' | 'setDrawingBufferSize'>,camera:PerspectiveCamera,mobile:boolean, onResize?: () => void, ratio?: number, maxPixels = Infinity){
  const canvas=renderer.domElement
  const resize=()=>{
    const w=canvas.clientWidth, h=canvas.clientHeight
    if(!w || !h)return
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    const requested = ratio ?? Math.min(devicePixelRatio,mobile?1:1.75)
    renderer.setDrawingBufferSize(w,h,Math.min(requested, Math.sqrt(maxPixels / (w*h))))
    onResize?.()
  }
  new ResizeObserver(resize).observe(canvas)
  window.addEventListener('resize',resize)
  window.visualViewport?.addEventListener('resize',resize)
  resize()
  return (next: number, limit = maxPixels) => {
    if (next === ratio && limit === maxPixels) return
    maxPixels = limit
    ratio = next
    resize()
  }
}
