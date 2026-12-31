import * as T from 'three'
import greenery from './data/greenery.json'
import { Blocks, type Surface } from './surfaces'

// Trees, hedges and plant pots seen in photographs. tools/city/greenery.py places them.
const tint = (color: string) => new T.Color(color)
const bark = tint('#6d5d4c'), pale = tint('#8f8372'), clay = tint('#8f4f35')
const greens = ['#3f5233','#4a5c38','#36482f','#56643f'].map(tint)
const up = new T.Vector3(0,1,0)

// A steady stream of numbers for each plant, so the city is the same on every visit.
function dice(id: string) {
  let s = 7
  for (const letter of id) s = (s*31+letter.charCodeAt(0))>>>0
  return () => { s = (s*1664525+1013904223)>>>0; return s/2**32 }
}

export function plants(out: Blocks, fine = true) {
  for (const { id, kind, at: [x,z], height, spread } of greenery) {
    const roll = dice(id), wood = out.at('thin',[x,z]), leaves = out.at(kind === 'palm' ? 'frond' : 'leaves',[x,z])
    const foot = new T.Vector3(x,0,z), color = greens[Math.floor(roll()*greens.length)]
    if (kind === 'tree' || kind === 'bare') tree(wood,kind === 'tree' ? leaves : undefined,foot,height,spread,color,roll,fine)
    else if (kind === 'palm') {
      const lean = new T.Vector3((roll()-.5)*.8,height,(roll()-.5)*.8), top = foot.clone().add(lean)
      wood.tube([foot,foot.clone().lerp(top,.5).add(new T.Vector3(.08,0,.05)),top],.09,pale,6)
      for (let i=0; i<11; i++) {
        const turn = i*.571+roll()*.3, out = new T.Vector3(Math.cos(turn),.35-roll()*.9,Math.sin(turn)).normalize()
        const side = out.clone().cross(up).normalize()
        leaves.card(top.clone().addScaledVector(out,spread*.4),side.multiplyScalar(.34),out.clone().multiplyScalar(spread*.42),color)
      }
    } else {
      const pot = kind === 'pot', base = pot ? .32 : 0
      if (pot) wood.tube([foot,foot.clone().setY(base)],.17,clay,8)
      bunch(leaves,foot.clone().setY(base+(height-base)*.5),spread*.55,(height-base)*.55,fine ? 6 : 3,color,roll)
    }
    wood.mark(id,[x,z],height*.4)
    leaves.mark(id,[x,z],height*.7)
  }
}

function bunch(leaves: Surface, middle: T.Vector3, wide: number, tall: number, count: number, color: T.Color, roll: () => number) {
  for (let i=0; i<count; i++) {
    const turn = i/count*Math.PI+roll()*.5, u = new T.Vector3(Math.cos(turn),(roll()-.5)*.4,Math.sin(turn)).multiplyScalar(wide)
    const v = new T.Vector3((roll()-.5)*.5,1,(roll()-.5)*.5).multiplyScalar(tall)
    leaves.card(middle.clone().add(new T.Vector3((roll()-.5)*wide*.4,(roll()-.5)*tall*.3,(roll()-.5)*wide*.4)),u,v,color)
  }
}

function tree(wood: Surface, leaves: Surface | undefined, foot: T.Vector3, height: number, spread: number, color: T.Color, roll: () => number, fine: boolean) {
  const fork = foot.clone().add(new T.Vector3((roll()-.5)*.4,height*.38,(roll()-.5)*.4)), thick = .03+height*.014
  wood.tube([foot,foot.clone().lerp(fork,.5).add(new T.Vector3((roll()-.5)*.15,0,(roll()-.5)*.15)),fork],thick,bark,6)
  const limbs = 6
  for (let i=0; i<limbs; i++) {
    const turn = i/limbs*Math.PI*2+roll()*.7, reach = spread*(.28+roll()*.16), high = height*(.62+roll()*.24)
    const tip = foot.clone().add(new T.Vector3(Math.cos(turn)*reach,high,Math.sin(turn)*reach))
    const elbow = fork.clone().lerp(tip,.5).add(new T.Vector3(0,-height*.03,0))
    wood.tube([fork,elbow,tip],thick*.45,bark,4)
    if (leaves) bunch(leaves,tip,spread*.27,height*.17,fine ? 6 : 3,color,roll)
    else if (fine) for (let k=0; k<5; k++) {
      const from = elbow.clone().lerp(tip,.2+k*.2), way = new T.Vector3(Math.cos(turn+(roll()-.5)*2.4),.5+roll()*.7,Math.sin(turn+(roll()-.5)*2.4))
      wood.tube([from,from.clone().addScaledVector(way,spread*(.1+roll()*.12))],thick*.16,bark,3)
    }
  }
  if (leaves) bunch(leaves,foot.clone().add(new T.Vector3(0,height*.8,0)),spread*.32,height*.2,fine ? 7 : 4,color,roll)
}
