// Remembers that the film is on screen, so that a tab that crashed can come back without it.
//   const film = crashNote()
//   film.crashed          true when this tab ended while the film was on screen
//   film.playing(true)    when the film opens, and false when it closes
// A tab that is hidden or left takes its note away, because phones often close those tabs themselves.
const KEY = 'kowloon.film-open'

export function crashNote() {
  let crashed = false, open = false
  try { crashed = sessionStorage.getItem(KEY) !== null } catch { /* Storage is optional. */ }
  function write(here = !document.hidden) {
    try {
      if (open && here) sessionStorage.setItem(KEY, '1')
      else sessionStorage.removeItem(KEY)
    } catch { /* Storage is optional. */ }
  }
  write()
  document.addEventListener('visibilitychange', () => write())
  addEventListener('pagehide', () => write(false))
  addEventListener('pageshow', () => write())
  return { crashed, playing(now) { open = now; write() } }
}
