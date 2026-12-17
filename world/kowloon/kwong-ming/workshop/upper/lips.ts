import * as T from 'three'
import { glow, wire } from '../../../../../engine/objects'
import { secondY } from './plan'

export function lips(scene: T.Scene) {
  const g = new T.Group()
  g.position.set(-10.07,secondY+2.2,-1.962)
  scene.add(g)
  const red = glow('#ff213b',3)
  const pink = glow('#ff8c94',2)
  wire(g,[[-.35,0,0],[-.12,.114,0],[0,.072,0],[.12,.114,0],[.35,0,0]],.014,red)
  wire(g,[[-.35,0,0],[0,-.13,0],[.35,0,0]],.014,red)
  wire(g,[[-.32,0,0],[0,-.021,0],[.32,0,0]],.01,pink)
  return (time: number) => {
    const pulse = Math.max(0,Math.cos(time*2.4))**6
    g.scale.set(1-.23*pulse,1+.18*pulse,1)
    pink.color.set('#ff8c94').multiplyScalar(1+2*pulse)
  }
}
