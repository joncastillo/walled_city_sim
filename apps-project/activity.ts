// One line in the control panel saying what was drawn most recently, from the daily board's saved copy of the scene
// database (tools-project/daily_board.py). The records do not say which agent made a render, so the line does not.
const base = import.meta.env.DEV ? '/progress/data/daily/' : '/progress/daily/'

interface Board { days: Record<string, { shots?: { title: string }[] }> }

// 'Building 1 / Trolley and instruments' and 'clinic home: west bodychart' both read as a thing at a place.
function news(title: string, date: string) {
  const [, place, thing] = /^(.*?)(?: \/ |: )(.*)$/.exec(title) ?? [undefined, '', title]
  const when = new Date(date + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
  return 'Newly drawn: ' + thing.split(': ').pop()!.toLowerCase() + (place ? ' at ' + place.charAt(0).toUpperCase() + place.slice(1) : '') + '! (' + when + ')'
}

export async function showActivity(panel: HTMLElement) {
  const board: Board | null = await fetch(base + 'days.json').then(r => r.ok ? r.json() : null).catch(() => null)
  if (!board) return
  const lines = Object.keys(board.days).sort().reverse()
    .flatMap(date => (board.days[date].shots ?? []).map(shot => news(shot.title, date))).slice(0, 12)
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
