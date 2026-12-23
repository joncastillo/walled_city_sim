import { paintedMap } from '../../../../materials/painted'
import { tag } from '../../../../engine/tag'
import * as T from 'three'
import { coupling, flange, hanger, saddle, stopcock } from '../../../../components/plumbing/pipe-fittings'
import { junctionBox } from '../../../../components/electrical/junction-box'
import { box, random, rod, wire, type XYZ } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { canvasMap } from '../../../../materials/canvas-map'
import { laneEnd, laneStart } from '../../survey/map'

export const waterRuns = [
  {x:-1.3,y:2.85,radius:.04,finish:'#6a3f2b'},
  {x:-1.14,y:3.01,radius:.052,finish:'#353b35'},
  {x:-.96,y:2.85,radius:.064,finish:'#78776a'},
]

export function pipeReturns(g:T.Group,i:number) {
  const {x,y,radius,finish}=waterRuns[i]
  const collar=aged('#705840'), metal=aged(finish)
  const z=laneEnd-.18-.31*i
  bore(g,[[x,y,laneEnd],[x,y,z+.11],[x-.05,y,z+.03],[x-.16,y,z],[-1.55,y,z]],radius,metal)
  rod(g,[-1.507,y,z],[-1.41,y,z],radius*1.38,collar,14)
  rod(g,[x,y,laneEnd+.04],[x,y,laneEnd-.02],radius*1.21,collar,14)

  if(i===2){
    rod(g,[x,y,laneStart-.06],[x,y,laneStart+.05],radius*1.23,collar,16)
    rod(g,[x,y,laneStart+.05],[x,y,laneStart+.079],radius*1.1,metal,6)
  } else {
    const bend=laneStart+.29+.3*i
    bore(g,[[x,y,laneStart],[x,y,bend-.08],[x,y+.024,bend-.023],
      [x,y+.09,bend],[x,3.23,bend]],radius,metal)
    rod(g,[x,3.14,bend],[x,3.19,bend],radius*1.45,collar,16)
  }

  if(i!==1) return
  const lift = g.children.length
  // A separate lift line climbs the blank strip between windows. It passes outside the ledge, then steps back
  // to the wall (x = -1.56) where its stays can reach.
  const at=-10.48
  rod(g,[x,y,at-.06],[x,y,at+.06],.078,collar,14)
  liftLine(g,[[x,y,at],[x,3.12,at],[-.723,3.29,at],[-.768,3.55,at]],[-1.47,-11],-1.56)
  for (const part of g.children.slice(lift)) tag(part, 'lane-lift-line')
}

// The roof-tank lift pipe: up past the ledge from `foot`, back to the wall strip at [x, z], then straight up.
function liftLine(g:T.Group,foot:XYZ[],[x,z]:[number,number],wall:number) {
  const radius=.045, paint=riserPaint(), bent=aged('#465a4c'), collar=aged('#705840'), iron=aged('#4d463c')
  const [,low,at]=foot[foot.length-1]
  bore(g,foot,radius,bent)
  bore(g,[[-.768,low,at],[-.775,low+.13,at],[-.87,low+.25,at-.04],[x+.13,low+.36,z+.11],[x+.015,low+.47,z+.015],[x,low+.62,z]],radius,bent)
  coupling(g,[-.768,low,at],'y',radius)
  rod(g,[x,low+.62,z],[x,8.94,z],radius,paint,18)
  bore(g,[[x,8.94,z],[x-.012,8.99,z],[x-.04,9.015,z],[wall-.02,9.02,z]],radius,bent)
  rod(g,[wall,9.02,z],[wall+.012,9.02,z],radius*2.1,iron,20)
  stopcock(g,[x,4.42,z],'y',radius,-.35)
  for(const height of [4.95,6.95]) flange(g,[x,height,z],'y',radius)
  for(const height of [6.1,8.25]) coupling(g,[x,height,z],'y',radius)
  // Flat-iron stays: a clip round the pipe, a strut and a bolted wall plate.
  for(const height of [4.68,6.55,8.6]) {
    saddle(g,[x,height,z],'y',radius,0)
    for(const s of [-1,1]) rod(g,[x,height,z+s*radius],[wall+.008,height,z+s*radius],.008,iron,6)
    box(g,[wall+.006,height,z],[.012,.07,.17],iron)
    for(const s of [-1,1]) rod(g,[wall+.01,height,z+s*.066],[wall+.026,height,z+s*.066],.012,collar,6)
  }
  // Old rag lagging bound on with wire where the pipe sweats.
  const cloth=lagging()
  for(const [from,to] of [[5.3,5.85],[7.3,7.78]]) {
    rod(g,[x,from,z],[x,to,z],radius*1.42,cloth,18)
    for(let h=from+.03;h<to;h+=(to-from-.06)/3) {
      const tie=new T.Mesh(new T.TorusGeometry(radius*1.46,.0032,6,24),iron)
      tie.rotation.x=Math.PI/2; tie.position.set(x,h,z); g.add(tie)
    }
  }
  // A pressure gauge on a short tee, turned to the lane.
  rod(g,[x,5.12,z],[x+.11,5.12,z],.014,collar,10)
  rod(g,[x+.1,5.12,z],[x+.14,5.12,z],.062,aged('#8d7a46'),24)
  const dial=new T.Mesh(new T.CircleGeometry(.052,32),new T.MeshStandardMaterial({roughness:.25,map:canvasMap(128,128,c=>{
    c.fillStyle='#d9d5c2'; c.fillRect(0,0,128,128); c.strokeStyle=c.fillStyle='#1e1c18'; c.lineWidth=3
    for(let i=0;i<=10;i++){const a=Math.PI*(.75+i*.15); c.beginPath(); c.moveTo(64+44*Math.cos(a),64+44*Math.sin(a)); c.lineTo(64+55*Math.cos(a),64+55*Math.sin(a)); c.stroke()}
    c.font='bold 13px Arial'; c.textAlign='center'; c.fillText('kg/cm\u00b2',64,92)
    c.strokeStyle='#96200f'; c.lineWidth=4; c.beginPath(); c.moveTo(64,64); c.lineTo(92,38); c.stroke(); c.beginPath(); c.arc(64,64,5,0,7); c.fill()
  })}))
  dial.rotation.y=Math.PI/2; dial.position.set(x+.141,5.12,z); g.add(dial)
  // Years of leaks have marked the wall behind each joint: rust running down, lime crusted at the top.
  const stains=canvasMap(128,1024,c=>{
    const r=random(52)
    c.filter='blur(2.5px)'
    for(const height of [8.6,8.25,6.95,6.55,6.1,4.95,4.68,4.42]) {
      const top=(9.1-height)/5*1024
      for(let i=0;i<26;i++) {
        const sx=64+(r()<.5?-1:1)*(14+r()*r()*44), long=30+r()*r()*230, g2=c.createLinearGradient(0,top,0,top+long)
        g2.addColorStop(0,'rgba(128,62,20,'+(.16+r()*.3)+')'); g2.addColorStop(1,'rgba(110,60,24,0)')
        c.fillStyle=g2; c.fillRect(sx,top+r()*26,1+r()*4,long)
      }
      for(let i=0;i<60;i++) { c.fillStyle='rgba(206,204,184,'+r()*.22+')'; c.beginPath(); c.ellipse(64+(r()-.5)*60,top+r()*r()*90,1+r()*3,2+r()*9,0,0,7); c.fill() }
    }
  })
  const marked=new T.Mesh(new T.PlaneGeometry(.46,5),new T.MeshStandardMaterial({map:stains,transparent:true,depthWrite:false,roughness:.85}))
  marked.rotation.y=Math.PI/2; marked.position.set(wall+.014,6.6,z); g.add(marked)
}

// Thick green gloss, blistered through to rust.
function riserPaint() {
  const r=random(61)
  const map=canvasMap(512,128,c=>{
    c.fillStyle='#465a4c'; c.fillRect(0,0,512,128)
    for(let i=0;i<260;i++) { c.fillStyle=i%2?'rgba(24,36,28,.3)':'rgba(150,170,150,.2)'; c.beginPath(); c.ellipse(r()*512,r()*128,3+r()*22,2+r()*9,0,0,7); c.fill() }
    // Each failure is a ragged cluster of flakes, a few large and many pinpricks.
    for(let k=0;k<34;k++) {
      const px=r()*512, py=r()*128, big=2+r()**2*12
      for(let i=0;i<34;i++) {
        c.fillStyle=['#7a431f','#4d2a14','#9a6030'][i%3]
        c.fillRect(px+(r()-.5)*r()*big*4,py+(r()-.5)*r()*big*3,1+r()*big*.45,1+r()*big*.35)
      }
    }
  })
  map.wrapS=map.wrapT=T.RepeatWrapping; map.repeat.set(3,1)
  const turned=map.clone(); turned.center.set(.5,.5); turned.rotation=Math.PI/2; turned.repeat.set(3,1)
  // Cylinders run their texture across; turn it so the blisters follow the pipe on every length.
  return new T.MeshStandardMaterial({map:turned,bumpMap:turned,bumpScale:2,roughness:.4,metalness:.25,emissive:'#ffffff',emissiveMap:turned,emissiveIntensity:.05})
}

function lagging() {
  const r=random(67)
  const map=canvasMap(256,256,c=>{
    c.fillStyle='#968a6c'; c.fillRect(0,0,256,256)
    for(let i=0;i<2600;i++) { c.fillStyle=i%2?'rgba(60,50,32,.4)':'rgba(190,178,148,.35)'; c.fillRect(r()*256,r()*256,i%4<2?7:1.5,i%4<2?1.5:7) }
    for(let i=0;i<9;i++) { c.strokeStyle='rgba(52,40,24,.7)'; c.lineWidth=3+r()*4; const h=r()*256; c.beginPath(); c.moveTo(0,h); c.lineTo(256,h+(r()-.5)*70); c.stroke() }
    for(let i=0;i<50;i++) { c.fillStyle=i%2?'rgba(70,44,20,.35)':'rgba(214,208,186,.3)'; c.beginPath(); c.ellipse(r()*256,r()*256,4+r()*22,8+r()*30,0,0,7); c.fill() }
  })
  return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:3,roughness:.95})
}

// A pipe bent through its points, round enough to stand under. wire() is for flex.
function bore(g:T.Group,points:XYZ[],radius:number,material:T.Material) {
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  g.add(new T.Mesh(new T.TubeGeometry(path,points.length*14,radius,16),material))
}

// Screwed gate valves on each main: hexagon unions, a bonnet and a painted handwheel turned where a hand can reach.
export function waterValves(g:T.Group,i:number) {
  const {x,y,radius}=waterRuns[i]
  const brass=new T.MeshStandardMaterial({color:'#7d6637',roughness:.45,metalness:.75})
  const paint=new T.MeshStandardMaterial({bumpMap:paintedMap('wornenamel','color'),color:['#9a3224','#3c7258','#9a3224'][i],roughness:.55,metalness:.3})
  // Each valve sits between two rusted pipe clips with hemp wound at the joint.
  const hemp=new T.MeshStandardMaterial({bumpMap:paintedMap('hessian','color'),color:'#8a7a58',roughness:1})
  const clip=new T.MeshStandardMaterial({bumpMap:paintedMap('wornenamel','color'),color:'#7a4a2c',roughness:.8,metalness:.3})
  for(const z of [-3.3-i*.34,-7.9-i*.28]){
    for(const s of [-1,1]) rod(g,[x,y,z+s*.038],[x,y,z+s*.068],radius*1.34,brass,6)
    for(const s of [-1,1]) {
      rod(g,[x,y,z+s*.07],[x,y,z+s*.105],radius*1.12,hemp,14)
      rod(g,[x,y,z+s*.19],[x,y,z+s*.215],radius*1.22,clip,14)
      rod(g,[x,y+radius,z+s*.2],[x,y+radius+.09,z+s*.2],.007,clip,6)
    }
    const body=new T.Mesh(new T.SphereGeometry(radius*1.5,16,12),brass)
    body.position.set(x,y,z)
    body.scale.set(1,1,.9)
    rod(g,[x,y,z-.04],[x,y,z+.04],radius*1.12,brass,16)
    // A weeping gland: lime crust and a hanging drop under the body, and a numbered brass tag on its twist of wire.
    const lime=new T.MeshStandardMaterial({color:'#b9b5a4',roughness:.95})
    for(const [dz,r] of [[-.012,.013],[.01,.017],[.026,.009]]) rod(g,[x,y-radius*1.48-r,z+dz],[x,y-radius*1.3,z+dz],r*.6,lime,7)
    const drop=new T.Mesh(new T.SphereGeometry(.0075,8,6),new T.MeshStandardMaterial({color:'#8fa0a0',roughness:.05,metalness:.6}))
    drop.position.set(x,y-radius*1.5-.045,z+.01); drop.scale.y=1.5; g.add(drop)
    rod(g,[x,y-radius,z+.13],[x+.004,y-radius-.07,z+.13],.0014,clip,4)
    rod(g,[x+.001,y-radius-.09,z+.13],[x+.007,y-radius-.09,z+.13],.024,brass,14)
    const valve=new T.Group()
    valve.position.set(x,y,z)
    // Stem toward the lane and down.
    valve.rotation.z=-2.2+i*.12
    const reach=radius*1.5
    rod(valve,[0,reach*.6,0],[0,reach+.025,0],radius*.62,brass,6)
    rod(valve,[0,reach+.025,0],[0,reach+.062,0],.008,brass,8)
    const wheel=new T.Mesh(new T.TorusGeometry(.046,.0068,8,28),paint)
    wheel.rotation.x=Math.PI/2
    wheel.position.y=reach+.058
    valve.add(wheel)
    for(let k=0;k<3;k++){
      const a=k*Math.PI/3
      rod(valve,[-.044*Math.cos(a),reach+.058,-.044*Math.sin(a)],[.044*Math.cos(a),reach+.058,.044*Math.sin(a)],.0045,paint,6)
    }
    g.add(body,valve)
  }
}

export const trunkX=.79
export const trunkY=2.7
export const northBox=laneEnd-.44
export const southBox=laneStart+.44

export function cableEnds(g:T.Group) {
  const steel=aged('#665e4d'), jacket=aged('#3c423c')
  const x=-trunkX
  rod(g,[x,trunkY,northBox],[x,trunkY,southBox],.033,jacket)
  for(let z=laneEnd+2.35;z<laneStart;z+=1.7){
    rod(g,[x,trunkY,z-.024],[x,trunkY,z+.024],.042,steel)
    rod(g,[x,trunkY,z],[x,3.32,z],.009,steel,6)
  }
  const boxes = g.children.length
  for(const z of [northBox,southBox]){
    // The screwed cover looks down at whoever walks under it.
    const joint = junctionBox(.554, .174, .167, { seed: z < 0 ? 2 : 5, tails: 3 })
    joint.position.set(-.568, 2.644, z)
    joint.rotation.x = Math.PI / 2
    g.add(joint)
  }
  for (const part of g.children.slice(boxes)) tag(part, 'lane-junction-box')
  const hangers = g.children.length
  rod(g,[-1.53,3.13,laneEnd+.24],[-.34,3.13,laneEnd+.24],.024,steel)
  for(const run of waterRuns) hanger(g,[run.x,run.y,laneEnd+.24],run.radius,3.11)
  // The trapeze bar itself hangs from the soffit at each end.
  for (const x of [-1.46,-.4]) hanger(g,[x,3.13,laneEnd+.24],.024,3.31)
  for (const part of g.children.slice(hangers)) tag(part, 'lane-pipe-hanger')
  rod(g,[-1.54,2.66,northBox],[-.83,2.66,northBox],.043,jacket)
  const wallBox = junctionBox(.253, .263, .105, { seed: 7 })
  wallBox.position.set(-1.464, 2.66, northBox)
  wallBox.rotation.y = Math.PI / 2
  g.add(tag(wallBox, 'lane-junction-box'))
  wire(g,[[x,2.72,southBox],[x,2.848,southBox],[x,3.23,southBox]],.037,jacket)
  rod(g,[x,3.136,southBox],[x,3.2,southBox],.064,steel,12)
}
