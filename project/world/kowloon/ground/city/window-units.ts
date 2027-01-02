import * as T from 'three'
import type { Blocks } from './surfaces'
import units from './data/window-units.json'

const enamel = ['#b9b8a7','#c7ba9c','#a5aea6','#c6c7b8'].map(tint => new T.Color(tint))
const gasket = new T.Color('#46443c'), shadow = new T.Color('#343a3a')
const steel = new T.Color('#6f736c'), rust = new T.Color('#71503f')
const vane = new T.Color('#aca99b'), knob = new T.Color('#e2dac5')

export type WindowUnit = Pick<typeof units[number],'id'|'lot'|'at'|'out'|'y'|'size'|'paint'|'floor'|'bay'>

// A single appliance crosses the sash. Both faces and the support share an object ID.
export function windowUnits(out: Blocks, include: ((id: string) => boolean) | undefined, fine: boolean,
  places: WindowUnit[] = units) {
  for (const row of places) {
    if (include && !include(row.lot)) continue
    const [x,z] = row.at, [nx,nz] = row.out
    const [w,h,back,front] = row.size
    const surface = out.at('thin',row.at)
    const normal = new T.Vector3(nx,0,nz)
    const age = (row.paint+row.floor+row.bay)%enamel.length
    const paint = enamel[age].clone().multiplyScalar(.86-.057*age)
    const at = (u: number, v: number, d: number) => new T.Vector3(x-nz*u+nx*d,row.y+v,z+nx*u+nz*d)
    function box(u: number,v: number,d: number,width: number,height: number,depth: number,color: T.Color) {
      surface.member(at(u-width/2,v,d),at(u+width/2,v,d),normal,height,depth,color,1)
    }
    function face(u: number,v: number,d: number,width: number,height: number,depth: number,color: T.Color) {
      if (fine) return box(u,v,d,width,height,depth,color)
      const a = at(u-width/2,v,d), b = at(u+width/2,v,d)
      const [l,r] = d>0 ? [a,b] : [b,a]
      surface.side(l.x,l.z,r.x,r.z,a.y-height/2,a.y+height/2,color)
    }
    // The seal surrounds the case. A narrow packing strip sits on the lower rail.
    for (const sign of [-1,1]) {
      box(0,sign*(h/2+.012),0,w+.058,.024,.05,gasket)
      box(sign*(w/2+.0145),0,0,.029,h,.05,gasket)
    }
    box(0,-h/2-.0365,.021,w+.058,.025,.038,steel)
    box(0,0,(back-front)/2,w,h,back+front,paint)
    face(0,.006,back+.004,w-.065,h-.068,.012,shadow)
    face(-.05,-.06,-front-.004,w-.18,.23,.012,steel)
    face(0,.142,-front-.004,w-.075,.115,.012,shadow)
    for (const sign of [-1,1]) {
      const u = sign*(w/2-.1)
      // The support steps out over the projecting sill, then anchors below it.
      box(u,-h/2-.020,(back+.043)/2,.034,.04,back-.043,steel)
      box(u,-h/2-.202,.057,.049,.324,.028,steel)
      // Offset the plate 2 mm so its back cannot flicker through the thin wall.
      box(u,-h/2-.230,.0225,.049,.244,.041,steel)
      surface.member(at(u,-h/2-.31,.068),at(u,-h/2-.036,back-.05),
        new T.Vector3(-nz,0,nx),.03,.032,rust,1)
    }
    // The cord leaves the underside on the room side, loops below the
    // control panel and enters a switched plate below the sill. The meter
    // assignment waits for a reviewed flat. Keep the whole lead inside.
    const socket = (row.floor+row.bay)%2 ? -.186 : -.11
    const cable = new T.Color('#373531')
    box(socket,-.487,-.021,.122,.112,.038,paint)
    box(socket+.038,-.48,-.047,.023,.043,.015,knob)
    box(socket-.016,-.482,-.056,.066,.068,.039,gasket)
    const path = new T.CubicBezierCurve3(
      at(.25,-h/2+.002,-front+.03),at(.241,-.67,-front-.04),
      at(socket-.042,-.615,-.117),at(socket-.016,-.512,-.063))
    surface.tube(path.getPoints(fine ? 20 : 8),fine ? .0065 : .008,cable,fine ? 7 : 4,.2)
    if (fine) {
      box(.25,-h/2-.007,-front+.03,.024,.023,.026,cable)
      box(socket-.016,-.518,-.063,.021,.019,.023,cable)
    }
    const n = fine ? 13 : 5
    for (let k=0; k<n; k++) {
      const u = (k/(n-1)-.5)*(w-.094)
      face(u,.006,back+.016,fine ? .012 : .023,h-.07,.013,steel)
    }
    for (const v of [-.084,.089]) face(0,v,back+.027,w-.055,.014,.01,vane)
    for (let k=0; k<3; k++) face(0,.108+.034*k,-front-.017,w-.08,.011,.019,vane)
    if (fine) {
      box(.26,-.058,-front-.009,.102,.232,.018,gasket)
      for (const v of [-.107,-.012]) {
        surface.tube([at(.26,v,-front-.016),at(.26,v,-front-.041)],.024,knob,12,.2,true)
        box(.26,v+.012,-front-.043,.006,.021,.005,shadow)
      }
      // A darker rolled lip and a weathered bottom edge around the grille.
      box(0,-h/2+.012,back+.004,w-.012,.018,.014,age>1 ? rust : steel)
      box(0,h/2-.013,back+.004,w-.012,.009,.016,steel)
      for (let k=0; k<10; k++) box(-.05,-.154+.021*k,-front-.019,w-.18,.011,.016,paint)
      for (const sign of [-1,1]) {
        const u = sign*(w/2+.003)
        for (let k=0; k<6; k++) box(u,.04,.092+.034*k,.009,.25,.018,gasket)
      }
    } else {
      // The controls, return grille and slot vents still read from across a small room.
      face(.26,-.058,-front-.012,.102,.232,.01,gasket)
      for (const v of [-.107,-.012]) face(.26,v,-front-.021,.05,.05,.01,knob)
      for (let k=0; k<5; k++) face(-.05,-.142+.042*k,-front-.012,w-.18,.016,.01,paint)
    }
    surface.mark(row.id,row.at,row.y,row.lot+' '+row.floor+'/F window unit, inferred')
  }
}
