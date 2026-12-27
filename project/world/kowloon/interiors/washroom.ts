import { sections } from '../shops/shared/said'
import { pail } from '../../../components/household/pail'
import { shopFinish } from '../../../materials/shop-finish'
import { washCorner } from '../../../components/plumbing/wash-corner'
import { washTile } from '../../../components/plumbing/wash-corner/tile'
import { exhaustFan } from '../../../components/household/exhaust-fan'
import * as T from 'three'
import { box, rod, wire, light } from '../../../../engine/objects'
import { homeY } from '../ground/kwong-ming/upper/plan'
import { squatPanFitting } from '../../../components/plumbing/squat-pan'
import { wallFinish } from '../../../materials/wall-finish'

export function washroom(parent: T.Group, scene: T.Scene) {
  const g = new T.Group()
  g.position.y = homeY
  parent.add(g)
  const said = sections(g)
  const tile = wallFinish('tile', 53, '#abae94')
  exhaustFan(g,[-12.18,1.87,-5.72],0,.14,2)
  said('shop-exhaust-fan')
  washBucket(g,-11.11,.012,-5.466)
  box(g,[-11.695,.767,-5.713],[1.65,1.52,.014],washTile(1.65,1.52))
  said('shop-washroom')
  washCorner(g,[-11.22,.01,-5.706],0,'shower',-.63)
  said('shop-shower')
  const metal = '#716350'
  const pan = { left:-12.5, right:-11.94, front:-5.45, back:-4.9 }
  const bucket = { left:-11.91, right:-11.62, front:-5.7, back:-5.41 }
  box(g,[-11.695,.005,-5.13],[1.665,.01,1.17],tile)
  box(g,[-12.135,1.09,-4.5],[.79,2.18,.08],tile)
  box(g,[-11.695,2.185,-5.12],[1.67,.068,1.2],tile)
  box(g,[-12.14,1.04,-4.55],[.76,2.08,.024],'#536457')
  rod(g,[-12.51,2.106,-4.555],[-10.88,2.106,-4.555],.015,metal)
  rod(g,[-11.84,1,-4.57],[-11.84,1.19,-4.57],.012,metal)
  light(scene,[-11.62,homeY+1.94,-5.21],'#e1dfbd',1.8,1.9)
  const x = (pan.left + pan.right) / 2
  const z = (pan.front + pan.back) / 2
  said('shop-washroom')
  squatPan(g,x,z)
  const bx = (bucket.left + bucket.right) / 2
  const bz = (bucket.front + bucket.back) / 2
  const pail = new T.Mesh(new T.CylinderGeometry(0.121, 0.085, 0.225, 18, 1, true),
    new T.MeshLambertMaterial({ color: '#51685b', side: T.DoubleSide }))
  pail.position.set(bx, 0.124, bz)
  g.add(pail)
  rod(g, [bx, 0.151, bz], [bx, 0.155, bz], 0.104, '#5c695c', 18)
  wire(g, [[bx - 0.11, 0.212, bz], [bx, 0.33, bz + 0.025], [bx + 0.11, 0.212, bz]], 0.008, metal)
  said('shop-flush-pail')

}

export function squatPan(g: T.Group,x: number,z: number) {
  const said = sections(g)
  const pan = squatPanFitting()
  pan.position.set(x, 0, z)
  g.add(pan)
  said('shop-squat-pan')
}

export function washBucket(g:T.Group,x:number,y:number,z:number) {
  const said=sections(g)
  const bucket = pail('#5f9a9c', .205, .43)
  bucket.position.set(x,y,z)
  g.add(bucket)
  const water = new T.Mesh(new T.CircleGeometry(.19,40),
    new T.MeshStandardMaterial({color:'#24362f',roughness:.04,transparent:true,opacity:.82}))
  water.rotation.x = -Math.PI/2
  water.position.set(x,y+.33,z)
  g.add(water)
  // A plastic dipper floating in it, its handle resting on the lip.
  const red = shopFinish('mouldplastic',.3,0,'#d8583c',.2)
  const cup = new T.Mesh(new T.LatheGeometry([[0,0],[.062,0],[.07,.006],[.082,.07],[.087,.073],[.084,.077],[.077,.072],[.066,.01],[0,.008]]
    .map(([r,h])=>new T.Vector2(r,h)),32),red)
  cup.position.set(x-.02,y+.295,z-.03)
  cup.rotation.x = .08
  g.add(cup)
  rod(g,[x-.02,y+.366,z+.045],[x+.03,y+.45,z+.232],.011,red,12)
  said('shop-wash-bucket')
}
