import { tag } from '../../../../../../engine/tag'
import * as T from 'three'
import { glow, wire } from '../../../../../../engine/objects'
import { secondY } from './plan'

export function lips(scene: T.Scene) {
  const g = new T.Group()
  g.position.set(-10.07,secondY+2.2,-1.962)
  scene.add(tag(g, 'home-neon-lips'))
  const fixed = glow('#ff213b',3)
  const closed = glow('#ff8c94',2)
  const open = glow('#ff8c94',2)
  wire(g,[[-.35,0,0],[-.12,.114,0],[0,.072,0],[.12,.114,0],[.35,0,0]],.014,fixed)
  wire(g,[[-.35,0,0],[0,-.13,0],[.35,0,0]],.014,fixed)
  wire(g,[[-.32,0,0],[0,-.021,0],[.32,0,0]],.009,closed)
  for(const s of [-1,1])
    wire(g,[[-.23,-.007,.019],[0,-.017+s*.041,.019],[.23,-.007,.019]],.008,open)
  return (time:number) => {
    const step = Math.floor(time/.84)%2
    closed.color.set(step===0 ? '#ff8c94' : '#361b20').multiplyScalar(step===0 ? 2 : 1)
    open.color.set(step===1 ? '#ff8c94' : '#361b20').multiplyScalar(step===1 ? 2 : 1)
  }
}
