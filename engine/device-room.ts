// How much of a growing world this phone holds, as a share of the room that is known to fit an iPhone 14 Pro Max.
// A browser tells neither how much memory is free nor how much the page uses, so it is learned from one visit to the
// next: a closed page takes room away, and a visit that filled the room and lasted gives a little back.
//
// Past the known room it goes only while the device shows that it has strength to spare: a minute of play with the room full
// and nearly every frame on time. Then the room grows there and then, by a quarter at a time. A slower phone never gets
// that far. What was too much once is not tried again.
// A steady 30 frames a second is enough up to 'tested' while the phone draws its sharp view. An iPhone 14 Pro Max does that,
// and walked the street with this share on 2026-12-27. More than that takes 60.
const key = 'area-room', least = .5, step = .1, long = 5 * 60_000
const grow = 1.25, tested = 2, minute = 60_000, again = 15_000, onTime = 24, steady = 36, nearly = .9, half = .5, stepsAVisit = 3
// Below half, hardly anything but plain boxes is left, and the page as a whole saves little: it holds about 1,000 MB anyway.
// What was learned with another 'use' is forgotten. Raise it when the game comes to need much less memory than before, or
// phones stay short of room because of faults that are gone. 2: two leaks were closed on 2026-12-26.
const use = 2
// 'held' is the largest share that lasted, and 'broke' the share the page was last closed with. 'trying' is a larger share
// that has not lasted a minute yet.
type Learned = { share: number, held?: number, broke?: number, trying?: number, use?: number }

function learned(): Learned {
  try {
    const known: Learned | null = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (known?.use === use && known.share > 0) return { ...known, share: Math.max(least, known.share) }
  } catch { /* Storage can be blocked. */ }
  return { share: 1 }
}
function save(known: Learned) {
  try { localStorage.setItem(key, JSON.stringify({ ...known, use })) } catch { /* Optional. */ }
}

// The player's own choice in the menu. 'safer' keeps the smallest room, and nothing is learned from such a visit.
const choice = 'memory-use'
let safer = typeof location !== 'undefined' && new URLSearchParams(location.search).get('memory') === 'safer'
try { safer ||= localStorage.getItem(choice) === 'safer' } catch { /* Automatic. */ }

// The menu remembers the choice. During play it applies at once.
export function memorySetting(select: HTMLSelectElement) {
  select.hidden = false
  select.value = safer ? 'safer' : 'auto'
  select.onchange = () => chooseMemory(select.value === 'safer')
}
export function chooseMemory(less: boolean) {
  safer = less
  try { localStorage.setItem(choice, less ? 'safer' : 'auto') } catch { /* Not remembered. */ }
}

export const roomShare = () => safer ? least : learned().share

// Try a little more while frames keep up. If a trial never finished, stay below it on the next visit.
export function growDesktopRoom(profile: string, base: number, max: number, resize: (room: number) => void) {
  const step = 256, sample = 6000, retry = 30000
  const address = 'desktop-area-room-v1-' + profile
  let kept = base, limit = max, trying = 0
  try {
    const saved = JSON.parse(localStorage.getItem(address) ?? '{}')
    if (Number.isFinite(saved.kept)) kept = Math.max(base, Math.min(max, saved.kept))
    if (Number.isFinite(saved.limit)) limit = Math.max(base, Math.min(max, saved.limit))
    if (saved.trying > base && saved.trying <= max) limit = Math.min(limit, saved.trying - step)
    kept = Math.min(kept, limit)
  } catch { /* Optional. */ }
  function remember() {
    try { localStorage.setItem(address, JSON.stringify({ kept, limit, trying })) } catch { /* Optional. */ }
  }
  remember()
  let room = kept, last = 0, elapsed = 0, smooth = 0, slow = 0, next = 0
  const rested = () => { trying = 0; remember() }
  if (typeof window !== 'undefined') window.addEventListener('pagehide', rested, { once: true })
  function update(time: number, full: boolean) {
    const gap = time - last
    last = time
    if (gap <= 0 || gap >= 1000) { elapsed = smooth = slow = 0; return }
    elapsed += gap
    if (gap <= 36) smooth += gap
    if (gap > 48) slow += gap
    if (elapsed < sample) return
    if (room > base && slow > elapsed * .35) {
      resize(room = Math.max(base, room - step))
      next = time + retry
      kept = Math.min(kept, room)
      rested()
    } else if (smooth > elapsed * .9) {
      if (trying && full) { kept = room; rested() }
      if (!trying && room < limit && full && time >= next) {
        trying = Math.min(limit, room + step)
        remember()
        resize(room = trying)
      }
    }
    elapsed = smooth = slow = 0
  }
  return { initial: kept, ceiling: limit, update }
}

// The page was closed. Goes back to what lasted before, or to half if this was no more than that.
export function lessRoom() {
  if (safer) return
  const { share, held, trying } = learned()
  if (trying) return save({ share, held, broke: trying })
  const back = held && held < share ? held : Math.max(least, share / 2)
  save({ share: back, held: back === held ? held : undefined, broke: share })
}

export function moreRoom() {
  const { share, held = 0, broke = Infinity } = learned()
  // Stays a step below what was too much. A phone that was halved can still climb back to there.
  const next = Math.max(share, Math.min(1, share + step, broke - step))
  save({ share: next, held: Math.max(held, share), broke: broke === Infinity ? undefined : broke })
}

// Call every frame with the time, whether the room is about full, and whether the view is drawn sharp. After five minutes
// with the room full the next visit gets back a step of what a closed page took. Only one step a visit, as only this share
// has been tried.
// 'resize' hears the new share when the room may grow during play, up to 'most', and when it must go back because most
// frames came late after that.
// Every visit starts with the known room at most. What was learned beyond it comes back in quick steps once frames are on
// time: with all of it at once an iPhone 14 Pro Max lost its graphics in the busiest stretch (2026-12-27).
export function learnRoom(most = 1, resize?: (share: number) => void) {
  let played = 0, last = 0, done = false, steps = 0
  // Milliseconds since the last look, and how many of them were at 60 frames a second, or at 30.
  let looked = 0, good = 0, fair = 0
  // From a visit that ended before its minute was over.
  const known = learned()
  if (known.trying) save({ ...known, trying: undefined })
  // The share in this visit, and the one that is known to last.
  let now = Math.min(1, known.share), aim = known.share, less = false
  const to = (share: number) => resize!(now = share)
  function strong(most: number) {
    if (now < aim) return to(Math.min(aim, now * grow))
    const { held = 0, broke = Infinity } = learned()
    aim = now
    const kept = { share: now, held: Math.max(held, now), broke: broke === Infinity ? undefined : broke }
    const next = Math.min(most, now * grow)
    if (now < 1 || steps >= stepsAVisit || next < now + step / 2 || next > broke - step) return save(kept)
    steps++
    save({ ...kept, trying: next })
    to(next)
  }
  function weak() {
    const { trying, ...kept } = learned()
    if (now <= 1) return
    steps = stepsAVisit
    if (trying) save(kept)
    to(trying ? kept.share : 1)
  }
  // The menu was used. A larger share that was being tried has not proved itself, so it is forgotten.
  function chosen() {
    less = safer
    const { trying, ...kept } = learned()
    if (trying) save(kept)
    now = Math.min(1, kept.share)
    aim = kept.share
    played = looked = good = fair = 0
    resize?.(less ? least : now)
  }
  return (time: number, full: boolean, sharp = false) => {
    if (safer !== less) chosen()
    const gap = time - last
    last = time
    // A long gap is a hidden page, which says nothing.
    if (less || !full || gap >= 1000) return
    played += gap
    if (resize) {
      looked += gap
      if (gap <= onTime) good += gap
      if (gap <= (sharp ? steady : onTime)) fair += gap
      if (looked >= (now < aim ? again : minute)) {
        if (good >= looked * nearly) strong(most)
        else if (fair >= looked * nearly) strong(Math.min(most, tested))
        else if (fair < looked * half) weak()
        looked = good = fair = 0
      }
    }
    if (done || played < long) return
    done = true
    if (!learned().trying) moreRoom()
  }
}
