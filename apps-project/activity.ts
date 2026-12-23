// One line in the control panel saying what was drawn most recently, from the daily board's saved copy of the scene
// database (tools-project/daily_board.py). When a record names its maker, the line speaks as that agent:
// "Vast-67472961-2: I just modelled the trolley at Building 1! (23 Dec, 14:05)". Older records name no maker.
const base = import.meta.env.DEV ? '/progress/data/daily/' : '/progress/daily/'

interface Shot { title: string, by?: string, at?: string, stage?: string }
interface Board { days: Record<string, { shots?: Shot[] }> }

// What the agent did, by the review stage of the picture.
const DID: Record<string, string> = { Revision: 'refined', Blender: 'modelled', Final: 'completed', Selected: 'picked the best', Game: 'constructed' }

// 'Building 1 / Trolley and instruments' and 'clinic home: west bodychart' both read as a thing at a place.
function news(shot: Shot, date: string) {
  const [, place, thing] = /^(.*?)(?: \/ |: )(.*)$/.exec(shot.title) ?? [undefined, '', shot.title]
  const what = thing.split(': ').pop()!.toLowerCase() + (place ? ' at ' + place.charAt(0).toUpperCase() + place.slice(1) : '')
  // A full time shows in the reader's own time zone. A bare date stays the UTC day it was filed under.
  const when = shot.at ? new Date(shot.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    : new Date(date + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
  const said = shot.by ? shot.by.charAt(0).toUpperCase() + shot.by.slice(1) + ': I just ' + (DID[shot.stage ?? ''] ?? 'drew') + ' ' + what : 'Newly drawn: ' + what
  return said + '! (' + when + ')'
}

export async function showActivity(panel: HTMLElement) {
  const board: Board | null = await fetch(base + 'days.json').then(r => r.ok ? r.json() : null).catch(() => null)
  if (!board) return
  const lines = Object.keys(board.days).sort().reverse()
    .flatMap(date => (board.days[date].shots ?? []).map(shot => news(shot, date))).slice(0, 12)
  if (!lines.length) return
  const line = document.createElement('p')
  line.setAttribute('aria-live', 'off')
  line.style.cssText = 'margin:0 4px 6px;max-width:150px;font-size:12px;line-height:1.35;opacity:.8;text-align:center'
  panel.prepend(line) // At the top, clear of the reading button over the panel's foot.
  let next = 0
  const turn = () => { line.textContent = lines[next++ % lines.length] }
  turn()
  setInterval(turn, 8000)
}
