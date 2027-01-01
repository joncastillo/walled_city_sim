import * as T from 'three'
import things from './data/roof-life.json'
import { Blocks } from './surfaces'

// What people built and left on the roofs. tools/city/roof_life.py places it.
type Common = { id: string, y: number, at: number[] }
type Head = Common & { kind: 'head', hole: number[], rise: number, open: boolean, slide?: number[] }
type Thing = Common & {
  kind: 'raised' | 'hut' | 'washing' | 'castoffs', turn: number, size: number[], rise?: number, cloths?: number[], opening?: number
}
type Weeds = Common & { kind: 'weeds' }

const tint = (color: string) => new T.Color(color), up = new T.Vector3(0,1,0)
const concrete = ['#b3b2ac','#9b9c98','#bdb8ab'].map(tint), top = ['#b9b6ab','#a3a198','#c4bda9'].map(tint), dark = tint('#3c3a35')
const tins = ['#b9bcb6','#9aa39b','#a87f62','#7f9a8c'].map(tint), wood = ['#7d6a4f','#94805f','#5f5342'].map(tint)
const pole = tint('#7a6c50'), cord = tint('#4a463d')
const cloth = ['#e6e2d6','#8fa6bd','#c9766c','#d9b7a0','#5b6b86','#e3cf8d','#7d9a82'].map(tint)
const green = ['#4a5633','#5c5f3a','#7d7148'].map(tint)

function dice(key: string) {
  let s = 7
  for (let i=0; i<key.length; i++) s = (s*31+key.charCodeAt(i))%2147483647
  return () => (s = (s*16807)%2147483647)/2147483647
}
const pick = <A>(list: A[], roll: () => number) => list[Math.floor(roll()*list.length)]

// A rectangle on the roof: its corners in the winding that Surface.side expects for an outside face.
function corners(x: number, z: number, turn: number, wide: number, deep: number) {
  const ux = Math.cos(turn), uz = Math.sin(turn)
  return [[-1,-1],[1,-1],[1,1],[-1,1]].flatMap(([a,b]) =>
    [x+ux*a*wide/2-uz*b*deep/2, z+uz*a*wide/2+ux*b*deep/2])
}

function box(out: Blocks, ring: number[], y: number, high: number, side: T.Color, lid: T.Color, hole?: number[]) {
  const walls = out.at('ledge',ring)
  for (const [at,way] of [[ring,1],[hole ?? [],-1]] as const) for (let i=0; i<at.length; i+=2) {
    const j = (i+2)%at.length, a = way > 0 ? i : j, b = way > 0 ? j : i
    // Rain stains the foot of a box, so it is darker there.
    walls.side(at[a],at[a+1],at[b],at[b+1],y,high,way > 0 ? side : dark,2.2,0,(high-y)/2.2,.6,1)
  }
  out.at('deck',ring).cap(hole ? [ring,hole] : [ring],high,4,lid)
}

function stairHead(out: Blocks, one: Head) {
  const roll = dice(one.id), [ax,az,bx,bz] = one.at, [hx,hz,ix,iz] = one.hole, high = one.y+one.rise
  box(out,[ax,az,bx,az,bx,bz,ax,bz],one.y,high,pick(concrete,roll),pick(top,roll),[hx,hz,ix,hz,ix,iz,hx,iz])
  // The cover is a sheet on a wooden frame. An open one is pushed aside and rests across the rim.
  const long = iz-hz > ix-hx, wide = (long ? ix-hx : iz-hz)+.16, run = (long ? iz-hz : ix-hx)+.16
  const way = long ? new T.Vector3(0,0,1) : new T.Vector3(1,0,0)
  const [dx,dz] = one.open && one.slide ? one.slide : [0,0]
  const middle = new T.Vector3((hx+ix)/2+dx,high+.025,(hz+iz)/2+dz)
  const ends = [-1,1].map(s => middle.clone().addScaledVector(way,s*run/2))
  out.at('sheet',one.at).member(ends[0],ends[1],up,wide,.05,pick(tins,roll),1.4)
  for (const key of ['ledge','deck','sheet']) out.at(key,one.at.slice(0,2)).mark(one.id,[middle.x,middle.z],high)
}

function hut(out: Blocks, { at: [x,z], y, turn, size: [wide,deep], rise = 2, opening = 0 }: Thing, roll: () => number) {
  const ring = corners(x,z,turn,wide,deep), sheet = out.at('sheet',ring), timber = out.at('thin',ring), paint = pick(tins,roll)
  const spot = (a: number, b: number, h: number) =>
    new T.Vector3(x+Math.cos(turn)*a-Math.sin(turn)*b,y+h,z+Math.sin(turn)*a+Math.cos(turn)*b)
  for (let i=0; i<8; i+=2) {
    const j = (i+2)%8, a = new T.Vector3(ring[i],0,ring[i+1]), b = new T.Vector3(ring[j],0,ring[j+1])
    // The low bit selects which end of the wall has clear standing room.
    if (i === opening || i+1 === opening) {
      const start = i === opening ? a : b
      start.lerp(start === a ? b : a,.75/a.distanceTo(b))
      timber.tube([new T.Vector3(start.x,y,start.z),new T.Vector3(start.x,y+rise,start.z)],.035,wood[0],4)
    }
    // A second face, just inside, shows through the doorway.
    sheet.side(a.x,a.z,b.x,b.z,y,y+rise,paint,1.4,0,rise/1.4,.55,1)
    sheet.side(b.x,b.z,a.x,a.z,y,y+rise,dark,1.4,0,rise/1.4)
    timber.tube([new T.Vector3(ring[i],y,ring[i+1]),new T.Vector3(ring[i],y+rise,ring[i+1])],.035,pick(wood,roll),4)
  }
  sheet.member(spot(-wide/2-.18,0,rise+.03),spot(wide/2+.18,0,rise+.14),up,deep+.35,.03,pick(tins,roll),1.4)
  // Odd weights keep the sheets down in a wind.
  for (let i=0; i<3; i++) {
    const a = (roll()-.5)*wide*.8, b = (roll()-.5)*deep*.8
    const weight = (t: number) => spot(a+t,b,rise+.11+.11*((a+t)/(wide+.36)+.5))
    out.at('roof',ring).member(weight(-.16),weight(.16),up,.16,.13,pick(concrete,roll),1.4)
  }
  return ring
}

function washing(out: Blocks, { at: [x,z], y, turn, size: [wide], cloths = [] }: Thing, roll: () => number) {
  const batch = out.at('thin',[x,z]), along = new T.Vector3(Math.cos(turn),0,Math.sin(turn)), side = along.clone().cross(up)
  const start = new T.Vector3(x,y,z).addScaledVector(along,-wide/2), high = 1.85+roll()*.25
  const line = (t: number) => start.clone().addScaledVector(along,t).setY(y+high-.5*t*(wide-t)/wide*.22)
  for (const t of [0,wide]) {
    const foot = start.clone().addScaledVector(along,t).addScaledVector(side,(roll()-.5)*.1)
    batch.tube([foot,line(t).setY(y+high+.15)],.03,pole,5)
  }
  batch.tube([0,.25,.5,.75,1].map(t => line(t*wide)),.007,cord,3)
  for (let i=0; i<cloths.length; i+=4) {
    const [t,w,long,paint] = cloths.slice(i,i+4), color = cloth[paint], blow = (roll()-.5)*.3
    // Three strips, so the cloth swells a little.
    let a = line(t), b = line(t+w)
    for (let k=1; k<=3; k++) {
      const drop = (p: number) => line(p).addScaledVector(up,-long*k/3).addScaledVector(side,blow*Math.sin(k*.9))
      const c = drop(t+w*.02*k), d = drop(t+w*(1-.02*k))
      batch.sheet(a,b,d,c,color,1,side)
      a = c
      b = d
    }
  }
}

// Old boards, sheets, poles and blocks. Nothing was carried down eleven floors twice.
function castoffs(out: Blocks, { at: [x,z], y, turn, size: [wide,deep] }: Thing, roll: () => number) {
  const thin = out.at('roof',[x,z]), sheet = out.at('sheet',[x,z])
  const count = Math.round(5+wide*deep*2.6)
  for (let i=0; i<count; i++) {
    const a = (roll()-.5)*wide*.7, b = (roll()-.5)*deep*.7, way = turn+(roll()-.5)*2.4, lift = .03+i/count*.2
    const middle = new T.Vector3(x+Math.cos(turn)*a-Math.sin(turn)*b,y+lift,z+Math.sin(turn)*a+Math.cos(turn)*b)
    const kind = roll(), half = new T.Vector3(Math.cos(way),(roll()-.5)*.12,Math.sin(way))
    const span = (long: number) => [middle.clone().addScaledVector(half,-long/2),middle.clone().addScaledVector(half,long/2)] as const
    if (kind < .45) thin.member(...span(.5+roll()*.9),up,.09+roll()*.14,.025,pick(wood,roll),1.2)
    else if (kind < .65) sheet.member(...span(.5+roll()*.5),up,.3+roll()*.35,.012,pick(tins,roll),1.4)
    else if (kind < .82) thin.member(...span(.28),up,.18,.14,pick(concrete,roll),1.4)
    else thin.member(...span(.3+roll()*.4),up,.25+roll()*.3,.05,pick(cloth,roll).clone().multiplyScalar(.55),1.4)
  }
}

export function roofLife(out: Blocks, fine = true) {
  for (const one of things as (Head | Thing | Weeds)[]) {
    if (one.kind === 'head') { stairHead(out,one); continue }
    const roll = dice(one.id), [x,z] = one.at
    if (one.kind === 'weeds') {
      if (!fine) continue
      const batch = out.at('tuft',[x,z])
      for (let i=0; i<one.at.length; i+=3) {
        const [px,pz,size] = one.at.slice(i,i+3), color = pick(green,roll)
        for (let k=0; k<2; k++) {
          const turn = k*1.6+roll()*.6
          const across = new T.Vector3(Math.cos(turn)*size*.6,0,Math.sin(turn)*size*.6)
          batch.card(new T.Vector3(px,one.y+size*.48,pz),across,new T.Vector3(0,size*.5,0),color)
        }
      }
      batch.mark(one.id,[x,z],one.y+.2)
      continue
    }
    let ring = [x,z]
    if (one.kind === 'hut') ring = hut(out,one,roll)
    else if (one.kind === 'washing') washing(out,one,roll)
    else if (one.kind === 'castoffs') castoffs(out,one,roll)
    else {
      ring = corners(x,z,one.turn,one.size[0],one.size[1])
      box(out,ring,one.y,one.y+one.rise!,pick(concrete,roll),pick(top,roll))
    }
    // A mark covers only what was drawn since the last one, so batches that were not used get none.
    for (const key of ['ledge','roof','deck','sheet','thin']) out.at(key,ring).mark(one.id,[x,z],one.y+(one.rise ?? .6)/2)
  }
}
