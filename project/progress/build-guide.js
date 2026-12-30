// Orthographic model of five mapped lots. The little gallery comes from the
// approved walls-1 study. It demonstrates the process, not an address match.
import blocks from './build-study/steps.json'
import plan from './build-study/plan.webp'
import shells from './build-study/shells.webp'
import openings from './build-study/openings.webp'
import balconies from './build-study/balconies.webp'
import texture from './build-study/texture.webp'
import colour from './build-study/colour.webp'
import cutout from './data/studies/img/11b01f0db2a35a17.jpg'
import sample from './data/studies/img/7908aabd5fbfdd61.jpg'

const steps = [
  ['Trace the plan', 'We scale a resident map to metres and trace each building. Red arrows mark possible entrances.',
    'The scene database keeps the outline, address and source together.'],
  ['Raise the blocks', 'We match the same roof corners in different photos, count floors and estimate a height range.',
    'Each block rises from its own outline. We keep the alleys between them clear.'],
  ['Find the openings', 'We match entrance arrows to walls, then check photos for door widths, steps and windows.',
    'We check both ends of a passage before opening it.'],
  ['Build the objects', 'We cut a detail out of a reference photo and use it to model a separate object, like this alley window.',
    'We give it an ID and place it on the right wall and floor.'],
  ['Add the skyline', 'We check balcony depths, window cages, tanks and antennas against other views.',
    'The five outlines are mapped. Smaller details here are illustrative.'],
  ['Match the surfaces', 'We study the cutouts for cracks, rust, old plaster and rain stains.',
    'Checking the textures in grey makes it easier to see where a surface is too smooth.'],
  ['Restore colour', 'We compare paint, glass and metal in different light so a shadow does not become a permanent stain.',
    'Where the colour is uncertain, we record our estimate.'],
  ['Check and improve', 'We compare each object with its source, revise it and test the route with Mei.',
    'The database keeps each version, review image and open question.'],
]
const seconds = 5
const clamp = n => Math.min(1, Math.max(0,n))
const ease = n => { const t = clamp(n); return t*t*(3-2*t) }

export function buildGuide(panel) {
  const canvas = panel.querySelector('canvas')
  const ctx = canvas.getContext('2d')
  const title = panel.querySelector('h3'), copy = panel.querySelectorAll('p')
  const slider = panel.querySelector('input')
  const play = panel.querySelector('[data-play]')
  const prev = panel.querySelector('[data-prev]'), next = panel.querySelector('[data-next]')
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const frames = []
  let stage = -1, progress = 1, visible = false, playing = !calm.matches
  let timer, last, ready = false, loading = false

  function paint(index, alpha = 1) {
    ctx.globalAlpha = clamp(alpha)
    ctx.drawImage(frames[index],0,0)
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
    paint(0)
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
    if (t > .86) paint(1,ease((t-.86)/.14))
  }

  // A reference crop and its model, side by side on the same drawing board.
  function pair(t, review) {
    const top = review ? 134 : 125
    ctx.save()
    ctx.globalAlpha = ease(t*4)
    ctx.translate(285,top)
    ctx.rotate(-.045)
    ctx.fillStyle = '#ede0c2'
    ctx.shadowColor = '#100c06cc'
    ctx.shadowBlur = 21
    ctx.shadowOffsetY = 10
    ctx.fillRect(0,0,424,331)
    ctx.shadowColor = 'transparent'
    ctx.fillStyle = '#261e18'
    ctx.font = '600 23px sans-serif'
    ctx.fillText('Photo detail',16,308)
    ctx.fillText('3D model',246,308)
    ctx.drawImage(frames[6],15,16,176,255)
    ctx.fillStyle = '#c4b49b'
    ctx.fillRect(207,16,202,255)
    ctx.globalAlpha = ease((t-.27)*3)
    ctx.drawImage(frames[7],207,16,202,255)
    ctx.restore()
  }

  function draw() {
    if (!ready) return
    const t = ease(progress*2.9)
    ctx.clearRect(0,0,784,784)
    if (stage === 0) {
      paint(0)
      for (const [i,block] of blocks.entries()) {
        ctx.strokeStyle = '#984123'
        ctx.lineWidth = 3
        ctx.beginPath()
        const count = block.shape.length
        for (let j=0; j<=count; j++) ctx.lineTo(...block.shape[j%count])
        ctx.setLineDash([1500*clamp(progress*2.5-i*.17),1800])
        ctx.stroke()
        ctx.setLineDash([])
      }
      ctx.lineWidth = 1
    } else if (stage === 1 && t < 1) rise(t)
    else if (stage === 3 || stage === 7) {
      paint(stage === 3 ? 2 : 5)
      pair(clamp(progress*2.6),stage === 7)
    } else {
      const index = stage > 3 ? stage-1 : stage
      if (t < 1) {
        paint(index-1)
        ctx.save()
        ctx.beginPath()
        ctx.rect(0,690-t*580,784,t*580)
        ctx.clip()
        paint(index)
        ctx.restore()
      } else paint(index)
    }
  }

  function select(i, position) {
    stage = Math.max(0,Math.min(steps.length-1,i))
    progress = position
    const [label,first,second] = steps[stage]
    title.textContent = (stage+1) + '. ' + label
    copy[0].textContent = first
    copy[1].textContent = second
    slider.value = stage
    slider.setAttribute('aria-valuetext', (stage+1) + ' of ' + steps.length + ', ' + label)
    prev.disabled = stage === 0
    next.disabled = stage === steps.length-1
    draw()
  }

  function tick() {
    const now = performance.now(), delta = Math.min(120, now-last)
    last = now
    if (progress < .53) draw()
    progress += delta/(1000*seconds)
    if (progress < 1) return
    if (stage+1 < steps.length) select(stage+1,0)
    else { playing = false; progress = 1; sync() }
  }
  function sync() {
    clearInterval(timer)
    const active = visible && !panel.inert && !document.hidden
    const end = stage === steps.length-1 && progress >= 1
    play.textContent = playing ? 'Pause' : end ? 'Replay' : 'Play'
    if (!active) return
    if (!loading) {
      loading = true
      for (const url of [plan,shells,openings,balconies,texture,colour,cutout,sample]) {
        const img = new Image()
        img.src = url
        frames.push(img)
      }
      Promise.all(frames.map(f => f.decode())).then(() => {
        ready = true
        draw()
        sync()
      }).catch(() => { canvas.hidden = true; playing = false; play.hidden = true })
    }
    if (ready && playing) {
      last = performance.now()
      timer = setInterval(tick,1000/30)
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
  calm.addEventListener('change', () => { if (calm.matches) choose(stage) })
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync() }).observe(panel)
  new MutationObserver(sync).observe(panel,{attributes:true,attributeFilter:['inert']})
  document.addEventListener('visibilitychange', sync)
  select(0,playing ? 0 : 1)
  sync()
}
