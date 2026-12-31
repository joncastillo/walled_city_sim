import { query, type Entry, type Saved } from '../../../tools/visual-review/objects/records'
import { busy, dialog, element, input, readable, scene } from './interface'

export function history(subject:()=>string,open:(record:Saved,compare:boolean)=>Promise<void>) {
  const records=element('records')
  let index:Entry[]=[]
  const rows=(filter:string)=>{
    records.replaceChildren()
    for (const entry of index) {
      const match=entry.subject===subject()
      if (filter && ![entry.id,entry.title,entry.version,entry.subject].join(' ').toLowerCase().includes(filter)) continue
      const card=document.createElement('article')
      const name=document.createElement('strong')
      name.textContent=entry.title
      const info=document.createElement('span')
      info.textContent=entry.created+' / '+entry.version
      const id=document.createElement('div')
      id.textContent=entry.subject
      const body=document.createElement('div')
      const link=document.createElement('a')
      link.href='?record='+encodeURIComponent(entry.id)
      link.textContent=entry.id
      link.title='Permanent private link to this capture'
      body.append(name,id,info,link)
      card.append(body)
      for (const compare of [false,true]) {
        if (compare && !match) continue
        const button=document.createElement('button')
        button.textContent=compare?'Use as before':'Open'
        button.title=compare?'Use its after model and camera against the current object':'Open both versions and photos'
        button.onclick=()=>{
          dialog('past').close()
          void busy('Restoring models...',async()=>open(await query<Saved>(scene,'record',{id:entry.id}),compare))
        }
        card.append(button)
      }
      records.append(card)
    }
    if (!records.childElementCount) records.textContent=index.length?'No matching records.':'No captures in this scene yet.'
  }
  input('filter').oninput=()=>rows(input('filter').value.trim().toLowerCase())
  element('history').onclick=async()=>{
    input('filter').value=''
    index=[]
    records.textContent='Reading scene history...'
    dialog('past').showModal()
    try {
      const entries=await query<Entry[]>(scene,'list')
      if (dialog('past').open) {
        index=entries.sort((a,b)=>Number(b.subject===subject())-Number(a.subject===subject()))
        rows(input('filter').value.trim().toLowerCase())
      }
    } catch (e) {
      records.textContent=readable(e)
    }
  }
}
