import { pickIndex } from '../engine/pick-index'
import * as T from 'three'
import { insertArm } from '../components/characters/people/insert-arm'
import { surroundings, type Interest } from '../world/kowloon/kwong-ming/workshop/surroundings'
import { knock } from '../engine/voice'
import { documentary } from '../game/documentary'
import { docAt, docOf } from '../engine/tag'
import './surroundings.css'

export function exploreObjects(scene:T.Scene,camera:T.PerspectiveCamera,mei:T.Object3D) {
  const world = surroundings(scene)
  const main = document.querySelector('main')!
  const narration = documentary(main)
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
  // A sign across a narrow lane cannot be viewed from as far back as its size asks. Stop short of whatever is in the
  // way and widen the lens by as much, so the whole sign stays in the picture.
  let lens:number | undefined, stand = 1
  function frameSign(item:Interest) {
    const view = item.view!, want = view.length()*Math.max(1,.86/camera.aspect)
    const away = view.clone().normalize()
    refresh()
    sight.set(aim.copy(item.at).addScaledVector(away,.15), away)
    sight.layers.enableAll()
    const hit = intersections(sight).find(({object})=>{
      const material = [(object as T.Mesh).material].flat()[0]
      for (let o:T.Object3D|null = object; o; o = o.parent) if (!o.visible || o === mei) return false
      return !(material.transparent && !material.depthWrite)
    })
    const room = hit ? Math.max(.3, hit.distance+.15-.12) : want
    const distance = Math.min(want,room)
    stand = distance/view.length()
    if (distance < want) {
      lens = camera.fov
      camera.fov = Math.min(105, 2*T.MathUtils.radToDeg(Math.atan(Math.tan(T.MathUtils.degToRad(lens)/2)*want/distance)))
      camera.updateProjectionMatrix()
    }
  }
  function close() {
    if (lens !== undefined) { camera.fov = lens; lens = undefined; camera.updateProjectionMatrix() }
    fill.intensity = 0
    active = undefined
    arm.hide()
  }
  function use(item:Interest) {
    if (active || blocked) return
    if (!item.touch) narration.inspect(item)
    if (item.read || item.touch) {
      fill.intensity = item.read ? 2 : .38
      active = item
      elapsed = 0
      if (item.read && !item.touch) frameSign(item)
    }
  }
  function interact() {
    if (active?.read) close()
    else if (near) use(near)
    else if (ahead) narration.inspect(ahead)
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
    const id = seen(ray)
    if (id) return ()=>narration.inspect(id)
  }
  // What the ray meets first, if it is a tagged thing. Anything solid and untagged hides what is behind it.
  let meshes:T.Mesh[] = [], listed = -Infinity
  let intersections = pickIndex([])
  function refresh() {
    if (performance.now()-listed > 4000) {
      listed = performance.now()
      const current: T.Mesh[] = []
      scene.traverse(o => { if (o instanceof T.Mesh) current.push(o) })
      if (current.length !== meshes.length || current.some((o,i) => o !== meshes[i])) {
        meshes = current
        intersections = pickIndex(meshes)
      }
    }
  }
  function seen(ray:T.Raycaster) {
    refresh()
    ray.layers.enableAll()
    for (const {object,distance,faceIndex} of intersections(ray)) {
      if (distance > 16) return
      const material = [(object as T.Mesh).material].flat()[0]
      let shown = true, self = false
      for (let o:T.Object3D|null = object; o; o = o.parent) { shown &&= o.visible; self ||= o === mei }
      if (!shown || self) continue
      const id = docAt(object, faceIndex ?? undefined)
      // A clear pane or a stain with nothing to say lets the tap through to what is behind it.
      if (material.transparent && !material.depthWrite && !(id && narration.title(id))) continue
      return id && narration.title(id) ? id : undefined
    }
  }
  // Anything with a remark to make that Mei has walked up to and that is in view, nearest first.
  const reach = 2.3, spot = new T.Vector3()
  let watched = 0
  function around() {
    const close:{id:string, d:number}[] = []
    for (const o of meshes) {
      const id = docOf(o)
      if (!id || !narration.near(id)) continue
      const geometry = (o as T.Mesh).geometry
      if (!geometry.boundingSphere) geometry.computeBoundingSphere()
      spot.copy(geometry.boundingSphere!.center).applyMatrix4(o.matrixWorld)
      const d = Math.hypot(spot.x-mei.position.x, spot.z-mei.position.z)
      if (d > reach || Math.abs(spot.y-mei.position.y-1.2) > 1.8 || !o.visible) continue
      spot.project(camera)
      if (Math.abs(spot.x) < .9 && Math.abs(spot.y) < .9 && spot.z < 1) close.push({id,d})
    }
    return close.sort((a,b)=>a.d-b.d).map(c=>c.id)
  }
  const sight = new T.Raycaster(), middle = new T.Vector2()
  let ahead:string | undefined, looked = 0
  function frame(item:Interest,dt:number) {
    const view = item.view!
    mei.visible = false
    camera.position.copy(item.at).addScaledVector(view, item.read && !item.touch ? stand : Math.max(1,.86/camera.aspect))
    camera.lookAt(item.at)
    if (!item.touch) return
    const previous = elapsed
    elapsed += dt
    if (previous<.55 && elapsed>=.55) {
      item.touch()
      const can = item.id.startsWith('can-')
      if (can) knock([215,290,385][item.id.charCodeAt(4)-65])
      narration.inspect(item)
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
    if ((watched -= dt) <= 0 && !active) { watched = .5; narration.approach(around()) }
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
    // With nothing to use nearby, offer the story of whatever is in the middle of the view.
    if ((looked -= dt) <= 0) {
      looked = .4
      sight.setFromCamera(middle.set(0,-.1),camera)
      ahead = near || active ? undefined : seen(sight)
    }
    const label = active?.read ? active.read+'  /  Close' : near ? (typeof near.label==='string'?near.label:near.label()) :
      ahead && 'About: '+narration.title(ahead)
    if (button.hidden === !!label) button.hidden = !label
    if (label && button.textContent!==label) button.textContent = label
  }
  return {update,pick, stop:narration.stop, get busy(){return !!active?.touch},
    laundry:()=>narration.inspect('laundry')}
}
