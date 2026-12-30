import { tabbedViews } from './workspace-tabs.js'
import { count, make } from './contributor.js'
import { contributorPill } from './contributor-pill'
import original from './contribution-images/bunk-before.webp'
import net from './contribution-images/bunk-middle.webp'
import later from './contribution-images/bunk-after.webp'
import room from './contribution-images/mei-room.webp'
import './contribution-demo.css'

const demo = document.querySelector('#contribution-demo')
const people = [
  { shown: 'Lantern', pic: 'face:f37', colour: '#eab87c', tasks: 12 },
  { shown: 'Rainbird', pic: 'face:f52', colour: '#8bc4cf', tasks: 8 },
  { shown: 'You (example)', pic: 'face:f21', colour: '#a9ca96', tasks: 1 },
]
const revisions = [
  { image: original, label: 'Original', detail: 'Frame and bedding', score: 66 },
  { image: net, label: 'Revision 1', detail: 'Mosquito net added', score: 82 },
  { image: later, label: 'Revision 2', detail: 'Bunk in a later build', score: 89 },
]

for (const person of people) {
  const entry = make('li')
  const total = count(person.tasks) + (person.tasks === 1 ? ' task' : ' tasks')
  entry.append(contributorPill(person), make('span', 'demo-task-count', total))
  demo.querySelector('[data-demo-ranks]').append(entry)
}
demo.querySelector('[data-demo-credits]').append(contributorPill(people[0]), contributorPill(people[2]))

const zoom = demo.querySelector('.demo-zoom')
for (const revision of revisions) {
  const figure = make('figure')
  const button = make('button', 'demo-revision')
  button.type = 'button'
  button.setAttribute('aria-label', 'Enlarge ' + revision.label.toLowerCase())
  const image = new Image(1000, 626)
  Object.assign(image, { src: revision.image, loading: 'lazy', alt: revision.detail })
  button.append(image)
  button.onclick = () => {
    Object.assign(zoom.querySelector('img'), { src: revision.image, alt: revision.detail })
    zoom.querySelector('figcaption').textContent = revision.label + ' - ' + revision.detail
    zoom.showModal()
  }
  const caption = make('figcaption')
  caption.append(make('strong', '', revision.label), make('span', '', revision.detail),
    make('span', 'demo-score', revision.score + '% sample score'))
  figure.append(button, caption)
  demo.querySelector('[data-demo-generations]').append(figure)
}

demo.querySelector('[data-demo-room]').src = room
const aim = demo.querySelector('.demo-aim')
const card = demo.querySelector('#demo-object')
const close = demo.querySelector('[data-demo-close]')
function target(open) {
  aim.setAttribute('aria-expanded', String(open))
  card.hidden = !open
  if (open) close.focus({ preventScroll: true })
  else aim.focus({ preventScroll: true })
}
aim.onclick = () => target(card.hidden)
close.onclick = () => target(false)
card.onkeydown = event => {
  if (event.key === 'Escape') { event.preventDefault(); target(false) }
}

tabbedViews(demo.querySelector('.demo-nav'), demo.querySelector('.demo-views'))

function openDemo() {
  document.getElementById('live-rankings').hidden = document.getElementById('mine').hidden
  demo.showModal()
}
document.getElementById('open-demo').onclick = openDemo
document.getElementById('guest-demo').onclick = openDemo
document.getElementById('live-rankings').onclick = () => demo.close()
function revealDemo() {
  if (location.hash === '#contribution-demo' && !demo.open) openDemo()
}
revealDemo()
window.addEventListener('hashchange', revealDemo)
