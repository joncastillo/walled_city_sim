import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { lighting, initial, type Setup } from './lighting'
import { dispose, type Side, type Pair, type Vec } from './models'

export type Mode = 'before' | 'after' | 'pair' | 'wipe'
const positions: Record<string,Vec> = {
  hero:[.76,.36,1.65], front:[0,0,1], side:[1,0,0], top:[0,1,.000001], close:[.52,.12,1],
}

export class Stage {
  private scene = new T.Scene()
  private renderer: T.WebGLRenderer
  private camera = new T.PerspectiveCamera()
  private orbit: OrbitControls
  private rig: ReturnType<typeof lighting>
  private box = new T.Box3()
  private radius = 1
  private frame = 0
  private locked = false
  private dirty = false
  state = initial()
  pair?: Pair
  mode: Mode = 'pair'
  split = .5
  pitch = .1
  changed = () => {}

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new T.WebGLRenderer({canvas, antialias:true, preserveDrawingBuffer:true})
    this.renderer.toneMapping=T.ACESFilmicToneMapping
    this.renderer.setScissorTest(true)
    this.scene.background=new T.Color('#31383d')
    this.rig=lighting(this.scene,this.renderer)
    this.orbit = new OrbitControls(this.camera,canvas)
    this.orbit.addEventListener('change', () => {
      if (this.locked) return
      this.state.eye = this.camera.position.toArray()
      this.state.at = this.orbit.target.toArray()
      this.schedule()
    })
    new ResizeObserver(() => this.schedule()).observe(canvas)
  }

  setPair(next: Pair, fit=true) {
    if (this.pair) for (const old of [this.pair.before,this.pair.after]) {
      if (!old || old===next.before || old===next.after) continue
      old.root.removeFromParent()
      dispose(old)
    }
    this.pair=next
    this.box.makeEmpty()
    for (const model of [next.before,next.after]) if (model) {
      this.scene.add(model.root)
      this.box.expandByPoint(new T.Vector3(...model.info.min))
      this.box.expandByPoint(new T.Vector3(...model.info.max))
    }
    this.radius=this.box.getBoundingSphere(new T.Sphere()).radius
    this.pitch=this.rig.place(this.box,this.radius)
    this.orbit.minDistance=this.radius*.015
    this.orbit.maxDistance=this.radius*40
    this.mode=next.before ? 'pair' : 'after'
    if (fit) this.view('hero')
    else this.schedule()
  }

  view(key: string) {
    const at=this.box.getCenter(new T.Vector3())
    const direction = new T.Vector3(...positions[key]).normalize()
    const dist=this.radius*(key==='close'?1.9:3.48)
    this.restore({...this.state,at:at.toArray(),eye:direction.multiplyScalar(dist).add(at).toArray(),fov:36})
  }

  restore(state: Setup) {
    this.state=structuredClone(state)
    this.locked=true
    this.camera.position.fromArray(state.eye)
    this.orbit.target.fromArray(state.at)
    this.orbit.update()
    this.locked=false
    this.schedule()
  }

  private render(width: number, height: number, mode: Mode, settings: Setup) {
    if (!this.pair || width<2 || height<2) return
    const r=this.renderer, c=this.camera
    if (this.canvas.width!==width || this.canvas.height!==height) r.setSize(width,height,false)
    c.position.fromArray(settings.eye)
    c.lookAt(...settings.at)
    c.fov=settings.fov
    c.near=this.radius*.001
    c.far=this.radius*120
    this.rig.apply(settings,this.radius,c)
    const cut = Math.round(width*(mode==='wipe' ? this.split : .5))
    const draw=(side:Side,l:number,w:number) => {
      const model=this.pair![side]
      if (!model || w<=0) return
      this.pair!.after.root.visible=side==='after'
      if (this.pair!.before) this.pair!.before.root.visible=side==='before'
      const size = mode==='pair'?w:width
      c.aspect=size/height
      // Keep a square of the original frame visible on narrow split screens.
      const radians=settings.fov*Math.PI/360
      c.fov=2*Math.atan(Math.tan(radians)/Math.min(1,c.aspect))*180/Math.PI
      c.updateProjectionMatrix()
      r.setViewport(mode==='pair'?l:0,0,size,height)
      r.setScissor(l,0,w,height)
      r.render(this.scene,c)
    }
    if (mode==='before'||mode==='after') draw(mode,0,width)
    else {
      draw('before',0,cut)
      draw('after',cut,width-cut)
    }
  }

  schedule() {
    this.dirty=true
    if (this.frame || this.locked) return
    this.frame=requestAnimationFrame(() => {
      this.frame=0
      if (this.locked || !this.dirty) return
      this.dirty=false
      const scale=Math.min(window.devicePixelRatio,2,2048/this.canvas.clientWidth)
      const w=2*Math.round(this.canvas.clientWidth*scale/2), h=Math.round(this.canvas.clientHeight*scale)
      this.render(w,h,this.mode,this.state)
      this.changed()
    })
  }

  async photographs(views: Record<string,Setup>) {
    if (!this.pair || this.locked) throw Error('Finish loading the model first.')
    this.locked=true
    this.orbit.enabled=false
    const frames: Record<string,Uint8Array>={}
    try {
      for (const [name,state] of Object.entries(views)) {
        for (const side of ['before','after'] as const) {
          if (!this.pair[side]) continue
          this.render(1920,1080,side,state)
          const blob = await new Promise<Blob>((resolve,reject) =>
            this.canvas.toBlob(b => b ? resolve(b) : reject(Error('No camera image.')), 'image/png'))
          frames[side+'-'+name+'.png']=new Uint8Array(await blob.arrayBuffer())
        }
      }
      return frames
    } finally {
      this.orbit.enabled=true
      this.locked=false
      this.restore(this.state)
    }
  }
}
