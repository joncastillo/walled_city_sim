import * as T from 'three'
import { insertArm } from '../components/characters/people/insert-arm'
import { surroundings, type Interest } from '../world/kowloon/kwong-ming/workshop/surroundings'
import { knock } from '../engine/voice'
import { thoughts } from '../game/stories/observations'
import './surroundings.css'

export function exploreObjects(scene:T.Scene,camera:T.PerspectiveCamera,mei:T.Object3D) {
  const world = surroundings(scene)
  let onUse: ((id:string)=>boolean) | undefined
  const main = document.querySelector('main')!
  const narration = thoughts(main)
  const fill = new T.AmbientLight(0xfff1da,0)
  scene.add(fill)
  const button = document.createElement('button')
  button.id = 'inspect'
  button.hidden = true
  main.append(button)
  const arm = insertArm(scene,'mei','R')
  const entries = world.items.map(item=>({item,box:new T.Box3().setFromCenterAndSize(item.at,item.size)}))
  const aim = new T.Vector3(), right = new T.Vector3(), hand = new T.Vector3()
  const down = new T.Vector3(0,-1,0)
  let near:Interest | undefined, active:Interest | undefined
  let elapsed = 0, dwell = 0, blocked = true
  function close() {
    fill.intensity = 0
    active = undefined
    arm.hide()
  }
  function use(item:Interest) {
    if (active || blocked) return
    if (!item.touch) narration.say(item.id)
    if (item.read || item.touch) {
      fill.intensity = item.read ? 2 : .38
      active = item
      elapsed = 0
    }
  }
  function interact() {
    if (active?.read) close()
    else if (near) use(near)
    button.blur()
  }
  button.onclick = interact
  window.addEventListener('keydown',e=>{
    if (e.repeat || e.target !== document.body) return
    if (e.code==='KeyF') interact()
    if (e.code==='Escape') { if (active?.read) close(); narration.stop() }
  })
  function allowed(item:Interest,room:string) {
    if (item.room && item.room!==room) return false
    const distance = Math.hypot(item.at.x-mei.position.x,item.at.z-mei.position.z)
    const reach = item.id.startsWith('can-') ? 2.55 : item.touch ? 1.46 : 2.35
    if (distance > reach || Math.abs(mei.position.y)>.35) return false
    if (item.read && item.view && aim.subVectors(mei.position,item.at).dot(item.view)<0) return false
    return true
  }
  let room = ''
  function pick(ray:T.Raycaster) {
    if (blocked) return
    if (active) return active.read ? close : undefined
    let distance = Infinity, hit:Interest | undefined
    for (const {item,box} of entries) {
      if (!allowed(item,room) || !ray.ray.intersectBox(box,aim)) continue
      const d = aim.distanceToSquared(ray.ray.origin)
      if (d < distance) { distance=d; hit=item }
    }
    if (hit) return ()=>use(hit!)
  }
  function frame(item:Interest,dt:number) {
    const view = item.view!
    mei.visible = false
    camera.position.copy(item.at).addScaledVector(view, Math.max(1,.86/camera.aspect))
    camera.lookAt(item.at)
    if (!item.touch) return
    const previous = elapsed
    elapsed += dt
    if (previous<.55 && elapsed>=.55) {
      item.touch()
      const can = item.id.startsWith('can-')
      if (can) knock([215,290,385][item.id.charCodeAt(4)-65])
      if (!onUse?.(item.id)) narration.say(can ? 'can' : item.id, item.id === 'tap')
    }
    const ease = T.MathUtils.smootherstep
    const reach = ease(elapsed,0,.42)-ease(elapsed,.72,1.15)
    const twist = ease(elapsed,.5,.78)
    aim.copy(view).setY(0).normalize().negate()
    right.crossVectors(aim,down).negate()
    hand.copy(item.at).addScaledVector(right,.018+.31*(1-reach))
      .addScaledVector(aim,-.035-.38*(1-reach))
    hand.y += .044-.29*(1-reach)
    aim.addScaledVector(right,-.44).setY(.12).normalize()
    if (item.id==='tap'||item.id==='sink') aim.applyAxisAngle(T.Object3D.DEFAULT_UP,twist*.83)
    arm.place(hand,aim,down,.14+.58*reach)
    if (elapsed>=1.2) close()
  }
  function update(dt:number,place:string,disabled:boolean,walking:boolean) {
    world.update(dt)
    room = place
    blocked = disabled
    if (blocked) {
      close()
      near = undefined
      button.hidden = true
      narration.stop()
      return
    }
    narration.update(dt)
    if (walking && active?.read) close()
    if (active) frame(active,dt)
    camera.updateMatrixWorld()
    let best = Infinity, choice:Interest|undefined
    if (!active) for (const {item} of entries) {
      if (!allowed(item,room)) continue
      aim.copy(item.at).project(camera)
      if (Math.abs(aim.x)>.93 || Math.abs(aim.y)>.94 || Math.abs(aim.z)>1) continue
      const score = Math.hypot(aim.x,aim.y)+item.at.distanceTo(mei.position)*.18-(item.touch ? .1 : 0)
      if (score<best) { best=score; choice=item }
    }
    dwell = choice===near ? dwell+dt : 0
    near = choice
    if (near?.automatic && dwell>.42) narration.say(near.id,true)
    const label = active?.read ? active.read+'  /  Close' : near && (typeof near.label==='string'?near.label:near.label())
    if (button.hidden === !!label) button.hidden = !label
    if (label && button.textContent!==label) button.textContent = label
  }
  return {update,pick, say:narration.say, register:narration.register, listen(fn:typeof onUse){onUse=fn},get busy(){return !!active?.touch},get reading(){return !!active?.read},
    laundry:()=>narration.say('laundry')}
}
