import { sections } from '../ground/kwong-ming/said'
import { washCorner } from '../../../components/plumbing/wash-corner'
import { washTile } from '../../../components/plumbing/wash-corner/tile'
import { exhaustFan } from '../../../components/household/exhaust-fan'
import * as T from 'three'
import { box, rod, wire, light } from '../../../engine/objects'
import { homeY } from '../ground/kwong-ming/upper/plan'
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
  const ceramic = '#cdc6ad'
  const porcelain = new T.MeshLambertMaterial({ color: ceramic })
  box(g, [x, 0.009, z], [.56, .018, .55], ceramic)
  const rim = new T.Mesh(new T.TorusGeometry(0.158, 0.019, 10, 32), porcelain)
  rim.position.set(x, 0.025, z)
  rim.scale.set(1.28, 0.7, 1)
  rim.rotation.x = -Math.PI / 2
  g.add(rim)
  const drain = new T.Mesh(new T.CircleGeometry(0.153, 32), new T.MeshLambertMaterial({ color: '#383a32' }))
  drain.position.set(x, 0.019, z)
  drain.rotation.x = -Math.PI / 2
  drain.scale.set(1.27, 0.69, 1)
  g.add(drain)
  for (const dz of [-0.205, 0.205])
    for (let i = -5; i <= 5; i++)
      box(g, [x + i * 0.035, 0.022, z + dz], [0.014, 0.01, 0.101], '#8c856f')
  said('shop-squat-pan')

}

export function washBucket(g:T.Group,x:number,y:number,z:number) {
  const said=sections(g)
  const profile = [[0,0],[.164,0],[.202,.413],[.212,.417],[.212,.432],
    [.19,.43],[.154,.018],[0,.018]]
  const pail = new T.Mesh(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),28),
    new T.MeshPhongMaterial({color:'#477778',shininess:39}))
  pail.position.set(x,y,z)
  g.add(pail)
  rod(g,[x,y+.314,z],[x,y+.318,z],.178,'#456265',28)
  wire(g,[[x-.2,y+.38,z],[x-.165,y+.224,z+.12],[x,y+.165,z+.19],
    [x+.165,y+.224,z+.12],[x+.2,y+.38,z]],.005,'#8b836a')
  const red='#b64e39'
  rod(g,[x,y+.322,z],[x,y+.397,z],.082,red,24)
  rod(g,[x,y+.399,z],[x,y+.402,z],.074,'#66362a',24)
  rod(g,[x,y+.37,z+.064],[x,y+.497,z+.23],.013,red)
  said('shop-wash-bucket')
}
