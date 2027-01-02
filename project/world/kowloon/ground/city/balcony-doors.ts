import * as T from 'three'
import type { Blocks } from './surfaces'
import doors from './data/balcony-doors.json'

// The blue lower door on page 158 is behind the grille. Keep the guard on
// the outer edge of the deck. Each closed door fills its own wall opening.
const leaf = ['#5b797f','#587268','#7a8f8d','#617e87'].map(t => new T.Color(t))
const frame = new T.Color('#414a43'), latch = new T.Color('#a08a60'), stone = new T.Color('#888379')
const glass = ['#30383a','#394445','#39413d','#353c39'].map(t => new T.Color(t))

export function balconyDoors(out: Blocks, include: ((id: string) => boolean) | undefined, fine: boolean) {
  for (const { id,lot,floor,at:[x,z],out:[nx,nz],size:[w,h],bay,y } of doors) {
    if (include && !include(lot)) continue
    const surface = out.at('thin',[x,z]), axis = new T.Vector3(nx,0,nz)
    const paint = leaf[(floor+bay)%leaf.length], hand = bay%2 ? 1 : -1
    const at = (u: number,v: number,d: number) => new T.Vector3(x-nz*u+nx*d,y-h/2+v,z+nx*u+nz*d)
    const block = (u: number,v: number,d: number,a: number,b: number,depth: number,c: T.Color) =>
      surface.member(at(u-a/2,v,d),at(u+a/2,v,d),axis,b,depth,c,1)
    // Bridge the 120 mm inset of the indoor slab. The sash stops at the jamb.
    block(0,.008,-.046,w+.052,.07,.236,stone)
    for (const s of [-1,1]) block(s*(w/2-.021),h/2,0,.042,h,.115,frame)
    block(0,h-.022,0,w-.084,.044,.115,frame)
    const width = w-.084
    block(0,.488,0,width,.89,.043,paint)
    block(0,.975,0,width,.084,.052,frame)
    // Keep the top panes and bottom panels visible from inside too.
    const top = h-.044, span = top-1.017
    block(0,1.017+span/2,0,width,span,.015,glass[(floor+bay)%glass.length])
    for (const u of [-1,0,1]) {
      block(u*(width/2-.017),1.017+span/2,0,.034,span,.044,paint)
      if (fine) block(u*(width/2-.026),.488,0,.052,.89,.054,paint)
    }
    for (const k of [1,2]) block(0,1.017+span*k/3,0,width,.027,.039,paint)
    if (fine) for (const v of [.09,.881]) block(0,v,0,width,.074,.056,paint)
    for (const sign of [-1,1]) {
      const u = hand*(width/2-.074), d = sign*.064
      block(u,.975,sign*.043,.028,.028,.035,latch)
      block(u-hand*.037,.975,d,.108,.026,.022,latch)
    }
    surface.mark(id,[x,z],y,lot+' '+floor+'/F balcony door, inferred')
  }
}
