import * as T from 'three'
import type { Surface } from './surfaces'

const iron = new T.Color('#736a58'), zinc = new T.Color('#777570'), edge = new T.Color('#5a5143')

// Close balconies have a corner post, rails, pickets and a small folded
// sheet above the cage. The outer guard stays closed across the door.
export function balconyMetal(frame: Surface, at: number[], y: number, cage: boolean, paint: T.Color, fine: boolean) {
  const [x,z,bx,bz] = at, w = Math.hypot(bx-x,bz-z)
  const nx = (bz-z)/w, nz = (x-bx)/w, deep = .75
  const wall = new T.Vector3(nx,0,nz), side = new T.Vector3(-nz,0,nx)
  const point = (u: number,d: number,h: number) => new T.Vector3(x+nx*d-nz*u,y+h,z+nz*d+nx*u)
  const top = cage ? 2.35 : 1.05
  const trim = paint.clone().multiplyScalar(.69), worn = paint.clone().lerp(iron,.33)
  if (fine) {
    for (const x of [.019,w-.019]) for (const d of [.065,deep-.02])
      frame.member(point(x,d,0),point(x,d,top),wall,.038,.04,trim,.3)
    function guard(front: boolean, x: number) {
      const size = front ? w : deep, n = Math.ceil(size/.139), axis = front ? wall : side
      const p = (s: number,h: number) => front ? point(s,deep-.02,h) : point(x,s,h)
      for (const h of cage ? [.07,.57,1.04,1.63,top-.02] : [.07,.57,top-.02])
        frame.member(p(.01,h),p(size-.01,h),axis,.034,.037,paint,.5)
      for (let i=1; i<n; i++) {
        const a = i*size/n
        frame.member(p(a,.065),p(a,top-.012),axis,.014,.018,i%6 ? paint : worn,.4)
      }
      if (!front || !cage) return
      // Pairs of bent strips in the upper grille, as in 158-P0-1.
      for (let j=1; j<n; j+=2) for (const sign of [-1,1]) {
        const run = [[0,1.65],[.69,2.13],[.73,2.19],[.64,2.23],[.41,2.25],[.23,2.226],[.24,2.18],[.36,2.164]]
        frame.ribbon(run.map(([s,h]) => p((j+s*sign)*size/n,h)),axis,.006,worn)
      }
    }
    guard(true,0)
    for (const u of [.019,w-.019]) guard(false,u)
  }
  if (!cage) return
  // The lip ends before the overhead drops that run outside the bars.
  const folds = fine ? Math.ceil(w/.085)*2 : 1
  const eave = (i: number,d: number) => point(i*w/folds,d,2.49-.157*d+(fine && i%2 ? .013 : 0))
  for (let i=0; i<folds; i++)
    frame.sheet(eave(i,0),eave(i+1,0),eave(i+1,.787),eave(i,.787),zinc,i%2 ? .7 : 1)
  frame.member(point(0,.771,2.351),point(w,.771,2.351),wall,.044,.032,edge,.4)
  for (const u of [.019,w-.019]) frame.member(point(u,.055,2.459),point(u,.749,2.338),side,.036,.032,trim,.35)
}
