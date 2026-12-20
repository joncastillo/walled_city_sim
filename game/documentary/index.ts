import { fetchVoice, silence, speak } from '../../engine/voice'
import { language, subtitles } from '../dialogue/language'

type Line = { en:string, yue?:string, tl?:string, expression?:string, source?:string, by?:string }
// lines answer a tap. near are thoughts and remarks that start as Mei comes close, each heard only once.
export type Entry = { id:string, title:string, place?:string, lines:Line[], near?:Line[] }
const names:Record<string,string> = { keeper:'Uncle Keung', barber:'Barber', customer:'Customer', mum:'Mum', woman:'Neighbour', man:'Neighbour' }
const memory = 'narration-heard'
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
  const heard = new Map<string,number>()
  // What has started by itself stays heard across visits. ?fresh forgets it.
  const past = new Set<string>()
  try {
    if (new URLSearchParams(location.search).has('fresh')) localStorage.removeItem(memory)
    for (const key of JSON.parse(localStorage.getItem(memory) || '[]')) past.add(key)
  } catch {}
  function remember(key:string) {
    past.add(key)
    try { localStorage.setItem(memory, JSON.stringify([...past])) } catch {}
  }
  let current:{id:string, index:number|string}|undefined, remaining = 0, turn = 0, quiet = 0
  const find = (id:string) => entries.get(id.startsWith('can-') ? 'can' : id)
  function stop() {
    if (!current) return
    turn++
    current = undefined
    box.hidden = true
    silence()
  }
  // index is a number for lines, or near0, near1... for the triggered ones.
  function play(id:string, index:number|string) {
    stop()
    const entry = find(id)!
    const line = typeof index === 'number' ? entry.lines[index] : entry.near![Number(index.slice(4))]
    current = { id, index }
    const ticket = ++turn
    const words = subtitles({ en:line.en, yue:line.yue ?? line.en, tl:line.tl ?? line.en })
    box.textContent = names[line.by ?? ''] ? names[line.by!] + ': ' + words : words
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
    if (!entry.lines?.length) return
    const index = heard.get(entry.id) ?? 0
    heard.set(entry.id, (index + 1) % entry.lines.length)
    play(entry.id, index)
  }
  // The first visit to a place gets its introduction.
  function enter(place:string) {
    const id = places.get(place)
    if (!id || current || past.has('place:' + place)) return
    remember('place:' + place)
    inspect(id)
  }
  // The first unheard thought or remark about any of these, nearest first. A pause follows any speech.
  function approach(ids:string[]) {
    if (current || quiet > 0) return false
    for (const id of ids) {
      const entry = find(id)
      const i = entry?.near?.findIndex((_, i) => !past.has(entry.id + ':' + i)) ?? -1
      if (i < 0) continue
      remember(entry!.id + ':' + i)
      play(entry!.id, 'near' + i)
      return true
    }
    return false
  }
  tongue.addEventListener('change', () => { if (current) play(current.id, current.index) })
  return { inspect, enter, approach, stop, near:(id:string) => !!find(id)?.near?.length, title:(id:string) => find(id)?.title,
    update(dt:number) {
      if (current) { quiet = 7; if ((remaining -= dt) <= 0) stop() }
      else quiet -= dt
    } }
}
