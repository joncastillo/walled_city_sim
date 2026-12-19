import * as T from 'three'
import { person, loadPeople } from '../../components/characters/people'
import { plasticChair } from '../../components/household/plastic-chair'
import { plankShelf } from '../../components/retail/plank-shelf'
import { good, loadGoods } from '../../components/retail/goods'
import takes from './takes.json'
import { bottlePass } from './bottle'
import { faceTrack, spokenAt, voices } from './english'
import { chairContacts } from './chair'

const v = (x=0,y=0,z=0) => new T.Vector3(x,y,z)
const up = v(0,1,0)
const smooth = T.MathUtils.smoothstep
const beats = [[0,'Rise from the chair'],[47,'Walk to the shelf'],[98,'Reach for the bottle'],
  [143,'Clear the shelf'],[154,'Offer the bottle to Mei'],[197,'Mei takes the bottle'],
  [212,'Walk back to the chair'],[315,'Sit down']]

function setWorld(bone, quaternion) {
  bone.quaternion.copy(bone.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(quaternion))
}
function basis(x,y,z) {
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
}
function direction(points,a,b) { return points[b].clone().sub(points[a]).normalize() }

// Rebuild the bend plane on each frame, so elbows keep their hinge when the keeper turns.
function limb(points, start, bones, upper, lower, sign, body) {
  const a = direction(points,start,start+1), b = direction(points,start+1,start+2)
  const x = a.clone().cross(b).multiplyScalar(sign)
  if (x.lengthSq() < .002) x.copy(v(1,0,0).applyQuaternion(body)).projectOnPlane(a)
  x.normalize()
  const y = a.negate()
  setWorld(bones[upper],basis(x,y,x.clone().cross(y).normalize()))
  const second = b.negate()
  const nextX = x.clone().projectOnPlane(second).normalize()
  setWorld(bones[lower],basis(nextX,second,nextX.clone().cross(second).normalize()))
}

// Keep the pickup stance through the exchange. Redirect the original walk back
// from the shelf to the chair so the return still uses each take's own steps.
function directPassFrames(take) {
  const pickup=take[142], departure=take[243][0], chair=take[314][0]
  const dx=departure[0]-chair[0], dz=departure[2]-chair[2]
  const tx=pickup[0][0]-chair[0], tz=pickup[0][2]-chair[2]
  const yaw=Math.atan2(tx,tz)-Math.atan2(dx,dz)
  const scale=Math.hypot(tx,tz)/Math.hypot(dx,dz)
  return take.map((original,frame)=>{
    if(frame<142 || frame>=314)return original
    if(frame<=211)return pickup
    const sample=243+(frame-211)*71/103
    const a=take[Math.floor(sample)], b=take[Math.ceil(sample)]
    const pose=a.map((joint,j)=>joint.map((n,k)=>T.MathUtils.lerp(n,b[j][k],sample%1)))
    const mix=smooth(frame,211,234)
    const angle=yaw*(1-smooth(frame,287,314))
    const c=Math.cos(angle), s=Math.sin(angle)
    return pose.map(([x,y,z],j)=>{
      const rx=pose[0][0]-chair[0], rz=pose[0][2]-chair[2]
      const ax=x-pose[0][0]+scale*rx, az=z-pose[0][2]+scale*rz
      const dest=[chair[0]+c*ax+s*az,y,chair[2]-s*ax+c*az]
      return dest.map((n,k)=>T.MathUtils.lerp(pickup[j][k],n,mix))
    })
  })
}

function stage(canvas, take) {
  const frames=directPassFrames(take)
  const renderer = new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true})
  renderer.setSize(750,535,false)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene()
  scene.background = new T.Color('#d9d4c7')
  const camera = new T.OrthographicCamera(-1.74,1.74,1.24,-1.24,.1,30)
  camera.position.set(-1.85,2.15,5.1)
  camera.lookAt(.79,.94,.28)
  scene.add(new T.HemisphereLight('#fff1db','#b5a796',2.1))
  const sun = new T.DirectionalLight('#fff1d8',2.4)
  sun.position.set(-2.5,5,3)
  sun.castShadow=true
  sun.shadow.mapSize.set(1024,1024)
  sun.shadow.normalBias=.015
  scene.add(sun)
  const floor=new T.Mesh(new T.PlaneGeometry(30,30),new T.MeshStandardMaterial({color:'#b7b3a6',roughness:1}))
  floor.rotation.x=-Math.PI/2
  floor.receiveShadow=true
  scene.add(floor)
  const keeper=person('keeper',{top:'#6f8b80',bottom:'#4a4650'})
  const mei=person('mei')
  const keeperFace=faceTrack(keeper), meiFace=faceTrack(mei)
  const {bones}=keeper
  const scale=bones.hips.position.y
  const at=(x,y,z)=>v(x,y,z).multiplyScalar(scale)
  scene.add(keeper.model,mei.model)
  mei.model.rotation.y=.1
  mei.model.position.copy(at(1.06,0,1.03))
  const shelf=plankShelf(1.1,[{y:.78*scale,kind:'tins',stack:1},{y:1.18*scale,kind:'boxes',stack:1},{y:1.69*scale,kind:'tins',stack:0}],.26,6)
  shelf.rotation.y=-Math.PI/2
  shelf.position.copy(at(1.85,0,-.53))
  const chair=plasticChair()
  scene.add(shelf,chair)
  const settle=chairContacts(chair,keeper,scale,frames)
  const onShelf=at(1.624,1.69,.205)
  const bottle=good(scene,'sauce',onShelf.toArray())
  scene.traverse(o=>{if(o.isMesh && o!==floor){o.castShadow=true;o.receiveShadow=true}})
  const hold = at(1.29,1.26,.66)
  const shelfFront=shelf.position.x-.26
  // Find the surface directly beneath the bottle on the uneven top plank.
  shelf.updateMatrixWorld(true)
  const topRay=new T.Raycaster(onShelf.clone().addScaledVector(up,.09),v(0,-1,0))
  const boards=shelf.children.filter(o=>o.geometry?.type==='BoxGeometry')
  const surface=topRay.intersectObjects(boards,false)[0]
  if(surface)onShelf.y=surface.point.y+.001
  const pass=bottlePass(keeper,mei,bottle,onShelf,hold,shelfFront)
  const wideEye=camera.position.clone(), wideAim=v(.79,.94,.28)
  function draw(frame){
    // Give the waiting listener room to fidget and quiet both bodies during the pass.
    const passing=smooth(frame,160,190)*(1-smooth(frame,213,236))
    keeper.idle(frame/30,.3*(1-passing))
    mei.idle(frame/30,1-passing)
    const points=frames[frame].map(([x,y,z])=>v(x,y,z).multiplyScalar(.001*scale))
    const hipX=direction(points,22,26)
    const spine=direction(points,0,4)
    const forward=hipX.clone().cross(spine).normalize()
    const body=basis(hipX,forward.clone().cross(hipX).normalize(),forward)
    bones.hips.position.copy(points[0])
    setWorld(bones.hips,body)
    const chestX=direction(points,11,17)
    const chestZ=chestX.clone().cross(spine).normalize()
    setWorld(bones.torso,basis(chestX,chestZ.clone().cross(chestX).normalize(),chestZ))
    const headX=direction(points,8,9)
    const headY=direction(points,5,6)
    const headZ=headX.clone().cross(headY).normalize()
    setWorld(bones.head,basis(headX,headZ.clone().cross(headX).normalize(),headZ))
    for(const [side,arm,leg] of [['L',11,22],['R',17,26]]){
      limb(points,arm,bones,'arm'+side,'elbow'+side,1,body)
      limb(points,leg,bones,'hip'+side,'knee'+side,-1,body)
      const toe=direction(points,leg+2,leg+3)
      const footX=toe.clone().cross(up).normalize()
      setWorld(bones['ankle'+side],basis(footX,footX.clone().cross(toe).normalize(),toe.negate()))
    }
    if(document.querySelector("#contacts").checked)settle(frame,points)
    bones.torso.rotateY(-.54*smooth(frame,148,191)*(1-smooth(frame,211,234)))
    bones.handR.quaternion.identity()
    mei.bones.handR.quaternion.identity()
    pass(frame)
    const line=spokenAt(frame/30)
    keeperFace(line?.by==='keeper' ? line : null,frame/30)
    meiFace(line?.by==='mei' ? line : null,frame/30)
    // Show both hands in profile through the pass. Return to the approved sit view.
    const profile=smooth(frame,148,179)*(1-smooth(frame,216,252))
    camera.position.lerpVectors(wideEye,v(-3.8,1.85,1.55),profile)
    camera.lookAt(wideAim.clone().lerp(v(.96,1.04,.44),profile))
    camera.zoom=1+.30*profile
    camera.updateProjectionMatrix()
    renderer.render(scene,camera)
  }
  draw.joints=()=>({
    ...Object.fromEntries(["hips","ankleL","ankleR","elbowR","handR","elbowL","handL","gripR","tipsR","endsR"].map(key=>[key,bones[key].getWorldPosition(v()).toArray()])),
    bottle:bottle.position.toArray(), shelfFront, pickupHeight:onShelf.y,
    reachRotations:["armR","elbowR","handR"].map(key=>bones[key].quaternion.toArray()),
    mei:Object.fromEntries(["elbowR","handR","elbowL","handL","gripR","tipsR","endsR"].map(key=>[key,mei.bones[key].getWorldPosition(v()).toArray()])),
  })
  return draw
}

await Promise.all([loadPeople(),loadGoods()])
const draws=[...document.querySelectorAll('canvas')].map((canvas,i)=>stage(canvas,takes[i?'Kimodo':'MotionBricks']))
const play=document.querySelector('#play'), seek=document.querySelector('#seek'), speed=document.querySelector('#speed')
let audible=false, playing=true, elapsed=0, previous=performance.now(), last=-1
function display(frame){
  for(const draw of draws) draw(frame)
  const line=spokenAt(frame/30)
  document.querySelector('#caption').textContent=line ? (line.by==='mei' ? 'Mei: ' : 'Uncle Keung: ')+line.en : ''
  seek.value=frame
  document.querySelector('#beat').textContent=beats.filter(([start])=>start<=frame).at(-1)[1]
  document.querySelector('#time').textContent=(frame/30).toFixed(1)+' / 12.0 s'
  last=frame
}
function advance(now){
  if(playing)elapsed=(elapsed+Math.max(0,now-previous)*.001*Number(speed.value))%12
  voices(elapsed,playing && audible,Number(speed.value))
  previous=now
  const frame=Math.min(359,Math.floor(elapsed*30+1e-7))
  if(last!==frame)display(frame)
  requestAnimationFrame(advance)
}
play.disabled=false
play.onclick=()=>{playing=!playing;play.textContent=playing?'Pause':'Play'}
seek.oninput=()=>{elapsed=Number(seek.value)/30;display(Number(seek.value))}
window.studyFrame=frame=>{playing=false;elapsed=frame/30;display(frame);return draws.map(draw=>draw.joints())}
display(0)
requestAnimationFrame(advance)

document.querySelector("#contacts").onchange=()=>display(last)

document.querySelector('#english').onclick=()=>{
  audible=true
  playing=true
  play.textContent='Pause'
  elapsed=0
  previous=performance.now()
  // Unlock both recordings during this gesture on browsers that restrict autoplay.
  voices(.2,true,Number(speed.value))
  voices(7.55,true,Number(speed.value))
  voices(0,false,1)
  display(0)
}
