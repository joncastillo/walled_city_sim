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
  function draw(t:number) {
    const frame = Math.floor(t*14)
    if (frame === last) return
    last = frame
    const dark = '#08181c', light = '#beffeb'
    c.fillStyle = '#367071'
    c.fillRect(0,0,256,208)
    c.fillStyle = '#82bbb0'
    for (let x=34; x<220; x+=48) c.fillRect(x,24,44,88)
    const lift = T.MathUtils.smoothstep(t,1.4,3.5)
    const head = 92 - 26*lift
    oval(128,151,62,47,dark)
    oval(128,head,36,43,dark)
    oval(128,head-16,39,30,dark)
    for (const x of [114,142]) oval(x,head+5,4,2*lift,light)
    c.fillStyle = '#528283'
    c.fillRect(0,149,256,60)
    for (const x of [25,128,231]) {
      oval(x,156,31,18,dark)
      oval(x,149,32,9,light)
      oval(x,149,28,6,'#416566')
      for (let j=0;j<9;j++) oval(x-20+j*5,148+Math.sin(j)*2,4,2,light)
    }
    c.fillStyle = light
    c.font = 'bold 16px monospace'
    c.fillText('CH 00',10,19)
    c.fillText('+24:00:00',156,19)
    c.fillText('MEI',12,198)
    c.fillText('KIT',112,198)
    c.fillText('MUM',210,198)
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
    show(camera:T.PerspectiveCamera, t:number) {
      screen.visible = true
      lamp?.userData.dim(.14 + .05*Math.sin(t*5))
      draw(t)
      camera.position.copy(aim).addScaledVector(normal,Math.max(.35,.28/camera.aspect))
      camera.lookAt(aim)
    },
  }
}
