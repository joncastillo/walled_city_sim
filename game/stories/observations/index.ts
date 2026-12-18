import { fetchVoice, silence, speak } from '../../../engine/voice'
import { subtitles, type Words } from '../../dialogue/language'

type Clips = Record<string,string>
type Scene = {with:string, lines:Words[]}
type Observation = Scene & {
  description:string
  dialogue_first_seen:number[]
  dialogue_already_seen:number[]
}
type Take = {line:Words, clips:Clips, key:string}
const sounds = import.meta.glob<string>('./voices/*.mp3', { query:'?url', import:'default', eager:true })
const scripts = import.meta.glob<Observation>('./objects/*.json', {import:'default', eager:true})
const objects = new Map(Object.values(scripts).map(script=>[script.with,script]))

export function thoughts(parent:HTMLElement) {
  const box = document.createElement('div')
  box.id = 'thought'
  box.hidden = true
  box.setAttribute('aria-live','polite')
  parent.append(box)
  const language = document.querySelector<HTMLSelectElement>('#tongue')!
  const entries = new Map<string,Take>()
  function register(lines:Scene[], clips:Clips) {
    for (const entry of lines) {
      if (entries.has(entry.with) || objects.has(entry.with)) throw Error('Duplicate thought ' + entry.with)
      entries.set(entry.with,{line:entry.lines[0],clips,key:entry.with+'-0'})
    }
  }
  const history = new Map<object|string,{clicked:boolean,last:number}>()
  let current:Take|undefined, remaining = 0, turn = 0
  function stop() {
    if (!current) return
    turn++
    current = undefined
    box.hidden = true
    silence()
  }
  function play(take:Take) {
    stop()
    current = take
    const ticket = ++turn
    const tongue = language.value
    box.textContent = subtitles(take.line)
    box.hidden = false
    remaining = 5.5
    if (tongue==='off') return
    void fetchVoice(take.clips['./voices/'+take.key+'-'+tongue+'.mp3']).then(buffer=>{
      if (ticket !== turn) return
      remaining = buffer.duration+.85
      speak(buffer,'thought')
    }).catch(()=>{})
  }
  function inspect(item:{id:string}|string, automatic=false) {
    const id = typeof item==='string' ? item : item.id
    const script = objects.get(id.startsWith('can-') ? 'can' : id)
    const prior = history.get(item)
    if (!script || (automatic && (current || prior))) return
    const pool = prior?.clicked ? script.dialogue_already_seen : script.dialogue_first_seen
    const choices = pool.filter(index=>index!==prior?.last)
    const index = choices[Math.floor(Math.random()*choices.length)] ?? pool[0]
    history.set(item,{clicked:!automatic,last:index})
    play({line:script.lines[index],clips:sounds,key:script.with+'-'+index})
  }
  function say(id:string) {
    const take = entries.get(id)
    if (take) play(take)
    else inspect(id)
  }
  language.addEventListener('change',()=>{ if (current) play(current) })
  return { register, inspect, say, stop, update(dt:number) {
    if (current && (remaining-=dt)<=0) stop()
  }}
}
