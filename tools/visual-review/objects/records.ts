import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import { model, type Geometry, type Pair } from './models'
import { preset, type Setup } from './lighting'
import type { Stage } from './stage'

const prefix='/__scene/objects/'
export type Choice = {id:string, title:string, photo?:string}
type Media = {asset:string, hash:string}
export type Source = Media & Choice
export type Play = {photo:string,camera:string|null,box:string|null,before?:Media,after?:Media}
export type Info = {
  scene:string, subject:string, title:string, note:string, version:string, stage:'cutouts'|'refine'|'layout',
  reference:string|null, cutout:string|null, parent:string|null,
}
type Packet = Info & {
  format:1, views:Record<string,Setup>, models:{before?:Geometry,after:Geometry},
}
export type Entry = Pick<Info,'title'|'version'|'subject'> & { id:string, created:string, workflow:string }
export type Saved = Packet & Entry & { files:Record<string,Media>,source?:Source,play?:Play }

async function get<T>(path:string, init?:RequestInit):Promise<T> {
  const res=await fetch(prefix+path,init)
  if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) {
    if (res.status===409) throw Error('Another capture is saving. Retry after it finishes.')
    if (res.status===404) throw Error('Start npm run review:objects for private records.')
    throw Error('Record unavailable. Check the scene, object and photo IDs and the database connection.')
  }
  return res.json()
}
export const version = async () => (await get<{version:string}>('version')).version
export const query = <T>(scene:string,op:string,values:Record<string,string>={}) =>
  get<T>('query?'+new URLSearchParams({scene,op,...values}))
export const url = ({asset,hash}:Media) => prefix+'media?'+new URLSearchParams({asset,hash})
export const save = (zip:Blob) => get<{id:string,created:boolean}>('capture',{
  method:'POST',headers:{'Content-Type':'application/zip'},body:zip,
})

export function cameras(state:Setup) {
  const neutral=preset(state,'neutral')
  const grazing=preset(state,'grazing')
  // Optical close-up at a fixed position. Keep perspective identical on both sides.
  grazing.fov=Math.max(8,2*Math.atan(Math.tan(state.fov*Math.PI/360)*.58)*180/Math.PI)
  return {current:structuredClone(state),neutral,grazing}
}

export async function capture(stage:Stage,info:Info) {
  if (!stage.pair) throw Error('Choose an object first.')
  const {before,after}=stage.pair
  const packet:Packet = {format:1,...info,models:{before:before?.info,after:after.info},views:cameras(stage.state)}
  const files=await stage.photographs(packet.views)
  if (before) files['before.glb']=before.binary
  files['after.glb']=after.binary
  files['record.json']=strToU8(JSON.stringify(packet))
  if (Object.values(files).reduce((sum,raw)=>sum+raw.length,0)>159*1024*1024)
    throw Error('This pair exceeds 159 MB. Use a lighter export.')
  return new Blob([zipSync(files,{level:0}).slice().buffer as ArrayBuffer],{type:'application/zip'})
}

async function binary(file: Media) {
  const res=await fetch(url(file))
  if (!res.ok) throw Error('The saved GLB is unavailable.')
  return res.arrayBuffer()
}
export async function open(record:Saved, onlyAfter=false):Promise<Pair> {
  const after=await model(record.models.after.name,await binary(record.files['after.glb']))
  const before=!onlyAfter && record.models.before ?
    await model(record.models.before.name,await binary(record.files['before.glb'])) : undefined
  return {before,after}
}

export async function unpack(file:File) {
  if (file.size>160*1024*1024) throw Error('The record is larger than 160 MB.')
  const data=unzipSync(new Uint8Array(await file.arrayBuffer()),{
    filter:f=>f.compression===0 && ['record.json','before.glb','after.glb'].includes(f.name),
  })
  const record = JSON.parse(strFromU8(data['record.json'])) as Packet
  if (record.format!==1 || !record.views.current) throw Error('Choose a viewer record.')
  const load=(side:'before'|'after') =>
    model(record.models[side]!.name,data[side+'.glb'].slice().buffer as ArrayBuffer)
  return {record, pair:{before:record.models.before ? await load('before') : undefined, after:await load('after')}}
}
