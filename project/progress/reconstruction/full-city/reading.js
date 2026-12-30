// The unenhanced page has four independent players with native controls.
const articles = [...document.querySelectorAll('article')]
const films = articles.map(section => section.querySelector('video'))
const links = [...document.querySelectorAll('nav a')]
const controls = document.querySelector('.controls')
const timeline = controls.querySelector('input')
const clock = controls.querySelector('output')
const large = document.querySelector('#large')
const play = document.querySelector('#play')
const all = document.querySelector('#all')
const notice = document.querySelector('.notice')
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
let current, sequence = false, visible = true

function time(seconds) {
  return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0')
}

function redraw() {
  const duration = current.duration || Number(current.dataset.seconds)
  const playing = !current.paused && !current.ended
  controls.classList.toggle('playing', playing)
  play.title = play.ariaLabel = playing ? 'Pause' : current.ended ? 'Replay' : 'Play'
  timeline.max = duration
  timeline.value = current.currentTime
  const stamp = time(current.currentTime) + ' / ' + time(duration)
  if (clock.value !== stamp) clock.value = timeline.ariaValueText = stamp
  all.ariaPressed = String(sequence)
}

function start() {
  const film = current
  notice.textContent = ''
  film.play().catch(error => {
    if (film !== current || error.name === 'AbortError') return
    sequence = false
    notice.textContent = film.error ? 'Film unavailable. The measurements are below.' : 'Press Play to continue.'
    redraw()
  })
}

function toggle() {
  if (current.paused) start()
  else current.pause()
}

function show(index, playNow) {
  const film = films[index]
  if (current !== film) {
    current?.pause()
    if (current) observer.unobserve(current)
    current = film
    articles.forEach((section, i) => {
      section.hidden = i !== index
      if (i === index) links[i].setAttribute('aria-current', 'step')
      else links[i].removeAttribute('aria-current')
    })
    current.parentElement.append(controls)
    visible = true
    observer.observe(current)
  }
  notice.textContent = ''
  current.currentTime = 0
  redraw()
  if (playNow) start()
}

function fromAddress() {
  sequence = false
  show(Math.max(0, links.findIndex(link => link.hash === location.hash)), false)
}
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.target !== current) continue
    visible = entry.isIntersecting
    if (!visible) current.pause()
  }
})
document.addEventListener('visibilitychange', () => { if (document.hidden) current.pause() })
window.addEventListener('popstate', fromAddress)
window.addEventListener('pagehide', () => current.pause())

films.forEach((film, i) => {
  film.controls = false
  film.onclick = toggle
  for (const event of ['loadedmetadata', 'play', 'pause', 'timeupdate', 'seeked']) {
    film.addEventListener(event, () => { if (film === current) redraw() })
  }
  film.onended = () => {
    if (current !== film) return
    if (sequence && visible && !document.hidden && films[i + 1]) {
      history.replaceState(null, '', links[i + 1].hash)
      show(i + 1, true)
    } else {
      sequence = false
      redraw()
    }
  }
  links[i].onclick = event => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
    event.preventDefault()
    sequence = false
    if (location.hash !== links[i].hash) history.pushState(null, '', links[i].hash)
    show(i, !reduce.matches)
  }
  const cut = articles[i].querySelector('[data-cut]')
  cut.onclick = () => {
    sequence = false
    film.currentTime = Number(cut.dataset.cut)
    start()
  }
})
all.onclick = () => {
  sequence = true
  history.replaceState(null, '', links[0].hash)
  show(0, true)
}
play.onclick = toggle
timeline.oninput = () => { current.currentTime = timeline.valueAsNumber }
large.hidden = !document.fullscreenEnabled && !films[0].webkitEnterFullscreen
large.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else if (document.fullscreenEnabled) await current.parentElement.requestFullscreen()
    else current.webkitEnterFullscreen()
  } catch { notice.textContent = 'Full screen is unavailable in this browser.' }
}
document.addEventListener('fullscreenchange', () => {
  large.title = large.ariaLabel = document.fullscreenElement ? 'Exit full screen' : 'Full screen'
})
fromAddress()
document.body.classList.add('ready')
controls.hidden = all.hidden = false
