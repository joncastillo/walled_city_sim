import { conditionFor } from '../../../condition'
import { about, tag } from '../../../../../../engine/tag'
import { table, tvSeats } from './plan'
import { plasticChair } from '../../../../../components/household/plastic-chair'
import * as T from 'three'
import { crt } from '../../../../../components/household/crt'
import { box, paint, rod, wire } from '../../../../../../engine/objects'

export const tvPosition = { x: -8.19, z: -4.42, yaw: -1.32, shelf: .82 }

export function television(g: T.Group, y: number) {
  const tv = crt(1, conditionFor(84, 'home'))
  tv.position.set(tvPosition.x, y, tvPosition.z)
  tv.rotation.y = tvPosition.yaw
  g.add(tv)
  wire(
    g,
    [
      [-8.05, y + 0.11, -4.53],
      [-7.96, y + 0.06, -4.61],
      [-7.94, y + 0.51, -4.45],
      [-7.938, y + 0.61, -4.31],
    ],
    0.006,
  )
  box(g, [-7.92, y + 0.61, -4.31], [0.055, 0.115, 0.08], '#cdc5ac')
  box(g,[-7.965,y+.61,-4.31],[.044,.063,.058],'#38281c')
}

export function bowl(g: T.Group, x: number, y: number, z: number) {
  const profile = [
    [0, 0],
    [0.033, 0],
    [0.034, 0.01],
    [0.051, 0.022],
    [0.065, 0.046],
    [0.071, 0.067],
    [0.067, 0.067],
    [0.061, 0.048],
    [0.047, 0.026],
    [0.03, 0.015],
    [0, 0.015],
  ]
  const dish = new T.Mesh(
    new T.LatheGeometry(
      profile.map(([r, h]) => new T.Vector2(r, h)),
      24,
    ),
    paint('#d2dace'),
  )
  dish.position.set(x, y, z)
  g.add(dish)
  const rim = new T.Mesh(new T.TorusGeometry(0.069, 0.0025, 5, 24), paint('#234983'))
  rim.rotation.x = Math.PI / 2
  rim.position.set(x, y + 0.066, z)
  g.add(rim)
}

export function dining(g: T.Group, floor: number) {
  const first = g.children.length
  about(g, 'home-tv', () => { television(g, floor + tvPosition.shelf) })
  for(const [i,[a,b,c,d]] of tvSeats.entries()){
    const chair=plasticChair(i?'#865044':'#56766c')
    chair.position.set((a+b)/2,floor+(i?.027:0),(c+d)/2)
    chair.rotation.y=i?2.23:2.07
    chair.scale.setScalar(.86)
    g.add(tag(chair, 'home-chairs'))
  }
  tableSetting(g, floor)
  steelTins(g, floor)
  for (const part of g.children.slice(first)) part.userData.doc ??= 'home-table'
}

// What is laid on the family's table, and the stools under it.
export function tableSetting(g: T.Group, floor: number) {
  const steel = '#bbb9ad'
  const y = floor + 0.765
  const [left,right,back,front]=table
  const cx=(left+right)/2, cz=(back+front)/2
  box(g,[right+.003,y-.022,cz],[.006,.027,front-back-.01],steel)
  for(const x of [cx-.193,cx+.193]) for(const z of [cz-.302,cz+.302]){
    about(g, 'home-rice-bowls', () => bowl(g,x,y,z))
    const rest = z > cz ? .1 * Math.sign(cx - x) : 0
    const height = y + (rest ? .004 : .071)
    about(g, 'home-chopsticks', () => { for(const d of [0,.013])
      rod(g,[x+rest+d,height,z-.11],[x+rest+d-.012,height,z+.11],.0035,'#89362a') })
    about(g, 'home-stools', () => { const foot=cx+Math.sign(x-cx)*.153
    rod(g,[foot,floor+.39,z],[foot,floor+.425,z],.138,'#884531',20)
    for(const dx of [-.07,.07]) for(const dz of [-.08,.08])
      rod(g,[foot+dx,floor,z+dz],[foot+dx,floor+.39,z+dz],.014,steel) })
  }
  about(g, 'home-water-jug', () => { tableItems(g,floor,cx,cz) })
}

export function steelTins(g: T.Group, floor: number) {
  const steel = '#bbb9ad'
  about(g, 'home-steel-tins', () => { for (const [x, z, base, h] of [
    [-8.2, -3.75, 0, 0.11],
    [-8.2, -3.75, 0.12, 0.23],
    [-8.22, -4.01, 0, 0.09],
  ]) {
    rod(g, [x, floor + 0.82 + base, z], [x, floor + 0.82 + h, z], 0.118, '#777973', 24)
    rod(g, [x, floor + 0.82 + h, z], [x, floor + 0.83 + h, z], 0.124, steel, 24)
  }
  rod(g, [-8.2, floor + 1.06, -3.75], [-8.2, floor + 1.093, -3.75], 0.031, '#302b24') })
}

function tableItems(g:T.Group,y:number,x:number,z:number){
  const water = new T.Mesh(new T.CylinderGeometry(.154,.125,.313,32),paint('#ddd5ac'))
  water.position.set(x-.14,y+.926,z)
  g.add(water)
  rod(g,[x-.14,y+1.084,z],[x-.14,y+1.108,z],.161,'#45685c',32)
  wire(g,[[x-.29,y+1.06,z],[x-.14,y+1.259,z],[x+.01,y+1.06,z]],.005,'#655745')
  rod(g,[x-.14,y+1.108,z+.055],[x-.14,y+1.153,z+.055],.049,'#799591',16)
  rod(g,[x-.11,y+1.133,z+.055],[x+.05,y+1.153,z+.055],.012,'#799591')
  about(g, 'home-homework', () => { for (let i = 0; i < 3; i++)
    box(g, [x+.125 + i * 0.015, y + 0.768 + i * 0.004, z], [0.29, 0.003, 0.21], '#d2c5a8').rotation.y = 0.08 + i * 0.08
  rod(g, [x+.046, y + 0.785, z], [x+.24, y + 0.785, z+.06], 0.008, '#544432', 8) })
}
