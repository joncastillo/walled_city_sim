import * as T from 'three'
import { homeY, extension } from '../../../world/kowloon/kwong-ming/workshop/upper/plan'

// A low-resolution transmission on the flat's existing set.
export function receiver(scene: T.Scene) {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 208
  const c = canvas.getContext('2d')!
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const screen = new T.Mesh(new T.PlaneGeometry(.304,.246), new T.MeshBasicMaterial({ map, toneMapped: false }))
  const tv = scene.getObjectByName('kitchen-set')!
  const lamp = scene.getObjectByName('kitchen-lamp')
  let clock = 0
  screen.position.set(-.052,.23,.196)
  tv.add(screen)
  screen.visible = false
  const centre = screen.getWorldPosition(new T.Vector3())
  const normal = screen.getWorldDirection(new T.Vector3())
  const aim = centre.clone().add(new T.Vector3(0,-.06,0))
  let last = -1
  function oval(x:number, y:number, w:number, h:number, color:string) {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(x,y,w,h,0,0,Math.PI*2)
    c.fill()
  }
  function draw(t:number, reveal:boolean) {
    const frame = Math.floor(t*14) + (reveal ? 10000 : 0)
    if (frame === last) return
    last = frame
    const dark = '#08181c', light = '#beffeb'
    c.fillStyle = '#367071'
    c.fillRect(0,0,256,208)
    c.fillStyle = '#82bbb0'
    for (let x=34; x<220; x+=48) c.fillRect(x,24,44,88)
    const open = reveal ? T.MathUtils.smoothstep(t,.65,3.8) : 0
    const breath = Math.sin(t*3)
    oval(128,192,84,63,'#693941')
    oval(128,81,57,69,dark)
    oval(128,87,43,49,'#afc1a9')
    for (let i=-3;i<=3;i++) oval(128+i*12,44,11,18+Math.cos(i*2)*6,dark)
    for (const x of [108,148]) {
      oval(x,80,9,5,dark)
      oval(x,80+open*2,2,2,light)
    }
    const gap = 2+open*(43+breath)
    const width = 13+open*26
    oval(128,103+gap,width+3,gap+3,'#733d48')
    oval(128,103+gap,width,gap,dark)
    if (open > .1) {
      c.save()
      c.clip()
      for (let i=-4;i<=4;i++) {
        const x = 128+i*width/5
        const inset = gap*(1-Math.sqrt(1-(i/5)**2))
        oval(x,104+inset,3.5,6+Math.cos(i)*2,light)
        oval(x,102+gap*2-inset,3,5,light)
      }
      for (const dx of [0,-17,17]) {
        const x = 128+dx
        const y = 151+breath*2+(dx ? 9 : -14)
        oval(x,y+24,12,18,'#527975')
        oval(x,y,10,12,'#87b7ab')
        oval(x,y-7,10,6,dark)
        for (const side of [-3,3]) oval(x+side,y,1.6,1.6,dark)
      }
      const reach = 141-16*Math.sin(t*2)
      c.strokeStyle = light
      c.lineWidth = 4
      c.beginPath()
      c.moveTo(136,153)
      c.lineTo(149,reach)
      c.stroke()
      for (let i=-2;i<=2;i++) oval(149+i*2,reach-3,1,4-Math.abs(i),light)
      c.restore()
    }
    c.fillStyle = light
    c.font = 'bold 16px monospace'
    c.fillText('CH 00',10,19)
    c.fillStyle = '#02161555'
    for (let y=0;y<208;y+=3) c.fillRect(0,y,256,1)
    c.fillStyle = '#d6ffed40'
    c.fillRect(0,frame*4%216-8,256,8)
    for (let i=0;i<900;i++) c.fillRect(Math.random()*256,Math.random()*208,3,1)
    map.needsUpdate = true
  }
  return {
    waiting(dt:number, pos:T.Vector3, home:boolean) {
      const nearby = home && Math.abs(pos.y-homeY) < .35
      clock += dt
      const phase = clock % 5
      const dip = (at:number) => Math.exp(-((phase-at)**2)/.026)
      lamp?.userData.dim(nearby ? 1 - .93*dip(.38) - .82*dip(1.04) : 1)
      return nearby && pos.x < extension[1]-.32
    },
    off() {
      screen.visible = false
      lamp?.userData.dim(1)
    },
    show(camera:T.PerspectiveCamera, t:number, reveal:boolean) {
      screen.visible = true
      lamp?.userData.dim(.14 + .05*Math.sin(t*5))
      draw(t, reveal)
      camera.position.copy(aim).addScaledVector(normal,Math.max(.35,.28/camera.aspect))
      camera.lookAt(aim)
    },
  }
}
