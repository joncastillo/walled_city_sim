// One recorded line at a time, with a button that turns the voice on and off. It knows nothing about the guide.
// The voice is on until the visitor turns it off, and the choice is kept for the next visit.
const CHOICE = 'kowloon.narration'

// A browser allows sound only after the first touch or key. This calls back once, at that moment.
let waiting = false
function atFirstTouch(then) {
  if (waiting) return
  waiting = true
  const kinds = ['pointerup','keydown']
  const start = event => {
    for (const kind of kinds) removeEventListener(kind,start,true)
    waiting = false
    then(event)
  }
  for (const kind of kinds) addEventListener(kind,start,true)
}

export function narrator(button) {
  const voice = new Audio()
  voice.preload = 'none'
  let track, failed = false
  const self = {
    on:true,
    onturn() {},                            // set this to hear about the button
    // Whether a recording sets the pace, and how far it has come. The share is undefined while it loads.
    leads:() => !!track && !failed,
    share:() => voice.ended ? 1 : Number.isFinite(voice.duration) ? voice.currentTime/voice.duration : undefined,
    pause:() => voice.pause(),
    drop() {
      voice.pause()
      if (track) {
        voice.removeAttribute('src')
        voice.load()
      }
      track = undefined
      failed = false
    },
    // Plays or resumes a recording. If the browser still forbids sound, 'heard' is called once it is allowed.
    speak(file, heard) {
      if (failed || !file) return
      if (track !== file) voice.src = track = file
      if (!voice.paused) return
      voice.play().catch(error => {
        if (track !== file || error.name === 'AbortError') return
        failed = true
        if (error.name === 'NotAllowedError') atFirstTouch(heard)
      })
    },
  }
  voice.addEventListener('error', () => { if (track) failed = true })
  try { self.on = localStorage.getItem(CHOICE) !== 'off' } catch { /* Storage is closed. Start with the default. */ }
  const show = () => button.setAttribute('aria-pressed', String(self.on))
  button.onclick = () => {
    self.on = !self.on
    show()
    try { localStorage.setItem(CHOICE,self.on ? 'on' : 'off') } catch { /* The choice lasts for this visit. */ }
    self.onturn()
  }
  show()
  return self
}
