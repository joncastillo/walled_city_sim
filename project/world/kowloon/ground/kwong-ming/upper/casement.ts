import { tag } from '../../../../../../engine/tag'
import * as T from 'three'
import { box, rod } from '../../../../../../engine/objects'
import { hangingCloth } from '../../../../../components/household/clothesline'

export function casements(scene:T.Scene,glass:T.Material,x:number,y:number,z:number,w:number,h:number) {
  const poles = new T.Group()
  poles.position.z = z
  const leaves:T.Group[] = []
  const pitch = w/5
  for (const i of [-1,1]) {
    const center = x+i*pitch
    const leaf = new T.Group()
    const dx = (pitch-.055)/2
    leaf.position.set(center-dx,y-h/4,z)
    const frame = '#586556'
    for (const end of [-1,1]) {
      box(leaf,[dx+end*dx,0,0],[.019,h/2-.053,.031],frame)
      box(leaf,[dx,end*(h/4-.035),0],[2*dx,.019,.031],frame)
    }
    const pane = new T.Mesh(new T.PlaneGeometry(dx*2,h/2-.07),glass)
    const uv = pane.geometry.attributes.uv
    for (let k=0;k<uv.count;k++) uv.setXY(k,(2+i+uv.getX(k))/5,uv.getY(k)/2)
    pane.position.x=dx
    leaf.add(pane)
    tag(leaf, 'home-casement')
    leaves.push(leaf)
    const bamboo = new T.Group()
    bamboo.position.set(center,y-h/2+.093,0)
    bamboo.rotation.y = -Math.PI/2
    poles.add(tag(bamboo, 'home-bamboo-poles'))
    rod(bamboo,[-.23,0,0],[1.58,0,0],.019,'#ac8656')
    for (const node of [-.15,.18,.56,.96,1.34])
      rod(bamboo,[node,0,0],[node+.023,0,0],.022,'#866332')
    for (const s of [-1,1]) box(bamboo,[s*.113,-.044,0],[.04,.065,.078],frame)
    hangingCloth(bamboo,1.04,()=>.017,0,.69,i<0?.68:.84,i<0?'#b79480':'#849999','#e5dbb9',i<0)
  }
  const assembly = new T.Group()
  assembly.name='laundry-window'
  assembly.add(...leaves,poles)
  scene.add(assembly)
  let progress = 1
  assembly.userData.slide = (open:boolean, dt:number)=>{
    const next = T.MathUtils.clamp(progress + (open ? dt : -dt), 0, 1)
    if (next === progress) return
    progress = next
    const extension = T.MathUtils.smoothstep(progress, .47, 1)
    poles.visible = extension > 0
    poles.position.z = z - .18 * (1 - extension)
    poles.scale.z = Math.max(.001, extension)

    for (const leaf of leaves) leaf.rotation.y = -1.42 * T.MathUtils.smoothstep(progress, 0, .47)
  }
}
