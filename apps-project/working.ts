import { face } from './faces'

// Speech bubbles above the title say how many AI agents are building the city right now, and what they
// report: what one is doing, whether that is done, and when. Each message shows once, when it is new,
// and then goes. On arrival only messages from the last ten minutes count. The count is contributor tasks in progress plus what the owner's sessions report.
// See docs-project/contributors.md.
// pic is a contributor's picture: face:SEED for a cartoon they chose, or the stored name of their own picture.
interface Report { source: string, doing: string, done: boolean, at: string, pic?: string }

const time = (at: string) => new Date(at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

const fresh = 10 * 60000, stay = 30000
const make = (tag: string, name: string, text = '') => {
  const element = document.createElement(tag)
  element.className = name
  element.textContent = text
  return element
}

function bubble(report: Report) {
  const actor = report.source.charAt(0).toUpperCase() + report.source.slice(1)
  const pic = report.pic ?? ''
  const { colour, svg } = face(pic.startsWith('face:') ? pic.slice(5) : report.source)
  const row = make('div', 'bubble')
  const portrait = make('span', 'face')
  if (/^[0-9a-f]{32}\.(jpg|png|webp)$/.test(pic)) portrait.append(Object.assign(new Image(), { src: '/api/contribute/file/' + pic, alt: '' }))
  else portrait.innerHTML = svg
  const speech = make('div', 'speech')
  const title = make('strong', 'actor', actor)
  title.style.color = colour
  const head = make('div', 'head')
  head.append(title, make('time', 'when', (report.done ? '' : 'since ') + time(report.at)))
  speech.append(head, make('span', 'details', report.done ? 'I just finished ' + report.doing + '!' : 'I am working on ' + report.doing + '.'))
  row.append(portrait, speech)
  return row
}

export function working() {
  const box = document.querySelector<HTMLElement>('#working')!
  const small = matchMedia('(pointer: coarse), (max-width: 600px)')
  const crew = make('div', 'crew')
  const seen = new Set<string>()
  let waiting: Report[] = [], first = true, showing = 0
  const turn = () => {
    const room = small.matches ? 1 : 2
    while (waiting.length && showing < room) {
      const row = bubble(waiting.shift()!)
      box.append(row)
      showing++
      setTimeout(() => { row.remove(); showing--; turn() }, stay)
    }
    box.hidden = crew.hidden && !showing
  }
  crew.hidden = true
  box.append(crew)
  const read = async () => {
    try {
      const data: { agents: number, reports?: Report[] } = await (await fetch('/api/contribute/working')).json()
      crew.hidden = !(data.agents > 0)
      crew.textContent = data.agents === 1 ? '1 AI agent is hard at work, building the Walled City!' : data.agents + ' AI agents are hard at work, building the Walled City!'
      const news = (data.reports ?? []).filter(report => {
        const key = report.source + report.done + report.doing
        const old = seen.has(key) || (first && Date.now() - Date.parse(report.at) > fresh)
        seen.add(key)
        return !old
      })
      // Oldest first, and only the latest dozen if more arrived than can be shown.
      waiting = [...waiting, ...news.sort((a, b) => Date.parse(a.at) - Date.parse(b.at))].slice(-12)
      first = false
    } catch { crew.hidden = true }
    turn()
  }
  read()
  setInterval(() => { if (!document.hidden) read() }, 60000)
}
