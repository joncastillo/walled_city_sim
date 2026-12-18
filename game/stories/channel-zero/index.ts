import * as T from 'three'
import { language, subtitles } from '../../dialogue/language'
import type { Scene, Voice } from '../../dialogue'
import { fetchVoice, silence, speak } from '../../../engine/voice'
import { receiver } from './receiver'
import scenes from './lines.json'
import timing from './voices/timing.json'
import './style.css'

const clips = import.meta.glob<string>('./voices/*.mp3', { query: '?url', import: 'default', eager: true })
function voice(key: string): Voice {
  return { url: clips['./voices/' + key + '.mp3'], ...(timing as unknown as Record<string, Omit<Voice,'url'>>)[key] }
}
const tracks = scenes.map(scene => ({
  ...scene,
  lines: scene.lines.map((line,i) => ({
    ...line, voice: { tl: voice(scene.with+'-'+i+'-tl'), en: voice(scene.with+'-'+i+'-en'), yue: voice(scene.with+'-'+i+'-yue') },
  })),
}))
export function warnings(progress: {
  readonly hasSauce: boolean
  readonly hasNoodles: boolean
  readonly heardSignal: boolean
  collectSauce(): void
}): Scene[] {
  const lines = (id:string) => tracks.find(s => s.with === id)!.lines
  const salon = [...lines('barber'), ...lines('customer')]
  const keeper = lines('keeper')
  return [
    {
      with: 'barber', room: 'Barber shop', name: 'the barber and customer',
      greeting: salon,
      get lines() {
        return lines(progress.heardSignal ? 'return' : 'waiting')
      },
    },
    {
      with: 'keeper', room: 'Provisions shop', name: 'Uncle Keung',
      greeting: [keeper[1], keeper[0]],
      get lines() {
        if (!progress.hasSauce) return [...lines('request'), keeper[2]]
        if (progress.heardSignal) return lines('after')
        return lines(progress.hasNoodles ? 'ready' : 'sauce')
      },
      onComplete() { if (!progress.hasSauce) progress.collectSauce() },
    },
  ]
}
export function channelZero(scene:T.Scene, camera:T.PerspectiveCamera, mei:T.Object3D, arrival:boolean, conclude: () => void) {
  const tv = receiver(scene)
  const control = document.querySelector<HTMLSelectElement>('#tongue')!
  const title = document.querySelector('header small')!
  title.textContent = 'Kowloon / Channel Zero'
  const panel = document.createElement('button')
  panel.id = 'broadcast'
  const label = document.createElement('b')
  const words = document.createElement('span')
  const hint = document.createElement('em')
  panel.append(label, words, hint)
  document.querySelector('main')!.append(panel)
  let part: 'intro' | 'signal' | 'reveal' | 'ending' | null = arrival ? 'intro' : null
  let playing = false, ended = false, elapsed = 0, length = 0, take = 0
  const objective = document.querySelector<HTMLElement>('#objective')!

  function render() {
    panel.hidden = !part
    panel.classList.toggle('signal', part === 'signal' || part === 'reveal')
    objective.hidden = !!part
    if (!part) return
    const line = tracks.find(s => s.with === part)!.lines[0]
    const tongue = language()
    const track = line.voice[tongue]
    label.textContent = part === 'signal' ? 'CH 00   /   KIT' : 'CHANNEL ZERO   /   MEI'
    words.textContent = subtitles(line)
    hint.textContent = playing ? 'Tap to skip' : 'Tap or move to begin'
    if (!playing) return
    const current = ++take
    silence()
    elapsed = 0
    length = track.seconds + 1
    if (control.value === 'off') return
    void fetchVoice(track.url).then(buffer => {
      if (current !== take || !part) return
      length = elapsed + buffer.duration + 1
      speak(buffer, part === 'signal' ? 'radio' : 'thought')
    }).catch(() => {})
  }
  function finish(interrupted = false) {
    if (!part) return
    if (!interrupted) silence()
    if (part === 'signal' && !interrupted) {
      part = 'reveal'
      render()
      return
    }
    if (part === 'reveal' && !interrupted) {
      tv.off()
      part = 'ending'
      render()
      return
    }
    if (part !== 'intro') {
      title.textContent = 'Channel Zero / Prologue complete'
      tv.off()
      conclude()
    }
    take++
    part = null
    playing = false
    render()
  }
  function begin() {
    if (!part || playing) return
    playing = true
    render()
  }
  panel.onclick = () => { panel.blur(); playing ? finish() : begin() }
  control.addEventListener('change', () => { if (part) render() })
  window.addEventListener('pointerdown', e => {
    if (e.target instanceof HTMLCanvasElement || e.target === document.querySelector('#pad')) begin()
  })
  window.addEventListener('keydown', e => {
    if (!part || e.repeat || e.target !== document.body) return
    if (e.code === 'Escape' || (playing && e.code === 'Space')) finish()
    else begin()
  })
  render()
  return {
    get active() { return !!part },
    update(dt:number, speaking:boolean, home:boolean, supper:boolean) {
      if (speaking || (home && part === 'intro')) finish(true)
      if (supper && !ended && tv.waiting(dt, mei.position, home) && !speaking) {
        ended = true
        part = 'signal'
        begin()
      }
      if (!part || !playing) return
      elapsed += dt
      if (part === 'signal' || part === 'reveal') {
        if (!home) { silence(); return finish(true) }
        mei.visible = false
        tv.show(camera, elapsed, part === 'reveal')
      }
      if (elapsed >= length) finish()
    },
  }
}
