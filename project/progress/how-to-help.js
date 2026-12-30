// The scenes in how-to-help.html use Mei's recorded lines as the clock for their cues.
import { $, make } from './contributor.js'
import { helperArt } from './helper-sign.js'
import { fillGuideArt } from './helper-film-art.js'
import './site-header.css'
import SCENES from './how-to-help.json'

const recordings = import.meta.glob('../public/help-film/*.mp3', { eager: true, import: 'default', query: '?url' })

// The workspace supplies its own header and close button.
const within = window.parent !== window && new URLSearchParams(location.search).get('inside') === 'workspace'
if (within) {
  document.body.classList.replace('banners', 'guide-embedded')
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') window.parent.document.getElementById('guide-dialog')?.close()
  })
} else {
  void import('./site-header.js').then(() => import('./side-panel.js'))
}

const GAP_MS = 700
let endAt = 0, remaining = 0, ended = false, fadeTimer
const film = $('film'), voice = new Audio(), parts = Object.fromEntries([...film.children].map(part => [part.dataset.scene, part]))
const requested = Number(new URLSearchParams(location.search).get('scene'))
const opening = Number.isInteger(requested) && requested >= 1 && requested <= SCENES.length ? requested - 1 : 0
let at = opening, playing = false, started = false, waiting = 0, attempt = 0, failed = false
$('film-hammer').append(helperArt({ online: true, doing: true }, 48))
fillGuideArt(film)

function draw() {
  const last = at + 1 === SCENES.length
  $('play').textContent = playing ? 'Pause' : !started ? 'Play' : failed || ended ? last ? 'Replay' : 'Next' : 'Resume'
  film.classList.toggle('silent', failed)
  film.classList.toggle('paused', started && (!playing || (!SCENES[at].seconds && (voice.paused || voice.readyState < 3))))
  for (const [index, dot] of [...$('dots').children].entries()) dot.setAttribute('aria-current', String(index === at))
}

function play() {
  const current = ++attempt
  playing = true
  // Use timed captions for revised scenes until the narration is recorded again.
  if (SCENES[at].seconds) {
    endAt = performance.now() + remaining
    waiting = setTimeout(finish, remaining)
    draw()
    return
  }
  voice.play().catch(error => {
    if (current !== attempt) return
    playing = false
    failed = error.name !== 'NotAllowedError'
    if (failed) $('caption').textContent = SCENES[at].say + ' (Audio unavailable.)'
    draw()
  })
  draw()
}

function show(index) {
  clearTimeout(waiting)
  voice.pause()
  ended = false
  const previous = parts[SCENES[at].id]
  const scene = SCENES[index]
  const incoming = parts[scene.id]
  const dissolve = previous !== incoming && previous.classList.contains('on')
    && !matchMedia('(prefers-reduced-motion: reduce)').matches
  clearTimeout(fadeTimer)
  for (const part of Object.values(parts)) {
    part.classList.toggle('on', part === incoming || (dissolve && part === previous))
    part.classList.toggle('leaving', dissolve && part === previous)
    part.inert = part !== incoming
  }
  if (dissolve) fadeTimer = setTimeout(() => previous.classList.remove('on', 'leaving'), 230)
  at = index
  started = true
  failed = false
  for (const moving of parts[scene.id].getAnimations({ subtree: true })) moving.currentTime = 0
  $('caption').textContent = scene.say
  remaining = scene.seconds * 1000
  if (!scene.seconds) voice.src = recordings['../public/help-film/' + scene.id + '.mp3']
  play()
}

// Keep long network waits out of the animation, including the first audio request.
voice.onwaiting = () => film.classList.add('paused')
voice.onplaying = () => {
  if (!playing) return
  for (const moving of parts[SCENES[at].id].getAnimations({ subtree: true })) moving.currentTime = voice.currentTime * 1000
  draw()
}
voice.onended = () => { if (voice.ended && !SCENES[at].seconds) finish() }
function finish() {
  if (!playing) return
  ended = true
  if (at + 1 < SCENES.length) waiting = setTimeout(() => show(at + 1), GAP_MS)
  else { playing = false; draw() }
}

$('play').onclick = () => {
  if (!started) return show(opening)
  if (!playing && (failed || ended)) return show((at + 1) % SCENES.length)
  if (!playing) return play()
  playing = false
  if (SCENES[at].seconds) remaining = Math.max(0, endAt - performance.now())
  attempt++
  voice.pause()
  clearTimeout(waiting)
  draw()
}
$('again').onclick = () => show(0)
$('dots').replaceChildren(...SCENES.map((scene, index) => {
  const dot = make('button', 'film-dot')
  Object.assign(dot, { type: 'button', ariaLabel: 'Scene ' + (index + 1) + ' of ' + SCENES.length, title: scene.say, onclick: () => show(index) })
  return dot
}))
parts[SCENES[opening].id].classList.add('on')
$('caption').textContent = opening ? SCENES[opening].say : 'Press Play. The film has sound.'
draw()
