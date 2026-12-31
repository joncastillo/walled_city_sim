// Render the same triangle ranges as the city layer with diagnostic colours.
// node project/tools/city/study.mjs DIRECTORY [steps frames ...]
import { createServer } from 'vite'
import * as T from 'three'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { png, study, triangles } from '../../../tools/visual-review/geometry.mjs'

export const views = {
  above:[[-112,17,-77],[0,475,.001],416],
  overview:[[-111,12,-76],[-138,364,360],384],
  steps:[[5.9,36,24],[-52,90,217],34],
  frames:[[-1.8,38.3,24.8],[-45,70,238],13.7],
  terrace:[[15.9,37.85,26.5],[-75,57,215],10.7],
  shelters:[[-39,23,22],[-65,77,251],20.5],
  southend:[[5.7,37,26],[-16,-6,243],30],
  tops:[[4.9,38,22],[-1,213,7],32],
  estate:[[-138,16,-133],[-30,220,248],248],
  westpair:[[-132,30,23],[-42,105,129],47],
  // From the Tung Tau Tsuen Road side, as in the photographs of the park model.
  northroofs:[[-90,24,-45],[-20,170,-215],210],
  northwest:[[-155,28,-82],[-15,95,-110],62],
  laundry:[[-65,30,23.3],[-34,55,91],11.2],
}

export function camera([target,offset,width],aspect) {
  const w=width/2, h=w/aspect
  const view=new T.OrthographicCamera(-w,w,h,-h,.01,1400)
  view.position.fromArray(target).add(new T.Vector3(...offset))
  view.lookAt(...target)
  view.updateMatrixWorld()
  return view
}

function identify(mesh,index) {
  const [,id,, ,name]=mesh.userData.docs.find(([end]) => end>index)
  const key=mesh.name.split(' ')[1].split('/')[0]
  let color = 0xd0be9e
  if (id.endsWith('/roof')) color = 0xe8dcc5
  if (id.endsWith('/parapet')) color = 0xeee4cd
  if (id.includes('/roof/') && !id.endsWith('/parapet')) color = 0xda9860
  if (key==='metal') {
    const p=mesh.geometry.index.getX(index*3)
    const {r,g,b}=new T.Color().fromBufferAttribute(mesh.geometry.attributes.color,p)
    color = r+g+b < .3 ? 0x213443 : 0x396c71
  }
  if (key==='sheet') color=0x526976
  if (id.endsWith('east-sign')) color=0xd7d2c0
  return {id,name,color}
}

export async function geometry(include) {
  const root = fileURLToPath(new URL('../../',import.meta.url))
  const server = await createServer({root,configFile:false,appType:'custom',logLevel:'silent',
    server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}})
  const load = file => server.ssrLoadModule('/world/kowloon/ground/city/'+file+'.ts')
  try {
    const { Blocks } = await load('surfaces')
    const { shells } = await load('masonry')
    const groups = new Blocks()
    shells(groups,include)
    return triangles(groups.finish('study',() => new T.MeshBasicMaterial()),identify)
  } finally {
    await server.close()
  }
}

export function render(data,pose,w=1600,h=1000) {
  const [target,,width]=pose
  const sun=camera([target,[-166,250,144],Math.max(60,width*1.35)],1)
  return study(data,camera(pose,w/h),sun,w,h,{bias:Math.max(.018,width*.00058)})
}

async function main(folder,names) {
  if (!folder) throw Error('Supply a new output folder')
  mkdirSync(folder,{recursive:true})
  const data=await geometry()
  for (const name of names.length ? names : Object.keys(views)) {
    const pose=views[name]
    if (!pose) throw Error('Unknown view '+name)
    const w=1600,h=1000
    const {pixels,owners}=render(data,pose,w,h)
    const counts=new Uint32Array(data.faces.length)
    for (const i of owners) if (i>=0) counts[i]++
    const visible={}
    counts.forEach((n,i) => {
      const {id}=data.faces[i]
      if (n) visible[id]=(visible[id] ?? 0)+n
    })
    const path=join(folder,name)
    const label='Survey geometry only. Diagnostic colours. Retained scenery omitted.'
    writeFileSync(path+'.png',png(w,h,pixels),{flag:'wx'})
    writeFileSync(path+'.json',JSON.stringify({label,w,h,pose,visible},null,2),{flag:'wx'})
    console.log(name,Object.keys(visible).length,'visible IDs')
  }
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  await main(process.argv[2],process.argv.slice(3))
