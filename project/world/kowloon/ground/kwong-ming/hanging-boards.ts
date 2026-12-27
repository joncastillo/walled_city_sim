import * as T from 'three'
import { painted } from './painted'
import { box, rod } from '../../../../../engine/objects'

const boards = [
  [.29, 1.82, 2.31, .89, '\u51b0\u51cd\u6c7d\u6c34', '#bf432c', '#f5e7c3', 'COLD DRINKS'],
] as const

export function hangingBoards(g:T.Group) {
  for (const [x,z,y,width,text,bg,fg,subtitle] of boards) {
    const steel = '#4e4438'
    const bracket = Math.sign(x)*1.52
    rod(g,[bracket,2.546,z],[x-Math.sign(x)*width*.46,2.546,z],.017,steel)
    for(const s of [-1,1]) {
      const u=x+s*width*.39
      rod(g,[u,2.55,z],[u,y+.14,z],.008,steel)
    }
    const frame = new T.Group()
    frame.position.set(x,y,z)
    frame.rotation.z=.021*Math.sin(z*15)
    g.add(frame)
    box(frame,[0,0,0],[width+.026,.321,.042],steel)
    for (const sign of [-1,1])
      rod(frame,[sign*width*.39,.116,0],[sign*width*.39,.161,0],.016,steel)
    const face=painted(text,width,.29,bg,fg,subtitle)
    face.position.z=.024
    const back=face.clone()
    back.geometry=face.geometry.clone()
    back.rotation.y=Math.PI
    back.position.z=-.024
    frame.add(face,back)
  }
}
