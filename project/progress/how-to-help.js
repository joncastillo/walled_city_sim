// The scenes in how-to-help.html use Mei's recorded lines as the clock for their cues.
import { $, make } from './contributor.js'
import { helperArt } from './helper-sign.js'
import SCENES from './how-to-help.json'

const GAP_MS = 700
const film = $('film'), voice = new Audio(), parts = Object.fromEntries([...film.children].map(part => [part.dataset.scene, part]))
const requested = Number(new URLSearchParams(location.search).get('scene'))
const opening = Number.isInteger(requested) && requested >= 1 && requested <= SCENES.length ? requested - 1 : 0
let at = opening, playing = false, started = false, waiting = 0, attempt = 0, failed = false
$('film-hammer').append(helperArt({ online: true, doing: true }, 48))

function draw() {
  const last = at + 1 === SCENES.length
  $('play').textContent = playing ? 'Pause' : !started ? 'Play' : failed || voice.ended ? last ? 'Replay' : 'Next' : 'Resume'
  film.classList.toggle('silent', failed)
  film.classList.toggle('paused', started && (!playing || voice.paused || voice.readyState < 3))
  for (const [index, dot] of [...$('dots').children].entries()) dot.setAttribute('aria-current', String(index === at))
}

function play() {
  const current = ++attempt
  playing = true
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
  at = index
  started = true
  failed = false
  const scene = SCENES[index]
  for (const [id, part] of Object.entries(parts)) part.classList.toggle('on', id === scene.id)
  for (const moving of parts[scene.id].getAnimations({ subtree: true })) moving.currentTime = 0
  $('caption').textContent = scene.say
  voice.src = '/help-film/' + scene.id + '.mp3?v=' + (scene.id === 'bonus' ? '20261229b' : '20261229')
  play()
}

// Keep long network waits out of the animation, including the first audio request.
voice.onwaiting = () => film.classList.add('paused')
voice.onplaying = () => {
  if (!playing) return
  for (const moving of parts[SCENES[at].id].getAnimations({ subtree: true })) moving.currentTime = voice.currentTime * 1000
  draw()
}
voice.onended = () => {
  if (!playing || !voice.ended) return
  if (at + 1 < SCENES.length) waiting = setTimeout(() => show(at + 1), GAP_MS)
  else { playing = false; draw() }
}

$('play').onclick = () => {
  if (!started) return show(opening)
  if (!playing && (failed || voice.ended)) return show((at + 1) % SCENES.length)
  if (!playing) return play()
  playing = false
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
