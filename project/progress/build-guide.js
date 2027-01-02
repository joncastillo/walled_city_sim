// A single paper model. The workflow controls stay available even if
// a study image cannot be fetched.
import { steps } from './build-steps.js'
import { photos, worksheet } from './build-worksheet.js'
import { streetFrames, streetView } from './build-street.js'
import { faceFrames, loadRoofs, scenes } from './build-scenes.js'
import { libraryFrame, pictureCount, pictureWall } from './build-library.js'
import blocks from './build-study/steps.json'
import plan from './build-study/plan.webp'
import shells from './build-study/shells.webp'
import openings from './build-study/openings.webp'
import colour from './build-study/colour.webp'

// Long enough to read one line. With narration the recording sets the pace.
const seconds = 4.4
const fadeTime = 1600   // one picture dissolving into the next, in milliseconds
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
  const voice = new Audio()
  voice.preload = 'none'
  // Narration is on until the visitor turns it off. The choice is kept for the next visit.
  const CHOICE = 'kowloon.narration'
  let narration = true, voiceFailed = false, track
  try { narration = localStorage.getItem(CHOICE) !== 'off' } catch { /* Storage is closed. Start with the default. */ }
  voiceButton.setAttribute('aria-pressed', String(narration))
  const prev = panel.querySelector('[data-prev]'), next = panel.querySelector('[data-next]')
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const frames = {}
  const before = document.createElement('canvas')
  before.width = canvas.width
  before.height = canvas.height
  let fadeStart = -Infinity, fading = false, shown = false
  let stage = -1, progress = 1, visible = false, playing = !calm.matches
  let timer, last, ready = false, loading = false

  function paint(name, alpha = 1) {
    ctx.globalAlpha = clamp(alpha)
    ctx.drawImage(frames[name],0,0)
    ctx.globalAlpha = 1
  }

  function polygon(points, fill) {
    ctx.fillStyle = ctx.strokeStyle = fill
    ctx.beginPath()
    for (const [x,y] of points) ctx.lineTo(x,y)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }

  function rise(t) {
    paint('plan')
    for (const [index, block] of blocks.entries()) {
      const h = ease(t*1.27 - index*.064) * block.rise
      if (!h) continue
      const top = block.shape.map(([x,y]) => [x,y-h])
      for (const [i,shade] of block.sides) {
        const j = (i+1) % top.length
        polygon([block.shape[i],block.shape[j],top[j],top[i]],'rgb('+[shade-20,shade-20,shade-20]+')')
      }
      polygon(top, '#b5b4b1')
    }
    if (t > .86) paint('shells',ease((t-.86)/.14))
  }

  function trace(t) {
    paint('plan')
    ctx.save()
    for (const [i,block] of blocks.entries()) {
      ctx.strokeStyle = '#984123'
      ctx.lineWidth = 3
      ctx.beginPath()
      const count = block.shape.length
      for (let j=0; j<=count; j++) ctx.lineTo(...block.shape[j%count])
      ctx.setLineDash([1500*clamp(t*2.5-i*.17),1800])
      ctx.stroke()
    }
    ctx.restore()
  }

  function draw() {
    if (!ready) return
    drawStep()
    const left = 1-ease((performance.now()-fadeStart)/fadeTime)
    if (!left) return
    ctx.globalAlpha = left
    ctx.drawImage(before,0,0)
    ctx.globalAlpha = 1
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

  // Each word is its own piece, so the style sheet can move it. See "Moving words" in about-fit.css.
  function write(line, text) {
    line.replaceChildren(...text.split(' ').flatMap((word,i) => {
      const piece = document.createElement('span')
      piece.className = 'word'
      piece.style.setProperty('--i',i)
      piece.textContent = word
      return [piece,' ']
    }))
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
    voice.pause()
    if (track) {
      voice.removeAttribute('src')
      voice.load()
    }
    voiceFailed = false
    track = undefined
    const [section,label,,first] = steps[stage]
    chapter.textContent = section + '  /  ' + (stage+1) + ' of ' + steps.length
    title.textContent = label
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
    if (track && !voiceFailed) {
      if (!Number.isFinite(voice.duration)) return
      progress = voice.ended ? 1 : clamp(voice.currentTime / voice.duration)
    } else progress = clamp(progress + delta/(1000*seconds))
    if (previous < 1) draw()
    if (progress < 1) return
    if (stage+1 < steps.length) {
      select(stage+1,0)
      if (narration) sync()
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

  function syncVoice() {
    if (voiceFailed) return
    const file = tracks['./build-study/narration/' + steps[stage][2] + '.mp3']
    if (!file) return
    if (track !== file) {
      track = file
      voice.src = track
    }
    if (!voice.paused) return
    voice.play().catch(error => {
      if (track !== file || error.name === 'AbortError') return
      voiceFailed = true
      if (error.name === 'NotAllowedError') awaitTouch()
    })
  }
  // A browser allows sound only after the first touch or key. Run without it until then, and start the step again with it.
  let waiting = false
  function awaitTouch() {
    if (waiting) return
    waiting = true
    const start = event => {
      for (const kind of ['pointerup','keydown']) removeEventListener(kind,start,true)
      waiting = false
      if (!narration || !playing || !visible || event.target.closest?.('.build-controls')) return
      select(stage,0)
      sync()
    }
    for (const kind of ['pointerup','keydown']) addEventListener(kind,start,true)
  }
  voice.addEventListener('error', () => { if (track) voiceFailed = true })

  function sync() {
    clearInterval(timer)
    const active = visible && !panel.inert && !document.hidden
    const end = stage === steps.length-1 && progress >= 1
    // A paused step has time for the second line too.
    panel.classList.toggle('unhurried',narration || !playing)
    panel.classList.toggle('spoken',narration)
    if (active && !shown) say()
    shown = active
    play.textContent = playing ? 'Pause' : end ? 'Replay' : 'Play'
    if (!active || !playing || !narration) voice.pause()
    if (!active) return
    if (!loading) {
      loading = true
      load(model).then(() => {
        ready = true
        voiceButton.disabled = false
        draw()
        sync()
        loadRoofs().then(draw).catch(() => {})
        for (const set of [libraryFrame,photos,streetFrames,faceFrames]) load(set).then(draw).catch(() => {})
      }).catch(() => { detail.hidden = true; playing = false; play.hidden = true })
    }
    if (ready && playing) {
      if (narration) syncVoice()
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
  voiceButton.onclick = () => {
    narration = !narration
    voiceButton.setAttribute('aria-pressed', String(narration))
    try { localStorage.setItem(CHOICE,narration ? 'on' : 'off') } catch { /* The choice lasts for this visit. */ }
    if (narration) {
      select(stage,0)
      playing = true
    } else if (track) {
      voice.pause()
      voice.removeAttribute('src')
      voice.load()
      track = undefined
    }
    sync()
  }
  calm.addEventListener('change', () => { if (calm.matches) choose(stage) })
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync() }).observe(panel)
  new MutationObserver(sync).observe(panel,{attributes:true,attributeFilter:['inert']})
  document.addEventListener('visibilitychange', sync)
  select(0,playing ? 0 : 1)
  sync()
}
