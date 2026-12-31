import { preset, type LightName } from '../../../tools/visual-review/objects/lighting'
import { dimensions } from '../../../tools/visual-review/objects/models'
import type { Stage, Mode } from '../../../tools/visual-review/objects/stage'
import { buttons, element, input } from './interface'

const sliders=[
  ['azimuth','Direction',-180,180,1,'\u00b0'],
  ['elevation','Height',0,90,1,'\u00b0'],
  ['strength','Intensity',0,5,.05,'\u00d7'],
  ['exposure','Exposure',.1,4,.05,'\u00d7'],
] as const

function labels(stage:Stage) {
  if (!stage.pair) return
  const {before,after}=stage.pair
  for (const side of ['before','after'] as const) {
    const info=stage.pair[side]?.info
    element(side+'-title').textContent=info?.name || 'Load a GLB'
    element(side+'-size').textContent=info ? dimensions(info) : 'Or use a previous record'
  }
  element('remove').hidden=!before
  const equal=before && before.info.min.every((v,i)=>Math.abs(v-after.info.min[i])<.0001
    && Math.abs(before.info.max[i]-after.info.max[i])<.0001)
  element('versions').title=before && !equal ? 'Different dimensions or pivots. Showing actual scale.' : ''
  for (const b of buttons('[data-mode]')) {
    b.disabled=!before && b.dataset.mode!=='after'
    b.setAttribute('aria-pressed',String(b.dataset.mode===stage.mode))
  }
  element('stage').dataset.mode=stage.mode
  element('stage').style.setProperty('--split',stage.mode==='wipe'?stage.split*100+'%':'50%')
  const unit=stage.pitch<.01 ? 1000 : stage.pitch<1 ? 100 : 1
  const grid=Math.round(stage.pitch*unit*100)/100+' '+({1:'m',100:'cm',1000:'mm'} as const)[unit]
  element('grid-text').textContent=stage.state.grid ? 'Grid  /  '+grid : ''
}

export function controls(stage:Stage) {
  const lamps=document.querySelectorAll<HTMLInputElement>('[data-light]')
  for (const [key,name,lo,hi,step] of sliders) {
    const row=document.createElement('label')
    const slide=document.createElement('input')
    Object.assign(slide,{id:key,type:'range',min:lo,max:hi,step})
    slide.oninput=()=>{
      stage.state[key]=slide.valueAsNumber
      stage.schedule()
    }
    const n=document.createElement('span')
    n.id=key+'-value'
    row.append(name,slide,n)
    element('sliders').append(row)
  }
  stage.changed=()=>{
    labels(stage)
    const current=stage.state
    for (const check of lamps) check.checked=current.lights[check.dataset.light as LightName]
    input('grid').checked=current.grid
    for (const [key,,,,step,suffix] of sliders) {
      input(key).valueAsNumber=current[key]
      element(key+'-value').textContent=current[key].toFixed(step<1?2:0)+suffix
    }
    for (const b of buttons('[data-preset]')) {
      const target=preset(current,b.dataset.preset!)
      const match=sliders.every(([key])=>current[key]===target[key]) && (Object.keys(current.lights) as LightName[])
        .every(k=>current.lights[k]===target.lights[k])
      b.setAttribute('aria-pressed',String(match))
    }
  }
  for (const lamp of lamps) lamp.onchange=()=>{
    stage.state.lights[lamp.dataset.light as LightName]=lamp.checked
    stage.schedule()
  }
  input('grid').onchange=()=>{
    stage.state.grid=input('grid').checked
    stage.schedule()
  }
  for (const b of buttons('[data-mode]')) b.onclick=()=>{
    stage.mode=b.dataset.mode as Mode
    labels(stage)
    if (stage.mode==='wipe') input('wipe').focus({preventScroll:true})
    stage.schedule()
  }
  for (const b of buttons('[data-preset]')) b.onclick=()=>stage.restore(preset(stage.state,b.dataset.preset!))
  for (const b of buttons('[data-view]')) b.onclick=()=>stage.view(b.dataset.view!)
  element('reset-lights').onclick=()=>stage.restore(preset(stage.state,'neutral'))
  element('fit').onclick=()=>stage.view('hero')
  input('wipe').oninput=()=>{
    stage.split=input('wipe').valueAsNumber/100
    stage.schedule()
  }
}
