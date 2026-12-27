import report from './material-results.json'
import { crossfade } from './view-transition.js'

const byId = id => document.getElementById(id)
const models = Object.keys(report.models)
const node = (tag, text) => {
  const element = document.createElement(tag)
  if (text) element.textContent = text
  return element
}
const zoom = byId('zoom')
const frames = byId('frames')
const layout = byId('layout')
let shot = 'group'
let scale = 1, x = 0, y = 0

function position() {
  x = Math.max(1-scale, Math.min(0,x))
  y = Math.max(1-scale, Math.min(0,y))
  for (const img of frames.querySelectorAll('img')) {
    img.style.touchAction = scale===1 ? 'pan-y' : 'none'
    img.style.transform = 'translate('+100*x+'%,'+100*y+'%) scale('+scale+')'
  }
}

function resize(next, u=.5, v=.5) {
  x = u-(u-x)*next/scale
  y = v-(v-y)*next/scale
  scale = next
  zoom.value = scale
  position()
}

function picture(model, treatment, label) {
  const caption = node('a',label+(model==='control'||models.includes(layout.value)?'':' / '+(treatment==='C'?'Wear':'Boards')))
  caption.href = '/progress/wood/'+model+'/'+treatment+'/'+shot+'.webp'
  caption.target = '_blank'
  caption.rel = 'noopener'
  const figure = node('figure')
  const viewport = node('div')
  const img = node('img')
  img.alt = label+' at '+shot
  img.draggable = false
  img.style.touchAction = scale===1 ? 'pan-y' : 'none'
  img.src = caption.href
  viewport.append(img)
  figure.append(caption,viewport)
  let origin
  img.onpointerdown = event => {
    if (scale===1) return
    img.setPointerCapture(event.pointerId)
    origin = [event.clientX,event.clientY,x,y]
  }
  img.onpointermove = event => {
    if (!origin) return
    x = origin[2]+(event.clientX-origin[0])/viewport.clientWidth
    y = origin[3]+(event.clientY-origin[1])/viewport.clientHeight
    position()
  }
  img.onlostpointercapture = () => origin = null
  img.ondblclick = event => {
    const r = viewport.getBoundingClientRect()
    resize(scale===1?4:1,(event.clientX-r.left)/r.width,(event.clientY-r.top)/r.height)
  }
  return figure
}

function render() {
  const value = layout.value
  const single = models.includes(value)
  byId('include').hidden = single
  frames.replaceChildren()
  if (single || byId('baseline').checked) frames.append(picture('control','A','Original'))
  if (single) {
    frames.append(picture(value,'B','Boards'),picture(value,'C','Boards with wear'))
  } else {
    for (const id of models) frames.append(picture(id,value,report.models[id].name))
  }
  frames.style.setProperty('--count',frames.childElementCount)
  frames.classList.toggle('four',frames.childElementCount===4)
  for (const button of byId('views').children) button.setAttribute('aria-pressed',button.value===shot)
  position()
}

for (const [key,name] of Object.entries({
  group:'Shelf row',walk:'Aisle',close:'Close',grazing:'Oblique',night:'Night',mid:'Medium',low:'Low'
})) {
  const button = node('button',name)
  button.value = key
  button.onclick = () => crossfade(() => { shot = key; resize(1); render() })
  byId('views').append(button)
}
zoom.oninput = () => resize(+zoom.value)
byId('reset').onclick = () => resize(1)
byId('baseline').onchange = layout.onchange = () => crossfade(render)
byId('finding').textContent = report.finding
for (const [id,model] of Object.entries(report.models)) {
  const article = node('article')
  article.append(node('h3',model.name),node('p',model.method))
  const focus = node('button','Compare original, boards and wear')
  focus.onclick = () => crossfade(() => {
    layout.value = id
    render()
    layout.scrollIntoView({block:'start'})
  })
  article.append(focus)
  for (const verdict of model.reviews) {
    const details = node('details')
    details.append(node('summary',verdict.title),node('p',verdict.reason))
    const list = node('dl')
    for (const [name,item] of Object.entries(verdict.criteria)) {
      list.append(node('dt',name+' / '+item.score+' of 5'),node('dd',item.evidence))
    }
    details.append(list)
    article.append(details)
  }
  byId('results').append(article)
}
render()
