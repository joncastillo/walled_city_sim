import { backWorkshop, cutDoorway, workshopFrame } from './back-workshop'
import { bibCock, crossHead } from '../../../../components/plumbing/bib-tap'
import { shadeLift } from '../../../../components/architecture/self-light'
import { dampStone } from './stone-damp'
import { tag } from '../../../../../engine/tag'
import { hose } from '../../../../components/plumbing/rubber-hose'
import { hoseSleeve } from '../../../../components/plumbing/hose-sleeve'
import { standpipeWear } from './wall-wear'
import { runningWater } from './running-water'
import { bucketAt, clearOfBucket, railDrips, standpipeBucket } from './standpipe-bucket'
import { waterCan } from '../../../../components/household/water-can'
import * as T from 'three'
import { standpipeWall, stucco } from './standpipe-wall'
import { standpipePost } from './standpipe-post'
import { standpipePipework } from './standpipe-pipework'
import { standpipeMan } from './standpipe-man'
import { standpipeDoorway } from './standpipe-doorway'
import { standpipeOverhead } from './standpipe-overhead'
import { standpipeBeam } from './standpipe-beam'
import { standpipeBundle } from './standpipe-bundle'
import { standpipeLitter } from './standpipe-litter'
import { standpipeYard } from './standpipe-yard'
import { standpipeFloor } from './standpipe-floor'
import { rubble } from '../../../../components/props/worn-stone'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod, wire, random } from '../../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { wallFinish } from '../../../../materials/wall-finish'
import { canvasMap } from '../../../../materials/canvas-map'

// Old galvanising: dull zinc spangle, white bloom, and rust brown where water sits on it.
function galvanised() {
  const map = canvasMap(256, 256, c => {
    const r = random(344)
    c.fillStyle = '#777a72'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 700; i++) {
      const x = r() * 256, y = r() * 256, s = 3 + r() * 9
      c.fillStyle = ['rgba(186,190,180,.28)', 'rgba(52,54,48,.25)', 'rgba(132,138,132,.3)'][i % 3]
      c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s * r(), y); c.lineTo(x, y + s * r()); c.lineTo(x - s, y + s * .3); c.fill()
    }
    for (let i = 0; i < 90; i++) {
      c.fillStyle = i % 3 ? 'rgba(112,62,28,.5)' : 'rgba(214,210,194,.45)'
      c.beginPath(); c.ellipse(r() * 256, r() * 256, 1 + r() * r() * 11, 1 + r() * r() * 16, 0, 0, 7); c.fill()
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .7, metalness: .6, roughness: .46 })
}

export function standpipe(shell: T.Group, z: number, scene:T.Scene) {
  const g = new T.Group()
  g.position.z = z
  shell.add(g)
  const wall = wallFinish('cement', 87, '#ada693', 1.16)
  const back=box(g,[0,1.59,.99],[4.14,3.18,.2],wall)
  // The doorway to the back workshop is cut through the back wall.
  back.geometry = cutDoorway(4.14, 3.18, .2)
  box(g,[0,-.063,.45],[4.14,.126,.9],wall)
  // The right-hand side wall is the coarse pinkish render of study-14.
  const render = stucco()
  const sides=[-1,1].map(side => box(g,[side*2.008,1.59,.46],[.126,3.175,.884],side<0?render:wall))
  box(g,[0,3.088,.445],[3.89,.18,.89],wall)
  for (const part of g.children) tag(part, 'lane-standpipe-wall')
  standpipeWear(sides)
  for (const part of g.children) if (part instanceof T.Mesh) shadeLift(part, .08)
  standpipeWall(g)
  // The frame of the doorway and the lit room behind it.
  workshopFrame(g)
  tag(backWorkshop(g), 'lane-back-workshop')
  // The concrete kerb under the gate, stopping where the raised floor takes over.
  const kerb = g.children.length
  box(g,[-.488,.04,.53],[1.528,.08,.325],wall)
  for (const part of g.children.slice(kerb)) tag(part, 'lane-standpipe-step')
  // The folding gate, pier, raised floor and side window behind the taps, then the floor before them.
  standpipeYard(g)
  standpipeFloor(g)
  const iron = aged('#8e8774')
  const cement = wallFinish('cement', 91, '#b7afa0',1.4)
  // P26: a squared pale block with rounded shoulders stands between the taps.
  g.add(tag(standpipePost(-.257), 'lane-standpipe-post'))
  const taps = g.children.length
  const galv = galvanised()
  rod(g,[-.98,.765,-.26],[.99,.765,-.26],.028,iron,16)
  for (const x of [-.96,.98]) rod(g,[x,0,-.26],[x,.765,-.26],.024,iron)
  const rng = random(33)
  for (const [i,x] of [-.84,-.52,.35,.66,.89].entries()) {
    rod(g,[x,.765,-.26],[x,.765,-.31],.019,iron)
    bibCock(g,[x,.765,-.36])
    if (i === 1) runningWater(scene,new T.Vector3(x,.854,z-.36),new T.Vector3(x,.68,z-.43),bucketAt.water,true,bucketAt.radius)
    else {
      // A cast cross head on the spindle, turned a different way on each tap.
      const head = new T.Group()
      head.position.set(x,.856,-.36)
      head.rotation.y = i * .7
      head.scale.setScalar(.82)
      crossHead(head)
      g.add(head)
    }
    // A cast tee with a raised bead at each mouth, then the socket that takes the cock.
    const fitting = (profile: [number, number][], at: number, turn: 'run' | 'branch', sides = 24) => {
      const shape = new T.LatheGeometry(profile.map(([r, along]) => new T.Vector2(r, along)), sides)
      if (turn === 'run') shape.rotateZ(-Math.PI/2)
      else shape.rotateX(-Math.PI/2)
      const part = new T.Mesh(shape, galv)
      part.position.set(x, .765, at)
      g.add(part)
    }
    fitting([[.027,-.05],[.0345,-.049],[.037,-.045],[.037,-.038],[.0315,-.033],[.0305,0],[.0315,.033],[.037,.038],[.037,.045],[.0345,.049],[.027,.05]], -.26, 'run')
    fitting([[.026,0],[.025,.022],[.0305,.026],[.0305,.034],[.028,.037],[.019,.0375]], -.26, 'branch')
    fitting([[.019,0],[.025,.001],[.025,.016],[.019,.018]], -.297, 'branch', 6)
    // A hose pushed on the nose is held by a screw clip.
    if (i !== 1) {
      const clip = new T.Mesh(new T.CylinderGeometry(.019,.019,.011,24,1,true),galv)
      clip.position.set(x,.69,-.43)
      g.add(clip)
      box(g,[x+.021,.69,-.43],[.009,.012,.011],galv)
    }
    // Each climbs close by the curtain before it turns for the sleeve, so that it does not cross the signs.
    if (i !== 1) for (const part of hose(g,[[x,.69,-.43],[x,.105,-.423],[x+.12,.036,-.31],
      [-.68-i*.025,.06,-.19],[-.7-i*.025,1.8,-.133],[-.76-i*.025,2.62,-.34],[-1.27,2.85,-1.13]],.015,'#4d6458',{ joint: .12 })) tag(part, 'lane-hoses')
  }
  // A rag knotted round the rail, its tail hanging.
  const rag = new T.MeshStandardMaterial({ color: '#a29a84', roughness: 1, side: T.DoubleSide })
  const knot = new T.Mesh(new T.TorusKnotGeometry(.027,.014,40,6,2,3),rag)
  knot.position.set(-.405,.765,-.26)
  knot.rotation.y = Math.PI/2
  g.add(knot)
  const tail = new T.PlaneGeometry(.11,.2,8,10), at = tail.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i), v = .1 - at.getY(i)
    at.setXYZ(i, u*(.45+v*3.4), at.getY(i)-Math.abs(u)*.3*v*4, Math.sin(u*90+v*9)*.012*v*5)
  }
  tail.computeVertexNormals()
  const hang = new T.Mesh(tail,rag)
  hang.position.set(-.41,.65,-.296)
  g.add(hang)
  standpipePipework(g, iron)
  // The lamp hardly reaches under the rail: a little fill, in each part's own colour, keeps the fittings legible.
  for (const part of g.children.slice(taps)) shadeLift(tag(part, 'tap'), .07, true)
  standpipeMan(g)
  const sleeve = g.children.length
  // Hoses pass through their own sleeve, separate from the overhead pipes.
  hoseSleeve(g,[-1.27,3.17,-1.13])
  for (const part of g.children.slice(sleeve)) tag(part, 'lane-hose-sleeve')
  const loops = g.children.length
  const colors = ['#374b46','#925042','#a59872','#405c64','#343432']
  for (let i=0;i<15;i++) {
    const x = -.42 - rng()*.3
    const bottom = .04 + rng()**2*1.19
    const depth = -.06 - rng()*.21
    hose(g,[[x,3.18,depth],[x-.03,bottom+.21,depth],[x-.08,bottom,depth],
      [x-.13,bottom+.2,depth],[x-.09,2.18+rng()*.52,depth],
      [x*.4,2.57+rng()*.38,-.75],[-1.27,2.85,-1.13]],.009+.008*rng(),colors[i%5],{ joint: i%4===1 ? .2 : 0 })
  }
  // A batten holds the curtain of hose off the floor, each run lashed to it with wire and rag.
  rod(g,[-.98,2.12,-.3],[-.26,2.16,-.3],.018,'#5a4632',8)
  for (let i=0;i<9;i++) {
    const x=-.93+i*.079+(i%3)*.012
    const tie=new T.Mesh(new T.TorusGeometry(.026,.006,6,16),new T.MeshStandardMaterial({color:['#a29a84','#8a3a2a','#6a6a62'][i%3],roughness:.9}))
    tie.position.set(x,2.125+i*.004,-.295)
    tie.rotation.y=Math.PI/2
    g.add(tie)
    wire(g,[[x,2.1,-.29],[x+.012,2.04,-.285],[x-.004,1.98,-.29]],.004,'#8d8772')
  }
  for (const part of g.children.slice(loops)) tag(part, 'lane-hoses')
  // Rag and wire wound round the hose mouth at the sleeve.
  for (let k=0;k<5;k++) {
    const lash=new T.Mesh(new T.TorusGeometry(.078+(k%2)*.008,.011,6,22),new T.MeshStandardMaterial({color:k%2?'#8d8264':'#a29a84',roughness:1}))
    lash.position.set(-1.27,2.9+k*.022,-1.13)
    lash.rotation.x=Math.PI/2+(k-2)*.08
    g.add(tag(lash,'lane-hose-sleeve'))
  }
  for (const [i,id] of ['A','B','C'].entries()) {
    const can = waterCan(['#99382a','#847348','#3d736c'][i],['\u4e09\u6a13B','\u9673\u8a18','\u4e8c\u6a13'][i], [.17,.09,.13][i])
    can.name = 'can-'+id
    // Set down by hand, so no two stand quite square.
    can.position.set(1.78-i*.3,0,z-[.6,.63,.57][i])
    can.rotation.y = Math.PI + [.2,-.12,.33][i]
    scene.add(tag(can, 'can'))
  }
  const stones = g.children.length
  for(let i=0;i<8;i++){
    const x=-1.72+rng()*.61
    const radius=.052+.08*rng(), stone=rubble(radius,i+1)
    stone.position.set(x,stone.userData.sink,rng()*.33-.18)
    stone.rotation.set((rng()-.5)*.3,rng()*6,(rng()-.5)*.3)
    g.add(stone)
    // Three have rolled clear of the hoses, out where the splash reaches them.
    if(i%3===0) stone.position.set(-1.72+i*.07,stone.userData.sink,-.34-i*.025)
    dampStone(g,stone,radius,i+1)
    // Chips broken off lie round each lump.
    for(let k=0;k<3;k++){
      const chip=rubble(.012+.014*((i+k)%3)/2,i*5+k+20)
      chip.position.set(stone.position.x+(k-1)*radius*1.1,chip.userData.sink,stone.position.z+(k%2?1:-1)*radius)
      chip.rotation.y=i+k*2
      g.add(chip)
    }
  }
  for (const part of g.children.slice(stones)) tag(part, 'lane-stones')
  // The curtain hangs close by the post, so the walker sees the right-hand wall past it (study-14).
  // Low runs beside the post stay clear of its plinth.
  const clearOfPost = (path: [number, number, number][]) => path.map(([x,y,z]): [number, number, number] =>
    [y < .9 && z > -.55 && z < .03 ? Math.min(x,-.29) : x, y, z])
  // P26: a curtain of hoses and flex falls behind the taps and lies looped about the floor, with a bucket among them.
  const curtain = g.children.length
  const jackets = ['#2a2724','#35302b','#24211e','#6d5a3e','#8a7556','#7c2a26','#2f3d38','#a8233a']
  const flex = random(261)
  for (let i=0;i<46;i++) {
    const x = -.28 - flex()*.4, depth = .08 + flex()*.55, foot = -.3 - flex()*.9, sway = (flex()-.5)*.2
    const radius = .006 + flex()**2*.016, colour = jackets[Math.floor(flex()*flex()*8)]
    hose(g,clearOfBucket(clearOfPost([[x+(flex()-.5)*.25,3.15,depth],[x+sway,2.1+flex()*.3,depth-.04],[x-sway*.7,1.15+flex()*.3,depth-.1],
      [x+sway*.4,.42+flex()*.25,depth+foot*.25],[x+(flex()-.5)*.35,radius+.012,depth+foot*.5],[x+(flex()-.5)*.6,radius+.006,foot*.55]])),radius,colour,
      { joint: i%7===3 ? .66 : 0 })
  }
  for (let i=0;i<9;i++) {
    const x = -.52 + (flex()-.5)*.5, z0 = -.12 + (flex()-.5)*.3, round = .12 + flex()*.16, lift = .012 + flex()*.05
    hose(g,clearOfBucket(clearOfPost([0,1,2,3,4,5,6,7,8].map(k => [x+Math.cos(k*.83+i)*round,lift+Math.sin(k*1.7)*.008,z0+Math.sin(k*.83+i)*round*.6] as [number,number,number]))),.009+flex()*.008,jackets[i%5])
  }
  for (const part of g.children.slice(curtain)) tag(part, 'lane-hoses')
  for (const path of [[[.62,.5,-.24],[.5,.1,-.38],[.16,.028,-.52],[-.2,.028,-.6],[-.54,.028,-.67],[-.9,.028,-.62]],
    [[.98,.7,-.3],[1.02,.2,-.42],[.8,.028,-.6],[.4,.028,-.72],[.1,.028,-.64],[-.3,.028,-.8]],
    [[-.36,.68,-.43],[-.3,.2,-.5],[-.42,.028,-.66],[-.8,.028,-.56],[-1.2,.028,-.7]]] as [number,number,number][][])
    // Where they cross the foreground slab (standpipe-floor.ts) they lie on top of it.
    for (const part of hose(g,clearOfBucket(path.map(([x,y,z]): [number, number, number] => [x, x<0 && z<-.55 ? Math.max(y,.047) : y, z])),.022,'#26231f',{ joint: .45 })) tag(part, 'lane-hoses')
  const bucket = g.children.length
  standpipeBucket(g)
  for (const part of g.children.slice(bucket)) shadeLift(tag(part, 'lane-standpipe-post'), .09, true)
  railDrips(g, [[-.8,.73,-.26],[-.48,.73,-.26],[.31,.73,-.26],[.93,.73,-.26],[-.84,.742,-.306],[.66,.742,-.306]])
  const high = g.children.length
  for(let i=0;i<5;i++){
    const v=1.74+i*.17
    // They pass over the signs on the right-hand wall.
    wire(g,[[-2.03,2.88+i*.022,.517],[-1.6,2.83+i*.033,.42],[-1.25,2.72+i*.045,.32],[-.88,v-.123,.23],
      [.69,v+.12,.18],[1.88,v+.35,.19],[1.89,3.04,.24]],.011,colors[i])
  }
  for (const part of g.children.slice(high)) tag(part, 'wires')
  standpipeDoorway(g)
  standpipeBeam(g)
  standpipeOverhead(g)
  standpipeBundle(g)
  standpipeLitter(g)
}
