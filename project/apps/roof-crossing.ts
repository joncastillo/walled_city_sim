// A deliberate action at either end also works on a touch screen.
import { Quaternion, Vector3, type PerspectiveCamera } from 'three'
import { nearestCrossing } from '../world/kowloon/ground/city/roof-plan'
import { crossingPath, type RoofStep } from '../world/kowloon/ground/city/roof-path'
import { ladderPose } from '../components/characters/mei/ladder'
import { roofViewClear } from '../world/kowloon/ground/city/roof-view'
import type { mei } from '../components/characters/mei'

export function roofCrossing(girl:ReturnType<typeof mei>) {
  const pos = girl.model.position, climb = ladderPose(girl)
  const button = document.createElement('button')
  button.id = 'roof-cross'
  button.type = 'button'
  button.hidden = true
  button.setAttribute('aria-keyshortcuts','Space')
  document.querySelector('main')!.append(button)
  let chosen = false, elapsed = 0
  let path:ReturnType<typeof crossingPath>|undefined
  const buttonLabel = (text:string) => {
    if (button.textContent!==text) {
      button.textContent = text
      button.title = text+' (Space)'
    }
    button.hidden = !text
  }
  button.onclick = () => { chosen = true }
  window.addEventListener('keydown',e => {
    if (e.code!=='Space' || button.hidden || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return
    if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable], dialog, button')) return
    e.preventDefault()
    chosen = true
  })
  function cancel() {
    path = undefined
    chosen = false
    buttonLabel('')
  }
  function advance(dt:number,paused:boolean) {
    if (!path) {
      const near = paused ? undefined : nearestCrossing(pos)
      if (chosen && near) {
        path = crossingPath(pos,girl.model.rotation.y,near)
        elapsed = 0
      }
      chosen = false
      buttonLabel(!near || path ? '' : near.way.kind==='ladder' ? near.end ? 'Climb down' : 'Climb up' : 'Cross to next roof')
    }
    if (!path) return
    if (!paused) elapsed += Math.min(.08,dt)
    const step = path.sample(elapsed)
    if (step.done) path = undefined
    return step
  }
  function pose(step:RoofStep,dt:number) {
    if (step.up) climb(step.phase,step.rungs,step.base,step.top,step.weight,dt)
  }
  const offset = new Vector3(), focus = new Vector3(), original = new Quaternion()
  function frame(camera:PerspectiveCamera,step:RoofStep) {
    // The regular boom contracts in mid-air. Stay on the low side of the wall during a climb.
    const t = step.view
    if (t<=0) return
    const angle = step.front+(step.up ? .40 : .16)
    const reach = step.up ? 1.97 : 2.36
    offset.set(Math.sin(angle)*reach,step.up ? 1.24 : 1.55,Math.cos(angle)*reach).add(pos)
    focus.copy(pos).y+=step.up ? .8 : .85
    original.copy(camera.quaternion)
    camera.position.lerp(offset,t)
    camera.lookAt(focus)
    camera.quaternion.slerp(original,1-t)
    if (t>.2) girl.model.visible = true
  }
  return {advance,cancel,pose,frame,clear:roofViewClear}
}
