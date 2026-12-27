import { leftPlace, returnTo, type Place } from './last-place.ts'

// Two copies of the game rarely fit on a phone: each holds about 1,300 MB, also in a tab that is out of sight.
// So on a phone or tablet the newest copy is the only one. An older one opens its page again without the game, which
// gives its memory back, and waits there with a button. Computers may run as many as they like.
const key = 'set-aside'
type Opened = { at: number, id: string }
type Aside = { address: string, place: Place | null }

// Tests and pictures always run.
const fixed = ['walk', 'stats', 'studyCapture', 'make', 'sweep', 'preview']
const alone = () => typeof BroadcastChannel !== 'undefined' && matchMedia('(pointer: coarse)').matches &&
  !fixed.some(name => new URLSearchParams(location.search).has(name))

// Only the older of two copies gives way, so two that open together cannot both stop.
export const givesWay = (mine: Opened, other: Opened) => other.at > mine.at || other.at === mine.at && other.id > mine.id

function setAside(): Aside | null {
  try {
    const aside: Aside | null = JSON.parse(sessionStorage.getItem(key) ?? 'null')
    // A link to another place in the same tab starts the game as usual.
    return aside?.address === location.href ? aside : null
  } catch { return null }
}

function claim() {
  const mine = { at: Date.now(), id: Math.random().toString(36).slice(2) }
  const copies = new BroadcastChannel('game-copies')
  copies.onmessage = ({ data }: MessageEvent<Opened>) => {
    if (!givesWay(mine, data)) return
    copies.close()
    try {
      sessionStorage.setItem(key, JSON.stringify({ address: location.href, place: leftPlace() }))
    } catch { return /* Without the note it would start again, and the two would take turns for ever. */ }
    location.reload()
  }
  copies.postMessage(mine)
}

const seen = () => new Promise<void>(resolve => {
  const look = () => {
    if (document.hidden) return
    document.removeEventListener('visibilitychange', look)
    resolve()
  }
  document.addEventListener('visibilitychange', look)
  look()
})

// The older copy's screen. Resolves when the player wants the game here after all.
const asked = (status: HTMLElement) => new Promise<void>(resolve => {
  const before = [...status.childNodes], button = document.createElement('button')
  button.type = 'button'
  button.className = 'continue-here'
  button.textContent = 'Continue here'
  button.onclick = () => {
    status.replaceChildren(...before)
    resolve()
  }
  status.replaceChildren('The game was opened in another tab. This one stopped to save memory.', button)
})

// Wait for this before anything heavy loads.
export async function onlyCopy(status: HTMLElement) {
  if (!alone()) return
  const aside = setAside()
  if (aside) {
    await asked(status)
    if (aside.place) returnTo(aside.place)
  }
  try { sessionStorage.removeItem(key) } catch { /* Optional. */ }
  // A tab opened behind the others starts when it is looked at, and only then takes over.
  await seen()
  claim()
}
