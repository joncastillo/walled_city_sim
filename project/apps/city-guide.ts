import type { Object3D, PerspectiveCamera } from 'three'
import { credentials } from './visit'
import './city-guide.css'

// The panel at the top right: Inspect, Settings, News and Map. Its look, words and keys follow the Unreal game
// (unreal/Kowloon/Source/Kowloon/Play/CityGuide.cpp), so change both together.
export type Page = 'inspect' | 'settings' | 'news'
export type CityGuide = ReturnType<typeof cityGuide>

const saved = 'city-guide', plainLens = 68, plainLook = 100
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

type Report = { source?: string, doing?: string, done?: boolean }

async function readJson(address: string) {
  const response = await fetch(address, { credentials, signal: AbortSignal.timeout(8000) })
  if (!response.ok) throw new Error('No answer')
  return response.json()
}

function paragraphs(place: Element, lines: { heading?: string, text: string }[]) {
  place.replaceChildren(...lines.flatMap(({ heading, text }) => {
    const body = document.createElement('p')
    body.textContent = text
    if (!heading) return [body]
    const title = document.createElement('h3')
    title.textContent = heading
    return [title, body]
  }))
}

export function cityGuide(scene: Object3D, camera: PerspectiveCamera, input: { sensitivity: number }, openMap?: () => void) {
  const find = <E extends HTMLElement>(selector: string) => document.querySelector<E>(selector)!
  const main = find('main'), panel = find('#guide-panel'), heading = find('#guide-heading')
  const marker = find('#guide-marker'), back = find('[data-return]'), scroll = find('.guide-scroll')
  const tabs: Record<Page, HTMLElement> =
    { inspect: find('#object-metadata-toggle'), settings: find('#controls-toggle'), news: find('#news-toggle') }
  const listeners: ((page?: Page) => void)[] = []
  let page: Page | undefined

  function show(target?: Page) {
    if (target === page) target = undefined
    page = target
    panel.hidden = !page
    marker.hidden = page !== 'inspect'
    for (const [name, tab] of Object.entries(tabs)) tab.setAttribute('aria-expanded', String(name === page))
    for (const part of panel.querySelectorAll<HTMLElement>('[data-page]')) part.hidden = part.dataset.page !== page
    scroll.scrollTop = 0
    if (page === 'settings') { heading.textContent = 'Settings'; refresh() }
    if (page === 'news') void readNews()
    // Keys go to the walk again only when nothing in the panel holds them.
    if (page) back.focus({ preventScroll: true })
    else if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    for (const tell of listeners) tell(page)
  }
  for (const [name, tab] of Object.entries(tabs)) tab.onclick = () => show(name as Page)
  back.onclick = () => show()

  const mapTab = find('#map-toggle')
  mapTab.hidden = !openMap
  mapTab.onclick = () => { if (page) show(); openMap?.() }

  // Settings.
  const time = find<HTMLSelectElement>('#time'), sky = find<HTMLSelectElement>('#weather')
  const amount = find<HTMLInputElement>('#amount'), view = find<HTMLSelectElement>('#camera-view')
  let lens = plainLens, look = plainLook, stops = 0
  try {
    const old = JSON.parse(localStorage.getItem(saved) ?? '{}')
    if (Number.isFinite(old.lens)) lens = clamp(old.lens, 45, 95)
    if (Number.isFinite(old.look)) look = clamp(old.look, 25, 250)
  } catch { /* Use the plain settings. */ }
  function apply() {
    input.sensitivity = look / 100
    scene.userData.exposureStops = stops
    if (camera.fov !== lens) { camera.fov = lens; camera.updateProjectionMatrix() }
  }
  if (lens !== plainLens || look !== plainLook) apply()

  const say = (name: string, text: string) => { find('[data-value=' + name + ']').textContent = text }
  function refresh() {
    say('time', time.value === 'day' ? 'Day' : 'Night')
    say('rain', sky.value + '   ' + amount.value + '%')
    say('exposure', 'Exposure   ' + (stops < 0 ? '-' : '+') + Math.abs(stops).toFixed(1) + ' stops')
    say('view', view.value === 'first' ? 'First person' : 'Third person')
    say('lens', 'Field of view   ' + lens + ' degrees')
    say('look', 'Look sensitivity   ' + look + '%')
  }
  function choose(menu: HTMLSelectElement, value: string) {
    menu.value = value
    menu.dispatchEvent(new Event('change', { bubbles: true }))
  }
  const actions: Record<string, () => void> = {
    time: () => choose(time, time.value === 'day' ? 'night' : 'day'),
    rain: () => { amount.value = String(Number(amount.value) >= 100 ? 0 : Math.min(100, Number(amount.value) + 25)) },
    darker: () => { stops = clamp(stops - .5, -2, 2) },
    brighter: () => { stops = clamp(stops + .5, -2, 2) },
    view: () => choose(view, view.value === 'first' ? 'third' : 'first'),
    narrow: () => { lens = clamp(lens - 5, 45, 95) },
    wide: () => { lens = clamp(lens + 5, 45, 95) },
    slow: () => { look = clamp(look - 25, 25, 250) },
    fast: () => { look = clamp(look + 25, 25, 250) },
    reset: () => { choose(view, 'third'); lens = plainLens; look = plainLook; stops = 0 },
  }
  for (const button of panel.querySelectorAll<HTMLButtonElement>('[data-do]')) button.onclick = () => {
    actions[button.dataset.do!]()
    apply()
    refresh()
    try { localStorage.setItem(saved, JSON.stringify({ lens, look })) } catch { /* This visit only. */ }
  }
  panel.addEventListener('change', refresh)

  // News. A late answer must not replace a newer one.
  const notes = find('[data-news]'), work = find('[data-work]')
  let asked = 0
  async function readNews() {
    const turn = ++asked
    heading.textContent = 'City news'
    paragraphs(notes, [{ text: 'Loading project news...' }])
    paragraphs(work, [{ text: 'Checking recent work...' }])
    const tell = (place: Element, lines: { heading?: string, text: string }[]) => { if (turn === asked) paragraphs(place, lines) }
    await Promise.all([
      readJson('/progress/news.json').then(data => {
        const found = (data.notes as { title?: string, text?: string }[]).filter(note => note.title && note.text).slice(0, 6)
        if (!found.length) throw new Error('No news')
        tell(notes, found.map(note => ({ heading: note.title, text: note.text! })))
      }).catch(() => tell(notes, [{ text: 'Project news is unavailable. Try Refresh or visit the project website.' }])),
      readJson('/api/contribute/working?2').then((data: { agents: number, reports?: Report[] }) => tell(work, [
        { text: data.agents === 1 ? 'One helper is working now.' : data.agents + ' helpers are working now.' },
        ...(data.reports ?? []).filter(one => one.source && one.doing).slice(0, 5)
          .map(one => ({ heading: one.source + (one.done ? '  /  Finished' : '  /  In progress'), text: one.doing! })),
      ])).catch(() => tell(work, [{ text: 'Recent work is unavailable.' }])),
    ])
  }
  find('[data-news-refresh]').onclick = () => { scroll.scrollTop = 0; void readNews() }

  // Something else that is open keeps its own keys.
  const covered = () => main.hidden || !!document.querySelector('dialog[open], #locations.open, #feedback-aim, #startup:not([hidden])')
  window.addEventListener('keydown', event => {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || covered()) return
    // Escape always leaves the panel. With no panel open, stopping Mei's words or closing a sign comes first.
    if (event.defaultPrevented && !(page && event.code === 'Escape')) return
    const typing = event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]')
    if (page && event.code === 'Escape') show()
    else if (typing) return
    else if (event.code === 'KeyF') show('inspect')
    else if (event.code === 'KeyN') show('news')
    // From the walk Tab opens Settings. Inside the panel it moves between the controls as usual.
    else if (!page && event.target === document.body && !event.shiftKey && (event.code === 'Tab' || event.code === 'Escape')) show('settings')
    else {
      if (page === 'settings') refresh()
      return
    }
    event.preventDefault()
  })
  return { show, heading, get page() { return page }, onPage(tell: (page?: Page) => void) { listeners.push(tell) } }
}
