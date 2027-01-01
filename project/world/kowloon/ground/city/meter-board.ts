import * as T from 'three'
import type { Blocks } from './surfaces'

type Bank = {id:string,at:number[],out:number[],columns:number,serves:number[][]}
const color = (value: string) => new T.Color(value)
const wood = color('#ba8756'), batten = color('#784f2d'), housing = color('#322f2b'), fuse = color('#48443c')
const black = color('#242022'), earth = color('#747438'), lead = ['#7d3926','#aba280','#34313a','#6f6557'].map(color)

// The board layout is inferred. The model and the database use the same
// bottom-up ordering, including a separate shared meter on the first bank.
export function meterBoard(out: Blocks, bank: Bank, heights: number[], fine: boolean) {
  const {id,at:[x,z],out:[nx,nz],columns,serves} = bank
  const cable = out.at('metal',bank.at), board = out.at('roof',bank.at), wall = new T.Vector3(-nx,0,-nz)
  const spot = (y: number,a=0,inward=0) => new T.Vector3(x-nz*a-nx*inward,y,z+nx*a-nz*inward)
  const pitch = .17, wide = .46+columns*pitch, left = -wide/2, right = wide/2, main = left+.13
  const count = serves.reduce((sum,[,n]) => sum+n,0), stack = Math.ceil(count/columns)
  const foot = Math.max(.35,.95-(stack-3)*.15), last = foot+(stack-1)*.24
  const bottom = Math.min(.91,foot-.08), top = Math.max(last+.2,1.79)
  board.member(spot(bottom),spot(top),wall,wide,.02,wood,.92)
  for (const a of [left+.065,right-.065])
    board.member(spot(bottom,a,-.05),spot(top,a,-.05),wall,.08,.08,batten,.92)
  board.mark(id,bank.at,1.4)

  // Same attachment as main_at in services.py. Pass under the slab,
  // behind the high row of cut-outs, then through to the main fuse.
  cable.tube([spot(2.86,0,-.15),spot(2.24,0,-.15),spot(2.24,main,-.15),
    spot(2.24,main,.036),spot(1.72,main,.036)],.02,black,5)
  cable.mark(id.replace('meters','main'),bank.at,2.24)
  board.member(spot(1.58,main,.05),spot(1.72,main,.05),wall,.16,.08,fuse,.8)
  if (fine) {
    board.member(spot(1.61,main,.096),spot(1.69,main,.096),wall,.065,.018,housing,.8)
    cable.tube([spot(1.6,main,.032),spot(1.6,main-.098,.032),spot(.03,main-.098,.032)],.005,earth,3)
    cable.mark(id+'/main-fuse',bank.at,1.6)
  }
  board.mark(id+'/main-fuse',bank.at,1.64)

  // The two bus runs below each row join the main at left and the
  // storey bundles at right. The short, looped tails end on those runs.
  const feed = left+.236, exit = right-.03
  cable.tube([spot(1.66,main,.034),spot(1.66,feed,.034),spot(foot-.022,feed,.034)],.014,black,4)
  if (last-.022>1.66) cable.tube([spot(1.66,feed,.034),spot(last-.022,feed,.034)],.014,black,4)
  const meter = (name: string,y: number,a: number,i: number) => {
    const at = [x-nz*a,z+nx*a]
    board.member(spot(y,a,.055),spot(y+.17,a,.055),wall,.13,.09,housing,.8)
    board.mark(name,at,y+.09)
    if (!fine) return
    const face = out.at('meter-face',at), wires = out.at('thin',at)
    const which = (i*37+Math.floor(Math.abs(x*47+z*71+i*i*.71)))%4
    face.label(spot(y+.005,a-.059,.102),spot(y+.005,a+.059,.102),.16,wall,which,4)
    face.mark(name,at,y+.09)
    wires.ribbon([spot(y+.002,a-.03,.062),spot(y-.014,a-.02+.003*which,.078),
      spot(y-.022,a-.03,.034)],wall,.0055,black)
    wires.ribbon([spot(y+.002,a+.027,.054),spot(y-.026,a+.05-.012*which,.091),
      spot(y-.052,a+.032,.059)],wall,.006,lead[which])
    wires.mark(name,at,y-.025)
  }
  if (id.endsWith('/meters')) {
    const y = 1.22
    cable.tube([spot(y-.022,feed,.034),spot(y-.022,main-.03,.034)],.008,black,4)
    cable.tube([spot(y-.052,main+.032,.059),spot(1.104,main+.032,.059)],.008,lead[1],4)
    cable.mark(id+'/stairs',bank.at,y)
    meter(id+'/stairs',y,main,1)
    board.member(spot(.98,main,.045),spot(1.11,main,.045),wall,.09,.07,fuse,.8)
    board.mark(id.replace('meters','fuse-box/stairs'),bank.at,1.05)
  }
  for (let i=0;i<stack;i++) {
    const y = foot+i*.24, n = Math.min(columns,count-i*columns)
    const a = left+.30+.5*pitch
    if (fine) {
      cable.tube([spot(y-.022,feed,.034),spot(y-.022,a+(n-1)*pitch-.03,.034)],.009,black,3)
      cable.tube([spot(y-.052,a+.032,.059),spot(y-.052,exit,.059)],.01,lead[i%4],3)
      cable.tube([spot(y-.052,exit,.059),spot(y-.052,exit,.02)],.01,black,3)
    } else {
      board.member(spot(y,left+.30+n*pitch/2,.05),spot(y+.17,left+.30+n*pitch/2,.05),wall,n*pitch-.04,.08,housing,.8)
    }
  }
  cable.tube([spot(foot-.052,exit,.02),spot(last-.052,exit,.02)],.015,black,4)
  cable.tube([spot(foot-.052,exit,.02),spot(foot-.052,right-.13,.02)],.012,black,4)
  cable.mark(id,bank.at,1.4)
  board.mark(id,bank.at,1.4)

  let i = 0
  serves.forEach(([storey,homes],j) => {
    const name = id.replace('meters','house-cable')+'/'+storey
    const a = exit-j*.1/Math.max(1,serves.length-1)
    // Leave the main fuse strip clear, including at ground level. Upper
    // bundles pass through the slots cut in floors() in services.py.
    const y = storey ? heights[storey-1]+1.55 : 2.038
    const line = Math.floor((wide-.26)/.105), start = right-.025
    const rows = Math.ceil(homes/line)
    cable.tube([spot(foot-.052,a,.02),spot(y+(rows-1)*.135+.064,a,.02)],.0065*Math.sqrt(homes),black,3)
    for (let k=0;k<rows;k++) {
      const n = Math.min(homes-k*line,line), up = y+k*.135
      cable.tube([spot(up+.064,exit,.02),spot(up+.064,Math.min(a,start-(n-.5)*.105),.02)],.009,black,3)
      board.member(spot(up,start-n*.0525,-.04),spot(up+.13,start-n*.0525,-.04),wall,n*.105,.10,batten,.8)
      if (!fine) board.member(spot(up,start-n*.0525,.044),spot(up+.125,start-n*.0525,.044),wall,n*.105,.07,fuse,.8)
    }
    cable.mark(name,bank.at,y)
    board.mark(name,bank.at,y+.06)
    if (fine) for (let k=0;k<homes;k++,i++) {
      const slot = id+'/'+storey+'-'+(k+1)
      meter(slot,foot+Math.floor(i/columns)*.24,left+.30+(i%columns+.5)*pitch,i)
      const e = start-(k%line+.5)*.105, up = y+Math.floor(k/line)*.135
      board.member(spot(up,e,.044),spot(up+.125,e,.044),wall,.087,.07,fuse,.8)
      board.mark(slot.replace('/meters','/fuse-box'),[x-nz*e,z+nx*e],up+.06)
    }
  })
}
