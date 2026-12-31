const icons:Record<string,string>={
  cube:'M12 2 2.5 7v10l9.5 5 9.5-5V7L12 2Zm0 20V12L2.5 7m19 0L12 12m-4.8-7.5 9.6 5',
  camera:'M2 7h5l2-3h6l2 3h5v13H2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
  history:'M3 4v6h6m-6 0a9 9 0 1 1 1 7m8-10v5l3 2',
  download:'M3 15v5h18v-5M12 3v12m-5-5 5 5 5-5',
  upload:'M3 15v5h18v-5M12 16V3m-5 5 5-5 5 5',
  layers:'M12 3 2 8l10 5 10-5-10-5ZM2 12l10 5 10-5M2 16l10 5 10-5',
  close:'M5 5l14 14M5 19 19 5', pair:'M2 5h8v14H2Zm12 0h8v14h-8Z',
  wipe:'M9 5H2v14h7m6 0h7V5h-7m-3-3v20',
  image:'M2 4h20v16H2ZM2 17l6-6 4 4 3-3 7 7M17 8v1',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  focus:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6m13-3a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  book:'M12 6 7 4H2v15h5l5 2V6l5-2h5v15h-5l-5 2',
}

export const scene='lane-20261220'
export const element=<T extends HTMLElement=HTMLElement>(id:string) => document.getElementById(id) as T
export const input=(id:string) => element<HTMLInputElement>(id)
export const select=(id:string) => element<HTMLSelectElement>(id)
export const dialog=(id:string) => element<HTMLDialogElement>(id)
export const buttons=(selector:string) => document.querySelectorAll<HTMLButtonElement>(selector)

for (const node of document.querySelectorAll<HTMLElement>('[data-icon]')) {
  const line=icons[node.dataset.icon!]
  node.setAttribute('aria-hidden','true')
  node.innerHTML='<svg viewBox="0 0 24 24"><path d="'+line+'"/></svg>'
}
for (const b of buttons('[data-close]')) b.onclick=()=>b.closest('dialog')!.close()
let timeout=0
export function message(content:string) {
  const box=element('message')
  box.textContent=content
  box.hidden=!content
  clearTimeout(timeout)
  if (content) timeout=window.setTimeout(()=>{box.hidden=true},6500)
}

export function readable(e:unknown) {
  return e instanceof Error ? e.message : 'Unable to open the study.'
}

let working=false
export async function busy(label:string,fn:()=>Promise<void>) {
  if (working) return
  working=true
  const curtain=element('busy')
  curtain.hidden=false
  curtain.textContent=label
  document.querySelectorAll<HTMLElement>('.bar, main, dialog[open] form').forEach(s=>s.inert=true)
  try {
    await fn()
  } catch (e) {
    const detail=readable(e)
    if (dialog('settings').open) element('form-error').textContent=detail
    else message(detail)
  } finally {
    document.querySelectorAll<HTMLElement>('.bar, main, dialog form').forEach(s=>s.inert=false)
    curtain.hidden=true
    working=false
  }
}

export function file(accept:'.glb'|'.zip', load:(f:File)=>void) {
  const field=input('files')
  field.accept=accept
  field.value=''
  field.onchange=()=>{
    const item=field.files?.[0]
    if (item) load(item)
  }
  field.click()
}
