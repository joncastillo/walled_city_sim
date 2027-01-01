import { planAngle, planPixel } from '../../world/kowloon/survey/map'
import { dial } from './dial'
import { sheet } from './sheet'
import './style.css'

const preference = 'kowloon.walking-map'
export function walkingMap() {
  const main = document.querySelector('main')!
  const open = document.createElement('button')
  open.type = 'button'
  open.id = 'walk-map'
  open.title = 'Open city map (M)'
  open.setAttribute('aria-label',open.title)
  open.setAttribute('aria-haspopup','dialog')
  open.setAttribute('aria-keyshortcuts','M')
  open.innerHTML = '<canvas aria-hidden="true"></canvas><span hidden>Ground plan</span>'
  main.append(open)
  const panel = document.createElement('dialog')
  panel.id = 'street-plan'
  panel.setAttribute('aria-labelledby','street-plan-title')
  panel.innerHTML = `<div class="map-frame">
    <div class="map-heading">
      <div><h2 id="street-plan-title">Kowloon Walled City</h2><div data-place></div></div>
      <label class="map-picker">Places
        <select data-sites aria-label="Find a place on the map"><option value="">Places</option></select>
      </label>
      <button type="button" data-close autofocus aria-label="Close map" title="Close map (Esc)">&times;</button>
    </div>
    <div class="map-paper">
      <canvas role="img" aria-label="Traced ground plan with Mei's position. Drag to pan or use arrow keys."></canvas>
      <div class="map-north" aria-hidden="true">N<i></i></div>
      <div data-rule></div>
      <div class="map-tools">
        <button type="button" data-out aria-label="Zoom out">-</button>
        <button type="button" data-in aria-label="Zoom in">+</button>
        <button type="button" data-all>Full city</button>
        <button type="button" data-locate>Find Mei</button>
      </div>
    </div>
    <div class="map-key">
      <span class="you">Mei</span><span class="street">Public path</span>
      <span class="door">Entrance</span><span class="exit">Exit</span>
      <span class="approach">Stair approach</span><span class="dot">Stairs</span>
      <span class="cover">Covered</span><span class="unknown">Unresolved</span>
    </div>
    <div class="map-credit" aria-live="polite">Resident plan and Lands Department surveys.
      Dashed paths are estimates. Marked doors and stairs may be closed.</div>
  </div>`
  document.body.append(panel)
  const inset = dial(open.querySelector('canvas')!)
  const level = open.querySelector('span')!
  const mode = document.querySelector<HTMLSelectElement>('#walking-map-setting')!
  const walker = { x:0,y:0,turn:0,upper:false,place:'' }
  const expand = sheet(panel,walker)
  const update = () => {
    open.hidden = mode.value==='off'
    open.setAttribute('data-bearing', mode.value)
  }
  try {
    const stored=localStorage.getItem(preference)
    if (stored==='fixed' || stored==='off') mode.value=stored
  } catch { /* Preferences are optional. */ }
  mode.hidden = false
  mode.onchange=()=>{
    update()
    try { localStorage.setItem(preference,mode.value) } catch { /* Session only. */ }
  }
  update()
  open.onclick=expand
  window.addEventListener('keydown', e=>{
    if (e.code!=='KeyM' || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented ||
      main.hidden || document.querySelector('dialog[open], #locations.open, #startup:not([hidden])') ||
      e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable]')) return
    e.preventDefault()
    expand()
  })
  return {
    get open(){return panel.open},
    show:expand,
    update(x:number,z:number,y:number,yaw:number,place:string,now:number) {
      if (panel.open) return
      const [u,v]=planPixel(x,z)
      walker.x=u
      walker.y=v
      walker.turn=yaw+planAngle
      walker.place=place
      walker.upper=y>1.8
      if (open.hidden || document.hidden) return
      if (level.hidden===walker.upper) level.hidden=!walker.upper
      inset(u,v,walker.turn,now,mode.value==='fixed')
    }
  }
}
