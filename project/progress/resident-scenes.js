// Our pictures of the City, one at a time. A swipe turns to another, a press puts a pin where something is wrong.
import scenes from './resident-scenes.json'

const images = import.meta.glob('./resident-scenes/*.webp', { eager: true, query: '?url', import: 'default' })
const STEPS = { ArrowLeft: [-25, 0], ArrowRight: [25, 0], ArrowUp: [0, -25], ArrowDown: [0, 25] }, SWIPE = 40
const within = value => Math.max(0, Math.min(1000, Math.round(value)))
const address = scene => images[`./resident-scenes/${scene.id}.webp`]

export function putPin(mark, pin) {
  mark.style.left = pin.x / 10 + '%'
  mark.style.top = pin.y / 10 + '%'
}

// 'view' is a button with an image and a pin. 'onchange' runs when another picture shows or the pin moves.
export function sceneViewer(view, onchange) {
  const image = view.querySelector('img'), mark = view.querySelector('.pin')
  let now = 0, pin = null, from = null, swiped = false
  function draw() {
    if (image.getAttribute('src') !== address(scenes[now])) image.src = address(scenes[now])
    mark.hidden = !pin
    if (pin) putPin(mark, pin)
  }
  function place(x, y) {
    pin = { x: within(x), y: within(y) }
    draw()
    onchange()
  }
  function turnTo(index) {
    if (index === now || !scenes[index]) return
    now = index
    pin = null
    draw()
    onchange()
    if (scenes[now + 1]) new Image().src = address(scenes[now + 1])
  }
  view.onpointerdown = event => {
    from = event.clientX
    swiped = false
  }
  view.onpointerup = event => {
    const moved = from === null ? 0 : event.clientX - from
    from = null
    swiped = Math.abs(moved) > SWIPE
    if (swiped) turnTo(now - Math.sign(moved))
  }
  view.onpointercancel = () => { from = null }
  view.onclick = event => {
    // A press with the keyboard has no place, so the pin starts in the middle.
    if (!event.detail) return place(500, 500)
    if (swiped) return
    const box = view.getBoundingClientRect()
    place((event.clientX - box.left) / box.width * 1000, (event.clientY - box.top) / box.height * 1000)
  }
  view.onkeydown = event => {
    if (!pin || !STEPS[event.key]) return
    event.preventDefault()
    place(pin.x + STEPS[event.key][0], pin.y + STEPS[event.key][1])
  }
  return {
    // The pictures load when somebody asks for them.
    open: draw,
    get scene() { return scenes[now] },
    get pin() { return pin },
    get first() { return now === 0 },
    get last() { return now === scenes.length - 1 },
    get count() { return now + 1 + ' / ' + scenes.length },
    get image() { return address(scenes[now]) },
    go: step => turnTo(now + step),
    unpin() {
      pin = null
      mark.hidden = true
    },
    // Put back a saved picture and pin. Returns whether the picture is still shown here.
    restore(id, saved) {
      const index = scenes.findIndex(scene => scene.id === id)
      if (index < 0 || !saved) return false
      now = index
      pin = { x: within(saved.x), y: within(saved.y) }
      return true
    },
  }
}
