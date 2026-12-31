import { fetchVoice, silence, speak, voiceTurn } from '../../../engine/voice'
import { language, subtitles, type Tongue } from '../dialogue/language'
import { cityEntry } from './city-parts'

type Line = { en:string, yue?:string, tl?:string, hi?:string, de?:string, fr?:string, es?:string, expression?:string, source?:string, by?:string }
// lines answer a tap. near is the only speech that starts by itself, as Mei comes close: a saying, belief or
// custom of Hong Kong about the thing in front of her, heard only once.
// read is a sign or poster read out in English. It comes first, then takes its turn with the others.
export type Entry = { id:string, title:string, place?:string, read?:Line, lines:Line[], near?:Line[] }
const names:Record<string,string> = { keeper:'Uncle Keung', barber:'Barber', customer:'Customer', mum:'Mum', woman:'Neighbour', man:'Neighbour' }
const memory = 'culture-heard'
const files = import.meta.glob<Entry[]>('./lines/*.json', { eager:true, import:'default' })
const entries = new Map(Object.values(files).flat().map(entry => [entry.id, entry]))
const find = (id: string) => entries.get(id.startsWith('can-') ? 'can' : id) ?? entries.get(cityEntry(id) ?? '')

export function writtenNarrations(id: string, tongue: Tongue) {
  const entry = find(id)
  if (!entry) return
  const text = (line: Line) => line[tongue] ?? line.en
  return { title: entry.title, narrations: (entry.lines ?? []).map((line, cue) => ({ text: text(line), cue })),
    triggered: [...(entry.near ?? []).map((line, i) => ({ text: text(line), cue: 'near' + i, trigger: 'On approach' })),
      ...(entry.read ? [{ text: text(entry.read), cue: 'read', trigger: 'On reading' }] : [])] }
}

export function documentary(parent:HTMLElement) {
  const box = document.createElement('div')
  box.id = 'thought'
  box.hidden = true
  box.setAttribute('aria-live','polite')
  parent.append(box)
  const tongue = document.querySelector<HTMLSelectElement>('#tongue')!
  // What each thing has left to say, in random order, and what it said last.
  const bags = new Map<string,(number|string)[]>(), last = new Map<string,number|string>()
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
  const voice = voiceTurn()
  let heard: (() => number) | undefined
  function stop() {
    if (!current) return
    turn++
    current = undefined
    heard = undefined
    box.hidden = true
    voice.release()
  }
  // index is a number for lines, read for a sign's reading, or near0, near1... for the triggered ones.
  function play(id:string, index:number|string) {
    if (!voice.take()) return false
    if (current) silence()
    heard = undefined
    const entry = find(id)!
    const line = typeof index === 'number' ? entry.lines[index] : index === 'read' ? entry.read! : entry.near![Number(index.slice(4))]
    current = { id, index }
    const ticket = ++turn
    // A line not yet written in a language shows in English.
    const words = subtitles({ en:line.en, yue:line.yue ?? line.en, tl:line.tl ?? line.en, hi:line.hi ?? line.en, de:line.de ?? line.en, fr:line.fr ?? line.en, es:line.es ?? line.en })
    box.textContent = names[line.by ?? ''] ? names[line.by!] + ': ' + words : words
    box.hidden = false
    // Reading time until the recording, if any, says otherwise.
    remaining = 3 + line.en.length / 16
    if (tongue.value === 'off') return true
    const clip = (code:string) => import.meta.env.BASE_URL + 'narration/' + entry.id + '-' + index + '-' + code + '.mp3'
    // A line not yet recorded in this language is heard in English; with no recording at all, only the words show.
    void fetchVoice(clip(language())).catch(() => fetchVoice(clip('en'))).then(buffer => {
      if (ticket !== turn) return
      heard = speak(buffer, 'thought')
      remaining = buffer.duration + .85
    }).catch(() => {})
    return true
  }
  // Each call says something else about it, in no fixed order, until everything has been said.
  function inspect(item:{id:string}|string) {
    // Reserve the line during loading too. A rejected tap must not consume a cue.
    if (current && tongue.value !== 'off') return
    const id = typeof item === 'string' ? item : item.id
    const entry = find(id)
    if (!entry) return
    const all:(number|string)[] = [...(entry.read ? ['read'] : []), ...(entry.lines || []).map((_, i) => i)]
    if (!all.length) return
    let bag = bags.get(entry.id)
    const first = !bag
    if (!bag?.length) bag = [...all]
    let at = first && entry.read ? 0 : Math.floor(Math.random() * bag.length)
    if (bag.length > 1 && bag[at] === last.get(entry.id)) at = (at + 1) % bag.length
    if (!play(entry.id, bag[at])) return
    const [index] = bag.splice(at, 1)
    bags.set(entry.id, bag)
    last.set(entry.id, index)
  }
  // The first unheard thought or remark about any of these, nearest first. A pause follows any speech.
  // A line that has started is heard to the end, even if Mei walks away.
  function approach(ids:string[]) {
    if (current || quiet > 0) return false
    for (const id of ids) {
      const entry = find(id)
      const i = entry?.near?.findIndex((_, i) => !past.has(entry.id + ':' + i)) ?? -1
      if (i < 0) continue
      if (!play(entry!.id, 'near' + i)) return false
      remember(entry!.id + ':' + i)
      return true
    }
    return false
  }
  tongue.addEventListener('change', () => { if (current) play(current.id, current.index) })
  return { inspect, approach, stop, get speaking() { return !!current },
    replay(id: string, cue: number | string) {
      if (current && tongue.value !== 'off') return
      if (find(id)) play(id, cue)
    },
    near:(id:string) => !!find(id)?.near?.length, title:(id:string) => find(id)?.title,
    reads:(id:string) => !!find(id)?.read,
    update(dt:number) {
      if (current) {
        quiet = 7
        // The audio clock pauses when the browser suspends sound.
        if (heard ? heard() >= remaining : (remaining -= dt) <= 0) stop()
      }
      // Leave a beat after a conversation before another automatic thought.
      // An explicit tap can still play as soon as the speakers finish.
      else if (voice.blocked) quiet = Math.max(quiet - dt, 1.5)
      else quiet -= dt
    } }
}
