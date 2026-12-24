// The loading screen's list of steps. Each has its own meter, with a count such as 374 / 787 where the number is
// known, and one line of status text says what is being worked on.
//
// The page calls 'showSteps' once. Code anywhere then reports with 'stepCount' and 'stepNow', as with loadStep in
// debug-trail.ts. Without a list on the page, as in a preview or a tool, the reports do nothing.
export type LoadingStep = { id: string, name: string }
type Row = { li: HTMLElement, count: HTMLElement, meter: HTMLProgressElement }

const rows = new Map<string, Row>()
let status: HTMLElement | null = null, current = ''

export function showSteps(root: HTMLElement, steps: LoadingStep[]) {
  const list = document.createElement('ol')
  list.className = 'steps'
  // A screen reader hears the main line. Counts that change many times a second would drown it.
  list.setAttribute('aria-live', 'off')
  for (const { id, name } of steps) {
    const li = document.createElement('li'), title = document.createElement('b')
    const count = document.createElement('i'), meter = document.createElement('progress')
    title.textContent = name
    meter.max = 1
    meter.value = 0
    meter.setAttribute('aria-label', name)
    li.append(title, count, meter)
    list.append(li)
    rows.set(id, { li, count, meter })
  }
  status = document.createElement('p')
  status.className = 'step-status'
  status.setAttribute('aria-live', 'off')
  root.querySelector('progress')!.after(list, status)
}

const tell = (what: string) => { if (status && what) status.textContent = what.slice(0, 1).toUpperCase() + what.slice(1) }

// A step begins. The one before it is finished. Its meter moves by itself until a count is known.
export function stepBegin(id: string, what = '') {
  if (id !== current) stepDone(current)
  current = id
  const row = rows.get(id)
  if (!row) return
  row.li.className = 'now'
  row.meter.removeAttribute('value')
  tell(what)
}

// How far a step is. 'what' is what it is working on. A step may count while another is the current one.
export function stepCount(id: string, done: number, of: number, what = '') {
  const row = rows.get(id)
  if (!row || row.li.className === 'done') return
  row.li.className = 'now'
  if (of > 0) {
    row.meter.value = Math.min(1, done / of)
    row.count.textContent = done.toLocaleString('en-GB') + ' / ' + of.toLocaleString('en-GB')
  }
  if (id === current) tell(what)
}

// Says what the current step is working on, and lets the browser show it.
export function stepNow(what: string) {
  tell(what)
  return stepsDrawn()
}

export function stepDone(id: string) {
  const row = rows.get(id)
  if (!row) return
  row.li.className = 'done'
  row.meter.value = 1
}

// Lets the browser draw the list. Long work holds it still, so wait for this between its parts.
export const stepsDrawn = () => rows.size ? new Promise<void>(resolve => {
  // A tab in the background gets no frames.
  const late = setTimeout(resolve, 80)
  if (!document.hidden) requestAnimationFrame(() => setTimeout(() => { clearTimeout(late); resolve() }))
}) : Promise.resolve()

// Counts the files that Three's loaders fetch from now on and calls 'told' at each start and finish. Pictures inside
// a model file are not files of their own, and a file already on its way is left out. Code that calls fetch itself is
// not counted. Returns a way to stop.
type Manager = { itemStart(url: string): void, itemEnd(url: string): void }
export function countFiles(manager: Manager, told: (done: number, of: number, url: string) => void) {
  const { itemStart, itemEnd } = manager
  const inside = (url: string) => /^(blob|data):/.test(url)
  const coming: string[] = []
  let started = 0, ended = 0
  manager.itemStart = url => { if (!inside(url)) { coming.push(url); told(ended, ++started, url) } itemStart.call(manager, url) }
  manager.itemEnd = url => {
    const at = coming.indexOf(url)
    if (at >= 0) { coming.splice(at, 1); told(++ended, started, url) }
    itemEnd.call(manager, url)
  }
  return () => { manager.itemStart = itemStart; manager.itemEnd = itemEnd }
}

// Counts the files from now on for one step, until the next call. Call it without a step to stop.
let stopCounting = () => {}
export function stepFiles(manager: Manager, id = '', tiers?: Parameters<typeof fileWords>[1]) {
  stopCounting()
  stopCounting = () => {}
  if (!id) return
  stepBegin(id)
  if (rows.size) stopCounting = countFiles(manager, (done, of, url) => {
    const words = fileWords(url, tiers)
    stepCount(id, done, of, words && 'loading ' + words)
  })
}

// The name of an object, such as 'thing-ceiling-fan', reads as 'ceiling fan'.
export const nameWords = (id: string) => id.replace(/^thing-/, '').replace(/[-_/]+/g, ' ').trim()

// 'assets/noodle-phone-De8lhkPo.glb' reads as 'noodle phone'. A tier's file is named by its fingerprint, so the
// table of tiers says what it was made from.
export function fileWords(url: string, tiers: Record<string, Partial<Record<string, string>>> = {}) {
  let file = decodeURIComponent(url.split(/[?#]/)[0].split('/').pop() ?? '')
  if (/^(low|mid)-[0-9a-f]{12,}\./.test(file)) {
    const made = Object.entries(tiers).find(([, levels]) => Object.values(levels).some(name => name?.endsWith(file)))
    if (!made) return ''
    file = made[0].split('/').pop()!
  }
  return nameWords(file.replace(/\.\w+$/, '').replace(/-(?=[\w-]{8}$)(?=.*[A-Z0-9_])[\w-]{8}$/, ''))
}
