import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { balcony } from '../../../../components/architecture/balcony'
import { wallFinish } from '../../../../materials/wall-finish'
import { aged } from '../../../../materials/oxidation'
import { exitFront } from './plan'

// Inferred bay widths, upper storeys and setbacks from the rhythm of Lambot's south elevation.
const bays = [
  [3.1, 9, -.48], [4.15, 10, -.28], [2.24, 11, -.46], [4.28, 13, 0],
  [2.42, 12, -.46], [3.94, 12, -.32], [2.73, 11, -.54], [3.88, 10, -.26],
]

const sillUnits = new Map<number, number[]>([[1, [2, 6]], [3, [1, 4, 8]], [5, [3]], [7, [2, 5]]])

export function exitElevation(parent: T.Group) {
  const g = new T.Group()
  g.position.set(exitFront.x, 3.44, exitFront.z)
  g.rotation.y = exitFront.yaw
  parent.add(g)
  const r = random(178)
  const finishes = ['#968a76','#a9a38c','#998879','#83a69c','#c49f92','#8c9586']
    .map((tint,i) => wallFinish('exterior', 72+i*3, tint, .32 + r()*.82))
  const rail = aged('#5a6959')
  const concrete = finishes[1]
  const setback = 4.15
  let edge = -bays.reduce((sum,b) => sum+b[0],0)/2
  for (const [i,[width, levels, face]] of bays.entries()) {
    const center = edge + width/2
    const height = levels*2.9
    const paint = finishes[i % finishes.length]
    box(g,[center,height/2,face-setback/2-.26],[width,height,setback],paint)
    for (let n=0;n<levels;n++) {
      const y = n*2.9
      const finish = r() < .81 ? paint : finishes[Math.floor(r()*finishes.length)]
      if (width < 3.2 || r() < .17) {
        box(g,[center,y+1.45,face-.15],[width,2.9,.3],finish)
        const pane = (width-.65)/3
        for(let j=-1;j<=1;j++) {
          const x = center+j*pane
          box(g,[x,y+1.62,face+.036],[pane-.036,1.28,.089],r()<.18?'#9d8863':'#343933')
          box(g,[x,y+1.91,face+.09],[pane,.036,.035],rail)
        }
        box(g,[center,y+.917,face+.09],[width-.41,.107,.32],concrete)
        if (r()<.54) box(g,[center,y+2.36,face+.13],[width-.28,.058,.48],rail).rotation.x=.11
      } else {
        const bay = new T.Group()
        bay.position.set(center,y,face)
        bay.scale.x = width/3.4
        balcony(bay,{seed:932+i*100+n,
          transom: i === 1 || i === 7 ? 2.08 : 1.87,
          unit: sillUnits.get(i)?.includes(n) ? (i === 3 ? 'left' : 'right') : undefined,
          cage:r()<.86,awning:r()<.34,
          garments: Math.floor(6*r()**1.5),extension:.58+.42*r()},finish)
        g.add(bay)
      }
    }
    box(g,[center,height+.08,face-2],[width,.16,4.8],concrete)
    rod(g,[edge+.07,0,face+.21],[edge+.07,height,face+.21],.053,rail)
    for(let j=0;j<2;j++) {
      const x=edge+.4+r()*(width-.8), top=height+1.3+r()*2.6
      rod(g,[x,height,face-1],[x,top,face-1],.018,rail)
      rod(g,[x-.58,top,face-1],[x+.58,top,face-1],.012,rail)
    }
    edge+=width
  }
  // Stay above the passage ceiling, whose underside is at 3.18 m.
  box(g,[0,-.1,-2],[Math.abs(edge)*2,.2,4.6],concrete)
  for(let i=0;i<4;i++) wire(g,[[-3,1.6+i*.04,.94],[.2,.33+.12*i,1.21],[3.1,1.1,.8]],.011)
}
