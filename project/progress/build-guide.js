// A single paper model. The workflow controls stay available even if
// a study image cannot be fetched.
import { steps } from './build-steps.js'
import { photos, worksheet } from './build-worksheet.js'
import { narrator } from './build-narration.js'
import { paperModel } from './build-paper.js'
import { write } from './build-words.js'
import { streetFrames, streetView } from './build-street.js'
import { aerialFrame, faceFrames, loadRoofs, scenes } from './build-scenes/index.js'
import { libraryFrame, pictureCount, pictureWall } from './build-library.js'
import plan from './build-study/plan.webp'
import shells from './build-study/shells.webp'
import openings from './build-study/openings.webp'
import colour from './build-study/colour.webp'

// Long enough to read one line. With narration the recording sets the pace.
const seconds = 4.4
const fadeTime = 600   // one picture dissolving into the next, in milliseconds
const tracks = import.meta.glob('./build-study/narration/*.mp3', { eager: true, import: 'default', query: '?url' })
const model = { plan, shells, openings, colour }
const clamp = n => Math.min(1, Math.max(0,n))
const ease = n => { const t = clamp(n); return t*t*(3-2*t) }

export function buildGuide(panel) {
  const canvas = panel.querySelector('canvas')
  const ctx = canvas.getContext('2d')
  const title = panel.querySelector('h3'), copy = panel.querySelectorAll('p')
  const chapter = panel.querySelector('[data-chapter]'), words = panel.querySelector('.build-copy')
  const slider = panel.querySelector('input')
  slider.max = steps.length-1
  const detail = panel.querySelector('.build-detail')
  const enlarge = on => {
    detail.setAttribute('aria-pressed', String(on))
    detail.setAttribute('aria-label', on ? 'Show explanation' : 'Enlarge illustration')
    detail.querySelector('span').textContent = on ? '-' : '+'
  }
  detail.onclick = () => {
    detail.focus({ preventScroll:true })
    enlarge(detail.getAttribute('aria-pressed') === 'false')
  }
  panel.addEventListener('keydown', event => { if (event.key === 'Escape') enlarge(false) })
  const play = panel.querySelector('[data-play]')
  const voiceButton = panel.querySelector('[data-voice]')
  const voice = narrator(voiceButton)
  const prev = panel.querySelector('[data-prev]'), next = panel.querySelector('[data-next]')
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const frames = {}
  const { paint, rise, trace } = paperModel(ctx,frames)
  const before = document.createElement('canvas')
  before.width = canvas.width
  before.height = canvas.height
  let fadeStart = -Infinity, fading = false, shown = false
  let stage = -1, progress = 1, visible = false, playing = !calm.matches
  let timer, last, ready = false, loading = false

  function draw() {
    if (!ready) return
    drawStep()
    const left = 1-ease((performance.now()-fadeStart)/fadeTime)
    if (!left) return
    // Take away the share of the new picture that the old one still has, then add the old one. Both have clear areas,
    // so laying one over the other would show parts of the new picture at once.
    ctx.save()
    ctx.globalAlpha = left
    ctx.globalCompositeOperation = 'destination-out'
    ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.globalCompositeOperation = 'lighter'
    ctx.drawImage(before,0,0)
    ctx.restore()
  }

  // Keeps the last picture and lets it dissolve, also while the guide is paused.
  function crossfade() {
    if (!ready) return
    const copyOf = before.getContext('2d')
    copyOf.clearRect(0,0,before.width,before.height)
    copyOf.drawImage(canvas,0,0)
    fadeStart = performance.now()
    if (fading) return
    fading = true
    const step = () => {
      draw()
      fading = performance.now() < fadeStart+fadeTime
      if (fading) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }

  function say() {
    const [,,move,first,second] = steps[stage]
    words.dataset.move = move
    write(copy[0],first)
    write(copy[1],second)
  }

  function drawStep() {
    const action = steps[stage][2]
    const t = clamp(progress*1.35)
    ctx.clearRect(0,0,784,784)
    if (scenes[action]) scenes[action](ctx,frames,t)
    else if (action === 'trace') trace(t)
    else if (action === 'rise') rise(ease(t))
    else if (action === 'light') {
      paint('colour')
      if (frames.walk && frames.street && frames.dusk) streetView(ctx,frames,t)
    } else {
      const wall = frames.library && ['sources','crop'].includes(action)
      if (wall) pictureWall(ctx,frames.library,action === 'crop' ? 1 : progress,action === 'crop' ? .62 : 0)
      else paint(action === 'sources' || action === 'crop' ? 'plan' : action === 'check' ? 'openings' : 'colour')
      if (action === 'sources') pictureCount(ctx,progress)
      else if (frames.source && frames.cutout && frames.sample) worksheet(ctx,frames,action,t)
    }
  }

  function select(i, position) {
    crossfade()
    stage = Math.max(0,Math.min(steps.length-1,i))
    progress = position
    voice.drop()
    const [section,label,,first] = steps[stage]
    chapter.textContent = section + '  /  ' + (stage+1) + ' of ' + steps.length
    title.textContent = label
    title.animate({ opacity:[0,1] },fadeTime)
    say()
    slider.value = stage
    slider.setAttribute('aria-valuetext', (stage+1) + ' of ' + steps.length + ', ' + section + ', ' + label)
    canvas.setAttribute('aria-label', label + '. ' + first)
    prev.disabled = stage === 0
    next.disabled = stage === steps.length-1
    draw()
  }

  function tick() {
    const now = performance.now(), delta = Math.min(150, now-last)
    last = now
    const previous = progress
    if (voice.leads()) {
      const share = voice.share()
      if (share === undefined) return
      progress = share
    } else progress = clamp(progress + delta/(1000*seconds))
    if (previous < 1) draw()
    if (progress < 1) return
    if (stage+1 < steps.length) {
      select(stage+1,0)
      if (voice.on) sync()
    }
    else { playing = false; sync() }
  }

  async function load(images) {
    await Promise.all(Object.entries(images).map(async ([name,url]) => {
      const image = new Image()
      image.src = url
      await image.decode()
      frames[name] = image
    }))
  }

  // Sound became allowed after the first touch: start the step again with it.
  function heard(event) {
    if (!voice.on || !playing || !visible || event.target.closest?.('.build-controls')) return
    select(stage,0)
    sync()
  }

  function sync() {
    clearInterval(timer)
    const active = visible && !panel.inert && !document.hidden
    const end = stage === steps.length-1 && progress >= 1
    // A paused step has time for the second line too.
    panel.classList.toggle('unhurried',voice.on || !playing)
    panel.classList.toggle('spoken',voice.on)
    if (active && !shown) say()
    shown = active
    play.textContent = playing ? 'Pause' : end ? 'Replay' : 'Play'
    if (!active || !playing || !voice.on) voice.pause()
    if (!active) return
    if (!loading) {
      loading = true
      load(model).then(() => {
        ready = true
        voiceButton.disabled = false
        draw()
        sync()
        loadRoofs().then(draw).catch(() => {})
        for (const set of [libraryFrame,aerialFrame,photos,streetFrames,faceFrames]) load(set).then(draw).catch(() => {})
      }).catch(() => { detail.hidden = true; playing = false; play.hidden = true })
    }
    if (ready && playing) {
      if (voice.on) voice.speak(tracks['./build-study/narration/' + steps[stage][2] + '.mp3'],heard)
      last = performance.now()
      timer = setInterval(tick,1000/24)
    }
  }
  function choose(index) {
    playing = false
    select(index,1)
    sync()
  }
  prev.onclick = () => choose(stage-1)
  next.onclick = () => choose(stage+1)
  slider.oninput = () => choose(slider.valueAsNumber)
  play.onclick = () => {
    playing = !playing
    if (playing && progress >= 1) select(stage === steps.length-1 ? 0 : stage,0)
    sync()
  }
  voice.onturn = () => {
    if (voice.on) {
      select(stage,0)
      playing = true
    } else voice.drop()
    sync()
  }
  calm.addEventListener('change', () => { if (calm.matches) choose(stage) })
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync() }).observe(panel)
  new MutationObserver(sync).observe(panel,{attributes:true,attributeFilter:['inert']})
  document.addEventListener('visibilitychange', sync)
  select(0,playing ? 0 : 1)
  sync()
}
