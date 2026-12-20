import { fetchVoice, silence, speak } from '../../engine/voice'
import { language, subtitles } from '../dialogue/language'

type Line = { en:string, yue?:string, tl?:string, expression?:string, source?:string }
export type Entry = { id:string, title:string, place?:string, lines:Line[] }
const files = import.meta.glob<Entry[]>('./lines/*.json', { eager:true, import:'default' })
const sounds = import.meta.glob<string>('./voices/*.mp3', { eager:true, query:'?url', import:'default' })
const entries = new Map(Object.values(files).flat().map(entry => [entry.id, entry]))
const places = new Map([...entries.values()].filter(e => e.place).map(e => [e.place!, e.id]))

export function documentary(parent:HTMLElement) {
  const box = document.createElement('div')
  box.id = 'thought'
  box.hidden = true
  box.setAttribute('aria-live','polite')
  parent.append(box)
  const tongue = document.querySelector<HTMLSelectElement>('#tongue')!
  const heard = new Map<string,number>(), visited = new Set<string>()
  let current:{id:string, index:number}|undefined, remaining = 0, turn = 0
  const find = (id:string) => entries.get(id.startsWith('can-') ? 'can' : id)
  function stop() {
    if (!current) return
    turn++
    current = undefined
    box.hidden = true
    silence()
  }
  function play(id:string, index:number) {
    stop()
    const entry = find(id)!, line = entry.lines[index]
    current = { id, index }
    const ticket = ++turn
    box.textContent = subtitles({ en:line.en, yue:line.yue ?? line.en, tl:line.tl ?? line.en })
    box.hidden = false
    // Reading time until the recording, if any, says otherwise.
    remaining = 3 + line.en.length / 16
    if (tongue.value === 'off') return
    const clip = (code:string) => sounds['./voices/' + entry.id + '-' + index + '-' + code + '.mp3']
    const url = clip(language()) ?? clip('en')
    if (url) void fetchVoice(url).then(buffer => {
      if (ticket !== turn) return
      remaining = buffer.duration + .85
      speak(buffer, 'thought')
    }).catch(() => {})
  }
  // Each call moves on to the next thing there is to say about it.
  function inspect(item:{id:string}|string) {
    const id = typeof item === 'string' ? item : item.id
    const entry = find(id)
    if (!entry) return
    const index = heard.get(entry.id) ?? 0
    heard.set(entry.id, (index + 1) % entry.lines.length)
    play(entry.id, index)
  }
  // The first visit to a place gets its introduction.
  function enter(place:string) {
    const id = places.get(place)
    if (!id || current || visited.has(place)) return
    visited.add(place)
    inspect(id)
  }
  tongue.addEventListener('change', () => { if (current) play(current.id, current.index) })
  return { inspect, enter, stop, title:(id:string) => find(id)?.title,
    update(dt:number) { if (current && (remaining -= dt) <= 0) stop() } }
}
