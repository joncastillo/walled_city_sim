import { samples } from './catalog'
import { model, type Pair, type Side } from '../../../tools/visual-review/objects/models'
import { Stage } from '../../../tools/visual-review/objects/stage'
import * as archive from '../../../tools/visual-review/objects/records'
import { busy, buttons, dialog, element, file, message, scene, select } from './interface'
import { controls } from './controls'
import { configure, describe, detach, details, show } from './evidence'
import { history } from './history'

const params=new URLSearchParams(location.search)
const pick=select('subject')
const custom=new Option('Imported study','')
custom.disabled=true
pick.add(custom)
for (const [id,sample] of Object.entries(samples)) pick.add(new Option(sample.title,id))
const canvas=document.querySelector('canvas')!
canvas.addEventListener('webglcontextlost',()=>message('3D context lost. Reload this page when GPU memory is available.'))
let stage:Stage
try {
  stage=new Stage(canvas)
} catch {
  element('busy').textContent='WebGL 2 is unavailable. Check browser graphics acceleration and reload.'
  throw Error('WebGL 2 required')
}
controls(stage)
const current=archive.version().catch(()=>'')

function assign(pair:Pair,info:archive.Info,id='',position?:Stage['state']) {
  stage.setPair(pair,!position)
  if (position) stage.restore(position)
  custom.textContent=id ? 'Imported study' : info.title
  pick.value=id
  describe(info)
}

async function sample(id:string,first=false) {
  const item=samples[id]
  const pair=await item.load()
  const subject=scene+(item.subject?'/map/'+item.subject:'/study/'+id)
  const link=first && params.get('ref')
  assign(pair,{
    scene,title:item.title,subject:first && params.get('object') || subject,
    note:id==='bird-cage'?'Example finishes for comparison. This pair is not a historical revision.':'',
    parent:null,stage:item.subject?'layout':'refine',version:await current,
    reference:link || item.reference || null,cutout:first && params.get('cutout')||null,
  },id)
  if (link || (first && params.has('cutout'))) void show()
}

async function restore(saved:archive.Saved,compare=false) {
  if (saved.scene!==scene) throw Error('Choose a record from this scene.')
  const pair=await archive.open(saved,compare)
  if (compare && stage.pair) {
    const info=details()
    if (info.subject!==saved.subject) throw Error('Choose the same object for a matched baseline.')
    assign({before:pair.after,after:stage.pair.after},{...info,parent:saved.id},pick.value,saved.views.current)
    message('Using the saved after model and camera as the baseline.')
    return
  }
  assign(pair,saved,'',saved.views.current)
  void show(saved)
}
history(()=>details().subject,restore)

pick.onchange=()=>{
  const previous=stage.pair?.after.info.name
  void busy('Preparing study...',async()=>{
    try {
      await sample(pick.value)
    } catch (e) {
      custom.textContent=previous||'Select a study'
      pick.value=''
      throw e
    }
  })
}

for (const b of buttons('.file')) b.onclick=()=>{
  const side=b.closest<HTMLElement>('[data-side]')!.dataset.side as Side
  file('.glb',item=>void busy('Opening model...',async()=>{
    if (!stage.pair && side==='before') throw Error('Load a current model first.')
    if (item.size>140*1024**2) throw Error('Use a GLB smaller than 140 MB.')
    const incoming=await model(item.name.slice(0,160),await item.arrayBuffer())
    const info=details()
    // A replacement for a saved pair keeps the original camera, even
    // when the new model is larger or has a different pivot.
    const fixed=stage.pair?.before && side==='after'
    stage.setPair(side==='before'?{before:incoming,after:stage.pair!.after}:{before:stage.pair?.before,after:incoming},!fixed)
    if (side==='before') detach()
    else {
      const name=incoming.info.name.replace(/\.glb$/i,'')
      const title=name || 'Model'
      const id=title.replace(/[^a-zA-Z0-9-]/g,'-')
      if (!fixed && !params.has('object')) {
        info.subject=scene+'/study/'+id
        info.cutout=null
        info.reference=params.get('ref')
      }
      custom.textContent=title
      pick.value=''
      describe({...info,version:'',title,note:''})
    }
  }))
}
element('remove').onclick=()=>{
  if (stage.pair) stage.setPair({after:stage.pair.after})
  detach()
}
element('import').onclick=()=>file('.zip',item=>void busy('Opening record...',async()=>{
  const {record,pair}=await archive.unpack(item)
  if (record.scene!==scene) throw Error('Choose a record from this scene.')
  assign(pair,record,'',record.views.current)
}))
element('links').onclick=()=>void show()
element('record').onclick=()=>configure()
element('export').onclick=()=>configure(true)
dialog('settings').oncancel=e=>{
  if (element('details').inert) e.preventDefault()
}

element('details').onsubmit=e=>{
  e.preventDefault()
  const download=element('settings').dataset.target==='download'
  const info=details()
  void busy('Capturing the same views for each model...',async()=>{
    element('form-error').textContent='Rendering photos...'
    const zip=await archive.capture(stage,info)
    if (download) {
      const a=document.createElement('a')
      a.href=URL.createObjectURL(zip)
      a.download=info.title.replace(/[^a-z0-9_-]/gi,'-')+'.zip'
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),15000)
      message('ZIP exported locally. The scene record is unchanged.')
    } else {
      element('form-error').textContent='Saving to the private scene database...'
      const result=await archive.save(zip)
      message(result.created?'Record saved. Open History for the photos.':'This capture is already in History.')
    }
    dialog('settings').close()
  })
}

void busy('Opening study...',async()=>{
  const id=params.get('sample')||'bird-cage'
  const record=params.get('record')
  if (record) await restore(await archive.query<archive.Saved>(scene,'record',{id:record}))
  else await sample(Object.hasOwn(samples,id)?id:'bird-cage',true)
})
