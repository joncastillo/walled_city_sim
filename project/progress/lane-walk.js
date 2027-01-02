import { laneLoading } from './lane-loading.js'

// Pictures from the game at each stop: the light street that a phone always keeps, and what it shows once the shops near
// the walker have loaded. tools/website/lane-pictures.mjs makes them.
const pictures = import.meta.glob('./lane/*.webp', { eager: true, query: '?url', import: 'default' })
const addressOf = (stop, kind) => pictures[`./lane/${stop}-${kind}.webp`]
const fade = 350

export function laneWalk(canvas, slider, updateMap) {
  const ctx = canvas.getContext('2d'), images = new Map()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const sample = laneLoading(Number(slider.max) + 1, slider.valueAsNumber)
  let timer, frame, shown = -1, full = 0, before = performance.now()

  // Each picture is fetched when the walker comes near it, as most visitors do not walk the whole lane.
  function pictureOf(stop, kind) {
    const address = addressOf(stop, kind)
    if (!address) return null
    if (!images.has(address)) {
      const image = new Image()
      image.onload = paint
      image.src = address
      images.set(address, image)
    }
    const image = images.get(address)
    return image.complete && image.naturalWidth ? image : null
  }

  function draw() {
    clearTimeout(timer)
    frame = 0
    const now = performance.now(), position = slider.valueAsNumber
    const { here, states, next } = sample(position, now)
    updateMap(here, states)
    const ready = states[here] === 'nearby'
    slider.setAttribute('aria-valuetext', 'Stop ' + (here + 1) + ' of ' + states.length +
      (ready ? ', the shops here have loaded' : ', light version, the shops here are loading'))
    // A stop that was ready in time opens in full. Otherwise the shops fade in over the light street.
    if (here !== shown) full = ready ? 1 : 0
    else if (ready) full = reduced.matches ? 1 : Math.min(1, full + (now - before) / fade)
    shown = here
    before = now
    if (ctx) drawStop(here, position - here)
    if (ready && full < 1) paint()
    else if (Number.isFinite(next)) timer = setTimeout(paint, Math.ceil(next - now))
  }
  function drawStop(here, off) {
    // Between two stops the picture comes a little nearer, as it would on a walk.
    const size = reduced.matches ? 1 : 1.08 + .16 * off, { width, height } = canvas
    const wide = width * size, high = height * size
    for (const [kind, strength] of [['light', 1], ['full', full]]) {
      const image = strength && pictureOf(here, kind)
      if (!image) continue
      ctx.globalAlpha = strength
      ctx.drawImage(image, (width - wide) / 2, (height - high) / 2, wide, high)
    }
    ctx.globalAlpha = 1
  }
  function paint() {
    if (!frame) frame = requestAnimationFrame(draw)
  }
  slider.addEventListener('input', paint)
  // The first pictures wait until this part of the page is opened.
  new IntersectionObserver((seen, watch) => {
    if (!seen.some(one => one.isIntersecting)) return
    watch.disconnect()
    paint()
  }).observe(canvas)
  updateMap(Math.round(slider.valueAsNumber), sample(slider.valueAsNumber, before).states)
}
