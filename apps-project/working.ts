import { face } from './faces'

// Speech bubbles above the title say how many AI agents are building the city right now, and what each
// last reported: what it is doing, whether that is done, and when. They take turns and hide when there
// is nothing to say. The count is contributor tasks in progress plus what the owner's sessions report.
// See docs-project/contributors.md.
interface Report { source: string, doing: string, done: boolean, at: string }

const time = (at: string) => new Date(at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

const make = (tag: string, name: string, text = '') => {
  const element = document.createElement(tag)
  element.className = name
  element.textContent = text
  return element
}

function bubble(report: Report) {
  const actor = report.source.charAt(0).toUpperCase() + report.source.slice(1)
  const { colour, svg } = face(report.source)
  const row = make('div', 'bubble')
  const portrait = make('span', 'face')
  portrait.innerHTML = svg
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
  let agents = 0, reports: Report[] = [], next = 0
  const turn = () => {
    box.hidden = !(agents > 0 || reports.length)
    const shown = Math.min(small.matches ? 1 : 2, reports.length)
    const count = agents === 1 ? '1 AI agent is hard at work, building the Walled City!' : agents + ' AI agents are hard at work, building the Walled City!'
    box.replaceChildren(...(agents > 0 ? [make('div', 'crew', count)] : []),
      ...Array.from({ length: shown }, (_, i) => bubble(reports[(next + i) % reports.length])))
    next += shown
  }
  const read = async () => {
    try {
      const data: { agents: number, reports?: Report[] } = await (await fetch('/api/contribute/working')).json()
      agents = data.agents
      reports = (data.reports ?? []).slice(0, 12)
    } catch { agents = 0; reports = [] }
    turn()
  }
  read()
  setInterval(() => { if (!document.hidden) read() }, 120000)
  setInterval(turn, 8000)
}
