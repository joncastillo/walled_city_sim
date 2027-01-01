import * as T from 'three'
import { rod } from '../../../../../engine/objects'
import { bibCock, crossHead } from '../../../../components/plumbing/bib-tap'
import paving from './data/paving.json'
import settings from './data/settings.json'
import { Blocks, surveyId } from './surfaces'

const tint = (color: string) => new T.Color(color)
const stone = tint('#8f8777'), line = tint('#d6c5a1'), ochre = tint('#c19742')
const finish: Record<string,[number,T.Color]> = {
  asphalt: [10,tint('#aaaaaa')], paving: [1.8,tint('#bcb8ad')],
  lane: [2.1,tint('#9f9a8d')], earth: [3.7,tint('#a98661')],
  yard: [2.8,tint('#c4b7a1')], garden: [2.6,tint('#707e52')],
}

export function ground(out: Blocks) {
  for (const piece of paving) {
    const {kind,shape} = piece, [width,color] = finish[kind]
    const flat = out.at(kind,shape[0])
    flat.cap(shape,-.005,width,color)
    flat.mark(piece.id,shape[0],0)
  }
  // Continue the two gutter lines and three lane dividers around the bend.
  const kerbs = settings.kerbs
  for (let i=1; i<kerbs.length; i++) {
    const [x,s,n] = kerbs[i-1], [x1,s1,n1] = kerbs[i]
    const run = x1-x
    function stripe(a: number, b: number, width: number, color: T.Color, dash = false) {
      const strip = out.at('marks',[x,a])
      for (let t=0; t<run; t+=dash ? 4.35 : run) {
        const u = Math.min(run,t+(dash ? 2 : run))
        const low = a+(b-a)*t/run, high = a+(b-a)*u/run
        strip.cap([[x+t,low, x+u,high, x+u,high+width, x+t,low+width]],.001,1,color)
      }
      // The far kerb can be in a different batch from the near one.
      strip.mark('ground/marks/'+i,[x,a,x1,b],0)
    }
    stripe(s-.32,s1-.32,.09,ochre)
    stripe(n+.24,n1+.24,.09,ochre)
    stripe(s,s1,.15,stone)
    stripe(n-.15,n1-.15,.15,stone)
    for (const f of [.25,.5,.75]) stripe(n+f*(s-n),n1+f*(s1-n1),.075,line,true)
  }
}

// A fitting study only. Keep the working tap, its water, can and delivery
// trigger in the original spot until the replacement passes review.
export const postId = surveyId + 'street/tai-chang/standpipe'
export function taiChangPost() {
  const post = new T.Group()
  post.name = 'Tai Chang / beside No. 8 / provisional mounting'
  post.userData.doc = postId
  const [x,z] = settings.tap
  post.position.set(x,0,z)
  post.rotation.y = 1.4
  const iron = new T.MeshStandardMaterial({ color:'#828577',metalness:.38,roughness:.55 })
  rod(post,[0,0,0],[0,.96,0],.038,iron,12)
  rod(post,[0,.94,0],[0,.94,-.064],.036,iron,12)
  for (const y of [.08,.16,.43,.87,.94]) rod(post,[0,y-.017,0],[0,y+.017,0],.048,iron,12)
  bibCock(post,[0,.94,-.12])
  const wheel = new T.Group()
  crossHead(wheel)
  wheel.position.set(0,1.016,-.12)
  post.add(wheel)
  return post
}
