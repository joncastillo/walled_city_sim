import { fetchVoice, silence, speak } from '../../../engine/voice'
import { subtitles, type Words } from '../../dialogue/language'
import scenes from './lines.json'

const sounds = import.meta.glob<string>('./voices/*.mp3', { query:'?url', import:'default', eager:true })

export function thoughts(parent:HTMLElement) {
  const box = document.createElement('div')
  box.id = 'thought'
  box.hidden = true
  box.setAttribute('aria-live','polite')
  parent.append(box)
  const language = document.querySelector<HTMLSelectElement>('#tongue')!
  const entries = new Map<string,Words & {clips:Record<string,string>}>()
  function register(lines:typeof scenes, clips:Record<string,string>) {
    for (const entry of lines) {
      if (entries.has(entry.with)) throw Error('Duplicate thought ' + entry.with)
      entries.set(entry.with,{...entry.lines[0],clips})
    }
  }
  register(scenes,sounds)
  const heard = new Set<string>()
  let current = '', remaining = 0, turn = 0
  function stop() {
    if (!current) return
    turn++
    current = ''
    box.hidden = true
    silence()
  }
  function say(id:string, automatic=false) {
    if (automatic && (current || heard.has(id))) return
    const line = entries.get(id)
    if (!line) return
    stop()
    heard.add(id)
    current = id
    const ticket = ++turn
    const tongue = language.value
    box.textContent = subtitles(line)
    box.hidden = false
    remaining = 5.5
    if (tongue==='off') return
    void fetchVoice(line.clips['./voices/'+id+'-0-'+tongue+'.mp3']).then(buffer=>{
      if (ticket !== turn) return
      remaining = buffer.duration+.85
      speak(buffer,'thought')
    }).catch(()=>{})
  }
  language.addEventListener('change',()=>{ if (current) say(current) })
  return { register, say, stop, update(dt:number) {
    if (current && (remaining-=dt)<=0) stop()
  }}
}
