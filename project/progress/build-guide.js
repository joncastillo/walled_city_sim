// A single paper model. The workflow controls stay available even if
// a study image cannot be fetched.
import { steps } from './build-steps.js'
import { photos, worksheet } from './build-worksheet.js'
import { streetFrames, streetView } from './build-street.js'
import blocks from './build-study/steps.json'
import plan from './build-study/plan.webp'
import shells from './build-study/shells.webp'
import openings from './build-study/openings.webp'
import balconies from './build-study/balconies.webp'
import texture from './build-study/texture.webp'
import colour from './build-study/colour.webp'

const seconds = 7
const tracks = import.meta.glob('./build-study/narration/*.mp3', { eager: true, import: 'default', query: '?url' })
const model = { plan, shells, openings, balconies, texture, colour }
const layers = Object.keys(model)
const clamp = n => Math.min(1, Math.max(0,n))
const ease = n => { const t = clamp(n); return t*t*(3-2*t) }

export function buildGuide(panel) {
  const canvas = panel.querySelector('canvas')
  const ctx = canvas.getContext('2d')
  const title = panel.querySelector('h3'), copy = panel.querySelectorAll('p')
  const chapter = panel.querySelector('[data-chapter]')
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
  let narration = false, voiceFailed = false, track
  const prev = panel.querySelector('[data-prev]'), next = panel.querySelector('[data-next]')
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const frames = {}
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

  function route(t) {
    paint('plan')
    const path = new Path2D('M690 571 L547 621 L533 593')
    ctx.save()
    ctx.setLineDash([192*t,220])
    ctx.strokeStyle = '#a3381b'
    ctx.lineCap = 'round'
    ctx.lineWidth = 7
    ctx.stroke(path)
    ctx.setLineDash([])
    ctx.fillStyle = '#244a3d'
    ctx.beginPath()
    ctx.arc(690,571,10,0,Math.PI*2)
    ctx.fill()
    ctx.restore()
  }

  function draw() {
    if (!ready) return
    const action = steps[stage][2]
    const t = ease(progress*2.75)
    ctx.clearRect(0,0,784,784)
    if (action === 'route') route(t)
    else if (action === 'trace') trace(progress)
    else if (action === 'rise') rise(t)
    else if (['cast','walk','audio','light','test'].includes(action)) {
      paint('colour')
      if (frames.walk && frames.street && frames.dusk) streetView(ctx,frames,action,Math.min(1,progress*1.27))
    } else if (action === 'speed') {
      paint('openings')
      ctx.save()
      ctx.beginPath()
      ctx.rect(550*(1-t),0,360,784)
      ctx.clip()
      paint('colour')
      ctx.restore()
    } else if (layers.includes(action)) {
      if (t < 1) {
        paint(layers[layers.indexOf(action)-1])
        ctx.save()
        ctx.beginPath()
        ctx.rect(0,740-t*690,784,t*690)
        ctx.clip()
        paint(action)
        ctx.restore()
      } else paint(action)
    } else {
      paint(action === 'sources' ? 'plan' : ['crop','place','claim'].includes(action) ? 'openings' : 'colour')
      if (frames.source && frames.cutout && frames.sample) worksheet(ctx,frames,action,Math.min(1,progress*1.4))
    }
  }

  function select(i, position) {
    stage = Math.max(0,Math.min(steps.length-1,i))
    progress = position
    voice.pause()
    if (track) {
      voice.removeAttribute('src')
      voice.load()
    }
    voiceFailed = false
    track = undefined
    const [section,label,,first,second] = steps[stage]
    chapter.textContent = section + '  /  ' + (stage+1) + ' of ' + steps.length
    title.textContent = label
    copy[0].textContent = first
    copy[1].textContent = second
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
    const continuous = ['walk','audio','light','test','claim','check','score','feedback'].includes(steps[stage][2])
    if (previous < (continuous ? .8 : .7)) draw()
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
      if (track === file && error.name !== 'AbortError') voiceFailed = true
    })
  }
  voice.addEventListener('error', () => { if (track) voiceFailed = true })

  function sync() {
    clearInterval(timer)
    const active = visible && !panel.inert && !document.hidden
    const end = stage === steps.length-1 && progress >= 1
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
        for (const set of [photos,streetFrames]) load(set).then(draw).catch(() => {})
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
