// How much of a growing world this phone holds, as a share of the room that is known to fit an iPhone 14 Pro Max.
// A browser tells neither how much memory is free nor how much the page uses, so it is learned from one visit to the
// next: a closed page takes room away, and a visit that filled the room and lasted gives a little back.
// It never goes past the known room. On 2026-12-26 that phone lost its graphics within a minute of play with 200 MB and
// with 300 MB, one run each, and held 150 MB on the same walk.
const key = 'area-room', least = .5, most = 1, step = .1, long = 5 * 60_000
// Below half, hardly anything but plain boxes is left, and the page as a whole saves little: it holds about 1,000 MB anyway.
// What was learned with another 'use' is forgotten. Raise it when the game comes to need much less memory than before, or
// phones stay short of room because of faults that are gone. 2: two leaks were closed on 2026-12-26.
const use = 2
// 'held' is the largest share that lasted, and 'broke' the share the page was last closed with.
type Learned = { share: number, held?: number, broke?: number, use?: number }

function learned(): Learned {
  try {
    const known: Learned | null = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (known?.use === use && known.share > 0) return { ...known, share: Math.min(most, Math.max(least, known.share)) }
  } catch { /* Storage can be blocked. */ }
  return { share: 1 }
}
function save(known: Learned) {
  try { localStorage.setItem(key, JSON.stringify({ ...known, use })) } catch { /* Optional. */ }
}

export const roomShare = () => learned().share

// The page was closed. Goes back to what lasted before, or to half if this was no more than that.
export function lessRoom() {
  const { share, held } = learned()
  const back = held && held < share ? held : Math.max(least, share / 2)
  save({ share: back, held: back === held ? held : undefined, broke: share })
}

export function moreRoom() {
  const { share, held = 0, broke = Infinity } = learned()
  // Stays a step below what was too much. A phone that was halved can still climb back to there.
  const next = Math.max(share, Math.min(most, share + step, broke - step))
  save({ share: next, held: Math.max(held, share), broke: broke === Infinity ? undefined : broke })
}

// Call every frame with the time and whether the room is about full. After five minutes of that the next visit gets more.
// Only one step a visit, as only this share has been tried.
export function learnRoom() {
  let played = 0, last = 0, done = false
  return (time: number, full: boolean) => {
    // A long gap is a hidden page, which says nothing.
    if (full && time - last < 1000) played += time - last
    last = time
    if (done || played < long) return
    done = true
    moreRoom()
  }
}
