// The short film for new contributors: plays the scenes of how-to-help.html in turn, each with Mei's line.
// A scene is on while its line plays. The pictures move with CSS (the "film" part of style.css), timed from the
// moment the scene starts, so pausing the voice pauses them too.
import { $, make } from './contributor.js'
import SCENES from './how-to-help.json'
import { crossfade } from './view-transition.js'

const GAP_MS = 700
const film = $('film'), voice = new Audio(), parts = Object.fromEntries([...film.children].map(part => [part.dataset.scene, part]))
let at = -1, playing = false, started = false, waiting = 0

function draw() {
  $('play').textContent = playing ? 'Pause' : started ? 'Resume' : 'Play'
  // Before Play is pressed the opening scene moves by itself, without sound.
  film.classList.toggle('paused', started && !playing)
  for (const [index, dot] of [...$('dots').children].entries()) dot.setAttribute('aria-current', String(index === at))
}

// Show one scene from its start and read its line.
function show(index) {
  clearTimeout(waiting)
  at = index
  started = true
  const scene = SCENES[index]
  for (const [id, part] of Object.entries(parts)) part.classList.toggle('on', id === scene.id)
  // The pictures of a scene start over when it is shown again.
  for (const moving of parts[scene.id].getAnimations({ subtree: true })) moving.currentTime = 0
  $('caption').textContent = scene.say
  voice.src = '/help-film/' + scene.id + '.mp3'
  playing = true
  voice.play().catch(() => { playing = false; draw() })
  draw()
}

const changeScene = index => crossfade(() => show(index))

// After a line ends the next scene follows. The last scene stays on the screen.
voice.onended = () => {
  if (at + 1 < SCENES.length) waiting = setTimeout(() => changeScene(at + 1), GAP_MS)
  else { playing = false; draw() }
}

$('play').onclick = () => {
  if (!started) return show(opening)
  if (!playing && voice.ended) return changeScene(at + 1 < SCENES.length ? at + 1 : 0)
  playing = !playing
  if (playing) voice.play()
  else { voice.pause(); clearTimeout(waiting) }
  draw()
}
$('again').onclick = () => changeScene(0)
$('dots').replaceChildren(...SCENES.map((scene, index) => {
  const dot = make('button', 'film-dot')
  Object.assign(dot, { type: 'button', ariaLabel: 'Scene ' + (index + 1) + ' of ' + SCENES.length, title: scene.say, onclick: () => changeScene(index) })
  return dot
}))
// Before Play is pressed the opening scene shows. A link can name another scene to open at: how-to-help.html?scene=4.
const opening = Math.min(SCENES.length, Math.max(1, Number(new URLSearchParams(location.search).get('scene')) || 1)) - 1
parts[SCENES[opening].id].classList.add('on')
$('caption').textContent = opening ? SCENES[opening].say : 'Press Play. The film has sound.'
draw()
