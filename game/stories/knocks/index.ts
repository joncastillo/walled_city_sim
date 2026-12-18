import * as T from 'three'
import { knock, whistle } from '../../../engine/voice'
import { knocks } from './story'
import { practiceBoard, doorPicture } from './board'
import type { StoryEvent } from '../episode'
import './style.css'

import type { Chapter, WorldActions } from '..'
import lines from './lines.json'

const clips = import.meta.glob<string>('./voices/*.mp3', { query:'?url', import:'default', eager:true })

export function trail(scene:T.Scene, camera:T.PerspectiveCamera, mei:T.Object3D, objects:WorldActions, guide:()=>void): Chapter {
  objects.register(lines,clips)
  const story = knocks()
  const board = practiceBoard(scene,story.tiles)
  const tv = scene.getObjectByName('test-screen') as T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>
  const screen = tv.getWorldPosition(new T.Vector3())
  const set = new T.Box3().setFromCenterAndSize(screen,new T.Vector3(.55,.42,.45))
  const tap = scene.getObjectByName('street-tap')!
  let inspecting = false, solved = 0, started = false
  let place = '', cans = false
  const main = document.querySelector('main')!
  const centre = scene.getObjectByName('can-B')!.position.clone()
  centre.y = .25
  function send(event:StoryEvent) {
    const cue = story.dispatch(event)
    if (cue?.inspect) {
      inspecting = true
      main.classList.add('at-board')
    }
    if (cue?.picture) {
      tv.material.map = doorPicture()
      tv.material.color.set('#ffffff')
      solved = 3.8
    }
    if (cue?.thought && !cue.picture) objects.say(cue.thought)
    if (cue?.picture) knock(580)
    if (cue?.thought === 'reply') {
      knock(385,.45)
      knock(290,.75)
      knock(215,1.05)
    }
    guide()
    return !!cue
  }
  objects.listen(id=>{
    const handled = send({type:'touch', id})
    if (id === 'tap' || id.startsWith('can-')) cans = story.coding
    return handled
  })
  function close() {
    inspecting = false
    main.classList.remove('at-board')
    solved = 0
    guide()
  }
  window.addEventListener('keydown',e=>{
    if (e.code==='Escape' || e.code.startsWith('Arrow') || /^Key[WASD]$/.test(e.code)) cans = false
    if (!inspecting || e.repeat) return
    if (e.code==='Escape') close()
    if (!solved && /^Digit[1-9]$/.test(e.code)) turn(Number(e.code.slice(-1))-1)
  })
  function turn(tile:number) {
    send({type:'rotate',tile})
    knock(135)
    board.turn(tile)
  }
  return {
    get complete() { return story.complete },
    get notebook() { return story.coding },
    get busy() { return inspecting },
    get objective() {
      if (!inspecting) return story.objective
      return solved ? 'The bulb lit. A picture is coming through.'
        : "Kit's practice board\nTurn the discs to connect the battery to the bulb. Follow the bright copper. Click outside to step back."
    },
    pick(ray:T.Raycaster) {
      if (!started || (story.complete && !inspecting)) return
      const hit = ray.intersectObject(board.panel)[0]
      if (inspecting) {
        if (!hit || solved) return close
        const tile = board.tile(hit.uv!)
        return () => { if (tile >= 0) turn(tile) }
      }
      if (place !== 'Repair stall' || screen.distanceTo(mei.position)>2.65) return
      if (story.tuning && (hit || ray.ray.intersectsBox(set)))
        return () => send({type:'touch', id:'board'})
    },
    update(dt:number, room:string, supplies:boolean, home:boolean, available:boolean) {
      place = room
      if (!started && supplies) {
        started = true
        send({type:'supplies'})
      }
      if (inspecting) {
        mei.visible = false
        if (solved > 0 && solved < 2.8) {
          camera.position.copy(screen)
          camera.position.z += Math.max(.52,.4/camera.aspect)
          camera.lookAt(screen)
        } else board.update(camera,dt)
        if (solved > 0) {
          const before = solved
          solved -= dt
          if (before >= 2.8 && solved < 2.8) objects.say('image')
          if (solved <= 0) close()
        }
        return
      }
      if (cans) {
        if (!available || mei.position.distanceTo(centre)>2.1) cans = false
        else {
          mei.visible = false
          const back = Math.max(1.15,.74/camera.aspect)
          camera.position.set(centre.x,centre.y+back*.73,centre.z-back)
          camera.lookAt(centre.x,centre.y+.12,centre.z)
        }
      }
      if (!started || !available) return
      const pos = mei.position
      if (home) sendOnce('home')
      else if (room === 'Repair stall') sendOnce('repair')
      else if (pos.distanceTo(tap.position)<2.2) sendOnce('standpipe')
    },
  }
  function sendOnce(place:'home'|'repair'|'standpipe') {
    const cue = story.dispatch({type:'enter',place})
    if (cue?.thought === 'echoes' || cue?.thought === 'snow') whistle()
    if (cue?.thought) objects.say(cue.thought)
  }
}
