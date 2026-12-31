import { query, url, type Choice, type Info, type Play, type Saved, type Source } from '../../../tools/visual-review/objects/records'
import { dialog, element, input, message, scene, select, readable } from './interface'

let views=0
let catalogue:Promise<Choice[]>|undefined
let savedCutout:string|null=null
let baseline:string|null=null
let owner=''

export function describe(info:Info) {
  input('title').value=info.title
  input('object').value=owner=info.subject
  input('reference').value=info.reference ?? ''
  input('version').value=info.version
  element<HTMLTextAreaElement>('note').value=info.note
  select('workflow').value=info.stage
  baseline=info.parent
  savedCutout=info.cutout
  views++
  select('cutout').options.length=1
  if (savedCutout) select('cutout').add(new Option(savedCutout,savedCutout,false,true))
  updateSummary()
  hide()
}

export function detach() {
  baseline=null
  updateSummary()
}

export function details():Info {
  return {
    scene,title:input('title').value.trim(),subject:input('object').value.trim(),
    note:element<HTMLTextAreaElement>('note').value.trim(),version:input('version').value.trim(),
    stage:select('workflow').value as Info['stage'], cutout:select('cutout').value||null,
    reference:input('reference').value.trim()||null,parent:baseline,
  }
}

function updateSummary() {
  const {reference,cutout,parent}=details()
  element('summary').textContent=[parent?'Saved baseline':'',reference,cutout].filter(Boolean).join(' / ') || 'No linked photo'
  element('source').querySelector('span')!.textContent=reference||cutout?'Edit evidence':'Attach reference'
}

// Ignore responses for an earlier selection, including refreshes of the same sample.
async function list() {
  const id=++views
  const box=select('cutout')
  const subject=input('object').value.trim()
  if (owner!==subject) {
    owner=subject
    if (baseline) {
      detach()
      element('form-error').textContent='Object changed. The baseline will be recorded as a standalone model.'
    }
    savedCutout=null
    box.options.length=1
  }
  if (!subject || subject.startsWith(scene+'/study/') || subject.startsWith(scene+'/map/')) return
  try {
    const found=await query<Choice[]>(scene,'views',{subject})
    if (id!==views || subject!==input('object').value.trim()) return
    const selected=box.value || savedCutout
    box.options.length=1
    for (const item of found) box.add(new Option((item.title||'Cutout')+' / '+item.id,item.id,false,item.id===selected))
    if (selected && !box.value) {
      box.add(new Option(selected,selected,false,true))
      element('form-error').textContent='Check this cutout against the selected object before saving.'
    }
  } catch (e) {
    if (id===views) element('form-error').textContent=readable(e)
  }
}

export function configure(download=false, focus=false) {
  element('form-error').textContent=''
  element('settings').dataset.target=download?'download':'save'
  element('confirm').lastChild!.textContent=download?'Download ZIP':'Save record'
  dialog('settings').showModal()
  if (focus) input('reference').focus()
  void list()
  if (!catalogue) catalogue=query<Choice[]>(scene,'objects')
  catalogue.then(entries=>{
    const el=element<HTMLDataListElement>('objects')
    if (!el.options.length) for (const item of entries) el.append(new Option(item.title,item.id))
  }).catch(()=>{catalogue=undefined})
}

function picture(label:string,media:Parameters<typeof url>[0]) {
  const card=document.createElement('button')
  const thumb=new Image()
  thumb.loading='lazy'
  thumb.alt=''
  thumb.src=url(media)+'&size=thumb'
  card.title=label
  const name=document.createElement('span')
  name.textContent=label
  card.append(thumb,name)
  card.onclick=()=>{
    const box=dialog('lightbox')
    element('shot-title').textContent=label
    box.querySelector('img')!.src=url(media)+'&size=preview'
    box.showModal()
  }
  element('pictures').append(card)
}

let generation=0
function hide() {
  generation++
  element('evidence').hidden=true
  element('pictures').replaceChildren()
}

export async function show(saved?:Saved) {
  const {reference,cutout,subject}=details()
  if (!reference && !cutout && !saved) return configure(false,true)
  hide()
  const id=generation
  element('evidence').hidden=false
  const line=document.createElement('span')
  line.textContent='Loading photographs...'
  element('pictures').append(line)
  try {
    const add=async (key:string,label:string,source?:Source)=>{
      const data=source||await query<Source>(scene,'source',{id:key})
      if (id===generation) picture(label+' / '+(data.title || key),data)
    }
    if (reference) await add(reference,'Reference',saved?.source)
    if (cutout && id===generation) {
      if (reference!==cutout) await add(cutout,'Cutout')
      const play=saved?.play||await query<Play>(scene,'play',{subject,id:cutout})
      if (id!==generation) return
      if (play.photo!==reference) await add(play.photo,'Original')
      if (play.before) picture('Game / Before',play.before)
      if (play.after) picture('Game / After',play.after)
      if (!play.after || !play.before) line.textContent='Matched game pair incomplete'
    }
    if (id!==generation) return
    if (line.textContent==='Loading photographs...') line.remove()
  } catch (e) {
    if (id!==generation) return
    line.textContent='Source unavailable'
    message(readable(e))
  }
  if (saved) for (const [name,media] of Object.entries(saved.files)) {
    if (name.endsWith('.png')) picture('Record / '+name.slice(0,-4),media)
  }
}

input('object').onchange=()=>void list()
select('cutout').onchange=()=>{savedCutout=select('cutout').value||null}
element('close-evidence').onclick=hide
element('source').onclick=()=>configure(false,true)
dialog('settings').onclose=updateSummary
element('attach').onclick=()=>{
  if (!details().reference && !details().cutout) {
    element('form-error').textContent='Enter a source ID or select a cutout first.'
    return
  }
  dialog('settings').close()
  void show()
}
