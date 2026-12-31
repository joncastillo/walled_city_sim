import * as T from 'three'
import yards from './data/yards.json'
import { Blocks } from './surfaces'

// The boundary wall on the west side, the sheds and awnings against it, and the well. tools/city/yards.py places them.
const tint = (color: string) => new T.Color(color)
const cement = tint('#b3a68f'), coping = tint('#cbbfa4'), rust = tint('#6b4a36'), board = tint('#8a7458')
const stone = tint('#b9b2a6'), dark = tint('#15191a'), rubber = tint('#26282a')
const up = new T.Vector3(0,1,0)

export function lanesides(out: Blocks, fine = true) {
  for (const { id, kind, at, height = 0, along = [1,0], out: away = [0,1], deep = 0, wide = 0, color = '#888888' } of yards) {
    const [x,z] = at, u = new T.Vector3(along[0],0,along[1]), v = new T.Vector3(away[0],0,away[1])
    // Metres along the wall, up, and out from it.
    const spot = (a: number, y: number, d: number) => new T.Vector3(x,y,z).addScaledVector(u,a).addScaledVector(v,d)
    if (kind === 'wall') {
      const wall = out.at('wall',at)
      for (let i=2; i<at.length; i+=2) {
        const a = new T.Vector3(at[i-2],height/2,at[i-1]), b = new T.Vector3(at[i],height/2,at[i+1])
        wall.member(a,b,up,.18,height,cement,3.25)
        wall.member(a.clone().setY(height+.04),b.clone().setY(height+.04),up,.26,.08,coping,3.25)
      }
      wall.mark(id,at.slice(0,4),height)
    } else if (kind === 'awning') {
      const poles = out.at('metal',at), sheet = out.at('sheet',at)
      for (const a of [-wide/2+.1,wide/2-.1]) {
        poles.tube([spot(a,0,.12),spot(a,2.3,.12)],.028,rust,6)
        poles.tube([spot(a,2.3,.12),spot(a,2.72,deep)],.022,rust,5)
      }
      sheet.member(spot(0,2.33,0),spot(0,2.76,deep),up,wide,.02,tint(color),1.4)
      poles.mark(id,at,2.3)
      sheet.mark(id,at,2.5)
    } else if (kind === 'shed') {
      const posts = out.at('metal',at), sheet = out.at('sheet',at), paint = tint(color), high = 2.15, low = 1.95, w = wide/2
      if (fine) for (const [a,d] of [[-w,0],[w,0],[-w,deep],[w,deep]]) posts.tube([spot(a,0,d),spot(a,d ? high : low,d)],.035,board,5)
      // Tin on the back and ends. The front has a doorway a metre wide.
      sheet.member(spot(-w,low/2,0),spot(w,low/2,0),up,.02,low,paint,1.4)
      for (const a of [-w,w]) sheet.member(spot(a,low/2,0),spot(a,low/2,deep),up,.02,low,paint,1.4)
      sheet.member(spot(-w,low/2,deep),spot(w-1.1,low/2,deep),up,.02,low,paint,1.4)
      sheet.member(spot(0,low+.03,-.1),spot(0,high+.07,deep+.25),up,wide+.3,.025,paint,1.4)
      posts.mark(id,at,1)
      sheet.mark(id,at,1.6)
    } else {
      // A low cement ring, as in the photographs, with a pump pipe bent down into it.
      const ring = out.at('roof',at), pipe = out.at('metal',at), sides = fine ? 20 : 10, top = .46
      const point = (i: number, r: number, y: number) => new T.Vector3(x+Math.cos(i/sides*Math.PI*2)*r,y,z+Math.sin(i/sides*Math.PI*2)*r)
      const circle = (r: number) => Array.from({ length:sides+1 },(_,i) => { const p = point(i%sides,r,0); return [p.x,p.z] }).flat()
      for (const r of [.5,.37]) ring.tube([spot(0,.02,0),spot(0,top,0)],r,stone,sides,1.6)
      ring.cap([circle(.5),circle(.37)],top,1.6,stone)
      ring.cap([circle(.38)],.06,2,dark)
      pipe.tube([point(3,.3,.08),point(3,.3,.62),point(3,.62,.62),point(3,.62,.03)],.024,rubber,6)
      ring.mark(id,at,top)
      pipe.mark(id,at,top)
    }
  }
}
