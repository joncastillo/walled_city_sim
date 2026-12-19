import { homeY, loftY, extension, secondBed, opening, flat } from './plan'

export const shaft = { left:extension[0], right:-11.73, bottom:-3.81, top:-2.89 }
export const inAnnex = (x:number,z:number) =>
  x > extension[0] && x < extension[1] && z > extension[2] && z < extension[3]

export const ladder = (x:number,z:number) => inAnnex(x,z) && x < shaft.right &&
  z >= shaft.bottom && z <= shaft.top

// The opening in the east wall of the attic leads into the room above the flat.
export const gate = (z:number,r:number) => z>opening[0]+r && z<opening[1]-r
export const gateStrip = (x:number,z:number,r:number,y:number) =>
  y>homeY+.52 && x>=extension[1]-r && x<=flat[0]+r && gate(z,r)

export function loftHeight(x:number,z:number,y:number) {
  if (ladder(x,z)) return homeY+(loftY-homeY)*(z-shaft.bottom)/(shaft.top-shaft.bottom)
  return y > (loftY+homeY)/2 ? loftY : homeY
}

export function loftOpen(x:number,z:number,r:number,y:number) {
  const [a,b,c,d] = extension
  if (x>=b-r && y>=loftY-.52 && gate(z,r)) return true
  if (x<=a+r || x>=b-r || z<=c+r || z>=d-r) return false
  if (ladder(x,z)) return x<shaft.right-r && Math.abs(loftHeight(x,z,y)-y)<.56
  if (y < loftY-.52 || (z<shaft.bottom && x<shaft.right+r)) return false
  if (x<secondBed[1]+r && z<secondBed[3]+r) return false
  if (x<shaft.right+r && z<shaft.top && x>=shaft.right) return false
  return !(x>-11.26-r && z<-4.56+r)
}
