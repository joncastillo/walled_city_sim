import { anonymous, credentials } from './visit'
import { face } from './faces'
import { said } from './said'

// Speech bubbles above the title say how many AI agents are building the city right now, and what they
// report: what one is doing, whether that is done, and when. A message appears only when it is new, at
// the top, pushing older ones down until they fade. The whole feed can be hidden.
// See docs/contributors.md.
// pic is a contributor's picture: face:SEED for a cartoon they chose, or the stored name of their own picture.
// colour is the colour they chose for their bubbles. Without one the bubble takes the colour of the cartoon.
interface Report { source: string, doing: string, done: boolean, at: string, pic?: string, colour?: string }

const time = (at: string) => new Date(at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

const fresh = 10 * 60000, stay = 60000

// Everything that sits below an element, which moves when it grows.
const after = (element: Element) => {
  const found: Element[] = []
  for (let next = element.nextElementSibling; next; next = next.nextElementSibling) found.push(next)
  return found
}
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
  if (!anonymous && /^[0-9a-f]{32}\.(jpg|png|webp)$/.test(pic)) portrait.append(Object.assign(new Image(), { src: '/api/contribute/file/' + pic, alt: '' }))
  else portrait.innerHTML = svg
  const speech = make('div', 'speech')
  const title = make('strong', 'actor', actor)
  row.style.setProperty('--tint', /^#[0-9a-f]{6}$/.test(report.colour ?? '') ? report.colour! : colour)
  const head = make('div', 'head')
  head.append(title, make('time', 'when', (report.done ? '' : 'since ') + time(report.at)))
  speech.append(head, make('span', 'details', said(report.doing, report.done)))
  row.append(portrait, speech)
  return row
}

export function working() {
  const box = document.querySelector<HTMLElement>('#working')!
  const small = matchMedia('(pointer: coarse), (max-width: 600px)')
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  const crew = make('span', 'crew')
  const toggle = make('button', 'toggle') as HTMLButtonElement
  toggle.type = 'button'
  const bar = make('div', 'bar')
  bar.append(crew, toggle)
  const list = make('div', 'feed')
  box.append(bar, list)

  // What was already shown is remembered, so a reload does not show it again.
  const stored = (key: string) => { try { return localStorage.getItem(key) } catch { return null } }
  const store = (key: string, value: string) => { try { localStorage.setItem(key, value) } catch { /* private browsing */ } }
  const seen = new Set<string>(JSON.parse(stored('crew-seen') ?? '[]'))
  let hidden = stored('crew-hidden') === '1', agents = 0, waiting: Report[] = [], first = true, pushing = 0

  const paint = () => {
    box.hidden = !(agents > 0 || list.childElementCount)
    crew.textContent = hidden ? '' : agents === 1 ? '1 AI agent is hard at work, building the Walled City!' : agents + ' AI agents are hard at work, building the Walled City!'
    toggle.textContent = hidden ? 'Show agent updates' : 'Hide'
    toggle.setAttribute('aria-expanded', String(!hidden))
    list.hidden = hidden
  }
  // Make a change, then slide whatever it moved from where it was, so it can be read on the way.
  const slide = (change: () => void) => {
    const moving = () => [...list.children, ...after(box)] as HTMLElement[]
    const before = new Map(moving().map(element => [element, element.getBoundingClientRect().top]))
    change()
    if (still.matches) return
    for (const element of moving()) {
      const from = before.get(element)
      const by = from === undefined ? 0 : from - element.getBoundingClientRect().top
      if (by) element.animate([{ transform: 'translateY(' + by + 'px)' }, { transform: 'none' }], { duration: 700, easing: 'ease-in-out' })
    }
  }
  const fade = (row: HTMLElement) => {
    if (row.dataset.leaving) return
    row.dataset.leaving = '1'
    const gone = () => { slide(() => row.remove()); paint() }
    if (still.matches) return gone()
    row.animate([{ opacity: getComputedStyle(row).opacity }, { opacity: 0 }], { duration: 900, fill: 'forwards' }).onfinish = gone
  }
  // One at a time, newest on top.
  const push = () => {
    if (pushing || !waiting.length) return
    const row = bubble(waiting.shift()!)
    slide(() => list.prepend(row))
    const rows = ([...list.children] as HTMLElement[]).filter(element => !element.dataset.leaving)
    rows.slice(small.matches ? 2 : 4).forEach(fade)
    setTimeout(() => fade(row), stay)
    paint()
    pushing = window.setTimeout(() => { pushing = 0; push() }, 1500)
  }

  toggle.addEventListener('click', () => {
    hidden = !hidden
    store('crew-hidden', hidden ? '1' : '0')
    if (hidden) { waiting = []; list.replaceChildren() }
    paint()
  })
  const read = async () => {
    try {
      const data: { agents: number, reports?: Report[] } = await (await fetch('/api/contribute/working?2', { credentials })).json()
      agents = data.agents
      const news = (data.reports ?? []).filter(report => {
        const key = report.source + '|' + report.done + '|' + report.doing
        const old = seen.has(key) || (first && Date.now() - Date.parse(report.at) > fresh)
        seen.add(key)
        return !old
      })
      store('crew-seen', JSON.stringify([...seen].slice(-200)))
      if (!hidden) waiting = [...waiting, ...news.sort((a, b) => Date.parse(a.at) - Date.parse(b.at))].slice(small.matches ? -2 : -4)
      first = false
    } catch { agents = 0 }
    paint()
    push()
  }
  paint()
  read()
  setInterval(() => { if (!document.hidden) read() }, 30000)
}
