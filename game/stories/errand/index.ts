import * as T from 'three'
import type { Person } from '../../../components/characters/people'
import type { ChapterFactory } from '..'
import { shopping, pickupTime } from './shopping'
import { supper } from './supper'
import { fetchVoice, silence, speak } from '../../../engine/voice'
import scenes from './lines.json'
import { captions, subtitles } from '../../dialogue/language'
import tagalog from './voices/thought-0-tl.mp3'
import english from './voices/thought-0-en.mp3'
import cantonese from './voices/thought-0-yue.mp3'

export function errand(scene: T.Scene, camera: T.PerspectiveCamera, player: Person, keeper: T.Object3D, createChapter: ChapterFactory) {
  const mei = player.model
  const shop = shopping(scene,player,keeper)
  const initial = new T.Vector3()
  const meal = supper(scene)
  const tray = scene.getObjectByName('birthday-tray')!
  const centre = tray.getWorldPosition(new T.Vector3())
  const nests = tray.children.filter(n => n.name === 'noodle-nest').reverse()
  const picked: T.Object3D[] = []
  let inspect = false, nearTray = false, nearTable = false
  let lift = 0, focus = 0
  const spot = new T.Vector3()
  const trayBox = new T.Box3().setFromCenterAndSize(centre.clone().add(new T.Vector3(0,.045,0)), new T.Vector3(.7,.11,.5))
  const tableBox = new T.Box3().setFromCenterAndSize(meal.centre.clone().add(new T.Vector3(0,0,-.302)), new T.Vector3(.65,.2,1.1))

  const objective = document.querySelector<HTMLElement>('#objective')!
  let sauce = false
  let noodles = false
  let served = false
  let done = false
  let concluded = false
  const language = document.querySelector<HTMLSelectElement>('#tongue')!
  const line = scenes[0].lines[0]
  let remembered = false, remaining = 0, take = 0

  function remember() {
    remembered = true
    remaining = 11
    const current = ++take
    silence()
    guide()
    if (language.value === 'off') return
    void fetchVoice(language.value === 'tl' ? tagalog : language.value === 'en' ? english : cantonese).then(sound => {
      if (current === take && remaining > 0) {
        remaining = sound.duration + 1.5
        speak(sound, 'thought')
      }
    }).catch(() => {})
  }
  language.addEventListener('change', () => {
    if (remaining > 0) remember()
  })

  captions.addEventListener('change',guide)
  const chapter = createChapter(guide)
  function guide() {
    objective.classList.toggle('exercise', !remaining && chapter.notebook)
    if (remaining > 0 && captions.value === 'on') {
      objective.textContent = "Mei's thoughts\n" + subtitles(line)
    } else if (inspect) {
      objective.textContent = 'Long noodles for a long life. Pick two rings without gaps. (' + picked.length + '/2)\nClick a nest to take it, or click outside the tray to step back.'
    } else if (concluded) {
      objective.textContent = 'Prologue complete - All missions finished.\nYou can keep exploring the Walled City.'
    } else if (done && !focus) {
      objective.textContent = "The kitchen light keeps dipping.\nGo through the opening beside the bed and check the little TV."
    } else if (done) {
      objective.textContent = '"Happy birthday, Mum."\nMum cuts the egg in two. I watch her measure the halves. I still get the bigger one.'
    } else if (served) {
      objective.textContent = 'One egg between us. Mum always gives it to me. Click the table to give it to her.'
    } else if (chapter.objective) {
      objective.textContent = chapter.objective
    } else if (nearTable) {
      objective.textContent = 'Click the table to make supper for Mum.'
    } else if (sauce && noodles) {
      objective.textContent = 'Supper for two.\nTake the stairs opposite the noodles. Pass the bar to our red door on 3/F.'
    } else if (sauce) {
      objective.textContent = 'Soy sauce in hand, thanks to Uncle Keung.\nNext door, pick up noodles for two at the workshop.'
    } else if (noodles) {
      objective.textContent = 'Birthday noodles for Mum.\nTalk to Uncle Keung next door at the provisions shop for soy sauce.'
    } else {
      objective.textContent = "Mum's birthday supper\nAsk Uncle Keung for soy sauce at the provisions shop. The barber across the lane knows Kit."
    }
  }
  guide()


  function choose(nest: T.Object3D) {
    if (!inspect || lift > 0 || picked.includes(nest)) return
    if (!nest.userData.whole) {
      objective.textContent = "That one's cut. Follow the loop all the way around. Find two without gaps."
      return
    }
    picked.push(nest)
    initial.copy(nest.position)
    lift = pickupTime
    guide()
  }
  function act() {
    if (done || lift > 0 || focus > 0) return
    if (remaining > 0) {
      silence()
      remaining = 0
    }
    if (nearTray) inspect = !inspect
    else if (nearTable && !served) {
      shop.putDown(meal.centre)
      meal.cook(picked)
      served = true
      focus = 3.05
    } else if (nearTable) {
      meal.share()
      done = true
      focus = 3.6
    }
    guide()
  }
  window.addEventListener('keydown', e => {
    if (e.repeat || e.target !== document.body) return
    if (inspect && /^Digit[1-6]$/.test(e.code)) choose(nests[Number(e.code.slice(-1)) - 1])
    if ((e.code === 'Space' && (nearTray || nearTable)) || (inspect && e.code === 'Escape')) act()
  })
  function pick(ray: T.Raycaster) {
    const puzzle = chapter.pick(ray)
    if (puzzle) return puzzle
    if (lift > 0 || focus > 0 || done) return
    if (inspect) {
      const nest = nests.find(n => n.visible && ray.ray.distanceToPoint(n.getWorldPosition(spot)) < .095)
      if (nest) return () => choose(nest)
      if (!ray.ray.intersectsBox(trayBox)) return act
      return () => {}
    } else if ((nearTray && ray.ray.intersectsBox(trayBox)) || (nearTable && ray.ray.intersectsBox(tableBox))) return act
  }
  return {
    conclude() { concluded = true; guide() },
    get hasSauce() { return sauce },
    get hasNoodles() { return noodles },
    get heardSignal() { return concluded },
    get occupied() { return shop.busy || inspect || focus>0 || remaining>0 },
    get busy() { return chapter.busy || shop.busy || lift > 0 || focus > 0 },
    get finished() { return done && focus === 0 },
    remember,
    pick,
    collectSauce() {
      if (sauce) return
      sauce = true
      shop.collect()
      guide()
    },
    update(dt: number, atHome: boolean, speaking: boolean, room:string) {
      meal.update(dt)
      shop.update(dt,camera)
      if (atHome && !remembered) remember()
      if (remaining > 0) {
        remaining = Math.max(0, remaining - dt)
        if (!atHome) {
          silence()
          remaining = 0
        }
        if (!remaining) guide()
      }
      chapter.update(dt,room,sauce && noodles,atHome,!speaking && !remaining && !focus && !done && !shop.busy)
      const pos = mei.position
      if (lift > 0) {
        lift = Math.max(0, lift - dt)
        const nest = picked[picked.length - 1]
        shop.pickup(nest,initial,lift)
        if (!lift) {
          nest.visible = false
          noodles = picked.length === 2
          if (noodles) inspect = false
          guide()
        }
      }
      nearTray = !speaking && !noodles && Math.abs(pos.y) < .3 && pos.z < centre.z &&
        Math.hypot(pos.x - centre.x, pos.z - centre.z) < 1.65 && pos.x > 1.7
      if (!nearTray && inspect) { inspect = false; guide() }
      const home = !speaking && atHome && chapter.complete && noodles && sauce && tableBox.distanceToPoint(pos) < 1.85
      if (nearTable !== home) { nearTable = home; guide() }
      const finishing = done && focus > 0
      if (!home) focus = 0
      focus = Math.max(0, focus - dt)
      if (finishing && !focus) guide()
      if (inspect || focus > 0) {
        mei.visible = false
        const point = inspect ? centre : meal.centre
        const h = Math.max(.65, .63 / camera.aspect)
        camera.position.copy(point).add(spot.set(0, h, inspect ? -.14 : .14))
        camera.lookAt(point)
      }
    },
  }
}
