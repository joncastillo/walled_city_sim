import * as T from 'three'
import { box, rod, wire, random, light } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { wallFinish } from '../../../../materials/wall-finish'

export function standpipe(shell: T.Group, scene: T.Scene, z: number) {
  const g = new T.Group()
  g.position.z = z
  shell.add(g)
  const wall = wallFinish('cement', 87, '#ada693', 1.16)
  box(g,[0,1.59,.1],[4.14,3.18,.2],wall)
  const iron = aged('#8e8774')
  const cement = wallFinish('plaster', 91, '#827d70')
  const post = new T.Mesh(new T.CapsuleGeometry(.188,.67,5,20),cement)
  post.position.set(0,.342,-.257)
  g.add(post)
  box(g,[0,.052,-.25],[.49,.104,.486],cement)
  rod(g,[-.98,.765,-.26],[.99,.765,-.26],.028,iron,16)
  for (const x of [-.96,.98]) rod(g,[x,0,-.26],[x,.765,-.26],.024,iron)
  const rng = random(33)
  for (const [i,x] of [-.84,-.52,.35,.66,.89].entries()) {
    rod(g,[x,.765,-.26],[x,.765,-.43],.022,iron)
    rod(g,[x,.77,-.43],[x,.68,-.43],.019,iron)
    rod(g,[x,.765,-.36],[x,.855,-.36],.009,iron)
    rod(g,[x-.047,.854,-.36],[x+.047,.854,-.36],.011,iron)
    if (i !== 1) wire(g,[[x,.69,-.43],[x,.105,-.423],[x+.12,.036,-.31],
      [1.06+i*.08,.06,-.19],[1.22+i*.08,1.8,-.133],[1.27,2.85,-1.13]],.015,'#384840')
  }
  const colors = ['#374b46','#925042','#a59872','#405c64','#343432']
  for (let i=0;i<15;i++) {
    const x = .96 + rng()*.91
    const bottom = .15 + rng()*1.3
    const depth = -.06 - rng()*.21
    wire(g,[[x,3.18,depth],[x-.06,bottom+.21,depth],[x-.21,bottom,depth],
      [x-.34,bottom+.2,depth],[x-.23,2.18+rng()*.52,depth],
      [x*.4,2.57+rng()*.38,-.75],[-1.27,2.85,-1.13]],.009+.008*rng(),colors[i%5])
  }
  for (const x of [-1.19,-.52]) {
    const red = '#952e20'
    box(g,[x,.174,-.275],[.24,.34,.18],red)
    rod(g,[x,.34,-.342],[x,.39,-.342],.035,'#423b2c')
    wire(g,[[x-.08,.34,-.24],[x-.066,.39,-.24],[x+.066,.39,-.24],[x+.08,.34,-.24]],.017,red)
  }
  light(scene,[.44,2.42,z-.49],'#d5f2f1',2.4,3.3)
}
